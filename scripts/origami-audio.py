"""Áudio do vídeo Origami: áudio original (falas e efeitos) sem cortes; pausas com o som do próprio trecho;
narração em 4 trechos (cortados nos silêncios, 0,1 s de folga) nos tempos de src/origami/roteiro.json, com o
mesmo volume percebido das falas (ganho NARR_DB); efeitos do vídeo -4 dB enquanto a narração toca; "plim" nos ✓;
tela final = áudio do trecho copiado (-6 dB sob a N4). Ganho final linear para ~-15 LUFS e teto de -1,2 dBTP.
Uso: python scripts/origami-audio.py <original.mp4> <narracao.mp3> <tela-final.mp4> <saida.wav> <NARR_DB>"""
import json, subprocess, sys
import numpy as np, soundfile as sf

src, narr, fin, out, NARR_DB = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4], float(sys.argv[5])
R = json.load(open("src/origami/roteiro.json")); SR = 48000; S = lambda t: int(round(t * SR)); rng = np.random.default_rng(5)
def le(p):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
a, n, tf = le(src), le(narr), le(fin)

def ambiente(trechos, dur):
    fontes = [a[S(x):S(y)] for x, y in trechos]; m = S(dur); g = S(0.2); hop = g // 2
    buf = np.zeros((m + g, 2)); win = np.hanning(g)[:, None]
    for p in range(0, m, hop):
        f = fontes[rng.integers(len(fontes))]; o = rng.integers(0, max(1, len(f) - g)); gr = f[o:o + g]
        if len(gr) < g: gr = np.pad(gr, ((0, g - len(gr)), (0, 0)))
        buf[p:p + g] += gr * win
    return buf[:m]

partes = []; ini_final = None
for s in R["segmentos"]:
    if s["tipo"] == "orig": partes.append(a[S(s["de"]):S(s["ate"])])
    elif s["tipo"] == "pausa":
        x = ambiente(s["amb"], s["dur"]); r = S(0.03); x[:r] *= np.linspace(0, 1, r)[:, None]; x[-r:] *= np.linspace(1, 0, r)[:, None]
        if s.get("fim"): x *= np.linspace(1, 0, len(x))[:, None] ** 1.5
        partes.append(x)
    else:
        ini_final = sum(len(p) for p in partes); partes.append(np.zeros((S(s["dur"]), 2)))
y = np.concatenate(partes)
for p in np.cumsum([len(p) for p in partes])[:-1]:
    r = S(0.005); y[p - r:p] *= np.linspace(1, 0, r)[:, None] ** 0.5; y[p:p + r] *= np.linspace(0, 1, r)[:, None] ** 0.5

# ganho dos efeitos sob a narração (-4 dB nas cenas, -6 dB na tela final), com rampas de 0,15 s
g = np.ones(len(y))
def rampa(i0, i1, db):
    v = 10 ** (db / 20); r = S(0.15)
    env = np.ones(len(y)); env[i0:i1] = v
    env[max(0, i0 - r):i0] = np.linspace(1, v, i0 - max(0, i0 - r)); env[i1:i1 + r] = np.linspace(v, 1, min(r, len(y) - i1))
    return env
narr_y = np.zeros_like(y); gn = 10 ** (NARR_DB / 20)
for k, c in enumerate(R["narracao"]):
    tr = n[S(c["de"]):S(c["ate"])].copy(); r = S(0.01); tr[:r] *= np.linspace(0, 1, r)[:, None]; tr[-r:] *= np.linspace(1, 0, r)[:, None]
    i = S(c["em"]); narr_y[i:i + len(tr)] += tr * gn
    g = np.minimum(g, rampa(i, i + len(tr), -6 if k == 3 else -4))
# tela final: áudio do trecho copiado (teclado, clique, pop) sem alteração, só o ganho sob a N4
fimv = tf[: len(y) - ini_final]; y[ini_final:ini_final + len(fimv)] += fimv
y = y * g[:, None]
# plim nos ✓ da pausa (~-20 dB da voz)
t = np.arange(S(0.3)) / SR
pl = (np.sin(2 * np.pi * 1568 * t) + 0.35 * np.sin(2 * np.pi * 3136 * t)) * (1 - np.exp(-t / 0.003)) * np.exp(-t / 0.07)
voz = np.sqrt(np.mean(a[np.abs(a).max(1) > 0.05] ** 2)); pl *= voz * 0.1 / np.sqrt(np.mean(pl[: S(0.1)] ** 2)) * 0.8
for tp in R["plim"]: i = S(tp); y[i:i + len(pl)] += pl[:, None]
y = y + narr_y
sf.write(out, y.astype(np.float32), SR, subtype="FLOAT")
print(out, round(len(y) / SR, 3), "s")
