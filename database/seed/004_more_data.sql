-- Дополнительные тестовые данные для отчётов и аналитики
-- Запускать после 001, 001_admin_user, 002_test_data, 003_analyst_role

-- Ещё клиенты
INSERT INTO clients (full_name, phone, email)
SELECT * FROM (VALUES
  ('Сидорова Елена Викторовна', '+7 999 444-55-66', 'sidorova@example.com'),
  ('Николаев Олег Петрович', '+7 999 555-66-77', NULL),
  ('Федорова Татьяна Ивановна', '+7 999 666-77-88', 'fedorova@mail.ru'),
  ('Морозов Андрей Сергеевич', '+7 999 777-88-99', 'morozov@example.com'),
  ('Волкова Наталья Александровна', '+7 999 888-99-00', NULL)
) AS t(full_name, phone, email)
WHERE (SELECT COUNT(*) FROM clients) < 10;

-- Ещё товары
INSERT INTO products (name, barcode, unit, default_price)
SELECT * FROM (VALUES
  ('Називин 0,05% 10мл', '4607011411239', 'фл.', 156.00),
  ('Нурофен 200мг №20', '4607011411240', 'упак.', 198.00),
  ('Смекта №10', '4607011411241', 'уп.', 142.00),
  ('Линекс №16', '4607011411242', 'капс.', 289.00)
) AS t(name, barcode, unit, default_price)
WHERE (SELECT COUNT(*) FROM products) < 12;

-- При необходимости добавьте заказы вручную или через приложение для наполнения аналитики.
