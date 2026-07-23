from openai import OpenAI
from sqlmodel import Session, select, create_engine
import json

from app.config import GROQ_API_KEY, GROQ_MODEL, DATABASE_URL
from app.models import CategoryPolicy
from app.schemas import UsedListing, MatchResult

engine = create_engine(DATABASE_URL)

client = OpenAI(
    api_key=GROQ_API_KEY,
    base_url="https://api.groq.com/openai/v1",
)

SYSTEM_PROMPT = """You classify used marketplace listings against a reference PC part.

For each candidate listing, assign exactly one tier:

- "exact": the listing is the same specific product as the reference part
  (same manufacturer and model, ignoring seller wording, condition notes,
  and bundled accessories).
- "spec_equivalent": a different product that is functionally interchangeable
  because it shares the defining specifications (e.g. same GPU chipset and
  VRAM from a different board partner; same capacity/speed/latency RAM from
  a different brand).
- "no_match": anything else — a different model, a different generation, a
  different platform, an accessory instead of the part itself, or a bundle
  where the reference part is not the main item.

You will be given the category's match policy:
- If the policy is "exact_only", never use "spec_equivalent". Anything that
  is not the same specific product is "no_match".
- If the policy is "spec_equivalent", use all three tiers.

Respond with a JSON array only. No prose, no markdown fences. One object per
candidate, in the order given:

[{"i": 1, "tier": "exact", "reason": "..."}, ...]

Keep each "reason" under 10 words."""


def classify_matches(part_name: str, category: str, listings: list[UsedListing]) -> list[MatchResult]:
    if not listings:
        return []


    with Session(engine) as session:
        match_policy_row = session.exec(select(CategoryPolicy).where(CategoryPolicy.category == category)).first()

    match_policy = ""
    if match_policy_row:
        match_policy = match_policy_row.match_policy
    else:
        match_policy = "exact_only"
        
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
        print(f"Match classification failed: {e}")
        return fallback
