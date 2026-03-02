# backend/app/routes/analysis.py
from fastapi import APIRouter, HTTPException, Depends
from sqlmodel import Session, select
from typing import List, Dict, Any
from collections import Counter
from ..db import get_session
from ..models import User, Resume
from ..auth import get_current_user
from ..services.matching import get_job_matches, clean_skills

router = APIRouter(prefix="/analysis", tags=["analysis"])

# Skill → category mapping (comprehensive)
CATEGORIES_MAP = {
    # Backend
    "python": "Backend", "fastapi": "Backend", "django": "Backend", "flask": "Backend",
    "node": "Backend", "express": "Backend", "spring": "Backend", "ruby": "Backend",
    "php": "Backend", "go": "Backend", "rust": "Backend", "java": "Backend",
    "microservice": "Backend", "rest": "Backend", "graphql": "Backend",
    # Frontend
    "react": "Frontend", "vue": "Frontend", "angular": "Frontend", "next": "Frontend",
    "svelte": "Frontend", "typescript": "Frontend", "javascript": "Frontend",
    "tailwind": "Frontend", "css": "Frontend", "html": "Frontend", "redux": "Frontend",
    "webpack": "Frontend", "figma": "Frontend",
    # Cloud / DevOps
    "aws": "Cloud", "docker": "Cloud", "kubernetes": "Cloud", "azure": "Cloud",
    "gcp": "Cloud", "ci/cd": "Cloud", "terraform": "Cloud", "linux": "Cloud",
    "github action": "Cloud", "jenkins": "Cloud", "serverless": "Cloud",
    "nginx": "Cloud", "ansible": "Cloud",
    # Database
    "sql": "Database", "postgresql": "Database", "mysql": "Database",
    "mongodb": "Database", "redis": "Database", "sqlite": "Database",
    "cassandra": "Database", "elasticsearch": "Database", "firebase": "Database",
    "dynamodb": "Database",
    # AI/ML
    "tensorflow": "AI/ML", "pytorch": "AI/ML", "keras": "AI/ML",
    "scikit": "AI/ML", "nlp": "AI/ML", "machine learning": "AI/ML",
    "deep learning": "AI/ML", "pandas": "AI/ML", "numpy": "AI/ML",
    "langchain": "AI/ML", "llm": "AI/ML", "bert": "AI/ML",
    # Tools / Practices
    "git": "Tools", "jira": "Tools", "agile": "Tools", "scrum": "Tools",
    "postman": "Tools", "jest": "Tools", "pytest": "Tools", "selenium": "Tools",
    "cypress": "Tools", "tdd": "Tools",
    # Soft Skills
    "communication": "Soft Skills", "leadership": "Soft Skills",
    "teamwork": "Soft Skills", "problem solving": "Soft Skills",
    "collaboration": "Soft Skills", "analytical": "Soft Skills",
}

CATEGORY_BUCKETS = ["Frontend", "Backend", "Cloud", "AI/ML", "Database", "Tools", "Soft Skills"]


def _categorize(skill: str) -> str:
    skill_lower = skill.lower()
    for key, cat in CATEGORIES_MAP.items():
        if key in skill_lower:
            return cat
    return "Tools"  # sensible default


@router.get("/market-gap")
def get_market_gap_analysis(
    session: Session = Depends(get_session),
    current_user_email: str = Depends(get_current_user)
):
    try:
        user = session.exec(select(User).where(User.email == current_user_email)).first()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")

        # 1. Get user's latest resume skills
        resume = session.exec(
            select(Resume)
            .where(Resume.user_id == user.id)
            .order_by(Resume.created_at.desc())
        ).first()

        if not resume:
            # Return zero/neutral data — user hasn't uploaded yet
            return {
                "categories": [{"name": c, "level": 0} for c in CATEGORY_BUCKETS]
            }

        user_skills = clean_skills(resume.skills or [])

        # 2. Get Top 20 Matched Jobs to represent "The Market" for this user
        matches = get_job_matches(session, user, top_k=20)

        if not matches:
            # No jobs in DB — use skill-based self-scoring
            category_scores = {c: {"total": 10, "user_has": 0} for c in CATEGORY_BUCKETS}
            for sk in user_skills:
                cat = _categorize(sk)
                if cat in category_scores:
                    category_scores[cat]["user_has"] += 1

            heatmap_data = []
            for cat, data in category_scores.items():
                level = min(100, int((data["user_has"] / data["total"]) * 100))
                heatmap_data.append({"name": cat, "level": level})
            return {"categories": heatmap_data}

        # 3. Aggregate Market Demand from job requirements
        skill_counts: Counter = Counter()
        for m in matches:
            reqs = clean_skills(m.get("requirements") or [])
            for r in reqs:
                skill_counts[r] += 1

        # 4. Calculate category coverage scores
        category_scores = {c: {"total": 0, "user_has": 0} for c in CATEGORY_BUCKETS}

        for skill, count in skill_counts.most_common(60):
            cat = _categorize(skill)
            if cat in category_scores:
                category_scores[cat]["total"] += count
                if skill in user_skills:
                    category_scores[cat]["user_has"] += count

        heatmap_data = []
        for cat, data in category_scores.items():
            if data["total"] > 0:
                level = int((data["user_has"] / data["total"]) * 100)
            else:
                # Category not in market — check if user has any skills there
                user_cat_skills = sum(
                    1 for sk in user_skills if _categorize(sk) == cat
                )
                level = min(100, user_cat_skills * 20)  # rough proxy

            heatmap_data.append({"name": cat, "level": level})

        return {"categories": heatmap_data}

    except HTTPException:
        raise
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(
            status_code=500,
            detail=f"Market gap analysis error: {str(e)}"
        )
