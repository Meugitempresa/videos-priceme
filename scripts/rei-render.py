"""O Rei da Fila — montagem completa (vídeo, sem áudio) a partir de edicao/clipes.mp4 (7 clipes em sequência) e das gravações
de tela já borradas. Saída 1080x1920, 24 fps (sem áudio): edicao/rei-video.mp4 + edicao/rei-log.json (caixas dos gráficos,
âncoras de sincronia, para o relatório e a verificação).
Uso: python scripts/rei-render.py [quadros de teste ...]   (com quadros de teste, grava PNGs em edicao/teste/ e não o vídeo)"""
import json, math, os, subprocess, sys
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont

FPS = 24; W, H = 1080, 1920
SAFE = (108, 270, 972, 1536)
AZUL, AZUL_CLARO, MAGENTA = (148, 74, 47), (222, 186, 150), (123, 35, 194)  # BGR: #2F4A94, azul claro, #C2237B
FUNDO_CARTAO = (130, 39, 30)  # BGR do fundo do logo (#1E2782)

# ---------- clipes (tempos no arquivo-fonte, 30 fps) ----------
CLIPES = [  # (início, fim) aparados: início = 1º quadro; fim = ~0,2 s após a última sílaba (ou o fim do clipe)
    (0.000, 6.150), (6.467, 9.100), (9.667, 13.450), (13.667, 20.100), (20.100, 25.100), (25.100, 30.733), (30.733, 37.030)]
DUR = [b - a for a, b in CLIPES]
INI = list(np.cumsum([0] + DUR[:-1]))
T_CARTAO = sum(DUR); DUR_CARTAO = 168 / 30; T_TOTAL = T_CARTAO + DUR_CARTAO  # tela final da cliente (edicao/finalizacao.mp4)
MON = (760, 751, 1063, 1421)  # tela verde do monitor (x0, y0, x1, y1), câmera fixa
MONC = (911.5, 1086.0); FC = (540.0, 960.0)
ANT, COL = (590.0, 685.0), (245.0, 635.0)  # rostos (clipes 04–06)

ease = lambda p: p * p * (3 - 2 * p)
def keys(t, ks):
    """interpola (s, cx, cy) entre chaves (t, s, (cx, cy)) com ease-in-out"""
    if t <= ks[0][0]: return ks[0][1], ks[0][2]
    for (a, sa, ca), (b, sb, cb) in zip(ks, ks[1:]):
        if t <= b:
            p = ease((t - a) / (b - a)) if b > a else 1
            return sa + (sb - sa) * p, (ca[0] + (cb[0] - ca[0]) * p, ca[1] + (cb[1] - ca[1]) * p)
    return ks[-1][1], ks[-1][2]

def camera(k, t):
    if k == 0: return keys(t, [(0.58, 1.0, (565, 760)), (5.9, 1.08, (565, 760))])
    if k == 1: return keys(t, [(1.75, 1.0, (580, 650)), (2.0, 1.06, (580, 650))])
    if k == 2: return keys(t, [(0.3, 1.06, (575, 820)), (1.6, 1.0, (575, 820))])
    if k == 3: return keys(t, [(0.0, 1.0, FC), (0.51, 1.06, FC), (0.91, 1.06, FC), (1.5, 1.6, MONC), (3.85, 1.6, MONC), (4.25, 1.2, MONC),
                               (4.79, 1.2, MONC), (5.19, 1.6, MONC), (6.15, 1.6, MONC), (6.43, 1.0, FC)])
    if k == 4:  # cortes digitais por quem fala (0,1 s antes da fala)
        if t < 0.95 or t >= 3.74: return 1.18, COL
        if 1.42 <= t < 3.6: return 1.18, ANT
        return 1.0, FC
    if k == 5: return keys(t, [(0.76, 1.0, FC), (2.4, 1.12, ANT), (2.9, 1.6, MONC)])
    if k == 6: return keys(t, [(0.4, 1.0, (560, 820)), (6.3, 1.10, (560, 820))])

def matriz(s, c):
    cw, ch = W / s, H / s
    x0 = min(max(c[0] - cw / 2, 0), W - cw); y0 = min(max(c[1] - ch / 2, 0), H - ch)
    return np.float32([[s, 0, -x0 * s], [0, s, -y0 * s]])

# ---------- gravações de tela ----------
def le(p):
    c = cv2.VideoCapture(p); fr = []
    while True:
        ok, f = c.read()
        if not ok: break
        fr.append(f)
    return fr
SIM = le("edicao/simulado-borrada.mp4")        # 684x1352 (2x), 30 fps
FCI = le("edicao/fale_conosco_inicial.mp4")    # 376x674
FIN = le("edicao/finalizado-borrada.mp4")      # 398x684
DUV = le("edicao/duvidas_fale_conosco-borrada.mp4")  # 384x688
def pw(t, pts):
    """mapa linear por partes tempo -> quadro da gravação [(t, q), ...]"""
    if t <= pts[0][0]: return pts[0][1]
    for (a, qa), (b, qb) in zip(pts, pts[1:]):
        if t <= b: return qa + (qb - qa) * ((t - a) / (b - a) if b > a else 1)
    return pts[-1][1]

ANEL_TRIAGEM = (192, 357, 318, 401)  # "1ª triagem farmacêutica" em fale_conosco_inicial (376x674)
def tela(k, t):
    """(imagem da gravação, recorte (x,y,w,h) ou None, desenho extra)"""
    if k == 3:
        if t < 2.2:  # "Eu mando a foto da receita pelo app,"
            q = pw(t, [(0.0, 8), (0.51, 18), (0.5101, 22), (0.91, 37), (1.87, 62), (2.2, 62)])
            return SIM[int(round(q))], None, None
        if t < 3.85:  # "a farmacêutica confere": passos, zoom no bloco, anel em "1ª triagem farmacêutica"
            q = min(len(FCI) - 1, int(round((t - 2.2) * 30)))
            p = ease(min(max((t - 2.2) / 0.3, 0), 1))
            crop = (130 * p, 150 * p, 376 - 130 * p, 674 - 150 * p)
            return FCI[q], crop, ("anel", t - 2.51) if t >= 2.51 else None
        q = pw(t, [(3.85, 20), (4.99, 20), (6.11, 32)])  # linha do tempo completa congelada -> "Valores" em "tela"
        return FIN[int(round(q))], None, None
    if k == 4: return FIN[20], None, None
    if k == 5:  # Fale conosco
        q = pw(t, [(0.0, 40), (2.76, 40), (3.16, 49), (3.161, 68), (3.40, 74), (3.45, 114), (5.10, 389), (5.12, 545), (5.32, 550), (5.633, 560)])
        return DUV[int(round(q))], None, None
    return None, None, None

def screen_canvas(img, crop, extra, w, h):
    """encaixa a gravação na tela do monitor: ajuste pela largura, centralizado, faixas pretas (letterbox)"""
    if crop is not None:
        x, y, cw, ch = [int(round(v)) for v in crop]; sub = img[y:y + ch, x:x + cw]
    else: sub = img; x = y = 0
    s = w / sub.shape[1]; nh = int(round(sub.shape[0] * s))
    r = cv2.resize(sub, (w, nh), interpolation=cv2.INTER_LANCZOS4 if s > 1 else cv2.INTER_AREA)
    if extra and extra[0] == "anel":
        a = anim(extra[1])
        if a > 0:
            x0, y0, x1, y1 = ANEL_TRIAGEM; X0, Y0, X1, Y1 = [(v - o) * s for v, o in ((x0, x), (y0, y), (x1, x), (y1, y))]
            ov = r.copy(); cx, cy = (X0 + X1) / 2, (Y0 + Y1) / 2; e = escala_pop(extra[1])
            hw, hh = (X1 - X0) / 2 * e + 8, (Y1 - Y0) / 2 * e + 8
            cv2.rectangle(ov, (int(cx - hw), int(cy - hh)), (int(cx + hw), int(cy + hh)), MAGENTA, 6, cv2.LINE_AA)
            r = cv2.addWeighted(ov, a, r, 1 - a, 0)
    c = np.zeros((h, w, 3), np.uint8)
    if nh >= h: c[:] = r[(nh - h) // 2:(nh - h) // 2 + h]
    else: c[(h - nh) // 2:(h - nh) // 2 + nh] = r
    c = cv2.GaussianBlur((c.astype(np.float32) * 0.92).astype(np.uint8), (0, 0), 0.3)
    return c

def compoe_monitor(f, k, t):
    img, crop, extra = tela(k, t)
    if img is None: return f
    x0, y0, x1, y1 = MON; d = 12
    X0, Y0, X1, Y1 = x0 - d, y0 - d, x1 + d, y1 + d
    reg = f[Y0:Y1, X0:X1].astype(np.float32)
    b, g, r = reg[..., 0], reg[..., 1], reg[..., 2]
    verde = g - np.maximum(r, b)
    alpha_fg = np.clip(1 - (verde - 25) / 45, 0, 1)  # 1 = primeiro plano (mão, moldura), 0 = tela verde
    # despill nas bordas: tira o verde que sobra
    g2 = np.where(verde > 0, np.maximum(r, b) + np.minimum(verde, 0), g)
    reg2 = np.dstack([b, np.minimum(g, g2 + 4), r])
    canvas = np.zeros_like(reg); sc = screen_canvas(img, crop, extra, x1 - x0, y1 - y0)
    canvas[d:d + (y1 - y0), d:d + (x1 - x0)] = sc
    a = alpha_fg[..., None]
    out = reg2 * a + canvas * (1 - a)
    f = f.copy(); f[Y0:Y1, X0:X1] = np.clip(out, 0, 255).astype(np.uint8)
    return f

# ---------- cor: aproxima cada clipe do clipe 04 (média e desvio em LAB, 50 %) ----------
def stats(fr):
    lab = cv2.cvtColor(fr, cv2.COLOR_BGR2LAB).astype(np.float32).reshape(-1, 3); return lab.mean(0), lab.std(0)
def cor(f, st, alvo, forca=0.5):
    lab = cv2.cvtColor(f, cv2.COLOR_BGR2LAB).astype(np.float32)
    m, s = st; ma, sa = alvo
    nm = m + (ma - m) * forca; ns = s + (sa - s) * forca
    lab = (lab - m) / np.maximum(s, 1e-3) * ns + nm
    return cv2.cvtColor(np.clip(lab, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)

# ---------- gráficos vetoriais ----------
def escala_pop(k):  # 0 -> 100 % em 0,2 s com leve overshoot
    if k <= 0: return 0.0
    p = min(k / 0.2, 1.0); c1, c3 = 1.70158, 2.70158
    return 1 + c3 * (p - 1) ** 3 + c1 * (p - 1) ** 2
def anim(k):  # opacidade: entra, fica 0,8 s, sai em 0,2 s
    if k < 0 or k > 1.2: return 0.0
    return 1.0 if k < 1.0 else 1 - (k - 1.0) / 0.2

def icone(nome, tam=180):
    S = 4; n = tam * S; im = Image.new("RGBA", (n, n), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    L = 6 * S; az, azc, mg = (47, 74, 148, 255), (150, 186, 222, 255), (194, 35, 123, 255)
    d.ellipse((L, L, n - L, n - L), fill=(255, 255, 255, 235), outline=azc, width=L)
    c = n / 2
    if nome == "app":
        r = n * 0.25; d.rounded_rectangle((c - r, c - r, c + r, c + r), radius=r * 0.35, outline=az, width=L)
        a = r * 0.55; b = r * 0.2
        d.polygon([(c - b, c - a), (c + b, c - a), (c + b, c - b), (c + a, c - b), (c + a, c + b), (c + b, c + b), (c + b, c + a),
                   (c - b, c + a), (c - b, c + b), (c - a, c + b), (c - a, c - b), (c - b, c - b)], fill=mg)
    elif nome == "receita":
        w, h = n * 0.36, n * 0.46; x0, y0 = c - w / 2, c - h / 2; dob = w * 0.28
        d.line([(x0, y0), (x0 + w - dob, y0), (x0 + w, y0 + dob), (x0 + w, y0 + h), (x0, y0 + h), (x0, y0)], fill=az, width=L, joint="curve")
        d.line([(x0 + w - dob, y0), (x0 + w - dob, y0 + dob), (x0 + w, y0 + dob)], fill=az, width=L, joint="curve")
        d.line([(x0 + w * 0.2, y0 + h * 0.6), (x0 + w * 0.42, y0 + h * 0.8), (x0 + w * 0.82, y0 + h * 0.36)], fill=mg, width=int(L * 1.2), joint="curve")
    elif nome == "relogio":  # despertador: sinos, pés, 12 marcações, ponteiros em 10h10
        r = n * 0.24; cy = c + n * 0.03
        for sx in (-1, 1):
            bx, by = c + sx * r * 0.78, cy - r * 0.95
            d.chord((bx - r * 0.42, by - r * 0.42, bx + r * 0.42, by + r * 0.42), 180 + (0 if sx < 0 else 0) - 35 * sx, 360 - 35 * sx, fill=az)
            d.line([(c + sx * r * 0.62, cy + r * 0.82), (c + sx * r * 0.85, cy + r * 1.12)], fill=az, width=L)
        d.ellipse((c - r, cy - r, c + r, cy + r), fill=(255, 255, 255, 255), outline=az, width=L)
        for i in range(12):
            a = i * math.pi / 6; r0 = r * (0.62 if i % 3 == 0 else 0.74)
            d.line([(c + math.sin(a) * r0, cy - math.cos(a) * r0), (c + math.sin(a) * r * 0.84, cy - math.cos(a) * r * 0.84)], fill=az, width=int(L * (0.7 if i % 3 == 0 else 0.45)))
        d.line([(c, cy), (c - r * 0.36, cy - r * 0.22)], fill=az, width=int(L * 1.1))
        d.line([(c, cy), (c + r * 0.5, cy - r * 0.34)], fill=mg, width=int(L * 0.9))
        d.ellipse((c - L * 0.9, cy - L * 0.9, c + L * 0.9, cy + L * 0.9), fill=mg)
    elif nome == "fila":
        for i, dx in enumerate((-0.2, 0, 0.2)):
            x = c + dx * n; hr = n * 0.055
            d.ellipse((x - hr, c - n * 0.15 - hr, x + hr, c - n * 0.15 + hr), outline=az, width=int(L * 0.8))
            d.arc((x - n * 0.085, c - n * 0.06, x + n * 0.085, c + n * 0.2), 180, 360, fill=az, width=int(L * 0.8))
            d.line([(x - n * 0.085, c + n * 0.07), (x - n * 0.085, c + n * 0.15)], fill=az, width=int(L * 0.8))
            d.line([(x + n * 0.085, c + n * 0.07), (x + n * 0.085, c + n * 0.15)], fill=az, width=int(L * 0.8))
        d.line([(c - n * 0.3, c + n * 0.27), (c + n * 0.3, c - n * 0.27)], fill=mg, width=int(L * 1.3))
    im = im.resize((tam, tam), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32); return cv2.cvtColor(a[..., :3].astype(np.uint8), cv2.COLOR_RGB2BGR).astype(np.float32), a[..., 3] / 255
ICONES = {k: icone(k) for k in ("receita", "relogio", "fila")}
# (clipe, instante da palavra, ícone, centro na saída) — posições escolhidas fora de rostos, mãos e monitor
GRAF = [(3, 1.23, "receita", (880, 370)), (3, 4.35, "relogio", (880, 370)),
        (4, 0.56, "relogio", (200, 370)), (6, 0.73, "fila", (860, 360))]

def desenha(f, nome, centro, k):
    a = anim(k)
    if a <= 0: return f, None
    e = escala_pop(k); rgb, al = ICONES[nome]; t = max(2, int(round(rgb.shape[0] * e)))
    rgb = cv2.resize(rgb, (t, t), interpolation=cv2.INTER_AREA); al = cv2.resize(al, (t, t), interpolation=cv2.INTER_AREA) * a
    x0, y0 = int(round(centro[0] - t / 2)), int(round(centro[1] - t / 2))
    reg = f[y0:y0 + t, x0:x0 + t].astype(np.float32)
    f[y0:y0 + t, x0:x0 + t] = (reg * (1 - al[..., None]) + rgb * al[..., None]).astype(np.uint8)
    return f, (x0, y0, x0 + t, y0 + t)

# ---------- cartão final ----------
F800 = ImageFont.truetype("edicao/montserrat-800.ttf", 96); F700 = ImageFont.truetype("edicao/montserrat-700.ttf", 56)
LOGO = Image.open("public/lancamento/logo-transparente.png").convert("RGBA")
def texto_img(txt, fonte, cor):
    bb = fonte.getbbox(txt); im = Image.new("RGBA", (bb[2] - bb[0] + 8, bb[3] - bb[1] + 8), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((4 - bb[0], 4 - bb[1]), txt, font=fonte, fill=cor); return im
T_EB = texto_img("EM BREVE", F800, (248, 17, 239, 255)); T_AT = texto_img("@pharmaonlineplus", F700, (255, 255, 255, 255))
FINAL = le("edicao/finalizacao.mp4")
def cartao_video(t):
    return FINAL[min(len(FINAL) - 1, int(t * 30 + 1e-6))].copy(), []
def cartao(t):
    base = Image.new("RGBA", (W, H), (30, 39, 130, 255)); caixas = []
    def cola(im, cx, cy, op, esc):
        nonlocal base
        if op <= 0: return
        w, h = int(im.width * esc), int(im.height * esc); im2 = im.resize((w, h), Image.LANCZOS)
        if op < 1: a = np.asarray(im2).copy(); a[..., 3] = (a[..., 3] * op).astype(np.uint8); im2 = Image.fromarray(a)
        base.alpha_composite(im2, (int(cx - w / 2), int(cy - h / 2))); caixas.append((int(cx - w / 2), int(cy - h / 2), int(cx + w / 2), int(cy + h / 2)))
    lw = 760; logo = LOGO.resize((lw, int(LOGO.height * lw / LOGO.width)), Image.LANCZOS)
    p = ease(min(t / 0.6, 1)); cola(logo, 540, 780, p, 0.92 + 0.08 * p)
    p = ease(min(max((t - 0.8) / 0.4, 0), 1)); cola(T_EB, 540, 1010, p, 0.9 + 0.1 * p)
    p = ease(min(max((t - 1.4) / 0.4, 0), 1)); cola(T_AT, 540, 1160, p, 1.0)
    return cv2.cvtColor(np.asarray(base)[..., :3], cv2.COLOR_RGB2BGR), caixas

# ---------- render ----------
def main():
    teste = [int(a) for a in sys.argv[1:]]
    cap = cv2.VideoCapture("edicao/clipes.mp4"); idx = -1; atual = None
    def quadro(i):
        nonlocal idx, atual
        while idx < i:
            ok, f = cap.read()
            if not ok: break
            idx += 1; atual = f
        return atual
    # estatísticas de cor de cada clipe (quadro do meio)
    c2 = cv2.VideoCapture("edicao/clipes.mp4"); st = []
    for a, b in CLIPES:
        c2.set(cv2.CAP_PROP_POS_FRAMES, int((a + b) / 2 * 30)); ok, f = c2.read(); st.append(stats(f))
    alvo = st[3]
    N = int(round(T_TOTAL * FPS)); log = {"graficos": [], "cartao": [], "clipes": [[a, b, float(INI[i]), DUR[i]] for i, (a, b) in enumerate(CLIPES)]}
    if teste: os.makedirs("edicao/teste", exist_ok=True)
    enc = None if teste else subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS),
                                               "-i", "-", "-c:v", "libx264", "-crf", "12", "-preset", "medium", "-pix_fmt", "yuv420p", "edicao/rei-video.mp4"], stdin=subprocess.PIPE)
    for n in range(N):
        if teste and n not in teste and n < max(teste):
            t = n / FPS
            if t < T_CARTAO:
                k = max(i for i in range(7) if t >= INI[i] - 1e-9); quadro(int(round((CLIPES[k][0] + t - INI[k]) * 30)))
            continue
        if teste and n > max(teste): break
        t = n / FPS
        if t >= T_CARTAO:
            f, cx = cartao_video(t - T_CARTAO)
            if n == int(round((T_CARTAO + 2.0) * FPS)): log["cartao"] = cx
        else:
            k = max(i for i in range(7) if t >= INI[i] - 1e-9); tl = t - INI[k]
            src = quadro(int(round((CLIPES[k][0] + tl) * 30)))
            f = cor(src, st[k], alvo) if k != 3 else src.copy()
            if 3 <= k <= 5: f = compoe_monitor(f, k, tl)
            s, c = camera(k, tl)
            if abs(s - 1) > 1e-4: f = cv2.warpAffine(f, matriz(s, c), (W, H), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REFLECT)
            for kk, tw, nome, cen in GRAF:
                if kk == k:
                    f, bx = desenha(f, nome, cen, tl - tw)
                    if bx and abs(tl - tw - 0.6) < 0.5 / FPS: log["graficos"].append({"clipe": k + 1, "icone": nome, "t_saida": round(t, 3), "caixa": bx})
        if teste: cv2.imwrite(f"edicao/teste/{n:04d}.png", f)
        else: enc.stdin.write(f.tobytes())
    if enc: enc.stdin.close(); enc.wait()
    json.dump(log, open("edicao/rei-log.json", "w"), indent=1)
    print("quadros", N, "duração", round(T_TOTAL, 3))

if __name__ == "__main__": main()
