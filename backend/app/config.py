# backend/app/config.py
import os
from dotenv import load_dotenv
load_dotenv()

# Database
# Database
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:password@localhost:5432/career_coach")

# Security / keys
JWT_SECRET = os.getenv("JWT_SECRET") or ""  # generate and set in .env for prod
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")  # optional

# Helpers for debug
def require_env(varname: str):
    v = os.getenv(varname)
    if not v:
        return None
    return v
