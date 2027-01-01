@echo off
title LifeLink — Blood Donation Management System
echo ==============================================================
echo   LIFELINK — BLOOD DONATION MANAGEMENT SYSTEM
echo   LifeLink - Community Blood Donation Platform
echo ==============================================================
echo.
echo Starting local web server on http://localhost:8090...
echo.
cd /d "%~dp0"
powershell -ExecutionPolicy Bypass -File server.ps1
pause
