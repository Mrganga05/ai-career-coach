# backend/app/models.py
from typing import Optional, List, Dict
from datetime import datetime
from sqlmodel import Field, SQLModel, Relationship, JSON, Column

# --- Users ---
class User(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    email: str = Field(unique=True, index=True)
    password_hash: str
    full_name: str
    role: str = Field(default="candidate")  # candidate, recruiter, admin
    created_at: datetime = Field(default_factory=datetime.utcnow)

    resumes: List["Resume"] = Relationship(back_populates="user")
    applications: List["Application"] = Relationship(back_populates="user")
    interview_sessions: List["InterviewSession"] = Relationship(back_populates="user")

# Input model for registration
class UserCreate(SQLModel):
    email: str
    password: str    
    full_name: str
    role: str = "candidate"

class UserRead(SQLModel):
    id: Optional[int] = None
    email: str
    full_name: str
    role: str
    created_at: Optional[datetime] = None

# --- Resumes ---
class Resume(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id")
    file_path: str
    parsed_text: Optional[str] = None
    skills: List[str] = Field(default=[], sa_column=Column(JSON))
    experience_years: float = 0.0
    education_summary: Optional[str] = None
    
    # AI Scores & Analysis 
    overall_score: float = 0.0
    ats_score: float = 0.0
    keyword_score: float = 0.0
    experience_score: float = 0.0
    skill_score: float = 0.0
    formatting_score: float = 0.0
    impact_score: float = 0.0
    
    # Embedding for semantic matching (Fallback to JSON for SQLite)
    embedding: Optional[List[float]] = Field(default=None, sa_column=Column(JSON))
    
    created_at: datetime = Field(default_factory=datetime.utcnow)

    user: Optional[User] = Relationship(back_populates="resumes")
    skill_gaps: List["SkillGap"] = Relationship(back_populates="resume")

# --- Jobs ---
class Job(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    title: str
    company: str
    location: str
    description: str
    requirements: List[str] = Field(default=[], sa_column=Column(JSON))
    salary_range: Optional[str] = None
    
    # Embedding for semantic matching (Fallback to JSON for SQLite)
    embedding: Optional[List[float]] = Field(default=None, sa_column=Column(JSON))
    
    created_at: datetime = Field(default_factory=datetime.utcnow)

    applications: List["Application"] = Relationship(back_populates="job")

# --- Recommendations / Matches ---
class Application(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id")
    job_id: int = Field(foreign_key="job.id")
    
    match_score: float = 0.0
    embedding_similarity: float = 0.0
    skill_overlap_score: float = 0.0
    experience_match_score: float = 0.0
    
    missing_skills: List[str] = Field(default=[], sa_column=Column(JSON))
    
    status: str = Field(default="matched")
    applied_at: datetime = Field(default_factory=datetime.utcnow)

    user: Optional[User] = Relationship(back_populates="applications")
    job: Optional[Job] = Relationship(back_populates="applications")

# --- Skill Gaps / Priority Roadmap ---
class SkillGap(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    resume_id: int = Field(foreign_key="resume.id")
    
    skill_name: str
    category: str = Field(default="Moderate") # Critical, Moderate, Optional
    market_demand_score: float = 0.0
    
    resume: Optional[Resume] = Relationship(back_populates="skill_gaps")

# --- Interview Sessions ---
class InterviewSession(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id")
    target_role: str
    experience_level: str
    interview_type: str
    
    overall_confidence_score: float = 0.0
    chat_history: List[dict] = Field(default=[], sa_column=Column(JSON))
    
    created_at: datetime = Field(default_factory=datetime.utcnow)
    
    user: Optional[User] = Relationship(back_populates="interview_sessions")

# --- Market Stats ---
class MarketStat(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    skill_name: str = Field(unique=True, index=True)
    frequency_count: int = 0
    trending_score: float = 0.0
    average_salary_premium: Optional[float] = None
