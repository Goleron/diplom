-- =============================================================================
-- Тестовые пользователи для всех ролей
-- Запускать после: 001_initial.sql, 001_admin_user.sql, 003_analyst_role.sql, 005_roles_rga_and_more.sql
-- Используйте: npm run seed (из папки database) или выполните вручную в pgAdmin
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Менеджер (пароль: manager123)
INSERT INTO users (email, password_hash, full_name, role_id)
SELECT
  'manager@pharmacy.local',
  crypt('manager123', gen_salt('bf')),
  'Иванова Мария Сергеевна',
  r.id
FROM roles r
WHERE r.slug = 'manager'
  AND NOT EXISTS (SELECT 1 FROM users WHERE LOWER(email) = 'manager@pharmacy.local');

-- Фармацевт (пароль: pharmacist123)
INSERT INTO users (email, password_hash, full_name, role_id)
SELECT
  'pharmacist@pharmacy.local',
  crypt('pharmacist123', gen_salt('bf')),
  'Смирнова Анна Петровна',
  r.id
FROM roles r
WHERE r.slug = 'pharmacist'
  AND NOT EXISTS (SELECT 1 FROM users WHERE LOWER(email) = 'pharmacist@pharmacy.local');

-- Провизор (пароль: provisor123)
INSERT INTO users (email, password_hash, full_name, role_id)
SELECT
  'provisor@pharmacy.local',
  crypt('provisor123', gen_salt('bf')),
  'Козлов Дмитрий Александрович',
  r.id
FROM roles r
WHERE r.slug = 'provisor'
  AND NOT EXISTS (SELECT 1 FROM users WHERE LOWER(email) = 'provisor@pharmacy.local');

-- Старший провизор (пароль: senior123)
INSERT INTO users (email, password_hash, full_name, role_id)
SELECT
  'senior@pharmacy.local',
  crypt('senior123', gen_salt('bf')),
  'Волкова Елена Викторовна',
  r.id
FROM roles r
WHERE r.slug = 'senior_provisor'
  AND NOT EXISTS (SELECT 1 FROM users WHERE LOWER(email) = 'senior@pharmacy.local');

-- РГА (руководитель группы аптек) (пароль: rga123)
INSERT INTO users (email, password_hash, full_name, role_id)
SELECT
  'rga@pharmacy.local',
  crypt('rga123', gen_salt('bf')),
  'Новиков Сергей Иванович',
  r.id
FROM roles r
WHERE r.slug = 'rga'
  AND NOT EXISTS (SELECT 1 FROM users WHERE LOWER(email) = 'rga@pharmacy.local');

-- Кассир (пароль: cashier123)
INSERT INTO users (email, password_hash, full_name, role_id)
SELECT
  'cashier@pharmacy.local',
  crypt('cashier123', gen_salt('bf')),
  'Петрова Ольга Николаевна',
  r.id
FROM roles r
WHERE r.slug = 'cashier'
  AND NOT EXISTS (SELECT 1 FROM users WHERE LOWER(email) = 'cashier@pharmacy.local');

-- Примечание: admin@pharmacy.local (admin123) и analyst@pharmacy.local (analyst123)
-- уже созданы в 001_admin_user.sql и 003_analyst_role.sql соответственно.
