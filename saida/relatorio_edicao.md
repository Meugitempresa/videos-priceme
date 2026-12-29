# O Rei da Fila — relatório de edição

Saída: `saida/o_rei_da_fila_final.mp4` — 1080×1920, 24 fps, H.264 High yuv420p CRF 17 (+faststart), AAC 48 kHz 192 kbps estéreo,
**41,92 s**, **−14,2 LUFS** integrado, pico **−1,4 dBTP**. Folha de contato: `saida/folha_de_contato.png`.
Scripts: `scripts/rei-render.py` (imagem), `scripts/rei-audio.py` (som), `scripts/rei-borrar.py` (dados nas gravações), `scripts/rei-verificar.py`.

## Cortes (tempos no arquivo-fonte `Design sem nome (11).mp4` → no vídeo final)
| Clipe | Fonte | Final | Fala (relativa ao clipe) |
|---|---|---|---|
| 01 | 0,000–6,150 | 0,00–6,15 | "Foram 17 anos de fila de WhatsApp. Hoje eu me despeço." 0,58–5,9 |
| 02 | 6,467–9,100 | 6,15–8,78 | "Chefe, não vá!" 0,91–2,4 |
| 03 | 9,667–13,450 | 8,78–12,57 | "É que agora tem o aplicativo da Farma Online." 0,27–3,6 |
| 04 | 13,667–20,100 | 12,57–19,00 | mando 0,51 · foto 0,91 · receita 1,23 · app 1,87 · farmacêutica 2,51 · minutos 4,35 · orçamento 4,99 · tela 6,11 |
| 05 | 20,100–25,100 | 19,00–24,00 | Colega 0,24–0,95 · Seu Antônio 1,52–3,6 · Colega 3,84–4,9 |
| 06 | 25,100–30,733 | 24,00–29,63 | Calma 0,76 · Precisou de atendimento 1,64–2,75 · Fale 3,16 · chatbot 4,04 · app 4,92 · Farma Online 5,32–5,63 |
| 07 | 30,733–37,030 | 29,63–35,93 | Fila 0,73 · só de lembrança 1,37–2,1 · joinha 2,3 · slogan 2,65–6,1 |
| cartão | — | 35,93–41,92 | logo 0,0 · "EM BREVE" 0,8 · @pharmaonlineplus 1,4 |

Tempos por palavra: Parakeet v3 (local; faster-whisper indisponível porque o Hugging Face é bloqueado aqui).
Crossfade de 60 ms em todos os cortes. Nível de áudio no ponto de corte: 6,15 s −47,7 dB · 8,78 s −55,1 dB · 12,57 s −46,3 dB ·
**19,00 s −43,5 dB** · **24,00 s −40,0 dB** · 29,63 s −54,1 dB · 35,93 s −47,6 dB. Os dois marcados ficam acima de −45 dB porque
caem nos limites originais dos clipes 04/05 e 05/06, sobre o burburinho da festa, entre palavras (nenhuma palavra cortada).

## Sincronia (âncora → o que aparece; desvio ≤ 1 quadro, porque o mapa é feito na palavra exata)
- c04 "mando" 0,51 → toque em "Fazer orçamento" (gravaçao_simulado q18) · "foto" 0,91 → toque em "Tirar foto" (q37) ·
  "app" 1,87 → último quadro do "Tirar foto" (não há tela "Enviado" em nenhuma gravação) · "farmacêutica" 2,51 → anel em
  "1ª triagem farmacêutica" (fale_concosco_inicial, zoom no bloco de passos) · "e em minutos" 3,85 → linha do tempo completa
  congelada (finalizado q20) · "orçamento" 4,99 → notificação · "tela" 6,11 → "Valores" (finalizado q32).
- c05: monitor com a linha do tempo concluída congelada; cortes digitais Colega 1,18x (0–0,95) / aberto (0,95–1,42) /
  Seu Antônio 1,18x (1,42–3,6) / aberto (3,6–3,74) / Colega 1,18x (3,74–5,0). Exatamente 3 trechos de fala detectados.
- c06: "Fale" 3,16 → toque na aba "Fale" (DUVIDAS q49) → tela "Fale conosco" · digitação de "COMO ACOMPANHO O ANDAMENTO DO MEU PEDIDO?"
  de 3,45 a 5,10 (completa ao fim de "app") · "Farma Online" 5,32 → "Enviar" e a mensagem na conversa. Não há resposta do chatbot
  na gravação: nenhuma resposta foi criada.

## Zooms (OpenCV, posição em ponto flutuante, Lanczos, ease-in-out; máximo 1,6x)
c01 1,00→1,08 · c02 punch 1,00→1,06 em "não vá" · c03 1,06→1,00 · c04 1,00→1,06, 1,6x no monitor de 0,91 a 3,85, 1,2x, 1,6x em
"orçamento", volta a 1,0 em 6,15–6,43 · c05 cortes 1,18x · c06 1,00→1,12 no rosto, 1,6x no monitor a partir de 2,4 · c07 1,00→1,10.
O plano pedia 1,7x no clipe 04; usei 1,6x (limite da especificação técnica).

## Gráficos (sem texto; caixas em px do quadro final; todos dentro da área segura 108–972 × 270–1536)
app (c03, 11,25 s) [485,1090,665,1270] entre as mãos · receita (c04) [790,280,970,460] · relógio (c04) [790,280,970,460] ·
relógio (c05) [110,280,290,460] · fila com traço (c07) [770,270,950,450] · anel na etapa de triagem: dentro da tela do monitor.
Cartão final: logo, "EM BREVE" e @pharmaonlineplus, todos dentro da área segura. Nenhum outro texto adicionado.

## Monitor
Tela verde detectada (câmera fixa, variação ≤ 1 px): x 760–1063, y 751–1421 (303×670). Chroma key só dentro desse retângulo + 12 px,
com despill; gravação ajustada pela largura, centralizada, faixas pretas; brilho −8 %, desfoque 0,3 px. Verificação: 0 pixels de
verde chroma em todos os quadros dos clipes 04–06.

## Dados pessoais
- gravaçao_simulado: "Elen Gomes - 002" e o nome do ativo borrados (mesmo processo dos vídeos anteriores).
- DUVIDAS_FALE_CONOCSCO: "Elen Gomes - 002" aparece na tela inicial (até ~2,2 s da gravação); trecho usado com o nome borrado.
- finalizado: números dos preços (o "R$" fica) e o endereço de retirada (rua, número, bairro, cidade, CEP) borrados.
- Conferência por OCR das gravações borradas: 0 quadros com nome, preço ou endereço legível.

## Desvios e pendências
1. **Narração final ausente** (`narracao_final.wav` não foi enviada): cartão em silêncio, com um som suave de entrada. Não gerei voz.
2. **logo.png não enviado**: usei o logo pHarma Online já recortado dos vídeos anteriores (`public/lancamento/logo-transparente.png`).
3. Os 7 clipes vieram num arquivo só; separei pelos cortes de cena (ordem 01–07 conferida).
4. Durações reais diferentes das pedidas (c01 6,5 s; c04 6,4 s; c05 5,0 s; c06 5,6 s): todas as âncoras foram ajustadas às palavras reais.
5. Digitação no c06 acelerada ~5,5x (não 3–4x), porque a fala "do chatbot do próprio app" dura ~1 s.
6. A fala do c06 termina colada no fim do clipe ("Online" até 5,63 s): o corte para o c07 é seco (com crossfade de áudio de 60 ms).
7. Não há tela "Enviado" nem gravação nova de "Primeira triagem": usados os substitutos previstos no plano.
8. Cor: média/desvio em LAB de cada clipe aproximados 50 % do clipe 04; sem vinheta nem grão.
9. Ambiente da festa (vozes e palmas ao fundo) presente em todos os clipes; não foi removido.
