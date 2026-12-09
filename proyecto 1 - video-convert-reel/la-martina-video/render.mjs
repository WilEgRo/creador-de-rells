// Renderiza comp.html fotograma a fotograma con Chrome headless.
// Uso: node render.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = process.cwd();
const PORT = 8452;
const W = 1080;
const H = 1920;
const FPS = 30;
const DURATION = 12.4; // debe coincidir con DURATION en comp.html

const CHROME_PATHS = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
];
const chrome = CHROME_PATHS.find((p) => fs.existsSync(p));
if (!chrome) {
  console.error('No se encontro Chrome ni Edge instalado.');
  process.exit(1);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.wav': 'audio/wav',
  '.mp4': 'video/mp4',
};

// Servidor estatico local (evita problemas de file:// con fuentes)
const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  const file = path.join(ROOT, urlPath === '/' ? 'comp.html' : urlPath);
  if (!file.startsWith(ROOT)) {
    res.writeHead(403);
    res.end();
    return;
  }
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('not found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
    });
    res.end(data);
  });
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

const outDir = path.join(ROOT, 'frames');
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: true,
  args: ['--hide-scrollbars', '--force-device-scale-factor=1', '--font-render-hinting=none'],
});
const page = await browser.newPage();
await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
await page.goto(`http://127.0.0.1:${PORT}/comp.html`, {
  waitUntil: 'networkidle0',
  timeout: 60000,
});
await page.evaluate(() => document.fonts.ready.then(() => true));
await page.evaluate(() => window.seek(0));
await new Promise((r) => setTimeout(r, 250));

const total = Math.round(DURATION * FPS);
const t0 = Date.now();
for (let i = 0; i < total; i++) {
  await page.evaluate((t) => window.seek(t), i / FPS);
  await page.screenshot({
    path: path.join(outDir, `frame_${String(i).padStart(4, '0')}.png`),
  });
  if (i % 30 === 29) {
    const el = (Date.now() - t0) / 1000;
    console.log(`fotogramas ${i + 1}/${total} - ${el.toFixed(1)}s (${((i + 1) / el).toFixed(1)} fps)`);
  }
}
await browser.close();
server.close();
console.log(`Hecho: ${total} fotogramas en ${outDir}`);
