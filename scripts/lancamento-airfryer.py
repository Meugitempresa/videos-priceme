"""Air fryer Philco PAF40A (fotos enviadas pela cliente): recorte do fundo branco com rembg (u2net, local),
descontaminação das bordas (tira o branco do fundo misturado nas bordas, sem halo) e corte justo.
O produto não é alterado: só o fundo sai.
Uso: python scripts/lancamento-airfryer.py <foto.png> <mascara_rembg.png> <saida.png>"""
import sys
import numpy as np, cv2
from PIL import Image

foto, masc, out = sys.argv[1:4]
c = np.asarray(Image.open(foto).convert("RGB")).astype(float)
a = np.asarray(Image.open(masc).convert("RGBA"))[..., 3].astype(float) / 255
a = cv2.erode((a * 255).astype(np.uint8), np.ones((2, 2), np.uint8)).astype(float) / 255  # 1 px para dentro
a = cv2.GaussianBlur(a, (0, 0), 0.6)
a[a < 0.04] = 0
fundo = np.array([255.0, 255.0, 255.0])
k = np.maximum(a[..., None], 0.05)
limpa = np.clip((c - fundo * (1 - a[..., None])) / k, 0, 255)  # remove o branco misturado nas bordas
cor = np.where(a[..., None] > 0.98, c, limpa)
ys, xs = np.nonzero(a > 0.04); m = 4
y0, y1, x0, x1 = max(0, ys.min() - m), ys.max() + m + 1, max(0, xs.min() - m), xs.max() + m + 1
rgba = np.dstack([cor, a * 255]).astype(np.uint8)[y0:y1, x0:x1]
Image.fromarray(rgba, "RGBA").save(out); print(out, rgba.shape[1], "x", rgba.shape[0])
