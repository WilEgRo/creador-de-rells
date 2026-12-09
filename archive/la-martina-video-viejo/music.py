# Musica original sintetizada con la libreria estandar de Python.
# Genera audio.wav: pad calido + arpegio + bajo + campanas en los cambios de escena.
import math, random, struct, wave

SR = 44100
DUR = 12.4
N = int(SR * DUR)
random.seed(11)

buf = [0.0] * N

def put(i, v):
    if 0 <= i < N:
        buf[i] += v

def pad(f, start, dur, vol):
    i0 = int(start * SR)
    n = int(dur * SR)
    for k in range(n):
        t = k / SR
        env = min(1.0, t / 0.35) * min(1.0, max(0.0, (dur - t) / 0.5))
        s = math.sin(2 * math.pi * f * t) + 0.16 * math.sin(4 * math.pi * f * t)
        put(i0 + k, vol * env * s)

def pluck(f, start, dur, vol):
    i0 = int(start * SR)
    n = int(dur * SR)
    for k in range(n):
        t = k / SR
        env = math.exp(-t / 0.17) * min(1.0, t / 0.004)
        s = (math.sin(2 * math.pi * f * t) + 0.30 * math.sin(4 * math.pi * f * t)
             + 0.09 * math.sin(6 * math.pi * f * t))
        put(i0 + k, vol * env * s)

def bass(f, start, dur, vol):
    i0 = int(start * SR)
    n = int(dur * SR)
    for k in range(n):
        t = k / SR
        env = min(1.0, t / 0.015) * math.exp(-t / 1.6) * min(1.0, max(0.0, (dur - t) / 0.08))
        put(i0 + k, vol * env * math.sin(2 * math.pi * f * t))

def bell(f, start, vol, dur=1.4):
    i0 = int(start * SR)
    n = int(dur * SR)
    for k in range(n):
        t = k / SR
        env = math.exp(-t / 0.55) * min(1.0, t / 0.004)
        s = (math.sin(2 * math.pi * f * t) + 0.42 * math.sin(2 * math.pi * f * 2.76 * t)
             + 0.16 * math.sin(2 * math.pi * f * 5.4 * t))
        put(i0 + k, vol * env * s)

def shaker(start, vol):
    i0 = int(start * SR)
    n = int(0.035 * SR)
    prev = 0.0
    for k in range(n):
        t = k / SR
        x = random.uniform(-1, 1)
        hp = x - prev
        prev = x
        put(i0 + k, vol * math.exp(-t / 0.008) * hp)

def riser(start, dur, vol):
    i0 = int(start * SR)
    n = int(dur * SR)
    prev = 0.0
    for k in range(n):
        t = k / SR
        p = k / n
        env = (p ** 2.2) * min(1.0, max(0.0, (dur - t) / 0.05))
        x = random.uniform(-1, 1)
        hp = (x - prev) * 0.6 + x * 0.15
        prev = x
        put(i0 + k, vol * env * hp)

C4, D4, E4, F4, G4 = 261.63, 293.66, 329.63, 349.23, 392.00
A3, B3, F3, G3, C3 = 220.00, 246.94, 174.61, 196.00, 130.81
F2, G2, A2 = 87.31, 98.00, 110.00

# 4 compases de 3 s: C - Am7 - Fmaj7 - G
bars = [
    ([C4, E4, G4], C3),
    ([A3, C4, E4], A2),
    ([F3, A3, C4], F2),
    ([G3, B3, D4], G2),
]
pattern = [0, 2, 1, 2, 0, 2, 1, 2]

for b, (tones, root) in enumerate(bars):
    start = b * 3.0
    for f in tones:
        pad(f, start, 3.05, 0.048)
    bass(root, start, 1.45, 0.125)
    bass(root, start + 1.5, 1.45, 0.100)
    for k in range(8):
        f = tones[pattern[k]] * 2
        pluck(f, start + k * 0.375, 0.4, 0.070)
        shaker(start + 0.1875 + k * 0.375, 0.016)

for (bt, bf, bv) in [(1.15, 1567.98, 0.050), (3.70, 1318.51, 0.050), (6.60, 1760.00, 0.045),
                     (9.40, 1174.66, 0.050), (10.90, 1975.53, 0.040)]:
    bell(bf, bt, bv)

riser(2.70, 1.05, 0.030)
riser(5.65, 1.00, 0.026)
riser(8.85, 0.90, 0.028)

# Mezcla final: normalizar, fundidos y saturacion suave
peak = max(abs(v) for v in buf) or 1.0
g = 0.82 / peak
fade_in = int(0.02 * SR)
fade_out_n = int(0.9 * SR)
for i in range(N):
    v = buf[i] * g
    if i < fade_in:
        v *= i / fade_in
    if i > N - fade_out_n:
        v *= (N - i) / fade_out_n
    buf[i] = math.tanh(v * 1.05)

with wave.open('audio.wav', 'w') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    frames = bytearray()
    for i in range(N):
        l = buf[i]
        r = buf[i - 14] if i >= 14 else buf[i]
        frames += struct.pack('<hh', int(l * 32767), int(r * 32767))
    w.writeframes(bytes(frames))

print('OK: audio.wav generado (%.1f s)' % DUR)
