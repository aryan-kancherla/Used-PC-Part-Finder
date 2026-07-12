from dotenv import load_dotenv
import os

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./parts_finder.db")
EBAY_CLIENT_ID = os.getenv("EBAY_CLIENT_ID")
EBAY_CERT_ID = os.getenv("EBAY_CERT_ID")
EBAY_BASE_URL = os.getenv("EBAY_BASE_URL", "https://api.sandbox.ebay.com")