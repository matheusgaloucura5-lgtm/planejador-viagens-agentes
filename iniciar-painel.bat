@echo off
cd /d "%~dp0"
set PAINEL_SIMULACAO=
set PAINEL_CLAUDE=
set PAINEL_PORTA=
rem Abre no Google Chrome como janela de aplicativo; sem Chrome, usa o navegador padrao
set "CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" set "CHROME=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" set "CHROME=%LocalAppData%\Google\Chrome\Application\chrome.exe"
if exist "%CHROME%" (start "" "%CHROME%" --app=http://localhost:3737) else (start "" "http://localhost:3737")
node painel\server.js
pause
