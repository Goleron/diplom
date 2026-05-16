#!/usr/bin/env node
'use strict';

const path = require('path');
const fs = require('fs');
const { Pool } = require('pg');

// Загружаем .env из корня проекта или из database/
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
require('dotenv').config({ path: path.join(__dirname, '.env') });

const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://postgres:1@localhost:5432/pharmacy_crm';

const SCHEMA_DIR = path.join(__dirname, 'schema');
const MIGRATIONS_TABLE = `CREATE TABLE IF NOT EXISTS schema_migrations (
  version VARCHAR(255) PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
COMMENT ON TABLE schema_migrations IS 'Версии применённых миграций (скрипт database/run-migrations.js)';`;

async function main() {
  const pool = new Pool({ connectionString: DATABASE_URL });
  const client = await pool.connect();

  try {
    await client.query(MIGRATIONS_TABLE);

    const applied = await client.query('SELECT version FROM schema_migrations ORDER BY version');
    const appliedSet = new Set(applied.rows.map((r) => r.version));

    const files = fs.readdirSync(SCHEMA_DIR)
      .filter((f) => f.endsWith('.sql'))
      .sort();

    if (files.length === 0) {
      console.log('Нет файлов миграций в database/schema/');
      return;
    }

    for (const file of files) {
      if (appliedSet.has(file)) {
        console.log('Пропуск (уже применена):', file);
        continue;
      }
      const filePath = path.join(SCHEMA_DIR, file);
      const sql = fs.readFileSync(filePath, 'utf8');
      console.log('Применяю:', file);
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', [file]);
      appliedSet.add(file);
      console.log('  OK');
    }

    console.log('Миграции применены.');
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Ошибка:', err.message);
  process.exit(1);
});
