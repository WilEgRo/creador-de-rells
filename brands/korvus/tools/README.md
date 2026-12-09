# Herramientas de marca KORVUS

Scripts para regenerar los assets de `brands/korvus/` a partir de sus
fuentes. Se ejecutan desde esta carpeta (`brands/korvus/tools/`), salvo
`render-bumper.mjs`, que se ejecuta desde `brands/korvus/bumper/`.

| Script | Qué hace |
|---|---|
| `render-brand.mjs` | Tarjetas del kit de marca a PNG (2x) y `brand/kit-marca.pdf`. |
| `render-korvus.mjs` | Manual KORVUS a PNG (2x) y `brand/korvus-manual.pdf`. |
| `render-logo-sheet.mjs` | Hoja de contactos del pack de logo (`brand/logo/logo-sheet.png`). |
| `export-logo-png.mjs` | Exporta el pack de logo SVG a PNG en los tamaños de uso. |
| `make-logo-pack.mjs` | Genera el pack de logo SVG a partir del símbolo aprobado. |
| `make-playfair-800.py` | Instancia Playfair Display 800 (variable → TTF estático) con fontTools. |

Todos resuelven sus rutas relativas a su propia ubicación (no dependen del
cwd, salvo `render-bumper.mjs`, que sirve `bumper.html` desde su cwd).

## Pendiente conocido

`make-logo-pack.mjs` importa `wawoff2` y `opentype.js`, que **no están en
ningún `package.json`** (tampoco en el raíz). No se inventaron versiones:
si se quiere usar ese script hay que instalarlas aparte en Windows y añadir
las versiones reales a `package.json`. El resto de scripts solo necesitan
`puppeteer-core` (ya en el `package.json` raíz).
