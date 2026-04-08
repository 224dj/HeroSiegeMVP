#!/usr/bin/env node
/**
 * HeroSiege Table Builder
 *
 * Apps Script Web App에서 모든 시트 데이터를 가져와
 * src/data/sheets.json 으로 저장한다.
 *
 * 사용법:
 *   npm run build:tables
 *   node scripts/build-tables.mjs
 *   node scripts/build-tables.mjs --url=<custom_url>
 *
 * 게임 런타임에서는 이 JSON을 import 하여 사용한다 (네트워크 fetch 없음).
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');

const DEFAULT_URL =
  'https://script.google.com/macros/s/AKfycbwRujuzBgR8f4XqQAo00l5hc3tcPwM6fbUdqLiiKMODgQ86PuHBga9yjwDCno5s32WDTw/exec';

const OUTPUT_FILE = path.join(PROJECT_ROOT, 'src', 'data', 'sheets.json');

function parseArgs(argv) {
  const out = {};
  for (const arg of argv.slice(2)) {
    if (arg.startsWith('--')) {
      const eq = arg.indexOf('=');
      if (eq >= 0) {
        out[arg.slice(2, eq)] = arg.slice(eq + 1);
      } else {
        out[arg.slice(2)] = true;
      }
    }
  }
  return out;
}

async function main() {
  const args = parseArgs(process.argv);
  const url = args.url || DEFAULT_URL;

  console.log('[build-tables] fetching:', url);
  const startedAt = Date.now();

  // Apps Script Web App은 종종 302 redirect를 사용 → fetch가 자동 follow
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ${res.statusText}`);
  }

  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch (err) {
    console.error('[build-tables] response was not valid JSON:');
    console.error(text.slice(0, 500));
    throw err;
  }

  if (!json.ok) {
    throw new Error(`API returned error: ${json.error || '(unknown)'}`);
  }
  if (!json.sheets || typeof json.sheets !== 'object') {
    throw new Error('API response missing "sheets" object');
  }

  const sheetNames = Object.keys(json.sheets);
  console.log(`[build-tables] received ${sheetNames.length} sheets:`);
  for (const name of sheetNames) {
    const s = json.sheets[name];
    const rowCount = Array.isArray(s.rows) ? s.rows.length : 0;
    const colCount = Array.isArray(s.columns) ? s.columns.length : 0;
    console.log(`  - ${name.padEnd(22)} cols=${String(colCount).padStart(2)}  rows=${String(rowCount).padStart(4)}`);
  }

  // 빌드 메타데이터 추가
  const output = {
    generatedAt: new Date().toISOString(),
    source: url,
    sheets: json.sheets
  };

  await fs.mkdir(path.dirname(OUTPUT_FILE), { recursive: true });
  await fs.writeFile(OUTPUT_FILE, JSON.stringify(output, null, 2) + '\n', 'utf8');

  const ms = Date.now() - startedAt;
  const stat = await fs.stat(OUTPUT_FILE);
  console.log(
    `[build-tables] wrote ${path.relative(PROJECT_ROOT, OUTPUT_FILE)} ` +
      `(${(stat.size / 1024).toFixed(1)} KB) in ${ms}ms`
  );
}

main().catch((err) => {
  console.error('[build-tables] FAILED:', err.message || err);
  process.exitCode = 1;
});
