-- =============================================================================
-- Рецептурные товары и данные рецепта в продажах (история продаж с рецептами)
-- Запускать после 001_initial.sql
-- =============================================================================

-- Товар может быть рецептурным (отпуск только по рецепту)
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS requires_prescription BOOLEAN NOT NULL DEFAULT FALSE;

COMMENT ON COLUMN products.requires_prescription IS 'Отпуск только по рецепту; фармацевт вводит данные рецепта, кассир не может продать.';

-- В позиции заказа сохраняем данные рецепта (если товар рецептурный)
ALTER TABLE order_items
  ADD COLUMN IF NOT EXISTS prescription_doctor VARCHAR(255),
  ADD COLUMN IF NOT EXISTS prescription_date DATE,
  ADD COLUMN IF NOT EXISTS prescription_number VARCHAR(64);

COMMENT ON COLUMN order_items.prescription_doctor IS 'Врач, выписавший рецепт';
COMMENT ON COLUMN order_items.prescription_date IS 'Дата выписки рецепта';
COMMENT ON COLUMN order_items.prescription_number IS 'Номер рецепта';
