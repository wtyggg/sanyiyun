@echo off
chcp 65001 >nul
title Initialize Database

echo.
echo ==========================================
echo    Database Initialization Script
echo ==========================================
echo.

echo [WARNING] This script will reset the database!
echo All existing data will be lost!
echo.

choice /C YN /M "Do you want to continue"

if errorlevel 2 (
    echo.
    echo [INFO] Cancelled.
    pause
    exit /b 0
)

echo.
echo [INFO] Initializing database...

rem Check if MySQL is available
where mysql >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] MySQL client not found!
    echo Please install MySQL and add to PATH,
    echo or execute config/init.sql manually.
    echo.
    pause
    exit /b 1
)

rem Try to execute SQL script
mysql -u root -p123456 < config/init.sql 2>nul

if %errorlevel% neq 0 (
    echo [WARNING] Automatic initialization failed.
    echo.
    echo Please execute the following SQL file manually:
    echo config/init.sql
    echo.
    echo Common commands:
    echo   mysql -u root -p ^< config/init.sql
    echo.
    pause
    exit /b 1
)

echo.
echo [SUCCESS] Database initialized successfully!
echo.
pause
