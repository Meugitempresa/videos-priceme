import { Mockup } from "../receita/mockups";
// Encaixes do vídeo da vó (tempos no vídeo FINAL; pausas inseridas: +1,2 s em 16,75 e +1,0 s em 22,25 do original).
// Âncoras (Parakeet +0,1 s): tirar 13,46 · foto 13,86 · preencher 15,30 · orçamento 21,78 · Farma 32,86 · orgulho 35,98.
// As gravações são as mesmas do vídeo da receita (já borradas e conferidas por OCR: public/receita/*-borrada.mp4).
export const MOCKUPS: Mockup[] = [
  { // C) cena 4: "É só tirar a foto da receita... e preencher alguns dados." (+1,2 s de pausa)
    rec: "simulado", entra: 13.08, sai: 17.62, x: 700, y: 1010, largura: 310, lado: "direita",
    clips: [
      { t0: 13.08, t1: 13.50, q0: 7, q1: 18 },     // tela inicial com a bolinha em "Fazer orçamento"
      { t0: 13.50, t1: 14.90, q0: 30, q1: 58 },    // "Novo orçamento": bolinha em "Tirar foto" desde 13,83 (q37)
      { t0: 14.95, t1: 15.95, q0: 186, q1: 216 },  // forma farmacêutica "CÁPSULAS" (toque em 15,35)
      { t0: 15.95, t1: 16.95, q0: 285, q1: 318 },  // quantidade "30" (toque em 16,15)
      { t0: 16.95, t1: 17.95, q0: 432, q1: 462 },  // "Concluir fórmula" (toque em 17,38)
    ],
    zooms: [
      { t: 13.08, z: 1.0, x: 171, y: 366 }, { t: 13.55, z: 1.0, x: 86, y: 432 }, { t: 14.10, z: 1.35, x: 86, y: 432 },
      { t: 14.85, z: 1.35, x: 86, y: 432 }, { t: 15.00, z: 1.25, x: 100, y: 330 }, { t: 15.85, z: 1.3, x: 100, y: 300 },
      { t: 16.00, z: 1.3, x: 90, y: 160 }, { t: 16.90, z: 1.3, x: 80, y: 120 }, { t: 17.00, z: 1.25, x: 200, y: 520 },
      { t: 17.60, z: 1.3, x: 220, y: 540 },
    ],
    aneis: [
      { de: 13.22, ate: 13.55, x: 171, y: 366, w: 282, h: 46 },
      { de: 13.80, ate: 14.85, x: 86, y: 432, w: 122, h: 52, pulso: 13.90 },
      { de: 15.30, ate: 15.85, x: 92, y: 437, w: 180, h: 26 },
      { de: 16.10, ate: 16.75, x: 51, y: 193, w: 40, h: 34 },
      { de: 17.33, ate: 17.62, x: 231, y: 547, w: 176, h: 44 },
    ],
    brilhos: [],
  },
  { // D) cena 5: "...e me manda o orçamento." (+1,0 s de pausa)
    rec: "etapas", entra: 21.72, sai: 22.85, x: 720, y: 620, largura: 290, lado: "direita",
    clips: [{ t0: 21.72, t1: 23.40, q0: 52, q1: 52 }],
    zooms: [{ t: 21.95, z: 1.0, x: 60, y: 411 }, { t: 22.65, z: 1.3, x: 70, y: 411 }],
    aneis: [],
    brilhos: [{ t: 22.15, x: 47, y: 393, r: 15 }, { t: 22.50, x: 47, y: 429, r: 15 }],
  },
];
// selos do logo durante as cenas (logo transparente num selo azul-marinho arredondado; longe das bordas)
export const SELOS = [
  { de: 0.10, ate: 4.42, x: 815, y: 300, largura: 205, tipo: "suave" as const }, // A) abertura
  { de: 32.86, ate: 34.50, x: 845, y: 250, largura: 175, tipo: "pop" as const }, // E) "Farma Online"
];
export const BRILHO_ORGULHO = { t: 35.95, dur: 0.7, x: 860, y: 300 }; // F) cena 8, ao lado do rosto do neto
export const FIM_CENAS = 42.40; // fim da piscadela (40,20 do original); depois segura 0,4 s e entra a tela final
export const INICIO_FINAL = 42.80;
export const ENDERECO = "orcpharm.app/pharmaonline";
const teclas = Array.from({ length: ENDERECO.length }, (_, i) => ({ t: INICIO_FINAL + 1.0 + i * (1.2 / ENDERECO.length), som: "tecla" }));
export const EFEITOS = [
  { t: 0.12, som: "pop" },
  { t: 13.03, som: "whoosh" }, { t: 13.40, som: "toque" }, { t: 13.98, som: "camera" }, { t: 15.35, som: "toque" },
  { t: 16.15, som: "toque" }, { t: 17.38, som: "toque" }, { t: 17.62, som: "whoosh" },
  { t: 21.68, som: "whoosh" }, { t: 22.15, som: "plim" }, { t: 22.50, som: "plim" }, { t: 22.85, som: "whoosh" },
  { t: 32.86, som: "pop" }, { t: 35.98, som: "plim" },
  { t: INICIO_FINAL + 0.40, som: "whoosh" }, ...teclas, { t: INICIO_FINAL + 2.35, som: "clique" },
  { t: INICIO_FINAL + 2.80, som: "whoosh" }, { t: INICIO_FINAL + 3.00, som: "pop" },
];
