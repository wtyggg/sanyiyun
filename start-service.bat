@echo off
chcp 65001 >nul
title Sanyiyun Employment Platform

echo.
echo ==========================================
echo       Sanyiyun Employment Platform       
echo ==========================================
echo.

rem Check if Node.js is installed
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not installed!
    echo Please install Node.js first from https://nodejs.org/
    echo.
    pause
    exit /b 1
)

rem Check npm dependencies
if not exist "node_modules" (
    echo [INFO] Node modules not found, installing dependencies...
    echo This may take a few minutes...
    echo.
    call npm install
    if %errorlevel% neq 0 (
        echo [ERROR] Failed to install dependencies!
        echo.
        pause
        exit /b 1
    )
    echo [SUCCESS] Dependencies installed successfully!
    echo.
)

rem Check .env file
if not exist ".env" (
    echo [INFO] .env file not found, checking for .env.example...
    if exist ".env.example" (
        echo [INFO] Copying .env.example to .env...
        copy ".env.example" ".env" >nul
        echo [WARNING] Please edit .env file with your actual configuration!
    ) else (
        echo [WARNING] .env file not found. Using default configuration.
    )
    echo.
)

rem Start the server
echo Starting server...
echo Service will run at http://localhost:8080
echo.
echo Note: Redis connection error is expected if Redis is not running
echo This will not affect the main functionality
echo.
echo Press Ctrl+C to stop the server
echo.
echo ==========================================
echo.

rem Run the server
npm start

if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Server exited with an error!
    echo.
    pause
)
