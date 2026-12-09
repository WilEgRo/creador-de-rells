// Renderiza la intro o el cierre de 3 s (90 fotogramas, 1080x1920).
// Uso: node render-bumper.mjs intro|outro
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const MODE = process.argv[2] === 'outro' ? 'outro' : 'intro';
const ROOT = process.cwd();
const PORT = MODE === 'outro' ? 8462 : 8461;
const W = 1080, H = 1920, FPS = 30, DURATION = 3;
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ARGS = ['--hide-scrollbars', '--force-device-scale-factor=1', '--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'];
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.woff2': 'font/woff2' };

const server = http.createServer((req, res) => {
  const p = decodeURIComponent((req.url || '/').split('?')[0]);
  const file = path.join(ROOT, p === '/' ? 'bumper.html' : p);
  if (!file.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
  fs.readFile(file, (e, d) => {
    if (e) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(d);
  });
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

const outDir = path.join(ROOT, `frames-${MODE}`);
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const total = Math.round(DURATION * FPS);
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ARGS });
const page = await browser.newPage();
await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
await page.goto(`http://127.0.0.1:${PORT}/bumper.html?mode=${MODE}`, { waitUntil: 'networkidle0', timeout: 60000 });
await page.evaluate(() => document.fonts.ready.then(() => true));
await page.evaluate(() => window.ready);

for (let i = 0; i < total; i++) {
  await page.evaluate((t) => window.seek(t), i / FPS);
  await page.screenshot({ path: path.join(outDir, `frame_${String(i).padStart(4, '0')}.png`) });
}

// póster para revisión
await page.evaluate(() => window.seek(2.0));
await page.screenshot({ path: path.join(ROOT, `bumper-${MODE}-poster.png`) });

await browser.close();
server.close();
console.log(`OK ${total} fotogramas ${MODE} + bumper-${MODE}-poster.png`);
