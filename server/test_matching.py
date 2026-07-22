from app.services.matching import classify_matches
from app.schemas import UsedListing


def fake(title):
    return UsedListing(
        title=title, price=1.0, condition="Used",
        item_url="http://x.com", source="ebay",
    )


listings = [
    fake("EVGA GeForce GTX 1080 Ti FTW Elite Gaming 11GB GDDR5X GPU"),
    fake("PNY GeForce GTX 1080Ti 11GB Graphic Cards-Tested & working"),
    fake("AMD Radeon RX 6700 XT 12GB Graphics Card"),
    fake("GPU Support Bracket for Graphics Cards - Anti Sag"),
]

results = classify_matches(
    "EVGA GeForce GTX 1080 Ti FTW Elite Gaming 11GB",
    "Video Card",
    listings,
)

for r in results:
    print(r)