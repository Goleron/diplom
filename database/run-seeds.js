#!/usr/bin/env node
'use strict';

const path = require('path');
const fs = require('fs');
const { Pool } = require('pg');

require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
require('dotenv').config({ path: path.join(__dirname, '.env') });

const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://localhost:5432/pharmacy_crm';

const SEED_DIR = path.join(__dirname, 'seed');
const SEEDS_TABLE = `CREATE TABLE IF NOT EXISTS seed_migrations (
  version VARCHAR(255) PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
COMMENT ON TABLE seed_migrations IS 'Применённые сиды (скрипт database/run-seeds.js)';`;

async function main() {
  const pool = new Pool({ connectionString: DATABASE_URL });
  const client = await pool.connect();

  try {
    await client.query(SEEDS_TABLE);

    const applied = await client.query('SELECT version FROM seed_migrations ORDER BY version');
    const appliedSet = new Set(applied.rows.map((r) => r.version));

    const files = fs.readdirSync(SEED_DIR)
      .filter((f) => f.endsWith('.sql'))
      .sort();

    if (files.length === 0) {
      console.log('Нет файлов сидов в database/seed/');
      return;
    }

    for (const file of files) {
      if (appliedSet.has(file)) {
        console.log('Пропуск (уже применён):', file);
        continue;
      }
      const filePath = path.join(SEED_DIR, file);
      const sql = fs.readFileSync(filePath, 'utf8');
      console.log('Применяю:', file);
      await client.query(sql);
      await client.query('INSERT INTO seed_migrations (version) VALUES ($1)', [file]);
      appliedSet.add(file);
      console.log('  OK');
    }

    console.log('Сиды применены.');
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Ошибка:', err.message);
  process.exit(1);
});
