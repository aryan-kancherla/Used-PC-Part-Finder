import httpx
import base64
from app.config import EBAY_CLIENT_ID, EBAY_CERT_ID, EBAY_BASE_URL

# Developer Note: These comments explain what this code does to get an access token
# Access token gives us permission to utilize ebay's services
# We get it by encoding our client ID and cert ID, telling ebay the headers and body, and sends a POST request to ebay, storing what comes back

def get_access_token():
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
    response = httpx.post(url, headers=headers, data=body)

    # Print the status code (200 = success) and the token response
    print(f"Status code: {response.status_code}")
    print(f"Response: {response.json()}")


# Only run this if the file is executed directly (not imported)
if __name__ == "__main__":
    get_access_token()