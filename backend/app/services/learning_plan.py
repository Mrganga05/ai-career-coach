# backend/app/services/learning_plan.py
from ..config import GEMINI_API_KEY
import json
import time

def generate_learning_plan_gemini(user_skills, missing_skills, role):
    # If Gemini key not set, return fallback
    if not GEMINI_API_KEY or not missing_skills:
        return ""
    try:
        import google.generativeai as genai
        genai.configure(api_key=GEMINI_API_KEY)
        model = genai.models.get("models/gemini-2.5-pro")  # adjust if needed
        prompt = f"""
You are a senior career coach. User skills: {', '.join(user_skills)}.
Missing skills: {', '.join(missing_skills)}.
Target role: {role}.
Return a concise 3-step plan with resources and small projects.
"""
        resp = genai.generate(model="models/gemini-2.5-pro", prompt=prompt, max_output_tokens=500)
        # older/other libs have different APIs; adjust if needed.
        return resp.text if hasattr(resp, "text") else str(resp)
    except Exception as e:
        # Return a high-quality deterministic fallback plan
        return _fallback_plan(user_skills, missing_skills, role, err=str(e))

def _fallback_plan(user_skills, missing_skills, role, err=""):
    plan = f"Note: LLM not available or error: {err}\n\n"
    plan += f"3-step practical learning plan to target {role}:\n\n"
    plan += "1) Foundation (2-3 weeks): Learn core topics: " + ", ".join(missing_skills[:3]) + ". Resources: Coursera/YouTube tutorials. Do small hands-on exercises.\n\n"
    plan += "2) Implementation (3-4 weeks): Build mini-projects using the missing skills (one small project per skill). Add code to GitHub and write README explaining approach.\n\n"
    plan += "3) Capstone (2 weeks): Integrate knowledge into a single project relevant to the target role (e.g., fine-tune a model / end-to-end pipeline). Share results and metrics.\n"
    return plan
