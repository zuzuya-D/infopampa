@echo off
title InfoPampa (pruebas locales)
cd /d "%~dp0"
echo Iniciando InfoPampa en modo de pruebas...
echo Cuando aparezca la direccion local, abre http://127.0.0.1:4200/?emulador=1
echo Para apagar todo, cierra esta ventana o pulsa Ctrl+C.
start "" cmd /c "timeout /t 40 >nul && start http://127.0.0.1:4200/?emulador=1"
npm run local
