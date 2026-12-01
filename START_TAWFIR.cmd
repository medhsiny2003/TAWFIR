@echo off
rem Lanceur de secours : cette console reste toujours visible.
start "TAWFIR - Console de lancement" "%ComSpec%" /k call "%~dp0run_tawfir.bat" --run
