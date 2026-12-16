"""Vídeo 3, fala 3: recorta a xícara (com pires e braço) quadro a quadro com rembg (u2net, local) para que ela fique
NA FRENTE da air fryer, que é posta atrás, sobre a mesa, à esquerda (para onde a xícara aponta).
Saída: public/lancamento/v3xicara/NNNN.png (RGBA, só a xícara; o resto transparente).
Uso: U2NET_HOME=... python scripts/lancamento-v3-xicara.py <pasta_quadros> <q0> <q1>"""
import sys
import numpy as np, cv2
from PIL import Image
from rembg import new_session, remove
D, q0, q1 = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
s = new_session("u2net")
for n in range(q0, q1 + 1):
    im = Image.open(f"{D}/{n + 1:04d}.png").convert("RGB")
    m = np.asarray(remove(im, session=s, only_mask=True)).astype(np.float32) / 255
    m = cv2.GaussianBlur(m, (0, 0), 0.8)
    rgba = np.dstack([np.asarray(im), (m * 255).astype(np.uint8)])
    Image.fromarray(rgba, "RGBA").save(f"public/lancamento/v3xicara/{n:04d}.png", compress_level=3)
print("ok", q1 - q0 + 1)
