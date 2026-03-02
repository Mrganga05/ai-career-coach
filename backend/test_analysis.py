import asyncio
from sqlmodel import Session, select
from app.db import engine
from app.models import User
from app.routes.analysis import get_market_gap_analysis

def test_market_gap():
    print("Testing market gap analysis internally...")
    try:
        with Session(engine) as session:
            user = session.exec(select(User)).first()
            if not user:
                print("No user found.")
                return
            
            print(f"Testing for user email: {user.email}")
            result = get_market_gap_analysis(session=session, current_user_email=user.email)
            print("Success! Result:", result)
    except Exception as e:
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    test_market_gap()
