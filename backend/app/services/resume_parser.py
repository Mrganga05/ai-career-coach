# backend/app/services/resume_parser.py
"""
ATS-Grade Resume Parser
-----------------------
Parses resumes like professional Applicant Tracking Systems:
  - Contact info extraction (name, email, phone, LinkedIn, GitHub)
  - Section detection (Experience, Education, Skills, Projects, Certs)
  - Work history with job title, company, duration
  - Education parsing with degree, institution, year
  - 200+ canonical skills across all tech domains
  - Keyword density analysis
  - Action verb detection
"""
import re
import os
from datetime import datetime
from typing import Optional

# ── PDF Text Extraction ────────────────────────────────────────────────────────
def extract_text(pdf_path: str) -> str:
    """Extract raw text from a PDF. Tries PyMuPDF first, falls back to pdfplumber."""
    text = ""
    try:
        import fitz
        doc = fitz.open(pdf_path)
        for page in doc:
            page_text = page.get_text("text") or ""
            text += "\n" + page_text
        doc.close()
        return text
    except Exception:
        try:
            import pdfplumber
            with pdfplumber.open(pdf_path) as pdf:
                for p in pdf.pages:
                    text += "\n" + (p.extract_text() or "")
            return text
        except Exception as e:
            raise RuntimeError(f"Could not parse PDF: {e}")


# ── 200+ Canonical Skills Dictionary ──────────────────────────────────────────
SKILLS_DB = {
    "Programming Languages": [
        "Python", "JavaScript", "TypeScript", "Java", "C", "C++", "C#", "Go",
        "Rust", "Ruby", "PHP", "Swift", "Kotlin", "Scala", "R", "MATLAB",
        "Perl", "Bash", "Shell Scripting", "PowerShell", "Dart", "Elixir",
        "Haskell", "Lua", "Assembly", "COBOL", "Fortran", "F#", "Groovy",
    ],
    "Frontend": [
        "React", "React.js", "Angular", "Vue", "Vue.js", "Next.js", "Nuxt.js",
        "Svelte", "HTML", "HTML5", "CSS", "CSS3", "Sass", "LESS", "Tailwind CSS",
        "Bootstrap", "Material UI", "jQuery", "Redux", "MobX", "GraphQL",
        "Webpack", "Vite", "Parcel", "Babel", "Figma", "Storybook",
        "React Native", "Flutter", "Ionic", "Electron",
    ],
    "Backend": [
        "Node.js", "Express", "Express.js", "FastAPI", "Django", "Django REST",
        "Flask", "Spring", "Spring Boot", "Laravel", "Ruby on Rails", "ASP.NET",
        "NestJS", "Fastify", "Gin", "Echo", "Axum", "Rocket", "gRPC",
        "REST API", "RESTful API", "GraphQL API", "SOAP", "Microservices",
        "WebSocket", "WebSockets", "Celery", "RabbitMQ", "Kafka", "Redis Streams",
    ],
    "Databases": [
        "SQL", "MySQL", "PostgreSQL", "SQLite", "MongoDB", "Redis", "Cassandra",
        "DynamoDB", "Elasticsearch", "Firebase", "Supabase", "Oracle", "MSSQL",
        "SQL Server", "Neo4j", "CouchDB", "InfluxDB", "TimescaleDB", "Pinecone",
        "Weaviate", "ChromaDB", "MariaDB", "SQLAlchemy", "Prisma", "Hibernate",
    ],
    "Cloud & DevOps": [
        "AWS", "Azure", "GCP", "Google Cloud", "Heroku", "Vercel", "Netlify",
        "Docker", "Kubernetes", "Terraform", "Ansible", "Puppet", "Chef",
        "Jenkins", "GitHub Actions", "GitLab CI", "CircleCI", "Travis CI",
        "CI/CD", "Linux", "Ubuntu", "Nginx", "Apache", "Serverless",
        "AWS Lambda", "EC2", "S3", "RDS", "ECS", "EKS", "CloudFront",
        "Azure DevOps", "Google Kubernetes Engine", "Helm", "ArgoCD",
    ],
    "AI / ML / Data Science": [
        "Machine Learning", "Deep Learning", "TensorFlow", "PyTorch", "Keras",
        "Scikit-Learn", "Scikit Learn", "NLP", "Natural Language Processing",
        "Computer Vision", "Transformers", "BERT", "GPT", "LLM", "RAG",
        "LangChain", "LlamaIndex", "OpenAI", "Hugging Face", "Diffusion Models",
        "Reinforcement Learning", "Federated Learning", "MLflow", "DVC",
        "Pandas", "NumPy", "SciPy", "Matplotlib", "Seaborn", "Plotly",
        "Power BI", "Tableau", "Looker", "Apache Spark", "Hadoop", "Hive",
        "Airflow", "Prefect", "Databricks", "Snowflake", "dbt",
        "Statistical Analysis", "Data Mining", "Feature Engineering",
        "A/B Testing", "Bayesian Statistics", "Time Series Analysis",
    ],
    "Mobile": [
        "Android", "iOS", "React Native", "Flutter", "Swift", "Kotlin",
        "Xcode", "Android Studio", "Jetpack Compose",
    ],
    "Security": [
        "Cybersecurity", "Penetration Testing", "OWASP", "OAuth", "JWT",
        "SSL", "TLS", "Cryptography", "SAST", "DAST", "SOC", "SIEM",
    ],
    "Tools & Practices": [
        "Git", "GitHub", "GitLab", "Bitbucket", "Jira", "Confluence", "Notion",
        "Postman", "Swagger", "OpenAPI", "Agile", "Scrum", "Kanban", "SAFe",
        "TDD", "BDD", "Unit Testing", "Integration Testing", "Jest", "Pytest",
        "Selenium", "Cypress", "Playwright", "JUnit", "Mocha", "Chai",
        "Linux", "Unix", "Bash Scripting", "Makefile", "CMake",
    ],
    "Soft Skills": [
        "Communication", "Leadership", "Teamwork", "Problem Solving",
        "Analytical Thinking", "Team Collaboration", "Project Management",
        "Critical Thinking", "Time Management", "Mentoring", "Agile Mindset",
        "Attention to Detail", "Cross-functional Collaboration",
    ],
}

# Flat set for quick lookup (lowercase)
ALL_SKILLS_LOWER = {
    s.lower(): (s, category)
    for category, skills in SKILLS_DB.items()
    for s in skills
}

# ── Section Boundary Patterns ─────────────────────────────────────────────────
SECTION_PATTERNS = {
    "contact":    r"(contact|personal info|personal details|about me)",
    "summary":    r"(summary|profile|objective|about|overview|professional summary|career objective)",
    "experience": r"(experience|employment|work history|career history|professional experience|internship|work experience)",
    "education":  r"(education|academic|qualifications|schooling|university|college)",
    "skills":     r"(skills|technical skills|core competenc|expertise|technologies|proficiencies|tools)",
    "projects":   r"(project|portfolio|personal project|academic project)",
    "certifications": r"(certif|license|accreditation|credential)",
    "awards":     r"(award|honor|achievement|recognition)",
    "languages":  r"(language|spoken language|language proficiencies)",
    "publications": r"(publication|paper|research|journal)",
}

# ── Action Verbs ──────────────────────────────────────────────────────────────
ACTION_VERBS = {
    "achieved", "accelerated", "administered", "advanced", "analyzed", "architected",
    "automated", "built", "collaborated", "conceptualized", "contributed", "created",
    "customized", "debugged", "delivered", "deployed", "designed", "developed",
    "directed", "documented", "engineered", "enhanced", "established", "exceeded",
    "executed", "generated", "implemented", "improved", "increased", "integrated",
    "launched", "led", "maintained", "managed", "mentored", "migrated", "modernized",
    "monitored", "optimized", "orchestrated", "owned", "partnered", "pioneered",
    "planned", "produced", "programmed", "published", "reduced", "refactored",
    "researched", "resolved", "scaled", "shipped", "spearheaded", "streamlined",
    "supported", "tested", "trained", "transformed", "upgraded",
}


# ── Contact Information Extractor ─────────────────────────────────────────────
def extract_contact_info(text: str) -> dict:
    """Extract structured contact info from resume text."""
    # Email
    email_match = re.search(r'[\w\.-]+@[\w\.-]+\.\w+', text)
    email = email_match.group(0) if email_match else ""

    # Phone
    phone_match = re.search(
        r'(\+?\d{1,3}[\s\-\.]?)?\(?\d{3,5}\)?[\s\-\.]?\d{3,5}[\s\-\.]?\d{3,5}', text
    )
    phone = phone_match.group(0).strip() if phone_match else ""

    # LinkedIn
    linkedin_match = re.search(r'linkedin\.com/in/[\w\-]+', text, re.I)
    linkedin = linkedin_match.group(0) if linkedin_match else ""

    # GitHub
    github_match = re.search(r'github\.com/[\w\-]+', text, re.I)
    github = github_match.group(0) if github_match else ""

    # Name — heuristic: first non-empty line with only proper-case words
    name = ""
    for line in text.strip().split("\n")[:10]:
        line = line.strip()
        if (
            2 <= len(line.split()) <= 5
            and re.match(r'^[A-Z][a-z]+([\s][A-Z][a-z]+)+$', line)
            and not re.search(r'(\d|@|http)', line)
        ):
            name = line
            break

    return {
        "name": name,
        "email": email,
        "phone": phone,
        "linkedin": linkedin,
        "github": github,
    }


# ── Section Detector ──────────────────────────────────────────────────────────
def detect_sections(text: str) -> dict:
    """Split the resume text into labelled sections."""
    lines = text.split("\n")
    sections: dict = {k: [] for k in SECTION_PATTERNS}
    sections["other"] = []
    current_section = "other"

    for line in lines:
        stripped = line.strip()
        if not stripped:
            continue

        matched = False
        for section_name, pattern in SECTION_PATTERNS.items():
            # Check if line looks like a section heading
            if re.search(pattern, stripped, re.I) and len(stripped) < 60:
                current_section = section_name
                matched = True
                break

        if not matched:
            sections[current_section].append(stripped)

    # Join section lines back into text
    return {k: "\n".join(v) for k, v in sections.items()}


# ── Education Extractor ───────────────────────────────────────────────────────
def extract_education(edu_text: str) -> list:
    """Extract structured education entries."""
    entries = []
    degree_patterns = [
        r"(B\.?Tech|B\.?E\.?|B\.?Sc\.?|Bachelor[''s]?( of [\w ]+)?)",
        r"(M\.?Tech|M\.?E\.?|M\.?Sc\.?|Master[''s]?( of [\w ]+)?)",
        r"(Ph\.?D\.?|Doctorate|Doctor of [\w]+)",
        r"(MBA|MCA|BCA|B\.Com|M\.Com)",
        r"(Diploma|Certificate|Associate[''s]?)",
        r"(10th|12th|Secondary|Higher Secondary|SSC|HSC|Intermediate)",
    ]

    for line in edu_text.split("\n"):
        line = line.strip()
        if not line:
            continue

        entry = {"raw": line, "degree": "", "institution": "", "year": "", "gpa": ""}

        # Extract year
        year_match = re.search(r'\b(20\d{2}|19\d{2})\b', line)
        if year_match:
            entry["year"] = year_match.group(0)

        # Extract GPA / percentage
        gpa_match = re.search(r'(GPA|CGPA|CPI|percentage)[:\s]*(\d[\d\.]+)', line, re.I)
        if gpa_match:
            entry["gpa"] = gpa_match.group(2)

        # Extract degree
        for pat in degree_patterns:
            deg_match = re.search(pat, line, re.I)
            if deg_match:
                entry["degree"] = deg_match.group(0)
                break

        if entry["degree"] or entry["year"]:
            entries.append(entry)

    return entries


# ── Work Experience Extractor ─────────────────────────────────────────────────
def extract_experience(exp_text: str) -> list:
    """Extract structured work experience entries."""
    entries = []
    date_range_pattern = re.compile(
        r'(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|January|February|March|'
        r'April|June|July|August|September|October|November|December)?'
        r'[\s]*(\d{4})\s*[-–—to]+\s*(present|current|now|'
        r'Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|January|February|March|'
        r'April|June|July|August|September|October|November|December)?[\s]*(\d{4})?',
        re.I
    )

    current_entry: Optional[dict] = None
    for line in exp_text.split("\n"):
        line = line.strip()
        if not line:
            continue

        date_match = date_range_pattern.search(line)
        # Heuristic: short lines (< 80 chars) with dates are likely job headers
        if date_match and len(line) < 100:
            if current_entry:
                entries.append(current_entry)
            current_entry = {
                "raw_header": line,
                "title": "",
                "company": "",
                "duration": date_match.group(0),
                "bullets": []
            }
        elif current_entry and line.startswith(("•", "-", "·", "*", "▪", "→", "✓")):
            current_entry["bullets"].append(line.lstrip("•-·*▪→✓ "))
        elif current_entry and not current_entry.get("title"):
            current_entry["title"] = line

    if current_entry:
        entries.append(current_entry)

    return entries


# ── Skills Extractor ──────────────────────────────────────────────────────────
def extract_skills(text: str) -> list:
    """
    Extract and deduplicate skills from resume text.
    Uses phrase matching (multi-word first) against 200+ canonical skills.
    Returns a sorted list of matched skill names.
    """
    found: dict = {}  # display_name -> category

    # Sort by length desc so "Machine Learning" matches before "Learning"
    sorted_skills = sorted(ALL_SKILLS_LOWER.items(), key=lambda x: len(x[0]), reverse=True)

    for skill_lower, (skill_display, category) in sorted_skills:
        # Use word boundary matching
        pattern = r'\b' + re.escape(skill_lower) + r'\b'
        if re.search(pattern, text.lower()):
            found[skill_display] = category

    return sorted(found.keys())


# ── Action Verb Detector ──────────────────────────────────────────────────────
def detect_action_verbs(text: str) -> list:
    """Detect strong action verbs in the resume."""
    found = []
    text_lower = text.lower()
    for verb in ACTION_VERBS:
        if re.search(r'\b' + verb + r'\b', text_lower):
            found.append(verb)
    return sorted(found)


# ── Quantifiable Metric Detector ──────────────────────────────────────────────
def detect_metrics(text: str) -> list:
    """Detect quantifiable achievements (numbers, %, $, x)."""
    pattern = r'\$[\d,]+[kmb]?|\d+[%x]\b|\d+\s*(times|hours|users|requests|ms|tb|gb|mb|fps|points|years?|months?)\b'
    return re.findall(pattern, text, re.I)


# ── Main Parse Function ───────────────────────────────────────────────────────
def parse_resume(text: str) -> dict:
    """
    Full ATS-grade resume parse.
    Returns a structured dict with all extracted fields.
    """
    sections = detect_sections(text)

    # Skills — search entire text to avoid missing skills buried in Experience/Projects
    skills = extract_skills(text)

    # Categorize found skills
    categorized: dict = {}
    for sk in skills:
        cat = ALL_SKILLS_LOWER.get(sk.lower(), (sk, "Other"))[1]
        categorized.setdefault(cat, []).append(sk)

    action_verbs = detect_action_verbs(text)
    metrics = detect_metrics(text)
    education = extract_education(sections.get("education", ""))
    experience = extract_experience(sections.get("experience", ""))
    contact = extract_contact_info(text)

    # Word count
    words = text.split()
    word_count = len(words)

    # Keyword density (skills mentions / word count)
    keyword_density = round(len(skills) / max(word_count, 1) * 100, 2)

    # Section presence analysis
    sections_found = [
        s for s, content in sections.items()
        if content.strip() and s != "other"
    ]

    return {
        "contact": contact,
        "sections": sections_found,
        "skills": skills,
        "categorized_skills": categorized,
        "education": education,
        "experience": experience,
        "action_verbs": action_verbs,
        "metrics_detected": metrics,
        "word_count": word_count,
        "keyword_density": keyword_density,
        "has_email": bool(contact.get("email")),
        "has_phone": bool(contact.get("phone")),
        "has_linkedin": bool(contact.get("linkedin")),
        "has_github": bool(contact.get("github")),
    }
