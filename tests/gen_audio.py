"""Genera audios de prueba (piano sintético) para las pruebas de navegador."""
import numpy as np, wave, sys
from pathlib import Path
SR = 48000
OUT = Path(__file__).parent / "audio"; OUT.mkdir(exist_ok=True)
def nota(ms, dur):
    t = np.arange(int(SR * dur)) / SR; y = np.zeros_like(t)
    for m in ms:
        f = 440 * 2 ** ((m - 69) / 12)
        for h in range(1, 7): y += (0.25 / h ** 1.3) * np.sin(2 * np.pi * f * h * t) * np.exp(-t * 2)
    return y * np.minimum(1, t / 0.005)
def escribir(nombre, partes, silencio=1.0, gap=0.25):
    y = np.concatenate([np.concatenate([nota(ms, d), np.zeros(int(SR * gap))]) for ms, d in partes])
    y = np.concatenate([np.zeros(int(SR * silencio)), y, np.zeros(SR * 2)]); y = y / np.abs(y).max() * 0.6
    w = wave.open(str(OUT / nombre), "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype(np.int16).tobytes()); w.close()
escribir("do3.wav", [([60], 0.7)] * 6)
escribir("acorde_do.wav", [([48, 60, 64, 67], 1.6)] * 4)
escribir("mi_re_do.wav", [([m], 0.55) for m in [64, 62, 60, 64, 62, 60, 60, 60, 60, 60, 62, 62, 62, 62, 64, 62, 60]] * 2, gap=0.2)
print("audios en", OUT)
