from sqlmodel import Session, select, create_engine, delete
from app.config import DATABASE_URL
from app.models import CategoryPolicy, TrustThreshold, RiskFactor

engine = create_engine(DATABASE_URL)

CATEGORIES = [
    {"category": "CPU",         "match_policy": "exact_only",      "risk_level": "high"},
    {"category": "CPU Cooler",  "match_policy": "spec_equivalent", "risk_level": "medium"},
    {"category": "Motherboard", "match_policy": "exact_only",      "risk_level": "high"},
    {"category": "Memory",      "match_policy": "spec_equivalent", "risk_level": "medium"},
    {"category": "Storage",     "match_policy": "spec_equivalent", "risk_level": "medium"},
    {"category": "Video Card",  "match_policy": "spec_equivalent", "risk_level": "high"},
    {"category": "Case",        "match_policy": "exact_only",      "risk_level": "low"},
    {"category": "Power Supply","match_policy": "exact_only",      "risk_level": "high"},
]

THRESHOLDS = [
    # CPU
    {"category": "CPU", "signal": "seller_feedback_percent",  "comparison": ">=", "value": "95",   "weight": 3, "is_filter": False},
    {"category": "CPU", "signal": "seller_sales_count",       "comparison": ">=", "value": "50",   "weight": 2, "is_filter": False},
    {"category": "CPU", "signal": "has_return_policy",        "comparison": "==", "value": "true", "weight": 3, "is_filter": False},
    {"category": "CPU", "signal": "seller_account_age_years", "comparison": ">=", "value": "2",    "weight": 1, "is_filter": False},

    # CPU Cooler
    {"category": "CPU Cooler", "signal": "seller_feedback_percent",  "comparison": ">=", "value": "85",   "weight": 3, "is_filter": False},
    {"category": "CPU Cooler", "signal": "seller_sales_count",       "comparison": ">=", "value": "30",   "weight": 2, "is_filter": False},
    {"category": "CPU Cooler", "signal": "has_return_policy",        "comparison": "==", "value": "true", "weight": 1, "is_filter": False},
    {"category": "CPU Cooler", "signal": "seller_account_age_years", "comparison": ">=", "value": "0.25", "weight": 1, "is_filter": False},

    # Motherboard
    {"category": "Motherboard", "signal": "seller_feedback_percent",  "comparison": ">=", "value": "95",   "weight": 3, "is_filter": False},
    {"category": "Motherboard", "signal": "seller_sales_count",       "comparison": ">=", "value": "50",   "weight": 2, "is_filter": False},
    {"category": "Motherboard", "signal": "has_return_policy",        "comparison": "==", "value": "true", "weight": 3, "is_filter": False},
    {"category": "Motherboard", "signal": "seller_account_age_years", "comparison": ">=", "value": "1",    "weight": 1, "is_filter": False},

    # Memory
    {"category": "Memory", "signal": "seller_feedback_percent",  "comparison": ">=", "value": "90",   "weight": 3, "is_filter": False},
    {"category": "Memory", "signal": "seller_sales_count",       "comparison": ">=", "value": "40",   "weight": 2, "is_filter": False},
    {"category": "Memory", "signal": "has_return_policy",        "comparison": "==", "value": "true", "weight": 1, "is_filter": False},
    {"category": "Memory", "signal": "seller_account_age_years", "comparison": ">=", "value": "0.5",  "weight": 1, "is_filter": False},

    # Storage
    {"category": "Storage", "signal": "seller_feedback_percent",  "comparison": ">=", "value": "90",   "weight": 3, "is_filter": False},
    {"category": "Storage", "signal": "seller_sales_count",       "comparison": ">=", "value": "30",   "weight": 2, "is_filter": False},
    {"category": "Storage", "signal": "has_return_policy",        "comparison": "==", "value": "true", "weight": 1, "is_filter": False},
    {"category": "Storage", "signal": "seller_account_age_years", "comparison": ">=", "value": "1",    "weight": 1, "is_filter": False},

    # Video Card
    {"category": "Video Card", "signal": "seller_feedback_percent",  "comparison": ">=", "value": "97",   "weight": 3, "is_filter": False},
    {"category": "Video Card", "signal": "seller_sales_count",       "comparison": ">=", "value": "100",  "weight": 2, "is_filter": False},
    {"category": "Video Card", "signal": "has_return_policy",        "comparison": "==", "value": "true", "weight": 3, "is_filter": False},
    {"category": "Video Card", "signal": "seller_account_age_years", "comparison": ">=", "value": "2",    "weight": 1, "is_filter": False},

    # Case
    {"category": "Case", "signal": "seller_feedback_percent",  "comparison": ">=", "value": "85",   "weight": 3, "is_filter": False},
    {"category": "Case", "signal": "seller_sales_count",       "comparison": ">=", "value": "20",   "weight": 2, "is_filter": False},
    {"category": "Case", "signal": "has_return_policy",        "comparison": "==", "value": "true", "weight": 1, "is_filter": False},
    {"category": "Case", "signal": "seller_account_age_years", "comparison": ">=", "value": "1",    "weight": 1, "is_filter": False},

    # Power Supply
    {"category": "Power Supply", "signal": "seller_feedback_percent",  "comparison": ">=", "value": "98",   "weight": 3, "is_filter": False},
    {"category": "Power Supply", "signal": "seller_sales_count",       "comparison": ">=", "value": "75",   "weight": 2, "is_filter": False},
    {"category": "Power Supply", "signal": "has_return_policy",        "comparison": "==", "value": "true", "weight": 3, "is_filter": False},
    {"category": "Power Supply", "signal": "seller_account_age_years", "comparison": ">=", "value": "2",    "weight": 1, "is_filter": False},
]


RISKS = [
    # CPU
    {"category": "CPU", "risk_description": "Bent pins on AM4 platform",           "seller_question": "Ask to show pictures of the pins (if AMD AM4)"},
    {"category": "CPU", "risk_description": "General wear and tear",                "seller_question": "Ask for CPU benchmark videos"},
    {"category": "CPU", "risk_description": "Burn marks from overheating",          "seller_question": "Ask if it comes with thermal paste and/or a cooler"},

    # CPU Cooler
    {"category": "CPU Cooler", "risk_description": "AIO leaks in the water cooling blocks",         "seller_question": "Show a video of the cooler working with temperatures"},
    {"category": "CPU Cooler", "risk_description": "Bent metal or broken fans",                     "seller_question": "Ask if all mounting hardware is present (brackets, screws)"},
    {"category": "CPU Cooler", "risk_description": "Damaged heat pipes",                            "seller_question": "Ask about thermal paste condition"},
    {"category": "CPU Cooler", "risk_description": "Cooler works but poor thermal performance",     "seller_question": None},

    # Motherboard
    {"category": "Motherboard", "risk_description": "Broken CPU socket pins",                     "seller_question": "Ask to show the motherboard in BIOS to confirm model"},
    {"category": "Motherboard", "risk_description": "Broken RAM or PCIe slots",                   "seller_question": "Ask if all extra hardware is present (screws, m.2 thermal covers)"},
    {"category": "Motherboard", "risk_description": "Damaged ports (USB, ethernet, connectors)",  "seller_question": "Ask to update BIOS to the latest version"},
    {"category": "Motherboard", "risk_description": "Bent or warped board shape",                 "seller_question": None},

    # Memory
    {"category": "Memory", "risk_description": "Broken pins or bent shape from forcing into DIMM slot", "seller_question": "Ask to show video of RAM inserted into DIMM slots"},
    {"category": "Memory", "risk_description": "Broken heat sink",                                       "seller_question": "Ask to show BIOS confirming correct capacity and speeds"},
    {"category": "Memory", "risk_description": "Appears to work but computer doesn't register it",       "seller_question": "Ask to show RAM recognized in Task Manager"},

    # Storage
    {"category": "Storage", "risk_description": "Seller didn't wipe the drive (malware risk)",  "seller_question": "Ask for proof the drive is completely wiped"},
    {"category": "Storage", "risk_description": "Personal files remaining on drive",             "seller_question": "Ask to test the read/write speeds"},

    # Video Card
    {"category": "Video Card", "risk_description": "Mining wear (thermal pad degradation, fan lifespan)", "seller_question": "Ask for GPU-Z screenshot showing power-on hours"},
    {"category": "Video Card", "risk_description": "Coil whine",                                          "seller_question": "Ask if the card has ever been used for mining"},
    {"category": "Video Card", "risk_description": "Sagging damage (heavy cards bending PCIe slots)",     "seller_question": "Ask for photos of the backplate and PCIe fingers"},
    {"category": "Video Card", "risk_description": "Repaste history (may indicate overheating issues)",   "seller_question": "Ask about coil whine and confirm original box/accessories"},

    # Case
    {"category": "Case", "risk_description": "Dirty (dust or fingerprints)",              "seller_question": "Ask if any damage appears in the case"},
    {"category": "Case", "risk_description": "Broken side panels, ports, or buttons",      "seller_question": "Ask what accessories came with the case (including fans)"},
    {"category": "Case", "risk_description": "Missing screws",                             "seller_question": None},

    # Power Supply
    {"category": "Power Supply", "risk_description": "Could catch fire or explode (fire hazard)",           "seller_question": "Ask for thorough proof the PSU works with no issues"},
    {"category": "Power Supply", "risk_description": "Poor wiring could brick the entire system",           "seller_question": "Verify the exact model (naming schemes are often similar but not the same)"},
]

def seed():
    with Session(engine) as session:
        existing = session.exec(select(CategoryPolicy)).first()

        if existing:
            print("Polocies already seeded, so skipping.")
            return


        for cat in CATEGORIES:
            session.add(CategoryPolicy(**cat))
        for t in THRESHOLDS:
            session.add(TrustThreshold(**t))
        for r in RISKS:
            session.add(RiskFactor(**r))
        
        session.commit()

        print(f"Seeded {len(CATEGORIES)} categories, {len(THRESHOLDS)} thresholds, {len(RISKS)} risks")

if __name__ == "__main__":
    seed()

        
        
        