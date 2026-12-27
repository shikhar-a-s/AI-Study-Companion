@echo off
cd /d "%~dp0"
title AI PDF Summarizer - Backend
set PYTHONPATH=%~dp0
call venv\Scripts\activate.bat
echo Starting FastAPI backend at http://localhost:8000...
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
pause
