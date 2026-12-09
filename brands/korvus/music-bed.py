# Cama sonora generica: drone ambiental + brillos suaves.
# 100% sintetizado con numpy (sin copyright).
# Uso: python music-bed.py [duracion_segundos]
# Si no se pasa duracion, la lee de analysis.json (+0.3 s) o usa 26 s.
import sys, os, json
import numpy as np, wave

SR = 48000
if len(sys.argv) > 1:
    DUR = float(sys.argv[1])
elif os.path.exists('analysis.json'):
    with open('analysis.json', encoding='utf-8') as f:
        DUR = json.load(f)['duration'] + 0.3
else:
    DUR = 26.0

N = int(SR * DUR)
buf = np.zeros(N)
rng = np.random.default_rng(7)


def add(sig, start):
    i0 = int(start * SR)
    n = min(len(sig), N - i0)
    if n > 0:
        buf[i0:i0 + n] += sig[:n]


def env_ar(n, a, r):
    e = np.ones(n)
    na, nr = max(1, int(a * SR)), max(1, int(r * SR))
    e[:na] = np.linspace(0, 1, na) ** 1.6
    e[-nr:] *= np.linspace(1, 0, nr) ** 1.2
    return e


def drone(f, vol, dur):
    n = int(dur * SR)
    lt = np.arange(n) / SR
    e = env_ar(n, 2.0, 2.4)
    lfo = 0.7 + 0.3 * np.sin(2 * np.pi * 0.07 * lt)
    sig = np.sin(2 * np.pi * f * lt) + 0.22 * np.sin(2 * np.pi * f * 2 * lt)
    add(vol * e * lfo * sig, 0)


def bell(f, start, vol, dur=2.6):
    n = int(dur * SR)
    lt = np.arange(n) / SR
    e = np.exp(-lt / 0.85) * np.minimum(1, lt / 0.005)
    sig = (np.sin(2 * np.pi * f * lt)
           + 0.36 * np.sin(2 * np.pi * f * 2.76 * lt)
           + 0.12 * np.sin(2 * np.pi * f * 5.4 * lt))
    add(vol * e * sig, start)


# Drone base (D2) y quinta
drone(73.42, 0.030, DUR)
drone(73.42 * 1.005, 0.014, DUR)
drone(110.0, 0.018, DUR)

# Brillos cada ~6 s
bt = 1.5
while bt < DUR - 1:
    bell(1760.0 if int(bt) % 12 < 6 else 2349.32, bt, 0.012)
    bt += 6.0

# Mezcla: normaliza, funde entrada/salida y da anchura estereo
peak = float(np.max(np.abs(buf))) or 1.0
buf *= 0.50 / peak
fi = int(1.0 * SR)
buf[:fi] *= np.linspace(0, 1, fi) ** 1.5
fo = int(2.5 * SR)
buf[-fo:] *= np.linspace(1, 0, fo) ** 1.3
d = 14
R = np.copy(buf)
R[d:] = 0.86 * buf[d:] + 0.14 * buf[:-d]
st = np.stack([buf, R], axis=1)
st = np.tanh(st * 1.02) * 0.92
data = (np.clip(st, -1, 1) * 32767).astype(np.int16)

with wave.open('music.wav', 'w') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(data.tobytes())

print('OK music.wav | %.1f s' % DUR)
