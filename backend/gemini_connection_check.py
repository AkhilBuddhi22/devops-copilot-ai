import os
from pathlib import Path
from dotenv import load_dotenv
from google import genai

# Load environment variables
load_dotenv(Path(__file__).resolve().parent / ".env")

api_key = os.getenv("GEMINI_API_KEY")

print("=" * 60)
print("DEVOPS COPILOT AI - GEMINI CONNECTIVITY TEST")
print("=" * 60)

if not api_key:
    print("ERROR: Gemini API key not found.")
    raise SystemExit(1)

print("API key loaded successfully.")

try:
    client = genai.Client(api_key=api_key)

    print("\nConnecting to Gemini API...")
    print("\nAvailable text generation models:\n")

    count = 0

    for model in client.models.list():
        if "generateContent" in (model.supported_actions or []):
            print(model.name)
            count += 1

    print(f"\nTotal text generation models: {count}")
    print("Gemini API connection successful.")

except Exception as error:
    print("\nGemini API connection failed.")
    print(f"Error type: {type(error).__name__}")
    print("Check your API key, network and project permissions.")
    raise SystemExit(1)

print("=" * 60)