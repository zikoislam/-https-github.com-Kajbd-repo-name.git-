@echo off
cd /d "%~dp0"
echo Starting KaajBD Dev Server...
start "" http://localhost:3000
npm run dev
pause
