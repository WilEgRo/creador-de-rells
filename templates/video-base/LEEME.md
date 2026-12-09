# Plantilla de video vertical — KORVUS

Carpeta base para crear un video nuevo sin volver a montar el pipeline.
Copia esta carpeta, cambia los textos y ejecuta un solo comando.

Especificación: 1080 × 1920, 30 fps, H.264 por GPU (AMF), audio AAC 192 kbps a −14 LUFS.

---

## Qué contiene

| Archivo | Para qué sirve |
|---|---|
| `comp.html` | Composición: escenas + `seek(t)`. Aquí van los textos y el diseño. |
| `guion.yaml` | Configuración: salida, fps, workers, códec, volúmenes, escenas. |
| `make.mjs` | Shim: delega en `core/make.mjs` (el pipeline vive en `core/`, no se copia). |
| `fonts/` | Fuentes locales (Playfair Display, Outfit, JetBrains Mono). |
| `preview/` | Fotogramas de control de la plantilla. |

El pipeline (`analyze.py`, `render-audio.mjs`, `music-bed.py` genérica) vive
una sola vez en `core/`. No lo copies: el shim `make.mjs` lo encuentra solo.

---

## Crear un video nuevo (5 pasos)

1. **Copia la carpeta** con un nombre nuevo, por ejemplo (desde la raíz del repo):

   ```powershell
   Copy-Item -Recurse templates\video-base videos\korvus\03-mi-tema
   ```

2. **Instala las dependencias** (una sola vez, en la raíz del repo):

   ```powershell
   npm install
   ```

3. **Pon la voz** como `audio.wav` (48 kHz, mono). Si viene en M4A/MP3:

   ```powershell
   ffmpeg -i narracion.m4a -ar 48000 -ac 1 audio.wav
   ```

4. **Edita el contenido**:
   - `comp.html`: textos, escenas y colores (respeta la paleta de la marca del canal).
   - `guion.yaml`: nombre de salida, fps, escenas.
   - Opcional: crea un `music-bed.py` propio en la carpeta del video si quieres
     otra música; si no existe, se usa la genérica de `core/`.

5. **Renderiza** (desde la carpeta del video):

   ```powershell
   node make.mjs --dry-run   # valida y muestra el plan
   node make.mjs             # genera el MP4
   ```

---

## Reglas de la casa

- **Un video = una carpeta.** No mezcles dos videos.
- Todo el estado visual se calcula dentro de `seek(t)`. Nada de `transition`, `animation`
  ni `requestAnimationFrame`.
- La duración real sale de `analysis.json`; nunca la escribas a mano.
- La marca es un asset de entrada: el logo se reemplaza en `comp.html`, no se rediseña aquí.
- `frames\` es temporal; `make.mjs` lo borra al terminar (usa `--keep-frames` para conservarlo).
- Paleta KORVUS: tinta `#0A0C10`, hueso `#EFE9DC`, latón `#C9A45C`, petróleo `#2E8C86`,
  óxido `#B5482F`. Para La Martina usa su propia identidad (marfil/crema + dorado).

---

## Opciones de `make.mjs`

```
node make.mjs --dry-run       valida y muestra el plan sin ejecutar
node make.mjs                 render completo
node make.mjs --skip-analyze  reutiliza analysis.json
node make.mjs --force-analyze reanaliza el audio
node make.mjs --skip-music    reutiliza music.wav
node make.mjs --force-music   regenera music.wav
node make.mjs --keep-frames   conserva frames/
node make.mjs --out otra.mp4  cambia el nombre de salida
node make.mjs --workers 4     más navegadores en paralelo
node make.mjs --help
```

Si el video no tiene cama sonora, `make.mjs` mezcla y normaliza solo la voz.
