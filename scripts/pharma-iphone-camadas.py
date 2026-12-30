"""Tutorial de instalação da pHarma Online no iPhone: prepara as camadas a partir dos prints (edicao/pharma-iphone/print1..7.png;
o 5 é montado em HTML por scripts/pharma-iphone-p5.mjs). Mesma tela da referência: 720×1520, escala s = 720/852, Y = y·s − 20.
Barra de status e barrinha de início são apagadas de cada print e redesenhadas iguais em todas as telas (a partir do print 1).
Saída: public/pharma-iphone/*.png + src/pharma-iphone/camadas.json (coordenadas já na tela 720×1520).
Uso: python scripts/pharma-iphone-camadas.py"""
import json, os
import cv2, numpy as np

E = "edicao/pharma-iphone"; O = "public/pharma-iphone"; os.makedirs(O, exist_ok=True)
S = 720 / 852; CY = 20; TW, TH = 720, 1520
def ler(i):
    a = cv2.imread(f"{E}/print{i}.png")
    if a.shape[:2] == (1821, 864):  # print 6 (Tela de Início) tem outra proporção: mesma altura, corta 12 px de cada lado
        a = cv2.resize(a, (876, 1846), interpolation=cv2.INTER_LANCZOS4)[:, 12:864]
    elif a.shape[:2] != (1846, 852):
        a = cv2.resize(a, (852, 1846), interpolation=cv2.INTER_LANCZOS4)  # print 7 veio 853×1844
    return a
P = {i: ler(i) for i in range(1, 8)}
def X(x): return x * S
def Y(y): return y * S - CY
def ret(x0, y0, x1, y1): return [round(X(x0), 1), round(Y(y0), 1), round((x1 - x0) * S, 1), round((y1 - y0) * S, 1)]
def p6(x, y): return x * 1846 / 1821 - 12, y * 1846 / 1821  # coordenadas do print 6 original -> ajustado

def cantos(a):
    """preenche o preto dos cantos arredondados do print (fora de um retângulo de raio 70) por inpaint"""
    h, w = a.shape[:2]; m = np.zeros((h, w), np.uint8); r = 70
    for cx, cy in ((r, r), (w - r, r), (r, h - r), (w - r, h - r)):
        sub = np.zeros((h, w), np.uint8); cv2.circle(sub, (cx, cy), r, 255, -1)
        reg = np.zeros((h, w), np.uint8)
        reg[(slice(0, r) if cy == r else slice(h - r, h)), (slice(0, r) if cx == r else slice(w - r, w))] = 255
        m |= reg & ~sub
    m = cv2.dilate(m & (a.max(2) < 90).astype(np.uint8) * 255, np.ones((5, 5), np.uint8))
    return cv2.inpaint(a, m, 6, cv2.INPAINT_TELEA) if m.any() else a

def limpa_barras(a):
    """apaga hora, sinal, Wi-Fi, bateria, Dynamic Island (y < 100) e a barrinha de início (y > 1796)"""
    m = np.zeros(a.shape[:2], np.uint8)
    for y0, y1 in ((0, 104), (1796, 1846)):
        reg = a[y0:y1].astype(np.int16); fundo = cv2.medianBlur(a[y0:y1], 31).astype(np.int16)
        m[y0:y1] = (np.abs(reg - fundo).max(2) > 22).astype(np.uint8) * 255
    m[0:100, 270:590] = 0; ilha = (a[:100, 270:590].max(2) < 40)
    m[0:100, 270:590][ilha] = 255
    m = cv2.dilate(m, np.ones((7, 7), np.uint8))
    return cv2.inpaint(a, m, 7, cv2.INPAINT_TELEA)

def tela(a):
    t = cv2.resize(a, (TW, round(1846 * S)), interpolation=cv2.INTER_AREA)
    return t[CY:CY + TH]
def grava(nome, img, alfa=None):
    if alfa is not None: img = np.dstack([img, alfa])
    cv2.imwrite(f"{O}/{nome}.png", img)
def arredonda(h, w, r):
    m = np.zeros((h, w), np.uint8)
    cv2.rectangle(m, (r, 0), (w - r, h), 255, -1); cv2.rectangle(m, (0, r), (w, h - r), 255, -1)
    for cx, cy in ((r, r), (w - r - 1, r), (r, h - r - 1), (w - r - 1, h - r - 1)): cv2.circle(m, (cx, cy), r, 255, -1, cv2.LINE_AA)
    return m
def pequeno(img): return cv2.resize(img, None, fx=S, fy=S, interpolation=cv2.INTER_AREA)

L = {k: limpa_barras(cantos(P[k])) for k in P}
J = {}
# ---------- barra de status única (geometria do print 1), em preto e em branco ----------
b = P[1][0:104].astype(np.float32); g = b.mean(2)
al = np.clip((235 - g) / 200, 0, 1); al[:, 270:590] = 0
al = cv2.resize(al, (TW, round(104 * S)), interpolation=cv2.INTER_AREA)
z = np.zeros_like(al)
grava("barra-preta", np.dstack([z, z, z]).astype(np.uint8), (al * 255).astype(np.uint8))
grava("barra-branca", np.full((*al.shape, 3), 255, np.uint8), (al * 255).astype(np.uint8))
ys, xs = np.where(P[1][:110, 270:590].max(2) < 40)
J["ilha"] = [round((xs.min() + 270) * S, 1), round(ys.min() * S, 1), round((xs.max() - xs.min()) * S, 1), round((ys.max() - ys.min()) * S, 1)]
J["barra"] = {"y": 0, "h": al.shape[0]}
ys, xs = np.where(P[1][1800:1840, 200:650].max(2) < 60)
J["inicio"] = {"w": round((xs.max() - xs.min()) * S, 1), "h": round((ys.max() - ys.min() + 1) * S, 1)}

# ---------- 1: Safari com o campo de endereço ----------
a = L[1].copy()
campo = a[1205, 400].copy()
a[1150:1210, 112:566] = campo          # texto "orcpharm.app/pharmaonline" e cursor
a[1150:1206, 590:642] = campo          # botão (x), que só aparece quando há texto
sug = L[1][128:300, 26:828].copy()
a[128:300, 26:828] = 255               # sugestão, que aparece só no fim da digitação
grava("t1", tela(a))
grava("t1-x", pequeno(L[1][1150:1206, 590:642])); J["t1_x"] = ret(590, 1150, 642, 1206)
grava("t1-sugestao", pequeno(sug)); J["t1_sugestao"] = ret(26, 128, 828, 300)
# texto: altura das maiúsculas 1163–1188 (base 1188), largura 423 px no print
J["t1_texto"] = {"x": round(X(124), 1), "tam": round(33 * S, 2), "esp": round(-0.6 * S, 2), "cor": "#000000", "cursor": "#0075FD",
                 "cy": round(Y(1177), 1), "ch": round(44 * S, 1)}
J["t1_ir"] = ret(652, 1592, 834, 1674)  # um pouco por dentro da tecla: o anel não encosta na borda no zoom
teclas = {}
for y0, y1, xs, x0 in ((1252, 1341, "qwertyuiop", 47), (1365, 1453, "asdfghjkl", 89), (1476, 1565, "zxcvbnm", 173.5)):
    for i, ch in enumerate(xs):
        c = x0 + 84 * i; teclas[ch] = ret(c - 36, y0, c + 36, y1)
J["teclas"] = teclas
J["t1_campo"] = ret(30, 1134, 650, 1222)  # globo + texto + (x), como no tutorial anterior (o anel não sai da tela no zoom)

# ---------- 2: site no Safari; carregamento ----------
grava("t2", tela(L[2]))
J["t2_pontos"] = ret(722, 1675, 826, 1772)
J["t2_url"] = ret(152, 1675, 698, 1772)
J["t2_volta"] = ret(28, 1675, 128, 1772)
J["t2_fazer"] = ret(40, 722, 300, 828)

# ---------- 3: menu do ⋯ (só o menu, sobre o print 2 escurecido) ----------
def ajuste(a, b, reg):
    m = np.zeros(a.shape[:2], bool); m[reg] = True; k = []
    for c in range(3):
        x = a[..., c][m].astype(np.float64); y = b[..., c][m].astype(np.float64)
        k.append(np.linalg.lstsq(np.vstack([x, np.ones_like(x)]).T, y, rcond=None)[0].tolist())
    return k
# alinhamento por feature matching (ORB + RANSAC): o print 3 está deslocado ~(+3, +3,4) px e o 4 ~(−1,5, −3,5) px em relação ao 2
def alinha(dst, src):
    M = np.float32([[1, 0, 0], [0, 1, 0]])
    o = cv2.ORB_create(4000); m = np.zeros(dst.shape[:2], np.uint8); m[110:690, 20:830] = 255
    ka, da = o.detectAndCompute(cv2.cvtColor(dst, cv2.COLOR_BGR2GRAY), m); kb, db = o.detectAndCompute(cv2.cvtColor(src, cv2.COLOR_BGR2GRAY), m)
    ms = sorted(cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True).match(db, da), key=lambda x: x.distance)[:400]
    M, _ = cv2.estimateAffinePartial2D(np.float32([kb[x.queryIdx].pt for x in ms]), np.float32([ka[x.trainIdx].pt for x in ms]), method=cv2.RANSAC, ransacReprojThreshold=2)
    return cv2.warpAffine(src, M, (852, 1846), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE), M
L3, M3 = alinha(L[2], L[3]); L4, M4 = alinha(L[2], L[4])
J["escurecer_menu"] = ajuste(L[2], L3, (slice(110, 700), slice(40, 810)))
J["escurecer_folha"] = ajuste(L[2], L4, (slice(110, 690), slice(40, 810)))
x0, y0, x1, y1 = 404, 1208, 832, 1644
menu = L3[y0:y1, x0:x1]
grava("t3-menu", pequeno(menu), pequeno(arredonda(menu.shape[0], menu.shape[1], 46)))
J["t3_menu"] = ret(x0, y0, x1, y1)
J["t3_compartilhar"] = ret(424, 1220, 812, 1302)

# ---------- 4: folha de compartilhamento (do print 4, sem alinhamento: a folha é dela) ----------
y0 = 702; folha = L[4][y0:].copy()
mf = np.full(folha.shape[:2], 255, np.uint8); r = 64
mf[:r, :] = 0; cv2.rectangle(mf, (r, 0), (folha.shape[1] - r, r), 255, -1)
cv2.circle(mf, (r, r), r, 255, -1, cv2.LINE_AA); cv2.circle(mf, (folha.shape[1] - r - 1, r), r, 255, -1, cv2.LINE_AA)
t = cv2.resize(folha, (TW, round(folha.shape[0] * S)), interpolation=cv2.INTER_AREA)
grava("t4-folha", t, cv2.resize(mf, (TW, t.shape[0]), interpolation=cv2.INTER_AREA))
J["t4_folha_y"] = round(Y(y0), 1)
J["t4_cabecalho_ate"] = round((924 - y0) * S, 1)  # a lista rola abaixo da linha divisória
J["t4_item"] = ret(36, 1450, 816, 1557)

# ---------- 5: Adicionar à Tela de Início (montada em HTML) ----------
c5 = json.load(open(f"{E}/p5-cursor.json"))
a = L[5].copy(); grava("t5", tela(a))
J["t5_cursor"] = ret(c5["x"], c5["y"], c5["x"] + 4, c5["y"] + c5["h"])
J["t5_toggle"] = ret(24, 540, 828, 652)
J["t5_adicionar"] = ret(654, 134, 830, 206)

# ---------- 6: Tela de Início, sem o ícone da pHarma (ele entra com um pulo) ----------
a = L[6].copy(); m = np.zeros(a.shape[:2], np.uint8)
ix0, iy0 = p6(59, 400); ix1, iy1 = p6(199, 540); ic = [round(ix0), round(iy0), round(ix1), round(iy1)]
m[ic[1] - 6:ic[3] + 6, ic[0] - 6:ic[2] + 6] = 255
lx0, ly0 = p6(26, 550); lx1, ly1 = p6(236, 592); lr = [max(0, round(lx0)), round(ly0), round(lx1), round(ly1)]
lab = L[6][lr[1]:lr[3], lr[0]:lr[2]].astype(np.float32).mean(2); lm = (lab > 150).astype(np.uint8) * 255
m[lr[1]:lr[3], lr[0]:lr[2]] |= cv2.dilate(lm, np.ones((7, 7), np.uint8))
grava("t6", tela(cv2.inpaint(a, m, 9, cv2.INPAINT_TELEA)))
icone = L[6][ic[1]:ic[3], ic[0]:ic[2]]
grava("t6-icone", pequeno(icone), pequeno(arredonda(icone.shape[0], icone.shape[1], 34)))
la = np.clip((lab - 90) / 120, 0, 1)
grava("t6-rotulo", pequeno(np.full((*lab.shape, 3), 255, np.uint8)), pequeno((la * 255).astype(np.uint8)))
J["t6_icone"] = ret(*ic); J["t6_rotulo"] = ret(*lr)

# ---------- 7: pHarma Online aberta como app ----------
grava("t7", tela(L[7]))
J["t7_fazer"] = ret(34, 758, 304, 870)
os.makedirs("src/pharma-iphone", exist_ok=True)
json.dump(J, open("src/pharma-iphone/camadas.json", "w"), indent=1)
print("ok", sorted(os.listdir(O)), M3.round(3).tolist(), M4.round(3).tolist())
