# PROMPT MAESTRO — Fábrica de videos verticales (KORVUS)

> **Cómo usar este archivo.** Pega el contenido completo en un chat nuevo (o guárdalo en el
> equipo nuevo) y añade al final: *"Ejecuta esto paso a paso. Pregúntame solo lo que falte."*
> Está escrito como instrucciones para un agente, pero también sirve como documentación
> técnica para ti. Al final hay una versión corta por si el chat tiene poco contexto.

---

## 0. Rol y objetivo

Actúa como ingeniero de render y motion graphics. Vas a montar una **fábrica de videos
verticales** para un canal de ciberseguridad para principiantes, en español, con identidad
visual fija. El resultado no es "un video": es un pipeline reproducible que, dado un audio
narrado y una composición HTML, produce un MP4 vertical idéntico en estilo al anterior.

Reglas de trabajo:

1. Nada de animaciones por CSS ni `requestAnimationFrame`. Todo el estado visual se calcula
   dentro de una función `seek(t)`. El video es una **función pura del tiempo**.
2. El navegador no "reproduce": se le pide el fotograma exacto y se captura.
3. La marca es un **asset de entrada** (logo, fuentes, colores). No se genera dentro del video.
4. Si algo no cuadra, se corrige en el HTML y se vuelve a renderizar. No se edita el MP4.

---

## 1. Entregable y especificación técnica

| Campo | Valor |
|---|---|
| Resolución | 1080 × 1920 (9:16) |
| Fotogramas por segundo | 30 |
| Códec de video | H.264 vía **AMF** (GPU AMD), `h264_amf` |
| Rate control | `qvbr`, `qvbr_quality_level 24` (más alto = mejor) |
| Pixel format | `yuv420p` (obligatorio con AMF + PNG) |
| Audio | AAC 192 kbps, 48 kHz, estéreo |
| Loudness | −14 LUFS, true peak −1 dB |
| Contenedor | MP4 con `-movflags +faststart` |
| Duración de referencia | 25,73 s (el sistema sirve para cualquier duración) |
| Peso de referencia | ~3,2 MB para 25,73 s |

Alternativa de códec: `hevc_amf` (también funciona en RX 6700 XT). **AV1 no está disponible**
en esa GPU: no lo intentes.

---

## 2. Stack y por qué

```
Audio narrado (voz)
   └─ faster-whisper (small, CPU int8) ──▶ analysis.json (texto + tiempos + envolvente)
HTML/CSS/SVG (comp.html)
   └─ Chrome headless + Puppeteer ──▶ frames/frame_0000.png … frame_NNNN.png
PNG + audio mezclado
   └─ FFmpeg + AMF ──▶ salida.mp4
```

- **HTML/CSS/SVG** en vez de un editor: control determinista, tipografía real, cero
  dependencias de pago, y el mismo resultado en cualquier equipo.
- **Chrome headless** rasteriza con la GPU y captura PNG sin pérdida.
- **FFmpeg + AMF** codifica en la GPU sin cargar la CPU.
- **Python** solo para analizar el audio (Whisper y la envolvente). El resto es Node.

No se usa Remotion, After Effects, CapCut ni generación de video por IA. La razón: la
identidad de marca exige que dos videos se vean hermanos, y los modelos generativos no
garantizan eso.

---

## 3. Estructura de carpetas

```
creador-de-rells/
├─ README.md, .gitignore, package.json   <- dependencias: npm install una sola vez en la raíz
├─ docs/PROMPT-FABRICA-VIDEOS.md         <- este documento
├─ core/                                 <- el pipeline, UNA sola copia
│  ├─ make.mjs                           <- orquestador (se ejecuta desde el video)
│  ├─ render-audio.mjs                   <- captura de fotogramas en paralelo
│  ├─ analyze.py                         <- Whisper + envolvente (acepta ruta de audio)
│  └─ music-bed.py                       <- cama sonora genérica (numpy)
├─ brands/korvus/                        <- marca KORVUS (ciberseguridad)
│  ├─ brand/logo/                        <- pack de logo (SVG + PNG + hoja de contactos)
│  ├─ fonts/                             <- playfair-800.ttf, fuentes de marca
│  ├─ bumper/                            <- intro/outro de 3 s
│  ├─ tools/                             <- utilidades de marca (render-brand, logo-pack...)
│  └─ README.md
├─ brands/la-martina/                    <- marca La Martina (marfil/crema + dorado)
├─ templates/video-base/                 <- base reutilizable (copiar para un video nuevo)
│  ├─ comp.html, guion.yaml, fonts/, preview/
│  └─ make.mjs                           <- shim: delega en core/make.mjs
└─ videos/korvus/01-ciberseguridad/      <- carpeta del video (una por video)
   ├─ comp.html                          <- composición: escenas + seek(t)
   ├─ guion.yaml                         <- configuración: salida, fps, escenas
   ├─ make.mjs                           <- shim: delega en core/make.mjs
   ├─ analysis.json                      <- generado por analyze.py
   ├─ audio.wav                          <- voz normalizada (PCM, fuente)
   ├─ music-bed.py                       <- cama signature propia (si la tiene; si no, core/)
   ├─ music.wav                          <- cama sonora generada (no se sube a git)
   ├─ mix_norm.wav                       <- mezcla final a −14 LUFS (no se sube a git)
   ├─ frames/                            <- PNG temporales (se borran tras codificar)
   ├─ fonts/
   │  ├─ fonts.css                       <- @font-face locales (woff2)
   │  └─ brand-fonts.css
   └─ Ciberseguridad-v4.mp4
```

Cada carpeta de video tiene un `make.mjs` fino que busca `core/make.mjs` hacia
arriba y lo ejecuta con cwd = carpeta del video. `core/make.mjs` resuelve los
scripts por ruta absoluta en `core/` y la cama sonora como
`videos/<canal>/<video>/music-bed.py` si existe, si no `core/music-bed.py`.

Todo es relativo a la carpeta del video. La única ruta absoluta es la de Chrome en
`render-audio.mjs`, y se puede sobreescribir con la variable `CHROME`. `analyze.py` recibe
la ruta del audio como argumento (`python analyze.py audio.wav`).

---

## 4. Requisitos e instalación (Windows)

1. **Node 20+** y `puppeteer-core` (no descarga Chromium; usa el Chrome instalado).
   Una sola vez, en la raíz del repo:
   ```
   npm install
   ```
   (`package.json` raíz declara `puppeteer-core@^25`. Antes se instalaba por
   carpeta de video; ya no: el shim `make.mjs` usa el `node_modules/` de la raíz.)
2. **Google Chrome** en `C:\Program Files\Google\Chrome\Application\chrome.exe`.
3. **FFmpeg con AMF** (build de gyan.dev / winget). Comprueba:
   ```
   ffmpeg -hide_banner -h encoder=h264_amf
   ```
   Debe listar `qvbr`, `h264_amf` y `quality`. En este equipo:
   `C:\Users\wilson\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\`
4. **Python 3.11+**:
   ```
   pip install numpy faster-whisper
   ```
   La primera ejecución descarga el modelo `small` (~460 MB) a
   `%USERPROFILE%\.cache\huggingface`.
5. **Fuentes locales** en `fonts/`: Playfair Display 800, JetBrains Mono y Outfit, en woff2,
   con su `@font-face` apuntando a archivos relativos. Sin fuentes locales el render sale
   con fallback y se rompe la identidad.

---

## 5. El contrato central: `seek(t)`

Este es el corazón del sistema y lo que hay que replicar sí o sí.

- La página expone `window.seek(t)`, que recibe segundos y deja el DOM en el estado exacto de
  ese instante. No hay transiciones CSS: cada propiedad se asigna de forma absoluta.
- La página expone `window.ready`, una promesa que resuelve cuando las fuentes y
  `analysis.json` están cargados. El renderizador **espera** esa promesa antes del primer
  fotograma.
- Las escenas se definen por rangos de tiempo:
  ```js
  const B = { s0:[0,4.15], s1:[4.15,5.85], s2:[5.85,11.2], ... };
  ```
- Cada escena calcula entrada y salida con `seg()` + easings y aplica `opacity` y
  `transform`. Nada más.

Helpers canónicos:

```js
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const seg     = (t,a,b) => clamp01((t-a)/(b-a));
const easeOutCubic   = p => 1 - Math.pow(1-p,3);
const easeInOutCubic = p => p < .5 ? 4*p*p*p : 1 - Math.pow(-2*p+2,3)/2;
const fadeIn  = (t,a,b) => easeOutCubic(seg(t,a,b));
```

Ventaja: el fotograma 437 siempre es idéntico, se renderice hoy o en otro equipo. Eso es lo
que permite paralelizar y reanudar sin desfases.

---

## 6. Pipeline paso a paso

### 6.1 Preparar la voz

Si la narración viene en M4A/MP3, conviértela a WAV PCM mono:

```
ffmpeg -i narracion.m4a -ar 48000 -ac 1 audio.wav
```

Recomendación de identidad: **una sola voz** para toda la serie, mismo ritmo y misma
ecualización. Si no grabas la tuya, usa un TTS local (Piper o Kokoro) y no lo cambies.

### 6.2 Analizar el audio — `analyze.py`

Hace tres cosas: duración exacta, envolvente de energía a 30 fps (para animar barras y
brillos al ritmo de la voz) y transcripción con timestamps por palabra.

Pásale la ruta del audio (por defecto usa `audio.wav` de la carpeta actual):

```
python analyze.py audio.wav
```

Salida: `analysis.json` con `duration`, `sr`, `fps`, `language`, `segments`, `words`,
`envelope`. El `duration` manda: la composición y el render deben usar ese valor.

### 6.3 Composición — `comp.html`

Una página de 1080×1920 con escenas absolutas y `seek(t)`. Carga `analysis.json` y usa
`envelope` para mover elementos al ritmo de la voz, y `words` para subtítulos sincronizados.

Regla de oro: **si un elemento se mueve, su estado se calcula en `seek(t)`**. Nunca con
`transition`, `animation` ni `setTimeout`.

### 6.4 Render — `render-audio.mjs`

Lanza 3 navegadores en paralelo. Cada worker captura los fotogramas `i = w, w+3, w+6…`
(intercalado) y los guarda como `frames/frame_0000.png`.

Puntos críticos:

- `page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 })`.
- Servir por HTTP local (no `file://`): las fuentes y `analysis.json` necesitan origen.
- `await page.evaluate(() => window.ready)` antes de capturar.
- `await page.screenshot({ path, ... })` por fotograma. **No** usar `omitBackground`.
- Flags de GPU: `--enable-gpu --use-angle=d3d11 --ignore-gpu-blocklist`.

```
node render-audio.mjs
```

Rendimiento observado (RX 6700 XT, 3 workers): ~2 fps agregados; 25,7 s = 772 fotogramas en
~6,5 min. Si la máquina está ocupada o el GPU no acelera la rasterización, baja aún más.
Medir con el contador que imprime el script antes de prometer tiempos.

### 6.5 Mezclar audio (voz + música)

Cama sonora original sintetizada con numpy (`music-bed.py`, sin copyright). Mezcla con la
voz y normaliza a −14 LUFS:

```
ffmpeg -y -i audio.wav -i music.wav -filter_complex ^
"[1:a]volume=0.16,aloop=loop=-1:size=2e+09[bed];^
 [0:a][bed]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1:LRA=11[a]" ^
-map "[a]" -ar 48000 -ac 2 mix_norm.wav
```

Verificación:

```
ffmpeg -i mix_norm.wav -filter_complex ebur128 -f null -
```

Debe dar `I ≈ -14 LUFS` y pico ≤ −1 dBTP. La duración debe coincidir con la de la voz.

### 6.6 Codificar con AMF

```
ffmpeg -y -framerate 30 -start_number 0 ^
  -i frames/frame_%04d.png -i mix_norm.wav ^
  -c:v h264_amf -usage high_quality -rc qvbr -qvbr_quality_level 24 -quality quality ^
  -vf format=yuv420p -pix_fmt yuv420p -g 60 ^
  -c:a aac -b:a 192k -ar 48000 -ac 2 ^
  -movflags +faststart -shortest salida.mp4
```

Notas:

- `-vf format=yuv420p` **no es opcional**: sin él, AMF rechaza los PNG.
- `-g 60` fija GOP de 2 s, útil si luego vas a concatenar escenas.
- Es normal que `ffmpeg` termine con **exit code 1** después de escribir el archivo. Verifica
  con `ffprobe`, no con el código de salida.
- Si `h264_amf` falla, prueba `hevc_amf` con los mismos parámetros.

### 6.7 Verificar

```
ffprobe -v error -show_entries format=duration,size ^
  -show_entries stream=codec_name,width,height,r_frame_rate ^
  -of default=noprint_wrappers=1 salida.mp4
```

Debe devolver 1080×1920, 30/1, h264 + aac. Revisa 4–6 fotogramas clave antes de publicar
(ver checklist).

---

## 7. Código mínimo reproducible

Con estos tres archivos y un audio ya tienes un video. Cópialos tal cual y ajústalos.

### 7.1 `comp.html` (esqueleto funcional, 3 escenas)

```html
<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<link rel="stylesheet" href="fonts/fonts.css">
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  html,body{width:1080px;height:1920px;overflow:hidden;background:#0A0C10}
  #stage{position:relative;width:1080px;height:1920px;overflow:hidden;
    font-family:'Outfit',sans-serif;color:#EFE9DC;
    background:radial-gradient(ellipse at 50% 40%,#12161F 0%,#0A0C10 60%,#07080B 100%)}
  .scene{position:absolute;inset:0;display:flex;flex-direction:column;
    align-items:center;justify-content:center;padding:0 90px;opacity:0;will-change:opacity,transform}
  .kicker{font-family:'JetBrains Mono',monospace;font-size:22px;letter-spacing:.28em;
    text-transform:uppercase;color:#C9A45C;margin-bottom:34px}
  h1{font-family:'Playfair Display',serif;font-weight:800;font-size:96px;line-height:1.02;text-align:center}
  p{font-size:40px;line-height:1.35;font-weight:300;text-align:center;
    margin-top:30px;color:rgba(239,233,220,.78)}
</style>
</head>
<body>
<div id="stage">
  <section class="scene" id="s0">
    <div class="kicker">KORVUS</div>
    <h1>Cierra el puerto.<br>Abre los ojos.</h1>
  </section>
  <section class="scene" id="s1">
    <div class="kicker">Paso 1</div>
    <h1>El candado no<br>es seguridad.</h1>
    <p>HTTPS solo cifra el viaje.<br>No dice quién está al otro lado.</p>
  </section>
  <section class="scene" id="s2">
    <div class="kicker">Paso 2</div>
    <h1>Escribe la URL<br>a mano.</h1>
    <p>Si el enlace llega por chat,<br>no lo abras: teclea el dominio.</p>
  </section>
</div>
<script>
const $ = id => document.getElementById(id);
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const seg = (t,a,b) => clamp01((t-a)/(b-a));
const easeOutCubic = p => 1 - Math.pow(1-p,3);
const easeInOutCubic = p => p < .5 ? 4*p*p*p : 1 - Math.pow(-2*p+2,3)/2;

const S = { dur: 12, env: [] };
const SCENES = [['s0',0,3.5], ['s1',3.5,8], ['s2',8,12]];

function seek(t){
  t = Math.max(0, Math.min(S.dur, t));
  for (const [id,a,b] of SCENES){
    const el = $(id);
    const inn = easeOutCubic(seg(t, a, a + .45));
    const out = 1 - easeInOutCubic(seg(t, b - .35, b));
    el.style.opacity = String(inn * out);
    el.style.transform = `translateY(${(1-inn)*40}px)`;
  }
}
window.seek = seek;
window.ready = (async () => {
  const a = await (await fetch('analysis.json')).json();
  S.dur = a.duration;
  S.env = a.envelope;
  seek(0);
  return true;
})();
</script>
</body>
</html>
```

### 7.2 `render-audio.mjs` (captura paralela)

```js
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = process.cwd();
const PORT = 8460;
const W = 1080, H = 1920, FPS = 30, WORKERS = 3;
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ARGS = ['--hide-scrollbars','--force-device-scale-factor=1',
              '--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist'];
const MIME = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8',
               '.js':'text/javascript; charset=utf-8', '.json':'application/json',
               '.woff2':'font/woff2', '.png':'image/png', '.svg':'image/svg+xml' };

const server = http.createServer((req,res) => {
  const p = decodeURIComponent((req.url || '/').split('?')[0]);
  const file = path.join(ROOT, p === '/' ? 'comp.html' : p);
  if (!file.startsWith(ROOT)) { res.writeHead(403); res.end(); return; }
  fs.readFile(file, (e,d) => {
    if (e) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(d);
  });
});
await new Promise(r => server.listen(PORT, '127.0.0.1', r));

// La duración sale del análisis: nunca se desincroniza
const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'analysis.json'), 'utf8'));
const DURATION = meta.duration;

const outDir = path.join(ROOT, 'frames');
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const total = Math.round(DURATION * FPS);
const t0 = Date.now();
let done = 0;

async function worker(w) {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ARGS });
  const page = await browser.newPage();
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  await page.goto(`http://127.0.0.1:${PORT}/comp.html`, { waitUntil: 'networkidle0', timeout: 60000 });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.evaluate(() => window.ready);
  for (let i = w; i < total; i += WORKERS) {
    await page.evaluate(t => window.seek(t), i / FPS);
    await page.screenshot({ path: path.join(outDir, `frame_${String(i).padStart(4,'0')}.png`) });
    done++;
    if (done % 100 === 0) {
      const el = (Date.now() - t0) / 1000;
      console.log(`${done}/${total} — ${el.toFixed(0)}s (${(done/el).toFixed(2)} fps)`);
    }
  }
  await browser.close();
}
await Promise.all([...Array(WORKERS)].map((_, i) => worker(i)));
server.close();
console.log(`OK ${total} fotogramas en ${((Date.now()-t0)/1000).toFixed(0)}s`);
```

### 7.3 `analyze.py`

```python
import sys, wave, json
import numpy as np
from faster_whisper import WhisperModel

AUDIO = sys.argv[1] if len(sys.argv) > 1 else "audio.wav"
OUT = "analysis.json"
FPS = 30

with wave.open(AUDIO, "rb") as w:
    sr, n, ch = w.getframerate(), w.getnframes(), w.getnchannels()
    raw = w.readframes(n)

data = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
if ch > 1:
    data = data.reshape(-1, ch).mean(axis=1)

dur = n / sr
hop = int(sr / FPS)
env = []
for i in range(int(dur * FPS) + 1):
    seg = data[i*hop:(i+1)*hop]
    env.append(float(np.sqrt(np.mean(seg**2))) if len(seg) else 0.0)
peak = max(env) or 1.0
env = [round(v/peak, 4) for v in env]

model = WhisperModel("small", device="cpu", compute_type="int8")
n16 = int(len(data) * 16000 / sr)
idx = np.linspace(0, len(data) - 1, n16)
data16 = np.interp(idx, np.arange(len(data)), data).astype(np.float32)
segments, info = model.transcribe(data16, word_timestamps=True, vad_filter=True)

segs, words = [], []
for s in segments:
    segs.append({"start": round(s.start,3), "end": round(s.end,3), "text": s.text.strip()})
    for wd in (s.words or []):
        words.append({"start": round(wd.start,3), "end": round(wd.end,3),
                      "word": wd.word.strip(), "prob": round(wd.probability,3)})

json.dump({"duration": dur, "sr": sr, "fps": FPS, "language": info.language,
           "segments": segs, "words": words, "envelope": env},
          open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"OK {dur:.2f}s -> analysis.json")
```

---

## 8. Identidad de marca (assets de entrada)

- **Paleta**: tinta `#0A0C10`, hueso `#EFE9DC`, latón `#C9A45C`, petróleo `#2E8C86`,
  óxido `#B5482F`.
- **Tipografías**: Playfair Display 800 (titulares), JetBrains Mono (etiquetas y datos),
  Outfit (texto).
- **Eslogan**: «Cierra el puerto. Abre los ojos.» con punto final y acento latón.
- **Logo**: se usa el que ya existe; el pipeline solo lo consume como `brand/logo/*.svg` o
  PNG. Cambiarlo no afecta al código.
- **Reglas**: el logo nunca se deforma, no se le añaden sombras ni degradados, y en tamaños
  pequeños se usa la versión simplificada.

---

## 9. Errores conocidos y solución

| Síntoma | Causa | Solución |
|---|---|---|
| AMF falla con PNG | AMF exige yuv420p | `-vf format=yuv420p -pix_fmt yuv420p` |
| `ffmpeg` acaba con exit 1 pero el MP4 existe | peculiaridad de AMF | verificar con `ffprobe`, ignorar el código |
| AV1 no arranca | RX 6700 XT no tiene encoder AV1 | usar `h264_amf` o `hevc_amf` |
| Fuentes incorrectas | faltan woff2 o el `@font-face` | fuentes locales + esperar `document.fonts.ready` |
| Wordmark con peso equivocado | la fuente variable no instancia 800 | generar un TTF estático 800 (fontTools) |
| PNG en blanco al exportar SVG | `setContent` sobre `about:blank` con `src` relativo | servir por HTTP y usar URL absoluta |
| Video desincronizado | `DURATION` distinto de `analysis.json` | leer la duración del JSON |
| Frames desordenados o salto | CSS transitions o `setTimeout` | todo dentro de `seek(t)` |
| Disco lleno | secuencia PNG completa | codificar por escena y borrar frames |

---

## 10. Checklist de calidad antes de publicar

1. `ffprobe`: 1080×1920, 30/1, h264, aac.
2. Duración del MP4 = duración del audio (±1 frame).
3. Revisar fotogramas en los segundos 0, 1, 3, 8, 15, 22 y el último.
4. Ningún texto cortado por el borde ni tapado por el logo.
5. El ojo/logo se lee a tamaño de miniatura (reducir a 120 px y mirar).
6. Audio: voz clara, música por debajo, sin clics en los cortes.
7. `ebur128`: −14 LUFS, pico ≤ −1 dBTP.
8. Primer fotograma con imagen (no negro) y último con cierre limpio.
9. Sin marcas de agua, sin capturas con datos personales.
10. Nombre de archivo con versión: `tema-v1.mp4`, `tema-v2.mp4`.

---

## 11. Cómo escalar a videos largos (3–10 min)

El sistema actual renderiza **un solo HTML continuo**. Funciona hasta ~60 s. Para más:

1. **Escenas independientes**: cada escena es un HTML (o un `?scene=3`) con su propio
   `seek(t)` local y una duración fija.
2. **Render por escena** en paralelo, cada una a su MP4 con los mismos parámetros
   (`-g 60`, mismo códec y resolución).
3. **Concatenar sin recomprimir**:
   ```
   ffmpeg -f concat -safe 0 -i lista.txt -c copy video_sin_audio.mp4
   ```
   (lista.txt con `file 'escena-01.mp4'`, una por línea).
4. **Audio continuo**: se genera una sola pista para todo el video y se pega al final:
   ```
   ffmpeg -i video_sin_audio.mp4 -i mix_norm.wav -c:v copy -c:a aac -b:a 192k -shortest final.mp4
   ```
5. **Ventajas**: se re-renderiza solo la escena que cambió, la RAM no crece y el fallo de una
   escena no tira el video.

Presupuesto realista en esta máquina: 10 min ≈ 18.000 frames ≈ 10–15 min de render con
3 workers, más 1–2 min de encode.

---

## 12. Lo que NO hay que hacer

- No usar `requestAnimationFrame`, `transition` ni `animation` en la composición.
- No generar el video completo con IA (identidad inconsistente y mucho más lento).
- No usar AV1 en esta GPU.
- No recomprimir dos veces: se codifica una vez y se concatena con `-c copy`.
- No guardar la secuencia PNG completa de un video largo.
- No cambiar voz, música ni tipografía entre videos de la misma serie.
- No editar el MP4 final a mano: se corrige la fuente y se re-renderiza.

---

## 13. Orquestador (`make.mjs`)

El pipeline vive una sola vez en `core/make.mjs`. Cada carpeta de video tiene
un shim `make.mjs` que lo busca hacia arriba y lo ejecuta con cwd = carpeta
del video. Un solo comando encadena todo el pipeline (se ejecuta desde la
carpeta del video, después de `npm install` una vez en la raíz del repo):

```
node make.mjs --dry-run    → valida archivos y muestra el plan (no renderiza)
node make.mjs              → analiza → música → frames → mezcla → encode → verifica
```

Lo que hace, en orden:

1. Lee `guion.yaml` de la carpeta del video (salida, fps, workers, códec, volúmenes, escenas).
2. Ejecuta `core/analyze.py` si `analysis.json` no existe o está viejo (`--force-analyze` lo fuerza;
   `--skip-analyze` lo reutiliza).
3. Genera `music.wav` si falta (`--force-music` lo regenera; `--skip-music` lo reutiliza).
   La cama es `music-bed.py` del video si existe, si no la genérica de `core/`.
4. Lanza `render-audio.mjs` con `WORKERS` y `CHROME` como variables de entorno.
5. Mezcla voz + música con `amix` + `loudnorm` a −14 LUFS.
6. Codifica con `h264_amf` (o `hevc_amf`) y `-vf format=yuv420p`.
7. Verifica con `ffprobe` y borra `frames\` (salvo `--keep-frames`).

Opciones: `--dry-run`, `--skip-analyze`, `--force-analyze`, `--skip-music`,
`--force-music`, `--keep-frames`, `--out archivo.mp4`, `--workers N`, `--help`.

`guion.yaml` es la configuración editable a mano; la duración real siempre sale de
`analysis.json`, nunca de un valor fijo. El orquestador resuelve `ffmpeg`/`ffprobe` en el
PATH, en `FFMPEG`/`FFPROBE` o en la instalación de WinGet.

Pendiente para videos largos: renderizar por escenas y concatenar con `-c copy` (ver
sección 11). El `make.mjs` actual asume un HTML continuo de hasta ~60 s.

---

## 14. Prompt corto (para chats con poco contexto)

> Construye un pipeline de video vertical 1080×1920 a 30 fps en Windows. La composición es
> una página HTML/CSS/JS (`comp.html`) que expone `window.seek(t)` y `window.ready`; todo el
> estado visual se calcula dentro de `seek(t)`, sin transiciones CSS ni requestAnimationFrame.
> Se renderiza con Chrome headless + Puppeteer (`puppeteer-core`), sirviendo por HTTP local,
> capturando PNG por fotograma con 3 workers en paralelo (`i = w; i < total; i += 3`) en
> `frames/frame_%04d.png`. La duración se lee de `analysis.json`, generado por `analyze.py`
> (faster-whisper `small` en CPU int8 + envolvente RMS a 30 fps). El audio se mezcla con
> FFmpeg (`amix`, `loudnorm=I=-14:TP=-1:LRA=11`) y se codifica con `h264_amf`,
> `-rc qvbr -qvbr_quality_level 24 -quality quality`, `-vf format=yuv420p -pix_fmt yuv420p`,
> `-g 60`, AAC 192k 48 kHz estéreo, `-movflags +faststart`. Para videos largos: renderizar
> por escenas, concatenar con `-f concat -c copy` y pegar una pista de audio continua.
> Paleta: tinta `#0A0C10`, hueso `#EFE9DC`, latón `#C9A45C`, petróleo `#2E8C86`, óxido
> `#B5482F`. Tipografías: Playfair Display 800, JetBrains Mono, Outfit. Antes de publicar,
> verificar con `ffprobe` y `ebur128`. No usar AV1. El logo es un asset de entrada.
