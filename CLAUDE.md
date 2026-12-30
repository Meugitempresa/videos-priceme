# Vídeos PriceMe

Reels verticais 1080×1920 da PriceMe com Remotion e a skill `bolo-de-camadas` (`.claude/skills/bolo-de-camadas`).

## Marca PriceMe (obrigatório)

- Logo oficial: `public/marca/logo-priceme.png` (945×945, fundo azul opaco). Use exatamente como está:
  sem redesenhar, desfocar, recortar o desenho, mudar cores ou distorcer proporções. Coloque-a sobre um
  fundo `#1041AD` para que o quadrado da logo se funda ao painel.
- Cores medidas na logo: azul `#1041AD`, ciano `#5CE1E6`, branco `#FFFFFF` (ver `src/marca.ts`).
  Tons mais escuros do mesmo azul só para profundidade.
- Fonte: Montserrat (via `@fontsource`, sem depender de internet).
- Slogan da logo: "O seu cérebro financeiro na palma da sua mão."

## Regras de edição combinadas com a cliente

- Preservar rosto, voz, timbre, entonação e todas as palavras originais. Sem música. Efeitos sonoros só se pedirem.
- Não inventar números, resultados ou telas da plataforma; valores ficam ocultos (`R$ ••••`) e telas genéricas
  levam o rótulo "Ilustração". Nada que sugira lucro garantido.
- Layout (v2, `src/v2`): apresentadora em tela cheia como base; demonstrações financeiras em fundo claro entram
  por cima (com ela numa janela) e cobrem os saltos do take; um único encerramento com logo e priceme.com.br.
  Legenda por frases completas em y ≈ 1310–1510. Tempos ancorados nas palavras (`q()` em `src/edicao/tempo.ts`).
- Números só como simulação identificada (`src/v2/numeros.ts`, contas conferidas no código).
- Mostrar a tabela de cenas e uma prévia antes de exportar a versão final.

## Fluxo

1. `public/take.mp4` (fora do git) → cortes de pausas em `src/edicao/edl.json`.
2. `python scripts/tratar-audio.py public/take.mp4 src/edicao/edl.json public/voz-tratada.wav`
3. `python scripts/pausas.py public/voz-tratada.wav` e `node scripts/gerar-palavras.mjs out/palavras-parakeet.json`
4. Prévia: `npx remotion render src/index.ts ReelPriceMe out/previa-v2-540.mp4 --scale=0.5 --crf=20`
5. Final: `npx remotion render src/index.ts ReelPriceMe out/reel-priceme-v2.mp4 --codec=h264 --crf=17 --x264-preset=medium --audio-codec=aac --audio-bitrate=320k`

Transcrição: neste ambiente de nuvem `huggingface.co` é bloqueado; os modelos do sherpa-onnx
(Whisper medium e Parakeet v3) vêm das releases do GitHub e rodam localmente.

## Reel 2 (diálogo Marcelo e Vera) — `src/reel2`

- Base: `public/reel2/original.mp4` (fora do git), usado inteiro, sem cortes; o áudio é o original.
- Legendas: `python scripts/reel2-legendas.py` gera `src/reel2/legendas.json` a partir de `src/reel2/fonte/`
  (transcrição do Parakeet conferida com o Whisper + trechos de voz medidos no áudio).
- Exemplo numérico hipotético em `src/reel2/numeros.ts` (contas conferidas em centavos).
- Sem faixa azul no fim do diálogo (pedido da cliente): a legenda gravada do original em 42,8–47,0 s fica visível.
- Correções do original: na tela final só o bloco de texto é refeito ("iOS", concordância, frase final na área segura). A logo não é duplicada.
- Prévia: `npx remotion render src/index.ts ReelPriceMe2 out/reel2-previa-540.mp4 --scale=0.5 --crf=20`
- Final: `npx remotion render src/index.ts ReelPriceMe2 out/reel-priceme2-final.mp4 --codec=h264 --crf=17 --x264-preset=medium --audio-codec=aac --audio-bitrate=320k`

## Pharma Online (vídeo da farmácia) — `src/pharma`

- Em `public/pharma/`: `original.mp4` (fora do git), `locucao.mp3` (ElevenLabs, enviada pela cliente) e
  `tela-site.png` (captura do site, usada sem alterações na tela do celular).
- 1) `python scripts/pharma-rastrear-tela.py public/pharma/original.mp4` → cantos da tela (quadros 310–403)
  2) `python scripts/pharma-tela.py public/pharma/original.mp4 public/pharma/base.mp4` → tela substituída, dedos por cima
  3) Separação (sherpa-onnx UVR-MDX-NET-Voc_FT, local) → `public/pharma/musica-original.wav` (música sem a voz antiga)
  4) `python scripts/pharma-musica.py public/pharma/musica-original.wav public/pharma/musica-estendida.wav` (+2 compassos)
  5) `sh scripts/pharma-mix.sh public/pharma/locucao.mp3 public/pharma/musica-estendida.wav public/pharma/mix.wav`
  6) `python scripts/pharma-ritmo.py public/pharma/base.mp4 public/pharma/base-ritmo.mp4` (cenas nas âncoras de `src/pharma/ritmo.json`)
  7) `npx remotion render src/index.ts PharmaOnline out/pharma-online-final.mp4 --codec=h264 --crf=17 --x264-preset=medium --audio-codec=aac --audio-bitrate=320k`
- Textos de tela em `src/pharma/textos.ts` (mesmo conteúdo, Plus Jakarta Sans, painel de vidro branco sobre o texto antigo).

## Tutorial pHarmaOnline (Julia + gravação de tela) — `src/tutorial`

- Em `public/tutorial/` (fora do git): `julia.mp4` (apresentadora), `tela.mp4` (gravação da plataforma, muda),
  `voz.wav` (áudio da Julia normalizado: `ffmpeg -i julia.mp4 -vn -af "volume=6.6dB,alimiter=limit=0.84" voz.wav`).
- Julia contínua, sem cortes; a gravação de tela é reeditada pelo mapa `src/tutorial/sincronia.ts`
  (fala -> trecho de tela; tela curta fica parada no último quadro, tela longa acelera até ~1,3x).
- Legendas: `python scripts/tutorial-legendas.py` gera `src/tutorial/legendas.json` (marca sempre "pHarmaOnline";
  "farmacêuticas" falado foi escrito "farmacêutica" na legenda).
- Layout: tela 78 % no alto; faixa inferior com a Julia (janela) e a legenda; nome "JULIA" só no início.
- Final: `npx remotion render src/index.ts TutorialPharmaOnline out/tutorial-pharmaonline.mp4 --codec=h264 --crf=17 --x264-preset=medium --audio-codec=aac --audio-bitrate=256k`

## Tutorial pHarmaOnline — Parte 2 — `src/tutorial2`

- Mesmo layout da Parte 1 (`TutorialLayout` em `src/tutorial/Tutorial.tsx`, parametrizado por `ConfigTutorial`).
- Em `public/tutorial2/` (fora do git): `julia.mp4`, `tela.mp4`, `voz.wav` (`ffmpeg -i julia.mp4 -vn -af "alimiter=limit=0.84" voz.wav`, ~−13 LUFS como a Parte 1).
- Mapa de sincronia em `src/tutorial2/sincronia.ts`; legendas: `python scripts/tutorial-legendas.py src/tutorial2`.
- Etiqueta "TUTORIAL · pHarmaOnline · PARTE 2"; entrada suave e encerramento (esmaece para o azul da marca).
- A Parte 1 final enviada pela cliente tem uma abertura com a Julia em tela cheia (0–8 s, feita por ela);
  a Parte 2 não tem saudação, então usa o layout do início ao fim.
- Final: `npx remotion render src/index.ts TutorialPharmaOnlineParte2 out/tutorial-pharmaonline-parte2.mp4 --codec=h264 --crf=17 --x264-preset=medium --audio-codec=aac --audio-bitrate=256k`

## Tutorial de instalação da PriceMe pelo celular — `src/instalacao`

- Em `public/instalacao/` (fora do git): `gravacao-chrome.mp4` (WhatsApp 14.39.01, instalação no Chrome) e
  `gravacao-app.mp4` (WhatsApp 14.52.09, ícone e abertura), ambas convertidas para 30 fps constantes
  (`ffmpeg -i X -vf fps=30 -c:v libx264 -crf 14 -an`); `narracao.mp3` (ElevenLabs, intocada; volume √2 só compensa a mono em estéreo).
- A narração manda no tempo; o mapa fala → trecho de tela, os destaques (contorno, toque, seta, zoom) e os desfoques
  (histórico de buscas, relógio/data/clima) ficam em `src/instalacao/roteiro.ts`. A barra de status é recortada.
- Legendas em `src/instalacao/legendas.ts` (fiéis à locução: "Abra o seu navegador e acesse", sem "agora"; [termo] = destaque ciano).
- Final: `npx remotion render src/index.ts InstalacaoPriceMe out/instalacao-priceme.mp4 --codec=h264 --crf=17 --x264-preset=medium --audio-codec=aac --audio-bitrate=256k`

## Estádio pHarma Online (narrador + gravação da plataforma no celular) — `src/estadio`

- Em `public/estadio/` (fora do git): `original.mp4` (vídeo 1, 1080×1920, 30 fps, 1019 quadros) e `gravacao-tela.mp4` (vídeo 2, 424×650, 200 quadros).
- Cortes do original: 4,83 / 9,37 / 13,70 / **18,53** / **24,97** / 29,80 s. A gravação entra só na 2ª cena da câmera (quadros 556–748).
- 1) `python scripts/estadio-rastrear-tela.py <quadros 0556.png…0748.png>` → `src/estadio/celular-cantos.json` (contorno do aparelho por varreduras nas bordas visíveis)
  2) `python scripts/estadio-tempo.py public/estadio/gravacao-tela.mp4` → `src/estadio/tela-tempo.json` (ordem original; só trechos parados mudam de duração)
  3) `python scripts/estadio-tela.py public/estadio/original.mp4 public/estadio/gravacao-tela.mp4 public/estadio/base.mp4` (homografia, cantos arredondados, polegar por cima via `src/estadio/dedos.json`)
  4) `npx remotion render src/index.ts EstadioPharmaOnline out/estadio-legendado.mp4 --codec=h264 --crf=16 --x264-preset=slow --muted`
  5) `ffmpeg -i out/estadio-legendado.mp4 -i public/estadio/original.mp4 -map 0:v -map 1:a -c copy -movflags +faststart out/estadio-pharmaonline-final.mp4` (áudio original intacto)
- Legendas em `src/estadio/blocos.json` (Parakeet +0,1 s; palavra a palavra; "Farma Online" falado → "pHarma Online").

## Receita que fala (pHarma Online) — `src/receita`

- Em `public/receita/` (fora do git): `original.mp4` (vídeo principal, áudio mestre), `gravacao-simulado.mp4`, `gravacao-etapas.mp4`.
- 1) `OMP_THREAD_LIMIT=1 python scripts/receita-ocr.py <gravacao> src/receita/ocr-<nome>.json` (tesseract por, quadro a quadro)
  2) `python scripts/receita-borrar.py <gravacao> src/receita/ocr-<nome>.json public/receita/<nome>-borrada.mp4 src/receita/regioes-<nome>.json`
     (preços sem o "R$", "20" do desconto, "em poucos minutos", ativo, "Elen Gomes - 002"; propaga pela rolagem; lanczos 2x)
  3) `python scripts/receita-conferir.py public/receita/<nome>-borrada.mp4` (novo OCR: tem de dar 0 quadros com algo legível)
  4) `python scripts/receita-audio.py public/receita/original.mp4 src/receita/efeitos.json public/receita/audio-final.wav`
     (fala intacta; pausas inseridas de `src/receita/roteiro.json` com som ambiente granular; efeitos a −20 dB)
  5) `npx remotion render src/index.ts ReceitaFala saida/receita_fala_editado.mp4 --codec=h264 --crf=17 --x264-preset=medium --audio-codec=aac --audio-bitrate=256k`
- Encaixes, zooms, anéis e brilhos em `src/receita/mockups.ts` (tempos do vídeo final). Sem legendas nem música.

## "Vó, agora não" (pHarma Online) — `src/vo`

- Em `public/vo/` (fora do git): `original.mp4` (áudio mestre). Usa as gravações já borradas de `public/receita/` (mesmos arquivos).
- Logo: `python scripts/vo-logo.py public/pharma/logo-pharmaonline.png public/vo/logo-transparente.png` (fundo #1E2782 recortado;
  nas cenas vai num selo azul-marinho arredondado, porque as letras brancas somem na sala clara).
- Áudio: `python scripts/vo-audio.py public/vo/original.mp4 src/vo/roteiro.json src/vo/efeitos.json public/vo/audio-final.wav`
  (pausas +1,2 s em 16,75 e +1,0 s em 22,25; fala intacta; efeitos a −20 dB, incluindo clique de câmera em "foto" e "ting" na piscadela em 41,53 s).
- Sem logo na abertura (pedido da cliente); o logo aparece só no pop de "Farma Online" e na tela final.
- Final: `npx remotion render src/index.ts VoAgoraNao saida/vo_agora_nao_editado.mp4 --codec=h264 --crf=17 --x264-preset=medium --audio-codec=aac --audio-bitrate=256k`
- Encaixes, selos e tela final em `src/vo/encaixes.ts` e `src/vo/Vo.tsx` (reaproveita o `Celular` de `src/receita/Receita.tsx`).

## Origami (pHarma Online, animação 3D + narração) — `src/origami`

- Em `public/origami/` (fora do git): `original.mp4`, `narracao.mp3` (ElevenLabs, 4 trechos), `gravacao-farmacia.mp4`,
  `tela-final.mp4` (tela final enviada pela cliente, copiada sem alteração). Gravações do app: as borradas de `public/receita/`.
- 1) `python scripts/origami-telas.py <quadros> 0 103 640 700 src/origami/tela-celular.json` e `... 518 614 540 1100 src/origami/tela-monitor.json`
  2) OCR + `python scripts/origami-borrar-farmacia.py public/origami/gravacao-farmacia.mp4 src/origami/ocr-farmacia.json public/origami/farmacia-borrada.mp4`
     (conferência: `PROIBIDO=... python scripts/receita-conferir.py`)
  3) `python scripts/origami-telas-compor.py public/origami/original.mp4 src/origami/telas.json public/origami/base.mp4` (telas do clipe 1 e do monitor do clipe 6)
  4) `python scripts/origami-audio.py public/origami/original.mp4 public/origami/narracao.mp3 public/origami/tela-final.mp4 mix.wav -1.1`
     e `ffmpeg -i mix.wav -af "volume=5.6dB,alimiter=limit=0.80:level=disabled" public/origami/audio-final.wav` (−15 LUFS, pico < −1 dBTP)
  5) `npx remotion render src/index.ts Origami saida/origami_editado.mp4 --codec=h264 --crf=17 --x264-preset=medium --audio-codec=aac --audio-bitrate=256k`
- No clipe 8 o celular está de costas: a gravação de etapas entra como celular flutuante ao lado (24,6–27,3 s).

## Lançamento pHarma Online (5 vídeos do sorteio da Air Fryer) — `src/lancamento`

- Em `public/lancamento/` (fora do git): `video_1..5.mp4`, `video_1.mp3` (narração do vídeo 1), `form-sorteio.mp4`, `form-enviar.mp4`.
  Air fryer: `airfryer-frente.png` e `airfryer-tres-quartos.png` (fotos da cliente, fundo removido com rembg u2net — `scripts/lancamento-airfryer.py`).
- Formulário: OCR (`scripts/receita-ocr.py`) + `scripts/lancamento-limpar-form.py` (remove o botão "Pedir acesso de edição" reconstruindo
  a página a partir de outros quadros, remove a etiqueta "440px × 678px", borra o e-mail).
- Variáveis em `src/lancamento/marca.ts`; link do formulário is.gd/sorteiopharma (QR em `public/lancamento/qr-formulario.png`).
  Pedido da cliente: a tela do formulário NÃO leva certificado, regulamento nem data do sorteio (ela põe depois, à mão).
- Telas finais, air fryer, selos e fundo animado em `src/lancamento/comum.tsx` (iguais nos 5). Áudio: `scripts/lancamento-audio.py <vN-audio.json> ...`.
- Composições `LancamentoVideo1..5`, `TelaFormulario`, `TelaApp`; saídas em `saida/lancamento_videoN.mp4`, `saida/tela_formulario.mp4`, `saida/tela_app.mp4`.

## Instalação da pHarma Online no iPhone — `src/pharma-iphone`

- Gêmeo do tutorial de Android (`src/instalacao`) nas cores da pHarma: azuis → tons de #140274 (fundo #2A1A9C → #140274 → #0B0147), ciano → magenta #E000CE.
- Em `edicao/pharma-iphone/` (fora do git): `narracao.mp3` (ElevenLabs) e `print1..4,6,7.png`. O P5 é montado em HTML:
  `NODE_PATH=$(npm root -g) node scripts/pharma-iphone-p5.mjs` → `print5.png`.
- Camadas: `python scripts/pharma-iphone-camadas.py` → `public/pharma-iphone/*.png` + `src/pharma-iphone/camadas.json`.
- Áudio: `ffmpeg -i edicao/pharma-iphone/narracao.mp3 -af "volume=6.9dB,alimiter=limit=0.84:level=disabled" -ar 48000 -ac 2 public/pharma-iphone/narracao.wav` (−15 LUFS).
- Final: `npx remotion render src/index.ts InstalacaoPharmaIphone saida/pharma-iphone/instalacao-pharmaonline-iphone.mp4 --codec=h264 --crf=17 --x264-preset=medium --audio-codec=aac --audio-bitrate=256k`
- Tempos e verificação em `saida/pharma-iphone/tabela_tempos.md`.

## Instalação da pHarma Online no Android — `src/pharma-android`

- Par do vídeo do iPhone (mesmas cores, legendas, setas, anéis, zooms e cartão final); gêmeo da referência de Android.
- Em `edicao/pharma-android/` (fora do git): `narracao.mp3`, `p1..p3.png`, `p4-base.png` (só a janela), `p5-base.png` (só o aviso), `p6.png`
  e `fontes/roboto-latin-400-normal.woff` (de `npm pack @fontsource/roboto`).
- Telas e camadas: `python scripts/pharma-android-telas.py` → `edicao/pharma-android/telas/P1..P7.png`, `public/pharma-android/*` e
  `src/pharma-android/camadas.json` (coordenadas do print 841×1870; a tela mostra o print × 720/841, cortando 20 px em cima).
- Áudio: `ffmpeg -i edicao/pharma-android/narracao.mp3 -af "volume=6.4dB,alimiter=limit=0.84:level=disabled" -ar 48000 -ac 2 public/pharma-android/narracao.wav`
- Final: `npx remotion render src/index.ts InstalacaoPharmaAndroid saida/pharma-android/instalacao-pharmaonline-android.mp4 --codec=h264 --crf=17 --x264-preset=medium --audio-codec=aac --audio-bitrate=256k`
