import requests

def test_full_flow():
    base_url = "http://127.0.0.1:8000"
    
    print("1. Registering dummy user...")
    requests.post(f"{base_url}/auth/register", json={
        "email": "testupload@example.com",
        "password": "password123",
        "full_name": "Test Upload",
        "role": "candidate"
    })
    
    print("2. Logging in...")
    resp = requests.post(f"{base_url}/auth/login", data={
        "username": "testupload@example.com",
        "password": "password123"
    })
    token = resp.json().get("access_token")
    if not token:
        print("Login failed!", resp.text)
        return
        
    print("3. Uploading dummy PDF...")
    # Create valid dummy PDF
    pdf_content = b"%PDF-1.4\n1 0 obj\n<<\n/Type /Catalog\n/Pages 2 0 R\n>>\nendobj\n2 0 obj\n<<\n/Type /Pages\n/Count 1\n/Kids [3 0 R]\n>>\nendobj\n3 0 obj\n<<\n/Type /Page\n/Parent 2 0 R\n/MediaBox [0 0 612 792]\n/Resources <<\n/Font <<\n/F1 4 0 R\n>>\n>>\n/Contents 5 0 R\n>>\nendobj\n4 0 obj\n<<\n/Type /Font\n/Subtype /Type1\n/BaseFont /Helvetica\n>>\nendobj\n5 0 obj\n<<\n/Length 44\n>>\nstream\nBT\n/F1 24 Tf\n100 700 Td\n(Hello World) Tj\nET\nendstream\nendobj\nxref\n0 6\n0000000000 65535 f \n0000000009 00000 n \n0000000056 00000 n \n0000000111 00000 n \n0000000213 00000 n \n0000000299 00000 n \ntrailer\n<<\n/Size 6\n/Root 1 0 R\n>>\nstartxref\n393\n%%EOF\n"
    
    files = {"file": ("dummy.pdf", pdf_content, "application/pdf")}
    headers = {"Authorization": f"Bearer {token}"}
    
    resp = requests.post(f"{base_url}/resume/upload", files=files, headers=headers)
    print("Upload Status:", resp.status_code)
    try:
        print("Upload Response:", resp.json())
    except:
        print("Upload Text:", resp.text)

if __name__ == "__main__":
    test_full_flow()
