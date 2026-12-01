@echo off
setlocal EnableExtensions
if /I not "%~1"=="--console" (
  start "TAWFIR - Lancement" cmd /k ""%~f0" --console"
  exit /b
)
shift
title TAWFIR - Lanceur complet
set "ROOT=%~dp0"
cd /d "%ROOT%"

echo.
echo ======================================================
echo   TAWFIR - Demarrage de la plateforme IoT + IA
echo ======================================================
echo.

where docker >nul 2>&1
if errorlevel 1 (
  if exist "%ProgramFiles%\Docker\Docker\Docker Desktop.exe" (
    echo [INFO] Demarrage de Docker Desktop...
    start "Docker Desktop" "%ProgramFiles%\Docker\Docker\Docker Desktop.exe"
    echo Attente de Docker Desktop. Relancez ce fichier dans une minute si necessaire.
  ) else (
    echo [ERREUR] Docker Desktop n'est pas installe.
    echo Installez Docker Desktop puis relancez ce fichier.
  )
  pause
  exit /b 1
)

where python >nul 2>&1
if errorlevel 1 (
  echo [ERREUR] Python n'est pas disponible dans le PATH.
  pause
  exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
  echo [ERREUR] Node.js/npm n'est pas disponible dans le PATH.
  pause
  exit /b 1
)

if not exist ".env" (
  copy ".env.example" ".env" >nul
  echo [OK] Fichier .env cree depuis .env.example
)

echo [1/6] Demarrage de Mosquitto et InfluxDB...
docker compose up -d
if errorlevel 1 (
  echo [ERREUR] Docker Compose n'a pas pu demarrer.
  pause
  exit /b 1
)

echo [2/6] Verification des dependances Python...
python -m pip install -q -r "01_simulator\requirements.txt"
python -m pip install -q -r "02_infrastructure\requirements.txt"
python -m pip install -q -r "03_backend\requirements.txt"

if not exist "03_backend\models" (
  echo [3/6] Entrainement des modeles IA...
  python "03_backend\train_ai.py"
) else (
  echo [3/6] Modeles IA deja presents.
)

if not exist "04_frontend\node_modules" (
  echo [4/6] Installation des dependances frontend...
  pushd "04_frontend"
  call npm install
  popd
) else (
  echo [4/6] Dependances frontend deja presentes.
)

echo Attente du demarrage des services Docker...
timeout /t 8 /nobreak >nul

echo [5/6] Ouverture des services TAWFIR...
start "TAWFIR - Pont MQTT vers InfluxDB" cmd /k "cd /d ""%ROOT%"" && python 02_infrastructure\mqtt_to_influx.py"
start "TAWFIR - API IA FastAPI" cmd /k "cd /d ""%ROOT%\03_backend"" && python -m uvicorn main:app --host 0.0.0.0 --port 8000"
start "TAWFIR - Simulateur MQTT" cmd /k "cd /d ""%ROOT%"" && python 01_simulator\simulator.py --leak-site ENS"
start "TAWFIR - Dashboard Next.js" cmd /k "cd /d ""%ROOT%\04_frontend"" && npm run dev"

echo [6/6] Services lances dans quatre nouvelles fenetres.
echo.
echo Dashboard : http://localhost:3000
echo API       : http://localhost:8000/docs
echo.
echo Pour arreter : fermez les quatre fenetres TAWFIR puis executez :
echo docker compose down
pause
