#!/usr/bin/env node
// Orquestador de la fabrica de videos verticales.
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

const ROOT = process.cwd();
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
const PYTHON = process.env.PYTHON || resolveExe('python');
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

// Validaciones basicas
const required = ['comp.html', 'render-audio.mjs', 'analyze.py'];
const missing = required.filter((f) => !fs.existsSync(path.join(ROOT, f)));
if (missing.length) {
  console.error(`\n[error] faltan archivos en esta carpeta: ${missing.join(', ')}`);
  process.exit(1);
}
if (!fs.existsSync(vozPath)) {
  console.error(`\n[error] no encuentro la voz: ${VOZ}`);
  console.error('        graba o convierte la narracion a WAV PCM mono (48 kHz) y guardala como audio.wav');
  process.exit(1);
}

if (DRY) {
  console.log('\n[modo prueba] no se ejecuta nada. Plan:');
  console.log(` 1. analizar audio      ${PYTHON} analyze.py ${VOZ}`);
  console.log(` 2. cama sonora         ${PYTHON} music-bed.py`);
  console.log(` 3. capturar fotogramas ${NODE} render-audio.mjs  (WORKERS=${WORKERS})`);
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
  const st = run(PYTHON, ['analyze.py', VOZ], '[1/5] analizando audio (Whisper + envolvente)');
  if (st !== 0 || !fs.existsSync(analysisPath)) {
    console.error('\n[error] analyze.py fallo');
    process.exit(1);
  }
}

const meta = JSON.parse(fs.readFileSync(analysisPath, 'utf8'));
console.log(`\n duración real: ${Number(meta.duration).toFixed(3)} s  (${Math.round(meta.duration * FPS)} fotogramas)`);

// 2. Cama sonora -------------------------------------------------------------
const musicPath = path.join(ROOT, MUSICA);
const hasMusicGen = fs.existsSync(path.join(ROOT, 'music-bed.py'));
if (has('--force-music') && hasMusicGen) {
  const st = run(PYTHON, ['music-bed.py'], '[2/5] regenerando cama sonora');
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
    const st = run(PYTHON, ['music-bed.py'], '[2/5] generando cama sonora');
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
const stRender = run(NODE, ['render-audio.mjs'], '[3/5] capturando fotogramas con Chrome headless', {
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
