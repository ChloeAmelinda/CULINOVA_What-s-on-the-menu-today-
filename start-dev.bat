@echo off
setlocal EnableExtensions DisableDelayedExpansion
chcp 65001 >nul

set "ROOT_DIR=%~dp0"
if "%ROOT_DIR:~-1%"=="\" set "ROOT_DIR=%ROOT_DIR:~0,-1%"

echo ============================================================================
echo   CULINOVA DEV LAUNCHER (Windows — Khong can cai concurrently)
echo   Backend : http://localhost:8080  [BACKEND]
echo   Frontend: http://localhost:5173  [FRONTEND]
echo   Nhan Ctrl+C de dung ca 2 dich vu.
echo ============================================================================

if exist "%ROOT_DIR%\.env" (
    echo [ENV] Dang nap bien moi truong tu "%ROOT_DIR%\.env" ...
    for /f "usebackq tokens=1* delims==" %%A in ("%ROOT_DIR%\.env") do (
        set "K=%%A"
        set "V=%%B"
        setlocal EnableDelayedExpansion
        for /f "tokens=* delims= " %%K in ("!K!") do set "K=%%K"
        if defined K (
            if not "!K:~0,1!"=="#" (
                if "!V:~0,1!"=="^"" if "!V:~-1!"=="^"" set "V=!V:~1,-1!"
                for /f "delims=" %%E in ("!K!=!V!") do (
                    endlocal
                    set "%%E"
                    setlocal EnableDelayedExpansion
                )
            )
        )
        endlocal
    )
) else (
    echo [ENV] Khong tim thay file .env o thu muc goc — dang dung gia tri mac dinh local.
)

if not defined PORT set "PORT=8080"
if not defined SERVER_PORT set "SERVER_PORT=%PORT%"
if not defined VITE_API_TARGET set "VITE_API_TARGET=http://localhost:%PORT%"
if not defined VITE_API_BASE_URL set "VITE_API_BASE_URL=http://localhost:%PORT%/api/v1"

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$root = '%ROOT_DIR%';" ^
  "$port = $env:PORT;" ^
  "$be = Start-Job -ScriptBlock { param($r,$p) Set-Location (Join-Path $r 'backend'); & .\mvnw.cmd spring-boot:run \"-Dspring-boot.run.arguments=--server.port=$p\" 2>&1 } -ArgumentList $root,$port;" ^
  "$fe = Start-Job -ScriptBlock { param($r) Set-Location (Join-Path $r 'frontend'); & npm.cmd run dev -- --port 5173 2>&1 } -ArgumentList $root;" ^
  "try {" ^
  "  while ($be.State -eq 'Running' -or $fe.State -eq 'Running') {" ^
  "    Receive-Job -Job $be | ForEach-Object { Write-Host ('[BACKEND]  ' + $_) -ForegroundColor Cyan };" ^
  "    Receive-Job -Job $fe | ForEach-Object { Write-Host ('[FRONTEND] ' + $_) -ForegroundColor Magenta };" ^
  "    Start-Sleep -Milliseconds 150;" ^
  "  }" ^
  "  Receive-Job -Job $be | ForEach-Object { Write-Host ('[BACKEND]  ' + $_) -ForegroundColor Cyan };" ^
  "  Receive-Job -Job $fe | ForEach-Object { Write-Host ('[FRONTEND] ' + $_) -ForegroundColor Magenta };" ^
  "} finally {" ^
  "  Stop-Job -Job $be,$fe -ErrorAction SilentlyContinue;" ^
  "  Remove-Job -Job $be,$fe -Force -ErrorAction SilentlyContinue;" ^
  "}"

endlocal

