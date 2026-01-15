# Backend Server Startup Script
cd C:\graphrag_engine
$env:PYTHONPATH = "C:\graphrag_engine"
python -m uvicorn server.main:app --host 0.0.0.0 --port 8000 --reload

