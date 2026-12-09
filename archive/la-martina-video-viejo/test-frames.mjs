// Captura fotogramas de prueba en momentos clave para revisar el diseno.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = process.cwd();
const PORT = 8453;
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2' };

const server = http.createServer((req, res) => {
  const p = decodeURIComponent((req.url || '/').split('?')[0]);
  const file = path.join(ROOT, p === '/' ? 'comp.html' : p);
  fs.readFile(file, (e, d) => {
    if (e) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(d);
  });
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

fs.mkdirSync('preview', { recursive: true });
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
const page = await browser.newPage();
await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
await page.goto(`http://127.0.0.1:${PORT}/comp.html`, { waitUntil: 'networkidle0' });
await page.evaluate(() => document.fonts.ready.then(() => true));

const times = [1.0, 2.4, 4.7, 7.8, 10.1, 11.9];
for (const t of times) {
  await page.evaluate((x) => window.seek(x), t);
  await page.screenshot({ path: `preview/t_${String(t).replace('.', '_')}.png` });
  console.log('capturado t=' + t);
}
await browser.close();
server.close();
