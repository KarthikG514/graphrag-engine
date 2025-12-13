#!/usr/bin/env python3
"""List available Gemini models for the API key."""

import os
import google.generativeai as genai

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

api_key = os.getenv("LLM_API_KEY") or os.getenv("GOOGLE_API_KEY")

if not api_key:
    print("ERROR: LLM_API_KEY not found")
    exit(1)

genai.configure(api_key=api_key)

print("Listing available Gemini models...")
print("="*60)

try:
    models = genai.list_models()
    for model in models:
        if 'generateContent' in model.supported_generation_methods:
            print(f"Model: {model.name}")
            print(f"  Display Name: {model.display_name}")
            print(f"  Description: {model.description}")
            print()
except Exception as e:
    print(f"ERROR listing models: {e}")
    print("\nTrying alternative method...")
    
    # Try direct API call
    import requests
    url = f"https://generativelanguage.googleapis.com/v1beta/models?key={api_key}"
    response = requests.get(url)
    if response.status_code == 200:
        data = response.json()
        print("Available models:")
        for model in data.get('models', []):
            if 'generateContent' in model.get('supportedGenerationMethods', []):
                print(f"  - {model.get('name', 'Unknown')}")

