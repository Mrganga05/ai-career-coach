import asyncio
from fastapi.testclient import TestClient
from sqlmodel import Session, select
from app.main import app
from app.db import engine
from app.models import User
from app.auth import get_current_user

client = TestClient(app)

def test_resume_upload():
    print("Initializing test...")
    with Session(engine) as session:
        user = session.exec(select(User)).first()
        if not user:
            print("No user in DB")
            return
            
        print(f"Using user: {user.email}")
        
        # Override dependency
        app.dependency_overrides[get_current_user] = lambda: user.email
        
        # Create a dummy PDF
        file_content = b"%PDF-1.4\n1 0 obj\n<<\n/Type /Catalog\n/Pages 2 0 R\n>>\nendobj\n2 0 obj\n<<\n/Type /Pages\n/Count 1\n/Kids [3 0 R]\n>>\nendobj\n3 0 obj\n<<\n/Type /Page\n/Parent 2 0 R\n/MediaBox [0 0 612 792]\n/Resources <<\n/Font <<\n/F1 4 0 R\n>>\n>>\n/Contents 5 0 R\n>>\nendobj\n4 0 obj\n<<\n/Type /Font\n/Subtype /Type1\n/BaseFont /Helvetica\n>>\nendobj\n5 0 obj\n<<\n/Length 44\n>>\nstream\nBT\n/F1 24 Tf\n100 700 Td\n(Hello World) Tj\nET\nendstream\nendobj\nxref\n0 6\n0000000000 65535 f \n0000000009 00000 n \n0000000056 00000 n \n0000000111 00000 n \n0000000213 00000 n \n0000000299 00000 n \ntrailer\n<<\n/Size 6\n/Root 1 0 R\n>>\nstartxref\n393\n%%EOF\n"
        
        response = client.post(
            "/resume/upload",
            files={"file": ("dummy.pdf", file_content, "application/pdf")}
        )
        
        print("Status code:", response.status_code)
        if response.status_code != 200:
            print("Error details:", response.json())
        else:
            print("Success!")

test_resume_upload()
