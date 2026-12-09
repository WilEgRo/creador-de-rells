// Renderiza las tarjetas del kit de marca a PNG (2x) y un PDF de 4 paginas.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'brand');
const PORT = 8470;
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };

const server = http.createServer((req, res) => {
  const p = decodeURIComponent((req.url || '/').split('?')[0]);
  const file = path.join(ROOT, p === '/' ? 'brand-kit.html' : p);
  if (!file.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
  fs.readFile(file, (e, d) => {
    if (e) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(d);
  });
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

fs.mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true,
  args: ['--hide-scrollbars', '--force-device-scale-factor=1', '--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
await page.setViewport({ width: 1080, height: 1350, deviceScaleFactor: 2 });
await page.goto(`http://127.0.0.1:${PORT}/brand-kit.html`, { waitUntil: 'networkidle0', timeout: 60000 });
await page.evaluate(() => document.fonts.ready.then(() => true));
await new Promise((r) => setTimeout(r, 400));

const cards = [
  ['#c-a', '01-modo-seguro.png'],
  ['#c-b', '02-protocolo-cero.png'],
  ['#c-c', '03-puerto-cerrado.png'],
  ['#c-cmp', '04-comparativa.png'],
];
for (const [sel, name] of cards) {
  const el = await page.$(sel);
  if (!el) throw new Error('No existe ' + sel);
  await el.screenshot({ path: path.join(OUT, name) });
  console.log('OK ' + name);
}

await page.pdf({ path: path.join(OUT, 'kit-marca.pdf'), width: '1080px', height: '1350px',
  printBackground: true, pageRanges: '1-4' });
console.log('OK kit-marca.pdf');

await browser.close();
server.close();
