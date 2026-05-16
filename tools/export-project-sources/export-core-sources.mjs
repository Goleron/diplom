/**
 * Экспорт в один .txt только файлов из манифеста (ядро системы).
 * Список путей: core-sources.manifest.json (поле «files»).
 *
 * Запуск: node tools/export-project-sources/export-core-sources.mjs
 */

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "../..");
const MANIFEST_PATH = path.join(__dirname, "core-sources.manifest.json");
const OUTPUT_PATH = path.join(__dirname, "project-core-sources-export.txt");

async function main() {
  const raw = await fs.readFile(MANIFEST_PATH, "utf8");
  const manifest = JSON.parse(raw);
  const files = manifest.files;
  if (!Array.isArray(files) || files.length === 0) {
    console.error("В манифесте нет массива «files».");
    process.exit(1);
  }

  const sep = "=".repeat(80);
  const parts = [
    manifest.title ?? "Экспорт ядра",
    manifest.note ? `Примечание: ${manifest.note}` : "",
    `Корень: ${PROJECT_ROOT}`,
    `Манифест: ${MANIFEST_PATH}`,
    `Файлов в списке: ${files.length}`,
    `Сгенерировано: ${new Date().toISOString()}`,
    "",
  ].filter(Boolean);

  const missing = [];
  let included = 0;

  for (const rel of files) {
    const relNorm = rel.replaceAll("\\", "/");
    const abs = path.join(PROJECT_ROOT, relNorm);
    try {
      const text = await fs.readFile(abs, "utf8");
      parts.push(sep, `FILE: ${relNorm}`, sep, "", text, "");
      included++;
    } catch {
      missing.push(relNorm);
    }
  }

  await fs.writeFile(OUTPUT_PATH, parts.join("\n"), "utf8");

  console.log(`Готово: ${OUTPUT_PATH}`);
  console.log(`Включено: ${included} из ${files.length}`);
  if (missing.length) {
    console.warn("Не найдены (проверьте пути в манифесте):");
    for (const m of missing) console.warn(`  - ${m}`);
    process.exitCode = 1;
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
