import os
from pathlib import Path

from dotenv import load_dotenv
from google import genai
from google.genai import types

# Load environment variables
load_dotenv(Path(__file__).resolve().parent / ".env")

API_KEY = os.getenv("GEMINI_API_KEY")
MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")

print("=" * 60)
print("DEVOPS COPILOT AI - FIRST AI GENERATION TEST")
print("=" * 60)

if not API_KEY:
    print("ERROR: Gemini API key not found.")
    raise SystemExit(1)

prompt = """
You are a DevOps incident analysis assistant.

Analyse the following system monitoring incident:

Resource: Memory
Current utilization: 88.5%
Warning threshold: 75%
Critical threshold: 90%
Severity: WARNING
Occurrences: 3

Provide:

1. Incident explanation
2. Three potential root causes
3. Potential system impact
4. Three immediate troubleshooting steps
5. Two preventive recommendations

Distinguish observed facts from possible causes.
Do not invent information that is not provided.
Keep your response concise and practical.
"""

try:
    client = genai.Client(api_key=API_KEY)

    print(f"Selected model: {MODEL}")
    print("\nGenerating AI incident analysis...\n")

    response = client.models.generate_content(
        model=MODEL,
        contents=prompt,
        config=types.GenerateContentConfig(
            temperature=0.2,
            max_output_tokens=2048
        )
    )

    if not response.text:
        print("ERROR: Gemini returned no text.")
        raise SystemExit(1)

    print("AI GENERATED INCIDENT ANALYSIS")
    print("-" * 60)

    print(response.text)

    print("-" * 60)
    print("Gemini AI generation successful.")

except Exception as error:
    print("Gemini AI generation failed.")
    print(f"Error type: {type(error).__name__}")
    print(f"Error code: {getattr(error, 'code', 'Unknown')}")
    raise SystemExit(1)

print("=" * 60)