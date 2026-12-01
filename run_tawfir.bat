@echo off
setlocal EnableExtensions EnableDelayedExpansion
if /I not "%~1"=="--run" (
  start "TAWFIR - Console de lancement" "%ComSpec%" /k call "%~f0" --run
  exit /b
)
shift
title TAWFIR - Demarrage complet
set "ROOT=%~dp0"
set "PATH=%LOCALAPPDATA%\Microsoft\WinGet\Links;%PATH%"
cd /d "%ROOT%"

echo.
echo ===========================================================
echo   TAWFIR - LANCEUR COMPLET (ne fermez pas cette fenetre)
echo ===========================================================
echo.

set "DOCKER_EXE=docker"
where docker >nul 2>&1
if errorlevel 1 (
  if exist "%ProgramFiles%\Docker\Docker\resources\bin\docker.exe" set "DOCKER_EXE=%ProgramFiles%\Docker\Docker\resources\bin\docker.exe"
)

"%DOCKER_EXE%" version >nul 2>&1
if errorlevel 1 (
  if exist "%ProgramFiles%\Docker\Docker\Docker Desktop.exe" (
    echo [INFO] Docker Desktop est en cours de demarrage...
    start "Docker Desktop" "%ProgramFiles%\Docker\Docker\Docker Desktop.exe"
    echo Attente de Docker ^(maximum 90 secondes^)...
    for /L %%I in (1,1,18) do (
      timeout /t 5 /nobreak >nul
      "%DOCKER_EXE%" version >nul 2>&1 && goto :docker_ready
    )
  )
  echo.
  echo [ERREUR] Docker Desktop est indispensable et n'est pas pret.
  echo Installez puis ouvrez Docker Desktop, attendez "Engine running",
  echo puis double-cliquez de nouveau sur ce fichier.
  echo.
  pause
  exit /b 1
)

:docker_ready
where python >nul 2>&1 || goto :python_missing
where npm >nul 2>&1 || goto :npm_missing

if not exist ".env" copy /Y ".env.example" ".env" >nul

echo [1/5] Demarrage des services Docker...
"%DOCKER_EXE%" compose up -d
if errorlevel 1 goto :docker_problem

echo [2/5] Preparation des paquets Python...
python -m pip install -q -r "01_simulator\requirements.txt" -r "02_infrastructure\requirements.txt" -r "03_backend\requirements.txt"
if errorlevel 1 goto :python_problem

if not exist "03_backend\models\ENS.joblib" (
  echo [3/5] Entrainement des modeles IA...
  python "03_backend\train_ai.py"
) else (
  echo [3/5] Modeles IA prets.
)

if not exist "04_frontend\node_modules" (
  echo [4/5] Installation du frontend...
  pushd "04_frontend"
  call npm install
  popd
)

echo Attente du broker MQTT...
timeout /t 6 /nobreak >nul
echo [5/5] Ouverture des services dans de nouvelles fenetres...
start "TAWFIR - MQTT vers InfluxDB" cmd.exe /k "cd /d ""%ROOT%"" ^&^& python 02_infrastructure\mqtt_to_influx.py"
start "TAWFIR - API FastAPI et IA" cmd.exe /k "cd /d ""%ROOT%\03_backend"" ^&^& python -m uvicorn main:app --host 0.0.0.0 --port 8000"
start "TAWFIR - Simulateur fuite ENS" cmd.exe /k "cd /d ""%ROOT%"" ^&^& python 01_simulator\simulator.py --leak-site ENS"
start "TAWFIR - Frontend local" cmd.exe /k "cd /d ""%ROOT%\04_frontend"" ^&^& npm run dev"

where ngrok >nul 2>&1
if not errorlevel 1 (
  ngrok config check >nul 2>&1
  if errorlevel 1 (
    echo [NGROK] Installe mais non configure. Double-cliquez sur configure_ngrok.bat une fois.
  ) else (
    start "TAWFIR - Tunnel Ngrok API" cmd.exe /k "ngrok http 8000"
    echo [NGROK] Une fenetre Ngrok est ouverte. Copiez son URL HTTPS dans le dashboard Vercel.
  )
) else (
  echo [INFO] Ngrok non trouve : le site Vercel ne recevra pas les donnees avant son installation.
  echo Installez Ngrok puis relancez ce fichier pour ouvrir le tunnel automatiquement.
)

echo.
echo SUCCES : http://localhost:3000  ^|  API : http://localhost:8000/docs
echo Gardez les fenetres TAWFIR ouvertes pendant la demonstration.
echo.
pause
exit /b 0

:python_missing
echo [ERREUR] Python est introuvable dans le PATH.
pause
exit /b 1
:npm_missing
echo [ERREUR] Node.js/npm est introuvable dans le PATH.
pause
exit /b 1
:docker_problem
echo [ERREUR] Docker Compose a echoue. Verifiez Docker Desktop.
pause
exit /b 1
:python_problem
echo [ERREUR] L'installation Python a echoue. Consultez le message ci-dessus.
pause
exit /b 1
