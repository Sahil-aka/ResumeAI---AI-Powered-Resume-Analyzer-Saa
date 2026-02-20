import os
import json
import time

# ── Provider Config ─────────────────────────────────
# Set AI_PROVIDER in .env to "openai" or "gemini" (default: gemini)
AI_PROVIDER = os.getenv("AI_PROVIDER", "gemini").lower()

PROMPT_TEMPLATE = """
You are an expert resume analyzer and career coach. Analyze the following resume text and provide a structured evaluation.

Resume Text:
{text}

Provide the output in the following JSON format ONLY (no markdown backticks, no extra text):
{{
    "ats_score": <number 0-100>,
    "strengths": [<list of strings>],
    "weaknesses": [<list of strings>],
    "suggestions": [<list of strings>],
    "missing_keywords": [<list of strings>],
    "summary": "<short summary>"
}}
"""

def parse_ai_response(response_text: str) -> dict:
    """Clean and parse AI response JSON."""
    text = response_text.strip()
    if text.startswith("```json"):
        text = text[7:]
    if text.startswith("```"):
        text = text[3:]
    if text.endswith("```"):
        text = text[:-3]
    return json.loads(text.strip())


# ── Gemini Provider ─────────────────────────────────
async def analyze_with_gemini(text: str) -> dict:
    import google.generativeai as genai

    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        return {"error": "GEMINI_API_KEY not set in .env"}

    genai.configure(api_key=api_key)
    model = genai.GenerativeModel('gemini-2.0-flash')
    prompt = PROMPT_TEMPLATE.format(text=text)

    max_retries = 3
    for attempt in range(max_retries):
        try:
            response = model.generate_content(prompt)
            return parse_ai_response(response.text)
        except Exception as e:
            err = str(e)
            if "429" in err or "quota" in err.lower() or "rate" in err.lower():
                if attempt < max_retries - 1:
                    time.sleep((attempt + 1) * 15)
                    continue
                return {"error": "Gemini rate limit reached. Wait a minute and try again, or switch to OpenAI in .env (AI_PROVIDER=openai)."}
            return {"error": f"Gemini error: {err[:200]}"}
    return {"error": "Gemini analysis failed after retries."}


# ── OpenAI Provider ─────────────────────────────────
async def analyze_with_openai(text: str) -> dict:
    from openai import OpenAI

    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        return {"error": "OPENAI_API_KEY not set in .env"}

    client = OpenAI(api_key=api_key)
    prompt = PROMPT_TEMPLATE.format(text=text)

    try:
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": "You are an expert resume analyzer. Respond ONLY with valid JSON."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.3,
        )
        return parse_ai_response(response.choices[0].message.content)
    except Exception as e:
        return {"error": f"OpenAI error: {str(e)[:200]}"}


# ── Main Entry Point ───────────────────────────────
async def analyze_resume(text: str) -> dict:
    if AI_PROVIDER == "openai":
        return await analyze_with_openai(text)
    else:
        return await analyze_with_gemini(text)
