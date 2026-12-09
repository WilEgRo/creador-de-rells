// Descarga las tipografias de la marca (Playfair Display + Outfit) y genera un CSS local.
// Asi el render es determinista y no depende de la red en cada fotograma.
import fs from 'node:fs';

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const url =
  'https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&family=Playfair+Display:ital,wght@0,600;0,700;0,800;1,600;1,700&display=swap';

let css = await (await fetch(url, { headers: { 'User-Agent': UA } })).text();
if (!css.includes('@font-face')) {
  console.error('No se pudo obtener el CSS de Google Fonts');
  process.exit(1);
}

fs.mkdirSync('fonts', { recursive: true });

const urls = [...new Set([...css.matchAll(/url\((https:[^)]+)\)/g)].map((m) => m[1]))];
let i = 0;
for (const u of urls) {
  const name = `f${i++}.woff2`;
  const buf = Buffer.from(await (await fetch(u)).arrayBuffer());
  fs.writeFileSync(`fonts/${name}`, buf);
  css = css.split(u).join(name);
}

fs.writeFileSync('fonts/fonts.css', css);
console.log(`OK: ${urls.length} archivos woff2 descargados en fonts/`);
