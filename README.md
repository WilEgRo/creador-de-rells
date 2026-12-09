# Proyecto 1 — video-convert-reel

Fábrica de videos verticales (1080 × 1920, 30 fps) para el canal de ciberseguridad.
Convierte un audio narrado y una composición HTML en un MP4 listo para publicar, con
identidad visual y sonora fija.

Este README es el índice del proyecto. La especificación técnica completa está en
[`PROMPT-FABRICA-VIDEOS.md`](PROMPT-FABRICA-VIDEOS.md).

---

## Regla de oro

**Un video = una carpeta.** Nunca se mezclan dos videos en la misma carpeta.

- Proyecto actual: `M:\opencode\proyecto 1 - video-convert-reel`
- Proyecto siguiente: `M:\opencode\proyecto 2 - <tema>`
- Proyecto 3: `M:\opencode\proyecto 3 - <tema>`

Los proyectos son hermanos dentro de `M:\opencode`. La marca (`marca-ciberseguridad`) es
compartida y, por ahora, vive dentro del proyecto 1.

---

## Mapa de la carpeta

| Ruta | Qué es | Estado |
|---|---|---|
| `video-01-ciberseguridad\` | Video 01: ciberseguridad, 25,73 s. Pipeline completo (HTML + render + audio + `make.mjs`). | Activo |
| `plantilla-video\` | Base reutilizable para un video nuevo: `comp.html`, `make.mjs`, `guion.yaml`, fuentes y `node_modules`. | Lista |
| `la-martina-video\` | Proyecto anterior de video (La Martina). Se conserva como referencia. | Archivado |
| `marca-ciberseguridad\` | Marca KORVUS: pack de logo, manual, fuentes, paleta. | Compartida |
| `PROMPT-FABRICA-VIDEOS.md` | Documento maestro para replicar el pipeline en otro equipo o chat. | Listo |
| `README_AGENTES.md` + `agente*.py` + `orquestador*.py` | Demo de orquestación de agentes en Python. **No** forma parte del pipeline de video. | Aparte |

---

## Cómo se hace un video (un solo comando)

Todo ocurre dentro de la carpeta del video (`video-01-ciberseguridad\` en el proyecto 1):

```powershell
cd "M:\opencode\proyecto 1 - video-convert-reel\video-01-ciberseguridad"

# 1. Voz a WAV PCM mono (si viene en M4A/MP3)
ffmpeg -i narracion.m4a -ar 48000 -ac 1 audio.wav

# 2. Validar y ver el plan (no renderiza)
node make.mjs --dry-run

# 3. Render completo -> Ciberseguridad-v4.mp4
node make.mjs
```

`make.mjs` encadena todo: analiza el audio (Whisper + envolvente) → genera o reutiliza la
música → captura los fotogramas con Chrome headless → mezcla a −14 LUFS → codifica con AMF
en la GPU → verifica el MP4 con `ffprobe` y borra `frames\`.

Opciones útiles: `--skip-analyze`, `--force-analyze`, `--skip-music`, `--force-music`,
`--keep-frames`, `--out otra.mp4`, `--workers 4`, `--help`.

La configuración (salida, fps, workers, códec, volúmenes, escenas) vive en `guion.yaml`.
Si alguna vez quieres el flujo manual, los cinco comandos sueltos siguen documentados en
`PROMPT-FABRICA-VIDEOS.md`.

---

## Crear el proyecto 2 (checklist)

1. Crear `M:\opencode\proyecto 2 - <tema>`.
2. Copiar `plantilla-video\` como `video-01-<tema>\`. Ya incluye scripts, fuentes y
   `node_modules`, así que no hace falta `npm i`.
3. Grabar o generar la voz y guardarla como `audio.wav` (48 kHz, mono).
4. Editar `comp.html` (escenas y textos) y `guion.yaml` (salida, fps, escenas).
5. Ejecutar `node make.mjs --dry-run` y luego `node make.mjs`.
6. Guardar el MP4 como `<tema>-v1.mp4`. Si hay correcciones, `-v2`, `-v3`.

Los detalles están en `plantilla-video\LEEME.md`.

---

## Convenciones

- **Carpetas de proyecto**: `proyecto N - tema-en-minusculas`.
- **Versiones de salida**: `tema-v1.mp4`, `tema-v2.mp4`. Nunca sobrescribir.
- **Frames**: `frames\` es temporal. Se borra después de codificar.
- **Audio**: `audio.wav` (voz), `music.wav` (cama), `mix_norm.wav` (mezcla final).
- **Marca**: no se edita dentro de un video. Se cambia en `marca-ciberseguridad\` y se
  propaga a todos los proyectos.

---

## Pendientes de orden

- `la-martina-video\` es un proyecto anterior; se queda como archivo.
- El demo de agentes (`orquestador*.py`) está en la raíz por comodidad. Si estorba, su
  sitio natural es una carpeta `agentes\`, pero no se mueve hasta que lo pidas.
- La marca es compartida pero vive dentro del proyecto 1. Cuando exista el proyecto 2, lo
  ideal es subirla a `M:\opencode\marca-ciberseguridad\` y referenciarla desde cada video.
- La carpeta vacía `M:\opencode\practica 1` sigue existiendo porque un proceso mantiene el
  handle; se puede borrar tras cerrar esa app o reiniciar Windows.

---

## Estado actual

- Video 01: 1080 × 1920, 30 fps, H.264 AMF, 25,73 s, audio AAC 192 kbps a −14 LUFS.
- Pack de marca: 13 SVG, 59 PNG y hoja de contactos en `marca-ciberseguridad\brand\logo\`.
- Manual de marca en PDF: `marca-ciberseguridad\korvus-manual.pdf`.
- Bumper de intro/outro: 90 fotogramas por modo en `video-01-ciberseguridad\`.
- Orquestador `make.mjs` listo y probado de punta a punta (analiza, renderiza, mezcla,
  codifica y verifica).
- Plantilla `plantilla-video\` lista y probada (3 s de prueba: 1080×1920, h264, 30 fps).
- Proyecto 2 generado desde la plantilla: `M:\opencode\proyecto 2 - phishing\video-01-phishing\Phishing-v1.mp4`
  (44,97 s, 1080×1920, −14 LUFS).
- Video 01 re-estilizado a la paleta KORVUS y re-renderizado como `Ciberseguridad-v4.mp4`.
- Falta: insertar el logo definitivo y el audio de intro/outro.
