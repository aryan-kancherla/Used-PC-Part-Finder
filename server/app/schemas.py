from pydantic import BaseModel


# No matter what source I use to get used listing (eBay, Reddit, etc), the raw source information will be turned into a UsedListing object.
# That way, it's easier to add more and more used listing sources and the data shape stays consistent
class UsedListing(BaseModel):
    title: str
    price: float
    condition: str
    item_url: str
    source: str

    seller_feedback_percent: float | None = None
    seller_sales_count: int | None = None
    has_return_policy: bool | None = None
    seller_account_age_years: float | None = None
