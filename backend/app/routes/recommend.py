# backend/app/routes/recommend.py
from fastapi import APIRouter, HTTPException, Depends, Query
from sqlmodel import Session, select
from ..db import get_session
from ..models import User, Resume, Job
from ..auth import get_current_user

router = APIRouter(prefix="/recommend", tags=["recommend"])

def clean_skills(skills) -> set:
    if not skills:
        return set()
    return {s.lower().strip() for s in skills if s}


@router.get("/{email}")
def recommend_jobs(
    email: str,
    top_k: int = 10,
    location: str = Query(default="", description="Filter by location (city/country/remote)"),
    session: Session = Depends(get_session),
    current_user_email: str = Depends(get_current_user)
):
    try:
        if email != current_user_email:
            raise HTTPException(status_code=403, detail="Not authorized")

        user = session.exec(select(User).where(User.email == email)).first()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")

        # Get user's latest resume
        resume = session.exec(
            select(Resume)
            .where(Resume.user_id == user.id)
            .order_by(Resume.created_at.desc())
        ).first()

        if not resume or not resume.parsed_text:
            return {
                "user": email,
                "recommendations": [],
                "learning_plan": "Please upload a resume to get personalised job matches.",
                "source": "none"
            }

        user_skills = list(clean_skills(resume.skills or []))

        # ── 1. Fetch live jobs from RemoteOK / Arbeitnow ─────────────────────
        from ..services.live_jobs import fetch_live_jobs
        from ..services.ai_engine import rank_jobs_for_resume, get_embedding, compute_cosine_similarity

        live_raw = fetch_live_jobs(user_skills, location=location, limit=40)

        # ── 2. Score live jobs against this resume ────────────────────────────
        resume_emb = get_embedding(resume.parsed_text)
        user_skills_lower = {s.lower() for s in user_skills}

        live_scored = []
        for job in live_raw:
            desc_text = (job.get("description") or "") + " " + " ".join(job.get("requirements", []))
            job_emb = get_embedding(desc_text[:3000]) if desc_text.strip() else [0.0] * 384
            cosine = compute_cosine_similarity(resume_emb, job_emb)
            sem_score = max(0.0, min(100.0, cosine * 100))

            job_reqs = {r.lower() for r in job.get("requirements", [])}
            if job_reqs:
                overlap = len(user_skills_lower & job_reqs)
                skill_score = (overlap / len(job_reqs)) * 100
                missing = sorted(job_reqs - user_skills_lower)
            else:
                skill_score = 40.0
                missing = []

            final = round((sem_score * 0.5) + (skill_score * 0.3) + (70.0 * 0.2), 1)

            live_scored.append({
                "job_id":             job["job_id"],
                "title":              job["title"],
                "company":            job["company"],
                "location":           job["location"],
                "salary":             job.get("salary", ""),
                "url":                job.get("url", ""),
                "source":             job.get("source", "Live"),
                "posted_at":          job.get("posted_at", ""),
                "match_percentage":   final,
                "semantic_score":     round(sem_score, 1),
                "skill_overlap_score": round(skill_score, 1),
                "missing_skills":     [s.title() for s in missing[:5]],
            })

        # ── 3. Also rank local DB jobs (if any) ──────────────────────────────
        db_jobs = session.exec(select(Job)).all()
        db_scored = []
        if db_jobs:
            db_ranked = rank_jobs_for_resume(resume.parsed_text, user_skills, db_jobs)
            for j in db_ranked:
                j["source"] = "Database"
                j["url"] = ""
                j["salary"] = ""
                j["posted_at"] = ""
                db_scored.append(j)

        # ── 4. Merge, deduplicate by title+company, sort ──────────────────────
        all_results = live_scored + db_scored
        seen = set()
        unique = []
        for j in all_results:
            key = (j["title"].lower()[:40], j.get("company", "").lower()[:30])
            if key not in seen:
                seen.add(key)
                unique.append(j)

        # Apply location filter if specified
        if location and location.lower() not in ("remote", "any", "anywhere", ""):
            loc_lower = location.lower()
            filtered = [
                j for j in unique
                if loc_lower in j.get("location", "").lower()
                or "remote" in j.get("location", "").lower()
            ]
            # Fall back to all if filter is too strict
            unique = filtered if filtered else unique

        unique.sort(key=lambda x: x["match_percentage"], reverse=True)
        top_matches = unique[:top_k]

        # ── 5. Build a learning plan from top gap skills ──────────────────────
        learning_plan = ""
        if top_matches and top_matches[0].get("missing_skills"):
            missing_str = ", ".join(top_matches[0]["missing_skills"][:4])
            role = top_matches[0].get("title", "your target role")
            learning_plan = (
                f"To land a '{role}' role, prioritise: {missing_str}. "
                f"Build one portfolio project per skill and push to GitHub. "
                f"Then reupload your resume to re-score."
            )

        return {
            "user": email,
            "recommendations": top_matches,
            "learning_plan": learning_plan,
            "total_found": len(unique),
            "live_job_count": len(live_scored),
            "db_job_count": len(db_scored),
        }

    except HTTPException:
        raise
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Recommendation error: {str(e)}")
