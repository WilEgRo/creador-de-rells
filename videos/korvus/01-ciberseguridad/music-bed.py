# Cama sonora original para el video de ciberseguridad.
# Estilo: ambient tecnologico minimalista (drone menor + pulso suave + brillos).
# 100% sintetizado: sin copyright ni reclamos de Content ID.
import numpy as np, wave

SR = 48000
DUR = 26.0
N = int(SR * DUR)
t = np.arange(N) / SR
buf = np.zeros(N, dtype=np.float64)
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


def pad(freqs, start, dur, vol):
    n = int(dur * SR)
    lt = np.arange(n) / SR
    e = env_ar(n, 1.1, 1.4)
    sig = np.zeros(n)
    for f in freqs:
        # dos voces ligeramente desafinadas para dar anchura
        for det in (-0.12, 0.12):
            ff = f * (1 + det / 100)
            sig += (np.sin(2 * np.pi * ff * lt)
                    + 0.34 * np.sin(4 * np.pi * ff * lt)
                    + 0.10 * np.sin(6 * np.pi * ff * lt))
    lfo = 1 + 0.10 * np.sin(2 * np.pi * 0.11 * lt + start)
    add(vol * e * lfo * sig / (len(freqs) * 2), start)


def drone(f, start, dur, vol):
    n = int(dur * SR)
    lt = np.arange(n) / SR
    e = env_ar(n, 2.0, 2.4)
    lfo = 0.7 + 0.3 * np.sin(2 * np.pi * 0.07 * lt)
    sig = np.sin(2 * np.pi * f * lt) + 0.22 * np.sin(2 * np.pi * f * 2 * lt)
    add(vol * e * lfo * sig, start)


def kick(start, vol, f0=58.0):
    n = int(0.42 * SR)
    lt = np.arange(n) / SR
    f = f0 * (1 + 1.6 * np.exp(-lt / 0.045))
    ph = 2 * np.pi * np.cumsum(f) / SR
    e = np.exp(-lt / 0.16) * np.minimum(1, lt / 0.004)
    add(vol * e * np.sin(ph), start)


def tick(start, vol):
    n = int(0.05 * SR)
    x = rng.uniform(-1, 1, n)
    hp = np.diff(x, prepend=0.0)          # ruido agudo
    e = np.exp(-np.arange(n) / (0.006 * SR))
    add(vol * e * hp, start)


def riser(start, dur, vol):
    n = int(dur * SR)
    x = rng.uniform(-1, 1, n)
    x = np.diff(x, prepend=0.0)
    p = np.linspace(0, 1, n) ** 2.4
    e = p * np.minimum(1, np.linspace(1, 0, n) * 14)
    add(vol * e * x, start)


def bell(f, start, vol, dur=2.6):
    n = int(dur * SR)
    lt = np.arange(n) / SR
    e = np.exp(-lt / 0.85) * np.minimum(1, lt / 0.005)
    sig = (np.sin(2 * np.pi * f * lt)
           + 0.36 * np.sin(2 * np.pi * f * 2.76 * lt)
           + 0.12 * np.sin(2 * np.pi * f * 5.4 * lt))
    add(vol * e * sig, start)


# --- Armonia: Dm9 - Bbmaj7 - Gm9 - Asus, cada 6.4 s ---
D3, F3, A3, E4, Bb2, G2, E3, D2, A2 = (
    146.83, 174.61, 220.00, 329.63, 116.54, 98.00, 164.81, 73.42, 110.00)
chords = [
    ([D3, F3, A3, E4], 0.0),
    ([Bb2, D3, F3, A3], 6.4),
    ([G2, Bb2, D3, A3], 12.8),
    ([A2, D3, E3, A3], 19.2),
]
for freqs, st in chords:
    pad(freqs, st, 6.8, 0.030)
    drone(freqs[0] / 2, st, 6.8, 0.028)

# Drone grave continuo
drone(D2, 0, DUR, 0.030)
drone(D2 * 1.005, 0, DUR, 0.014)

# Pulso tipo latido, entra con las reglas
p = 5.85
while p < 24.2:
    kick(p, 0.050)
    if p > 6.5:
        tick(p + 0.75, 0.010)
    p += 1.5

# Aire/brillos en momentos clave
for bt, bf, bv in [(1.6, 1760.00, 0.016), (5.9, 2349.32, 0.014),
                   (8.9, 1760.00, 0.012), (12.9, 2093.00, 0.013),
                   (16.4, 2637.02, 0.011), (19.1, 1760.00, 0.013),
                   (22.7, 2349.32, 0.015)]:
    bell(bf, bt, bv)

# Transiciones suaves antes de cada cambio de escena
for rs in (5.0, 10.4, 14.3, 18.1, 21.8):
    riser(rs, 1.15, 0.020)

# --- Mezcla final ---
peak = float(np.max(np.abs(buf))) or 1.0
buf *= 0.50 / peak

fi = int(1.0 * SR)
buf[:fi] *= np.linspace(0, 1, fi) ** 1.5
fo = int(2.5 * SR)
buf[-fo:] *= np.linspace(1, 0, fo) ** 1.3

# Ligera anchura estereo
d = 14
R = np.copy(buf)
R[d:] = 0.86 * buf[d:] + 0.14 * buf[:-d]
L = buf
st = np.stack([L, R], axis=1)
st = np.tanh(st * 1.02) * 0.92

data = (np.clip(st, -1, 1) * 32767).astype(np.int16)
with wave.open('music.wav', 'w') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(data.tobytes())

rms = float(np.sqrt(np.mean(st ** 2)))
print('OK music.wav | %.1f s | RMS %.1f dBFS | peak %.1f dBFS'
      % (DUR, 20 * np.log10(rms + 1e-9), 20 * np.log10(float(np.max(np.abs(st))) + 1e-9)))
