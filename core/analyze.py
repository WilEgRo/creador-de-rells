# Analiza el audio: duracion, envolvente de energia (30 fps) y transcripcion con tiempos por palabra.
# Uso: python analyze.py [ruta/al/audio.wav]   (por defecto usa audio.wav de la carpeta actual)
import sys, wave, json
import numpy as np
from faster_whisper import WhisperModel

AUDIO = sys.argv[1] if len(sys.argv) > 1 else "audio.wav"
OUT = "analysis.json"
FPS = 30

with wave.open(AUDIO, "rb") as w:
    sr = w.getframerate()
    n = w.getnframes()
    ch = w.getnchannels()
    raw = w.readframes(n)

data = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
if ch > 1:
    data = data.reshape(-1, ch).mean(axis=1)

dur = n / sr
hop = int(sr / FPS)
env = []
for i in range(int(dur * FPS) + 1):
    seg = data[i * hop:(i + 1) * hop]
    env.append(float(np.sqrt(np.mean(seg ** 2))) if len(seg) else 0.0)
peak = max(env) or 1.0
env = [round(v / peak, 4) for v in env]

rms_all = float(np.sqrt(np.mean(data ** 2)))
db = 20 * np.log10(rms_all + 1e-9)

print(f"Audio: {dur:.2f}s | {sr} Hz | {ch} canales | RMS {db:.1f} dBFS")

model = WhisperModel("small", device="cpu", compute_type="int8")

# Remuestreo lineal a 16 kHz (lo que espera whisper cuando recibe un array)
n16 = int(len(data) * 16000 / sr)
idx = np.linspace(0, len(data) - 1, n16)
data16 = np.interp(idx, np.arange(len(data)), data).astype(np.float32)

segments, info = model.transcribe(data16, word_timestamps=True, vad_filter=True)

segs = []
words = []
for s in segments:
    segs.append({"start": round(s.start, 3), "end": round(s.end, 3), "text": s.text.strip()})
    if s.words:
        for wd in s.words:
            words.append({"start": round(wd.start, 3), "end": round(wd.end, 3),
                          "word": wd.word.strip(), "prob": round(wd.probability, 3)})

print(f"Idioma: {info.language} ({info.language_probability:.2f})")
print("--- TRANSCRIPCION ---")
for s in segs:
    print(f"[{s['start']:6.2f} - {s['end']:6.2f}] {s['text']}")
print("--- PALABRAS ---")
for wd in words:
    print(f"{wd['start']:6.2f}-{wd['end']:6.2f}  {wd['word']}")

with open(OUT, "w", encoding="utf-8") as f:
    json.dump({"duration": dur, "sr": sr, "fps": FPS, "language": info.language,
               "segments": segs, "words": words, "envelope": env}, f, ensure_ascii=False, indent=1)
print("OK -> analysis.json")
