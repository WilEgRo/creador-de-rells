// Exporta el pack de logo a PNG en los tamanos de uso.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'brand', 'logo');
const PNGOUT = path.join(ROOT, 'png');
fs.mkdirSync(PNGOUT, { recursive: true });
const PORT = 8477;
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

const server = http.createServer((req, res) => {
  const p = decodeURIComponent((req.url || '/').split('?')[0]);
  const file = path.join(ROOT, p);
  if (!file.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
  fs.readFile(file, (e, d) => {
    if (e) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(d);
  });
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

// Alto proporcional al viewBox real de cada SVG (el lockup cambia de ancho con la fuente).
function aspect(file) {
  const s = fs.readFileSync(path.join(ROOT, file), 'utf8');
  const m = s.match(/viewBox="([^"]+)"/);
  if (!m) throw new Error('sin viewBox: ' + file);
  const [, , , w, h] = m[1].trim().split(/\s+/).map(Number);
  return h / w;
}

const jobs = [];
const iconSizes = [1024, 512, 256, 128, 64, 48, 32, 24];
for (const size of iconSizes) {
  jobs.push({ file: 'korvus-icon-bone.svg', name: `korvus-icon-bone-${size}`, w: size, h: size });
  jobs.push({ file: 'korvus-icon-ink.svg', name: `korvus-icon-ink-${size}`, w: size, h: size });
}
for (const size of iconSizes) {
  jobs.push({ file: 'korvus-icon-mono.svg', name: `korvus-icon-mono-${size}`, w: size, h: size });
  jobs.push({ file: 'korvus-icon-bone-hole.svg', name: `korvus-icon-bone-hole-${size}`, w: size, h: size });
}
for (const size of [48, 32, 24, 16]) {
  jobs.push({ file: 'korvus-icon-bone-min.svg', name: `korvus-icon-bone-min-${size}`, w: size, h: size });
  jobs.push({ file: 'korvus-icon-ink-min.svg', name: `korvus-icon-ink-min-${size}`, w: size, h: size });
}
for (const size of [1024, 512, 256]) {
  jobs.push({ file: 'korvus-avatar.svg', name: `korvus-avatar-${size}`, w: size, h: size });
}
for (const [file, base] of [['korvus-lockup-ink.svg', 'korvus-lockup-ink'], ['korvus-lockup-bone.svg', 'korvus-lockup-bone'], ['korvus-lockup-mono.svg', 'korvus-lockup-mono'], ['korvus-lockup-bone-hole.svg', 'korvus-lockup-bone-hole']]) {
  const r = aspect(file);
  for (const w of [2048, 1024, 512]) {
    jobs.push({ file, name: `${base}-${w}`, w, h: Math.round(w * r) });
  }
}
for (const [file, base] of [['korvus-lockup-stacked-ink.svg', 'korvus-lockup-stacked-ink'], ['korvus-lockup-stacked-bone.svg', 'korvus-lockup-stacked-bone']]) {
  const r = aspect(file);
  for (const w of [1024, 512]) {
    jobs.push({ file, name: `${base}-${w}`, w, h: Math.round(w * r) });
  }
}

const rows = jobs.map((j, i) =>
  `<div class="asset" id="a${i}" style="width:${j.w}px;height:${j.h}px"><img src="http://127.0.0.1:${PORT}/${j.file}"></div>`
).join('');
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;padding:0;background:transparent}
.asset{display:block;overflow:hidden}
.asset img{display:block;width:100%;height:100%}
</style></head><body>${rows}</body></html>`;

const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true, args: ['--hide-scrollbars', '--force-color-profile=srgb'] });
const page = await browser.newPage();
await page.setViewport({ width: 2200, height: 1200, deviceScaleFactor: 1 });
await page.setContent(html, { waitUntil: 'networkidle0' });
await page.evaluate(async () => {
  await Promise.all(Array.from(document.images).map((img) => img.complete ? Promise.resolve() : new Promise((r) => img.onload = r)));
});
await new Promise((r) => setTimeout(r, 300));

for (let i = 0; i < jobs.length; i++) {
  const j = jobs[i];
  const el = await page.$('#a' + i);
  if (!el) throw new Error('missing ' + i);
  await el.screenshot({ path: path.join(PNGOUT, j.name + '.png'), omitBackground: true });
  console.log('OK ' + j.name + '.png');
}

await browser.close();
server.close();
