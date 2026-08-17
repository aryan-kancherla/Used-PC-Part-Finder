from openai import OpenAI
from sqlmodel import Session, select, create_engine
import json, time

from app.config import GROQ_API_KEY, GROQ_MODEL, DATABASE_URL
from app.models import CategoryPolicy
from app.schemas import UsedListing, MatchResult
from app.cache import cache_get, cache_set, classification_key

engine = create_engine(DATABASE_URL)

client = OpenAI(
    api_key=GROQ_API_KEY,
    base_url="https://api.groq.com/openai/v1",
)

SYSTEM_PROMPT = """You classify used marketplace listings against a reference PC part.

For each candidate listing, assign exactly one tier:

- "exact": the same make and model as the reference part — the physical product a buyer would receive is the same. Judge by manufacturer and model only. Ignore all formatting and wording differences: spacing (LGA1700 vs LGA 1700), word order, capitalization, and extra descriptive tokens the seller adds (WiFi, DDR5, chipset name, "Gaming", condition notes). These never make something a non-match if the make and model are the same.

- "spec_equivalent": a DIFFERENT product (different brand or model) that is functionally interchangeable because its defining specs match the reference. Decide by checking the defining specs for the category — ALL must match, or it is no_match:
    - Video Card: same GPU chip AND same VRAM amount. A different board partner's card is spec_equivalent (an ASUS RTX 4070 SUPER matches a Founders RTX 4070 SUPER). A different chip is NOT (RTX 4070 is NOT equivalent to RTX 4070 SUPER or Ti; RX 7800 XT is NOT equivalent to RX 7900 XT).
    - Memory: same capacity, same DDR generation, AND same speed (MHz). A different brand at the same 32GB / DDR5 / 6000 is spec_equivalent. A different capacity, generation, or speed is NOT (32GB is not equivalent to 16GB; DDR5-6000 is not equivalent to DDR5-5600).
    - Storage: same capacity, same interface generation (e.g. PCIe 4.0 NVMe), AND same form factor. A different brand 2TB PCIe 4.0 NVMe drive is spec_equivalent. A different capacity or interface generation is NOT (2TB is not equivalent to 1TB; PCIe 4.0 is not equivalent to PCIe 3.0).
    - CPU Cooler: same cooler type (air/AIO) AND, for AIOs, same radiator size. A comparable-class cooler from another brand is spec_equivalent. A different type or size is NOT.
  If ANY defining spec differs, it is no_match — not spec_equivalent. When unsure whether a spec differs, treat it as no_match.

- "no_match": anything else — a different model, a different generation, a different capacity/size/chip, a different platform, an accessory instead of the part itself, or a bundle where the reference part is not the main item.

You will be given the category's match policy:
- If the policy is "exact_only", never use "spec_equivalent". Anything that is not the same specific product is "no_match".
- If the policy is "spec_equivalent", use all three tiers.

Respond with a JSON array only. No prose, no markdown fences. One object per
candidate, in the order given:

[{"i": 1, "tier": "exact", "reason": "..."}, ...]

Keep each "reason" under 10 words."""


def classify_matches(part_name: str, category: str, listings: list[UsedListing], product_id: str | None = None) -> list[MatchResult]:
    # takes in the 10 eBay listings as a parameter and classifies them
    # Function is called once per pc part
    if not listings:
        return []

    with Session(engine) as session:
        match_policy_row = session.exec(select(CategoryPolicy).where(CategoryPolicy.category == category)).first()

    match_policy = ""
    if match_policy_row:
        match_policy = match_policy_row.match_policy
    else:
        match_policy = "exact_only"

    hits = {}
    misses = []
    for listing in listings:
        cached = None
        if product_id is not None:
            cached = cache_get(classification_key(product_id, listing.item_id))
        if cached is not None:
            hits[listing.item_id] = MatchResult(tier=cached["tier"], reason=cached["reason"])
        else:
            misses.append(listing)

    if not misses:
        return [hits[listing.item_id] for listing in listings]

    fresh = _classify_with_llm(part_name, category, match_policy, misses)

    if product_id is not None:
        for listing, result in zip(misses, fresh):
            cache_set(
                classification_key(product_id, listing.item_id),
                {"tier": result.tier, "reason": result.reason},
                ttl_seconds=60 * 60 * 24 * 7,  
            )

    fresh_by_id = {}
    for listing, result in zip(misses, fresh):
        fresh_by_id[listing.item_id] = result

    merged = []
    for listing in listings:
        if listing.item_id in hits:
            merged.append(hits[listing.item_id])
        else:
            merged.append(fresh_by_id[listing.item_id])
    return merged


def _classify_with_llm(part_name: str, category: str, match_policy: str, listings: list[UsedListing]) -> list[MatchResult]:
    """Send a batch of listings to the LLM and return one MatchResult per listing, in order."""
    candidate_lines = ""
    for i, listing in enumerate(listings, start = 1):
        candidate_lines += f"{i}. {listing.title}\n"
    user_message = f"""Reference part: {part_name}
Category: {category}
Match policy: {match_policy}

Candidates:
{candidate_lines}"""

    fallback = []
    for _ in listings:
        fallback.append(MatchResult(tier="no_match", reason="classification unavailable"))

    max_retries = 4
    wait = 1.0
    for attempt in range(max_retries):
        try:
            response = client.chat.completions.create(
                model=GROQ_MODEL,
                messages=[
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": user_message},
                ],
                temperature=0,
            )

            raw = response.choices[0].message.content.strip()

            if raw.startswith("```"):
                raw = raw.split("```")[1]
                if raw.startswith("json"):
                    raw = raw[4:]
                raw = raw.strip()

            classifications = json.loads(raw)

            if not isinstance(classifications, list) or len(classifications) != len(listings):
                return fallback

            classifications.sort(key=lambda c: c["i"])

            match_result_list = []

            for c in classifications:
                match_result_list.append(MatchResult(
                    tier=c["tier"],
                    reason=c.get("reason", "")
                ))
            return match_result_list


        except Exception as e:
            if "429" in str(e) and attempt < max_retries - 1:
                print(f"Rate limited, waiting {wait}s before retry (attempt {attempt + 1})")
                time.sleep(wait)
                wait = wait * 2   
                continue
            else:
                print(f"Match classification failed: {e}")
                return fallback