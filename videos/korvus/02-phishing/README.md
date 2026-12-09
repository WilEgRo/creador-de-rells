# Video 02 — Phishing y suplantación (KORVUS)

Video vertical educativo sobre el error de confianza: cómo los
ciberdelincuentes se hacen pasar por bancos, empresas de envíos o amigos, y
las tres reglas para no caer.

Público: personas sin conocimientos de ciberseguridad.

- 1080 × 1920, 30 fps, H.264 (AMF) + AAC 192 kbps, 44,97 s, audio a −14 LUFS.
- 8 escenas con subtítulos y visualizador.
- Salida: `Phishing-v1.mp4`.

## Archivos

| Archivo | Contenido |
|---|---|
| `comp.html` | Composición y escenas (`seek(t)`) |
| `guion.yaml` | Configuración del render |
| `audio.wav` | Voz a 48 kHz mono (fuente) |
| `analysis.json` | Transcripción, tiempos y envolvente |
| `make.mjs` | Shim: delega en `core/make.mjs` |
| `fonts/` | Fuentes locales |
| `preview/` | Fotogramas de control del MP4 |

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
- Este video se creó copiando `templates/video-base/`, como prueba de la fábrica.
