#!/usr/bin/env node
// Atajo local: delega en core/make.mjs (se busca hacia arriba hasta la raíz del repo).
// No contiene lógica: todo el pipeline vive en core/.
// Uso (desde esta carpeta): node make.mjs --dry-run  |  node make.mjs
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

let dir = path.dirname(fileURLToPath(import.meta.url));
let core = null;
for (let i = 0; i < 8; i++) {
  const cand = path.join(dir, 'core', 'make.mjs');
  if (fs.existsSync(cand)) { core = cand; break; }
  const parent = path.dirname(dir);
  if (parent === dir) break;
  dir = parent;
}
if (!core) { console.error('[error] no encuentro core/make.mjs hacia arriba desde esta carpeta'); process.exit(1); }
const r = spawnSync(process.execPath, [core, ...process.argv.slice(2)], { stdio: 'inherit' });
process.exit(r.status ?? 1);
