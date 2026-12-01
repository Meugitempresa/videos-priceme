import { AbsoluteFill, Audio, Easing, Freeze, interpolate, OffthreadVideo, staticFile, useCurrentFrame } from "remotion";
import roteiro from "./roteiro.json";
import { Celular } from "../receita/Receita";
import { Mockup } from "../receita/mockups";

// Origami (pHarma Online): base = vídeo principal com as gravações dentro das telas do celular (clipe 1) e do
// monitor (clipe 6) (scripts/origami-telas-compor.py). Aqui: zooms de câmera, celular flutuante no clipe 8
// (o aparelho aparece de costas), pausa com zoom lento, dissolves e a tela final copiada sem alteração.
const FPS = 30;
type Seg = { tipo: string; de?: number; ate?: number; dur?: number; quadro?: number; fim?: boolean };
const LINHA = (() => {
  let t = 0;
  return (roteiro.segmentos as Seg[]).map((s) => {
    const d = s.tipo === "orig" ? s.ate! - s.de! : s.dur!;
    const r = { ...s, ini: t, fimT: t + d }; t += d; return r;
  });
})();
export const DURACAO_ORIGAMI = Math.round(LINHA[LINHA.length - 1].fimT * FPS);
const FINAL = LINHA.find((s) => s.tipo === "final")!;
const suave = (t: number, a: number, b: number) =>
  interpolate(t, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });

const origem = (t: number) => {
  const cenas = LINHA.filter((x) => x.tipo !== "final");
  const s = cenas.find((x) => t < x.fimT) ?? cenas[cenas.length - 1];
  const q = s.tipo === "orig" ? s.de! + Math.min(t - s.ini, s.ate! - s.de! - 1 / FPS) : s.quadro!;
  return { q: Math.min(Math.round(q * FPS), 924), seg: s };
};

// zoom de câmera (tempo do vídeo principal): clipe 1 em "digitar os dados", clipe 6 no monitor; pausa do clipe 8
const camera = (t: number, to: number) => {
  let z = 1, ox = 540, oy = 960;
  const z1 = suave(to, 1.15, 1.70) * (1 - suave(to, 2.90, 3.44));
  if (to < 3.47) { z = 1 + 0.3 * z1; ox = 760; oy = 980; }
  const z6 = suave(to, 17.40, 17.95) * (1 - suave(to, 20.12, 20.48));
  if (to >= 17.27 && to < 20.5) { z = 1 + 0.4 * z6; ox = 430; oy = 860; }
  const p = LINHA[1]; // pausa depois do clipe 8: aproxima devagar do celular da vovó
  if (t >= p.ini && t < p.fimT) { z = 1 + 0.08 * suave(t, p.ini, p.fimT); ox = 850; oy = 980; }
  return { z, ox, oy };
};

const MOCK: Mockup = {
  rec: "etapas", entra: 24.62, sai: 27.05, x: 772, y: 170, largura: 268, lado: "direita",
  clips: [{ t0: 24.62, t1: 27.6, q0: 52, q1: 52 }],
  zooms: [{ t: 24.62, z: 1.0, x: 60, y: 411 }, { t: 25.9, z: 1.0, x: 60, y: 411 }, { t: 26.9, z: 1.3, x: 70, y: 411 }],
  aneis: [], brilhos: [{ t: 26.25, x: 47, y: 393, r: 15 }, { t: 26.70, x: 47, y: 429, r: 15 }],
};

const Quadro: React.FC<{ q: number; t: number; to: number; estilo?: React.CSSProperties }> = ({ q, t, to, estilo }) => {
  const { z, ox, oy } = camera(t, to);
  return (
    <AbsoluteFill style={{ transform: `scale(${z})`, transformOrigin: `${ox}px ${oy}px`, ...estilo }}>
      <Freeze frame={q}><OffthreadVideo src={staticFile("origami/base.mp4")} muted /></Freeze>
    </AbsoluteFill>
  );
};

const Cenas: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  if (t >= FINAL.ini) {
    const k = Math.min(f - Math.round(FINAL.ini * FPS), 167);
    return (
      <AbsoluteFill>
        <Freeze frame={k}><OffthreadVideo src={staticFile("origami/tela-final.mp4")} muted /></Freeze>
      </AbsoluteFill>
    );
  }
  const { q, seg } = origem(t);
  const to = q / FPS;
  // dissolve de 8 quadros da pausa (quadro segurado) para o clipe 9
  const c9 = LINHA[2]; const dis = t >= c9.ini && t < c9.ini + 8 / FPS ? 1 - (t - c9.ini) / (8 / FPS) : 0;
  // entrada da tela final: segura 0,4 s; depois 0,5 s de desfoque/escurecimento e dissolve para o 1º quadro copiado
  const ult = LINHA[3]; const d = seg === ult ? suave(t, ult.ini + 0.4, ult.fimT) : 0;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Quadro q={q} t={t} to={to} estilo={d > 0 ? { filter: `blur(${d * 18}px) brightness(${1 - 0.45 * d})` } : undefined} />
      {dis > 0 ? <AbsoluteFill style={{ opacity: dis }}><Quadro q={Math.round(LINHA[1].quadro! * FPS)} t={LINHA[1].fimT - 0.001} to={LINHA[1].quadro!} /></AbsoluteFill> : null}
      <Celular m={MOCK} t={t} />
      {d > 0 ? <AbsoluteFill style={{ opacity: d }}><Freeze frame={0}><OffthreadVideo src={staticFile("origami/tela-final.mp4")} muted /></Freeze></AbsoluteFill> : null}
    </AbsoluteFill>
  );
};

export const Origami: React.FC = () => (
  <AbsoluteFill>
    <Cenas />
    <Audio src={staticFile("origami/audio-final.wav")} />
  </AbsoluteFill>
);
