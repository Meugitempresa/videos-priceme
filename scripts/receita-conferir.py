"""Confere a gravação já borrada: OCR em todos os quadros e procura qualquer preço, "20%", "poucos minutos",
nome do ativo ou "Elen Gomes". Lista os quadros com problema (vazio = tudo certo). Conta também os "R$" visíveis.
Uso: python scripts/receita-conferir.py <borrada.mp4>"""
import os, re, sys
os.environ.setdefault("OMP_THREAD_LIMIT", "1")
from concurrent.futures import ProcessPoolExecutor
import cv2, pytesseract

PROIBIDO = re.compile(os.environ.get("PROIBIDO", r"\d+[,.]\d{2}|20\s*%|poucos|minutos|VITAMIN|ASC[ÓO]RB|ÁCIDO|ACIDO|Elen|Gomes|002"), re.I)

def ver(args):
    n, f = args
    g = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY)  # a borrada já está em 2x
    d = pytesseract.image_to_data(g, lang="por", config="--psm 11", output_type=pytesseract.Output.DICT)
    ws = [w.strip() for w, c in zip(d["text"], d["conf"]) if w.strip() and float(c) > 10]
    return n, [w for w in ws if PROIBIDO.search(w)], sum(1 for w in ws if re.search(r"R\$|RS", w))

if __name__ == "__main__":
    cap = cv2.VideoCapture(sys.argv[1]); fr = []
    while True:
        ok, f = cap.read()
        if not ok: break
        fr.append((len(fr), f))
    with ProcessPoolExecutor(4) as ex: res = list(ex.map(ver, fr, chunksize=4))
    ruins = [(n, b) for n, b, _ in res if b]
    print("quadros:", len(fr), "| com algo legível:", len(ruins), "| total de 'R$' lidos:", sum(r for _, _, r in res))
    from collections import Counter
    print("lidos:", Counter(w for _, b in ruins for w in b).most_common(20))
    for n, b in ruins[:60]: print(n, b)
