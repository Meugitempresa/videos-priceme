"""Monta o áudio final a partir do áudio mestre do vídeo principal e de src/receita/roteiro.json.
Trechos 'orig' entram sem nenhuma alteração (mesmas amostras); pausas inseridas recebem som ambiente da própria
cena (síntese granular a partir de trechos sem fala: grãos de 0,2 s com janela Hann, sem repetição audível).
Efeitos opcionais (whoosh, toque, plim) sintetizados aqui, ~20 dB abaixo da voz, nunca sobre uma palavra.
Uso: python scripts/receita-audio.py <video_principal.mp4> <efeitos.json> <saida.wav>"""
import json, subprocess, sys
import numpy as np, soundfile as sf

src, efx, out = sys.argv[1:4]
R = json.load(open("src/receita/roteiro.json"))
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-f", "f32le", "-ac", "2", "-ar", "48000", "-"], capture_output=True).stdout
a = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
SR = 48000; S = lambda t: int(round(t * SR))
rng = np.random.default_rng(7)

def ambiente(trechos, dur):
    fontes = [a[S(x):S(y)] for x, y in trechos]
    n = S(dur); g = S(0.2); hop = g // 2; buf = np.zeros((n + g, 2)); win = np.hanning(g)[:, None]
    for p in range(0, n, hop):
        f = fontes[rng.integers(len(fontes))]
        o = rng.integers(0, max(1, len(f) - g)); gr = f[o:o + g]
        if len(gr) < g: gr = np.pad(gr, ((0, g - len(gr)), (0, 0)))
        buf[p:p + g] += gr * win
    return buf[:n]

partes = []
for s in R["segmentos"]:
    if s["tipo"] == "orig":
        partes.append(a[S(s["de"]):S(s["ate"])])
    else:
        amb = ambiente(s["amb"], s["dur"])
        r = S(0.03); amb[:r] *= np.linspace(0, 1, r)[:, None]; amb[-r:] *= np.linspace(1, 0, r)[:, None]
        partes.append(amb)
y = np.concatenate(partes)
# micro-fades de 5 ms nas emendas (todas em pausas, sem fala) para não estalar
pos = np.cumsum([len(p) for p in partes])[:-1]
for p in pos:
    r = S(0.005); y[p - r:p] *= np.linspace(1, 0.0, r)[:, None] ** 0.5; y[p:p + r] *= np.linspace(0.0, 1, r)[:, None] ** 0.5
# fade-out final
f = S(R["fade_final"]); y[-f:] *= np.linspace(1, 0, f)[:, None] ** 2

# efeitos sonoros (opcionais), ~ -20 dB em relação à voz
voz_rms = np.sqrt(np.mean(a[np.abs(a).max(1) > 0.05] ** 2))
alvo = voz_rms * 10 ** (-20 / 20)
def whoosh(d=0.38):
    n = S(d); t = np.arange(n) / SR; ruido = rng.standard_normal(n)
    sp = np.fft.rfft(ruido); fr = np.fft.rfftfreq(n, 1 / SR)
    sp *= np.exp(-((np.log(fr + 1) - np.log(1800)) ** 2) / 0.9)
    w = np.fft.irfft(sp, n) * np.sin(np.pi * t / d) ** 2
    return w / np.sqrt(np.mean(w ** 2))
def plim(d=0.30):
    t = np.arange(S(d)) / SR
    w = (np.sin(2 * np.pi * 1568 * t) + 0.35 * np.sin(2 * np.pi * 3136 * t)) * np.exp(-t / 0.07) * (1 - np.exp(-t / 0.003))
    return w / np.sqrt(np.mean(w[: S(0.1)] ** 2))
def toque(d=0.06):
    t = np.arange(S(d)) / SR
    w = np.sin(2 * np.pi * 900 * t) * np.exp(-t / 0.012) * (1 - np.exp(-t / 0.001))
    return w / np.sqrt(np.mean(w[: S(0.02)] ** 2))
SONS = {"whoosh": (whoosh, 1.0), "plim": (plim, 0.8), "toque": (toque, 0.6)}
for e in json.load(open(efx)):
    fn, k = SONS[e["som"]]; w = fn() * alvo * k; i = S(e["t"])
    y[i:i + len(w)] += w[:, None] * np.array([[1.0, 1.0]])[:, :] if i + len(w) <= len(y) else 0
sf.write(out, y.astype(np.float32), SR, subtype="FLOAT")
print(out, round(len(y) / SR, 3), "s")
