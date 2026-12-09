import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = process.cwd(), PORT = 8462;
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent((req.url || '/').split('?')[0]);
  fs.readFile(path.join(ROOT, p === '/' ? 'comp.html' : p), (e, d) => {
    if (e) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p).toLowerCase()] || 'application/octet-stream' });
    res.end(d);
  });
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));
const browser = await puppeteer.launch({ executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
await page.setViewport({ width: 1080, height: 1920 });
page.on('console', (m) => console.log('PAGE:', m.text()));
page.on('pageerror', (e) => console.log('ERROR:', e.message));
await page.goto(`http://127.0.0.1:${PORT}/comp.html`, { waitUntil: 'networkidle0' });
await page.evaluate(() => document.fonts.ready.then(() => true));
await page.evaluate(() => window.ready);
await page.evaluate(() => window.seek(3.35));
const info = await page.evaluate(() => {
  const ids = ['doorWrap', 'doorFrame', 'doorPanel', 'lockIcon', 's0'];
  const out = {};
  for (const id of ids) {
    const el = id === 'doorFrame' ? document.querySelector('.doorFrame') : document.getElementById(id);
    if (!el) { out[id] = 'NO EXISTE'; continue; }
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    out[id] = { op: cs.opacity, disp: cs.display, vis: cs.visibility, rect: [r.x, r.y, r.width, r.height].map((v) => Math.round(v)), transform: cs.transform, bg: cs.backgroundColor, border: cs.borderColor };
  }
  return out;
});
console.log(JSON.stringify(info, null, 2));
await browser.close();
server.close();
