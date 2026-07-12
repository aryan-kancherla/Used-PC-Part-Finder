from sqlmodel import SQLModel, Field
from datetime import datetime, timezone


# Creating a SQLModel here, which basically gives you Python-ish syntax for creating a table in SQLite (otherwise would be something like CREATE build FROM ...)
# Setting id as the primary_key, meaning to search up a build we use the id
# raw_text and created_at are just 2 other required fields that accompany a build
# A build consists of many BuildPart's
class Build(SQLModel, table=True):
    id: int | None = Field(default = None, primary_key = True)
    raw_text: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# A BuildPart represents an actual PC part
# Each BuildPart in this database consists of an id (which is it's own) and a build_id (which links the BuildPart to a Build)
class BuildPart(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key = True)
    build_id: int = Field(foreign_key="build.id")
    type: str
    name: str
    sku: str | None = None
    product_url: str | None = None
    new_price: float | None = None
    merchant: str | None = None

class CategoryPolicy(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    category: str  = Field(unique = True)
    match_policy: str # exact, spec equivalent, tier equivalent
    risk_level: str # low, med, high

class TrustThreshold(SQLModel, table=True):
    id: int | None = Field(default = None, primary_key = True)
    category: str
    signal: str
    comparison: str
    value: str
    weight: int
    is_filter: bool = False

class RiskFactor(SQLModel, table=True):
    id: int | None = Field(default = None, primary_key = True)
    category: str
    risk_description: str
    seller_question: str | None = None


