import re
from typing import Optional


PCPP_URL_RE = re.compile(
    r"^(https?://)?([\w-]+\.)?pcpartpicker\.com/(list|b)/[\w]+/?$",
    re.IGNORECASE
)


def is_pcpp_url(text: str) -> bool:
    """
    Check if the input text looks like a PCPartPicker URL.
    Returns True for URLs, False for markdown or other text.
    """
    trimmed = text.strip()

    if "\n" in trimmed:
        return False

    if "|" in trimmed:
        return False

    match_result = PCPP_URL_RE.match(trimmed)
    if match_result is not None:
        return True
    else:
        return False


def derive_sku_from_url(product_url: str) -> Optional[str]:
    """
    Extract SKU from product URL using the same logic as parser.py.
    Example: https://pcpartpicker.com/product/fN88TW/corsair-ram?ref=x -> corsair-ram
    """
    if product_url is None:
        return None

    url_without_params = product_url.split("?")[0]
    sku = url_without_params.split("/")[-1]

    if sku == "" or sku == product_url:
        return None

    return sku


def _fetch_in_subprocess(url: str) -> dict:
    """
    Helper function to run pypartpicker in a subprocess.
    Returns a dict with either 'parts' or 'error' key.
    """
    import pypartpicker
    from pypartpicker.errors import CloudflareException, RateLimitException

    try:
        client = pypartpicker.Client()
        part_list = client.get_part_list(url)

        if part_list is None or part_list.parts is None or len(part_list.parts) == 0:
            return {"error": "empty", "message": "No parts found. The build may be empty or private."}

        parts = []
        for part in part_list.parts:
            product_url = None
            if hasattr(part, 'url') and part.url is not None:
                product_url = part.url

            sku = derive_sku_from_url(product_url)

            new_price = None
            if hasattr(part, 'cheapest_price') and part.cheapest_price is not None:
                if hasattr(part.cheapest_price, 'value'):
                    new_price = str(part.cheapest_price.value)

            part_type = "Unknown"
            if hasattr(part, 'type') and part.type is not None:
                part_type = part.type

            part_name = "Unknown Part"
            if hasattr(part, 'name') and part.name is not None:
                part_name = part.name

            parts.append({
                "type": part_type,
                "name": part_name,
                "sku": sku,
                "product_url": product_url,
                "new_price": new_price,
                "merchant": None,
            })

        return {"parts": parts}

    except CloudflareException:
        return {"error": "cloudflare", "message": "PCPartPicker is blocking our request. Please use the markdown method instead."}
    except RateLimitException:
        return {"error": "ratelimit", "message": "Too many requests to PCPartPicker. Please wait a moment and try again."}
    except Exception as e:
        return {"error": "connection", "message": f"Could not fetch parts from PCPartPicker: {str(e)}"}


def fetch_parts_from_url(url: str) -> list[dict]:
    """
    Fetch parts from a PCPartPicker URL using pypartpicker.
    Returns the same dict structure as parse_pcpp_markdown().

    Raises:
        ValueError: If the build is empty or private
        PermissionError: If blocked by Cloudflare or rate-limited
        ConnectionError: If PCPartPicker cannot be reached
    """
    import multiprocessing

    trimmed_url = url.strip()
    if not trimmed_url.startswith("http"):
        trimmed_url = "https://" + trimmed_url

    # Run pypartpicker in a subprocess to avoid thread/signal issues
    with multiprocessing.Pool(1) as pool:
        try:
            result = pool.apply(_fetch_in_subprocess, (trimmed_url,))
        except Exception as e:
            raise ConnectionError(f"Could not fetch parts from PCPartPicker: {str(e)}")

    if "error" in result:
        error_type = result["error"]
        message = result["message"]

        if error_type == "empty":
            raise ValueError(message)
        elif error_type == "cloudflare" or error_type == "ratelimit":
            raise PermissionError(message)
        else:
            raise ConnectionError(message)

    return result["parts"]
