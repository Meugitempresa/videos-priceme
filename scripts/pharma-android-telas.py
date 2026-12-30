"""Tutorial de instalação da pHarma Online no Android: monta as 7 telas a partir dos prints (edicao/pharma-android/).
P2 é a fonte oficial do site; P3/P4/P5/P7 são montadas em camadas sobre ele. Barra de status única (do P1, com "100").
Saída: edicao/pharma-android/telas/P1..P7.png (841×1870, para conferência) e as camadas em edicao/pharma-android/camadas/.
Uso: python scripts/pharma-android-telas.py"""
import json, os
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont

E = "edicao/pharma-android"; T = f"{E}/telas"; K = f"{E}/camadas"
os.makedirs(T, exist_ok=True); os.makedirs(K, exist_ok=True)
W, H = 841, 1870
ler = lambda n: cv2.imread(f"{E}/{n}.png")
p1, p2, p3, p4b, p5b, p6 = (ler(n) for n in ("p1", "p2", "p3", "p4-base", "p5-base", "p6"))
G = {}

def cantos(a):
    """preenche o preto dos cantos arredondados (fora de um retângulo de raio 70)"""
    h, w = a.shape[:2]; m = np.zeros((h, w), np.uint8); r = 70
    for cx, cy in ((r, r), (w - r, r), (r, h - r), (w - r, h - r)):
        sub = np.zeros((h, w), np.uint8); cv2.circle(sub, (cx, cy), r, 255, -1)
        reg = np.zeros((h, w), np.uint8)
        reg[(slice(0, r) if cy == r else slice(h - r, h)), (slice(0, r) if cx == r else slice(w - r, w))] = 255
        m |= reg & ~sub
    m = cv2.dilate(m & (a.max(2) < 60).astype(np.uint8) * 255, np.ones((5, 5), np.uint8))
    return cv2.inpaint(a, m, 6, cv2.INPAINT_TELEA) if m.any() else a

def limpa(a, topo=90, base=1822):
    """apaga hora, sinal, Wi-Fi, bateria e câmera (y < topo) e a barrinha de navegação (y > base)"""
    m = np.zeros(a.shape[:2], np.uint8)
    for y0, y1 in ((0, topo), (base, H)):
        reg = a[y0:y1].astype(np.int16); fundo = cv2.medianBlur(a[y0:y1], 41).astype(np.int16)
        m[y0:y1] = (np.abs(reg - fundo).max(2) > 18).astype(np.uint8) * 255
    m = cv2.dilate(m, np.ones((7, 7), np.uint8))
    return cv2.inpaint(a, m, 9, cv2.INPAINT_TELEA)

def arred(h, w, r, so_topo=False):
    m = np.zeros((h, w), np.uint8)
    cv2.rectangle(m, (r, 0), (w - r, h), 255, -1); cv2.rectangle(m, (0, r), (w, h if so_topo else h - r), 255, -1)
    cs = ((r, r), (w - r - 1, r)) + (() if so_topo else ((r, h - r - 1), (w - r - 1, h - r - 1)))
    for c in cs: cv2.circle(m, c, r, 255, -1, cv2.LINE_AA)
    return m

def grava(nome, img, alfa=None, pasta=K):
    if alfa is not None: img = np.dstack([img, alfa])
    cv2.imwrite(f"{pasta}/{nome}.png", img)

# ---------- barra de status única: a do P1 (9:41, sinal, Wi-Fi, bateria "100", câmera em furinho) ----------
b = p1[0:90].astype(np.float32); gb = b.mean(2)
al = np.clip((gb - 45) / 170, 0, 1)
ys, xs = np.where(p1[:90, 380:460].max(2) < 12)  # furinho da câmera (preto)
cam = [int(xs.min() + 380), int(ys.min()), int(xs.max() - xs.min() + 1), int(ys.max() - ys.min() + 1)]
al[:, 380:460] = 0
grava("barra", np.full((90, W, 3), 255, np.uint8), (al * 255).astype(np.uint8))
G["camera"] = cam
ys, xs = np.where(p1[1822:1860, 150:700].mean(2) > 170)
G["navegacao"] = [int(xs.min() + 150), int(ys.min() + 1822), int(xs.max() - xs.min() + 1), int(ys.max() - ys.min() + 1)]

def sistema(a):
    """barra de status (branca) e barrinha de navegação (branca) iguais em todas as telas"""
    o = a.astype(np.float32); m = (al[..., None]); o[:90] = o[:90] * (1 - m) + 255 * m
    x, y, w, h = cam; cv2.ellipse(o, (x + w // 2, y + h // 2), (w // 2, h // 2), 0, 0, 360, (0, 0, 0), -1, cv2.LINE_AA)
    x, y, w, h = G["navegacao"]; o2 = o.astype(np.uint8)
    cv2.rectangle(o2, (x + h // 2, y), (x + w - h // 2, y + h), (255, 255, 255), -1)
    for cx in (x + h // 2, x + w - h // 2): cv2.circle(o2, (cx, y + h // 2), h // 2, (255, 255, 255), -1, cv2.LINE_AA)
    return o2

# ---------- P1: números do teclado corrigidos (y6 u7 i8), na mesma fonte/cor/posição ----------
a = cantos(p1.copy())
fonte = ImageFont.truetype(f"{E}/fontes/roboto-latin-400-normal.woff", 21)
centros = {"y": 479, "u": 562, "i": 649}
cor = tuple(int(v) for v in p1[1321, 650][::-1])
alvo = a.copy()
for k, (ch, cxk) in enumerate(centros.items()):
    fundo = a[1336, cxk + 12].copy()
    alvo[1309:1333, cxk - 12:cxk + 13] = fundo
pil = Image.fromarray(cv2.cvtColor(alvo, cv2.COLOR_BGR2RGB)); d = ImageDraw.Draw(pil)
cor_dig = tuple(int(c) for c in np.median(p1[1314:1329, 727:740].reshape(-1, 3)[p1[1314:1329, 727:740].reshape(-1, 3).mean(1) > 140], 0)[::-1])
for ch, cxk in zip("678", centros.values()):
    bb = d.textbbox((0, 0), ch, font=fonte); w = bb[2] - bb[0]
    d.text((cxk - w / 2 - bb[0], 1314 - bb[1]), ch, font=fonte, fill=cor_dig)
a = cv2.cvtColor(np.array(pil), cv2.COLOR_RGB2BGR)
P1 = limpa(a)
grava("t1", P1)
# P1 com campo vazio e sem sugestão (abertura)
v = P1.copy()
campo = v[120, 700].copy(); v[118:200, 120:640] = campo           # texto e seleção do endereço
v[112:206, 740:810] = campo                                         # (x) só aparece com texto
v[212:338, 12:830] = v[300, 650]                                    # linha de sugestão
v[212:338, 12:830] = cv2.GaussianBlur(P1[345:345 + 126, 12:830], (0, 0), 3)  # continua o fundo desfocado de baixo
grava("t1-vazio", v)
grava("t1-sugestao", P1[212:338, 12:830]); G["t1_sugestao"] = [12, 212, 818, 126]
grava("t1-campo", P1[112:206, 120:830]); G["t1_campo_texto"] = [120, 112, 710, 94]
G["t1_campo"] = [18, 108, 808, 102]
G["t1_seta"] = [720, 1670, 112, 100]
teclas = {}
for y0, y1, xs_, x0 in ((1300, 1400, "qwertyuiop", 42), (1425, 1520, "asdfghjkl", 87), (1548, 1642, "zxcvbnm", 171)):
    for i, ch in enumerate(xs_): teclas[ch] = [x0 + 83.3 * i - 34, y0, 68, y1 - y0]
G["teclas"] = teclas

# ---------- P2: fonte oficial do site ----------
P2 = limpa(cantos(p2.copy()))
grava("t2", P2)
G["t2_pontos"] = [762, 105, 64, 80]; G["t2_barra"] = [0, 90, W, 108]; G["t2_url"] = [100, 103, 438, 80]
G["t2_fazer"] = [32, 845, 272, 106]

# ---------- P3: menu do ⋮ sobre o P2 (alinhado por feature matching) ----------
def alinha(dst, src, reg):
    o = cv2.ORB_create(4000); m = np.zeros(dst.shape[:2], np.uint8); m[reg] = 255
    ka, da = o.detectAndCompute(cv2.cvtColor(dst, cv2.COLOR_BGR2GRAY), m); kb, db = o.detectAndCompute(cv2.cvtColor(src, cv2.COLOR_BGR2GRAY), m)
    ms = sorted(cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True).match(db, da), key=lambda x: x.distance)[:400]
    M, _ = cv2.estimateAffinePartial2D(np.float32([kb[x.queryIdx].pt for x in ms]), np.float32([ka[x.trainIdx].pt for x in ms]), method=cv2.RANSAC, ransacReprojThreshold=2)
    return M
L3 = limpa(cantos(p3.copy()))
M3 = alinha(P2, L3, (slice(220, 1750), slice(30, 260)))
L3a = cv2.warpAffine(L3, M3, (W, H), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE)
x0, y0, x1, y1 = 268, 196, 834, 1764
menu = L3[y0:y1, x0:x1]
grava("t3-menu", menu, arred(menu.shape[0], menu.shape[1], 30))
G["t3_menu"] = [x0, y0, x1 - x0, y1 - y0]
G["t3_instalar"] = [292, 1662, 526, 96]
# escurecimento da página atrás do menu, medido entre P2 e P3 (faixa à esquerda do menu)
def ajuste(a, b, reg):
    m = np.zeros(a.shape[:2], bool); m[reg] = True; k = []
    for c in range(3):
        x = a[..., c][m].astype(np.float64); y = b[..., c][m].astype(np.float64)
        k.append(np.linalg.lstsq(np.vstack([x, np.ones_like(x)]).T, y, rcond=None)[0].tolist())
    return k
G["escurecer_menu"] = ajuste(P2, L3a, (slice(400, 1740), slice(30, 250)))
def aplica(a, k, y0=0):
    o = a.astype(np.float32).copy()
    for c in range(3): o[y0:, :, c] = o[y0:, :, c] * k[c][0] + k[c][1]
    return np.clip(o, 0, 255).astype(np.uint8)
P3 = aplica(P2, G["escurecer_menu"], 197)
P3[103:185, 760:830] = P3[150, 740]  # o ⋮ some enquanto o menu está aberto (como no print)
mm = arred(menu.shape[0], menu.shape[1], 30)[..., None] / 255.0
P3[y0:y1, x0:x1] = (P3[y0:y1, x0:x1] * (1 - mm) + menu * mm).astype(np.uint8)

# ---------- P4: P2 escurecido ~50 % + janela "Instalar e criar atalho" (do P4-base) ----------
s = W / p4b.shape[1]
f = p4b[906:].copy()
f = cv2.inpaint(f, ((np.abs(f.astype(int) - cv2.medianBlur(f, 31).astype(int)).max(2) > 25) & (np.arange(f.shape[0])[:, None] > f.shape[0] - 40)).astype(np.uint8) * 255, 7, cv2.INPAINT_TELEA)
f = cv2.resize(f, (W, round(f.shape[0] * s)), interpolation=cv2.INTER_LANCZOS4)
f = cv2.addWeighted(f, 1.35, cv2.GaussianBlur(f, (0, 0), 1.2), -0.35, 0)  # nitidez depois do upscale
mf = arred(f.shape[0], W, 46, so_topo=True)
grava("t4-janela", f, mf)
fy = H - f.shape[0]
G["t4_janela_y"] = fy; G["t4_janela_h"] = f.shape[0]
G["t4_instalar"] = [0, fy + round((1060 - 906) * s), W, round((1158 - 1060) * s)]
G["escurecer_janela"] = 0.5
P4 = P2.copy(); P4[90:] = (P4[90:] * 0.5).astype(np.uint8)
P4[fy:] = (P4[fy:] * (1 - mf[..., None] / 255.0) + f * (mf[..., None] / 255.0)).astype(np.uint8)

# ---------- P5: P2 + aviso "Instalando OrcPharm/pHarmaOnline…" (do P5-base) ----------
tx0, ty0, tx1, ty1 = 146, 1706, 696, 1797
toast = p5b[ty0:ty1, tx0:tx1].copy()
mt = arred(toast.shape[0], toast.shape[1], (ty1 - ty0) // 2)
grava("t5-aviso", toast, mt)
ty0, ty1 = 1636, 1636 + (ty1 - ty0)  # um pouco mais alto: no vídeo a tela é cortada em y ≈ 1796
G["t5_aviso"] = [tx0, ty0, tx1 - tx0, ty1 - ty0]
P5 = P2.copy(); mt3 = mt[..., None] / 255.0
P5[ty0:ty1, tx0:tx1] = (P5[ty0:ty1, tx0:tx1] * (1 - mt3) + toast * mt3).astype(np.uint8)

# ---------- P6: tela inicial; ícone e rótulo em camadas (o ícone entra com um pulo) ----------
L6 = limpa(cantos(p6.copy()))
ic = (328, 664, 514, 848); lr = (296, 858, 546, 950)
m = np.zeros((H, W), np.uint8); cv2.circle(m, (421, 756), 98, 255, -1)
lab = L6[lr[1]:lr[3], lr[0]:lr[2]].astype(np.float32).mean(2); lm = (lab > 150).astype(np.uint8) * 255
m[lr[1]:lr[3], lr[0]:lr[2]] |= cv2.dilate(lm, np.ones((9, 9), np.uint8))
grava("t6", cv2.inpaint(L6, m, 11, cv2.INPAINT_TELEA))
icone = L6[ic[1]:ic[3], ic[0]:ic[2]]; mi = np.zeros(icone.shape[:2], np.uint8)
cv2.circle(mi, (icone.shape[1] // 2, icone.shape[0] // 2), 92, 255, -1, cv2.LINE_AA)
grava("t6-icone", icone, mi); G["t6_icone"] = [ic[0], ic[1], ic[2] - ic[0], ic[3] - ic[1]]
la = np.clip((lab - 90) / 120, 0, 1)
grava("t6-rotulo", np.full((*lab.shape, 3), 255, np.uint8), (la * 255).astype(np.uint8)); G["t6_rotulo"] = [lr[0], lr[1], lr[2] - lr[0], lr[3] - lr[1]]
P6 = L6

# ---------- P7: P2 sem a barra do Chrome (app em tela cheia) ----------
d = 203 - 90  # o site sobe até logo abaixo da barra de status (sem a borda da barra do Chrome, y 197–202)
P7 = np.empty_like(P2)
P7[90:H - d] = P2[203:H]
fundo = P2[1790:1820].copy()  # azul da página, abaixo do último cartão
for y in range(H - d - 60, H): P7[y] = fundo[(y - (H - d - 60)) % 30]
P7[H - d - 60:H - d] = P2[203 + (H - d - 60) - 90:203 + (H - d) - 90]
P7[:90] = P2[205:206]
cor_azul = P2[1800, 400].copy(); fim = 1766 - d  # fim do último cartão no P7
P7[fim + 6:] = cv2.GaussianBlur(P2[1772:1822], (0, 0), 2).mean((0, 1)).astype(np.uint8)
grava("t7", P7); G["t7_fazer"] = [32, 845 - d, 272, 106]; G["t7_desloc"] = d

for n, img in (("P1", P1), ("P2", P2), ("P3", P3), ("P4", P4), ("P5", P5), ("P6", P6), ("P7", P7)):
    grava(n, sistema(img), pasta=T)
G["barra_cor"] = "#%02x%02x%02x" % tuple(int(v) for v in P2[150, 740][::-1])
G["cursor_cor"] = "#%02x%02x%02x" % tuple(int(v) for v in p1[1700, 745][::-1])
G["t1_texto"] = {"x": 136, "base": 169.5, "tam": 36}
G["t1_anel_campo"] = [120, 118, 500, 82]; G["t1_anel_seta"] = [726, 1676, 100, 88]
G["t2_anel_pontos"] = [770, 110, 50, 70]
G["t4_anel_instalar"] = [24, G["t4_janela_y"] + round(155 * s), 250, round(92 * s)]
# camadas para o Remotion (resolução dos prints; a composição escala para a tela de 720 px)
import shutil
os.makedirs("public/pharma-android", exist_ok=True)
for n in os.listdir(K):
    if n.endswith(".png"): shutil.copy(f"{K}/{n}", f"public/pharma-android/{n}")
shutil.copy(f"{E}/fontes/roboto-latin-400-normal.woff", "public/pharma-android/roboto-400.woff")
os.makedirs("src/pharma-android", exist_ok=True)
json.dump(G, open("src/pharma-android/camadas.json", "w"), indent=1)
json.dump(G, open(f"{K}/geometria.json", "w"), indent=1)
print("ok", M3.round(3).tolist())
