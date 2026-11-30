"""Borra, quadro a quadro, as informações das gravações de tela (a partir do OCR de scripts/receita-ocr.py):
- preços: só os números depois de "R$" (o "R$" fica nítido); qualquer valor no formato 00,00 também
- desconto: o "20" de "20%" (o "%" fica)
- "em poucos minutos"; nome do ativo (VITAMINA C / ÁCIDO ASCÓRBICO e o que for digitado no campo de busca);
  "Elen Gomes - 002"
Para não depender de o OCR acertar todo quadro, cada região é propagada para os quadros vizinhos (±4) seguindo
a rolagem medida (correlação de fase); depois o resultado é conferido por um novo OCR (scripts/receita-conferir.py).
Desfoque gaussiano forte + mosaico, com borda suave. Em seguida amplia 2x (lanczos) com nitidez leve.
Uso: python scripts/receita-borrar.py <gravacao.mp4> <ocr.json> <saida.mp4> <regioes.json>"""
import json, re, subprocess, sys
import cv2, numpy as np

src, ocrf, out, regf = sys.argv[1:5]
cap = cv2.VideoCapture(src); fr = []
while True:
    ok, f = cap.read()
    if not ok: break
    fr.append(f)
H, W = fr[0].shape[:2]
ocr = json.load(open(ocrf))

PRECO = re.compile(r"\d+[,.]\d{2}")
ATIVO = re.compile(r"VITAMIN|ÁCIDO|ACIDO|ASC[ÓO]RB|F[ÓO]LIC|^B9|^\(?ÁCIDO|^C\)?$", re.I)

def linha(a, b): return abs((a["y"] + a["H"] / 2) - (b["y"] + b["H"] / 2)) < max(a["H"], b["H"]) * 0.6

def regioes(ws):
    rs = []
    caixa = lambda w, x0=0.0, x1=1.0: [w["x"] + w["W"] * x0, w["y"], w["W"] * (x1 - x0), w["H"]]
    for i, w in enumerate(ws):
        t = w["w"]
        if PRECO.search(t) and not re.search(r"R\$|RS", t):
            rs.append(caixa(w))
        elif re.match(r"^(R\$|RS|R\$\S)", t) and PRECO.search(t):  # "R$95,38" junto: borra só depois de "R$"
            rs.append(caixa(w, 2 / len(t), 1.0))
        m = re.search(r"20\s*%", t)
        if m:
            # largura proporcional por caractere ("(" estreito, "%" largo) para cobrir os 2 dígitos sem tocar o "%"
            peso = [0.5 if c in "()" else 1.45 if c == "%" else 1.0 for c in t]; tot = sum(peso)
            a0 = sum(peso[:m.start()]) / tot - 0.04; a1 = sum(peso[:m.start() + 2]) / tot + 0.01
            r = caixa(w, max(0.0, a0), a1); r.append("justo")  # sem folga lateral: o "%" fica nítido
            rs.append(r)
        if t.lower() in ("poucos", "minutos", "minutos.", "pouco"):
            rs.append(caixa(w))
            for v in ws:
                if v is not w and v["w"].lower() == "em" and linha(v, w) and 0 < w["x"] - (v["x"] + v["W"]) < 14: rs.append(caixa(v))
        if ATIVO.search(t) and (len(t) > 2 or any(ATIVO.search(v["w"]) and v is not w and linha(v, w) for v in ws)):
            rs.append(caixa(w))
            if t.startswith("("):  # "VITAMINA C (ÁCIDO ...)": borra a linha inteira até o começo, mesmo se o OCR não leu "VITAMINA C"
                x0 = max(0.0, w["x"] - 120); rs.append([x0, w["y"], w["x"] + w["W"] - x0, w["H"]])
        if t.lower().startswith(("elen", "gomes")) or (t in ("002", "-002", "-") and any(v["w"].lower().startswith("gomes") and linha(v, w) for v in ws)):
            rs.append(caixa(w))
    return rs

base = [regioes(ws) for ws in ocr]
# campo de busca do ativo: tudo o que estiver digitado na caixa com borda rosa logo abaixo de "4. Ativos"
for n, ws in enumerate(ocr):
    for w in ws:
        if w["w"].lower().startswith("ativos"):
            for v in ws:
                if 8 < v["y"] - w["y"] < 60 and v["x"] < W * 0.8 and v["w"].lower() not in ("ex:", "digite", "apenas", "a", "primeira", "letra...", "letra", "letra."):
                    if len(v["w"]) <= 12 and v["w"][:1].isalpha() and v["w"][0].isupper(): base[n].append([v["x"], v["y"], v["W"], v["H"]])

# lista de busca do ativo aberta: borra também o que está digitado no campo logo acima do primeiro item
for n, ws in enumerate(ocr):
    gs = [w for w in ws if w["w"].startswith("Geral")]
    if gs:
        g = min(gs, key=lambda w: w["y"])
        base[n].append([g["x"] - 8, g["y"] - 78, 250, 60])

# rolagem entre quadros: deslocamento vertical (correlação de fase numa faixa central)
cinza = [cv2.cvtColor(f, cv2.COLOR_BGR2GRAY).astype(np.float32) for f in fr]
dy = [0.0]; conf = [1.0]
for n in range(1, len(fr)):
    (sx, sy), r = cv2.phaseCorrelate(cinza[n - 1][:, W // 6: 5 * W // 6], cinza[n][:, W // 6: 5 * W // 6])
    dy.append(sy if abs(sx) < 2 else 0.0); conf.append(r)
cum = np.cumsum(dy)
final = [list(b) for b in base]
for n in range(len(fr)):
    for k in range(max(0, n - 4), min(len(fr), n + 5)):
        if k == n: continue
        a, b = sorted((k, n))
        if min(conf[a + 1: b + 1]) < 0.25: continue  # troca de tela entre os quadros: não propaga
        d = cum[n] - cum[k]
        for r in base[k]: final[n].append([r[0], r[1] + d] + r[2:])
json.dump(final, open(regf, "w"))

def borra(f, rs):
    if not rs: return f
    m = np.zeros((H, W), np.float32)
    for r in rs:
        x, y, w, h = r[:4]; fx = 0 if len(r) > 4 else 3
        cv2.rectangle(m, (int(x - fx), int(y - 3)), (int(x + w + fx), int(y + h + 3)), 1.0, -1)
    m = cv2.GaussianBlur(m, (0, 0), 1.5)
    # mosaico 6 px + desfoque forte: sem dígito recuperável, mas com aparência de borrão suave
    pequeno = cv2.resize(f, (W // 6, H // 6), interpolation=cv2.INTER_AREA)
    mos = cv2.resize(pequeno, (W, H), interpolation=cv2.INTER_NEAREST)
    bl = cv2.GaussianBlur(mos, (0, 0), 5)
    return (f * (1 - m[..., None]) + bl * m[..., None]).astype(np.uint8)

enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", "30", "-i", "-",
                        "-vf", "scale=iw*2:ih*2:flags=lanczos,unsharp=5:5:0.6", "-c:v", "libx264", "-crf", "10", "-preset", "slow",
                        "-pix_fmt", "yuv420p", "-an", out], stdin=subprocess.PIPE)
for n, f in enumerate(fr): enc.stdin.write(borra(f, final[n]).tobytes())
enc.stdin.close(); enc.wait()
print(out, "regiões por quadro (média):", round(np.mean([len(r) for r in final]), 1))
