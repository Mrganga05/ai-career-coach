import google.generativeai as genai
import os

genai.configure(api_key=os.getenv("GEMINI_API_KEY"))

def extract_skills_ai(resume_text: str):
    prompt = f"""
    Extract ALL skills from this resume text.
    Include:
    - Programming languages
    - Machine learning skills
    - AI tools & libraries
    - Data analysis tools
    - Cloud/DevOps
    - Soft skills
    - Certifications

    Return JSON ONLY:
    {{
      "skills": []
    }}

    Resume text:
    {resume_text}
    """

    try:
        response = genai.GenerativeModel("gemini-2.0-flash").generate_content(prompt)
        return response.text
    except Exception as e:
        return {"skills": []}
