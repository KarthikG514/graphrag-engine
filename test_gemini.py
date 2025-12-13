#!/usr/bin/env python3
"""
Quick test script to verify Gemini API key and model access.
"""

import os
import sys
import google.generativeai as genai

# Load API key from .env or environment
try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

api_key = os.getenv("LLM_API_KEY") or os.getenv("GOOGLE_API_KEY")

if not api_key:
    print("ERROR: LLM_API_KEY not found in environment or .env file")
    sys.exit(1)

print(f"Using API key: {api_key[:10]}...{api_key[-4:]}")
print()

# Configure Gemini
try:
    genai.configure(api_key=api_key)
    print("SUCCESS: Gemini client configured successfully")
except Exception as e:
    print(f"FAILED: Failed to configure Gemini: {e}")
    sys.exit(1)

# Test different models (using available models from list)
models_to_test = ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-pro-latest", "gemini-2.0-flash-001"]

for model_name in models_to_test:
    print(f"\nTesting model: {model_name}")
    try:
        model = genai.GenerativeModel(model_name)
        response = model.generate_content("Say hello in one word")
        
        if response.text:
            print(f"SUCCESS: {model_name} works! Response: {response.text.strip()}")
        else:
            print(f"WARNING: {model_name} responded but no text returned")
            if hasattr(response, "candidates"):
                for i, c in enumerate(response.candidates):
                    print(f"   Candidate {i}: finish_reason={getattr(c, 'finish_reason', None)}")
    except Exception as e:
        print(f"FAILED: {model_name} failed: {e}")

print("\n" + "="*50)
print("Test complete!")

