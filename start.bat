@echo off
title LifeLink — Blood Donation Management System
echo ==============================================================
echo   LIFELINK — BLOOD DONATION MANAGEMENT SYSTEM
echo   BTech CSE326 Academic Capstone Project
echo ==============================================================
echo.
echo Starting local web server on http://localhost:8080...
echo.
cd /d "%~dp0"
powershell -ExecutionPolicy Bypass -File server.ps1
pause
