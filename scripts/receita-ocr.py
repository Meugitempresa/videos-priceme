"""OCR quadro a quadro de uma gravação de tela (tesseract por, imagem ampliada 2x; rodar com OMP_THREAD_LIMIT=1) -> palavras com caixa.
Uso: python scripts/receita-ocr.py <gravacao.mp4> <saida.json>"""
import json, os, sys
os.environ.setdefault("OMP_THREAD_LIMIT", "1")
from concurrent.futures import ProcessPoolExecutor
import cv2, numpy as np, pytesseract

def ocr(args):
    n, f = args
    g = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY)
    big = cv2.resize(g, None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC)
    out = []
    d = pytesseract.image_to_data(big, lang="por", config="--psm 11", output_type=pytesseract.Output.DICT)
    for i, w in enumerate(d["text"]):
        w = w.strip()
        if w and float(d["conf"][i]) > 10:
            out.append({"w": w, "x": d["left"][i] / 2, "y": d["top"][i] / 2, "W": d["width"][i] / 2, "H": d["height"][i] / 2})
    return n, out

if __name__ == "__main__":
    cap = cv2.VideoCapture(sys.argv[1]); fr = []
    while True:
        ok, f = cap.read()
        if not ok: break
        fr.append((len(fr), f))
    with ProcessPoolExecutor(4) as ex: res = dict(ex.map(ocr, fr, chunksize=4))
    json.dump([res[i] for i in range(len(fr))], open(sys.argv[2], "w"), ensure_ascii=False)
    print(len(fr), "quadros")
