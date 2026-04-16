@echo off
echo.
echo =========================================
echo 🎬 NurStream - Setup Script
echo =========================================
echo.

echo 📦 Setting up Backend...
cd backend
call npm install
echo ✅ Backend dependencies installed

echo.
echo 📦 Setting up Frontend...
cd ..\frontend
call npm install
echo ✅ Frontend dependencies installed

echo.
echo =========================================
echo ✨ Setup Complete!
echo =========================================
echo.
echo 🚀 To start the project:
echo.
echo Terminal 1 (Backend):
echo   cd backend
echo   npm run dev
echo.
echo Terminal 2 (Frontend):
echo   cd frontend
echo   npm run dev
echo.
echo Then open http://localhost:3000 in your browser
echo.
pause
