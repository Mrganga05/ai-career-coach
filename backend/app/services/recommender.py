# backend/app/services/recommender.py
from sentence_transformers import SentenceTransformer, util
from .db import get_db
import math

_model = None
def get_model():
    global _model
    if _model is None:
        _model = SentenceTransformer("all-MiniLM-L6-v2")
    return _model

def embed_text(texts):
    m = get_model()
    return m.encode(texts, convert_to_tensor=True, normalize_embeddings=True)

def semantic(user_skills:list, job_skills:list) -> float:
    if not user_skills or not job_skills:
        return 0.0
    a = embed_text([" ".join(user_skills)])[0]
    b = embed_text([" ".join(job_skills)])[0]
    sim = float(util.cos_sim(a,b).item())
    return (sim + 1.0) / 2.0

def skill_gap(user_skills:list, job_skills:list):
    u = set([s.lower().strip() for s in (user_skills or [])])
    j = set([s.lower().strip() for s in (job_skills or [])])
    missing = sorted(list(j - u))
    overlap = sorted(list(j & u))
    coverage = round((len(overlap) / len(j)), 2) if j else 0.0
    return {"missing": missing, "overlap": overlap, "coverage": coverage}

def score_job(user, job):
    sim = semantic(user.get("skills", []), job.get("required_skills", []))
    loc = 1.0 if user.get("location", "").lower() == job.get("location", "").lower() else 0.5
    exp = 1.0 if user.get("experience", 0) >= job.get("experience_required", 0) else 0.3
    total = round(0.6 * sim + 0.25 * loc + 0.15 * exp, 3)
    gap = skill_gap(user.get("skills", []), job.get("required_skills", []))
    return total, gap
