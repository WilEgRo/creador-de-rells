# Video 01 — Ciberseguridad para principiantes (KORVUS)

Video vertical educativo: HTTPS no es seguridad, escribir la URL a mano,
contraseñas y reglas básicas. Público sin conocimientos de ciberseguridad.

- 1080 × 1920, 30 fps, H.264 (AMF) + AAC 192 kbps, 25,73 s, audio a −14 LUFS.
- 7 escenas con subtítulos y visualizador.
- Salida: `Ciberseguridad-v4.mp4`.

## Archivos

| Archivo | Contenido |
|---|---|
| `comp.html` | Composición y escenas (`seek(t)`) |
| `guion.yaml` | Configuración del render |
| `audio.wav` | Voz a 48 kHz mono (fuente) |
| `analysis.json` | Transcripción, tiempos y envolvente |
| `music-bed.py` | Cama sonora signature de KORVUS (propia de este video, no es la genérica de `core/`) |
| `make.mjs` | Shim: delega en `core/make.mjs` |
| `fonts/` | Fuentes locales |
| `preview/` | Fotogramas de control |

## Volver a renderizar

```powershell
# Desde la raíz del repo, una sola vez:
npm install
# Desde esta carpeta:
node make.mjs --dry-run
node make.mjs
```

`make.mjs` reutiliza `analysis.json` y `music.wav` si existen. Para reanalizar
el audio o regenerar la música: `--force-analyze` / `--force-music`.

## Estado

- Hecho: guion, voz, composición, render y normalización a −14 LUFS.
- Pendiente: insertar el logo definitivo y añadir intro/outro de 3 s
  (`brands/korvus/bumper/`).
