"""Tira o balanço dos cantos detectados quadro a quadro: a câmera dessas cenas só se aproxima devagar, então cada
coordenada é ajustada por um polinômio de grau baixo no tempo (mínimos quadrados robustos, descarta quadros
em que faíscas atrapalharam a detecção). Uso: python scripts/lancamento-suavizar-cantos.py <cantos.json> <q0> <q1> <grau>"""
import json, sys
import numpy as np
p, q0, q1, grau = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4])
c = json.load(open(p)); ks = np.array([k for k in sorted(map(int, c)) if q0 <= k <= q1])
a = np.array([c[str(k)] for k in ks], float)  # n x 4 x 2
t = (ks - ks.min()) / max(1, ks.max() - ks.min())
out = np.empty_like(a); m = np.ones(len(ks), bool)
for _ in range(4):
    fit = np.empty_like(a)
    for i in range(4):
        for j in range(2):
            co = np.polyfit(t[m], a[m, i, j], grau); fit[:, i, j] = np.polyval(co, t)
    r = np.abs(a - fit).max(axis=(1, 2)); m = r < max(3.0, np.percentile(r, 80) * 1.5)
out = fit
for k, v in zip(ks, out): c[str(int(k))] = v.round(2).tolist()
json.dump(c, open(p, "w"))
print(p, "quadros", len(ks), "descartados", int((~m).sum()), "desvio médio", float(np.abs(a - out).mean().round(2)))
