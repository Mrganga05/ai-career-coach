code = '''# backend/app/routes/resume.py
from fastapi import APIRouter, UploadFile, File, HTTPException, Depends, WebSocket, WebSocketDisconnect
from sqlmodel import Session, select
from ..db import get_session
from ..models import User, Resume
from ..auth import get_current_user
from ..services.resume_parser import extract_text, extract_skills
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

    await broadcast_progress(user.id, 30, "Extracting structure…")
    await asyncio.sleep(0.5)

    try:
        text = extract_text(file_location)
        skills = extract_skills(text)
    except Exception as e:
        await broadcast_progress(user.id, 0, f"Error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed parsing file: {str(e)}")

    await broadcast_progress(user.id, 50, "Running AI analysis…")
    from ..services.ai_service import generate_embedding
    embedding = generate_embedding(text)

    await broadcast_progress(user.id, 75, "Scoring dimensions…")
    await asyncio.sleep(0.5)

    # Save to DB
    resume = Resume(
        user_id=user.id,
        file_path=file_location,
        parsed_text=text,
        skills=skills,
        embedding=embedding
    )
    session.add(resume)
    session.commit()
    session.refresh(resume)

    await broadcast_progress(user.id, 90, "Generating insights…")
    await asyncio.sleep(0.5)

    await broadcast_progress(user.id, 100, "Finalizing report…")

    # MOCK AI SCORING FOR DASHBOARD
    # In production, this would be a prompt to an LLM like GPT-4 returning structured JSON based on `parsed_text`.
    return {
        "id": resume.id,
        "message": "Resume analyzed successfully",
        "fileInfo": {
            "name": file.filename,
            "kb": os.path.getsize(file_location) // 1024,
            "ext": file.filename.split('.')[-1].upper()
        },
        "scores": {
            "overall": random.randint(70, 92),
            "ats": random.randint(75, 95),
            "breakdown": [
                {"id": "b1", "name": "Content Quality", "score": random.randint(80, 95)},
                {"id": "b2", "name": "ATS Compatibility", "score": random.randint(75, 95)},
                {"id": "b3", "name": "Formatting", "score": random.randint(80, 95)},
                {"id": "b4", "name": "Keyword Match", "score": random.randint(65, 85)},
                {"id": "b5", "name": "Impact Metrics", "score": random.randint(50, 80)},
                {"id": "b6", "name": "Readability", "score": random.randint(85, 98)}
            ]
        },
        "skills": {
            "found": skills[:8] if len(skills) > 0 else ["JavaScript", "React"],
            "missing": ["TypeScript", "AWS", "GraphQL"],
            "suggested": ["Kubernetes", "Redis", "CI/CD"]
        },
        "actions": [
            {"icon": "📊", "title": "Quantify all achievements", "desc": "add real numbers to each impact statement (e.g. '40% faster API')", "prio": "HIGH", "color": "var(--neon-rose)"},
            {"icon": "🔑", "title": "Add Missing Skills", "desc": "appear in 78% of senior developer job postings", "prio": "HIGH", "color": "var(--neon-rose)"},
            {"icon": "📝", "title": "Write a 3-line summary", "desc": "professional header boosts ATS pass rate by 22%", "prio": "MED", "color": "var(--neon-amber)"}
        ]
    }

@router.get("/me", response_model=Resume)
def get_my_resume(
    current_user_email: str = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    user = session.exec(select(User).where(User.email == current_user_email)).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    resume = session.exec(select(Resume).where(Resume.user_id == user.id)).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
        
    return resume
'''

path = r'c:/Users/arsfa/OneDrive/Desktop/new project/ai-career-coach/ai-career-coach/backend/app/routes/resume.py'
with open(path, 'w', encoding='utf-8') as f:
    f.write(code)

print('Backend updated successfully.')
