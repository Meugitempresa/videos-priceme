import { AbsoluteFill, Audio, Easing, Freeze, interpolate, OffthreadVideo, staticFile, useCurrentFrame } from "remotion";
import roteiro from "./roteiro.json";
import { Anel, Clip, MOCKUPS, Mockup, REC, Zoom } from "./mockups";

// Receita que fala (pHarma Online): vídeo principal com pausas inseridas (roteiro.json) e celulares flutuantes
// com as gravações de tela já borradas (scripts/receita-borrar.py). Sem legendas, sem textos novos, sem música.
const FPS = 30;
const ROSA = "#CB2373"; // cor do botão "Fazer orçamento" do app, medida na gravação
type Seg = { tipo: string; de?: number; ate?: number; dur?: number; quadro?: number; fim?: boolean };
const SEGS = roteiro.segmentos as Seg[];
const LINHA = (() => {
  let t = 0;
  return SEGS.map((s) => {
    const d = s.tipo === "orig" ? s.ate! - s.de! : s.dur!;
    const r = { ...s, ini: t, fimT: t + d }; t += d; return r;
  });
})();
export const DURACAO_RECEITA = Math.round(LINHA[LINHA.length - 1].fimT * FPS);
const suave = (t: number, a: number, b: number) =>
  interpolate(t, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });

// vídeo final -> quadro do original; zoom lento (Ken Burns) nas pausas, que volta a 1 suavemente depois
const origem = (t: number) => {
  const s = LINHA.find((x) => t < x.fimT) ?? LINHA[LINHA.length - 1];
  const q = s.tipo === "orig" ? s.de! + (t - s.ini) : s.quadro!;
  let kb = 1;
  for (const p of LINHA.filter((x) => x.tipo === "pausa")) {
    const sobe = suave(t, p.ini, p.fimT); const desce = p.fim ? 0 : suave(t, p.fimT, p.fimT + 0.8);
    kb = Math.max(kb, 1 + 0.025 * sobe * (1 - desce));
  }
  return { quadro: Math.min(Math.round(q * FPS), 1073), kb };
};

const quadroRec = (clips: Clip[], t: number) => {
  const c = clips.find((x) => t < x.t1) ?? clips[clips.length - 1];
  const p = Math.min(Math.max((t - c.t0) / (c.t1 - c.t0), 0), 1);
  return { q: Math.round(c.q0 + p * (c.q1 - c.q0)), i: clips.indexOf(c) };
};
const zoomEm = (zs: Zoom[], t: number) => {
  if (t <= zs[0].t) return zs[0];
  for (let i = 1; i < zs.length; i++) if (t < zs[i].t) {
    const k = suave(t, zs[i - 1].t, zs[i].t); const a = zs[i - 1], b = zs[i];
    return { t, z: a.z + (b.z - a.z) * k, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
  }
  return zs[zs.length - 1];
};

const Tela: React.FC<{ m: Mockup; q: number; s: number }> = ({ m, q, s }) => {
  const r = REC[m.rec];
  return (
    <Freeze frame={q}>
      <OffthreadVideo src={staticFile(r.src)} muted style={{ position: "absolute", left: 0, top: 0, width: r.w * s, height: r.h * s }} />
    </Freeze>
  );
};

const Destaques: React.FC<{ m: Mockup; t: number; s: number }> = ({ m, t, s }) => (
  <>
    {m.aneis.filter((a) => t > a.de - 0.3 && t < a.ate + 0.3).map((a: Anel, i) => {
      const op = suave(t, a.de, a.de + 0.25) * (1 - suave(t, a.ate - 0.25, a.ate));
      const pul = a.pulso ? 1 + 0.08 * Math.sin(Math.PI * Math.min(Math.max((t - a.pulso) / 0.5, 0), 1)) : 1;
      const y = a.mover ? a.y + ((a.ate_y ?? a.y) - a.y) * suave(t, a.mover[0], a.mover[1]) : a.y;
      return (
        <div key={i} style={{ position: "absolute", left: (a.x - a.w / 2 - 4) * s, top: (y - a.h / 2 - 4) * s,
          width: (a.w + 8) * s, height: (a.h + 8) * s, borderRadius: 12 * s, border: `${3 * s}px solid ${ROSA}`,
          opacity: op * 0.75, transform: `scale(${pul})`, boxShadow: `0 0 ${10 * s}px ${ROSA}` }} />
      );
    })}
    {m.brilhos.filter((b) => t > b.t - 0.3 && t < b.t + 0.9).map((b, i) => {
      const op = suave(t, b.t - 0.15, b.t + 0.1) * (1 - suave(t, b.t + 0.45, b.t + 0.75));
      return (
        <div key={`b${i}`} style={{ position: "absolute", left: (b.x - b.r * 1.9) * s, top: (b.y - b.r * 1.9) * s,
          width: b.r * 3.8 * s, height: b.r * 3.8 * s, borderRadius: 999, opacity: op * 0.7,
          background: `radial-gradient(circle, rgba(255,255,255,0.0) 30%, ${ROSA} 45%, rgba(203,35,115,0) 72%)` }} />
      );
    })}
  </>
);

// celular flutuante: moldura escura fina, cantos arredondados, sombra suave; entra/sai deslizando (ease-in-out)
export const Celular: React.FC<{ m: Mockup; t: number }> = ({ m, t }) => {
  const r = REC[m.rec];
  const B = 10, W = m.largura - 2 * B, H = W * (r.h / r.w);
  const s = W / r.w;
  const ent = suave(t, m.entra, m.entra + 0.45), sai = suave(t, m.sai, m.sai + 0.45);
  const v = ent * (1 - sai);
  if (v <= 0) return null;
  const desl = (1 - v) * 160;
  const tr = m.lado === "baixo" ? `translateY(${desl}px)` : m.lado === "direita" ? `translateX(${desl}px)` : `translateX(${-desl}px)`;
  const { q, i } = quadroRec(m.clips, t);
  // dissolve de 8 quadros entre trechos não contíguos
  const c = m.clips[i]; const ant = i > 0 ? m.clips[i - 1] : null;
  const k = (t - c.t0) * FPS;
  const dissolve = ant && ant.q1 !== c.q0 && k < 8 ? 1 - k / 8 : 0;
  const qAnt = ant ? Math.round(ant.q1 + (t - ant.t1) * FPS * (ant.q1 === ant.q0 ? 0 : 1)) : 0;
  const z = zoomEm(m.zooms, t);
  const zx = z.x * s, zy = z.y * s;
  const conteudo = (qq: number, op: number) => (
    <div style={{ position: "absolute", inset: 0, opacity: op }}>
      <div style={{ position: "absolute", width: W, height: H, transformOrigin: `${zx}px ${zy}px`, transform: `scale(${z.z})` }}>
        <Tela m={m} q={qq} s={s} />
        <Destaques m={m} t={t} s={s} />
      </div>
    </div>
  );
  return (
    <div style={{ position: "absolute", left: m.x, top: m.y, width: W + 2 * B, height: H + 2 * B, opacity: v, transform: tr,
      borderRadius: 46, background: "#14161C", boxShadow: "0 22px 48px rgba(0,0,0,0.38), 0 4px 12px rgba(0,0,0,0.25), inset 0 0 0 1.5px rgba(255,255,255,0.10)" }}>
      <div style={{ position: "absolute", left: B, top: B, width: W, height: H, borderRadius: 36, overflow: "hidden", background: "#fff" }}>
        {dissolve > 0 ? conteudo(qAnt, 1) : null}
        {conteudo(q, 1 - dissolve)}
      </div>
    </div>
  );
};

export const Receita: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const { quadro, kb } = origem(t);
  const total = DURACAO_RECEITA / FPS;
  const fade = suave(t, total - roteiro.fade_final, total);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ transform: `scale(${kb})` }}>
        <Freeze frame={quadro}>
          <OffthreadVideo src={staticFile("receita/original.mp4")} muted />
        </Freeze>
      </AbsoluteFill>
      {MOCKUPS.map((m, i) => <Celular key={i} m={m} t={t} />)}
      <AbsoluteFill style={{ background: "#000", opacity: fade }} />
      <Audio src={staticFile("receita/audio-final.wav")} />
    </AbsoluteFill>
  );
};
