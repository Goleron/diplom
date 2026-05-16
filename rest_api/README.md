# REST API — CRM Аптека

Точка входа для взаимодействия с системой в рамках микросервисной архитектуры. Реализованы слои: маршруты → контроллеры → сервисы → репозитории (БД).

## Требования

- Node.js 18+
- PostgreSQL (схема из папки `../database/schema/001_initial.sql`)

## Установка и запуск

```bash
cd rest_api
cp .env.example .env
# Отредактируйте .env: DATABASE_URL, JWT_SECRET, CORS_ORIGINS
npm install
npm run dev
```

Сборка для production:

```bash
npm run build
npm start
```

## Переменные окружения

| Переменная        | Описание                          |
|-------------------|-----------------------------------|
| `PORT`            | Порт сервера (по умолчанию 3000)  |
| `DATABASE_URL`    | URL подключения к PostgreSQL      |
| `JWT_SECRET`      | Секрет для подписи JWT (не менее 32 символов в prod) |
| `JWT_EXPIRES_IN`  | Время жизни access-токена (например 15m) |
| `CORS_ORIGINS`    | Разрешённые origins через запятую |

## Базовый URL и версионирование

Все эндпоинты под префиксом **`/api/v1`**.

- `GET /api/v1/health` — проверка доступности (без авторизации).

## Авторизация

- **POST /api/v1/auth/login**  
  Тело: `{ "email": "...", "password": "..." }`  
  Ответ: `{ "token": "JWT...", "user": { ... } }`

- **POST /api/v1/auth/register**  
  Тело: `{ "email": "...", "password": "...", "full_name": "...", "role_id?": 3 }`  
  Ответ: `{ "token": "JWT...", "user": { ... } }`

- **GET /api/v1/auth/me**  
  Заголовок: `Authorization: Bearer <token>`  
  Ответ: `{ "user": { ... } }`

Остальные маршруты требуют заголовок `Authorization: Bearer <token>`.

## Основные ресурсы

| Метод | Путь | Описание |
|-------|------|----------|
| GET   | /api/v1/pharmacies | Список аптек (query: status, city, search, limit, offset) |
| GET   | /api/v1/pharmacies/:id | Аптека по id |
| GET   | /api/v1/pharmacies/:id/balance | Остатки по аптеке |
| POST  | /api/v1/pharmacies | Создать аптеку |
| PATCH | /api/v1/pharmacies/:id | Обновить аптеку |
| DELETE| /api/v1/pharmacies/:id | Удалить аптеку |
| GET   | /api/v1/products | Список товаров (query: search, limit, offset) |
| GET   | /api/v1/products/barcode/:barcode | Товар по штрихкоду |
| GET   | /api/v1/products/:id | Товар по id |
| POST  | /api/v1/products | Создать товар |
| PATCH | /api/v1/products/:id | Обновить товар |
| DELETE| /api/v1/products/:id | Удалить товар |
| GET   | /api/v1/orders/pharmacy/:pharmacyId | Заказы по аптеке (query: status, limit, offset) |
| GET   | /api/v1/orders/:id | Заказ по id (с позициями) |
| POST  | /api/v1/orders | Создать заказ (списывает остатки) |
| PATCH | /api/v1/orders/:id | Изменить статус (body: { status: "pending"|"completed"|"cancelled" }) |
| GET   | /api/v1/clients | Список клиентов (query: search, limit, offset) |
| GET   | /api/v1/clients/:id | Клиент по id |
| POST  | /api/v1/clients | Создать клиента |
| PATCH | /api/v1/clients/:id | Обновить клиента |
| DELETE| /api/v1/clients/:id | Удалить клиента |
| GET   | /api/v1/employees | Сотрудники (query: role_slug, pharmacy_id, search) |
| GET   | /api/v1/employees/:id | Сотрудник по id |
| GET   | /api/v1/employees/:id/pharmacies | Аптеки сотрудника |
| POST  | /api/v1/employees | Создать сотрудника |
| PATCH | /api/v1/employees/:id | Обновить |
| DELETE| /api/v1/employees/:id | Удалить |
| POST  | /api/v1/employees/:id/assign | Привязать к аптеке (body: pharmacy_id) |
| DELETE| /api/v1/employees/:id/pharmacies/:pharmacyId | Отвязать от аптеки |
| GET   | /api/v1/suppliers | Поставщики (query: search) |
| GET   | /api/v1/suppliers/:id | Поставщик по id |
| POST  | /api/v1/suppliers | Создать поставщика |
| PATCH | /api/v1/suppliers/:id | Обновить |
| DELETE| /api/v1/suppliers/:id | Удалить |
| GET   | /api/v1/purchase-orders | Заявки на закупку (query: supplier_id, status) |
| GET   | /api/v1/purchase-orders/:id | Заявка с позициями |
| POST  | /api/v1/purchase-orders | Создать (supplier_id, order_date, items) |
| PATCH | /api/v1/purchase-orders/:id/status | Изменить статус (body: { status }) |
| GET   | /api/v1/shifts/pharmacy/:pharmacyId | Смены по аптеке |
| GET   | /api/v1/shifts/:id | Смена по id |
| POST  | /api/v1/shifts | Создать смену |
| PATCH | /api/v1/shifts/:id/end | Завершить смену |
| POST  | /api/v1/shifts/:id/employees | Добавить сотрудника (body: employee_id) |
| DELETE| /api/v1/shifts/:id/employees/:employeeId | Убрать из смены |
| GET   | /api/v1/deliveries | Поставки (query: purchase_order_id, pharmacy_id, status) |
| GET   | /api/v1/deliveries/:id | Поставка по id |
| POST  | /api/v1/deliveries | Создать (purchase_order_id, pharmacy_id) |
| PATCH | /api/v1/deliveries/:id/received | Зафиксировать приход → обновляет остатки |
| PATCH | /api/v1/deliveries/:id/cancel | Отменить |
| GET   | /api/v1/encashments/pharmacy/:pharmacyId | Инкассации по аптеке |
| GET   | /api/v1/encashments/:id | Инкассация по id |
| POST  | /api/v1/encashments | Создать (pharmacy_id, amount, comment) |
| GET   | /api/v1/inventory/pharmacy/:pharmacyId | Снимки инвентаризации |
| GET   | /api/v1/inventory/:id | Снимок с позициями |
| POST  | /api/v1/inventory | Создать снимок (pharmacy_id) |
| PATCH | /api/v1/inventory/:id/items | Обновить fact_qty (body: product_id, fact_qty) |
| POST  | /api/v1/inventory/:id/apply | Применить инвентаризацию → обновить остатки |

## Структура проекта

```
rest_api/
├── src/
│   ├── config/         # Конфигурация и пул БД
│   ├── middleware/     # auth (JWT), errorHandler
│   ├── routes/         # Маршруты по ресурсам
│   ├── controllers/    # Обработчики запросов, валидация (Zod)
│   ├── services/      # Бизнес-логика
│   ├── repositories/  # Работа с БД (pg)
│   ├── types/         # Типы и расширение Express
│   ├── utils/         # ApiError
│   ├── app.ts
│   └── index.ts
├── package.json
├── tsconfig.json
├── .env.example
└── README.md
```

В дальнейшем сервисный слой можно вынести в отдельные микросервисы; REST API останется единой точкой входа (BFF/API Gateway).









запуск
cd rest_api
cp .env.example .env
# Заполнить DATABASE_URL (PostgreSQL), JWT_SECRET, при необходимости CORS_ORIGINS
npm install
npm run dev