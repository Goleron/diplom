-- Привязка учётной записи РГА к сотруднику (для доступа к "своим" аптекам)
-- Запускать после 003_rga_and_pharmacy_plans.sql (добавляет user_id в employees) и 006, 007

DO $$
DECLARE
  uid BIGINT;
  eid BIGINT;
  col_exists BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'employees' AND column_name = 'user_id'
  ) INTO col_exists;

  IF NOT col_exists THEN
    RETURN; -- столбец user_id ещё не создан (миграция 003 не применена)
  END IF;

  SELECT u.id INTO uid FROM users u JOIN roles r ON r.id = u.role_id WHERE r.slug = 'rga' LIMIT 1;
  SELECT e.id INTO eid FROM employees e WHERE e.role_slug = 'rga' AND e.user_id IS NULL LIMIT 1;
  IF uid IS NOT NULL AND eid IS NOT NULL THEN
    UPDATE employees SET user_id = uid WHERE id = eid;
  END IF;
END $$;
