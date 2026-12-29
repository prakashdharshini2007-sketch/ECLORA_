$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$venvCandidates = @(
  (Join-Path $root "backend\.venv\Scripts\python.exe"),
  "C:\Users\Moses\.copilot\eclora-runtime\backend-venv\Scripts\python.exe"
)
$python = $venvCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $python) { $python = "py" }

$backend = Start-Process -FilePath "powershell.exe" -ArgumentList @(
  "-NoExit",
  "-Command",
  "Set-Location '$root\backend'; `$env:DATABASE_URL='sqlite:///$($root -replace '\\','/')/eclora.sqlite3'; `$env:CORS_ORIGINS='http://localhost:5173,http://127.0.0.1:5173'; & '$python' manage.py migrate --noinput; & '$python' manage.py seed; & '$python' manage.py runserver 127.0.0.1:8001"
) -PassThru

$frontend = Start-Process -FilePath "powershell.exe" -ArgumentList @(
  "-NoExit",
  "-Command",
  "Set-Location '$root\frontend'; `$env:VITE_API_URL='http://127.0.0.1:8001'; npm run dev -- --host 127.0.0.1 --port 5173"
) -PassThru

Write-Output "ÉCLORA backend PID: $($backend.Id)"
Write-Output "ÉCLORA frontend PID: $($frontend.Id)"
