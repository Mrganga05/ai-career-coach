from fastapi import APIRouter, HTTPException, Depends, Body
from sqlmodel import Session, select
from typing import List, Dict, Any
from ..db import get_session
from ..models import User, Resume
from ..auth import get_current_user
from ..services.interview_service import generate_interview_questions, evaluate_interview_answer
from pydantic import BaseModel

router = APIRouter(prefix="/interview", tags=["interview"])

class InterviewStartRequest(BaseModel):
    role: str
    description: str = ""

class InterviewFeedbackRequest(BaseModel):
    question: str
    answer: str
    role: str

@router.post("/start")
def start_interview(
    request: InterviewStartRequest,
    session: Session = Depends(get_session),
    current_user_email: str = Depends(get_current_user)
):
    user = session.exec(select(User).where(User.email == current_user_email)).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    # Get user resume for context
    resume = session.exec(select(Resume).where(Resume.user_id == user.id).order_by(Resume.created_at.desc())).first()
    resume_text = resume.parsed_text if resume else "No resume provided."
    
    # Combine resume + job description for context
    context = f"Resume Content:\n{resume_text}\n\nJob Description:\n{request.description}"
    
    questions = generate_interview_questions(request.role, context)
    
    return {"questions": questions}

@router.post("/feedback")
def get_feedback(
    request: InterviewFeedbackRequest,
    current_user_email: str = Depends(get_current_user)
):
    from ..services.ai_engine import evaluate_interview_response, extract_keywords_tfidf
    
    # We use TF-IDF to dynamically extract what the "ideal" keywords/points would be for this specific question/role combo.
    # In a full production setup, you would have a table mapping questions to exact desired rubrics.
    pseudo_rubric_corpus = f"{request.role} {request.question} skills requirements experience context"
    expected_points = extract_keywords_tfidf([pseudo_rubric_corpus], top_n=5)
    
    # Run the candidate's answer against the AetherHire semantic embedding evaluator
    result = evaluate_interview_response(request.answer, expected_points)
    
    return result
