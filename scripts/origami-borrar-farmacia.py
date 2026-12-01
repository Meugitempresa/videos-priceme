"""Borrões da gravação do sistema da farmácia (quadro a quadro, a partir do OCR de scripts/receita-ocr.py):
nomes (cliente, farmacêutica responsável, usuário logado), linha de CPF/nascimento/telefone/e-mail inteira,
preços (só os números; "R$" fica), "20%" (só o número), ativo (VITAMINA C / ÁCIDO ASCÓRBICO),
"Pago", "2ª triagem", "aguardando", "Em produção", "OP". Regiões propagadas ±4 quadros pela rolagem.
Uso: python scripts/origami-borrar-farmacia.py <gravacao.mp4> <ocr.json> <saida.mp4>"""
import json, re, subprocess, sys
import cv2, numpy as np

src, ocrf, out = sys.argv[1:4]
cap = cv2.VideoCapture(src); fr = []
while True:
    ok, f = cap.read()
    if not ok: break
    fr.append(f)
H, W = fr[0].shape[:2]; ocr = json.load(open(ocrf))

NOME = re.compile(r"(EL+EN|Elen|GOMES|Gomes|^-?002|Luiz|Izid|Izidorio|CRF|10067|1001|formulas|gmail|@)", re.I)
PRECO = re.compile(r"\d+[,.]\d{2}")
ATIVO = re.compile(r"VITAMIN|ÁCIDO|ACIDO|ASC[ÓO]RB|^\(?ÁCIDO", re.I)
ETAPA = re.compile(r"^(Pago|triagem\)?\.?|2[ºª°a]|22|aguardando|produç|produção|OP|0014|Confirmar)", re.I)
def linha(a, b): return abs((a["y"] + a["H"] / 2) - (b["y"] + b["H"] / 2)) < max(a["H"], b["H"]) * 0.7

def regioes(ws):
    rs = []
    cx = lambda w, x0=0.0, x1=1.0: [w["x"] + w["W"] * x0, w["y"], w["W"] * (x1 - x0), w["H"]]
    for w in ws:
        t = w["w"]
        if NOME.search(t) or ATIVO.search(t) or "@" in t: rs.append(cx(w))
        if PRECO.search(t) and not re.match(r"^(R\$|RS)", t): rs.append(cx(w))
        elif re.match(r"^(R\$|RS)\S", t) and PRECO.search(t): rs.append(cx(w, 2 / len(t), 1.0))
        m = re.search(r"\d+\s*%", t)
        if m:
            peso = [0.5 if c in "()" else 1.45 if c == "%" else 1.0 for c in t]; tot = sum(peso)
            e = t.index("%"); rs.append(cx(w, max(0, sum(peso[:m.start()]) / tot - 0.04), sum(peso[:e]) / tot + 0.01) + ["justo"])
        if ETAPA.search(t) and not t.lower().startswith("produção /"):
            if t.lower().startswith(("triagem", "2", "22")) and not any(re.match(r"^(2[ºª°a]|22|triagem)", v["w"], re.I) and v is not w and linha(v, w) for v in ws) and t.lower().startswith("triagem") and False: pass
            rs.append(cx(w))
        if re.match(r"^(R\$|RS)$", t):  # número logo depois do "R$", mesmo que o OCR não o tenha lido
            rs.append([w["x"] + w["W"] + 1, w["y"] - 1, w["H"] * 4.6, w["H"] + 2, "justo"])
        if t in ("C", "C)") and any(ATIVO.search(v["w"]) and linha(v, w) for v in ws): rs.append(cx(w))
        if re.search(r"GOMES|Gomes", t):  # título "Fórmula 63 · ELEN GOMES - 002": tudo à direita do "·"
            fim = max([v["x"] + v["W"] for v in ws if linha(v, w) and v["x"] > w["x"]] + [w["x"] + w["W"]])
            ini = min([v["x"] for v in ws if linha(v, w) and v["x"] < w["x"] and re.search(r"EL|El|·|-", v["w"])] + [w["x"]])
            rs.append([ini - w["H"] * 3.2, w["y"] - 2, fim - ini + w["H"] * 3.2, w["H"] + 4])
        if t.upper().startswith("CPF"):  # linha inteira de dados pessoais a partir do "CPF"
            fim = max([v["x"] + v["W"] for v in ws if linha(v, w) and v["x"] > w["x"]] + [w["x"] + w["W"]])
            rs.append([w["x"], w["y"] - 2, fim - w["x"], w["H"] + 4])
        if t.lower().startswith("nascimento") or re.match(r"^\(\d\d\)$", t) or re.match(r"^\d{4,5}-\d{4}", t) or re.match(r"^\*+\.\d", t):
            rs.append(cx(w))
    return rs

base = [regioes(ws) for ws in ocr]
cinza = [cv2.cvtColor(f, cv2.COLOR_BGR2GRAY).astype(np.float32) for f in fr]
dy = [0.0]; conf = [1.0]
for n in range(1, len(fr)):
    (sx, sy), r = cv2.phaseCorrelate(cinza[n - 1][:, W // 5: 4 * W // 5], cinza[n][:, W // 5: 4 * W // 5])
    dy.append(sy if abs(sx) < 2 else 0.0); conf.append(r)
cum = np.cumsum(dy); final = [list(b) for b in base]
for n in range(len(fr)):
    for k in range(max(0, n - 4), min(len(fr), n + 5)):
        if k == n: continue
        a, b = sorted((k, n))
        if min(conf[a + 1: b + 1]) < 0.25: continue
        for r in base[k]: final[n].append([r[0], r[1] + cum[n] - cum[k]] + r[2:])

def borra(f, rs):
    if not rs: return f
    m = np.zeros((H, W), np.float32)
    for r in rs:
        x, y, w, h = r[:4]; fx = 0 if len(r) > 4 else 3
        cv2.rectangle(m, (int(x - fx), int(y - 3)), (int(x + w + fx), int(y + h + 3)), 1.0, -1)
    m = cv2.GaussianBlur(m, (0, 0), 1.5)
    mos = cv2.resize(cv2.resize(f, (W // 7, H // 7), interpolation=cv2.INTER_AREA), (W, H), interpolation=cv2.INTER_NEAREST)
    bl = cv2.GaussianBlur(mos, (0, 0), 6)
    return (f * (1 - m[..., None]) + bl * m[..., None]).astype(np.uint8)

enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", "30", "-i", "-",
                        "-c:v", "libx264", "-crf", "12", "-preset", "slow", "-pix_fmt", "yuv420p", "-an", out], stdin=subprocess.PIPE)
for n, f in enumerate(fr): enc.stdin.write(borra(f, final[n]).tobytes())
enc.stdin.close(); enc.wait(); print(out)
