/**
 * Собирает исходники проекта в один .txt (для отчёта / архива).
 * Запуск из корня репозитория: node tools/export-project-sources/export-sources.mjs
 * Или из этой папки: node export-sources.mjs
 */

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const EXCLUDE_DIR_NAMES = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  "out",
  ".next",
  "coverage",
  "venv",
  ".venv",
  "__pycache__",
  ".turbo",
  ".cache",
  ".vite",
  "target",
]);

const EXCLUDE_FILE_NAMES = new Set([
  "package-lock.json",
  "pnpm-lock.yaml",
  "yarn.lock",
  "bun.lockb",
]);

const CODE_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".json",
  ".md",
  ".sql",
  ".yaml",
  ".yml",
  ".toml",
  ".html",
  ".htm",
  ".css",
  ".scss",
  ".less",
  ".vue",
  ".svelte",
  ".sh",
  ".bat",
  ".ps1",
  ".prisma",
  ".graphql",
  ".env",
  ".example",
]);

const SPECIAL_FILE_NAMES = new Set([
  "dockerfile",
  "makefile",
  "gemfile",
  "rakefile",
  "jenkinsfile",
]);

/** Пропуск слишком больших файлов (байты) */
const MAX_FILE_BYTES = 2 * 1024 * 1024;

function shouldIncludeFile(relPosix, base, ext) {
  const lowerBase = base.toLowerCase();
  if (EXCLUDE_FILE_NAMES.has(lowerBase)) return false;
  if (lowerBase === ".env" && relPosix.includes("node_modules")) return false;
  if (SPECIAL_FILE_NAMES.has(lowerBase)) return true;
  if (CODE_EXTENSIONS.has(ext)) return true;
  if (ext === "" && lowerBase.startsWith(".env")) return true;
  return false;
}

async function collectFiles(dirAbs, rootAbs, acc) {
  const entries = await fs.readdir(dirAbs, { withFileTypes: true });
  for (const ent of entries) {
    const abs = path.join(dirAbs, ent.name);
    const rel = path.relative(rootAbs, abs);
    const relPosix = rel.split(path.sep).join("/");

    if (ent.isDirectory()) {
      if (EXCLUDE_DIR_NAMES.has(ent.name)) continue;
      await collectFiles(abs, rootAbs, acc);
      continue;
    }
    if (!ent.isFile()) continue;

    const ext = path.extname(ent.name).toLowerCase();
    if (!shouldIncludeFile(relPosix, ent.name, ext)) continue;

    const st = await fs.stat(abs);
    if (st.size > MAX_FILE_BYTES) continue;

    acc.push({ abs, relPosix });
  }
}

async function main() {
  const projectRoot = path.resolve(__dirname, "../..");
  const outputPath = path.join(__dirname, "project-sources-export.txt");

  const files = [];
  await collectFiles(projectRoot, projectRoot, files);
  files.sort((a, b) => a.relPosix.localeCompare(b.relPosix, "en"));

  const sep = "=".repeat(80);
  const parts = [
    `Экспорт исходного кода`,
    `Корень: ${projectRoot}`,
    `Файлов: ${files.length}`,
    `Сгенерировано: ${new Date().toISOString()}`,
    "",
  ];

  for (const { abs, relPosix } of files) {
    let text;
    try {
      text = await fs.readFile(abs, "utf8");
    } catch {
      continue;
    }
    parts.push(sep, `FILE: ${relPosix}`, sep, "", text, "");
  }

  await fs.writeFile(outputPath, parts.join("\n"), "utf8");
  console.log(`Готово: ${outputPath}`);
  console.log(`Включено файлов: ${files.length}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
