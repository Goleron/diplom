# Проверка работы API и доступа к данным из БД
# Запуск: из корня проекта .\scripts\check-api.ps1
# Требуется: Logic (3001) и API (3000) должны быть запущены

$ErrorActionPreference = 'Stop'
$base = 'http://localhost:3000/api/v1'

Write-Host '1. Health API Gateway...' -ForegroundColor Cyan
$health = Invoke-RestMethod -Uri "$base/health" -Method Get
Write-Host "   OK: $($health.status) $($health.service)" -ForegroundColor Green

Write-Host '2. Логин (admin@pharmacy.local)...' -ForegroundColor Cyan
$loginBody = '{"email":"admin@pharmacy.local","password":"admin123"}'
$login = Invoke-RestMethod -Uri "$base/auth/login" -Method Post -Body $loginBody -ContentType 'application/json'
if (-not $login.token) { Write-Host '   Ошибка: нет токена' -ForegroundColor Red; exit 1 }
Write-Host '   OK: получен токен, user=' $login.user.fullName -ForegroundColor Green

$headers = @{ Authorization = "Bearer $($login.token)" }

Write-Host '3. GET /auth/me (текущий пользователь из БД)...' -ForegroundColor Cyan
try {
  $me = Invoke-RestMethod -Uri "$base/auth/me" -Method Get -Headers $headers
  Write-Host "   OK: $($me.user.email) ($($me.user.roleSlug))" -ForegroundColor Green
} catch {
  Write-Host "   Ошибка: $_" -ForegroundColor Red
  Write-Host '   Убедитесь, что Logic запущен (port 3001) и в API .env: LOGIC_SERVICE_URL=http://localhost:3001' -ForegroundColor Yellow
  exit 1
}

Write-Host '4. GET /clients (данные из БД)...' -ForegroundColor Cyan
$clients = Invoke-RestMethod -Uri "$base/clients" -Method Get -Headers $headers
$count = if ($clients.data) { $clients.data.Count } else { 0 }
Write-Host "   OK: записей клиентов: $count" -ForegroundColor Green

Write-Host '5. GET /pharmacies (данные из БД)...' -ForegroundColor Cyan
$pharmacies = Invoke-RestMethod -Uri "$base/pharmacies" -Method Get -Headers $headers
$countP = if ($pharmacies.data) { $pharmacies.data.Count } else { 0 }
Write-Host "   OK: записей аптек: $countP" -ForegroundColor Green

Write-Host ''
Write-Host 'Проверка завершена: API и доступ к БД работают.' -ForegroundColor Green
