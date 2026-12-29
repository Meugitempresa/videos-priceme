# O Rei da Fila — relatório prévio (parado antes de renderizar)

Motivo da parada: várias âncoras de fala divergem mais de 0,3 s das janelas planejadas (regra c).

## Arquivos
- Clipes: vieram num único arquivo, `Design sem nome (11).mp4` (1080×1920, 9:16, 30 fps, 37,16 s). Cortes detectados (scdet):
  6,47 / 9,67 / 13,67 / 20,10 / 25,10 / 30,73 s → 7 clipes na ordem 01–07 esperada (conferido pela imagem).
- Gravações: `gravaçao_simulado.mp4` (342×676, 18,9 s; igual à já usada antes), `fale_concosco_inicial.mp4` (376×674, 5,7 s),
  `finalizado.mp4` (398×684, 2,4 s), `DUVIDAS_FALE_CONOCSCO.mp4` (384×688, 22,3 s). Nenhuma gravação nova de envio, "Enviado",
  "Primeira triagem" ou resposta do chatbot.
- Faltando: `logo.png` (há no projeto o logo pHarma Online já recortado que usei nos vídeos anteriores) e `narracao_final.wav`.
- Ferramentas: ffmpeg, python3, numpy, OpenCV instalados. Transcrição por palavra com Parakeet v3 (local); faster-whisper não roda aqui (Hugging Face bloqueado).
- Monitor verde (clipes 04–06): detectado, câmera fixa (variação ≤ 1 px), retângulo x 760–1063, y 751–1421 (303×670, proporção 9:19,9).

## Falas detectadas × planejadas (tempos relativos ao início de cada clipe)
| Clipe | Duração real (pedida) | Fala detectada | Planejado | Divergência |
|---|---|---|---|---|
| 01 | 6,47 s (5) | "Foram 17 anos de fila de WhatsApp. Hoje eu me despeço." 0,48–5,9 | 0,4–4,4 | fim +1,5 s |
| 02 | 3,20 s (3) | "Chefe, não vá!" 0,81–2,5 ("vá" 2,19) | 0,2–1,7 | +0,6 / +0,8 s |
| 03 | 4,00 s (4) | "É que agora tem o aplicativo da Farma Online." 0,17–3,6 ("aplicativo" 1,77) | 0,4–3,5 | ok |
| 04 | 6,43 s (8) | "Eu mando a foto da receita pelo app, a farmacêutica confere e em minutos o orçamento chega na minha tela." 0,17–6,35 | 0,1–7,6 | ver abaixo |
| 05 | 5,00 s (7) | Colega "Em minutos?" 0,14–0,95 · Seu Antônio "Em minutos, tudo pelo aplicativo." 1,42–3,6 · Colega "E se eu tiver dúvidas?" 3,84–4,9 | 0,2–1,4 · 1,8–4,2 · 4,6–6,6 | até −1,7 s |
| 06 | 5,63 s (6,5) | "Calma!" 0,66 · "Precisou de atendimento?" 1,54–2,75 · "Use o Fale Conosco do chatbot do próprio app da Farma Online." 2,76–5,62 | 0,2 · 0,9–2,2 · 2,2–6,0 | +0,5 s; termina colado no fim do clipe |
| 07 | 6,43 s (7) | "Fila" 0,63 · "só de lembrança." 1,27–2,1 · slogan 2,55–6,1 | 0,4–1,0 · 1,0–2,2 · 2,9–6,4 | ~−0,35 s |

Âncoras do clipe 04 (real × planejado): "mando" 0,41 (—), "foto" 0,81 (~1,0), "app" 1,77 (2,9), "farmacêutica" 2,41 (3,2–4,6),
"confere" 3,21, "minutos" 4,25, "orçamento" 4,89 (5,9), "tela" 6,01 (7,6).
Clipe 06: "Fale" 3,06, "chatbot" 3,94, "app" 4,82, "Farma Online" 5,22–5,6.

## Outros pontos
- Não existe tela "Enviado" de confirmação de envio nas gravações: em "app" mostro o último quadro do trecho "Tirar foto" de `gravaçao_simulado.mp4`.
- `finalizado.mp4` mostra preços (R$ 61,80) e endereço/CEP de retirada: vou borrar os números e o endereço.
- `DUVIDAS_FALE_CONOCSCO.mp4` mostra "Elen Gomes - 002" nos primeiros ~2 s: a gravação começa depois do toque em "Fale", sem o nome.
- Texto falado no clipe 07: "Fila só de lembrança." (sem pausa de pergunta perceptível).
