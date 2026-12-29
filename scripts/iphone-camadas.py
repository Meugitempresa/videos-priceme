"""Tutorial de instalação no iPhone: prepara as camadas a partir dos 7 prints (edicao/iphone/print1..7.png).
Tela do celular igual à da referência: 720×1520. Escala única s = 720/852; corte de 20 px em cima (o que sobra acima da
hora) e embaixo (abaixo da barrinha de início): Y = y·s − 20. Barra de status e barrinha de início são apagadas de cada
print e redesenhadas iguais em todas as telas (camadas barra-preta/barra-branca, a partir do print 1).
Saída: public/iphone/*.png + src/instalacao-iphone/camadas.json (coordenadas já na tela 720×1520).
Uso: python scripts/iphone-camadas.py"""
import json, os
import cv2, numpy as np

E = "edicao/iphone"; O = "public/iphone"; os.makedirs(O, exist_ok=True)
S = 720 / 852; CY = 20; TW, TH = 720, 1520
def ler(i):
    a = cv2.imread(f"{E}/print{i}.png")
    if a.shape[:2] != (1846, 852): a = cv2.resize(a, (852, 1846), interpolation=cv2.INTER_LANCZOS4)  # print 2 veio 853×1844
    return a
P = {i: ler(i) for i in range(1, 8)}
def X(x): return x * S
def Y(y): return y * S - CY
def ret(x0, y0, x1, y1): return [round(X(x0), 1), round(Y(y0), 1), round((x1 - x0) * S, 1), round((y1 - y0) * S, 1)]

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
    """apaga hora, sinal, Wi-Fi, bateria, Dynamic Island (y < 100) e a barrinha de início (y > 1800)"""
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

L = {k: limpa_barras(cantos(P[k])) for k in P}
J = {}
# ---------- barra de status única (geometria do print 1), em preto e em branco ----------
b = P[1][0:104].astype(np.float32); g = b.mean(2)
al = np.clip((235 - g) / 200, 0, 1); al[:, 270:590] = 0
al = cv2.resize(al, (TW, round(104 * S)), interpolation=cv2.INTER_AREA)
z = np.zeros_like(al)
grava("barra-preta", np.dstack([z, z, z]).astype(np.uint8), (al * 255).astype(np.uint8))
grava("barra-branca", np.full((*al.shape, 3), 255, np.uint8), (al * 255).astype(np.uint8))
# a barra fica na posição original (sem o corte de 20 px): ilha com topo em ~19 px, como no iPhone
ys, xs = np.where(P[1][:110, 270:590].max(2) < 40)
J["ilha"] = [round((xs.min() + 270) * S, 1), round(ys.min() * S, 1), round((xs.max() - xs.min()) * S, 1), round((ys.max() - ys.min()) * S, 1)]
J["barra"] = {"y": 0, "h": al.shape[0]}
ys, xs = np.where(P[1][1800:1840, 200:650].max(2) < 60)
J["inicio"] = {"w": round((xs.max() - xs.min()) * S, 1), "h": round((ys.max() - ys.min() + 1) * S, 1)}

# ---------- 1: Safari com busca ----------
a = L[1].copy()
campo = a[1198, 450].copy()
a[1168:1228, 108:390] = campo          # texto "priceme.com.br" e cursor
a[1172:1226, 580:632] = campo          # botão (x), que só aparece quando há texto
sug = L[1][140:338, 18:836].copy()
a[140:338, 18:836] = a[560, 400]       # sugestão, que aparece só no fim da digitação
grava("t1", tela(a))
grava("t1-x", tela(L[1])[Y(1172):Y(1226), int(X(580)):int(X(632))] if False else cv2.resize(L[1][1172:1226, 580:632], None, fx=S, fy=S, interpolation=cv2.INTER_AREA))
J["t1_x"] = ret(580, 1172, 632, 1226)
grava("t1-sugestao", cv2.resize(sug, None, fx=S, fy=S, interpolation=cv2.INTER_AREA))
J["t1_sugestao"] = ret(18, 140, 836, 338)
J["t1_texto"] = {"x": round(X(119), 1), "base": round(Y(1210), 1), "tam": round(33.2 * S, 2), "cor": "#000000", "cursor": "#0A7AFF",
                 "cy": round(Y(1199), 1), "ch": round(46 * S, 1)}
J["t1_ir"] = ret(648, 1614, 842, 1704)
teclas = {}
for linha, y0, y1, xs in ((1, 1276, 1366, "qwertyuiop"), (2, 1389, 1479, "asdfghjkl"), (3, 1501, 1592, "zxcvbnm")):
    cxs = {1: [42 + 85.1 * i for i in range(10)], 2: [85 + 85.1 * i for i in range(9)], 3: [170 + 85.1 * i for i in range(7)]}[linha]
    for ch, cx in zip(xs, cxs):
        teclas[ch] = ret(cx - 36, y0, cx + 36, y1)
J["teclas"] = teclas
J["t1_campo"] = ret(28, 1152, 648, 1244)

# ---------- 2: site no Safari; carregamento ----------
grava("t2", tela(L[2]))
J["t2_pontos"] = ret(720, 1652, 832, 1758)
J["t2_url"] = ret(158, 1652, 694, 1758)
# barra inferior do Safari sobre a página em branco (carregamento): só as pílulas, recortadas do print 2
J["t2_barra"] = ret(18, 1640, 836, 1770)

# ---------- 3: menu do ⋯ (só o menu, sobre o print 2 escurecido) ----------
def ajuste(a, b, reg):
    m = np.zeros(a.shape[:2], bool); m[reg] = True; k = []
    for c in range(3):
        x = a[..., c][m].astype(np.float64); y = b[..., c][m].astype(np.float64)
        k.append(np.linalg.lstsq(np.vstack([x, np.ones_like(x)]).T, y, rcond=None)[0].tolist())
    return k
J["escurecer_menu"] = ajuste(L[2], L[3], (slice(110, 520), slice(40, 810)))
J["escurecer_folha"] = ajuste(L[2], L[4], (slice(110, 520), slice(40, 810)))
x0, y0, x1, y1 = 398, 1270, 836, 1678
menu = L[3][y0:y1, x0:x1]; mm = np.zeros(menu.shape[:2], np.uint8); cv2.rectangle(mm, (0, 0), (menu.shape[1] - 1, menu.shape[0] - 1), 255, -1)
rr = 46; mm[:] = 0; cv2.rectangle(mm, (rr, 0), (menu.shape[1] - rr, menu.shape[0]), 255, -1); cv2.rectangle(mm, (0, rr), (menu.shape[1], menu.shape[0] - rr), 255, -1)
for cx, cy in ((rr, rr), (menu.shape[1] - rr - 1, rr), (rr, menu.shape[0] - rr - 1), (menu.shape[1] - rr - 1, menu.shape[0] - rr - 1)): cv2.circle(mm, (cx, cy), rr, 255, -1, cv2.LINE_AA)
grava("t3-menu", cv2.resize(menu, None, fx=S, fy=S, interpolation=cv2.INTER_AREA), cv2.resize(mm, None, fx=S, fy=S, interpolation=cv2.INTER_AREA))
J["t3_menu"] = ret(x0, y0 + 3.7, x1, y1 + 3.7)  # +3,7 px: posição do menu no print 2 (alinhamento por feature matching)
J["t3_compartilhar"] = ret(414, 1284, 820, 1362)

# ---------- 4: folha de compartilhamento ----------
y0 = 562; folha = L[4][y0:].copy()
# item "Adicionar à Tela de Início" sem o destaque: fundo do item "Buscar na Página" + texto e ícone do item destacado
fundo = L[4][1450, 400].astype(np.float32)
sem = folha.copy().astype(np.float32); sem[1312 - y0:1442 - y0, 26:826] = fundo
busca = L[4][1203:1307, 26:826].astype(np.float32); cy = 1376 - 52
limpo = busca.copy(); escuro = (busca.mean(2) < 215); limpo[escuro] = busca[52, 400]
busca = cv2.GaussianBlur(limpo, (0, 0), 0.6)
sem[cy - y0:cy - y0 + 104, 26:826] = busca
txt = L[4][1330:1424, 50:800].astype(np.float32); al_t = np.clip((185 - txt.mean(2)) / 140, 0, 1)[..., None]
alvo = sem[1330 - y0:1424 - y0, 50:800]; sem[1330 - y0:1424 - y0, 50:800] = alvo * (1 - al_t) + txt * al_t
# o texto do item "Buscar" copiado junto vira fundo: apaga-o antes de colar o texto certo
sem = sem.astype(np.uint8)
mf = np.full(folha.shape[:2], 255, np.uint8); r = 64
mf[:r, :] = 0; cv2.rectangle(mf, (r, 0), (folha.shape[1] - r, r), 255, -1)
cv2.circle(mf, (r, r), r, 255, -1, cv2.LINE_AA); cv2.circle(mf, (folha.shape[1] - r - 1, r), r, 255, -1, cv2.LINE_AA)
for nome, img in (("t4-folha", folha), ("t4-folha-normal", sem)):
    t = cv2.resize(img, (TW, round(img.shape[0] * S)), interpolation=cv2.INTER_AREA)
    grava(nome, t, cv2.resize(mf, (TW, t.shape[0]), interpolation=cv2.INTER_AREA))
J["t4_folha_y"] = round(Y(y0), 1)
J["t4_cabecalho_ate"] = round((780 - y0) * S, 1)  # a lista rola abaixo desta linha (dentro da folha)
J["t4_item"] = ret(34, 1320, 818, 1432)

# ---------- 5: Adicionar à Tela de Início (modal) ----------
a = L[5].copy(); a[312:372, 380:392] = a[340, 600]  # cursor apagado; volta a piscar na animação
grava("t5", tela(a))
J["t5_cursor"] = ret(382, 316, 388, 368)
J["t5_toggle"] = ret(24, 540, 828, 652)
J["t5_adicionar"] = ret(654, 134, 830, 206)

# ---------- 6: Tela de Início, sem o ícone da PriceMe (ele entra com um pulo) ----------
a = L[6].copy(); m = np.zeros(a.shape[:2], np.uint8)
ic = (343, 413, 509, 579); m[ic[1] - 6:ic[3] + 6, ic[0] - 6:ic[2] + 6] = 255
lab = L[6][588:628, 360:494].astype(np.float32).mean(2); lm = (lab > 150).astype(np.uint8) * 255
m[588:628, 360:494] |= cv2.dilate(lm, np.ones((7, 7), np.uint8))
grava("t6", tela(cv2.inpaint(a, m, 9, cv2.INPAINT_TELEA)))
icone = L[6][ic[1]:ic[3], ic[0]:ic[2]]; mi = np.zeros(icone.shape[:2], np.uint8); rr = 38
cv2.rectangle(mi, (rr, 0), (icone.shape[1] - rr, icone.shape[0]), 255, -1); cv2.rectangle(mi, (0, rr), (icone.shape[1], icone.shape[0] - rr), 255, -1)
for cx, cy in ((rr, rr), (icone.shape[1] - rr - 1, rr), (rr, icone.shape[0] - rr - 1), (icone.shape[1] - rr - 1, icone.shape[0] - rr - 1)): cv2.circle(mi, (cx, cy), rr, 255, -1, cv2.LINE_AA)
grava("t6-icone", cv2.resize(icone, None, fx=S, fy=S, interpolation=cv2.INTER_AREA), cv2.resize(mi, None, fx=S, fy=S, interpolation=cv2.INTER_AREA))
la = np.clip((lab - 90) / 120, 0, 1)
grava("t6-rotulo", np.full((*lab.shape, 3), 255, np.uint8)[:, :] if False else cv2.resize(np.full((*lab.shape, 3), 255, np.uint8), None, fx=S, fy=S, interpolation=cv2.INTER_AREA),
      cv2.resize((la * 255).astype(np.uint8), None, fx=S, fy=S, interpolation=cv2.INTER_AREA))
J["t6_icone"] = ret(*ic); J["t6_rotulo"] = ret(360, 588, 494, 628)

# ---------- 7: PriceMe aberta como app ----------
grava("t7", tela(L[7]))
J["t7_cartao"] = ret(22, 572, 830, 1702)
J["claras"] = {"t1": True, "t2": False, "t3": False, "t4": False, "t5": True, "t6": False, "t7": False}
os.makedirs("src/instalacao-iphone", exist_ok=True)
json.dump(J, open("src/instalacao-iphone/camadas.json", "w"), indent=1)
print("ok", sorted(os.listdir(O)))
