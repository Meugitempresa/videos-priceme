// Encaixes das gravações de tela (tempos no vídeo FINAL, em segundos; coordenadas em px da gravação original).
// Âncoras (palavras do Parakeet +0,1 s, já com as pausas inseridas): tirar 8,58 · foto 9,14 · preencher 9,72 ·
// orçamento (5B) 20,28 · Aí 22,70 · autorizar 23,74 · escolher 24,54.
export type Rec = "simulado" | "etapas";
export const REC: Record<Rec, { src: string; w: number; h: number }> = {
  simulado: { src: "receita/simulado-borrada.mp4", w: 342, h: 676 },
  etapas: { src: "receita/etapas-borrada.mp4", w: 348, h: 700 },
};
// trecho da gravação: de t0 a t1 (vídeo final) mostra os quadros q0 -> q1 (linear; q0 = q1 segura o quadro)
export type Clip = { t0: number; t1: number; q0: number; q1: number };
export type Zoom = { t: number; z: number; x: number; y: number }; // chave de zoom (interpolada com ease)
export type Anel = { de: number; ate: number; x: number; y: number; w: number; h: number; pulso?: number; ate_y?: number; mover?: [number, number] };
export type Brilho = { t: number; x: number; y: number; r: number };
export type Mockup = {
  rec: Rec; entra: number; sai: number; x: number; y: number; largura: number; lado: "baixo" | "direita" | "esquerda";
  clips: Clip[]; zooms: Zoom[]; aneis: Anel[]; brilhos: Brilho[];
};

export const MOCKUPS: Mockup[] = [
  { // A) cena 3: "É só tirar minha foto e preencher alguns dados!" (+2,0 s de pausa depois de "dados!")
    rec: "simulado", entra: 8.15, sai: 12.40, x: 650, y: 1070, largura: 400, lado: "baixo",
    clips: [
      { t0: 8.15, t1: 8.55, q0: 7, q1: 18 },        // tela inicial com a bolinha sobre "Fazer orçamento"
      { t0: 8.55, t1: 8.85, q0: 18, q1: 18 },       // segura o toque (a transição azul da gravação, q19–q21, fica de fora)
      { t0: 8.85, t1: 9.72, q0: 30, q1: 54 },       // dissolve para "Novo orçamento"; bolinha em "Tirar foto" de 9,05 a 9,72
      { t0: 9.72, t1: 10.72, q0: 186, q1: 216 },    // forma farmacêutica: bolinha em "CÁPSULAS" (q198 ≈ 10,12) e seleção
      { t0: 10.72, t1: 11.80, q0: 285, q1: 318 },   // quantidade: bolinha no "30" (q291 ≈ 10,90) e campo preenchido
      { t0: 11.80, t1: 12.82, q0: 432, q1: 462 },   // "Concluir fórmula" (q445 ≈ 12,23)
    ],
    zooms: [
      { t: 8.15, z: 1.0, x: 171, y: 366 }, { t: 8.85, z: 1.0, x: 171, y: 366 },
      { t: 9.05, z: 1.0, x: 86, y: 432 }, { t: 9.62, z: 1.35, x: 86, y: 432 },
      { t: 9.80, z: 1.25, x: 100, y: 330 }, { t: 10.60, z: 1.3, x: 100, y: 300 },
      { t: 10.80, z: 1.3, x: 90, y: 160 }, { t: 11.70, z: 1.3, x: 80, y: 120 },
      { t: 11.88, z: 1.25, x: 200, y: 520 }, { t: 12.40, z: 1.3, x: 220, y: 540 },
    ],
    aneis: [
      { de: 8.42, ate: 8.75, x: 171, y: 366, w: 282, h: 46 },
      { de: 9.10, ate: 9.70, x: 86, y: 432, w: 122, h: 52, pulso: 9.20 },
      { de: 10.06, ate: 10.62, x: 92, y: 437, w: 180, h: 26 },
      { de: 10.86, ate: 11.45, x: 51, y: 193, w: 40, h: 34 },
      { de: 12.16, ate: 12.45, x: 231, y: 547, w: 176, h: 44 },
    ],
    brilhos: [],
  },
  { // C) cena 5B: "...e te manda o orçamento." (+1,0 s de pausa)
    rec: "etapas", entra: 20.15, sai: 21.45, x: 652, y: 340, largura: 400, lado: "direita",
    clips: [{ t0: 20.15, t1: 21.90, q0: 52, q1: 52 }],  // "Resumo do orçamento" (A farmacêutica conferiu: veja os valores)
    zooms: [{ t: 20.45, z: 1.0, x: 60, y: 411 }, { t: 20.95, z: 1.3, x: 70, y: 411 }],
    aneis: [],
    brilhos: [{ t: 20.75, x: 47, y: 393, r: 15 }, { t: 21.10, x: 47, y: 429, r: 15 }],
  },
  { // D) cena 5: "Aí é só você autorizar e escolher a entrega." (+0,3 s de pausa)
    rec: "etapas", entra: 22.45, sai: 25.30, x: 32, y: 118, largura: 368, lado: "esquerda",
    clips: [
      { t0: 22.45, t1: 23.30, q0: 52, q1: 52 },
      { t0: 23.30, t1: 23.74, q0: 52, q1: 67 },   // a página rola sob a bolinha até "Você autoriza"
      { t0: 23.74, t1: 24.50, q0: 67, q1: 67 },   // bolinha na etapa "Você autoriza"
      { t0: 24.50, t1: 24.60, q0: 67, q1: 70 },   // rola até "Escolher entrega"
      { t0: 24.60, t1: 25.80, q0: 70, q1: 80 },   // bolinha em "Escolher entrega" (tela parada)
    ],
    zooms: [{ t: 23.35, z: 1.0, x: 120, y: 300 }, { t: 23.85, z: 1.3, x: 120, y: 302 }, { t: 25.0, z: 1.3, x: 120, y: 306 }],
    aneis: [{ de: 23.70, ate: 25.25, x: 104, y: 300, w: 206, h: 40, pulso: 23.80, mover: [24.50, 24.62], ate_y: 309 }],
    brilhos: [],
  },
];

// efeitos sonoros (opcionais), no tempo do vídeo final; o áudio é montado por scripts/receita-audio.py
export const EFEITOS = [
  { t: 8.12, som: "whoosh" }, { t: 8.54, som: "toque" }, { t: 9.14, som: "toque" }, { t: 10.12, som: "toque" },
  { t: 10.90, som: "toque" }, { t: 12.23, som: "toque" }, { t: 12.38, som: "whoosh" },
  { t: 20.12, som: "whoosh" }, { t: 20.75, som: "plim" }, { t: 21.10, som: "plim" }, { t: 21.43, som: "whoosh" },
  { t: 22.42, som: "whoosh" }, { t: 23.74, som: "toque" }, { t: 24.58, som: "toque" }, { t: 25.28, som: "whoosh" },
];
