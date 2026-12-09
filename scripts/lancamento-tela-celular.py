"""Detecta a tela clara de um celular segurado na mão, quadro a quadro, de forma robusta: componentes claros e de
pouca cor com formato de tela de celular (proporção 0,4–0,7, área mínima), o mais próximo do quadro anterior.
Quadro sem tela válida (aparelho inclinado/virado) fica de fora (a gravação não é aplicada nele).
Saída: JSON {quadro: [[x,y] x4]} com cantos suavizados no tempo dentro de cada trecho contínuo.
Uso: python scripts/lancamento-tela-celular.py <pasta_quadros> <q0> <q1> <x_min> <saida.json>"""
import json, sys
import cv2, numpy as np

D, q0, q1, xmin, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
def ordena(p):
    p = np.asarray(p, float); s = p.sum(1); d = p[:, 0] - p[:, 1]
    return np.array([p[np.argmin(s)], p[np.argmax(d)], p[np.argmax(s)], p[np.argmin(d)]])
res = {}; prev = None
for n in range(q0, q1 + 1):
    im = cv2.imread(f"{D}/{n + 1:04d}.png"); hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
    m = ((hsv[..., 2] > 185) & (hsv[..., 1] < 45)).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    k, lab, st, cen = cv2.connectedComponentsWithStats(m)
    cands = []
    for i in range(1, k):
        x, y, w, h, a = st[i]
        if a < 6000 or x < xmin or not (0.35 < w / h < 0.75) or a < 0.75 * w * h: continue
        cands.append((i, cen[i]))
    if not cands: prev = None; continue
    i, c = min(cands, key=lambda z: 0 if prev is None else np.linalg.norm(z[1] - prev))
    if prev is not None and np.linalg.norm(c - prev) > 120: prev = None; continue
    r = (lab == i).astype(np.uint8)
    cs, _ = cv2.findContours(r, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    hull = cv2.convexHull(max(cs, key=cv2.contourArea))
    ap = cv2.approxPolyDP(hull, 0.03 * cv2.arcLength(hull, True), True)
    q = ordena(ap[:, 0]) if len(ap) == 4 else ordena(cv2.boxPoints(cv2.minAreaRect(hull)))
    res[n] = q; prev = c
ks = sorted(res); out_ = {}
# suaviza dentro de cada trecho contínuo
trechos = []; 
for k_ in ks:
    if trechos and k_ == trechos[-1][-1] + 1: trechos[-1].append(k_)
    else: trechos.append([k_])
g = np.exp(-0.5 * (np.arange(-2, 3) / 1.0) ** 2); g /= g.sum()
for tr in trechos:
    arr = np.stack([res[k_] for k_ in tr]); pad = np.concatenate([arr[:1].repeat(2, 0), arr, arr[-1:].repeat(2, 0)])
    sm = np.stack([np.tensordot(g, pad[i:i + 5], axes=(0, 0)) for i in range(len(arr))])
    for i, k_ in enumerate(tr): out_[k_] = sm[i].round(2).tolist()
json.dump(out_, open(out, "w"))
print("trechos com tela:", [(t[0], t[-1]) for t in trechos])
