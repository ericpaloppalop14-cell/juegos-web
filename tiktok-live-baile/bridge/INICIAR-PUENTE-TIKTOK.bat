@echo off
chcp 65001 >nul
setlocal EnableExtensions EnableDelayedExpansion
cd /d "%~dp0"
title Puente TikTok LIVE - Discoteca con portero

echo.
echo  ============================================================
echo    PUENTE TIKTOK LIVE  -  Discoteca con portero
echo  ============================================================
echo.
echo   Este programa pasa los regalos, likes y comentarios de tu
echo   directo de TikTok al juego. Deja esta ventana ABIERTA
echo   mientras estes en directo.
echo.

rem ---- 1. Comprobar Node.js ----
rem Buscar Node.js tambien en sus carpetas habituales por si Windows aun no ha actualizado el PATH
if exist "%~dp0node-portable\node.exe" set "PATH=%~dp0node-portable;%PATH%"
if exist "%ProgramFiles%\nodejs\node.exe" set "PATH=%ProgramFiles%\nodejs;%PATH%"
if exist "%ProgramFiles(x86)%\nodejs\node.exe" set "PATH=%ProgramFiles(x86)%\nodejs;%PATH%"
if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"
where node >nul 2>&1
if errorlevel 1 (
  echo  ------------------------------------------------------------
  echo    FALTA INSTALAR NODE.JS
  echo  ------------------------------------------------------------
  echo.
  echo    1. Abre esta pagina en el navegador:  https://nodejs.org
  echo    2. Descarga la version LTS e instalala ^(siguiente, siguiente^).
  echo    3. Cuando termine, vuelve a hacer doble clic en este archivo.
  echo.
  pause
  exit /b 1
)

rem ---- 2. Instalar dependencias la primera vez ----
if not exist "node_modules\tiktok-live-connector" (
  echo   Primera vez: instalando lo necesario. Puede tardar un minuto...
  echo.
  call npm install
  if errorlevel 1 (
    echo.
    echo   No se pudo instalar. Comprueba que tienes internet y vuelve a probar.
    echo.
    pause
    exit /b 1
  )
  echo.
  echo   Instalacion terminada.
  echo.
)

rem ---- 3. Usuario de TikTok ----
set "ULTIMO="
if exist "ultimo-usuario.txt" set /p ULTIMO=<ultimo-usuario.txt
if defined ULTIMO set "ULTIMO=!ULTIMO: =!"

:preguntar
set "USUARIO="
if defined ULTIMO (
  echo   Ultimo usuario usado: !ULTIMO!
  set /p "USUARIO=  Pulsa Enter para usar !ULTIMO!, o escribe otro usuario de TikTok (sin @): "
) else (
  set /p "USUARIO=  Escribe tu usuario de TikTok (sin @) y pulsa Enter: "
)
if not defined USUARIO if defined ULTIMO set "USUARIO=!ULTIMO!"
if defined USUARIO set "USUARIO=!USUARIO:@=!"
if defined USUARIO set "USUARIO=!USUARIO: =!"
if not defined USUARIO (
  echo.
  echo   No has escrito ningun usuario. Pruebalo otra vez.
  echo.
  goto preguntar
)
>"ultimo-usuario.txt" echo !USUARIO!

rem ---- 4. Enlace para OBS / TikTok LIVE Studio ----
echo.
echo  ============================================================
echo    ENLACE PARA PEGAR EN OBS / TIKTOK LIVE STUDIO
echo  ============================================================
echo.
echo  https://ericpaloppalop14-cell.github.io/juegos-web/tiktok-live-baile/?sim=0^&lite=1^&ws=ws://localhost:8765
echo.
echo   Fuente: Navegador    Ancho: 1080    Alto: 1920    FPS: 30
echo.
echo   PASOS:
echo    1. Empieza tu directo en TikTok.
echo    2. En OBS o TikTok LIVE Studio anade una fuente Navegador,
echo       pega el enlace de arriba y pon 1080 x 1920, 30 fps.
echo    3. Deja ESTA ventana abierta mientras dure el directo.
echo.
echo   Conectando con @!USUARIO! ...
echo   Para parar el puente, cierra esta ventana o pulsa Ctrl+C.
echo  ============================================================
echo.

set "TIKTOK_USER=!USUARIO!"
node server.js
set "ERR=!errorlevel!"

echo.
if not "!ERR!"=="0" (
  echo   El puente se ha cerrado con un error ^(mira el mensaje de arriba^).
) else (
  echo   El puente se ha cerrado.
)
echo.
pause
exit /b !ERR!
