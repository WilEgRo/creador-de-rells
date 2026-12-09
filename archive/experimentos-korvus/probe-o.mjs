// Mide el contador de la O del wordmark para colocar el ojo dentro.
import fs from 'node:fs';
import path from 'node:path';
import opentype from 'opentype.js';

const ttf = fs.readFileSync(path.resolve('..', 'marca-ciberseguridad', 'fonts', 'playfair-800.ttf'));
const font = opentype.parse(ttf.buffer.slice(ttf.byteOffset, ttf.byteOffset + ttf.byteLength));

const SIZE = 150;
const glyph = font.charToGlyph('O');
const p = glyph.getPath(0, 0, SIZE);
const d = p.toPathData(3);

// separa contornos por comandos M
const contornos = d.split(/(?=M)/).filter(Boolean);
console.log('advance', (glyph.advanceWidth * SIZE / font.unitsPerEm).toFixed(2));
console.log('bbox glyph', JSON.stringify(glyph.getBoundingBox()));
console.log('contornos', contornos.length);
contornos.forEach((c, i) => {
  // muestrea la curva con el propio parser de opentype
  const cmds = c.match(/[MLCQZ][^MLCQZ]*/g) || [];
  let x = 0, y = 0, sx = 0, sy = 0;
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  const put = (px, py) => { minX = Math.min(minX, px); maxX = Math.max(maxX, px); minY = Math.min(minY, py); maxY = Math.max(maxY, py); };
  for (const cmd of cmds) {
    const n = (cmd.slice(1).match(/-?\d+(\.\d+)?/g) || []).map(Number);
    if (cmd[0] === 'M') { x = n[0]; y = n[1]; sx = x; sy = y; put(x, y); }
    else if (cmd[0] === 'L') { x = n[0]; y = n[1]; put(x, y); }
    else if (cmd[0] === 'C') {
      const [x1, y1, x2, y2, x3, y3] = n;
      for (let t = 0; t <= 1; t += 0.02) {
        const mt = 1 - t;
        put(mt*mt*mt*x + 3*mt*mt*t*x1 + 3*mt*t*t*x2 + t*t*t*x3,
            mt*mt*mt*y + 3*mt*mt*t*y1 + 3*mt*t*t*y2 + t*t*t*y3);
      }
      x = x3; y = y3;
    }
    else if (cmd[0] === 'Q') {
      const [x1, y1, x2, y2] = n;
      for (let t = 0; t <= 1; t += 0.02) {
        const mt = 1 - t;
        put(mt*mt*x + 2*mt*t*x1 + t*t*x2, mt*mt*y + 2*mt*t*y1 + t*t*y2);
      }
      x = x2; y = y2;
    }
    else if (cmd[0] === 'Z') { x = sx; y = sy; }
  }
  console.log(`contorno ${i}: bbox x[${minX.toFixed(2)} ${maxX.toFixed(2)}] y[${minY.toFixed(2)} ${maxY.toFixed(2)}]  centro(${((minX+maxX)/2).toFixed(2)}, ${((minY+maxY)/2).toFixed(2)})  w ${(maxX-minX).toFixed(2)} h ${(maxY-minY).toFixed(2)}`);
  console.log('  d:', c.slice(0, 140) + (c.length > 140 ? '...' : ''));
});
