"""Limpa as gravações do formulário do sorteio (Google Forms):
1) remove o botão flutuante "Pedir acesso de edição" (fixo no canto inferior direito): o trecho da página que ele
   cobre é reconstruído a partir de outros quadros em que esse trecho aparece livre (a página rola por baixo do
   botão); onde não há quadro útil, preenche linha a linha a partir do fundo à esquerda (mantém linhas e bordas);
2) remove a etiqueta "440px × 678px" do navegador (canto superior direito), do mesmo jeito;
3) borra o e-mail "luizizidorio09@gmail.com" (OCR quadro a quadro, propagado pela rolagem).
Uso: python scripts/lancamento-limpar-form.py <gravacao.mp4> <ocr.json> <saida.mp4>"""
import json, re, subprocess, sys
import cv2, numpy as np

src, ocrf, out = sys.argv[1:4]
cap = cv2.VideoCapture(src); fr = []
while True:
    ok, f = cap.read()
    if not ok: break
    fr.append(f)
H, W = fr[0].shape[:2]; N = len(fr); ocr = json.load(open(ocrf))
g = [cv2.cvtColor(f, cv2.COLOR_BGR2GRAY).astype(np.float32) for f in fr]

# --- botão: presença por template (texto magenta do botão)
BX0, BX1, BY0, BY1 = 182, 412, 596, 656
def magenta(f):
    h = cv2.cvtColor(f, cv2.COLOR_BGR2HSV); return ((h[..., 0] > 140) & (h[..., 1] > 120) & (h[..., 2] > 110)).astype(np.float32)
ref = None
for f in fr:
    m = magenta(f)[BY0 + 10:BY1 - 12, BX0 + 20:BX1 - 20]
    if m.sum() > 300: ref = m; break
tem_botao = [float((magenta(f)[BY0 + 10:BY1 - 12, BX0 + 20:BX1 - 20] * ref).sum() / ref.sum()) > 0.6 for f in fr]

# --- rolagem: deslocamento vertical entre quadros vizinhos (busca direta, faixa acima do botão)
def desloc(a, b, lim=90):
    A = a[60:560:2, 20:W - 20:2]; best = (1e9, 0)
    for s in range(-lim, lim + 1, 1):
        y0, y1 = max(60, 60 + s), min(560, 560 + s)
        if y1 - y0 < 200: continue
        e = np.abs(a[y0 - s:y1 - s:2, 20:W - 20:2] - b[y0:y1:2, 20:W - 20:2]).mean()
        if e < best[0]: best = (e, s)
    return best[1], best[0]
pos = [0.0]  # posição da página: linha da página = y_tela + pos
for n in range(1, N):
    s, e = desloc(g[n - 1], g[n]); pos.append(pos[-1] - s if e < 12 else pos[-1])
pos = np.array(pos)

# estados distintos da tela (quadros praticamente iguais em sequência contam uma vez) para a busca
estados = [0]
for n in range(1, N):
    if np.abs(g[n] - g[estados[-1]])[::4, ::4].mean() > 1.0: estados.append(n)

def reconstroi(n, y0, y1, x0, x1):
    """procura, em qualquer quadro (inclusive em outra rolagem ou outra tela), o mesmo trecho da página livre do
    botão: casa a faixa logo acima da região (com o contexto à esquerda) e confere as linhas à esquerda da região"""
    ctx = 44
    tpl = g[n][y0 - 30:y0 - 2, x0 - ctx:x1]
    esq = g[n][y0:y1, x0 - ctx:x0 - 3]
    if tpl.std() < 4 and esq.std() < 4: return None  # faixa lisa: o preenchimento por linhas já é exato
    best = None
    for m in estados:
        alvo = g[m][30:BY0 - 4, x0 - ctx:x1]
        if alvo.shape[0] < (y1 - y0) + 32: continue
        r = cv2.matchTemplate(alvo, tpl, cv2.TM_SQDIFF)
        # a região inteira (abaixo da faixa) tem de caber acima do botão
        lim = alvo.shape[0] - (y1 - y0) - 30 - tpl.shape[0] + 30
        if lim <= 0: continue
        r = r[:max(1, lim)]
        _, _, loc, _ = cv2.minMaxLoc(r)
        yy = loc[1] + 30  # topo da faixa em m
        s_ = yy - (y0 - 30)
        if y1 + s_ > BY0 - 3 or y0 + s_ < 0: continue
        e = np.abs(tpl - g[m][y0 - 30 + s_:y0 - 2 + s_, x0 - ctx:x1]).mean() + np.abs(esq - g[m][y0 + s_:y1 + s_, x0 - ctx:x0 - 3]).mean()
        if best is None or e < best[0]: best = (e, m, s_)
    if best and best[0] < 5:
        e, m, s_ = best; return fr[m][y0 + s_:y1 + s_, x0:x1].copy()
    return None

def preenche_linhas(f, y0, y1, x0, x1, borda_x=None):
    """linha a linha: cor do fundo logo à esquerda; a borda do cartão (à direita) copiada da linha acima"""
    p = f[y0:y1, x0:x1].copy()
    esq = np.median(f[y0:y1, x0 - 70:x0 - 2].astype(float), axis=1)  # fundo da linha (ignora letras)
    p[:] = esq[:, None, :].astype(np.uint8)
    if borda_x is not None:
        perfil = f[max(0, y0 - 4), borda_x - 3:x1]
        p[:, borda_x - 3 - x0:] = perfil[None]
    return p

def borda_cartao(f, y):
    """coluna da borda direita do cartão branco (onde o branco vira lilás), procurada numa linha acima"""
    row = f[y].astype(int)
    for x in range(W - 12, 300, -1):
        if row[x].min() > 245: return x + 1
    return None

saida = [f.copy() for f in fr]; usados = [0, 0]
mask = np.zeros((BY1 - BY0, BX1 - BX0), np.float32); mask[3:-3, 3:-3] = 1; mask = cv2.GaussianBlur(mask, (0, 0), 1.2)[..., None]
for n in range(N):
    if not tem_botao[n]: continue
    p = reconstroi(n, BY0, BY1, BX0, BX1)
    if p is None:
        bx = borda_cartao(fr[n], BY0 - 3); p = preenche_linhas(fr[n], BY0, BY1, BX0, BX1, bx); usados[1] += 1
    else: usados[0] += 1
    reg = saida[n][BY0:BY1, BX0:BX1].astype(np.float32)
    saida[n][BY0:BY1, BX0:BX1] = (reg * (1 - mask) + p.astype(np.float32) * mask).astype(np.uint8)

# --- etiqueta "440px × 678px" (OCR), canto superior direito
etq = [any(re.search(r"\d{3}px", w["w"]) for w in ws) for ws in ocr]
if any(etq):
    i0 = etq.index(True); i0 = max(0, i0 - 3)
    TX0, TY0, TY1 = 318, 0, 24
    for n in range(i0, N):
        if not (etq[n] or any(etq[max(0, n - 5):n + 6])): continue
        f = saida[n]; p = f[TY0:TY1, TX0:W].copy()
        esq = np.median(f[TY0:TY1, TX0 - 8:TX0 - 2].astype(float), axis=1)
        bx = borda_cartao(f, 40) or 406
        p[:, :bx - TX0] = esq[:, None, :].astype(np.uint8)
        lil = np.median(f[30:60, bx + 6:W - 4].reshape(-1, 3).astype(float), axis=0)
        p[:, bx - TX0:] = f[40, bx - 3:W][None] if False else lil.astype(np.uint8)
        p[:, bx - TX0 - 3:bx - TX0 + 3] = f[34, bx - 3:bx + 3][None]
        saida[n][TY0:TY1, TX0:W] = p

# --- e-mail: borrão forte (OCR + propagação pela rolagem)
def email(ws):
    rs = []
    for w in ws:
        if re.search(r"luiz|izidor|gmail|@|rio09", w["w"], re.I): rs.append([w["x"], w["y"], w["W"], w["H"]])
    return rs
base = [email(ws) for ws in ocr]; regs = [list(b) for b in base]
for n in range(N):
    for k in range(max(0, n - 6), min(N, n + 7)):
        if k != n:
            for x, y, w, h in base[k]: regs[n].append([x, y + (pos[k] - pos[n]), w, h])
for n in range(N):
    if not regs[n]: continue
    f = saida[n]; m = np.zeros((H, W), np.float32)
    for x, y, w, h in regs[n]: cv2.rectangle(m, (int(x - 4), int(y - 3)), (int(x + w + 4), int(y + h + 3)), 1.0, -1)
    m = cv2.GaussianBlur(m, (0, 0), 2.0)[..., None]
    bl = cv2.GaussianBlur(cv2.resize(cv2.resize(f, (W // 6, H // 6), interpolation=cv2.INTER_AREA), (W, H)), (0, 0), 5)
    saida[n] = (f * (1 - m) + bl * m).astype(np.uint8)

enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", "30", "-i", "-",
                        "-c:v", "libx264", "-crf", "10", "-preset", "slow", "-pix_fmt", "yuv420p", out], stdin=subprocess.PIPE)
for f in saida: enc.stdin.write(f.tobytes())
enc.stdin.close(); enc.wait()
print(out, "| botão em", sum(tem_botao), "quadros: reconstruído de outro quadro", usados[0], "/ preenchido", usados[1],
      "| etiqueta em", sum(etq), "| quadros com e-mail", sum(1 for r in regs if r))
