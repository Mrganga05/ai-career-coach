# backend/app/services/ai_engine.py
"""
AetherHire AI Engine
--------------------
Provides:
  - Semantic embeddings (sentence-transformers)
  - ATS-grade 6-dimension scoring (keyword, formatting, impact, structure, skill, semantic)
  - Job ranking for recommendations
  - Improvement roadmap generation
"""
import numpy as np
import re
from sentence_transformers import SentenceTransformer
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

# Load once at startup
print("Loading semantic model...")
model = SentenceTransformer('all-MiniLM-L6-v2')
print("Model loaded.")


# ── Embeddings ────────────────────────────────────────────────────────────────
def get_embedding(text: str) -> list:
    if not text or not text.strip():
        return [0.0] * 384
    return model.encode(text[:8000]).tolist()  # cap to 8k chars for speed


def compute_cosine_similarity(vec1: list, vec2: list) -> float:
    if not vec1 or not vec2:
        return 0.0
    v1 = np.array(vec1).reshape(1, -1)
    v2 = np.array(vec2).reshape(1, -1)
    return float(cosine_similarity(v1, v2)[0][0])


# ── TF-IDF Keyword Extraction ─────────────────────────────────────────────────
def extract_keywords_tfidf(corpus: list, top_n: int = 20) -> list:
    if not corpus or not any(corpus):
        return []
    vectorizer = TfidfVectorizer(stop_words='english', ngram_range=(1, 2), max_features=200)
    try:
        X = vectorizer.fit_transform(corpus)
        scores = np.asarray(X.mean(axis=0)).ravel()
        vocab = vectorizer.get_feature_names_out()
        sorted_indices = scores.argsort()[::-1]
        return [vocab[i] for i in sorted_indices[:top_n]]
    except Exception:
        return []


# ── ATS Keyword Match ─────────────────────────────────────────────────────────
def calculate_ats_keyword_match(resume_text: str, target_keywords: list) -> dict:
    resume_lower = resume_text.lower()
    found, missing = [], []
    for kw in target_keywords:
        pattern = r'\b' + re.escape(kw.lower()) + r'\b'
        if re.search(pattern, resume_lower):
            found.append(kw)
        else:
            missing.append(kw)
    total = len(target_keywords)
    score = (len(found) / total * 100) if total > 0 else 0.0
    return {"score": round(score, 2), "found": found, "missing": missing}


# ── Full-Resume ATS Structure Score ───────────────────────────────────────────
# These are the criteria real ATS systems (Workday, Lever, Greenhouse) evaluate.

ATS_KEYWORDS = [
    # Technical (broad coverage across domains)
    "python", "javascript", "typescript", "java", "c++", "c#", "go", "react",
    "angular", "vue", "node.js", "fastapi", "django", "flask", "spring",
    "sql", "mysql", "postgresql", "mongodb", "redis", "docker", "kubernetes",
    "aws", "azure", "gcp", "git", "github", "ci/cd", "terraform", "linux",
    "machine learning", "deep learning", "tensorflow", "pytorch", "pandas",
    "numpy", "scikit-learn", "rest api", "graphql", "microservices",
    "agile", "scrum", "jira", "unit testing", "selenium", "pytest",
    # Soft / Leadership
    "communication", "leadership", "teamwork", "problem solving",
    "project management", "analytical", "collaboration",
]

REQUIRED_SECTIONS = [
    (r'\b(experience|employment|work history|internship)\b', "Work Experience", 15),
    (r'\b(education|degree|university|college|bachelor|master|b\.tech|m\.tech)\b', "Education", 12),
    (r'\b(skills|technologies|technical|proficiencies|expertise)\b', "Skills", 10),
    (r'\b(project|portfolio|built|developed|created)\b', "Projects", 8),
    (r'[\w\.-]+@[\w\.-]+\.\w+', "Email", 5),
    (r'(\+?\d[\d\s\-\(\)]{7,})', "Phone", 5),
    (r'\b(summary|objective|profile|about)\b', "Summary", 5),
    (r'(github\.com|linkedin\.com)', "Online Profile", 5),
    (r'\b(certif|license|credential|course)\b', "Certifications", 5),
    (r'\b(award|honor|achievement|recognition)\b', "Awards", 3),
]

ACTION_VERBS_LIST = [
    "achieved", "accelerated", "automated", "architected", "built", "collaborated",
    "delivered", "deployed", "designed", "developed", "directed", "engineered",
    "enhanced", "executed", "implemented", "improved", "increased", "integrated",
    "launched", "led", "managed", "mentored", "migrated", "optimized", "orchestrated",
    "pioneered", "reduced", "refactored", "resolved", "scaled", "shipped",
    "spearheaded", "streamlined", "tested", "transformed", "upgraded",
]

METRIC_PATTERN = re.compile(
    r'\$[\d,]+[kmb]?'           # dollar amounts
    r'|\d+[%x]\b'              # percentages / multipliers
    r'|\d+\s*(users|customers|requests|ms|tb|gb|mb|hours|points|years?|months?|minutes?)\b'
    r'|\d+\s*\+\s*(years?|months?)',
    re.I
)


def analyze_structure(resume_text: str) -> dict:
    """Score the structural completeness of a resume (0-100)."""
    findings = {}
    score = 0
    max_possible = sum(w for _, _, w in REQUIRED_SECTIONS)

    for pattern, label, weight in REQUIRED_SECTIONS:
        present = bool(re.search(pattern, resume_text, re.I))
        if present:
            score += weight
        findings[label] = present

    pct = round((score / max_possible) * 100, 1)
    return {"score": pct, "sections": findings}


def analyze_formatting(resume_text: str) -> float:
    """Formatting score: length, readability, parsability."""
    if not resume_text or len(resume_text) < 50:
        return 0.0
    score = 100.0
    words = resume_text.split()
    wc = len(words)

    # Word count bands
    if wc < 150:   score -= 30   # too sparse
    elif wc < 300: score -= 15   # below average
    elif wc > 1500: score -= 10  # too verbose

    # Penalise garbage OCR / encoding noise
    noise_ratio = len(re.findall(r'[^\x00-\x7F]', resume_text)) / max(len(resume_text), 1)
    if noise_ratio > 0.05:
        score -= 15

    # Reward consistent bullet structure
    bullets = len(re.findall(r'^\s*[•\-\*▪→✓]', resume_text, re.M))
    if bullets >= 5:
        score += min(10, bullets)
    elif bullets == 0:
        score -= 10  # wall-of-text, no bullets

    return round(max(0.0, min(100.0, score)), 1)


def analyze_impact(resume_text: str) -> float:
    """Score based on action verbs and quantifiable metrics (0-100)."""
    text_lower = resume_text.lower()

    # Action verbs
    verb_hits = sum(
        1 for v in ACTION_VERBS_LIST
        if re.search(r'\b' + v + r'\b', text_lower)
    )
    verb_score = min(50.0, verb_hits * 4)  # 4 pts each, cap at 50

    # Quantifiable metrics
    metrics = METRIC_PATTERN.findall(resume_text)
    metric_score = min(50.0, len(metrics) * 6)  # 6 pts each, cap at 50

    return round(min(100.0, verb_score + metric_score), 1)


def calculate_6d_score(resume_text: str, user_skills: list, target_job_description: str = "") -> dict:
    """
    Full 6-dimension ATS scoring aligned with real ATS platforms.

    Dimensions
    ----------
    1. ATS Compatibility  = structure + formatting
    2. Keyword Match      = skill/term overlap with target JD
    3. Experience Level   = semantic similarity to JD
    4. Impact Metrics     = action verbs + quantifiable results
    5. Skill Density      = breadth of detected skills
    6. Formatting         = length, bullets, readability
    """
    # 1. Structure analysis
    structure = analyze_structure(resume_text)
    structure_score = structure["score"]

    # 2. Formatting
    fmt_score = analyze_formatting(resume_text)

    # 3. Impact language
    impact_score = analyze_impact(resume_text)

    # 4. Keyword match — use JD keywords if given, else broad ATS list
    if target_job_description:
        target_kws = extract_keywords_tfidf([target_job_description], top_n=25)
        # Also include a broad base so niche JDs don't score 0
        target_kws = list(dict.fromkeys(target_kws + ATS_KEYWORDS[:15]))[:30]
    else:
        target_kws = ATS_KEYWORDS

    kw_analysis = calculate_ats_keyword_match(resume_text, target_kws)
    kw_score = kw_analysis["score"]

    # 5. Semantic experience score
    sem_score = 0.0
    if target_job_description and target_job_description.strip():
        r_emb = get_embedding(resume_text)
        j_emb = get_embedding(target_job_description)
        sem_score = max(0.0, min(100.0, compute_cosine_similarity(r_emb, j_emb) * 100))
    elif user_skills:
        r_emb = get_embedding(resume_text)
        s_emb = get_embedding(" ".join(user_skills))
        sem_score = max(0.0, min(100.0, compute_cosine_similarity(r_emb, s_emb) * 100))
    else:
        sem_score = 40.0  # unknown — neutral default

    # 6. Skill density (capped meaningfully at 20 unique skills = 100%)
    skill_density = round(min(100.0, len(user_skills) * 5), 1)

    # Composite ATS score: formatting + structure weighted
    ats_score = round((structure_score * 0.55) + (fmt_score * 0.45), 1)

    # Overall: weighted average of all 6 dimensions
    overall = (
        ats_score      * 0.25 +
        kw_score       * 0.25 +
        sem_score      * 0.20 +
        impact_score   * 0.15 +
        skill_density  * 0.10 +
        fmt_score      * 0.05
    )

    return {
        "overall_score":   round(overall, 1),
        "ats_score":       ats_score,
        "keyword_score":   round(kw_score, 1),
        "experience_score": round(sem_score, 1),
        "skill_score":     skill_density,
        "formatting_score": fmt_score,
        "impact_score":    impact_score,
        "structure_score": structure_score,
        "structure_details": structure["sections"],
        "found_keywords":  kw_analysis["found"],
        "missing_keywords": kw_analysis["missing"],
    }


# ── Improvement Roadmap ───────────────────────────────────────────────────────
def generate_improvement_roadmap(user_skills: list, target_job_description: str = "", ats_analysis: dict = None) -> dict:
    roadmap = {"critical": [], "moderate": [], "optional": []}
    if not target_job_description and not ats_analysis:
        return roadmap

    missing = (ats_analysis or {}).get("missing", [])
    if target_job_description and not missing:
        target_kws = extract_keywords_tfidf([target_job_description], top_n=25)
        user_lower = " ".join(user_skills).lower()
        missing = [kw for kw in target_kws if kw.lower() not in user_lower]

    for i, kw in enumerate(missing):
        if i < 5:
            cat, reason = "critical", "High-demand skill missing from your profile."
        elif i < 12:
            cat, reason = "moderate", "Commonly requested in related roles."
        else:
            cat, reason = "optional", "Nice-to-have bonus skill."
        roadmap[cat].append({
            "skill": kw,
            "reason": reason,
            "market_demand_score": round(max(30, 100 - (i * 5)), 1)
        })
    return roadmap


# ── Job Ranking ───────────────────────────────────────────────────────────────
def rank_jobs_for_resume(resume_text: str, user_skills: list, jobs: list) -> list:
    if not resume_text or not jobs:
        return []

    resume_emb = get_embedding(resume_text)
    user_skills_lower = {s.lower() for s in (user_skills or [])}

    results = []
    for job in jobs:
        # Semantic score
        job_emb = job.embedding if job.embedding else get_embedding(job.description or job.title or "")
        cosine_sim = compute_cosine_similarity(resume_emb, job_emb)
        sem_score = max(0.0, min(100.0, cosine_sim * 100))

        # Skill overlap
        job_reqs = {r.lower() for r in (job.requirements or [])}
        if job_reqs:
            overlap = len(user_skills_lower & job_reqs)
            skill_score = (overlap / len(job_reqs)) * 100
            missing = sorted(job_reqs - user_skills_lower)
        else:
            skill_score = 50.0
            missing = []

        final = round((sem_score * 0.5) + (skill_score * 0.3) + (80.0 * 0.2), 1)

        results.append({
            "job_id":             job.id,
            "title":              job.title or "",
            "company":            getattr(job, "company", "") or "",
            "location":           getattr(job, "location", "") or "Remote",
            "match_percentage":   final,
            "semantic_score":     round(sem_score, 1),
            "skill_overlap_score": round(skill_score, 1),
            "missing_skills":     [s.title() for s in missing[:5]],
        })

    results.sort(key=lambda x: x["match_percentage"], reverse=True)
    return results


# ── Interview Evaluator ───────────────────────────────────────────────────────
def evaluate_interview_response(candidate_answer: str, expected_key_points: list) -> dict:
    if not candidate_answer or not expected_key_points:
        return {"score": 0.0, "feedback": "Empty response.", "covered_points": [], "missing_points": expected_key_points}

    answer_emb = get_embedding(candidate_answer)
    covered, missing, total_sim = [], [], 0.0

    for point in expected_key_points:
        point_emb = get_embedding(point)
        sim = compute_cosine_similarity(answer_emb, point_emb)
        (covered if sim > 0.45 else missing).append(point)
        total_sim += sim

    avg = (total_sim / len(expected_key_points)) * 100
    if avg > 80:   feedback = "Excellent answer. You articulated the core competencies perfectly."
    elif avg > 50: feedback = "Good start, but you missed some critical elements."
    else:          feedback = "Too vague or off-topic. Address the specific requirements directly."

    return {
        "score": round(min(100.0, max(0.0, avg)), 1),
        "feedback": feedback,
        "covered_points": covered,
        "missing_points": missing,
    }
