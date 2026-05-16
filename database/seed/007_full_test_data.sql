-- =============================================================================
-- Полные тестовые данные для проверки системы
-- Запускать после: 001, 002, 003, 004, 005, 006 (схема, аптеки, товары, клиенты,
-- сотрудники, поставщики, пользователи по ролям). Для насыщенной статистики продаж
-- и демо «Раскладки склада» дополнительно примените seed/009_demo_sales_for_warehouse.sql
-- Используйте: npm run seed (из папки database) или выполните вручную в pgAdmin
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Привязка сотрудников к аптекам (pharmacy_employees)
-- -----------------------------------------------------------------------------
INSERT INTO pharmacy_employees (pharmacy_id, employee_id)
SELECT p.id, e.id
FROM pharmacies p
CROSS JOIN employees e
WHERE (p.id, e.id) IN (
  (1, 1), (1, 2), (2, 1), (2, 2), (3, 2)
)
ON CONFLICT (pharmacy_id, employee_id) DO NOTHING;

-- Доп. сотрудники для разнообразия (кассир, РГА и т.д.) — если ещё нет
INSERT INTO employees (full_name, role_slug, phone)
SELECT * FROM (VALUES
  ('Кассирова Ирина Олеговна', 'cashier', '+7 999 444-00-00'),
  ('Руководителев Павел Геннадьевич', 'rga', '+7 999 555-00-00')
) AS t(full_name, role_slug, phone)
WHERE NOT EXISTS (SELECT 1 FROM employees e WHERE e.full_name = t.full_name);

-- Привязка новых сотрудников к аптекам
INSERT INTO pharmacy_employees (pharmacy_id, employee_id)
SELECT p.id, e.id
FROM pharmacies p
JOIN employees e ON e.full_name IN ('Кассирова Ирина Олеговна', 'Руководителев Павел Геннадьевич')
WHERE p.id IN (1, 2)
ON CONFLICT (pharmacy_id, employee_id) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 2. Заявки на закупку (purchase_orders + purchase_order_items)
-- -----------------------------------------------------------------------------
INSERT INTO purchase_orders (supplier_id, order_date, total, status)
SELECT s.id, (CURRENT_DATE - INTERVAL '5 days')::date, 15000.00, 'delivered'
FROM suppliers s
WHERE (SELECT COUNT(*) FROM purchase_orders WHERE status = 'delivered') = 0
LIMIT 1;

INSERT INTO purchase_order_items (purchase_order_id, product_id, quantity, price)
SELECT po.id, pr.id, 100, pr.default_price
FROM purchase_orders po
CROSS JOIN products pr
WHERE po.status = 'delivered'
  AND pr.id IN (SELECT id FROM products ORDER BY id LIMIT 3)
  AND NOT EXISTS (SELECT 1 FROM purchase_order_items WHERE purchase_order_id = po.id);

UPDATE purchase_orders SET total = (
  SELECT COALESCE(SUM(quantity * price), 0) FROM purchase_order_items WHERE purchase_order_id = purchase_orders.id
) WHERE status = 'delivered';

-- Вторая заявка (подтверждена)
INSERT INTO purchase_orders (supplier_id, order_date, total, status)
SELECT s.id, CURRENT_DATE, 8500.00, 'confirmed'
FROM suppliers s
WHERE (SELECT COUNT(*) FROM purchase_orders WHERE status = 'confirmed') = 0
LIMIT 1;

INSERT INTO purchase_order_items (purchase_order_id, product_id, quantity, price)
SELECT po.id, pr.id, 50, pr.default_price
FROM purchase_orders po
CROSS JOIN products pr
WHERE po.status = 'confirmed'
  AND pr.id IN (SELECT id FROM products ORDER BY id OFFSET 3 LIMIT 2)
  AND NOT EXISTS (SELECT 1 FROM purchase_order_items WHERE purchase_order_id = po.id);

UPDATE purchase_orders SET total = (
  SELECT COALESCE(SUM(quantity * price), 0) FROM purchase_order_items WHERE purchase_order_id = purchase_orders.id
) WHERE status = 'confirmed';

-- -----------------------------------------------------------------------------
-- 3. Поставки (deliveries) — привязка к заявке и аптеке
-- -----------------------------------------------------------------------------
INSERT INTO deliveries (purchase_order_id, pharmacy_id, status, received_at)
SELECT po.id, ph.id, 'received', NOW() - INTERVAL '3 days'
FROM purchase_orders po
CROSS JOIN pharmacies ph
WHERE po.status = 'delivered'
  AND ph.id = 1
  AND NOT EXISTS (SELECT 1 FROM deliveries d WHERE d.purchase_order_id = po.id)
LIMIT 1;

-- Поставка ожидаемая (по подтверждённой заявке)
INSERT INTO deliveries (purchase_order_id, pharmacy_id, status)
SELECT po.id, ph.id, 'expected'
FROM purchase_orders po
CROSS JOIN pharmacies ph
WHERE po.status = 'confirmed'
  AND ph.id IN (1, 2)
  AND NOT EXISTS (SELECT 1 FROM deliveries d WHERE d.purchase_order_id = po.id AND d.pharmacy_id = ph.id)
LIMIT 2;

-- -----------------------------------------------------------------------------
-- 4. Смены и участники смен (shifts + shift_employees)
-- -----------------------------------------------------------------------------
INSERT INTO shifts (pharmacy_id, started_at, ended_at)
SELECT id, (CURRENT_DATE - INTERVAL '1 day')::timestamp + TIME '08:00', (CURRENT_DATE - INTERVAL '1 day')::timestamp + TIME '20:00'
FROM pharmacies
WHERE id = 1
  AND NOT EXISTS (SELECT 1 FROM shifts WHERE pharmacy_id = pharmacies.id AND started_at::date = (CURRENT_DATE - 1));

INSERT INTO shift_employees (shift_id, employee_id, started_at, left_at)
SELECT sh.id, e.id, sh.started_at, sh.ended_at
FROM shifts sh
JOIN pharmacy_employees pe ON pe.pharmacy_id = sh.pharmacy_id
JOIN employees e ON e.id = pe.employee_id
WHERE sh.pharmacy_id = 1 AND sh.ended_at IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM shift_employees se WHERE se.shift_id = sh.id)
LIMIT 2;

-- Открытая смена (без ended_at)
INSERT INTO shifts (pharmacy_id, started_at)
SELECT 1, (CURRENT_DATE::timestamp + TIME '08:00')
WHERE NOT EXISTS (SELECT 1 FROM shifts WHERE pharmacy_id = 1 AND ended_at IS NULL);

INSERT INTO shift_employees (shift_id, employee_id)
SELECT sh.id, e.id
FROM shifts sh
JOIN employees e ON e.id IN (SELECT employee_id FROM pharmacy_employees WHERE pharmacy_id = 1 LIMIT 1)
WHERE sh.pharmacy_id = 1 AND sh.ended_at IS NULL
  AND NOT EXISTS (SELECT 1 FROM shift_employees WHERE shift_id = sh.id)
LIMIT 1;

-- -----------------------------------------------------------------------------
-- 5. Заказы (продажи) и позиции + уменьшение остатков
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  oid BIGINT;
  pid BIGINT;
  cid BIGINT;
  uid BIGINT;
BEGIN
  SELECT id INTO pid FROM pharmacies LIMIT 1;
  SELECT id INTO cid FROM clients LIMIT 1;
  SELECT id INTO uid FROM users WHERE role_id = (SELECT id FROM roles WHERE slug = 'admin' LIMIT 1) LIMIT 1;

  IF pid IS NOT NULL AND (SELECT COUNT(*) FROM orders) < 2 THEN
    INSERT INTO orders (pharmacy_id, client_id, user_id, total, status)
    VALUES (pid, cid, uid, 455.40, 'completed')
    RETURNING id INTO oid;

    INSERT INTO order_items (order_id, product_id, quantity, price)
    VALUES
      (oid, (SELECT id FROM products LIMIT 1 OFFSET 0), 2, 89.90),
      (oid, (SELECT id FROM products LIMIT 1 OFFSET 1), 1, 120.00),
      (oid, (SELECT id FROM products LIMIT 1 OFFSET 2), 1, 185.50);

    UPDATE pharmacy_product_balance SET quantity = quantity - 2, updated_at = NOW()
    WHERE pharmacy_id = pid AND product_id = (SELECT id FROM products LIMIT 1 OFFSET 0);
    UPDATE pharmacy_product_balance SET quantity = quantity - 1, updated_at = NOW()
    WHERE pharmacy_id = pid AND product_id = (SELECT id FROM products LIMIT 1 OFFSET 1);
    UPDATE pharmacy_product_balance SET quantity = quantity - 1, updated_at = NOW()
    WHERE pharmacy_id = pid AND product_id = (SELECT id FROM products LIMIT 1 OFFSET 2);
  END IF;
END $$;

DO $$
DECLARE
  oid BIGINT;
  pid BIGINT;
  cid BIGINT;
  uid BIGINT;
BEGIN
  SELECT id INTO pid FROM pharmacies ORDER BY id LIMIT 1 OFFSET 1;
  SELECT id INTO cid FROM clients ORDER BY id LIMIT 1 OFFSET 1;
  SELECT id INTO uid FROM users LIMIT 1;

  IF pid IS NOT NULL AND cid IS NOT NULL AND (SELECT COUNT(*) FROM orders) < 2 THEN
    INSERT INTO orders (pharmacy_id, client_id, user_id, total, status)
    VALUES (pid, cid, uid, 330.00, 'completed')
    RETURNING id INTO oid;

    INSERT INTO order_items (order_id, product_id, quantity, price)
    VALUES
      (oid, (SELECT id FROM products LIMIT 1 OFFSET 1), 2, 120.00),
      (oid, (SELECT id FROM products LIMIT 1 OFFSET 3), 1, 245.00);

    UPDATE pharmacy_product_balance SET quantity = GREATEST(0, quantity - 2), updated_at = NOW()
    WHERE pharmacy_id = pid AND product_id = (SELECT id FROM products LIMIT 1 OFFSET 1);
    UPDATE pharmacy_product_balance SET quantity = GREATEST(0, quantity - 1), updated_at = NOW()
    WHERE pharmacy_id = pid AND product_id = (SELECT id FROM products LIMIT 1 OFFSET 3);
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 6. Инкассация (encashments)
-- -----------------------------------------------------------------------------
INSERT INTO encashments (pharmacy_id, user_id, amount, comment)
SELECT ph.id, u.id, 15000.00 + (ph.id * 2000), 'Тестовая инкассация'
FROM pharmacies ph
CROSS JOIN users u
WHERE u.role_id = (SELECT id FROM roles WHERE slug = 'admin' LIMIT 1)
  AND NOT EXISTS (SELECT 1 FROM encashments WHERE pharmacy_id = ph.id LIMIT 1)
LIMIT 3;

-- Вторая инкассация по первой аптеке (для истории)
INSERT INTO encashments (pharmacy_id, user_id, amount, comment)
SELECT 1, (SELECT id FROM users LIMIT 1), 12000.00, 'Инкассация за прошлую неделю'
WHERE EXISTS (SELECT 1 FROM pharmacies WHERE id = 1)
  AND (SELECT COUNT(*) FROM encashments WHERE pharmacy_id = 1) < 3;
