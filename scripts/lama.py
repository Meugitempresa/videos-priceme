"""Preenchimento/expansão de imagem com o modelo LaMa (big-lama, TorchScript, roda local na CPU).
lama_fill(img_bgr, mask) -> img_bgr  (mask: 255 = área a criar). Processa em resolução reduzida
(lado maior <= max_lado, múltiplo de 8) e devolve no tamanho original; fora da máscara mantém a imagem."""
import os
import cv2, numpy as np, torch
from torch.jit._serialization import load as _jit_load

_M = None
def _modelo():
    global _M
    if _M is None:
        _M = _jit_load(os.environ.get("LAMA_PT", "big-lama.pt"), map_location="cpu"); _M.eval()
    return _M

def lama_fill(img, mask, max_lado=1280):
    H, W = img.shape[:2]; s = min(1.0, max_lado / max(H, W))
    w, h = int(W * s) // 8 * 8, int(H * s) // 8 * 8
    im = cv2.resize(img, (w, h), interpolation=cv2.INTER_AREA)
    mk = (cv2.resize(mask, (w, h), interpolation=cv2.INTER_NEAREST) > 127).astype(np.float32)
    x = torch.from_numpy(cv2.cvtColor(im, cv2.COLOR_BGR2RGB).transpose(2, 0, 1)[None].astype(np.float32) / 255)
    m = torch.from_numpy(mk[None, None])
    with torch.inference_mode():
        y = _modelo()(x, m)[0].permute(1, 2, 0).numpy()
    y = cv2.cvtColor(np.clip(y * 255, 0, 255).astype(np.uint8), cv2.COLOR_RGB2BGR)
    y = cv2.resize(y, (W, H), interpolation=cv2.INTER_LANCZOS4)
    a = (mask > 127)[..., None]
    return np.where(a, y, img)

def expandir(img, s_final, O, passos=6, max_lado=1600):
    """'expande' a imagem para fora (como reduzir a câmera): reduz em passos pequenos ao redor do ponto O e,
    a cada passo, o LaMa cria só a faixa nova, usando a anterior como contexto (faixas finas ficam nítidas)."""
    H, W = img.shape[:2]; atual = img.copy(); s_ac = 1.0
    for k in range(1, passos + 1):
        s = 1 - (1 - s_final) * k / passos; r = s / s_ac
        A = np.float32([[r, 0, (1 - r) * O[0]], [0, r, (1 - r) * O[1]]])
        c = cv2.warpAffine(atual, A, (W, H), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE)
        dentro = cv2.warpAffine(np.full((H, W), 255, np.uint8), A, (W, H), flags=cv2.INTER_NEAREST, borderValue=0)
        mask = 255 - cv2.erode(dentro, np.ones((7, 7), np.uint8))
        atual = lama_fill(c, mask, max_lado); s_ac = s
    return atual
