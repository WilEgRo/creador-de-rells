#!/usr/bin/env node
// Orquestador de la fabrica de videos verticales.
// Vive una sola vez en core/. Cada carpeta de video tiene un shim make.mjs
// que lo ejecuta con cwd = carpeta del video. No se copia por video.
// Un solo comando: analiza el audio, captura los fotogramas, mezcla y codifica.
//
// Uso:
//   node make.mjs                 render completo con guion.yaml
//   node make.mjs --dry-run       muestra el plan y valida archivos, sin ejecutar
//   node make.mjs --skip-analyze  reutiliza analysis.json (si existe)
//   node make.mjs --skip-music    reutiliza music.wav (si existe)
//   node make.mjs --keep-frames   no borra frames/ al terminar
//   node make.mjs --out otra.mp4  cambia el nombre de salida
//   node make.mjs --workers 4     cambia el numero de navegadores
//   node make.mjs --help

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// VIDEO_DIR: carpeta del video (desde donde se ejecuta: comp.html, guion.yaml,
// audio.wav). CORE_DIR: carpeta con el pipeline (este script, core/).
// El pipeline vive una sola vez en core/; cada video lo usa con su shim make.mjs.
const VIDEO_DIR = process.cwd();
const CORE_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = VIDEO_DIR; // alias: salidas y frames son relativos al video
const ARGS = process.argv.slice(2);
const has = (f) => ARGS.includes(f);
const opt = (f, def) => {
  const i = ARGS.indexOf(f);
  return i >= 0 && ARGS[i + 1] && !ARGS[i + 1].startsWith('--') ? ARGS[i + 1] : def;
};

// ---------------------------------------------------------------------------
// YAML minimo: soporta mapas anidados y listas de mapas (lo que usa guion.yaml).
// ---------------------------------------------------------------------------
function parseScalar(s) {
  s = s.trim();
  if (s === '') return null;
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1);
  }
  if (s === 'true') return true;
  if (s === 'false') return false;
  if (s === 'null' || s === '~') return null;
  if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
  return s;
}

function parseYaml(text) {
  const lines = [];
  for (const raw of text.split(/\r?\n/)) {
    if (!raw.trim() || raw.trim().startsWith('#')) continue;
    lines.push({ indent: raw.match(/^ */)[0].length, text: raw.trim() });
  }
  let i = 0;
  const isPair = (t) => /^[^:]+:\s/.test(t) || /^[^:]+:$/.test(t);
  const pair = (t) => {
    const m = t.match(/^([^:]+):\s*(.*)$/);
    return m ? { key: m[1].trim(), val: m[2] } : null;
  };
  function block(indent) {
    if (i >= lines.length) return null;
    if (lines[i].text.startsWith('- ')) {
      const arr = [];
      while (i < lines.length && lines[i].indent === indent && lines[i].text.startsWith('- ')) {
        const rest = lines[i].text.slice(2).trim();
        i++;
        if (isPair(rest)) {
          const obj = {};
          const p = pair(rest);
          obj[p.key] = p.val === '' ? block(indent + 2) : parseScalar(p.val);
          while (i < lines.length && lines[i].indent > indent && !lines[i].text.startsWith('- ')) {
            const q = pair(lines[i].text);
            if (q) obj[q.key] = q.val === '' ? block(lines[i].indent + 2) : parseScalar(q.val);
            i++;
          }
          arr.push(obj);
        } else {
          arr.push(parseScalar(rest));
        }
      }
      return arr;
    }
    const obj = {};
    while (i < lines.length && lines[i].indent === indent && !lines[i].text.startsWith('- ')) {
      const p = pair(lines[i].text);
      i++;
      if (!p) continue;
      if (p.val === '') {
        obj[p.key] = i < lines.length && lines[i].indent > indent ? block(lines[i].indent) : {};
      } else {
        obj[p.key] = parseScalar(p.val);
      }
    }
    return obj;
  }
  return lines.length ? block(lines[0].indent) : {};
}

function loadConfig() {
  const file = path.join(ROOT, 'guion.yaml');
  if (!fs.existsSync(file)) return {};
  try {
    return parseYaml(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    console.warn(`[aviso] no pude leer guion.yaml (${e.message}); uso valores por defecto`);
    return {};
  }
}

// ---------------------------------------------------------------------------
// Herramientas externas
// ---------------------------------------------------------------------------
function resolveExe(name, envVar) {
  if (envVar && process.env[envVar] && fs.existsSync(process.env[envVar])) return process.env[envVar];
  const w = spawnSync('where', [name], { encoding: 'utf8' });
  if (w.status === 0) {
    const first = w.stdout.split(/\r?\n/).map((s) => s.trim()).find(Boolean);
    if (first) return first;
  }
  const base = path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'WinGet', 'Packages');
  if (fs.existsSync(base)) {
    for (const dir of fs.readdirSync(base)) {
      if (!/ffmpeg/i.test(dir)) continue;
      const pkg = path.join(base, dir);
      for (const sub of fs.readdirSync(pkg)) {
        const exe = path.join(pkg, sub, 'bin', `${name}.exe`);
        if (fs.existsSync(exe)) return exe;
      }
    }
  }
  return name;
}

// Python: en Windows el primer `python` del PATH suele ser el stub de
// Microsoft Store (WindowsApps), que NO tiene numpy ni faster-whisper.
// Por eso no basta con `where python`: hay que saltar WindowsApps,
// probar `py`, `python3` y las rutas habituales de python.org, y quedarse
// con el primero que tenga numpy. Si ninguno lo tiene, se falla ANTES de
// renderizar, con el comando exacto para arreglarlo.
function pythonHasNumpy(cmd) {
  try {
    const r = spawnSync(cmd, ['-c', 'import numpy'], { encoding: 'utf8', timeout: 15000 });
    return r.status === 0;
  } catch { return false; }
}
function pythonHasWhisper(cmd) {
  try {
    const r = spawnSync(cmd, ['-c', 'import faster_whisper'], { encoding: 'utf8', timeout: 15000 });
    return r.status === 0;
  } catch { return false; }
}
function resolvePython() {
  if (process.env.PYTHON && fs.existsSync(process.env.PYTHON)) return { cmd: process.env.PYTHON, fromEnv: true };
  const candidates = [];
  const add = (c) => { if (c && !candidates.includes(c)) candidates.push(c); };
  for (const name of ['py', 'python', 'python3']) {
    try {
      const w = spawnSync('where', [name], { encoding: 'utf8' });
      if (w.status === 0) {
        for (const line of w.stdout.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)) {
          if (/WindowsApps/i.test(line)) continue; // stub de la Tienda, sin numpy
          add(line);
        }
      }
    } catch {}
  }
  // Rutas habituales de python.org en Windows
  const localApp = process.env.LOCALAPPDATA || '';
  const userProfile = process.env.USERPROFILE || '';
  for (const base of [localApp, path.join(userProfile, 'AppData', 'Local')]) {
    const prog = path.join(base, 'Programs', 'Python');
    if (fs.existsSync(prog)) {
      for (const d of fs.readdirSync(prog).sort().reverse()) {
        add(path.join(prog, d, 'python.exe'));
      }
    }
  }
  for (const d of ['C:\\Python311', 'C:\\Python312', 'C:\\Python313', 'C:\\Python310']) add(path.join(d, 'python.exe'));
  // Comandos por nombre (resuelven por PATH; en Linux `python3` es el real).
  // Se prueban con numpy, así que el stub de WindowsApps queda descartado.
  add('python3');
  add('python');
  // `py` como comando (el launcher de python.org) si existe en PATH
  add('py');
  const tried = [];
  for (const cand of candidates) {
    tried.push(cand);
    if (pythonHasNumpy(cand)) return { cmd: cand, tried };
  }
  return { cmd: candidates.find((c) => !/WindowsApps/i.test(c)) || 'python', tried, missingNumpy: true };
}

function run(cmd, cmdArgs, label, extraEnv) {
  console.log(`\n▶ ${label}`);
  console.log(`  ${path.basename(cmd)} ${cmdArgs.join(' ')}`);
  const env = extraEnv ? { ...process.env, ...extraEnv } : process.env;
  const r = spawnSync(cmd, cmdArgs, { cwd: ROOT, stdio: 'inherit', env });
  return r.status ?? 1;
}

function ffprobe(file, ffprobeExe) {
  const r = spawnSync(ffprobeExe, [
    '-v', 'error',
    '-select_streams', 'v:0',
    '-show_entries', 'stream=codec_name,width,height,r_frame_rate',
    '-show_entries', 'format=duration,size',
    '-of', 'json', file,
  ], { cwd: ROOT, encoding: 'utf8' });
  if (r.status !== 0) return null;
  try { return JSON.parse(r.stdout); } catch { return null; }
}

// ---------------------------------------------------------------------------
// Plan
// ---------------------------------------------------------------------------
if (has('--help') || has('-h')) {
  console.log(`Orquestador de video vertical (1080x1920, 30 fps, AMF)

  node make.mjs                 render completo
  node make.mjs --dry-run       valida y muestra el plan sin ejecutar
  node make.mjs --skip-analyze  reutiliza analysis.json
  node make.mjs --force-analyze reanaliza el audio aunque analysis.json este al dia
  node make.mjs --skip-music    reutiliza music.wav
  node make.mjs --force-music   regenera music.wav
  node make.mjs --keep-frames   conserva frames/
  node make.mjs --out otra.mp4  nombre de salida
  node make.mjs --workers 4     navegadores en paralelo
  node make.mjs --help

Lee guion.yaml para configuracion y analysis.json para la duracion.`);
  process.exit(0);
}

const cfg = loadConfig();
const video = cfg.video || {};
const render = cfg.render || {};
const audio = cfg.audio || {};
const encode = cfg.encode || {};

const FPS = Number(video.fps) || 30;
const WORKERS = Number(opt('--workers', render.workers)) || 3;
const CHROME = process.env.CHROME || render.chrome || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const VOZ = audio.voz || 'audio.wav';
const MUSICA = audio.musica || 'music.wav';
const MEZCLA = audio.mezcla || 'mix_norm.wav';
const SALIDA = opt('--out', cfg.salida || 'salida.mp4');
const DRY = has('--dry-run');
const KEEP_FRAMES = has('--keep-frames');

const FFMPEG = resolveExe('ffmpeg', 'FFMPEG');
const FFPROBE = resolveExe('ffprobe', 'FFPROBE');
const _py = resolvePython();
const PYTHON = _py.cmd;
const PYTHON_TRIED = _py.tried || [];
const PYTHON_MISSING_NUMPY = !!_py.missingNumpy;
const NODE = process.execPath;

const analysisPath = path.join(ROOT, 'analysis.json');
const vozPath = path.join(ROOT, VOZ);

console.log('──────────────────────────────────────────────');
console.log(' Fábrica de video — un comando');
console.log('──────────────────────────────────────────────');
console.log(` carpeta   ${ROOT}`);
console.log(` salida    ${SALIDA}`);
console.log(` video     ${video.ancho || 1080}x${video.alto || 1920} @ ${FPS} fps`);
console.log(` workers   ${WORKERS}`);
console.log(` ffmpeg    ${FFMPEG}`);
console.log(` python    ${PYTHON}`);
console.log('──────────────────────────────────────────────');
if (PYTHON_MISSING_NUMPY) {
  console.error('\n[error] ningún Python con numpy encontrado.');
  console.error('        Probé: ' + (PYTHON_TRIED.length ? PYTHON_TRIED.join(', ') : '(ninguno)'));
  console.error('        El Python de WindowsApps (Microsoft Store) no sirve: no tiene numpy.');
  console.error('        Arreglo en PowerShell, con el Python real de python.org:');
  console.error('          py -m pip install numpy faster-whisper');
  console.error('        O fijá el Python real con la variable de entorno PYTHON:');
  console.error('          $env:PYTHON = "C:\\Users\\wilson\\AppData\\Local\\Programs\\Python\\Python311\\python.exe"');
  console.error('        Después volvé a correr: node make.mjs --dry-run');
  process.exit(1);
}

// Validaciones basicas: comp.html en el video; scripts del pipeline en core/
const missingVideo = ['comp.html'].filter((f) => !fs.existsSync(path.join(VIDEO_DIR, f)));
const missingCore = ['render-audio.mjs', 'analyze.py'].filter((f) => !fs.existsSync(path.join(CORE_DIR, f)));
if (missingVideo.length || missingCore.length) {
  console.error(`\n[error] faltan archivos: video [${missingVideo.join(', ')}] core [${missingCore.join(', ')}]`);
  process.exit(1);
}
if (!fs.existsSync(vozPath)) {
  console.error(`\n[error] no encuentro la voz: ${VOZ}`);
  console.error('        graba o convierte la narracion a WAV PCM mono (48 kHz) y guardala como audio.wav');
  process.exit(1);
}

// Cama sonora: si el video tiene su propia music-bed.py se usa esa (ej. la
// cama signature de KORVUS en 01-ciberseguridad); si no, la genérica de core/.
const musicBedPath = fs.existsSync(path.join(VIDEO_DIR, 'music-bed.py'))
  ? path.join(VIDEO_DIR, 'music-bed.py')
  : path.join(CORE_DIR, 'music-bed.py');
const hasMusicGen = fs.existsSync(musicBedPath);

if (DRY) {
  console.log('\n[modo prueba] no se ejecuta nada. Plan:');
  console.log(` 1. analizar audio      ${PYTHON} ${path.join(CORE_DIR, 'analyze.py')} ${VOZ}`);
  console.log(` 2. cama sonora         ${PYTHON} ${musicBedPath}`);
  console.log(` 3. capturar fotogramas ${NODE} ${path.join(CORE_DIR, 'render-audio.mjs')}  (WORKERS=${WORKERS})`);
  console.log(` 4. mezclar audio       ${MEZCLA}`);
  console.log(` 5. codificar           ${SALIDA}`);
  console.log(` 6. verificar           ffprobe`);
  if (cfg.escenas) {
    console.log('\n Escenas declaradas en guion.yaml:');
    for (const s of cfg.escenas) {
      console.log(`   ${String(s.inicio).padStart(6)}s → ${String(s.fin).padStart(6)}s  ${s.nota || ''}`);
    }
  }
  process.exit(0);
}

const t0 = Date.now();

// 1. Analisis del audio ------------------------------------------------------
const analysisFresh = fs.existsSync(analysisPath) &&
  fs.statSync(analysisPath).mtimeMs >= fs.statSync(vozPath).mtimeMs;
if (has('--skip-analyze') || (analysisFresh && !has('--force-analyze'))) {
  if (!fs.existsSync(analysisPath)) {
    console.error('\n[error] --skip-analyze pero no existe analysis.json');
    process.exit(1);
  }
  console.log('\n[1/5] analisis: reutilizo analysis.json');
} else {
  const st = run(PYTHON, [path.join(CORE_DIR, 'analyze.py'), VOZ], '[1/5] analizando audio (Whisper + envolvente)');
  if (st !== 0 || !fs.existsSync(analysisPath)) {
    console.error('\n[error] analyze.py fallo');
    process.exit(1);
  }
}

const meta = JSON.parse(fs.readFileSync(analysisPath, 'utf8'));
console.log(`\n duración real: ${Number(meta.duration).toFixed(3)} s  (${Math.round(meta.duration * FPS)} fotogramas)`);

// 2. Cama sonora -------------------------------------------------------------
const musicPath = path.join(ROOT, MUSICA);
if (has('--force-music') && hasMusicGen) {
  const st = run(PYTHON, [musicBedPath], '[2/5] regenerando cama sonora');
  if (st !== 0) {
    console.error('\n[error] music-bed.py fallo');
    process.exit(1);
  }
} else if (!fs.existsSync(musicPath)) {
  if (has('--skip-music')) {
    console.error(`\n[error] --skip-music pero no existe ${MUSICA}`);
    process.exit(1);
  }
  if (hasMusicGen) {
    const st = run(PYTHON, [musicBedPath], '[2/5] generando cama sonora');
    if (st !== 0) {
      console.error('\n[error] music-bed.py fallo');
      process.exit(1);
    }
  } else {
    console.log(`\n[2/5] musica: no hay ${MUSICA} ni music-bed.py; mezclaré solo la voz`);
  }
} else {
  console.log(`\n[2/5] musica: reutilizo ${MUSICA} (usa --force-music para regenerarla)`);
}
const hasMusic = fs.existsSync(musicPath);

// 3. Captura de fotogramas ---------------------------------------------------
const stRender = run(NODE, [path.join(CORE_DIR, 'render-audio.mjs')], '[3/5] capturando fotogramas con Chrome headless', {
  WORKERS: String(WORKERS),
  CHROME,
});
if (stRender !== 0) {
  console.error('\n[error] render-audio.mjs fallo');
  process.exit(1);
}

// 4. Mezcla de audio ---------------------------------------------------------
const vol = audio.volumen_musica ?? 0.16;
const I = audio.loudness ?? -14;
const TP = audio.true_peak ?? -1;
const LRA = audio.lra ?? 11;
let stMix;
const RAW = path.join(ROOT, 'mix_raw.wav');
if (hasMusic) {
  const filtro = `[1:a]volume=${vol},aloop=loop=-1:size=2e+09[bed];[0:a][bed]amix=inputs=2:duration=first:normalize=0[a]`;
  stMix = run(FFMPEG, [
    '-y', '-i', VOZ, '-i', MUSICA,
    '-filter_complex', filtro, '-map', '[a]',
    '-ar', '48000', '-ac', '2', RAW,
  ], '[4/5] mezclando voz + musica');
} else {
  stMix = run(FFMPEG, [
    '-y', '-i', VOZ,
    '-ar', '48000', '-ac', '2', RAW,
  ], '[4/5] preparando la voz');
}
if (stMix !== 0) {
  console.error('\n[error] la mezcla de audio fallo');
  process.exit(1);
}
// Normalizar en un paso aparte: dentro del mismo grafo loudnorm se queda corto.
const stNorm = run(FFMPEG, [
  '-y', '-i', RAW,
  '-af', `loudnorm=I=${I}:TP=${TP}:LRA=${LRA}`,
  '-ar', '48000', '-ac', '2', MEZCLA,
], '[4/5] normalizando a -14 LUFS');
fs.rmSync(RAW, { force: true });
if (stNorm !== 0) {
  console.error('\n[error] la normalizacion de audio fallo');
  process.exit(1);
}

// 5. Codificacion con GPU ----------------------------------------------------
const encArgs = [
  '-y', '-framerate', String(FPS), '-start_number', '0',
  '-i', 'frames/frame_%04d.png', '-i', MEZCLA,
  '-c:v', encode.codec || 'h264_amf',
  '-usage', 'high_quality', '-rc', 'qvbr',
  '-qvbr_quality_level', String(encode.calidad_qvbr ?? 24),
  '-quality', 'quality',
  '-vf', 'format=yuv420p', '-pix_fmt', 'yuv420p',
  '-g', String(encode.gop ?? 60),
  '-c:a', 'aac', '-b:a', encode.audio_bitrate || '192k',
  '-ar', '48000', '-ac', '2',
  '-movflags', '+faststart', '-shortest', SALIDA,
];
const stEnc = run(FFMPEG, encArgs, '[5/5] codificando con AMF (GPU)');

const outPath = path.join(ROOT, SALIDA);
const info = ffprobe(outPath, FFPROBE);
if (!info || !info.streams || !info.streams.length) {
  console.error('\n[error] el MP4 no se genero o esta corrupto');
  process.exit(1);
}
if (stEnc !== 0) {
  console.log(`\n[aviso] ffmpeg devolvio codigo ${stEnc}, pero el MP4 es valido (peculiaridad de AMF).`);
}

const vs = info.streams[0];
const dur = Number(info.format?.duration || 0);
const size = Number(info.format?.size || 0);
console.log('\n──────────────────────────────────────────────');
console.log(' LISTO');
console.log('──────────────────────────────────────────────');
console.log(` archivo   ${SALIDA}`);
console.log(` video     ${vs.codec_name} ${vs.width}x${vs.height} @ ${vs.r_frame_rate}`);
console.log(` duración  ${dur.toFixed(2)} s`);
console.log(` tamaño    ${(size / 1024 / 1024).toFixed(2)} MB`);
console.log(` tiempo    ${((Date.now() - t0) / 1000).toFixed(0)} s`);
console.log('──────────────────────────────────────────────');

if (!KEEP_FRAMES) {
  fs.rmSync(path.join(ROOT, 'frames'), { recursive: true, force: true });
  console.log(' frames/ borrado (usa --keep-frames para conservarlo)');
}
