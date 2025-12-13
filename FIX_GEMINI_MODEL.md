# Fix Gemini Model Error

## Quick Fix

The error occurs because `gemini-1.5-flash` might not be available with your API key or API version.

### Solution 1: Update .env file (Recommended)

Edit your `.env` file and change:

```env
LLM_MODEL=gemini-pro
```

This is the most stable and widely available Gemini model.

### Solution 2: Try Alternative Models

If `gemini-pro` doesn't work, try these in your `.env`:

```env
# Option 1: Gemini Pro (most stable)
LLM_MODEL=gemini-pro

# Option 2: Gemini 1.5 Pro (if available)
LLM_MODEL=gemini-1.5-pro

# Option 3: Gemini 1.5 Flash (if available with your API key)
LLM_MODEL=gemini-1.5-flash
```

### After Updating

1. **Restart the backend server** (the frontend can keep running)
2. **Test a query** in the frontend

The server should automatically reload, but if you see errors, restart it manually:

```bash
# Stop the current server (Ctrl+C)
# Then restart:
python run_backend.py
# or
npm run dev:backend
```

## Verify Your API Key

Make sure your Google AI Studio API key is valid:
- Go to https://aistudio.google.com/apikey
- Verify your API key is active
- Check which models are available for your API key

## Still Having Issues?

If none of the models work, you can switch to OpenAI:

1. Update `.env`:
   ```env
   LLM_PROVIDER=openai
   LLM_MODEL=gpt-3.5-turbo
   LLM_API_KEY=your_openai_key
   EMBEDDING_API_KEY=your_openai_key
   EMBEDDING_MODEL=text-embedding-3-small
   ```

2. Restart the backend server

