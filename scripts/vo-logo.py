"""Logo pHarma Online com fundo transparente, a partir do PNG enviado (fundo azul-marinho #1E2782 liso).
Alfa pela distância de cor ao fundo (bordas antisserrilhadas preservadas), cor "despremultiplicada";
recorta só o fundo liso em volta da arte (letras, cores e proporções intactas). A borda clara do arquivo fica de fora.
Uso: python scripts/vo-logo.py public/pharma/logo-pharmaonline.png public/vo/logo-transparente.png"""
import sys
import numpy as np
from PIL import Image

im = np.asarray(Image.open(sys.argv[1]).convert("RGB")).astype(float)
bg = np.array([0x1E, 0x27, 0x82], float)
d = np.sqrt(((im - bg) ** 2).sum(2))
a = np.clip((d - 18) / 90, 0, 1)
a[:8] = a[-8:] = 0; a[:, :8] = a[:, -8:] = 0  # moldura clara do arquivo
cor = np.where(a[..., None] > 0.01, (im - bg * (1 - a[..., None])) / np.maximum(a[..., None], 0.01), 0)
cor = np.clip(cor, 0, 255)
ys, xs = np.where(a > 0.05); m = 6
y0, y1, x0, x1 = ys.min() - m, ys.max() + m, xs.min() - m, xs.max() + m
out = np.dstack([cor, a * 255]).astype(np.uint8)[y0:y1 + 1, x0:x1 + 1]
Image.fromarray(out, "RGBA").save(sys.argv[2])
print("arte", x1 - x0 + 1, "x", y1 - y0 + 1)
