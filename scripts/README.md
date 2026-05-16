# Скрипты проверки

## check-api.ps1

Проверяет работу приложения: API Gateway, логин, доступ к данным из БД.

**Перед запуском:**
1. Запустите Logic: `cd services/logic && npm run dev` (порт 3001)
2. Запустите API: `cd services/api && npm run dev` (порт 3000)
3. Убедитесь, что в `services/api/.env` указано: `LOGIC_SERVICE_URL=http://localhost:3001` и `INTERNAL_API_KEY` совпадает с `services/logic/.env`

**Запуск (из корня проекта):**
```powershell
.\scripts\check-api.ps1
```

В скрипте проверяются: health, логин, /auth/me, /clients, /pharmacies.
