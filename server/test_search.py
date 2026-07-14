from app.adapters.ebay import search_listings

results = search_listings("intel cpu")
print(f"Got {len(results)} results\n")
for r in results:
    print(f"  ${r.price:>8.2f} - {r.title[:60]}")