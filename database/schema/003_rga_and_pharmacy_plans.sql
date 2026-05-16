-- =============================================================================
-- РГА: привязка пользователя к сотруднику; планы по аптекам
-- Запускать после 001_initial.sql и 005_roles_rga_and_more.sql
-- =============================================================================

-- Связь учётной записи с сотрудником (для РГА и др.: по user_id находим аптеки через pharmacy_employees)
ALTER TABLE employees
  ADD COLUMN IF NOT EXISTS user_id BIGINT REFERENCES users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_employees_user ON employees(user_id);

COMMENT ON COLUMN employees.user_id IS 'Учётная запись пользователя (для входа в систему). РГА: одна запись employee с role_slug=rga, привязана к аптекам через pharmacy_employees.';

-- Планы по аптекам (выручка/план на период; админ задаёт, РГА видит в показателях)
CREATE TABLE IF NOT EXISTS pharmacy_plans (
  id          BIGSERIAL PRIMARY KEY,
  pharmacy_id BIGINT      NOT NULL REFERENCES pharmacies(id) ON DELETE CASCADE,
  year        SMALLINT    NOT NULL CHECK (year >= 2000 AND year <= 2100),
  month       SMALLINT    CHECK (month IS NULL OR (month >= 1 AND month <= 12)),
  plan_amount DECIMAL(14, 2) NOT NULL CHECK (plan_amount >= 0),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (pharmacy_id, year, month)
);

CREATE INDEX idx_pharmacy_plans_pharmacy ON pharmacy_plans(pharmacy_id);
CREATE INDEX idx_pharmacy_plans_period ON pharmacy_plans(pharmacy_id, year, month);

COMMENT ON TABLE pharmacy_plans IS 'План выручки по аптеке на период (год или год+месяц). month=NULL — годовой план.';

DROP TRIGGER IF EXISTS tr_pharmacy_plans_updated_at ON pharmacy_plans;

CREATE TRIGGER tr_pharmacy_plans_updated_at
  BEFORE UPDATE ON pharmacy_plans FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
