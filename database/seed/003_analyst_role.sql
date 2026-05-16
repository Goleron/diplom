-- Роль «Аналитик» и тестовый пользователь (пароль: analyst123)
-- Запускать после 001_initial.sql и 001_admin_user.sql

INSERT INTO roles (slug, name, description)
SELECT 'analyst', 'Аналитик', 'Отчёты, аналитика, графики'
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE slug = 'analyst');

-- Тестовый аналитик (пароль: analyst123)
INSERT INTO users (email, password_hash, full_name, role_id)
SELECT
  'analyst@pharmacy.local',
  crypt('analyst123', gen_salt('bf')),
  'Петров Алексей Иванович',
  r.id
FROM roles r
WHERE r.slug = 'analyst'
  AND NOT EXISTS (SELECT 1 FROM users WHERE LOWER(email) = 'analyst@pharmacy.local');
