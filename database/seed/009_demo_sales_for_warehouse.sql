-- =============================================================================
-- Демо-продажи для отчётов, аналитики и страницы «Раскладка склада»
-- Запускать после 002_test_data (аптеки, товары, остатки, клиенты) и при
-- необходимости после 007_full_test_data. Повторный запуск файла вручную:
-- сначала удаляются заказы служебного клиента, затем данные создаются заново.
-- Через npm run seed файл применится один раз (таблица seed_migrations).
-- =============================================================================

INSERT INTO clients (full_name, phone)
SELECT 'Демо CRM (продажи для отчётов)', '+70000000001'
WHERE NOT EXISTS (
  SELECT 1 FROM clients c WHERE c.full_name = 'Демо CRM (продажи для отчётов)'
);

DELETE FROM order_items
WHERE order_id IN (
  SELECT o.id FROM orders o
  JOIN clients c ON c.id = o.client_id
  WHERE c.full_name = 'Демо CRM (продажи для отчётов)'
);

DELETE FROM orders
WHERE client_id IN (
  SELECT id FROM clients WHERE full_name = 'Демо CRM (продажи для отчётов)'
);

DO $$
DECLARE
  demo_cid BIGINT;
  ph1 BIGINT;
  ph2 BIGINT;
  uid BIGINT;
  prod BIGINT[];
  npr INT;
  i INT;
  j INT;
  o_id BIGINT;
  day_off INT;
  pidx INT;
  qty INT;
  pr NUMERIC(14, 2);
  order_total NUMERIC(14, 2);
  n_lines INT;
  weights INT[] := ARRAY[5, 4, 3, 2, 2, 1, 1, 1];
BEGIN
  SELECT id INTO demo_cid FROM clients WHERE full_name = 'Демо CRM (продажи для отчётов)' LIMIT 1;
  SELECT id INTO ph1 FROM pharmacies ORDER BY id LIMIT 1;
  SELECT id INTO ph2 FROM pharmacies ORDER BY id LIMIT 1 OFFSET 1;
  SELECT id INTO uid FROM users WHERE is_active = TRUE ORDER BY id LIMIT 1;

  SELECT COALESCE(array_agg(id ORDER BY id), ARRAY[]::bigint[])
  INTO prod
  FROM (SELECT id FROM products ORDER BY id LIMIT 8) t;

  npr := COALESCE(array_length(prod, 1), 0);

  IF demo_cid IS NULL OR ph1 IS NULL OR npr = 0 THEN
    RAISE NOTICE '009_demo_sales: пропуск (нет клиента, аптеки или товаров)';
    RETURN;
  END IF;

  FOR i IN 1..48 LOOP
    day_off := ((i * 7 + (i % 11) * 3) % 52);
    INSERT INTO orders (pharmacy_id, client_id, user_id, total, status, created_at, updated_at)
    VALUES (
      ph1,
      demo_cid,
      uid,
      0,
      'completed',
      (NOW() - (day_off || ' days')::interval - ((i % 5) || ' hours')::interval),
      (NOW() - (day_off || ' days')::interval)
    )
    RETURNING id INTO o_id;

    order_total := 0;
    n_lines := 2 + (i % 3);

    FOR j IN 1..n_lines LOOP
      pidx := 1 + ((i + j * 3) % npr);
      qty := 1 + ((i * j + weights[pidx]) % 6);
      IF pidx = 1 THEN
        qty := qty + (i % 4);
      END IF;
      IF pidx = 2 THEN
        qty := qty + (i % 3);
      END IF;

      SELECT default_price::numeric INTO pr FROM products WHERE id = prod[pidx];
      IF pr IS NULL THEN
        pr := 0;
      END IF;

      INSERT INTO order_items (order_id, product_id, quantity, price)
      VALUES (o_id, prod[pidx], qty, pr);

      order_total := order_total + (qty * pr);
    END LOOP;

    UPDATE orders SET total = order_total, updated_at = created_at WHERE id = o_id;
  END LOOP;

  IF ph2 IS NOT NULL THEN
    FOR i IN 1..22 LOOP
      day_off := ((i * 5 + (i % 7)) % 40);
      INSERT INTO orders (pharmacy_id, client_id, user_id, total, status, created_at, updated_at)
      VALUES (
        ph2,
        demo_cid,
        uid,
        0,
        'completed',
        (NOW() - (day_off || ' days')::interval - '2 hours'::interval),
        (NOW() - (day_off || ' days')::interval)
      )
      RETURNING id INTO o_id;

      order_total := 0;
      n_lines := 1 + (i % 4);

      FOR j IN 1..n_lines LOOP
        pidx := 1 + ((i * 2 + j) % npr);
        qty := 1 + ((i + j) % 5);
        SELECT default_price::numeric INTO pr FROM products WHERE id = prod[pidx];
        IF pr IS NULL THEN
          pr := 0;
        END IF;

        INSERT INTO order_items (order_id, product_id, quantity, price)
        VALUES (o_id, prod[pidx], qty, pr);

        order_total := order_total + (qty * pr);
      END LOOP;

      UPDATE orders SET total = order_total, updated_at = created_at WHERE id = o_id;
    END LOOP;
  END IF;
END $$;
