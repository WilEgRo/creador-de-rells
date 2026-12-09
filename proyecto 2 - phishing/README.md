# Proyecto 2 — Phishing y suplantación

Video vertical educativo sobre el error de confianza: cómo los ciberdelincuentes se hacen
pasar por bancos, empresas de envíos o amigos, y las tres reglas para no caer.

Público: personas sin conocimientos de ciberseguridad.

## Video

`video-01-phishing\Phishing-v1.mp4`

- 1080 × 1920, 30 fps
- H.264 (AMF) + AAC 192 kbps
- 44,97 s
- Audio a −14 LUFS
- 8 escenas con subtítulos y visualizador

## Estructura

| Ruta | Contenido |
|---|---|
| `video-01-phishing\comp.html` | Composición y escenas |
| `video-01-phishing\guion.yaml` | Configuración del render |
| `video-01-phishing\audio.wav` | Voz a 48 kHz mono |
| `video-01-phishing\analysis.json` | Transcripción, tiempos y envolvente |
| `video-01-phishing\preview\` | Fotogramas de control del MP4 |

## Volver a renderizar

```powershell
cd "M:\opencode\proyecto 2 - phishing\video-01-phishing"
node make.mjs --dry-run
node make.mjs
```

`make.mjs` reutiliza `analysis.json` y `music.wav` si existen. Para reanalizar el audio o
regenerar la música: `--force-analyze` / `--force-music`.

## Estado

- Hecho: guion, voz, composición, render y normalización a −14 LUFS.
- Pendiente: insertar el logo definitivo y añadir intro/outro de 3 s.
- Este proyecto se creó copiando `plantilla-video\` del proyecto 1, como prueba de la fábrica.
