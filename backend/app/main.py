import os
import logging
import warnings

# Suppress HuggingFace/Transformer warnings
os.environ["HF_HUB_DISABLE_SYMLINKS_WARNING"] = "1"
os.environ["HF_HUB_DISABLE_TELEMETRY"] = "1"
os.environ["TRANSFORMERS_VERBOSITY"] = "error"
warnings.filterwarnings("ignore", category=UserWarning, module="huggingface_hub")

from fastapi import FastAPI, Response
from fastapi.middleware.cors import CORSMiddleware
from .db import init_db
from .routes import auth, resume, recommend, jobs, users, analysis, interview

app = FastAPI(title="AetherHire API", description="AI Career Intelligence Platform API", version="1.0.0")

# ✅ Allow requests from your React/Next frontend (port 3000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:3001",
        "http://localhost:3002",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:3001",
        "http://127.0.0.1:3002",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def on_startup():
    print("Initializing AetherHire Database schemas...")
    init_db()
    print("Database schemas created.")

# ✅ Include backend API routes
app.include_router(auth.router, prefix="/auth", tags=["Authentication"])
app.include_router(resume.router)
app.include_router(recommend.router)
app.include_router(jobs.router)
app.include_router(users.router)
app.include_router(analysis.router)
app.include_router(interview.router)

@app.get("/")
def root():
    return {"message": "AetherHire API is running"}

@app.get("/favicon.ico", include_in_schema=False)
async def favicon():
    return Response(content=b"", media_type="image/x-icon")
