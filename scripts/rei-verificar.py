"""O Rei da Fila — verificações: folha de contato das âncoras, área segura dos gráficos, nível nos cortes,
verde residual no monitor. Uso: python scripts/rei-verificar.py"""
import json, subprocess, unicodedata
sem_acento = lambda x: unicodedata.normalize("NFKD", x).encode("ascii", "ignore").decode()
import cv2, numpy as np, soundfile as sf
INI = [0, 6.15, 8.783, 12.567, 19.0, 24.0, 29.633]
ANC = [("c03 'aplicativo' (sem ícone)", 2, 1.87 + 0.3), ("c04 'mando' - toque Fazer orçamento", 3, 0.51), ("c04 'receita' - ícone", 3, 1.23 + 0.3),
       ("c04 'foto' - toque Tirar foto", 3, 0.91), ("c04 'app' - envio (último quadro)", 3, 1.87), ("c04 'farmacêutica' - anel 1ª triagem", 3, 2.51 + 0.25),
       ("c04 'minutos' - relógio", 3, 4.35 + 0.3), ("c04 'orçamento' - notificação", 3, 4.99), ("c04 'tela' - Valores", 3, 6.11),
       ("c05 'minutos?' - Colega + relógio", 4, 0.56 + 0.3), ("c05 Seu Antônio", 4, 2.2), ("c05 'dúvidas?' - Colega", 4, 4.3),
       ("c06 'Precisou de atendimento' - punch-in", 5, 2.2), ("c06 'Fale' - toque", 5, 3.12), ("c06 'app' - digitação completa", 5, 5.08),
       ("c06 'Farma Online' - Enviar", 5, 5.4), ("c07 'Fila' - ícone", 6, 0.73 + 0.3), ("c07 joinha", 6, 2.45), ("tela final da cliente", None, 35.93 + 3.0)]
cap = cv2.VideoCapture("saida/o_rei_da_fila_final.mp4"); fr = {}
alvos = {round((INI[k] + t if k is not None else t) * 24): nome for nome, k, t in ANC}
n = 0
while True:
    ok, f = cap.read()
    if not ok: break
    if n in alvos: fr[n] = f
    n += 1
tiles = []
for q in sorted(alvos):
    im = cv2.resize(fr[q], (270, 480)); cv2.rectangle(im, (0, 440), (270, 480), (0, 0, 0), -1)
    cv2.putText(im, f"{q/24:.2f}s", (4, 458), 0, 0.5, (255, 255, 255), 1, cv2.LINE_AA)
    cv2.putText(im, sem_acento(alvos[q])[:38], (4, 475), 0, 0.36, (0, 255, 255), 1, cv2.LINE_AA); tiles.append(im)
while len(tiles) % 7: tiles.append(np.zeros_like(tiles[0]))
rows = [np.hstack(tiles[i:i + 7]) for i in range(0, len(tiles), 7)]
cv2.imwrite("saida/folha_de_contato.png", np.vstack(rows))
log = json.load(open("edicao/rei-log.json")); res = {"graficos": [], "cartao_ok": True}
for g in log["graficos"]:
    x0, y0, x1, y1 = g["caixa"]; ok = x0 >= 108 and y0 >= 270 and x1 <= 972 and y1 <= 1536; res["graficos"].append({**g, "dentro_area_segura": ok})
for x0, y0, x1, y1 in log["cartao"]: res["cartao_ok"] &= x0 >= 108 and y0 >= 270 and x1 <= 972 and y1 <= 1536
a, sr = sf.read("edicao/rei-audio.wav"); a = a.mean(1) if a.ndim > 1 else a
res["corte_db"] = {f"{t:.3f}": round(float(20 * np.log10(np.sqrt(np.mean(a[int((t - 0.03) * sr):int((t + 0.03) * sr)] ** 2)) + 1e-9)), 1) for t in INI[1:] + [35.93]}
json.dump(res, open("edicao/rei-verificacao.json", "w"), indent=1, ensure_ascii=False); print(json.dumps(res, ensure_ascii=False, indent=1))
