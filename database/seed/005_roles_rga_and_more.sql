-- Дополнительные роли: РГА, кассир, старший провизор
-- Запускать после 001_initial.sql (и после 003_analyst_role.sql при наличии)
-- Используйте: npm run seed (из папки database) или выполните вручную в pgAdmin

INSERT INTO roles (slug, name, description)
SELECT v.slug, v.name, v.description
FROM (VALUES
  ('rga', 'РГА (руководитель группы аптек)', 'Управление группой аптек, смены, отчёты по группе'),
  ('cashier', 'Кассир', 'Касса, продажи в рамках смены'),
  ('senior_provisor', 'Старший провизор', 'Провизор с расширенными правами в аптеке')
) AS v(slug, name, description)
WHERE NOT EXISTS (SELECT 1 FROM roles r WHERE r.slug = v.slug);
