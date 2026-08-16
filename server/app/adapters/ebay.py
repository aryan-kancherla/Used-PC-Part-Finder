import httpx
import base64
import time
from app.config import EBAY_CLIENT_ID, EBAY_CERT_ID, EBAY_BASE_URL
from app.schemas import UsedListing
from app.cache import cache_get, cache_set

# Created as global variables of ebay.py so that they are essentially "cached"
# Every part will have an API call to ebay, but they can all share the same toke to save compute time

_cached_token: str | None = None
_token_expires_at: float = 0



# Aryan Note: These comments explain what this code does to get an access token
# Access token gives us permission to utilize ebay's services
# We get it by encoding our client ID and cert ID, telling ebay the headers and body, and sends a POST request to ebay, storing what comes back

def _get_access_token() -> str:
    global _cached_token, _token_expires_at

    if _cached_token and time.time() < _token_expires_at:
        return _cached_token
    else:
        # Combine the Client ID and Cert ID together separated by a colon
        credentials = f"{EBAY_CLIENT_ID}:{EBAY_CERT_ID}"

    # Convert credentials into the base64 format that eBay expects
        encoded = base64.b64encode(credentials.encode()).decode()

    # The URL for eBay's OAuth token endpoint (where you request tokens)
        url = f"{EBAY_BASE_URL}/identity/v1/oauth2/token"

    # Headers describe the request itself
        headers = {
            "Content-Type": "application/x-www-form-urlencoded", # tells eBay the body is form data
            "Authorization": f"Basic {encoded}", # sends the encoded credentials for authentication
        }

    # Body describes what you're actually asking for
        body = {
            "grant_type": "client_credentials", # server-to-server (no user involved)
            "scope": "https://api.ebay.com/oauth/api_scope", # basic public API access
        }

    # Send the POST request to eBay and store what comes back
    try:
        response = httpx.post(url, headers=headers, data=body)
        response.raise_for_status()

        # The .json() functions converts the JSON response into a Python dictionary
        data = response.json()
        
        # In ebay's documentation, the data received by ebay response for {EBAY_BASE_URL}/identity/v1/oauth2/token comes like this:
        # "access_token":  
        # "token_type":
        # "expires_in"
        # "refresh_token"

        # Since data is in dictionary format, we can just search by key and extract value
        _cached_token = data["access_token"]
        _token_expires_at = time.time() + data["expires_in"] - 60 # 60 is a buffer

        return _cached_token

    except Exception as e:
        print(f"eBay token fetch failed: {e}")
        raise


def search_listings(query: str, product_id: str | None = None, limit: int = 10) -> list[UsedListing]:

    #build_part_sku is passed in as the product_id
    cache_hit_or_miss = True 
    #^^^ True -> cache hit, False -> cache miss
    try:

        if product_id != None:
            key = f"ebay:{product_id}"
            print(f"about to check cache for {key}")
            redis_get = cache_get(key=key)
            print(f"cache returned, hit = {redis_get is not None}")
            if redis_get != None:
                print(f"CACHE HIT: {key}")
                return [UsedListing(**item) for item in redis_get]
                # create a UsedListing using the data from redis_get and return that
            else:
                print(f"CACHE MISS: {key}")
                cache_hit_or_miss = False   
        access_token = _get_access_token()

        url = f"{EBAY_BASE_URL}/buy/browse/v1/item_summary/search"

        headers = {
            "Authorization": f"Bearer {access_token}",
            "X-EBAY-C-MARKETPLACE-ID": "EBAY_US"
        }

        params = {
            "q": query,
            #"filter": "conditionIds:{1000|1500|2000|2500|2990|3000|4000}",
            "filter": "conditionIds:{1500|2000|2500|2990|3000|4000}",
            # 1500 = New, but missing some things in packaging (for example)
            # 2000 = Certified Refurbished (like new, seller-refurbished)
            # 2500 = Seller refurbished
            # 2990 = Excellent (used)
            # 3000 = Used
            # 4000 = Very Good

            "limit": limit,
        }

        response = httpx.get(url=url, headers=headers, params=params)
        response.raise_for_status()

        data = response.json()

        listings = []
        for item in data.get("itemSummaries", []):
            seller = item.get("seller", {})
            feedback = seller.get("feedbackPercentage")
            ul = UsedListing (
                item_id = item["itemId"],
                title = item["title"],
                price = float(item["price"]["value"]),
                condition = item.get("condition", "Unknown"),
                item_url = item["itemWebUrl"],
                source = "ebay", #item["listingMarketplaceId"],
                seller_feedback_percent = float(feedback) if feedback is not None else None,                
                seller_sales_count = seller.get("feedbackScore"),
                #has_return_policy =
                #seller_account_age_years = 

            )

            listings.append(ul)

        if cache_hit_or_miss == False:
            cache_set(key = key, value = [l.model_dump() for l in listings], ttl_seconds=3600)

    
        return listings
    except Exception as e:
        print(f"eBay search failed for '{query}': {e}")
        return []


