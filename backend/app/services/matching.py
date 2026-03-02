from typing import List, Dict, Set
from sqlmodel import Session, select
from ..models import User, Resume, Job
from ..services.ai_engine import compute_cosine_similarity, get_embedding

def clean_skills(skills: List[str]) -> Set[str]:
    if not skills: return set()
    return {s.lower().strip() for s in skills if s}

def get_job_matches(session: Session, user: User, top_k: int = 20) -> List[Dict]:
    """
    Retrieves the top K job matches for a given user based on resume embeddings and skill overlap.
    Returns a list of dictionaries with job details and scores.
    """
    # Get latest resume
    resume = session.exec(select(Resume).where(Resume.user_id == user.id).order_by(Resume.created_at.desc())).first()
    
    if not resume:
        return []

    # Get all jobs
    jobs = session.exec(select(Job)).all()
    if not jobs:
        return []

    user_skills_set = clean_skills(resume.skills)
    
    # Check/Generate Resume Embedding
    resume_embedding = resume.embedding
    if not resume_embedding and resume.parsed_text:
        resume_embedding = get_embedding(resume.parsed_text)
        # In a real app, save this back to DB
        # resume.embedding = resume_embedding
        # session.add(resume); session.commit()

    scored_jobs = []
    for job in jobs:
        score = 0.0
        
        # 1. Semantic Score
        if resume_embedding and job.embedding:
            score = compute_cosine_similarity(resume_embedding, job.embedding)
        
        # 2. Skill Overlap Score
        job_reqs = clean_skills(job.requirements)
        missing = []
        coverage = 0.0
        
        if job_reqs:
            overlap = user_skills_set.intersection(job_reqs)
            missing = sorted(list(job_reqs - user_skills_set))
            coverage = len(overlap) / len(job_reqs)
            
            # Weighted score: 70% Semantic, 30% Skill Match
            score = (score * 0.7) + (coverage * 0.3)
        
        scored_jobs.append({
            "job": job,
            "score": round(score * 100, 1),
            "missing_skills": missing,
            "requirements": job.requirements
        })

    # Sort and slice
    scored_jobs.sort(key=lambda x: x["score"], reverse=True)
    return scored_jobs[:top_k]
