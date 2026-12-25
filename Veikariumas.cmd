@echo off
rem Dukart paspausk: atsivers tavo miestas. Uzdarius si langa, jis issijungia.
chcp 65001 >nul
title Veikariumas
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 goto nera
node server\paleisti.mjs
if errorlevel 1 pause
exit /b
:nera
echo Reikia Node.js 20 ar naujesnio: https://nodejs.org
pause
