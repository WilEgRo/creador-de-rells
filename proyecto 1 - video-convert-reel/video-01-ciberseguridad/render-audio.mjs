// Renderiza comp.html en paralelo con varios navegadores (mas rapido).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = process.cwd();
const PORT = 8460;
const W = 1080, H = 1920, FPS = 30;
// La duracion manda desde analysis.json: nunca se desincroniza.
const DURATION = JSON.parse(fs.readFileSync(path.join(ROOT, 'analysis.json'), 'utf8')).duration;
const WORKERS = Number(process.env.WORKERS) || 3;
const CHROME = process.env.CHROME || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ARGS = ['--hide-scrollbars', '--force-device-scale-factor=1', '--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'];
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.woff2': 'font/woff2' };

const server = http.createServer((req, res) => {
  const p = decodeURIComponent((req.url || '/').split('?')[0]);
  const file = path.join(ROOT, p === '/' ? 'comp.html' : p);
  if (!file.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
  fs.readFile(file, (e, d) => {
    if (e) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(d);
  });
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

const outDir = path.join(ROOT, 'frames');
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const total = Math.round(DURATION * FPS);
const t0 = Date.now();
let done = 0;

async function worker(w) {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ARGS });
  const page = await browser.newPage();
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  await page.goto(`http://127.0.0.1:${PORT}/comp.html`, { waitUntil: 'networkidle0', timeout: 60000 });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.evaluate(() => window.ready);
  for (let i = w; i < total; i += WORKERS) {
    await page.evaluate((t) => window.seek(t), i / FPS);
    await page.screenshot({ path: path.join(outDir, `frame_${String(i).padStart(4, '0')}.png`) });
    done++;
    if (done % 50 === 0) {
      const el = (Date.now() - t0) / 1000;
      console.log(`${done}/${total} fotogramas - ${el.toFixed(0)}s (${(done / el).toFixed(2)} fps)`);
    }
  }
  await browser.close();
}

await Promise.all([...Array(WORKERS)].map((_, i) => worker(i)));
server.close();
console.log(`Hecho: ${total} fotogramas en ${((Date.now() - t0) / 1000).toFixed(0)}s`);
