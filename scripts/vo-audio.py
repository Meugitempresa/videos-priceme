"""Áudio final do vídeo da vó: trechos 'orig' sem nenhuma alteração; pausas com som ambiente granular da própria
cena; tela final só com efeitos. Efeitos sintetizados (~ -20 dB abaixo da voz), nunca sobre uma palavra.
Uso: python scripts/vo-audio.py <original.mp4> src/vo/roteiro.json src/vo/efeitos.json <saida.wav>"""
import json, subprocess, sys
import numpy as np, soundfile as sf

src, rot, efx, out = sys.argv[1:5]
R = json.load(open(rot))
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-f", "f32le", "-ac", "2", "-ar", "48000", "-"], capture_output=True).stdout
a = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
SR = 48000; S = lambda t: int(round(t * SR)); rng = np.random.default_rng(11)

def ambiente(trechos, dur):
    fontes = [a[S(x):S(y)] for x, y in trechos]; n = S(dur); g = S(0.2); hop = g // 2
    buf = np.zeros((n + g, 2)); win = np.hanning(g)[:, None]
    for p in range(0, n, hop):
        f = fontes[rng.integers(len(fontes))]; o = rng.integers(0, max(1, len(f) - g)); gr = f[o:o + g]
        if len(gr) < g: gr = np.pad(gr, ((0, g - len(gr)), (0, 0)))
        buf[p:p + g] += gr * win
    return buf[:n]

partes = []
for s in R["segmentos"]:
    if s["tipo"] == "orig": partes.append(a[S(s["de"]):S(s["ate"])])
    elif s["tipo"] == "pausa":
        amb = ambiente(s["amb"], s["dur"]); r = S(0.03)
        amb[:r] *= np.linspace(0, 1, r)[:, None]; amb[-r:] *= np.linspace(1, 0, r)[:, None]
        if s.get("fim"): amb *= np.linspace(1, 0, len(amb))[:, None] ** 1.5
        partes.append(amb)
    else: partes.append(np.zeros((S(s["dur"]), 2)))
y = np.concatenate(partes)
for p in np.cumsum([len(p) for p in partes])[:-1]:
    r = S(0.005); y[p - r:p] *= np.linspace(1, 0, r)[:, None] ** 0.5; y[p:p + r] *= np.linspace(0, 1, r)[:, None] ** 0.5

voz = np.sqrt(np.mean(a[np.abs(a).max(1) > 0.05] ** 2)); alvo = voz * 10 ** (-20 / 20)
def norm(w, n=None): return w / (np.sqrt(np.mean(w[: n or len(w)] ** 2)) + 1e-12)
def env(t, ataque, queda): return (1 - np.exp(-t / ataque)) * np.exp(-t / queda)
def ruido_banda(n, fc, larg):
    sp = np.fft.rfft(rng.standard_normal(n)); fr = np.fft.rfftfreq(n, 1 / SR)
    sp *= np.exp(-((np.log(fr + 1) - np.log(fc)) ** 2) / larg); return np.fft.irfft(sp, n)
def whoosh(d=0.38):
    n = S(d); t = np.arange(n) / SR; return norm(ruido_banda(n, 1800, 0.9) * np.sin(np.pi * t / d) ** 2)
def plim(d=0.30):
    t = np.arange(S(d)) / SR
    return norm((np.sin(2 * np.pi * 1568 * t) + 0.35 * np.sin(2 * np.pi * 3136 * t)) * env(t, 0.003, 0.07), S(0.1))
def toque(d=0.06):
    t = np.arange(S(d)) / SR; return norm(np.sin(2 * np.pi * 900 * t) * env(t, 0.001, 0.012), S(0.02))
def pop(d=0.12):
    t = np.arange(S(d)) / SR; f = 420 + 380 * np.exp(-t / 0.02)
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * env(t, 0.002, 0.03), S(0.04))
def tecla(d=0.035):
    n = S(d); t = np.arange(n) / SR; return norm(ruido_banda(n, 3500, 0.5) * env(t, 0.0005, 0.006), S(0.01)) * (0.7 + 0.6 * rng.random())
def clique(d=0.05):
    n = S(d); t = np.arange(n) / SR; return norm(ruido_banda(n, 2500, 0.6) * env(t, 0.0005, 0.008), S(0.012))
def camera(d=0.22):  # obturador: dois estalos curtos
    n = S(d); w = np.zeros(n); c = clique(); w[:len(c)] += c; i = S(0.09); w[i:i + len(c)] += 0.8 * c; return w
def piscada(d=0.42):  # "ting" brilhante e curto (duas notas altas), sincronizado com o olho fechando
    t = np.arange(S(d)) / SR
    a1 = np.sin(2 * np.pi * 2093 * t) * env(t, 0.002, 0.09)
    t2 = np.clip(t - 0.07, 0, None); a2 = np.where(t >= 0.07, np.sin(2 * np.pi * 3136 * t2) * env(t2 + 1e-9, 0.002, 0.12), 0)
    return norm(a1 + 0.8 * a2, S(0.12))
SONS = {"piscada": (piscada, 0.9), "whoosh": (whoosh, 1.0), "plim": (plim, 0.8), "toque": (toque, 0.6), "pop": (pop, 0.9),
        "tecla": (tecla, 0.45), "clique": (clique, 0.8), "camera": (camera, 1.0)}
for e in json.load(open(efx)):
    fn, k = SONS[e["som"]]; w = fn() * alvo * k; i = S(e["t"])
    if i + len(w) <= len(y): y[i:i + len(w)] += w[:, None]
sf.write(out, y.astype(np.float32), SR, subtype="FLOAT")
print(out, round(len(y) / SR, 3), "s")
