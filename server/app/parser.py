import re

LINK_RE = re.compile(r"\[(.+?)\]\((.+?)\)")
PRICE_RE = re.compile(r"\$([\d,.]+)(?:\s*@\s*(.+))?")



def parse_pcpp_markdown(text: str) -> list[dict]:
    parts = []

    for line in text.strip().splitlines():
        if "|" not in line:
            continue

        cells = line.split("|")

        if len(cells) < 3:
            continue

        type_cell = cells[0].strip().strip("*").strip()

        if not type_cell or type_cell.lower() == "type" or type_cell.startswith(":"):
            continue

        if type_cell.startswith("*") or type_cell.startswith("**"):
            continue

        name = ""
        proudct_url = ""
        sku = ""

        link_match = LINK_RE.search(cells[1])
        if link_match:
            name = link_match.group(1).strip()
            product_url = link_match.group(2).strip()
            product_url_split = product_url.split("?")[0]
            sku = product_url_split.split("/")[-1]
        else:
            name = cells[1].strip()
            product_url = None
            sku = None


        

        price_match = PRICE_RE.search(cells[-1])
        new_price = None
        merchant = None

        if price_match != None:
            new_price = price_match.group(1).strip()

            if price_match.group(2) != None:
                merchant = price_match.group(2).strip()
        
        parts.append(
            {
                "type": type_cell,
                "name": name,
                "sku": sku,
                "product_url": product_url,
                "new_price": new_price,
                "merchant": merchant
            }
        )

    return parts


