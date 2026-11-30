"""Localiza a bolinha preta (indicador de toque) quadro a quadro numa gravação de tela.
Disco escuro de ~18 px: black-hat morfológico + erosão por disco (letras são finas e somem; a bolinha fica).
Uso: python scripts/receita-bolinha.py <gravacao.mp4> <saida.json>"""
import json, subprocess, sys
import cv2, numpy as np

src, out = sys.argv[1], sys.argv[2]
cap = cv2.VideoCapture(src); res = []
disco = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
n = 0
while True:
    ok, f = cap.read()
    if not ok: break
    g = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY).astype(np.int16)
    bh = cv2.morphologyEx(g.astype(np.uint8), cv2.MORPH_BLACKHAT, disco(16)).astype(np.uint8)
    m = (bh > 28).astype(np.uint8)
    m = cv2.erode(m, disco(5))
    k, lab, st, cen = cv2.connectedComponentsWithStats(m)
    H_, W_ = g.shape
    cand = [(st[i, 4], cen[i]) for i in range(1, k) if st[i, 4] >= 6 and 3 <= st[i, 2] <= 14 and 3 <= st[i, 3] <= 14
            and abs(int(st[i, 2]) - int(st[i, 3])) <= 4 and 12 < cen[i][0] < W_ - 12]
    if cand:
        a, c = max(cand, key=lambda x: x[0]); res.append({"q": n, "x": round(float(c[0]), 1), "y": round(float(c[1]), 1)})
    else: res.append({"q": n, "x": None, "y": None})
    n += 1
json.dump(res, open(out, "w"))
prev = None
for r in res:
    s = None if r["x"] is None else (round(r["x"] / 10), round(r["y"] / 10))
    if s != prev: print(f'{r["q"]/30:5.2f}s q{r["q"]:3d}', "-" if r["x"] is None else f'({r["x"]:.0f},{r["y"]:.0f})')
    prev = s
