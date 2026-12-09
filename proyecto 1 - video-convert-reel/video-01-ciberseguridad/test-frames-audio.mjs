// Captura fotogramas de prueba en momentos clave del video.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = process.cwd();
const PORT = 8461;
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.woff2': 'font/woff2' };

const server = http.createServer((req, res) => {
  const p = decodeURIComponent((req.url || '/').split('?')[0]);
  fs.readFile(path.join(ROOT, p === '/' ? 'comp.html' : p), (e, d) => {
    if (e) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p).toLowerCase()] || 'application/octet-stream' });
    res.end(d);
  });
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

fs.mkdirSync('preview', { recursive: true });
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
await page.goto(`http://127.0.0.1:${PORT}/comp.html`, { waitUntil: 'networkidle0' });
await page.evaluate(() => document.fonts.ready.then(() => true));
await page.evaluate(() => window.ready);

const times = [1.8, 3.35, 5.0, 8.7, 12.9, 17.2, 21.0, 24.1, 25.35];
for (const t of times) {
  await page.evaluate((x) => window.seek(x), t);
  await page.screenshot({ path: `preview/t_${String(t).replace('.', '_')}.png` });
  console.log('capturado t=' + t);
}
await browser.close();
server.close();
