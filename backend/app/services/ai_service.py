# backend/app/services/ai_service.py
from sentence_transformers import SentenceTransformer, util
import numpy as np

# Lazy-load: model is None until first actual use.
# This prevents the heavy BertModel download/init from blocking
# the uvicorn worker thread during startup or auth requests.
_model = None

def _get_model() -> SentenceTransformer:
    global _model
    if _model is None:
        _model = SentenceTransformer('all-MiniLM-L6-v2')
    return _model

def generate_embedding(text: str) -> list[float]:
    """Generates a 384-dimensional embedding for the given text."""
    embedding = _get_model().encode(text, convert_to_tensor=False)
    return embedding.tolist()

def compute_similarity(embedding1: list[float], embedding2: list[float]) -> float:
    """Computes cosine similarity between two embeddings (0-1)."""
    return float(util.cos_sim(embedding1, embedding2)[0][0])

def match_jobs(resume_embedding: list[float], job_embeddings: list[list[float]]) -> list[float]:
    """
    Computes similarity between a resume and multiple jobs.
    Returns a list of scores.
    """
    if not job_embeddings:
        return []
    scores = util.cos_sim(resume_embedding, job_embeddings)
    return scores[0].tolist()
