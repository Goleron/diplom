-- =============================================================================
-- Тестовые данные: аптеки, товары, остатки, клиенты
-- Запускать ПОСЛЕ 001_initial.sql и 001_admin_user.sql
-- =============================================================================

-- Аптеки (если таблица пуста)
INSERT INTO pharmacies (name, address, city, phone, status, working_hours)
SELECT * FROM (VALUES
  ('Аптека №1 Центральная', 'ул. Ленина, 10', 'Москва', '+7 (495) 111-22-33', 'active', '8:00–22:00'),
  ('Аптека №2 Южная', 'пр. Мира, 45', 'Москва', '+7 (495) 222-33-44', 'active', '9:00–21:00'),
  ('Аптека №3 Северная', 'ул. Гагарина, 7', 'Санкт-Петербург', '+7 (812) 333-44-55', 'active', '8:00–20:00')
) AS t(name, address, city, phone, status, working_hours)
WHERE (SELECT COUNT(*) FROM pharmacies) = 0;

-- Товары (если таблица пуста)
INSERT INTO products (name, barcode, unit, default_price)
SELECT * FROM (VALUES
  ('Парацетамол 500мг №20', '4607011411234', 'упак.', 89.90),
  ('Ибупрофен 200мг №20', '4607011411235', 'упак.', 120.00),
  ('Аспирин кардио 100мг №28', '4607011411236', 'упак.', 185.50),
  ('Но-шпа 40мг №24', '4607011411237', 'упак.', 245.00),
  ('Активированный уголь №10', '4607011411238', 'уп.', 45.00)
) AS t(name, barcode, unit, default_price)
WHERE (SELECT COUNT(*) FROM products) = 0;

-- Остатки по аптекам (если таблица пуста)
INSERT INTO pharmacy_product_balance (pharmacy_id, product_id, quantity, shelf)
SELECT p.id, pr.id, 50 + (p.id * 10 + pr.id) % 100, 'A-' || (pr.id % 5 + 1)
FROM pharmacies p
CROSS JOIN products pr
WHERE (SELECT COUNT(*) FROM pharmacy_product_balance) = 0;

-- Клиенты (если таблица пуста)
INSERT INTO clients (full_name, phone, email)
SELECT * FROM (VALUES
  ('Иванов Иван Иванович', '+7 999 111-22-33', 'ivanov@example.com'),
  ('Петрова Мария Сергеевна', '+7 999 222-33-44', NULL)
) AS t(full_name, phone, email)
WHERE (SELECT COUNT(*) FROM clients) = 0;

-- Сотрудники (если таблица пуста)
INSERT INTO employees (full_name, role_slug, phone)
SELECT * FROM (VALUES
  ('Смирнова Анна Петровна', 'pharmacist', '+7 999 333-11-11'),
  ('Козлов Дмитрий Андреевич', 'provisor', '+7 999 333-22-22')
) AS t(full_name, role_slug, phone)
WHERE (SELECT COUNT(*) FROM employees) = 0;

-- Поставщики (если таблица пуста)
INSERT INTO suppliers (name, inn, phone, contact_name)
SELECT * FROM (VALUES
  ('ООО ФармаСнаб', '7707123456', '+7 (495) 111-00-00', 'Иванов С.И.'),
  ('ЗАО МедТех', '7715987654', '+7 (495) 222-00-00', 'Петрова М.А.')
) AS t(name, inn, phone, contact_name)
WHERE (SELECT COUNT(*) FROM suppliers) = 0;
