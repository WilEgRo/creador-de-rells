// Genera una hoja de pruebas: ojo de laton dentro de la O del wordmark KORVUS.
import fs from 'node:fs';
import path from 'node:path';
import opentype from 'opentype.js';

const ttf = fs.readFileSync(path.resolve('..', 'marca-ciberseguridad', 'fonts', 'playfair-800.ttf'));
const font = opentype.parse(ttf.buffer.slice(ttf.byteOffset, ttf.byteOffset + ttf.byteLength));

const INK = '#0A0C10', BONE = '#EFE9DC', BRASS = '#C9A45C';
const SIZE = 150, TRACK = SIZE * 0.14;
let x = 0;
const letters = [];
for (const ch of 'KORVUS') {
  const g = font.charToGlyph(ch);
  letters.push({ ch, d: g.getPath(x, 0, SIZE).toPathData(3), x });
  x += g.advanceWidth * SIZE / font.unitsPerEm + TRACK;
}
const WIDTH = x - TRACK;
const O = letters.find((l) => l.ch === 'O');
// contador medido: centro (60.675,-53.1) 53.25 x 105
const CX = O.x + 60.675, CY = -53.1, CW = 53.25, CH = 105;

function wm(mode) {
  const body = letters.map((l) => {
    if (l.ch !== 'O') return `<path d="${l.d}" fill="${BONE}"/>`;
    if (mode === 'C') return '';
    const oPath = `<path d="${l.d}" fill="${BONE}"/>`;
    if (mode === 'A') {
      // el contador es el iris; pupila encima
      return `${oPath}<ellipse cx="${CX}" cy="${CY}" rx="${CW / 2}" ry="${CH / 2}" fill="${BRASS}"/>
        <circle cx="${CX}" cy="${CY - 2}" r="15" fill="${INK}"/>
        <circle cx="${CX - 5}" cy="${CY - 7}" r="3.6" fill="${BONE}"/>`;
    }
    if (mode === 'B') {
      // almendra horizontal dentro del contador
      const hw = 26, hh = 11.5;
      return `${oPath}<path d="M${CX - hw} ${CY} Q${CX} ${CY - hh * 1.5} ${CX + hw} ${CY} Q${CX} ${CY + hh * 1.5} ${CX - hw} ${CY} Z" fill="${BRASS}"/>
        <circle cx="${CX}" cy="${CY}" r="6.4" fill="${INK}"/>
        <circle cx="${CX - 2.2}" cy="${CY - 2.2}" r="1.6" fill="${BONE}"/>`;
    }
    if (mode === 'D') {
      // O con ojo pequeno de laton, sin tocar el borde
      const hw = 21, hh = 9.5;
      return `${oPath}<path d="M${CX - hw} ${CY} Q${CX} ${CY - hh * 1.5} ${CX + hw} ${CY} Q${CX} ${CY + hh * 1.5} ${CX - hw} ${CY} Z" fill="${BRASS}"/>
        <circle cx="${CX}" cy="${CY}" r="5" fill="${INK}"/>
        <circle cx="${CX - 1.8}" cy="${CY - 1.8}" r="1.3" fill="${BONE}"/>`;
    }
    return oPath;
  }).join('');

  // variante C: la O es una almendra que ocupa el ancho de la letra
  const oOnly = mode === 'C'
    ? `<path d="M${O.x + 5.85} ${CY} Q${O.x + 60.675} ${CY - 31} ${O.x + 115.5} ${CY} Q${O.x + 60.675} ${CY + 31} ${O.x + 5.85} ${CY} Z" fill="${BONE}"/>
       <circle cx="${CX}" cy="${CY}" r="24" fill="${BRASS}"/>
       <circle cx="${CX}" cy="${CY}" r="10.5" fill="${INK}"/>
       <circle cx="${CX - 3.4}" cy="${CY - 3.4}" r="2.6" fill="${BONE}"/>`
    : '';

  return `<svg viewBox="-6 -112 ${WIDTH + 12} 120" width="${WIDTH + 12}" height="120" role="img" aria-label="KORVUS">${body}${oOnly}</svg>`;
}

function icon(mode) {
  const box = (inner) => `<svg viewBox="0 0 240 240" width="240" height="240" role="img" aria-label="KORVUS">${inner}</svg>`;
  if (mode === 'i1') return box(`
    <circle cx="120" cy="120" r="76" fill="none" stroke="${BONE}" stroke-width="22"/>
    <circle cx="120" cy="120" r="61" fill="${BRASS}"/>
    <circle cx="120" cy="118" r="25" fill="${INK}"/>
    <circle cx="112" cy="110" r="6" fill="${BONE}"/>`);
  if (mode === 'i2') return box(`
    <path d="M30 120 Q120 58 210 120 Q120 182 30 120 Z" fill="${BONE}"/>
    <circle cx="120" cy="120" r="42" fill="${BRASS}"/>
    <circle cx="120" cy="120" r="19" fill="${INK}"/>
    <circle cx="113" cy="113" r="5" fill="${BONE}"/>`);
  if (mode === 'i3') return box(`
    <path d="M30 120 Q120 58 210 120 Q120 182 30 120 Z" fill="${BRASS}"/>
    <circle cx="120" cy="120" r="34" fill="${INK}"/>
    <circle cx="110" cy="110" r="8" fill="${BONE}"/>`);
  if (mode === 'i4') return box(`
    <circle cx="120" cy="120" r="86" fill="${BRASS}"/>
    <circle cx="120" cy="120" r="34" fill="${INK}"/>
    <circle cx="108" cy="108" r="8" fill="${BONE}"/>`);
  return '';
}

const variants = [
  ['A · contador = iris de laton + pupila', 'A'],
  ['B · almendra dentro del contador', 'B'],
  ['C · la O es una almendra (ojo grande)', 'C'],
  ['D · ojo pequeno de laton, flotando', 'D'],
];

const html = `<!doctype html><html lang="es"><head><meta charset="utf-8">
<link rel="stylesheet" href="fonts/brand-fonts.css">
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  body{width:1500px;background:${INK};color:${BONE};font-family:'JetBrains Mono',monospace}
  .sec{padding:30px 44px;border-bottom:1px solid rgba(239,233,220,.10)}
  .ttl{font-size:11px;letter-spacing:.22em;text-transform:uppercase;opacity:.55;margin-bottom:22px}
  .big{display:flex;align-items:center;gap:60px}
  .small{display:flex;align-items:center;gap:34px;margin-top:26px;opacity:.95}
  .small svg{height:26px;width:auto}
  .icons{display:flex;gap:56px;align-items:flex-end}
  .icons .c{text-align:center}
  .icons .c span{display:block;font-size:10px;letter-spacing:.14em;opacity:.5;margin-top:10px}
  .icons svg{width:180px;height:180px}
  .sizes{display:flex;gap:26px;align-items:flex-end;margin-top:26px}
  .sizes .c{text-align:center}
  .sizes span{display:block;font-size:10px;opacity:.5;margin-top:8px}
</style></head><body>
${variants.map(([label, m]) => `
<div class="sec">
  <div class="ttl">${label}</div>
  <div class="big">${wm(m)}</div>
  <div class="small">${wm(m)}${wm(m)}</div>
</div>`).join('')}
<div class="sec">
  <div class="ttl">Iconos candidatos</div>
  <div class="icons">
    <div class="c">${icon('i1')}<span>i1 · O + pupila</span></div>
    <div class="c">${icon('i2')}<span>i2 · almendra + iris</span></div>
    <div class="c">${icon('i3')}<span>i3 · almendra laton</span></div>
    <div class="c">${icon('i4')}<span>i4 · disco + pupila</span></div>
  </div>
  <div class="sizes">
    <div class="c"><div style="width:96px;height:96px">${icon('i1').replace('width="240" height="240"', 'width="96" height="96"')}</div><span>i1 96</span></div>
    <div class="c"><div style="width:48px;height:48px">${icon('i1').replace('width="240" height="240"', 'width="48" height="48"')}</div><span>i1 48</span></div>
    <div class="c"><div style="width:24px;height:24px">${icon('i1').replace('width="240" height="240"', 'width="24" height="24"')}</div><span>i1 24</span></div>
    <div class="c" style="margin-left:24px"><div style="width:96px;height:96px">${icon('i2').replace('width="240" height="240"', 'width="96" height="96"')}</div><span>i2 96</span></div>
    <div class="c"><div style="width:48px;height:48px">${icon('i2').replace('width="240" height="240"', 'width="48" height="48"')}</div><span>i2 48</span></div>
    <div class="c"><div style="width:24px;height:24px">${icon('i2').replace('width="240" height="240"', 'width="24" height="24"')}</div><span>i2 24</span></div>
  </div>
</div>
</body></html>`;

fs.writeFileSync(path.resolve('..', 'marca-ciberseguridad', 'eye-v1.html'), html);
console.log('OK eye-v1.html  width', WIDTH.toFixed(1), 'O.x', O.x.toFixed(1), 'CX', CX.toFixed(1));
