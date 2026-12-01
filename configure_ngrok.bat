@echo off
setlocal EnableExtensions
set "PATH=%LOCALAPPDATA%\Microsoft\WinGet\Links;%PATH%"
title TAWFIR - Configuration securisee Ngrok

where ngrok >nul 2>&1
if errorlevel 1 (
  echo Ngrok est introuvable. Executez d'abord l'installation depuis Windows.
  pause
  exit /b 1
)

echo.
echo =====================================================
echo  Configuration securisee de Ngrok pour TAWFIR
echo =====================================================
echo Votre navigateur va ouvrir la page officielle Ngrok.
echo Copiez votre authtoken, puis collez-le ici.
echo Le jeton reste uniquement sur votre PC et n'est jamais ajoute au projet.
echo.
start "Ngrok Dashboard" "https://dashboard.ngrok.com/get-started/your-authtoken"
set /p "NGROK_TOKEN=Collez votre authtoken Ngrok : "
if "%NGROK_TOKEN%"=="" (
  echo Aucun jeton saisi. Configuration annulee.
  pause
  exit /b 1
)
ngrok config add-authtoken "%NGROK_TOKEN%"
set "NGROK_TOKEN="
if errorlevel 1 (
  echo Echec de l'authentification Ngrok. Verifiez le jeton puis recommencez.
  pause
  exit /b 1
)
echo.
echo Configuration reussie. Vous pouvez maintenant double-cliquer sur run_tawfir.bat.
pause
