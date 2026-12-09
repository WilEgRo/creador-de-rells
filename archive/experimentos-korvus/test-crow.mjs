import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(process.cwd(), '..', 'marca-ciberseguridad');
const PORT = 8471;
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent((req.url || '/').split('?')[0]);
  fs.readFile(path.join(ROOT, p === '/' ? 'crow-test.html' : p), (e, d) => {
    if (e) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p).toLowerCase()] || 'application/octet-stream' });
    res.end(d);
  });
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));
const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true, args: ['--hide-scrollbars'] });
const page = await browser.newPage();
await page.setViewport({ width: 1080, height: 1100, deviceScaleFactor: 2 });
await page.goto(`http://127.0.0.1:${PORT}/crow-test.html`, { waitUntil: 'networkidle0' });
await page.evaluate(() => document.fonts.ready.then(() => true));
await new Promise((r) => setTimeout(r, 300));
await page.screenshot({ path: path.join(ROOT, 'crow-test.png'), fullPage: true });
console.log('OK crow-test.png');
await browser.close();
server.close();
