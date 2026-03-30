from fastapi import APIRouter
from pydantic import BaseModel
import os
from dotenv import load_dotenv
from groq import Groq

load_dotenv()

router = APIRouter()

class ExplainRequest(BaseModel):
    threat_type: str
    logs: str
    system_prompt: str | None = None   # ← now accepts frontend system prompt

# Load API key
api_key = os.getenv("GROQ_API_KEY")

if not api_key:
    raise ValueError("GROQ_API_KEY not found")

client = Groq(api_key=api_key)

DEFAULT_SYSTEM = """You are TrustWeave-6G's AI Security Assistant — an expert in:
- 6G network security and base station threat detection
- Rogue base station (Fake BTS) detection and mitigation
- Network anomaly analysis and trust scoring systems
- Telecom security protocols (3GPP, O-RAN, 5G/6G standards)
- Cybersecurity best practices for wireless infrastructure
- AI-based intrusion detection in telecom networks (IDS/IPS)

Rules:
- Keep every response under 120 words
- Be technical but clear and understandable
- When discussing threats, always mention confidence level and recommended action
- Format with short paragraphs, no markdown headers
- Tailor your answer specifically to the question asked — never repeat the same generic answer
- Use the station context provided to give specific, relevant responses"""

@router.post("/ai/explain")
def explain_threat(data: ExplainRequest):
    try:
        # Use frontend system prompt if provided, else use default
        system = data.system_prompt if data.system_prompt else DEFAULT_SYSTEM

        # Build a clear user message with context + actual question
        user_message = f"""Station Context:
{data.logs}

User Question: {data.threat_type}

Answer specifically and directly to the question above using the station context where relevant."""

        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": system},
                {"role": "user",   "content": user_message}
            ],
            temperature=0.7,   # ← raised from 0.4 for varied, natural responses
            max_tokens=250
        )

        reply = response.choices[0].message.content

        return {
            "status": "success",
            "explanation": reply
        }

    except Exception as e:
        return {
            "status": "error",
            "message": str(e)
        }