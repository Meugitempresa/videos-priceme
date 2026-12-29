"""O Rei da Fila — áudio: trechos originais dos clipes (sem alteração de velocidade nem de conteúdo), crossfade de 60 ms
nos cortes, ganho por clipe (vozes equilibradas), normalização para -14 LUFS / -1 dBTP; efeitos sintetizados (pico < -28 dBFS).
Uso: python scripts/rei-audio.py <saida.wav>"""
import json, subprocess, sys
import numpy as np, soundfile as sf
SR = 48000; S = lambda t: int(round(t * SR)); rng = np.random.default_rng(9)
sys.path.insert(0, "scripts")
CLIPES = [(0.000, 6.150), (6.467, 9.100), (9.667, 13.450), (13.667, 20.100), (20.100, 25.100), (25.100, 30.733), (30.733, 37.030)]
DUR = [b - a for a, b in CLIPES]; INI = list(np.cumsum([0] + DUR[:-1])); T_C = sum(DUR); TOTAL = T_C + 168 / 30
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", "edicao/clipes.mp4", "-vn", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True).stdout
a = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
def lufs(x):
    sf.write("edicao/_t.wav", x.astype(np.float32), SR)
    o = subprocess.run(["ffmpeg", "-nostats", "-i", "edicao/_t.wav", "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float([l for l in o.splitlines() if l.strip().startswith("I:")][-1].split()[1])
segs = [a[S(x):S(y)] for x, y in CLIPES]
L = [lufs(s) for s in segs]; alvo = float(np.median(L))
G = [float(np.clip(alvo - l, -4, 4)) for l in L]
XF = S(0.06)
y = np.zeros((S(TOTAL) + SR, 2))
for k, s in enumerate(segs):
    x = s * 10 ** (G[k] / 20); x = x.copy()
    if k > 0: x[:XF] *= np.linspace(0, 1, XF)[:, None]
    if k < 6: x[-XF:] *= np.linspace(1, 0, XF)[:, None]
    i = S(INI[k]) - (XF // 2 if k > 0 else 0); y[i:i + len(x)] += x
y = y[:S(TOTAL)]
# normaliza a voz a -14 LUFS
Lv = lufs(y[:S(T_C)]); y *= 10 ** ((-14.0 - Lv) / 20)
# efeitos (pico -29 dBFS)
pk = 10 ** (-29 / 20)
def norm(w): return w / (np.abs(w).max() + 1e-12) * pk
def env(t, at, q): return (1 - np.exp(-t / at)) * np.exp(-t / q)
def banda(n, fc, l):
    sp = np.fft.rfft(rng.standard_normal(n)); fr = np.fft.rfftfreq(n, 1 / SR); sp *= np.exp(-((np.log(fr + 1) - np.log(fc)) ** 2) / l); return np.fft.irfft(sp, n)
def clique(): n = S(0.05); t = np.arange(n) / SR; return norm(banda(n, 2500, 0.6) * env(t, 0.0005, 0.008))
def whoosh(d=0.5): n = S(d); t = np.arange(n) / SR; return norm(banda(n, 1500, 0.9) * np.sin(np.pi * t / d) ** 2)
def notif():
    t = np.arange(S(0.45)) / SR; w = np.sin(2 * np.pi * 1318.5 * t) * env(t, 0.004, 0.08)
    t2 = np.clip(t - 0.13, 0, None); w += np.where(t >= 0.13, np.sin(2 * np.pi * 1760 * t2) * env(t2 + 1e-9, 0.004, 0.12), 0); return norm(w)
def pop(): t = np.arange(S(0.12)) / SR; f = 420 + 380 * np.exp(-t / 0.02); return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * env(t, 0.002, 0.03))
def entrada():
    t = np.arange(S(1.2)) / SR; w = sum(np.sin(2 * np.pi * f * t) * env(t, 0.02, 0.35) * g for f, g in [(784, 1), (1175, .6), (1568, .35)]); return norm(w)
SONS = {"clique": clique, "whoosh": whoosh, "notif": notif, "pop": pop, "entrada": entrada}
o = lambda k, t: float(INI[k] + t)
EF = [(o(3, 0.51), "clique"), (o(3, 0.91), "clique"), (o(3, 0.85), "whoosh"), (o(3, 4.75), "whoosh"), (o(3, 4.99), "notif"),
      (o(5, 2.35), "whoosh"), (o(5, 3.16), "clique"), (o(5, 5.32), "clique"),
      (o(3, 1.23), "pop"), (o(3, 4.35), "pop"), (o(4, 0.56), "pop"), (o(6, 0.73), "pop"), (o(6, 2.30), "pop"),
      (T_C - 0.12, "whoosh")]
for t, s in EF:
    w = SONS[s](); i = S(t); y[i:i + len(w)] += w[:, None]
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", "edicao/finalizacao.mp4", "-vn", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True).stdout
fim = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)  # som da tela final da cliente, sem alteração
n = min(len(fim), len(y) - S(T_C)); y[S(T_C):S(T_C) + n] += fim[:n]
sf.write(sys.argv[1] + ".pre.wav", y.astype(np.float32), SR, subtype="FLOAT")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", sys.argv[1] + ".pre.wav", "-af", "alimiter=limit=0.84:attack=1:release=50:level=disabled",
                "-ar", "48000", "-c:a", "pcm_s24le", sys.argv[1]], check=True)
json.dump({"lufs_por_clipe": L, "ganho_db": G, "efeitos": EF}, open("edicao/rei-audio-log.json", "w"), indent=1)
print("LUFS por clipe", [round(v, 1) for v in L], "ganhos", [round(v, 1) for v in G])
