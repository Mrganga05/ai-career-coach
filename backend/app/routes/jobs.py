# backend/app/routes/jobs.py
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select
from ..db import get_session
from ..models import Job, User
from ..auth import get_current_user

router = APIRouter(prefix="/jobs", tags=["jobs"])

@router.get("/", response_model=List[Job])
def get_jobs(session: Session = Depends(get_session)):
    jobs = session.exec(select(Job)).all()
    return jobs

@router.post("/", response_model=Job)
def create_job(
    job: Job, 
    current_user_email: str = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    # Only recruiters/admin should create jobs? For now allow all auth users or check role
    user = session.exec(select(User).where(User.email == current_user_email)).first()
    if not user: # or user.role != "recruiter":
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Generate embedding
    try:
        from ..services.ai_engine import get_embedding
        # Combine title and description for better context
        full_text = f"{job.title} {job.description} {' '.join(job.requirements)}"
        job.embedding = get_embedding(full_text)
    except Exception as e:
        print(f"Error generating embedding: {e}")
        # Optionally allow creation without embedding or raise error
        
    session.add(job)
    session.commit()
    session.refresh(job)
    return job

@router.get("/{job_id}", response_model=Job)
def get_job(job_id: int, session: Session = Depends(get_session)):
    job = session.get(Job, job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job
