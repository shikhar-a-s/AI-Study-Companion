@echo off
cd /d "%~dp0"
title AI PDF Summarizer

echo.
echo ============================================================
echo   AI-Powered PDF Summarizer - REVA University
echo ============================================================
echo.

:: Kill any existing server processes on these ports to avoid conflicts
echo Clearing any old server processes...
for /f "tokens=5" %%p in ('netstat -ano 2^>nul ^| findstr ":8000 " ^| findstr LISTENING') do (
    taskkill /F /PID %%p >nul 2>&1
)
for /f "tokens=5" %%p in ('netstat -ano 2^>nul ^| findstr ":5173 " ^| findstr LISTENING') do (
    taskkill /F /PID %%p >nul 2>&1
)
timeout /t 1 /nobreak >nul

:: Create data directories
if not exist "data\uploads" mkdir "data\uploads"
if not exist "data\chroma_db" mkdir "data\chroma_db"

:: Launch Backend in new CMD window
echo Starting Backend on http://localhost:8000 ...
start "Backend - FastAPI" cmd /k "%~dp0backend\run.bat"

:: Wait for backend to start
timeout /t 4 /nobreak >nul

:: Launch Frontend in new CMD window
echo Starting Frontend on http://localhost:5173 ...
start "Frontend - Vite" cmd /k "%~dp0frontend\run.bat"

:: Wait for frontend to start
timeout /t 6 /nobreak >nul

:: Open browser
echo Opening browser...
start "" http://localhost:5173

echo.
echo ============================================================
echo   Servers are running!
echo   Backend:  http://localhost:8000
echo   Frontend: http://localhost:5173
echo   API Docs: http://localhost:8000/docs
echo.
echo   Close the Backend and Frontend windows to stop servers.
echo ============================================================
echo.
pause
