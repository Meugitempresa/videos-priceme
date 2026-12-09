"""Áudio da série Lançamento: narração intacta nos tempos do roteiro, ambiente original esticado sem mudar o tom
(atempo), efeitos sintetizados (~-20 dB da voz) e os sons das telas finais. Ganho final linear para ~-15 LUFS,
teto de -1,2 dBTP (alimiter). Também grava os áudios avulsos das telas finais.
Uso: python scripts/lancamento-audio.py <roteiro.json> <video.mp4> <narracao.mp3 ou ''> <inicio_tela_form> <saida.wav>"""
import json, os, subprocess, sys
import numpy as np, soundfile as sf

rot, video, narr, t_form, out = sys.argv[1], sys.argv[2], sys.argv[3], float(sys.argv[4]), sys.argv[5]
R = json.load(open(rot)); SR = 48000; S = lambda t: int(round(t * SR)); rng = np.random.default_rng(3)
def le(p, filtro=None, ini=None, fim=None):
    cmd = ["ffmpeg", "-v", "error"] + (["-ss", str(ini), "-to", str(fim)] if ini is not None else []) + ["-i", p]
    if filtro: cmd += ["-af", filtro]
    raw = subprocess.run(cmd + ["-vn", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
y = np.zeros((S(R["total"]) + SR, 2))
def soma(x, t):
    i = S(t); n = min(len(x), len(y) - i)
    if n > 0: y[i:i + n] += x[:n]
def fades(x, d=0.01):
    r = min(S(d), len(x) // 2); x = x.copy(); x[:r] *= np.linspace(0, 1, r)[:, None]; x[-r:] *= np.linspace(1, 0, r)[:, None]; return x

# ambiente (efeitos originais da cena), -6 dB
for a in R.get("ambiente", []):
    x = le(video, f"atempo={a['fator']}", a["de"], a["ate"]) if a["fator"] != 1 else le(video, None, a["de"], a["ate"])
    soma(fades(x, 0.05) * 10 ** (a.get("db", -6) / 20), a["em"])
# narração (sem alteração)
nar = []
if narr:
    for c in R["narracao"]:
        x = fades(le(narr, None, c["de"], c["ate"])); soma(x, c["em"]); nar.append((c["em"], c["em"] + len(x) / SR))
voz_rms = 0.08
if not nar:  # sem narração separada (vídeos 2–5): a voz está no áudio original
    v = y[np.abs(y).max(1) > 0.02]; voz_rms = np.sqrt(np.mean(v ** 2)) if len(v) else 0.08
if nar:
    v = np.concatenate([y[S(a):S(b)] for a, b in nar]); voz_rms = np.sqrt(np.mean(v[np.abs(v).max(1) > 0.02] ** 2))

def norm(w, n=None): return w / (np.sqrt(np.mean(w[: n or len(w)] ** 2)) + 1e-12)
def env(t, at, q): return (1 - np.exp(-t / at)) * np.exp(-t / q)
def banda(n, fc, l):
    sp = np.fft.rfft(rng.standard_normal(n)); fr = np.fft.rfftfreq(n, 1 / SR); sp *= np.exp(-((np.log(fr + 1) - np.log(fc)) ** 2) / l); return np.fft.irfft(sp, n)
def whoosh(d=0.45): n = S(d); t = np.arange(n) / SR; return norm(banda(n, 1600, 0.9) * np.sin(np.pi * t / d) ** 2)
def whoosh_leve(): return whoosh(0.6) * 0.6
def plim(d=0.32):
    t = np.arange(S(d)) / SR; return norm((np.sin(2 * np.pi * 1568 * t) + 0.35 * np.sin(2 * np.pi * 3136 * t)) * env(t, 0.003, 0.07), S(0.1))
def brilho(d=0.9):  # cintilar: várias notas agudas curtas
    n = S(d); w = np.zeros(n); t = np.arange(S(0.12)) / SR
    for k, f0 in enumerate([2093, 2637, 3136, 3520, 4186, 3136]):
        i = int(k * n / 7); s = np.sin(2 * np.pi * f0 * t) * env(t, 0.002, 0.04); w[i:i + len(s)] += s[: n - i]
    return norm(w) * 0.8
def toque(d=0.06): t = np.arange(S(d)) / SR; return norm(np.sin(2 * np.pi * 900 * t) * env(t, 0.001, 0.012), S(0.02))
def pop(d=0.12):
    t = np.arange(S(d)) / SR; f = 420 + 380 * np.exp(-t / 0.02); return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * env(t, 0.002, 0.03), S(0.04))
def tecla(d=0.035): n = S(d); t = np.arange(n) / SR; return norm(banda(n, 3500, 0.5) * env(t, 0.0005, 0.006), S(0.01)) * (0.7 + 0.6 * rng.random())
def clique(d=0.05): n = S(d); t = np.arange(n) / SR; return norm(banda(n, 2500, 0.6) * env(t, 0.0005, 0.008), S(0.012))
SONS = {"whoosh": (whoosh, 1.0), "whoosh_leve": (whoosh_leve, 1.0), "plim": (plim, 0.8), "brilho": (brilho, 0.7), "toque": (toque, 0.6),
        "pop": (pop, 0.9), "tecla": (tecla, 0.45), "clique": (clique, 0.8)}
alvo = voz_rms * 10 ** (-20 / 20)
# sons das telas finais (tempos locais), iguais nos 5 vídeos
TELA_FORM = [(0.0, "whoosh_leve"), (0.3, "pop"), (0.65, "pop"), (1.0, "brilho"), (1.05, "pop"), (1.9, "toque"), (2.15, "plim")]
E = "orcpharm.app/pharmaonline"
TELA_APP = [(0.05, "whoosh")] + [(0.45 + i * 0.9 / len(E), "tecla") for i in range(len(E))] + [(1.4, "clique"), (2.0, "toque"), (2.1, "pop")]
def gera(lista, dur, base=0.0, buf=None):
    b = np.zeros((S(dur) + SR, 2)) if buf is None else buf
    for t, s in lista:
        fn, k = SONS[s]; w = fn() * alvo * k; i = S(base + t)
        if i + len(w) <= len(b): b[i:i + len(w)] += w[:, None]
    return b
gera([(e["t"], e["som"]) for e in R.get("efeitos", [])], 0, 0, y)
if t_form > 0:
    gera(TELA_FORM, 0, t_form, y); gera(TELA_APP, 0, t_form + 6.0, y)
    os.makedirs("public/lancamento", exist_ok=True)
    for nome, lst, d in [("tela-formulario", TELA_FORM, 6.0), ("tela-app", TELA_APP, 5.0)]:
        sf.write(f"public/lancamento/{nome}.wav", (gera(lst, d)[:S(d)] * 3.0).astype(np.float32), SR, subtype="FLOAT")
y = y[:S(R["total"])]
sf.write(out + ".bruto.wav", y.astype(np.float32), SR, subtype="FLOAT")
# loudness: ganho linear até ~-15 LUFS e limitador de picos
med = subprocess.run(["ffmpeg", "-nostats", "-i", out + ".bruto.wav", "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
I = float([l for l in med.splitlines() if l.strip().startswith("I:")][-1].split()[1])
g = -15.0 - I
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", out + ".bruto.wav", "-af", f"volume={g:.2f}dB,alimiter=limit=0.80:attack=1:release=60:level=disabled",
                "-c:a", "pcm_f32le", out], check=True)
os.remove(out + ".bruto.wav"); print(out, f"ganho {g:+.1f} dB (de {I} LUFS)")
