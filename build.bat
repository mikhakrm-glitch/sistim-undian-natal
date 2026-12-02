@echo off
chcp 65001 >nul
title Build Pengundian Natal (portable)
cd /d "%~dp0"
if not exist "node_modules\electron" (
  echo Dependency belum terpasang. Jalankan setup.bat dulu.
  pause
  exit /b 1
)
echo Membuat versi portable...
call npm run build
if errorlevel 1 ( echo [X] Build gagal. & pause & exit /b 1 )
copy /y "PANDUAN-PANITIA.txt" "dist\Pengundian-Natal-win32-x64\PANDUAN-PANITIA.txt" >nul
echo.
echo ============================================================
echo  [OK] Selesai! Salin SELURUH folder ini ke laptop gereja:
echo       dist\Pengundian-Natal-win32-x64
echo  Lalu klik dua kali: Pengundian-Natal.exe
echo  (Laptop gereja tidak perlu Node.js / internet.)
echo ============================================================
explorer "dist\Pengundian-Natal-win32-x64"
pause
