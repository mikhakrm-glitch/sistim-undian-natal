@echo off
chcp 65001 >nul
title Setup Pengundian Natal
cd /d "%~dp0"
echo ============================================
echo   SETUP - Pengundian Doorprize Natal
echo ============================================
where node >nul 2>nul
if errorlevel 1 (
  echo [X] Node.js belum terpasang.
  echo     Unduh versi LTS dari https://nodejs.org lalu jalankan setup.bat lagi.
  pause
  exit /b 1
)
for /f "delims=" %%v in ('node -v') do echo [OK] Node.js %%v
echo.
echo Mengunduh dependency (butuh internet, sekali saja)...
call npm install
if errorlevel 1 ( echo [X] npm install gagal. & pause & exit /b 1 )
if not exist "node_modules\electron\dist\electron.exe" (
  echo Mengunduh Electron...
  node node_modules\electron\install.js
)
echo.
echo Menguji logika undian...
call npm test
echo.
echo [OK] Setup selesai. Jalankan "jalankan.bat" untuk mencoba,
echo      atau "build.bat" untuk membuat versi portable (untuk laptop gereja).
pause
