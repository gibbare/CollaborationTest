@echo off
title Colab Workspace

:: Find the directory this bat file lives in
cd /d "%~dp0"

:: Check Node is installed
where node >nul 2>&1 || (
    echo ERROR: Node.js is not installed. Please install it from https://nodejs.org
    pause
    exit /b 1
)

:: Install dependencies if node_modules is missing
if not exist "node_modules" (
    echo Installing server dependencies...
    call npm install
)
if not exist "client\node_modules" (
    echo Installing client dependencies...
    cd client && call npm install && cd ..
)

:: Build the client if dist is missing
if not exist "dist\index.html" (
    echo Building Colab frontend...
    call npm run build
)

:: Start the server in the background and open the browser
echo.
echo  Starting Colab at http://localhost:3001
echo  Close this window to stop the server.
echo.

:: Open browser after a short delay
start "" /b cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:3001"

:: Run the server (keeps this window alive)
node --no-warnings server/index.js
