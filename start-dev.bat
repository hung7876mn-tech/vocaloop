@echo off
title VocabLoop - Starting BE + FE
echo ====================================
echo   VOCABLOOP - STARTING SERVERS
echo ====================================
echo.

echo [1/2] Starting Backend (port 3000)...
start "BE - VocabLoop" cmd /c "cd /d "%~dp0be" && npm run start:dev"

echo Backend is ready!

echo [2/2] Starting Frontend (port 5173)...
start "FE - VocabLoop" cmd /c "cd /d "%~dp0fe" && npm run dev"

echo.
echo ====================================
echo   OPEN http://localhost:5173
echo ====================================
echo.
start http://localhost:5173

echo Both servers started!
echo Close this window to keep servers running.
echo To stop, close the two server windows.
pause
