from ..config import GEMINI_API_KEY
import json

def generate_interview_questions(role: str, resume_context: str, count: int = 5) -> list[str]:
    """
    Generates a list of interview questions based on the role and resume.
    """
    if not GEMINI_API_KEY:
        return [
            f"Why do you want to apply for the {role} position?",
            "Describe a challenging project you worked on.",
            "What are your strengths and weaknesses?",
        ]
        
    try:
        import google.generativeai as genai
        genai.configure(api_key=GEMINI_API_KEY)
        model = genai.GenerativeModel("gemini-2.0-flash") # Efficient model
        
        prompt = f"""
        You are an expert technical interviewer. 
        Target Role: {role}
        Candidate Context: {resume_context[:2000]}
        
        Generate {count} interview questions. Mix of:
        1. Techncial conceptual questions relevant to the role.
        2. Behavioral questions based on their experience.
        3. Scenario-based problem solving.
        
        Return ONLY a JSON array of strings. Example: ["Question 1", "Question 2"]
        """
        
        response = model.generate_content(prompt)
        text = response.text.strip()
        
        # Clean up markdown code blocks if present
        if text.startswith("```json"):
            text = text.replace("```json", "").replace("```", "")
        elif text.startswith("```"):
            text = text.replace("```", "")
            
        questions = json.loads(text)
        return questions
    except Exception as e:
        print(f"Error generating questions: {e}")
        return [
            f"Tell me about your experience relevant to {role}.",
            "What is your preferred tech stack and why?",
            "Describe a time you solved a difficult bug.",
        ]

def evaluate_interview_answer(question: str, answer: str, role: str) -> dict:
    """
    Evaluates the candidate's answer and returns a dict with score and feedback.
    """
    if not GEMINI_API_KEY:
        return {
            "score": 7,
            "feedback": "AI evaluation unavailable. Good effort! Detailed feedback requires an API key.",
            "ideal_answer": "Standard professional response."
        }

    try:
        import google.generativeai as genai
        genai.configure(api_key=GEMINI_API_KEY)
        model = genai.GenerativeModel("gemini-2.0-flash")
        
        prompt = f"""
        Act as a hiring manager for a {role} position.
        
        Question: "{question}"
        Candidate Answer: "{answer}"
        
        Evaluate this answer. 
        Return a JSON object with:
        - "score": integer 1-10
        - "feedback": constructive feedback (max 2 sentences)
        - "ideal_points": what key points were missed (max 1 sentence)
        """
        
        response = model.generate_content(prompt)
        text = response.text.strip()
        
         # Clean up markdown code blocks if present
        if text.startswith("```json"):
            text = text.replace("```json", "").replace("```", "")
        elif text.startswith("```"):
            text = text.replace("```", "")
            
        result = json.loads(text)
        return result
    except Exception as e:
        print(f"Error evaluating answer: {e}")
        return {
            "score": 5,
            "feedback": "Error processing evaluation. Please try again.",
            "ideal_answer": "N/A"
        }
