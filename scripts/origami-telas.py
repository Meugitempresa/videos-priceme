"""Detecta, quadro a quadro, os 4 cantos de uma tela lisa clara (celular do clipe 1, monitor do clipe 6).
Área clara e de baixa saturação, ligada a uma semente; contorno -> quadrilátero (approxPolyDP / minAreaRect como reserva);
cantos suavizados no tempo. Saída: JSON {quadro: [[x,y] sup-esq, sup-dir, inf-dir, inf-esq]}
Uso: python scripts/origami-telas.py <pasta de quadros 0001.png...> <q0> <q1> <semente_x> <semente_y> <saida.json>"""
import json, sys
import cv2, numpy as np

D, q0, q1, sx, sy, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), sys.argv[6]

def ordena(p):
    p = np.asarray(p, float); s = p.sum(1); d = p[:, 0] - p[:, 1]
    return np.array([p[np.argmin(s)], p[np.argmax(d)], p[np.argmax(s)], p[np.argmin(d)]])

res = {}; semente = (sx, sy)
for n in range(q0, q1 + 1):
    im = cv2.imread(f"{D}/{n + 1:04d}.png")
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
    m = ((hsv[..., 2] > 170) & (hsv[..., 1] < 45)).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    k, lab = cv2.connectedComponents(m)
    i = lab[semente[1], semente[0]]
    if i == 0:  # semente caiu fora: pega o componente claro mais próximo
        ys, xs = np.nonzero(lab); j = np.argmin((xs - semente[0]) ** 2 + (ys - semente[1]) ** 2); i = lab[ys[j], xs[j]]
    r = (lab == i).astype(np.uint8)
    r = cv2.morphologyEx(r, cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8))
    cs, _ = cv2.findContours(r, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    c = max(cs, key=cv2.contourArea)
    hull = cv2.convexHull(c)
    ap = cv2.approxPolyDP(hull, 0.02 * cv2.arcLength(hull, True), True)
    q = ordena(ap[:, 0]) if len(ap) == 4 else ordena(cv2.boxPoints(cv2.minAreaRect(hull)))
    res[n] = q; semente = tuple(int(v) for v in q.mean(0))
ks = sorted(res); arr = np.stack([res[k] for k in ks])
g = np.exp(-0.5 * (np.arange(-3, 4) / 1.3) ** 2); g /= g.sum()
pad = np.concatenate([arr[:1].repeat(3, 0), arr, arr[-1:].repeat(3, 0)])
sm = np.stack([np.tensordot(g, pad[i:i + 7], axes=(0, 0)) for i in range(len(arr))])
json.dump({int(k): sm[i].round(2).tolist() for i, k in enumerate(ks)}, open(out, "w"))
for k in ks[:: max(1, len(ks) // 4)]: print(k, sm[ks.index(k)].round(0).tolist())
