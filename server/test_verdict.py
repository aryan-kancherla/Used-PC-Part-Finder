"""
Comprehensive diagnostic test for the used-listing pipeline.

For each part, runs the full search -> classify -> filter path several times and
prints a one-line VERDICT per run, bucketing the outcome so failure modes are
distinguishable:

  - eBay returned 0 listings   -> query problem OR search failed (throughput)
  - all no_match (rate-limited) -> THROUGHPUT (Groq 429 fallback)
  - all no_match (real)         -> MATCHING/PROMPT
  - SUCCESS                     -> worked

Run from server/:  python test_verdict.py

NOTE: the eBay cache will serve the same listings for an hour after the first
run of a given part, so runs 2+ won't show eBay-side flicker. To test the eBay
layer's variability, temporarily disable caching in search_listings.
"""

from app.services.scoring import score_trust, get_risk_factors
from app.services.matching import classify_matches
from app.adapters.ebay import search_listings

RUNS = 4  # how many times to run each part

# (display name, category, sku slug)
# A broad sweep across every category, plus tricky cases:
#  - long spec-heavy names (RAM, storage) that historically return 0
#  - spec-equivalent categories (GPU) where a different brand should still match
#  - short clean names (CPU, case) that usually work — as a control
TEST_PARTS = [
    # --- CPUs (exact_only) ---
    ("AMD Ryzen 7 9800X3D 4.7 GHz 8-Core Processor", "CPU",
     "amd-ryzen-7-9800x3d-47-ghz-8-core-processor-100-1000001084wof"),
    ("Intel Core i5-12400F 2.5 GHz 6-Core Processor", "CPU",
     "intel-core-i5-12400f-25-ghz-6-core-processor-bx8071512400f"),

    # --- CPU Coolers (spec_equivalent) ---
    ("Thermalright Peerless Assassin 120 SE 66.17 CFM CPU Cooler", "CPU Cooler",
     "thermalright-peerless-assassin-120-se-6617-cfm-cpu-cooler-pa120-se-d3"),
    ("Noctua NH-D15 chromax.black 82.52 CFM CPU Cooler", "CPU Cooler",
     "noctua-nh-d15-chromaxblack-8252-cfm-cpu-cooler-nh-d15-chromaxblack"),

    # --- Motherboards (exact_only) — long names with socket/form-factor noise ---
    ("MSI MAG B850 TOMAHAWK MAX WIFI ATX AM5 Motherboard", "Motherboard",
     "msi-mag-b850-tomahawk-max-wifi-atx-am5-motherboard-mag-b850-tomahawk-max-wifi"),
    ("Gigabyte Z790 EAGLE AX ATX LGA1700 Motherboard", "Motherboard",
     "gigabyte-z790-eagle-ax-atx-lga1700-motherboard"),

    # --- Memory (spec_equivalent) — the disputed case, parenthetical + spacing noise ---
    ("Corsair Vengeance RGB 32 GB (2 x 16 GB) DDR5-6000 CL36 Memory", "Memory",
     "corsair-vengeance-rgb-32-gb-2-x-16-gb-ddr5-6000-cl36-memory-cmh32gx5m2e6000c36"),
    ("G.Skill Trident Z5 RGB 32 GB (2 x 16 GB) DDR5-6400 CL32 Memory", "Memory",
     "gskill-trident-z5-rgb-32-gb-2-x-16-gb-ddr5-6400-cl32-memory-f5-6400j3239g16gx2-tz5rk"),

    # --- Storage (spec_equivalent) — long names with interface noise ---
    ("Kingston NV3 1 TB M.2-2280 PCIe 4.0 X4 NVME Solid State Drive", "Storage",
     "kingston-nv3-1-tb-m2-2280-pcie-40-x4-nvme-solid-state-drive-snv3s1000g"),
    ("Samsung 990 Pro 2 TB M.2-2280 PCIe 4.0 X4 NVME Solid State Drive", "Storage",
     "samsung-990-pro-2-tb-m2-2280-pcie-40-x4-nvme-solid-state-drive-mz-v9p2t0bw"),

    # --- Video Cards (spec_equivalent) — brand-variant matching matters here ---
    ("Gigabyte GAMING OC Radeon RX 9060 XT 16 GB Video Card", "Video Card",
     "gigabyte-gaming-oc-radeon-rx-9060-xt-16-gb-video-card-gv-r9060xtgaming-oc-16gd"),
    ("NVIDIA Founders Edition GeForce RTX 4070 SUPER 12 GB Video Card", "Video Card",
     "nvidia-founders-edition-geforce-rtx-4070-super-12-gb-video-card-9001g1412518000"),

    # --- Cases (exact_only) — short clean names, usually work (control) ---
    ("Montech XR ATX Mid Tower Case", "Case",
     "montech-xr-atx-mid-tower-case-xr-b"),
    ("NZXT H5 Flow ATX Mid Tower Case", "Case",
     "nzxt-h5-flow-atx-mid-tower-case-cc-h51fw-01"),

    # --- Power Supplies (exact_only) — long names with certification noise ---
    ("MSI MAG A750GL PCIE5 750 W 80+ Gold Certified Fully Modular ATX Power Supply", "Power Supply",
     "msi-mag-a750gl-pcie5-750-w-80-gold-certified-fully-modular-atx-power-supply-mag-a750gl-pcie5"),
    ("Corsair RM850e (2023) 850 W 80+ Gold Certified Fully Modular ATX Power Supply", "Power Supply",
     "corsair-rm850e-2023-850-w-80-gold-certified-fully-modular-atx-power-supply-cp-9020263-na"),
]


def verdict(name, category, sku):
    part_listings = search_listings(query=name, product_id=sku)
    classifications = classify_matches(name, category, part_listings)

    kept = [c for c in classifications if c.tier != "no_match"]

    if len(part_listings) == 0:
        return "eBay returned 0 listings (QUERY problem OR search failed — see 'eBay search failed' above)"

    if len(kept) == 0:
        rate_limited = any(c.reason == "classification unavailable" for c in classifications)
        if rate_limited:
            return f"{len(part_listings)} listings, LLM rate-limited -> all no_match (THROUGHPUT)"
        tiers = [c.tier for c in classifications]
        return f"{len(part_listings)} listings, all no_match (MATCHING/PROMPT) -- tiers: {tiers}"

    tiers = [c.tier for c in kept]
    return f"SUCCESS -- {len(kept)}/{len(part_listings)} kept -- tiers: {tiers}"


def main():
    print(f"\n{'='*70}")
    print(f"PIPELINE DIAGNOSTIC — {len(TEST_PARTS)} parts x {RUNS} runs each")
    print(f"{'='*70}")

    # Tally verdict categories per part across runs, for a summary at the end
    summary = {}

    for name, category, sku in TEST_PARTS:
        print(f"\n=== {name[:50]} ({category}) ===")
        buckets = {"success": 0, "empty": 0, "throughput": 0, "matching": 0}

        for run in range(RUNS):
            v = verdict(name, category, sku)
            print(f"  run {run + 1}: {v}")

            if v.startswith("SUCCESS"):
                buckets["success"] += 1
            elif "eBay returned 0" in v:
                buckets["empty"] += 1
            elif "THROUGHPUT" in v:
                buckets["throughput"] += 1
            else:
                buckets["matching"] += 1

        summary[name[:40]] = buckets

    # --- Summary table: which parts fail, and how consistently ---
    print(f"\n{'='*70}")
    print("SUMMARY (counts across runs)")
    print(f"{'='*70}")
    print(f"{'part':<42} {'ok':>3} {'empty':>6} {'thru':>5} {'match':>6}")
    print("-" * 70)
    for part, b in summary.items():
        print(f"{part:<42} {b['success']:>3} {b['empty']:>6} {b['throughput']:>5} {b['matching']:>6}")

    print(f"\nHow to read this:")
    print(f"  empty  -> QUERY problem (or eBay throughput). Two-tier search may help.")
    print(f"  thru   -> Groq rate limit. Paid tier / retry is the fix, not the prompt.")
    print(f"  match  -> genuine misclassification. Prompt tuning is the fix.")
    print(f"  A part that's sometimes ok, sometimes empty/thru = transient, not deterministic.")


if __name__ == "__main__":
    main()