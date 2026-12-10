# La Martina — 02 El arroz perfecto

Tip de cocina, 24.8 segundos. Tres pasos para que el arroz no se pegue.

## Animaciones (todo con `seek(t)`, sin transiciones CSS)

- Puerta roja que se abre al inicio, como en el video Korvus.
- Logo que entra como escudo: escala + opacidad.
- Karaoke perfecto: las palabras se iluminan en rojo con los tiempos
  reales de Whisper (`analysis.json`), no con tiempos estimados.
- Fotos por escena: `foto-01.jpg` (gancho), `foto-02.jpg` (paso 1),
  `foto-03.jpg` (paso 2), `foto-04.jpg` (paso 3), `foto-05.jpg` (cierre).
  Con Ken Burns (zoom lento). Si una foto no está, esa escena sigue
  con fondo blanco, no falla.
- Números 1, 2 y 3 con pop.
- Vapor subiendo y movimiento de cámara lento.

## Archivos

- `comp.html` — diseño rojo/blanco/negro, logo arriba (`logo.jpg`).
- `guion.yaml` — manifiesto, escenas y texto de la narración.
- `logo.jpg` — logo de La Martina.
- `audio.wav` — narración (48 kHz, mono).
- `make.mjs` — shim, delega en `core/make.mjs`.

## Renderizar

```powershell
cd videos\la-martina\02-arroz-perfecto
node make.mjs --dry-run
node make.mjs
```

Salida: `La-Martina-Arroz-Perfecto-v1.mp4`, 1080 × 1920, 30 fps.
