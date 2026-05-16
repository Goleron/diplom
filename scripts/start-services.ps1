# Освобождает порты 3000 и 3001, затем запускает Logic и API в новых окнах
# Запуск: из корня проекта .\scripts\start-services.ps1

$ErrorActionPreference = 'Stop'
$projectRoot = (Get-Item $PSScriptRoot).Parent.FullName

foreach ($port in @(3000, 3001)) {
  $conn = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue
  if ($conn) {
    $pid = $conn.OwningProcess | Select-Object -First 1
    Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue
    Write-Host "Port $port freed (was PID $pid)"
  }
}

Start-Sleep -Seconds 1

Write-Host "Starting Logic (3001)..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$projectRoot\services\logic'; npm run dev"

Start-Sleep -Seconds 2
Write-Host "Starting API (3000)..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$projectRoot\services\api'; npm run dev"

Write-Host ""
Write-Host "Logic and API started in new windows. Wait ~5 sec, then open http://localhost:5173 and log in."
