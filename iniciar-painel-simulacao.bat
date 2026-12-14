@echo off
rem Modo simulacao: agentes falsos, sem gastar limite. Viagens de teste em viagens-teste\
cd /d "%~dp0"
set PAINEL_SIMULACAO=1
set PAINEL_PORTA=3738
rem Abre no Google Chrome como janela de aplicativo; sem Chrome, usa o navegador padrao
set "CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" set "CHROME=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" set "CHROME=%LocalAppData%\Google\Chrome\Application\chrome.exe"
if exist "%CHROME%" (start "" "%CHROME%" --app=http://localhost:3738) else (start "" "http://localhost:3738")
node painel\server.js
pause
