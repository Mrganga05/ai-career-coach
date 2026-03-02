# backend/app/db.py
from sqlmodel import SQLModel, create_engine, Session
from sqlalchemy import text, inspect
from .config import DATABASE_URL

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(DATABASE_URL, echo=False, connect_args=connect_args)

def _run_migrations():
    """
    Safely adds any missing columns to existing tables.
    This is needed when the model evolves but the DB was created from an older schema.
    """
    if not DATABASE_URL.startswith("sqlite"):
        return  # Only needed for SQLite; Postgres handles migrations via Alembic

    # Columns to ensure exist in the `resume` table: (column_name, sql_type, default)
    required_resume_columns = [
        ("overall_score",    "REAL", "0.0"),
        ("ats_score",        "REAL", "0.0"),
        ("keyword_score",    "REAL", "0.0"),
        ("experience_score", "REAL", "0.0"),
        ("skill_score",      "REAL", "0.0"),
        ("formatting_score", "REAL", "0.0"),
        ("impact_score",     "REAL", "0.0"),
    ]

    with engine.connect() as conn:
        # Get existing columns
        result = conn.execute(text("PRAGMA table_info(resume)"))
        existing = {row[1] for row in result.fetchall()}

        for col_name, col_type, default in required_resume_columns:
            if col_name not in existing:
                conn.execute(
                    text(f"ALTER TABLE resume ADD COLUMN {col_name} {col_type} DEFAULT {default}")
                )
                print(f"[Migration] Added column: resume.{col_name}")
        conn.commit()

def init_db():
    SQLModel.metadata.create_all(engine)
    _run_migrations()

def get_session():
    """Dependency to provide a database session."""
    with Session(engine) as session:
        yield session
