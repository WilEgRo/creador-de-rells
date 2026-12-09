# Resumen del rediseño — rama `redisenio/estructura`

Rediseño de `WilEgRo/creador-de-rells` a partir del tarball de `main`
(sin `.git`, sin clonar la copia bloqueada anterior). No se hizo push: esta
carpeta es el contenido listo para subir a la rama `redisenio/estructura`.

## Resultado en números

- **563 → 370 archivos** (202 borrados, 9 nuevos).
- **153 MB → 47 MB** en disco.
- **0 referencias** a `proyecto 1`, `proyecto 2`, `plantilla-video`,
  `marca-ciberseguridad` o `M:\opencode` fuera de `archive/`.
- **0 `.git`** en esta copia (verificado con `find . -name .git`).

## Estructura final

```
creador-de-rells/
  README.md, .gitignore, package.json
  docs/PROMPT-FABRICA-VIDEOS.md
  core/                  make.mjs, render-audio.mjs, analyze.py, music-bed.py
  brands/korvus/         README, brand-kit.html, korvus-kit.html, brand/,
                         fonts/, music-bed.py, bumper/, tools/
  brands/la-martina/     README.md (marca por crear: marfil/crema + dorado)
  templates/video-base/  comp.html, guion.yaml, fonts/, preview/, LEEME.md,
                         make.mjs (shim)
  videos/korvus/01-ciberseguridad/   comp.html, guion.yaml, audio.wav,
                         analysis.json, fonts/, preview/,
                         music-bed.py (cama signature), make.mjs (shim), README.md
  videos/korvus/02-phishing/         igual, sin music-bed.py propio,
                         LEEME.md, README.md
  videos/la-martina/     README.md
  archive/agentes-demo/
  archive/la-martina-video-viejo/
  archive/experimentos-korvus/
```

## Qué cambió y por qué

- **Core único:** `make.mjs`, `render-audio.mjs`, `analyze.py` y
  `music-bed.py` (genérica) vivían copiados 3 veces (plantilla, video 01,
  phishing) y eran idénticos. Ahora hay una sola copia en `core/`.
- **`core/make.mjs` adaptado:** define `CORE_DIR` (su propia carpeta) y
  `VIDEO_DIR` (cwd = carpeta del video). Valida `comp.html` en el video y
  `render-audio.mjs` / `analyze.py` en `core/`; los invoca por ruta
  absoluta. La cama sonora se resuelve como `music-bed.py` del video si
  existe, si no la genérica de `core/`.
- **Shim `make.mjs`:** idéntico en `templates/video-base/` y en los dos
  videos. Busca `core/make.mjs` hasta 8 niveles hacia arriba y lo ejecuta
  con los mismos argumentos. No contiene lógica de pipeline.
- **Cama signature conservada:** el `music-bed.py` del video 01 **no** era
  igual al genérico (acordes Dm9–Bbmaj7–Gm9–Asus, pulso tipo latido, risers
  en 5.0/10.4/14.3/18.1/21.8, DUR 26.0). Se conservó en
  `videos/korvus/01-ciberseguridad/music-bed.py`. El video 02 usa la
  genérica de `core/`.
- **Herramientas de marca** (`brands/korvus/tools/`): `render-brand.mjs`,
  `render-korvus.mjs`, `render-logo-sheet.mjs`, `export-logo-png.mjs` y
  `make-logo-pack.mjs` ahora resuelven sus rutas desde su propia ubicación
  (`fileURLToPath`), no desde el cwd ni desde `marca-ciberseguridad`.
  `make-playfair-800.py` usa `pathlib` relativo al script.
  `render-bumper.mjs` no cambió (se ejecuta desde `brands/korvus/bumper/`).
- **`npm install` una sola vez:** el `package.json` raíz declara
  `puppeteer-core@^25.19.0`. Antes se instalaba por carpeta de video.
- **READMEs nuevos:** raíz, `brands/la-martina/`, `videos/la-martina/`,
  `videos/korvus/01-ciberseguridad/`, `videos/korvus/02-phishing/`
  (reescrito sin rutas `M:\opencode`) y `brands/korvus/tools/`.
  `templates/video-base/LEEME.md` y `docs/PROMPT-FABRICA-VIDEOS.md`
  (secciones 3, 4 y 13) actualizados a la estructura nueva.

## Qué se borró (queda en el historial de `main`)

- `__pycache__/` y `*.pyc` (3 archivos).
- `orquestador_paralelo.zip`.
- `music.wav` y `mix_norm.wav` de los dos videos (generados; se regeneran
  con `node make.mjs`).
- `frames-intro/` y `frames-outro/` (180 PNG, ~81 MB, generados).
- `package.json` / `package-lock.json` duplicados por video (los sustituye
  el `package.json` raíz).
- Scripts duplicados del core en cada video (`analyze.py`, `make.mjs`,
  `render-audio.mjs`, y el `music-bed.py` genérico de phishing).
- El README viejo de la raíz y el del proyecto 1 (sustituidos por el nuevo
  `README.md`).

**No se borró:** `audio.wav` fuente, `analysis.json`, `fonts/*.woff2`,
logos SVG/PNG definitivos, PDFs de marca ni ningún `comp.html` /
`guion.yaml`. No había MP4 en el repo.

## Qué fue a `archive/` (fuera del pipeline, pero conservado)

- `archive/agentes-demo/` — demo de orquestación de agentes en Python
  (`agente1-3`, `orquestador.py`, `orquestador_paralelo.py`,
  `README_AGENTES.md`). No forma parte del pipeline de video.
- `archive/la-martina-video-viejo/` — proyecto anterior de video, entero y
  tal cual, como referencia.
- `archive/experimentos-korvus/` — pruebas del cuervo v2–v15 y x9, eye-v1,
  `crow-test`, `crow-ref`, `debug.mjs`, `probe-o.mjs`, `make-eye-test.mjs`,
  `test-crow.mjs`, `test-frames-audio.mjs`, `render-crow-v*.mjs`,
  `render-eye-v1.mjs`, `contact-sheet*.jpg`, `preview-restyle/` y
  `brand-fonts-remote.css`.

## Comando por video (Windows, desde la carpeta del video)

```powershell
# Una sola vez, en la raíz del repo:
npm install

# Desde la carpeta del video:
node make.mjs --dry-run
node make.mjs
```

Crear un video nuevo:

```powershell
Copy-Item -Recurse templates\video-base videos\korvus\03-mi-tema
```

## Validaciones hechas (sin renderizar: no hay Chrome/FFmpeg Windows aquí)

- `node --check` en **todos** los `.mjs` del árbol: 0 fallos.
- `python3 -m py_compile` en **todos** los `.py`: OK (los `__pycache__`
  que generó la comprobación se borraron después).
- `node make.mjs --help` desde `videos/korvus/01-ciberseguridad/`: OK
  (el shim encuentra `core/make.mjs`).
- `node make.mjs --dry-run` en `01-ciberseguridad`: OK, exit 0. El plan
  muestra `core/analyze.py`, la cama propia del video
  (`videos/korvus/01-ciberseguridad/music-bed.py`) y
  `core/render-audio.mjs`.
- `node make.mjs --dry-run` en `02-phishing`: OK, exit 0. Usa la cama
  genérica de `core/music-bed.py`.
- `node make.mjs --dry-run` en `templates/video-base/`: falla como debe
  (no hay voz), con el mensaje claro `no encuentro la voz: audio.wav`.
- `grep` de referencias rotas a las rutas viejas fuera de `archive/`: sin
  coincidencias.

## Pendientes

1. **Probar un render real en Windows** (`node make.mjs --dry-run` y luego
   `node make.mjs`) en los dos videos, para dar el rediseño por cerrado.
   Es el paso que no se pudo hacer aquí.
2. **Subir esta carpeta a la rama `redisenio/estructura`** en GitHub y
   revisarla en un PR contra `main` (no pushear directo a `main`).
3. `make-logo-pack.mjs` importa `wawoff2` y `opentype.js`, que no están en
   ningún `package.json`. No se inventaron versiones: si se usa, hay que
   instalarlas en Windows y añadir las versiones reales al `package.json`
   raíz. Documentado también en `brands/korvus/tools/README.md`.
4. Insertar el logo definitivo y la intro/outro de 3 s en los dos videos
   (`brands/korvus/bumper/`).
5. Crear el pack de marca de La Martina en `brands/la-martina/` (logo,
   fuentes, kit, bumper) antes del primer video de cocina.
