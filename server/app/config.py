from dotenv import load_dotenv
import os

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./parts_finder.db")
EBAY_CLIENT_ID = os.getenv("EBAY_CLIENT_ID")
EBAY_CERT_ID = os.getenv("EBAY_CERT_ID")
EBAY_BASE_URL = os.getenv("EBAY_BASE_URL", "https://api.sandbox.ebay.com")
GROQ_API_KEY = os.getenv("GROQ_API_KEY")
GROQ_MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
REDIS_URL = os.getenv("REDIS_URL")