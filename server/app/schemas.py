from pydantic import BaseModel


# No matter what source I use to get used listing (eBay, Reddit, etc), the raw source information will be turned into a UsedListing object.
# That way, it's easier to add more and more used listing sources and the data shape stays consistent
class UsedListing(BaseModel):
    item_id: str
    title: str
    price: float
    condition: str
    item_url: str
    source: str

    seller_feedback_percent: float | None = None
    seller_sales_count: int | None = None
    has_return_policy: bool | None = None
    seller_account_age_years: float | None = None

class TrustBadge(BaseModel):
    signal: str
    passed: bool
    threshold: float | bool
    actual: float

class TrustResult(BaseModel):
    score: float
    badges: list[TrustBadge]

class RiskFactorOut(BaseModel):
    risk_description: str
    seller_question: str | None = None

class MatchResult(BaseModel):  # this is the LLM naming match thing to see if the used pc part name retrieved from ebay is the same as the new pc part name inputted by the user
    tier: str
    reason: str

class ScoredListing(BaseModel):
    listing: UsedListing
    trust: TrustResult
    match: MatchResult

class PartListingsResponse(BaseModel):
    listings: list[ScoredListing]
    risk_factors: list[RiskFactorOut]

