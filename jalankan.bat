@echo off
chcp 65001 >nul
cd /d "%~dp0"
rem Jika versi portable sudah dibuat, jalankan itu (tidak butuh Node.js).
if exist "dist\Pengundian-Natal-win32-x64\Pengundian-Natal.exe" (
  start "" "dist\Pengundian-Natal-win32-x64\Pengundian-Natal.exe"
  exit /b 0
)
if not exist "node_modules\electron" (
  echo Dependency belum terpasang. Jalankan setup.bat dulu.
  pause
  exit /b 1
)
call npm start
