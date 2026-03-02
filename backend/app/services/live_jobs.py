# backend/app/services/live_jobs.py
"""
Live Jobs Fetcher
-----------------
Fetches real job listings from free public APIs:
  1. RemoteOK   — completely free, no API key, tech/remote jobs
  2. Arbeitnow  — free, global, no key, good for tech roles
  3. Fallback   — returns empty list (DB jobs will still be used)

Results are normalised to the same schema as our DB Job model so
`recommend.py` can merge live + DB jobs seamlessly.
"""
import requests
import re
from typing import Optional

# ── Timeout for all external requests ────────────────────────────────────────
_TIMEOUT = 6  # seconds

# ── Counters to avoid blowing the free tier ───────────────────────────────────
_REMOTEOK_HEADERS = {
    "User-Agent": "AetherHire-CareerCoach/1.0 (contact: hello@aetherhire.io)"
}


def _normalise_remoteok(job: dict) -> Optional[dict]:
    """Convert a RemoteOK job JSON to our internal schema."""
    try:
        tags = job.get("tags", []) or []
        return {
            "job_id":       f"rok_{job['id']}",
            "title":        job.get("position", "").strip(),
            "company":      job.get("company", "").strip(),
            "location":     job.get("location", "Remote") or "Remote",
            "salary":       job.get("salary", ""),
            "url":          job.get("url", ""),
            "posted_at":    job.get("date", ""),
            "requirements": [t.lower() for t in tags if t],
            "description":  job.get("description", ""),
            "source":       "RemoteOK",
            # Will be scored by AI engine
            "match_percentage":    0.0,
            "semantic_score":      0.0,
            "skill_overlap_score": 0.0,
            "missing_skills":      [],
        }
    except Exception:
        return None


def _normalise_arbeitnow(job: dict) -> Optional[dict]:
    """Convert an Arbeitnow job to our schema."""
    try:
        tags = job.get("tags", []) or []
        location = job.get("location", "")
        if job.get("remote", False) and not location:
            location = "Remote"
        return {
            "job_id":       f"an_{job.get('slug', '')}",
            "title":        job.get("title", "").strip(),
            "company":      job.get("company_name", "").strip(),
            "location":     location or "Remote",
            "salary":       "",
            "url":          job.get("url", ""),
            "posted_at":    job.get("created_at", ""),
            "requirements": [t.lower() for t in tags if t],
            "description":  job.get("description", ""),
            "source":       "Arbeitnow",
            "match_percentage":    0.0,
            "semantic_score":      0.0,
            "skill_overlap_score": 0.0,
            "missing_skills":      [],
        }
    except Exception:
        return None


def fetch_remoteok(search_term: str = "", limit: int = 30) -> list:
    """Fetch live tech jobs from RemoteOK. No auth required."""
    try:
        tag = search_term.lower().replace(" ", "-") if search_term else "dev"
        url = f"https://remoteok.com/api?tag={tag}"
        resp = requests.get(url, headers=_REMOTEOK_HEADERS, timeout=_TIMEOUT)
        resp.raise_for_status()
        data = resp.json()
        # First item is metadata, skip it
        jobs = [j for j in data if isinstance(j, dict) and "id" in j]
        return [j for j in (_normalise_remoteok(job) for job in jobs[:limit]) if j]
    except Exception as e:
        print(f"[LiveJobs] RemoteOK fetch failed: {e}")
        return []


def fetch_arbeitnow(search_term: str = "", location: str = "", limit: int = 20) -> list:
    """Fetch live international jobs from Arbeitnow. No auth required."""
    try:
        params = {"page": 1}
        url = "https://www.arbeitnow.com/api/job-board-api"
        resp = requests.get(url, params=params, timeout=_TIMEOUT)
        resp.raise_for_status()
        data = resp.json().get("data", [])

        # Filter by search_term if given
        if search_term:
            term_lower = search_term.lower()
            data = [
                j for j in data
                if term_lower in j.get("title", "").lower()
                or term_lower in " ".join(j.get("tags", [])).lower()
            ]

        # Filter by location if given
        if location and location.lower() not in ("remote", "anywhere"):
            loc_lower = location.lower()
            data = [j for j in data if loc_lower in j.get("location", "").lower() or j.get("remote", False)]

        return [j for j in (_normalise_arbeitnow(job) for job in data[:limit]) if j]
    except Exception as e:
        print(f"[LiveJobs] Arbeitnow fetch failed: {e}")
        return []


def fetch_live_jobs(skills: list, location: str = "", limit: int = 30) -> list:
    """
    Main entry point: fetch and deduplicate live jobs from all sources.
    Uses top skill as search term. Deduplicates by title+company.
    """
    # Build a search term from the user's top skills
    search_term = skills[0] if skills else "developer"

    rok_jobs    = fetch_remoteok(search_term, limit=limit)
    an_jobs     = fetch_arbeitnow(search_term, location=location, limit=limit // 2)

    all_jobs = rok_jobs + an_jobs

    # Deduplicate by (title, company)
    seen = set()
    unique = []
    for j in all_jobs:
        key = (j["title"].lower()[:40], j["company"].lower()[:30])
        if key not in seen:
            seen.add(key)
            unique.append(j)

    return unique[:limit]
