from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import SQLModel, create_engine, Session
from contextlib import asynccontextmanager
from pydantic import BaseModel
from sqlmodel import select


from app.config import DATABASE_URL
from app.models import Build, BuildPart
from app.parser import parse_pcpp_markdown
from app.scraper import is_pcpp_url, fetch_parts_from_url
from app.adapters.ebay import search_listings
from app.schemas import UsedListing, TrustResult, MatchResult, ScoredListing, PartListingsResponse
from app.services.matching import classify_matches 
from app.services.scoring import get_risk_factors, score_trust

engine = create_engine(DATABASE_URL, echo=True)

# Creates a startup handler that creates all SQLModel tables that haven't been created yet on startup
@asynccontextmanager
# Any code before "yield" runs at startup
async def lifespan(app: FastAPI):
    SQLModel.metadata.create_all(engine)
    yield

# Any code after "yield" runs after shutdown

# Connects the startup handler
app = FastAPI(lifespan=lifespan)

# Allows the React frontend (running on a port) to make request on the backend (running on a different port)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class BuildRequest(BaseModel):
    raw_text: str

@app.post("/builds")
def create_build(request: BuildRequest):
    input_text = request.raw_text.strip()

    if is_pcpp_url(input_text):
        try:
            all_pc_parts = fetch_parts_from_url(input_text)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))
        except PermissionError as e:
            raise HTTPException(status_code=503, detail=str(e))
        except ConnectionError as e:
            raise HTTPException(status_code=502, detail=str(e))
    else:
        all_pc_parts = parse_pcpp_markdown(input_text)

    if len(all_pc_parts) == 0:
        raise HTTPException(
            status_code = 400,
            detail = "No parts found"
        )
    
    with Session(engine) as session:
        build = Build(raw_text=request.raw_text)
        session.add(build)
        session.commit()
        session.refresh(build)

        saved_parts = []

        for part_data in all_pc_parts:
            part = BuildPart(build_id=build.id, **part_data)
            session.add(part)
            session.commit()
            session.refresh(part)
            saved_parts.append(part)
        
        parts_response = []
        for p in saved_parts:
            parts_response.append({
                "id": p.id,
                "type": p.type,
                "name": p.name,
                "sku": p.sku,
                "product_url": p.product_url,
                "new_price": p.new_price,
                "merchant": p.merchant,
            })

        return {
            "build_id": build.id,
            "total_new_price": sum(p.new_price for p in saved_parts if p.new_price is not None),
            "parts": parts_response
        }
    

TIER_RANK = {"exact": 1, "spec_equivalent": 2, "no_match": 3} # Tier 1 -> exact match   Tier 2 -> spec_equivalent 

@app.get("/builds/{build_id}/parts/{part_id}/listings")
def get_part_listings(build_id: int, part_id: int):
    part_listings = []
    with Session(engine) as session:

        build_part = session.exec(select(BuildPart).where(BuildPart.id == part_id, BuildPart.build_id == build_id)).first()
        if build_part == None or build_part.sku == None:
            return PartListingsResponse(listings=[], risk_factors=[])
        else:
            part_listings = search_listings(query=build_part.name, product_id=build_part.sku)
        
        classifications = classify_matches(build_part.name, build_part.type, part_listings, product_id=build_part.sku)
        print(f"\n=== {build_part.name} ({build_part.type}) ===")
        print(f"eBay returned {len(part_listings)} raw listings")
        for i, l in enumerate(part_listings):
            print(f"  [{classifications[i].tier}] {classifications[i].reason} | {l.title[:45]}")        # --- DEBUG ---
        #print(f"\n--- {build_part.name} ({build_part.type}) ---")
        #print(f"Got {len(part_listings)} listings from eBay")
        #for i, c in enumerate(classifications):
        #    print(f"  {c.tier}: {part_listings[i].title[:60]}")
        # --- END DEBUG ---
        risks = get_risk_factors(build_part.type)

        score_listings_list = []
        for i, listing in enumerate(part_listings):
            if classifications[i].tier == "no_match":
                continue
            
            trust = score_trust(listing, build_part.type)
            score_listings_list.append(ScoredListing(
                listing=listing,
                trust=trust,
                match=classifications[i],
            ))

        # Lambda functions that sorts the ScoredListings by the tier rank (exact vs spec equivalent) first, then the trust score, then the listing price
        score_listings_list.sort(key=lambda s: ( 
            TIER_RANK[s.match.tier], # 1 for exact, 2 for spec equivalent 
            -s.trust.score, # highest score
            s.listing.price, # price
        ))

            # --- DIAGNOSTIC VERDICT (temporary) ---
    # One line per part naming WHY it ended where it did, so failure modes are distinguishable.
        if len(part_listings) == 0:
        # eBay returned nothing — either a genuine 0-result query or a failed/throttled call.
        # If "eBay search failed for..." appears ABOVE this line, it was a throughput failure,
        # not an empty query.
            print(f"VERDICT [{build_part.name[:40]}]: eBay returned 0 listings (query problem OR search failed — check for 'eBay search failed' above)")
        elif len(score_listings_list) == 0:
        # eBay returned listings but every one was filtered to no_match.
            tiers = [c.tier for c in classifications]
            rate_limited = any(c.reason == "classification unavailable" for c in classifications)
            if rate_limited:
                print(f"VERDICT [{build_part.name[:40]}]: {len(part_listings)} listings, but LLM rate-limited -> all fell back to no_match (THROUGHPUT problem)")
            else:
                print(f"VERDICT [{build_part.name[:40]}]: {len(part_listings)} listings, LLM classified all as no_match (MATCHING/PROMPT problem) -- tiers: {tiers}")
        else:
            print(f"VERDICT [{build_part.name[:40]}]: SUCCESS -- {len(score_listings_list)} matches from {len(part_listings)} listings")
    # --- END DIAGNOSTIC ---

            

        return PartListingsResponse(listings=score_listings_list, risk_factors=risks)
        

        
    
    #return part_listings
        






    



#@app.post("/builds")
#def create_build(request: BuildRequest):
    


