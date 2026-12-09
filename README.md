# creador-de-rells

Fábrica de videos verticales (1080 × 1920, 30 fps) para YouTube Shorts, Facebook
Reels y TikTok. Convierte un audio narrado y una composición HTML en un MP4
listo para publicar, con identidad visual y sonora fija.

La especificación técnica completa está en
[`docs/PROMPT-FABRICA-VIDEOS.md`](docs/PROMPT-FABRICA-VIDEOS.md).

- **Canales:** primero La Martina (cursos de cocina, tips, recetas, historia de
  la cocina); después KORVUS, el canal personal de ciberseguridad.
- **Regla de oro:** un video = una carpeta. Nunca se mezclan dos videos.
- **Pipeline:** HTML/CSS con `seek(t)` → Chrome headless + Puppeteer →
  faster-whisper → FFmpeg con `h264_amf` (GPU AMD) a −14 LUFS.

## Estructura

```
creador-de-rells/
  README.md, .gitignore, package.json   <- este archivo, dependencias (una sola vez)
  docs/PROMPT-FABRICA-VIDEOS.md         <- especificación técnica completa
  core/                                 <- el pipeline, UNA sola copia
    make.mjs                            <- orquestador (se ejecuta desde el video)
    render-audio.mjs                    <- captura de fotogramas en paralelo
    analyze.py                          <- Whisper + envolvente -> analysis.json
    music-bed.py                        <- cama sonora genérica (drone ambiental)
  brands/korvus/                        <- marca KORVUS (ciberseguridad)
    brand/  fonts/  bumper/  tools/     <- logo, fuentes, intro/outro, utilidades
    music-bed.py                        <- copia de referencia de la cama genérica
  brands/la-martina/                    <- marca La Martina (marfil/crema + dorado)
  templates/video-base/                 <- base para un video nuevo
    comp.html  guion.yaml  fonts/  preview/  LEEME.md  make.mjs (shim)
  videos/korvus/01-ciberseguridad/      <- video 01: 25,73 s (cama signature propia)
  videos/korvus/02-phishing/            <- video 02: 44,97 s
  videos/la-martina/                    <- aquí van los videos de La Martina
  archive/                              <- no forma parte del pipeline
    agentes-demo/                       <- demo de orquestación de agentes en Python
    la-martina-video-viejo/             <- proyecto anterior de video, como referencia
    experimentos-korvus/                <- pruebas crow v2-v15, eye, debug
```

Cada carpeta de video tiene un `make.mjs` fino (shim) que delega en
`core/make.mjs`. El pipeline no se copia por video: si cambia `core/`, cambia
para todos. La cama sonora se resuelve así: si el video tiene su propio
`music-bed.py` se usa ese (el video 01 de KORVUS tiene su cama signature);
si no, se usa la genérica de `core/`.

## Cómo se hace un video (Windows)

```powershell
# 1. Instalar dependencias (una sola vez, en la raíz del repo)
cd <ruta-del-repo>
npm install

# 2. Crear la carpeta del video desde la plantilla
Copy-Item -Recurse templates\video-base videos\korvus\03-mi-tema

# 3. Poner la voz como audio.wav (48 kHz, mono). Si viene en M4A/MP3:
ffmpeg -i narracion.m4a -ar 48000 -ac 1 audio.wav

# 4. Editar comp.html (escenas y textos) y guion.yaml (salida, escenas)

# 5. Validar y renderizar (desde la carpeta del video)
cd videos\korvus\03-mi-tema
node make.mjs --dry-run
node make.mjs
```

`make.mjs` encadena todo: analiza el audio (Whisper + envolvente) → genera o
reutiliza la música → captura los fotogramas con Chrome headless → mezcla a
−14 LUFS → codifica con AMF en la GPU → verifica el MP4 con `ffprobe` y borra
`frames/`.

Opciones útiles: `--skip-analyze`, `--force-analyze`, `--skip-music`,
`--force-music`, `--keep-frames`, `--out otra.mp4`, `--workers 4`, `--help`.

## Convenciones

- **Carpetas de video:** `videos/<canal>/<nn>-<tema>/`, por ejemplo
  `videos/korvus/03-phishing-avanzado/`.
- **Versiones de salida:** `<tema>-v1.mp4`, `<tema>-v2.mp4`. Nunca sobrescribir.
- **Frames:** `frames/` es temporal. Se borra después de codificar.
- **Audio:** `audio.wav` (voz, fuente), `music.wav` (cama, generada, no se
  sube a git), `mix_norm.wav` (mezcla final, generada, no se sube a git).
- **Marca:** no se edita dentro de un video. Se cambia en `brands/<canal>/` y
  se propaga a todos sus videos. La paleta oscura de KORVUS no se usa para
  La Martina.

## Videos hechos

- `videos/korvus/01-ciberseguridad/` — 1080 × 1920, 30 fps, H.264 AMF,
  25,73 s, audio AAC 192 kbps a −14 LUFS. Salida: `Ciberseguridad-v4.mp4`.
- `videos/korvus/02-phishing/` — 1080 × 1920, 30 fps, H.264 AMF, 44,97 s,
  audio AAC 192 kbps a −14 LUFS. Salida: `Phishing-v1.mp4`.

Pendiente en ambos: insertar el logo definitivo y añadir intro/outro de 3 s
(`brands/korvus/bumper/`).

## Requisitos

Node 20+, Google Chrome, FFmpeg con AMF (build de gyan.dev / winget),
Python 3.11+ con `numpy` y `faster-whisper`. Detalle en
`docs/PROMPT-FABRICA-VIDEOS.md`, sección 4.

**Carpeta correcta para `npm install`:** solo dentro de la raíz de este
repo, la carpeta que contiene este README y `package.json`
(`.../creador-de-rells-v2`). Nunca en la carpeta padre: ahí npm usa otro
`package.json` y puede borrar paquetes de otro proyecto.

**Si falla con `No module named 'numpy'`:** es que `make.mjs` encontró el
Python de Microsoft Store (`WindowsApps`), que no tiene numpy. El
orquestador ahora lo detecta y falla antes de renderizar. Arreglo:
```powershell
py -m pip install numpy faster-whisper
```
O fijá el Python real:
```powershell
$env:PYTHON = "C:\Users\wilson\AppData\Local\Programs\Python\Python311\python.exe"
```
Verificá antes con `where python`, `where py` y `py -c "import numpy; print('ok')"`.
