-- =============================================================================
-- Тестовый администратор для первого входа
-- Пароль: admin123
-- Запускать ПОСЛЕ выполнения schema/001_initial.sql
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

INSERT INTO users (email, password_hash, full_name, role_id)
SELECT
    'admin@pharmacy.local',
    crypt('admin123', gen_salt('bf')),
    'Администратор',
    r.id
FROM roles r
WHERE r.slug = 'admin'
  AND NOT EXISTS (SELECT 1 FROM users WHERE LOWER(email) = 'admin@pharmacy.local');
