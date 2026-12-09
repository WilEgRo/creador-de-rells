# La Martina — 01 Presentación

Video de prueba, unos 30 segundos. Presentación de la escuela:
qué es La Martina, qué se aprende y el cierre con el logo.

## Archivos

- `comp.html` — diseño con los colores del logo: rojo `#E30613`,
  blanco y negro, fondo claro. El logo va arriba en todas las escenas
  (`logo.jpg`, el logo oficial de La Martina).
- `guion.yaml` — manifiesto, escenas y texto de la narración.
- `logo.jpg` — logo de La Martina (hay que ponerlo en esta carpeta).
- `audio.wav` — narración, 27,5 s (48 kHz, mono). Sin este archivo
  el render no arranca: `make.mjs` da error `[error] no encuentro la voz`.
- `fonts/` — Playfair Display, Outfit y JetBrains Mono, copiadas de
  `templates/video-base/fonts/`. Sin esta carpeta el video se renderiza
  con la fuente por defecto del sistema.
- `make.mjs` — shim, delega en `core/make.mjs`.

## Después del Pull: completar los binarios

El push por el conector solo sube archivos de texto, así que `audio.wav`,
`logo.jpg` y `fonts/` no vienen en el Pull. En la raíz del repo:

```powershell
Copy-Item -Recurse templates\video-base\fonts videos\la-martina\01-presentacion\fonts
```

Y copiar en `videos\la-martina\01-presentacion\` el `audio.wav` de la
narración y el `logo.jpg` oficial. La música (`music.wav`) no hace falta:
si no existe, `core/make.mjs` genera la cama sonora con `core/music-bed.py`.

Nota: la narración dura 27,5 s, así que la salida real es de unos 27,5 s,
no 30 s; la última escena (26–30 s) se corta al final del audio.

## Renderizar

```powershell
cd videos\la-martina\01-presentacion
node make.mjs --dry-run
node make.mjs
```

Salida: `La-Martina-Presentacion-v1.mp4`, 1080 × 1920, 30 fps.
