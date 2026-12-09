// Genera el pack de logo KORVUS en SVG a partir del simbolo aprobado.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as wawoff2 from 'wawoff2';
import opentype from 'opentype.js';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'brand', 'logo');
fs.mkdirSync(OUT, { recursive: true });

const SIL = 'M98 198 C99 186 100 160 98 136 C94 124 92 114 94 104 C90 84 98 64 114 54 C126 46 144 46 156 54 C164 59 168 66 170 72 C182 80 196 90 206 98 C210 101 212 108 208 112 C205 112 202 110 198 108 C188 109 175 111 164 112 C158 113 155 117 154 122 C150 134 148 158 146 182 C146 190 148 195 150 198 Z';
const BROW = 'M126 78 L160 84 L162 94 L136 88 Z';
const EYE = { cx: 150, cy: 96, r: 6.2 };
const VB = '35 6.5 240 240';
const VBMIN = '84 40 134 164';
const INK = '#0A0C10';
const BONE = '#EFE9DC';
const BRASS = '#C9A45C';

// --- wordmark a paths ---
// Playfair Display es variable: f9.woff2 vectoriza la instancia Regular.
// playfair-800.ttf se genera con fontTools (ver make-playfair-800.py).
const ttfBuffer = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'fonts', 'playfair-800.ttf'));
const font = opentype.parse(ttfBuffer.buffer.slice(ttfBuffer.byteOffset, ttfBuffer.byteOffset + ttfBuffer.byteLength));

function wordmark(size) {
  const track = size * 0.14;
  let x = 0;
  const letters = [];
  for (const ch of 'KORVUS') {
    const glyph = font.charToGlyph(ch);
    const p = glyph.getPath(x, 0, size);
    letters.push({ ch, d: p.toPathData(2), x });
    x += glyph.advanceWidth * size / font.unitsPerEm + track;
  }
  return { letters, width: x - track, track };
}

const wm100 = wordmark(100);
const wm150 = wordmark(150);

// --- helpers ---
const maskFull = (id) => `<mask id="${id}" maskUnits="userSpaceOnUse" x="35" y="6.5" width="240" height="240"><path d="${SIL}" fill="#fff"/><path d="${BROW}" fill="#000"/></mask>`;
const maskMono = (id) => `<mask id="${id}" maskUnits="userSpaceOnUse" x="35" y="6.5" width="240" height="240"><path d="${SIL}" fill="#fff"/><path d="${BROW}" fill="#000"/><circle cx="${EYE.cx}" cy="${EYE.cy}" r="${EYE.r}" fill="#000"/></mask>`;

function icon({ body, eye = BRASS, mono = false, min = false }) {
  const defs = min ? '' : `<defs>${mono ? maskMono('cut') : maskFull('cut')}</defs>`;
  const pathEl = `<path d="${SIL}" fill="${body}"${min ? '' : ' mask="url(#cut)"'}/>`;
  const eyeEl = mono ? '' : `<circle cx="${EYE.cx}" cy="${EYE.cy}" r="${EYE.r}" fill="${eye}"/>`;
  const vb = min ? VBMIN : VB;
  const [w, h] = min ? [134, 164] : [240, 240];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${w}" height="${h}" role="img" aria-label="KORVUS">${defs}${pathEl}${eyeEl}</svg>\n`;
}

function symbolCrow({ body, eye = BRASS, mono = false }) {
  const defs = mono ? maskMono('crowCut') : maskFull('crowCut');
  const eyeEl = mono ? '' : `<circle cx="${EYE.cx}" cy="${EYE.cy}" r="${EYE.r}" fill="${eye}"/>`;
  return `<symbol id="crow" viewBox="${VB}"><defs>${defs}</defs><path d="${SIL}" fill="${body}" mask="url(#crowCut)"/>${eyeEl}</symbol>`;
}

function lettersSvg(wm, color, accent = BRASS) {
  return wm.letters.map((l) =>
    `<path d="${l.d}" fill="${l.ch === 'O' ? accent : color}"/>`
  ).join('');
}

function lockup({ body, color, accent = BRASS, mono = false }) {
  const wm = wm100;
  const iconBox = 112;
  const iconY = -90.4;
  const wmX = 119;
  const viewW = Math.ceil(wmX + wm.width + 15);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -110 ${viewW} 132" width="${viewW}" height="132" role="img" aria-label="KORVUS">
<defs>${symbolCrow({ body, mono })}</defs>
<use href="#crow" x="0" y="${iconY}" width="${iconBox}" height="${iconBox}"/>
<g transform="translate(${wmX},0)">${lettersSvg(wm, color, mono ? color : accent)}</g>
</svg>\n`;
}

function stacked({ body, color, accent = BRASS, mono = false }) {
  const wm = wm150;
  const wmX = (800 - wm.width) / 2;
  const baseline = 400;
  const iconBox = 220;
  const iconX = (800 - iconBox) / 2;
  const iconY = 80;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500" role="img" aria-label="KORVUS">
<defs>${symbolCrow({ body, mono })}</defs>
<use href="#crow" x="${iconX}" y="${iconY}" width="${iconBox}" height="${iconBox}"/>
<g transform="translate(${wmX},${baseline})">${lettersSvg(wm, color, mono ? color : accent)}</g>
</svg>\n`;
}

function avatar() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024" role="img" aria-label="KORVUS">
<rect width="1024" height="1024" fill="${INK}"/>
<defs>${symbolCrow({ body: BONE })}</defs>
<use href="#crow" x="49" y="49" width="960" height="960"/>
</svg>\n`;
}

const files = {
  'korvus-icon-bone.svg': icon({ body: BONE }),
  'korvus-icon-ink.svg': icon({ body: INK }),
  'korvus-icon-mono.svg': icon({ body: INK, mono: true }),
  'korvus-icon-bone-hole.svg': icon({ body: BONE, mono: true }),
  'korvus-icon-bone-min.svg': icon({ body: BONE, min: true }),
  'korvus-icon-ink-min.svg': icon({ body: INK, min: true }),
  'korvus-avatar.svg': avatar(),
  'korvus-lockup-ink.svg': lockup({ body: INK, color: INK }),
  'korvus-lockup-bone.svg': lockup({ body: BONE, color: BONE }),
  'korvus-lockup-mono.svg': lockup({ body: INK, color: INK, mono: true }),
  'korvus-lockup-bone-hole.svg': lockup({ body: BONE, color: BONE, mono: true }),
  'korvus-lockup-stacked-ink.svg': stacked({ body: INK, color: INK }),
  'korvus-lockup-stacked-bone.svg': stacked({ body: BONE, color: BONE }),
};

for (const [name, svg] of Object.entries(files)) {
  fs.writeFileSync(path.join(OUT, name), svg);
  console.log('OK ' + name);
}
console.log('Wordmark 100: width ' + wm100.width.toFixed(1));
