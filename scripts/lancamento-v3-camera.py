"""Vídeos 3 e 5 (parâmetros abaixo pelo nome do arquivo de saída). Vídeo 3: movimentos de câmera "embutidos" na base (v3-base.mp4 -> v3-base-cam.mp4).
- fala 3 (quadros 272–416): panorâmica para a esquerda: a imagem desliza dx para a direita (ease 10,75–11,45 s);
  a faixa nova à esquerda continua a cena pela borda (replicação da borda) e recebe o mesmo desfoque de fundo.
  A air fryer (Remotion) fica sobre essa faixa.
- fala 6 (quadros 658–802): a câmera recua para 0,78 (origem no canto direito, altura da mesa), bordas idem.
Uso: python scripts/lancamento-v3-camera.py <v3-base.mp4> <saida.mp4>"""
import subprocess, sys
import cv2, numpy as np

src, out = sys.argv[1:3]; W, H = 1080, 1920; FPS = 30; DX = 400
V5 = 'v5' in out  # vídeo 5: só o recuo, a partir de 20,3 s (quadro 609), origem no canto direito, altura da mesa
ez = lambda p: p * p * (3 - 2 * p)
cl = lambda v: min(max(v, 0.0), 1.0)
cap = cv2.VideoCapture(src)
enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", "30", "-i", "-",
                        "-c:v", "libx264", "-crf", "12", "-preset", "slow", "-pix_fmt", "yuv420p", out], stdin=subprocess.PIPE)
n = 0
while True:
    ok, f = cap.read()
    if not ok: break
    t = n / FPS
    A = None
    if not V5 and 272 <= n <= 416:
        dx = DX * ez(cl((t - 10.75) / 0.7))
        if dx > 0.5: A = np.float32([[1, 0, dx], [0, 1, 0]])
    elif n >= (609 if V5 else 658):
        s = 1 - 0.22 * ez(cl((t - (20.3 if V5 else 21.98)) / 0.62))
        if s < 0.999: A = np.float32([[s, 0, (1 - s) * 1080], [0, s, (1 - s) * 1200]])
    if A is not None:
        g = cv2.warpAffine(f, A, (W, H), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE)
        dentro = cv2.warpAffine(np.ones((H, W), np.float32), A, (W, H), flags=cv2.INTER_LINEAR, borderValue=0)
        dentro = cv2.GaussianBlur(cv2.erode(dentro, np.ones((25, 25), np.uint8)), (0, 0), 22)[..., None]
        fundo = cv2.GaussianBlur(cv2.GaussianBlur(g, (0, 0), 40), (0, 0), 30)
        f = (g * dentro + fundo * (1 - dentro)).astype(np.uint8)
    enc.stdin.write(f.tobytes()); n += 1
enc.stdin.close(); enc.wait(); print(out, n)
