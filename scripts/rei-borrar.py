"""O Rei da Fila: borra dados nas gravações (OCR de scripts/receita-ocr.py), propagando pela rolagem.
finalizado: números dos preços (o "R$" fica) e as linhas do endereço de retirada (rua, bairro, cidade, CEP).
duvidas: "Elen Gomes - 002" na tela inicial (antes da troca de página).
Uso: python scripts/rei-borrar.py <gravacao.mp4> <ocr.json> <saida.mp4>"""
import json, re, subprocess, sys
import cv2, numpy as np
src, ocrf, out = sys.argv[1:4]
cap = cv2.VideoCapture(src); fr = []
while True:
    ok, f = cap.read()
    if not ok: break
    fr.append(f)
H, W = fr[0].shape[:2]; ocr = json.load(open(ocrf))
PRECO = re.compile(r"\d+[,.]\d{2}")
END = re.compile(r"Rua|Geraldo|Teixeira|Costa|2401|Benedito|Luzia|CEP|33105|São$", re.I)
NOME = re.compile(r"^(Elen|Gomes|-?002)$", re.I)
def linha(a, b): return abs((a["y"] + a["H"] / 2) - (b["y"] + b["H"] / 2)) < max(a["H"], b["H"]) * 0.7
def regs(ws):
    rs = []
    for w in ws:
        t = w["w"]
        if PRECO.search(t) and not re.match(r"^(R\$|RS)", t): rs.append([w["x"] - 2, w["y"], w["W"] + 4, w["H"]])
        elif re.match(r"^(R\$|RS)\S", t) and PRECO.search(t): rs.append([w["x"] + w["W"] * 2 / len(t), w["y"], w["W"] * (1 - 2 / len(t)), w["H"]])
        if re.match(r"^(R\$|RS)$", t): rs.append([w["x"] + w["W"] + 1, w["y"] - 1, w["H"] * 4.2, w["H"] + 2])
        if END.search(t):  # a linha inteira do endereço
            xs = [v for v in ws if linha(v, w)]
            x0 = min(v["x"] for v in xs); x1 = max(v["x"] + v["W"] for v in xs)
            rs.append([x0 - 2, w["y"] - 2, x1 - x0 + 4, w["H"] + 4])
        if NOME.match(t): rs.append([w["x"] - 3, w["y"] - 2, w["W"] + 6, w["H"] + 4])
    return rs
base = [regs(ws) for ws in ocr]
g = [cv2.cvtColor(f, cv2.COLOR_BGR2GRAY).astype(np.float32) for f in fr]
dy = [0.0]; conf = [1.0]
for n in range(1, len(fr)):
    (sx, sy), r = cv2.phaseCorrelate(g[n - 1][:, W // 6:5 * W // 6], g[n][:, W // 6:5 * W // 6]); dy.append(sy if abs(sx) < 2 else 0.0); conf.append(r)
cum = np.cumsum(dy); final = [list(b) for b in base]
for n in range(len(fr)):
    for k in range(max(0, n - 6), min(len(fr), n + 7)):
        if k == n: continue
        a, b = sorted((k, n))
        if min(conf[a + 1:b + 1]) < 0.25: continue
        for r in base[k]: final[n].append([r[0], r[1] + cum[n] - cum[k], r[2], r[3]])
def borra(f, rs):
    if not rs: return f
    m = np.zeros((H, W), np.float32)
    for x, y, w, h in rs: cv2.rectangle(m, (int(x - 3), int(y - 3)), (int(x + w + 3), int(y + h + 3)), 1.0, -1)
    m = cv2.GaussianBlur(m, (0, 0), 1.5)[..., None]
    bl = cv2.GaussianBlur(cv2.resize(cv2.resize(f, (W // 6, H // 6), interpolation=cv2.INTER_AREA), (W, H), interpolation=cv2.INTER_NEAREST), (0, 0), 5)
    return (f * (1 - m) + bl * m).astype(np.uint8)
enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", "30", "-i", "-",
                        "-c:v", "libx264", "-crf", "10", "-pix_fmt", "yuv420p", out], stdin=subprocess.PIPE)
for n, f in enumerate(fr): enc.stdin.write(borra(f, final[n]).tobytes())
enc.stdin.close(); enc.wait(); print(out, "quadros com borrão:", sum(1 for r in final if r))
