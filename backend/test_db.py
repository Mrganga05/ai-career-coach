from app.db import init_db, get_session
from app.models import User

def test_db():
    print("Initializing SQLite database...")
    init_db()
    
    # Just verify we can fetch Users table
    session = next(get_session())
    users = session.query(User).all()
    print(f"Database successfully loaded and schema is ready. Found {len(users)} users.")

if __name__ == "__main__":
    test_db()
