"""Coloca as gravações (borradas) dentro das telas lisas do celular (clipe 1) e do monitor (clipe 6).
Cantos detectados por scripts/origami-telas.py; no monitor, a borda direita (atrás da cabeça da farmacêutica) é
estimada pela proporção da tela. A gravação só entra onde o quadro original mostra a tela lisa (clara e sem cor):
dedos, cabelo e rosto ficam por cima. Recorte na proporção da tela (sem esticar), dissolve de 6 quadros entre
trechos, anel rosa pulsando uma vez, leve tom quente e brilho para combinar com a luz da cena.
Uso: python scripts/origami-telas-compor.py <original.mp4> src/origami/telas.json <saida.mp4>"""
import json, subprocess, sys
import cv2, numpy as np

src, cfgf, out = sys.argv[1:4]
CFG = json.load(open(cfgf)); W, H = 1080, 1920; FPS = 30
ROSA = (115, 35, 203)  # BGR do botão "Fazer orçamento"

def le(path):
    cap = cv2.VideoCapture(path); fr = []
    while True:
        ok, f = cap.read()
        if not ok: break
        fr.append(f)
    return fr

def cantos(c, n):
    q = np.array(json.load(open(c["cantos"]))[str(n)], np.float32)
    if "aspecto" in c:  # borda direita escondida: estima pela altura da borda esquerda
        tl, tr, br, bl = q; L = c["aspecto"] * np.linalg.norm(bl - tl)
        u = (tr - tl) / np.linalg.norm(tr - tl); v = (br - bl) / np.linalg.norm(br - bl)
        q = np.array([tl, tl + u * L, bl + v * L * 0.98, bl], np.float32)
    return q

def tela_rec(c, rec, t):
    tr = c["trechos"]; i = max(k for k, s in enumerate(tr) if t >= s["t0"] - 1e-6) if t >= tr[0]["t0"] else 0
    def img(s, t):
        p = min(max((t - s["t0"]) / (s["t1"] - s["t0"]), 0), 1); q = int(round(s["r0"] + p * (s["r1"] - s["r0"])))
        r0 = np.array(s["recorte"], float)
        if "recorte_fim" in s:  # pan suave (ease-in-out) dentro da tela
            e = p * p * (3 - 2 * p); r0 = r0 + (np.array(s["recorte_fim"], float) - r0) * e
        x, y, w, h = [int(round(v)) for v in r0]; f = rec[min(q, len(rec) - 1)][y:y + h, x:x + w].copy()
        sc = f.shape[1] / w
        for a in c["aneis"]:  # anel rosa, pulsa uma vez em 0,5 s
            k = (t - a["t"]) / 0.6
            if 0 <= k <= 1:
                ax, ay = (a["x"] - x), (a["y"] - y); e = 1 + 0.12 * np.sin(np.pi * k); op = 0.75 * np.sin(np.pi * min(1, k * 1.6)) if k < 0.6 else 0.75 * (1 - (k - 0.6) / 0.4)
                ov = f.copy(); ww, hh = a["w"] / 2 * e + 6, a["h"] / 2 * e + 6
                cv2.rectangle(ov, (int(ax - ww), int(ay - hh)), (int(ax + ww), int(ay + hh)), ROSA, max(3, int(w / 160)), cv2.LINE_AA)
                f = cv2.addWeighted(ov, op, f, 1 - op, 0)
        return f
    f = img(tr[i], t)
    if i > 0 and t - tr[i]["t0"] < 6 / FPS:  # dissolve curto entre trechos
        a = (t - tr[i]["t0"]) / (6 / FPS); g = img(tr[i - 1], tr[i]["t0"] - 1e-3)
        f = cv2.addWeighted(f, a, cv2.resize(g, (f.shape[1], f.shape[0])), 1 - a, 0)
    return f

def compoe(f, c, rec, n):
    t = n / FPS
    if str(n) not in json.load(open(c["cantos"])) : return f  # sem tela visível neste quadro (aparelho inclinado)
    q = cantos(c, n); im = tela_rec(c, rec, t).astype(np.float32)
    im = im * np.array([0.93, 0.97, 1.0]) * 0.97 + 6  # tom levemente quente (BGR) e menos branco
    im = im + cv2.GaussianBlur(im, (0, 0), 6) * 0.06  # brilho de tela acesa
    im = np.clip(im, 0, 255).astype(np.uint8)
    h, w = im.shape[:2]
    M = cv2.getPerspectiveTransform(np.float32([[0, 0], [w, 0], [w, h], [0, h]]), q)
    warp = cv2.warpPerspective(im, M, (W, H), flags=cv2.INTER_LANCZOS4)
    quad = np.zeros((H, W), np.uint8); cv2.fillPoly(quad, [np.round(q).astype(np.int32)], 1)
    hsv = cv2.cvtColor(f, cv2.COLOR_BGR2HSV)
    lisa = ((hsv[..., 2] > c.get("vmin", 165)) & (hsv[..., 1] < c.get("smax", 50))).astype(np.uint8) & quad
    lisa = cv2.morphologyEx(lisa, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    lisa = cv2.morphologyEx(lisa, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    a = cv2.GaussianBlur(lisa.astype(np.float32), (0, 0), 1.2)[..., None]
    if "fade" in c:  # entrada/saída suaves da gravação na tela: [t_in0, t_in1, t_out0, t_out1]
        a0, a1, b0, b1 = c["fade"]; a = a * min(max((t - a0) / (a1 - a0), 0), 1) * (1 - min(max((t - b0) / (b1 - b0), 0), 1))
    return (f * (1 - a) + warp * a).astype(np.uint8)

recs = {k: le(c["arquivo"]) for k, c in CFG.items() if not k.startswith("_")}
cap = cv2.VideoCapture(src)
enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", "30", "-i", "-",
                        "-c:v", "libx264", "-crf", "12", "-preset", "slow", "-pix_fmt", "yuv420p", out], stdin=subprocess.PIPE)
teste = [int(x) for x in sys.argv[4:]]; n = 0
while True:
    ok, f = cap.read()
    if not ok: break
    for k, c in CFG.items():
        if not k.startswith("_") and c["q0"] <= n <= c["q1"]: f = compoe(f, c, recs[k], n)
    if teste and n in teste: cv2.imwrite(out.replace(".mp4", f"_{n}.png"), f)
    enc.stdin.write(f.tobytes()); n += 1
enc.stdin.close(); enc.wait(); print(out, n, "quadros")
