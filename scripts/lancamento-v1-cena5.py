"""Vídeo 1, cena 5: formulário do sorteio DENTRO da tela lisa do celular (cantos detectados quadro a quadro em D.mp4),
com a continuação da cena (último quadro + zoom lento, a gravação continua passando na tela) e o zoom em
"Não precisa comprar nada!". A gravação é ajustada pela largura da tela; acima e abaixo, o lilás do próprio
formulário. Gera o clipe e os cantos da tela no tempo final (para o selo).
Uso: python scripts/lancamento-v1-cena5.py <saida.mp4> <cantos_saida.json>"""
import json, subprocess, sys
import cv2, numpy as np

out, cantos_out = sys.argv[1:3]
C = json.load(open("src/lancamento/v1-cena5.json")); FPS = 30; W, H = 1080, 1920
def le(p):
    c = cv2.VideoCapture(p); fr = []
    while True:
        ok, f = c.read()
        if not ok: break
        fr.append(f)
    return fr
D = le("public/lancamento/v1/D.mp4"); REC = {"sorteio": le("public/lancamento/form-sorteio-limpo.mp4"), "enviar": le("public/lancamento/form-enviar-limpo.mp4")}
Q = {int(k): np.array(v, np.float32) for k, v in json.load(open("src/lancamento/v1-tela-D.json")).items()}
LIL = np.array([244, 214, 246], np.uint8)
ez = lambda p: p * p * (3 - 2 * p)

def zoom(t):
    z = C["zoom"]
    for (a, za), (b, zb) in zip(z, z[1:]):
        if t <= b: return za + (zb - za) * ez(min(max((t - a) / (b - a), 0), 1))
    return z[-1][1]

def rec_img(t):
    tr = C["trechos"]; i = max([k for k, s in enumerate(tr) if t >= s["t0"] - 1e-6] + [0])
    def um(s, t):
        p = min(max((t - s["t0"]) / (s["t1"] - s["t0"]), 0), 1); ts = s["de"] + p * (s["ate"] - s["de"])
        r = REC[s["rec"]]; return r[min(int(round(ts * FPS)), len(r) - 1)][:674]
    f = um(tr[i], t).astype(np.float32)
    k = (t - tr[i]["t0"]) * FPS
    if i > 0 and k < 8: f = f * (k / 8) + um(tr[i - 1], tr[i]["t0"] - 1e-3).astype(np.float32) * (1 - k / 8)
    return f.astype(np.uint8)

def tela(rec, q):
    """gravação ajustada à largura da tela, faixas lilás acima e abaixo, na proporção da tela"""
    larg = np.linalg.norm(q[1] - q[0]); alt = np.linalg.norm(q[3] - q[0])
    r = rec[3:, 12:-12]; w = 900; h = int(round(w * alt / larg))
    s = w / r.shape[1]; rh = int(round(r.shape[0] * s))
    img = np.empty((h, w, 3), np.uint8); img[:] = LIL
    y0 = max(0, (h - rh) // 2 - int(h * 0.04))
    rr = cv2.resize(r, (w, rh), interpolation=cv2.INTER_LANCZOS4)
    rr = cv2.addWeighted(rr, 1.25, cv2.GaussianBlur(rr, (0, 0), 1.2), -0.25, 0)  # nitidez leve
    img[y0:y0 + min(rh, h - y0)] = rr[:h - y0]
    return img

cantos = {}
enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", "30", "-i", "-",
                        "-c:v", "libx264", "-crf", "12", "-preset", "slow", "-pix_fmt", "yuv420p", out], stdin=subprocess.PIPE)
N = int(round(C["dur"] * FPS))
for n in range(N):
    t = C["inicio"] + n / FPS
    k = min(n, len(D) - 1); f = D[k]; q = Q[k].copy()
    # tela lisa (clara e de pouca cor) dentro do quadrilátero: só aí entra a gravação
    hsv = cv2.cvtColor(f, cv2.COLOR_BGR2HSV)
    quad = np.zeros((H, W), np.uint8); cv2.fillPoly(quad, [np.round(q).astype(np.int32)], 1)
    lisa = (((hsv[..., 2] > 170) & (hsv[..., 1] < 70)).astype(np.uint8) & quad)
    lisa = cv2.morphologyEx(lisa, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    a = cv2.GaussianBlur(lisa.astype(np.float32), (0, 0), 1.3)[..., None]
    img = tela(rec_img(t), q).astype(np.float32)
    img = img * np.array([0.97, 0.94, 1.0]) + 6  # leve tom rosado da luz da cena
    img = np.clip(img + cv2.GaussianBlur(img, (0, 0), 8) * 0.05, 0, 255).astype(np.uint8)
    hh, ww = img.shape[:2]
    M = cv2.getPerspectiveTransform(np.float32([[0, 0], [ww, 0], [ww, hh], [0, hh]]), q)
    warp = cv2.warpPerspective(img, M, (W, H), flags=cv2.INTER_LANCZOS4)
    ent = min(1.0, max(0.0, (t - C["inicio"]) / 0.35))  # a tela "acende" com o formulário
    a = a * ent
    comp = (f * (1 - a) + warp * a).astype(np.uint8)
    # zoom de câmera (continuação da aproximação e zoom em "Não precisa comprar nada!")
    z = zoom(t); cx, cy = q.mean(0)
    A = np.float32([[z, 0, (1 - z) * cx], [0, z, (1 - z) * cy]])
    comp = cv2.warpAffine(comp, A, (W, H), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REFLECT)
    qz = (q * z + np.array([(1 - z) * cx, (1 - z) * cy])).round(1)
    cantos[round(t * FPS)] = qz.tolist()
    enc.stdin.write(comp.tobytes())
enc.stdin.close(); enc.wait()
json.dump(cantos, open(cantos_out, "w")); print(out, N, "quadros")
