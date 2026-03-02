# backend/app/routes/resume.py
from fastapi import APIRouter, UploadFile, File, HTTPException, Depends, WebSocket, WebSocketDisconnect
from sqlmodel import Session, select
from ..db import get_session
from ..models import User, Resume
from ..auth import get_current_user
from ..services.resume_parser import extract_text, parse_resume
import tempfile
import os
import shutil
import asyncio
import random

router = APIRouter(prefix="/resume", tags=["resume"])

# Store active websocket connections per user 
# In a real app we'd use Redis PubSub, for now an in-memory dict is fine for MVP
active_connections = {}

@router.websocket("/ws/progress/{user_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: int):
    await websocket.accept()
    active_connections[user_id] = websocket
    try:
        while True:
            # Keep connection alive
            await websocket.receive_text()
    except WebSocketDisconnect:
        if user_id in active_connections:
            del active_connections[user_id]

async def broadcast_progress(user_id: int, progress: int, stage_text: str):
    if user_id in active_connections:
        try:
            ws = active_connections[user_id]
            await ws.send_json({"progress": progress, "stage": stage_text})
        except Exception:
            pass

@router.post("/upload")
async def upload_resume(
    file: UploadFile = File(...), 
    current_user_email: str = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    try:
        if not file.filename.lower().endswith(".pdf") and not file.filename.lower().endswith(".docx"):
            raise HTTPException(status_code=400, detail="Only PDF or DOCX files accepted")

        user = session.exec(select(User).where(User.email == current_user_email)).first()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")

        await broadcast_progress(user.id, 10, "Uploading file…")

        upload_dir = "uploads"
        os.makedirs(upload_dir, exist_ok=True)
        file_location = f"{upload_dir}/{user.id}_{file.filename}"
        
        with open(file_location, "wb+") as file_object:
            shutil.copyfileobj(file.file, file_object)

        await broadcast_progress(user.id, 30, "ATS-scanning sections & entities…")
        await asyncio.sleep(0.5)

        try:
            text = extract_text(file_location)
            parsed = parse_resume(text)          # ← Full ATS parse
            skills = parsed["skills"]            # 200+ skill canonical list
        except Exception as e:
            await broadcast_progress(user.id, 0, f"Error parsing: {str(e)}")
            raise HTTPException(status_code=500, detail=f"Failed parsing file: {str(e)}")

        await broadcast_progress(user.id, 50, "Running semantic AI analysis…")
        from ..services.ai_engine import get_embedding, calculate_6d_score, generate_improvement_roadmap
        
        embedding = get_embedding(text)

        await broadcast_progress(user.id, 75, "Scoring 6 dimensions…")
        await asyncio.sleep(0.5)
        
        # Build a richer baseline JD context using the user's own skill categories
        baseline_jd_context = (
            "python software engineer backend developer react node framework agile "
            "sql databases machine learning cloud aws docker kubernetes"
        )
        scores = calculate_6d_score(text, skills, baseline_jd_context)
        roadmap = generate_improvement_roadmap(skills, baseline_jd_context, {"missing": scores["missing_keywords"]})

        # Save to DB
        resume = Resume(
            user_id=user.id,
            file_path=file_location,
            parsed_text=text,
            skills=skills,
            embedding=embedding,
            
            # Save exact scores
            overall_score=scores["overall_score"],
            ats_score=scores["ats_score"],
            keyword_score=scores["keyword_score"],
            experience_score=scores["experience_score"],
            skill_score=scores["skill_score"],
            formatting_score=scores["formatting_score"],
            impact_score=scores["impact_score"]
        )
        session.add(resume)
        session.commit()
        session.refresh(resume)

        await broadcast_progress(user.id, 90, "Generating structured insights…")
        await asyncio.sleep(0.5)

        await broadcast_progress(user.id, 100, "Finalizing ATS report…")

        # Map the real AI output structurally to the Dashboard UI
        contact = parsed.get("contact", {})
        action_verbs = parsed.get("action_verbs", [])
        metrics_detected = parsed.get("metrics_detected", [])
        categorized_skills = parsed.get("categorized_skills", {})
        education = parsed.get("education", [])
        experience = parsed.get("experience", [])

        return {
            "id": resume.id,
            "message": "Resume analyzed successfully",
            "fileInfo": {
                "name": file.filename,
                "kb": os.path.getsize(file_location) // 1024,
                "ext": file.filename.split('.')[-1].upper(),
                "word_count": parsed.get("word_count", 0),
            },
            "contact": contact,
            "scores": {
                "overall": scores["overall_score"],
                "ats": scores["ats_score"],
                "breakdown": [
                    {"id": "b1", "name": "ATS Compatibility", "score": scores["ats_score"]},
                    {"id": "b2", "name": "Experience Level", "score": scores["experience_score"]},
                    {"id": "b3", "name": "Formatting", "score": scores["formatting_score"]},
                    {"id": "b4", "name": "Keyword Match", "score": scores["keyword_score"]},
                    {"id": "b5", "name": "Impact Metrics", "score": scores["impact_score"]},
                    {"id": "b6", "name": "Skill Density", "score": scores["skill_score"]}
                ]
            },
            "skills": {
                "found": skills,                         # all detected skills
                "missing": scores["missing_keywords"],  # from ATS keyword match
                "suggested": scores["missing_keywords"][:5],
                "by_category": categorized_skills        # grouped by domain
            },
            "analysis": {
                "sections_detected": parsed.get("sections", []),
                "action_verbs": action_verbs,
                "action_verb_count": len(action_verbs),
                "metrics": metrics_detected,
                "metric_count": len(metrics_detected),
                "keyword_density": parsed.get("keyword_density", 0),
                "has_linkedin": parsed.get("has_linkedin", False),
                "has_github": parsed.get("has_github", False),
                "education": education,
                "experience": experience,
            },
            "roadmap": roadmap,
            "actions": [
                {"icon": "⚡", "title": f"Address {len(roadmap.get('critical', []))} Critical Skill Gaps", "desc": "High priority market skills missing from your profile.", "prio": "HIGH", "color": "var(--neon-rose)"}
            ] if roadmap.get("critical") else [
                {"icon": "🛡️", "title": "Solid Profile", "desc": "No critical immediate gaps detected. Great work!", "prio": "LOW", "color": "var(--success)"}
            ]
        }
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Server Error during upload: {str(e)}")

@router.get("/me")
def get_my_resume(
    current_user_email: str = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    user = session.exec(select(User).where(User.email == current_user_email)).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    # Always fetch the LATEST resume (by created_at descending)
    resume = session.exec(
        select(Resume)
        .where(Resume.user_id == user.id)
        .order_by(Resume.created_at.desc())
    ).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
        
    from ..services.ai_engine import generate_improvement_roadmap, calculate_ats_keyword_match, extract_keywords_tfidf
    from ..services.resume_parser import parse_resume

    baseline_jd_context = (
        "python software engineer backend developer react node framework agile "
        "sql databases machine learning cloud aws docker kubernetes"
    )
    
    # Run full ATS parse on stored text (re-enriches on load)
    parsed = {}
    if resume.parsed_text:
        try:
            parsed = parse_resume(resume.parsed_text)
        except Exception:
            pass
    
    skills = resume.skills or parsed.get("skills", [])
    
    # Re-compute missing keywords
    target_kws = extract_keywords_tfidf([baseline_jd_context], top_n=15)
    ats_result = calculate_ats_keyword_match(resume.parsed_text or "", target_kws)
    
    roadmap = generate_improvement_roadmap(
        skills,
        baseline_jd_context,
        {"missing": ats_result.get("missing", [])}
    )
    
    file_name = os.path.basename(resume.file_path)
    if file_name and '_' in file_name:
        file_name = file_name.split('_', 1)[1]
    
    contact = parsed.get("contact", {})
    action_verbs = parsed.get("action_verbs", [])
    metrics_detected = parsed.get("metrics_detected", [])
    categorized_skills = parsed.get("categorized_skills", {})
    education = parsed.get("education", [])
    experience = parsed.get("experience", [])
    
    return {
        "id": resume.id,
        "message": "Resume loaded successfully",
        "fileInfo": {
            "name": file_name,
            "kb": os.path.getsize(resume.file_path) // 1024 if os.path.exists(resume.file_path) else 0,
            "ext": file_name.split('.')[-1].upper() if '.' in file_name else "PDF",
            "created_at": resume.created_at.isoformat() if resume.created_at else "",
            "word_count": parsed.get("word_count", 0),
        },
        "contact": contact,
        "scores": {
            "overall": resume.overall_score,
            "ats": resume.ats_score,
            "breakdown": [
                {"id": "b1", "name": "ATS Compatibility", "score": resume.ats_score},
                {"id": "b2", "name": "Experience Level", "score": resume.experience_score},
                {"id": "b3", "name": "Formatting", "score": resume.formatting_score},
                {"id": "b4", "name": "Keyword Match", "score": resume.keyword_score},
                {"id": "b5", "name": "Impact Metrics", "score": resume.impact_score},
                {"id": "b6", "name": "Skill Density", "score": resume.skill_score}
            ]
        },
        "skills": {
            "found": skills,
            "missing": ats_result.get("missing", []),
            "suggested": ats_result.get("missing", [])[:5],
            "by_category": categorized_skills
        },
        "analysis": {
            "sections_detected": parsed.get("sections", []),
            "action_verbs": action_verbs,
            "action_verb_count": len(action_verbs),
            "metrics": metrics_detected,
            "metric_count": len(metrics_detected),
            "keyword_density": parsed.get("keyword_density", 0),
            "has_linkedin": parsed.get("has_linkedin", False),
            "has_github": parsed.get("has_github", False),
            "education": education,
            "experience": experience,
        },
        "roadmap": roadmap,
        "actions": [
            {"icon": "⚡", "title": f"Address {len(roadmap.get('critical', []))} Critical Skill Gaps", "desc": "High priority market skills missing from your profile.", "prio": "HIGH", "color": "var(--neon-rose)"}
        ] if roadmap.get("critical") else [
            {"icon": "🛡️", "title": "Solid Profile", "desc": "No critical immediate gaps detected. Great work!", "prio": "LOW", "color": "var(--success)"}
        ]
    }


@router.get("/all")
def get_all_my_resumes(
    current_user_email: str = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """Returns a list summary of all resumes uploaded by the current user."""
    user = session.exec(select(User).where(User.email == current_user_email)).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    resumes = session.exec(
        select(Resume)
        .where(Resume.user_id == user.id)
        .order_by(Resume.created_at.desc())
    ).all()
    
    result = []
    for r in resumes:
        file_name = os.path.basename(r.file_path)
        if '_' in file_name:
            file_name = file_name.split('_', 1)[1]
        
        overall = r.overall_score or 0
        status = "Excellent" if overall >= 80 else "Good" if overall >= 60 else "Needs Work"
        color = "var(--neon-emerald)" if overall >= 80 else "var(--neon-amber)" if overall >= 60 else "var(--neon-rose)"
        
        result.append({
            "id": r.id,
            "name": file_name,
            "created_at": r.created_at.isoformat() if r.created_at else "",
            "score": round(overall, 1),
            "ats_score": round(r.ats_score or 0, 1),
            "skill_count": len(r.skills or []),
            "status": status,
            "color": color,
            "breakdown": [
                r.ats_score or 0,
                r.experience_score or 0,
                r.formatting_score or 0,
                r.keyword_score or 0,
                r.impact_score or 0,
                r.skill_score or 0,
            ]
        })
    
    return {"resumes": result, "count": len(result)}
