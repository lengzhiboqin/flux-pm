@echo off
rem flux-pm production HTTPS site + API reverse proxy runner. Generated/installed by ops\windows\install-prod.ps1.
rem Defaults below are replaced with actual paths at install time; optional args: %1=ProdRoot %2=AppRoot.
setlocal
set "PROD_ROOT=__PROD_ROOT__"
set "APP_ROOT=__APP_ROOT__"
set "NODE_EXE=__NODE_EXE__"
if not "%~1"=="" set "PROD_ROOT=%~1"
if not "%~2"=="" set "APP_ROOT=%~2"
if not exist "%NODE_EXE%" set "NODE_EXE=node"
cd /d "%APP_ROOT%"
"%NODE_EXE%" "%APP_ROOT%\ops\prod-run.mjs" --role web --prod-root "%PROD_ROOT%" --app-root "%APP_ROOT%"
exit /b %ERRORLEVEL%
