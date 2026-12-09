# La Martina — Video de marca (hecho con código)

Video vertical 1080×1920 a 30 fps (12.4 s) generado 100 % con código:
cada fotograma es una función pura del tiempo. No se usa ningún generador
de video con IA: se dibuja con HTML/SVG, se captura con Chrome headless
y se ensambla con FFmpeg.

## Archivos

| Archivo | Qué hace |
|---|---|
| `comp.html` | La composición: 4 escenas + nieve + transiciones. Todo se controla con `seek(t)`. |
| `render.mjs` | Sirve la carpeta en local, abre Chrome headless y captura cada fotograma en `frames/`. |
| `music.py` | Sintetiza `audio.wav` (pad, arpegio, bajo, campanas) con la librería estándar. |
| `download-fonts.mjs` | Descarga Playfair Display + Outfit y genera `fonts/fonts.css`. |
| `test-frames.mjs` | Captura fotogramas de prueba en `preview/` para revisar el diseño rápido. |

## Re-renderizar

```powershell
npm install                 # solo la primera vez
node download-fonts.mjs     # solo la primera vez (o si cambian las fuentes)
node render.mjs             # ~8 min: 372 fotogramas
python music.py             # genera audio.wav
# Unir todo (ajusta la ruta de ffmpeg a la tuya):
& "C:\Users\wilson\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_...\bin\ffmpeg.exe" -y `
  -framerate 30 -i frames/frame_%04d.png -i audio.wav `
  -map 0:v -map 1:a -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p `
  -c:a aac -b:a 192k -shortest -movflags +faststart La-Martina.mp4
```

## Cómo personalizar

- **Textos y datos** (183 cursos, 9 años, categorías): edita los arrays y los textos en `comp.html`.
- **Colores de marca**: variables en el CSS de `comp.html` (`#D31920`, `#C28E5C`, `#FAF7F2`).
- **Duración y ritmo**: `DURATION` en `comp.html` **y** en `render.mjs`; los tiempos de cada escena
  están en `seek(t)` (funciones `seg`, `fadeIn`, `fadeOut`).
- **Otra orientación** (16:9 horizontal): cambia `W`/`H` en `comp.html` y `render.mjs` a 1920×1080
  y reacomoda los tamaños de fuente.
- **Logo real**: sustituye el SVG del gorro por el archivo de tu logo (idealmente SVG o PNG ≥512 px).

## Idea clave

Ninguna escena usa animaciones CSS ni `requestAnimationFrame`: todo se calcula en
`seek(t)` y se escribe como estilos inline. Eso hace el render **determinista**
(el mismo `t` siempre da el mismo fotograma), reproducible y fácil de corregir
sin volver a grabar nada.
