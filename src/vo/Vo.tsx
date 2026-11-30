import { AbsoluteFill, Audio, Easing, Freeze, Img, interpolate, OffthreadVideo, staticFile, useCurrentFrame } from "remotion";
import "../fontes";
import roteiro from "./roteiro.json";
import { Celular } from "../receita/Receita";
import { Mockup } from "../receita/mockups";
import { BRILHO_ORGULHO, ENDERECO, FIM_CENAS, INICIO_FINAL, MOCKUPS, SELOS } from "./encaixes";

// "Vó, agora não" (pHarma Online): vídeo principal com pausas inseridas, celulares flutuantes com as gravações
// borradas, selos do logo e tela final de divulgação. Sem legendas e sem música.
const FPS = 30;
const MARINHO = "#1E2782"; // fundo do logo enviado (igual ao da tela do Canva, ~#1F2A78)
const MAGENTA = "#F811EF"; // "Online" do logo
const ROSA_APP = "#CB2373"; // botão "Fazer orçamento" do app
const FONTE = "Montserrat, sans-serif";
type Seg = { tipo: string; de?: number; ate?: number; dur?: number; quadro?: number; fim?: boolean };
const LINHA = (() => {
  let t = 0;
  return (roteiro.segmentos as Seg[]).map((s) => {
    const d = s.tipo === "orig" ? s.ate! - s.de! : s.dur!;
    const r = { ...s, ini: t, fimT: t + d }; t += d; return r;
  });
})();
export const DURACAO_VO = Math.round(LINHA[LINHA.length - 1].fimT * FPS);
const suave = (t: number, a: number, b: number) =>
  interpolate(t, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });

const origem = (t: number) => {
  const cenas = LINHA.filter((x) => x.tipo !== "final");
  const s = cenas.find((x) => t < x.fimT) ?? cenas[cenas.length - 1];
  const q = s.tipo === "orig" ? s.de! + Math.min(t - s.ini, s.ate! - s.de!) : s.quadro!;
  let kb = 1;
  for (const p of LINHA.filter((x) => x.tipo === "pausa")) {
    const sobe = suave(t, p.ini, p.fimT); const desce = p.fim ? 0 : suave(t, p.fimT, p.fimT + 0.8);
    kb = Math.max(kb, 1 + 0.025 * sobe * (1 - desce));
  }
  return { quadro: Math.min(Math.round(q * FPS), 1211), kb };
};

// selo: logo transparente sobre um selo azul-marinho arredondado (as letras brancas somem no fundo claro da sala)
const Selo: React.FC<{ s: (typeof SELOS)[number]; t: number }> = ({ s, t }) => {
  if (t < s.de - 0.1 || t > s.ate + 0.1) return null;
  let esc = 1, op = 1;
  if (s.tipo === "suave") { const e = suave(t, s.de, s.de + 0.5); esc = 0.9 + 0.1 * e; op = 0.8 * e; }
  else {
    const k = (t - s.de) / 0.4;
    esc = k < 0 ? 0.8 : k < 0.6 ? 0.8 + 0.25 * Easing.out(Easing.cubic)(k / 0.6) : k < 1 ? 1.05 - 0.05 * Easing.inOut(Easing.cubic)((k - 0.6) / 0.4) : 1;
    op = suave(t, s.de, s.de + 0.12);
  }
  op *= 1 - suave(t, s.ate - 0.3, s.ate);
  const pad = s.largura * 0.07, lw = s.largura - 2 * pad, lh = lw * (119 / 467);
  return (
    <div style={{ position: "absolute", left: s.x, top: s.y, width: s.largura, height: lh + 2 * pad, borderRadius: (lh + 2 * pad) / 2.2,
      background: MARINHO, opacity: op, transform: `scale(${esc})`, boxShadow: "0 10px 26px rgba(0,0,0,0.28)", display: "flex",
      alignItems: "center", justifyContent: "center" }}>
      <Img src={staticFile("vo/logo-transparente.png")} style={{ width: lw, height: lh }} />
    </div>
  );
};

// brilho sutil (três pontinhos de luz) ao lado do rosto do neto em "Que orgulho"
const Brilho: React.FC<{ t: number }> = ({ t }) => {
  const b = BRILHO_ORGULHO; const k = (t - b.t) / b.dur;
  if (k < 0 || k > 1) return null;
  const pts = [[0, 0, 1], [70, 60, 0.7], [-20, 95, 0.55]];
  return (
    <>
      {pts.map(([dx, dy, s], i) => {
        const kk = Math.min(Math.max((k - i * 0.12) / 0.7, 0), 1); const op = Math.sin(Math.PI * kk) * 0.8;
        const r = 26 * s * (0.6 + 0.4 * Math.sin(Math.PI * kk));
        return (
          <svg key={i} width={r * 2} height={r * 2} viewBox="-1 -1 2 2" style={{ position: "absolute", left: b.x + dx - r, top: b.y + dy - r, opacity: op }}>
            <path d="M0,-1 Q0.12,-0.12 1,0 Q0.12,0.12 0,1 Q-0.12,0.12 -1,0 Q-0.12,-0.12 0,-1 Z" fill="#FFF7FD" style={{ filter: `drop-shadow(0 0 0.15px ${MAGENTA})` }} />
          </svg>
        );
      })}
    </>
  );
};

// ---------- tela final ----------
const Lupa: React.FC<{ c: string }> = ({ c }) => (
  <svg width={46} height={46} viewBox="0 0 24 24"><circle cx="10" cy="10" r="6.5" stroke={c} strokeWidth="2.6" fill="none" /><path d="M15 15 L21 21" stroke={c} strokeWidth="2.8" strokeLinecap="round" /></svg>
);
const TelaFinal: React.FC<{ t: number }> = ({ t }) => {
  const k = t - INICIO_FINAL; // tempo local
  const fundo = suave(t, FIM_CENAS + 0.15, INICIO_FINAL + 0.35);
  if (fundo <= 0) return null;
  const barra = suave(k, 0.35, 0.85);
  const n = Math.max(0, Math.min(ENDERECO.length, Math.floor(((k - 1.0) / 1.2) * ENDERECO.length + 0.0001)));
  const cursor = k < 3.4 ? Math.floor(k * 2.4) % 2 === 0 : false;
  const anel = k > 2.3 && k < 2.9 ? Math.sin(Math.PI * (k - 2.3) / 0.6) : 0;
  const linhas: { p: React.ReactNode; t0: number }[] = [
    { p: <>Acesse o site</>, t0: 2.35 }, { p: <>pelo Google e</>, t0: 2.55 },
    { p: <span style={{ color: MAGENTA }}>baixe o aplicativo</span>, t0: 2.75 }, { p: <>no seu celular!</>, t0: 2.95 },
  ];
  const kl = (k - 3.0) / 0.4;
  const escLogo = kl < 0 ? 0.8 : kl < 0.6 ? 0.8 + 0.25 * Easing.out(Easing.cubic)(kl / 0.6) : kl < 1 ? 1.05 - 0.05 * Easing.inOut(Easing.cubic)((kl - 0.6) / 0.4) : 1;
  const mini: Mockup = { rec: "simulado", entra: INICIO_FINAL + 2.6, sai: 999, x: 0, y: 0, largura: 190, lado: "baixo",
    clips: [{ t0: 0, t1: 999, q0: 5, q1: 5 }], zooms: [{ t: 0, z: 1, x: 171, y: 338 }], aneis: [], brilhos: [] };
  const flut = 6 * Math.sin((k - 2.6) * 1.6);
  return (
    <AbsoluteFill style={{ opacity: fundo }}>
      <AbsoluteFill style={{ background: `linear-gradient(170deg, ${MARINHO} 0%, #23308C 55%, #2C3BA0 100%)` }} />
      {[[150, 560, 360, 0.16], [960, 1220, 440, 0.13], [800, 230, 260, 0.10], [240, 1560, 300, 0.11]].map(([x, y, r, o], i) => (
        <div key={i} style={{ position: "absolute", left: x - r, top: y - r + 14 * Math.sin(k * 0.6 + i), width: 2 * r, height: 2 * r,
          borderRadius: 999, background: MAGENTA, opacity: o, filter: "blur(110px)" }} />
      ))}
      {/* barra de busca */}
      <div style={{ position: "absolute", left: 90, top: 330 - 160 * (1 - barra), width: 900, height: 120, borderRadius: 60, background: "#fff",
        opacity: barra, boxShadow: "0 18px 40px rgba(0,0,0,0.30)", display: "flex", alignItems: "center", padding: "0 34px", gap: 22 }}>
        <div style={{ width: 58, height: 58, borderRadius: 99, border: "4px solid #4B5BB8", display: "flex", alignItems: "center", justifyContent: "center",
          fontFamily: FONTE, fontWeight: 800, fontSize: 34, color: "#4B5BB8" }}>G</div>
        <div style={{ flex: 1, fontFamily: FONTE, fontWeight: 600, fontSize: 43, color: "#1C2340", whiteSpace: "nowrap" }}>
          {ENDERECO.slice(0, n)}<span style={{ opacity: cursor ? 1 : 0, color: "#4B5BB8" }}>|</span>
        </div>
        <div style={{ position: "relative", width: 56, height: 56, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Lupa c="#4B5BB8" />
          {anel > 0 ? <div style={{ position: "absolute", left: -14, top: -14, width: 84, height: 84, borderRadius: 99,
            border: `5px solid ${ROSA_APP}`, opacity: 0.75 * anel, transform: `scale(${0.8 + 0.3 * anel})` }} /> : null}
        </div>
      </div>
      {/* frase */}
      <div style={{ position: "absolute", left: 80, right: 80, top: 520, textAlign: "center", fontFamily: FONTE, fontWeight: 800,
        fontSize: 72, lineHeight: 1.16, color: "#fff", textShadow: "0 4px 16px rgba(0,0,0,0.25)" }}>
        {linhas.map((l, i) => {
          const a = suave(k, l.t0, l.t0 + 0.45);
          return <div key={i} style={{ opacity: a, transform: `translateY(${(1 - a) * 26}px)` }}>{l.p}</div>;
        })}
      </div>
      {/* celular pequeno com a tela inicial (nome borrado), flutuando de leve */}
      <div style={{ position: "absolute", left: 445, top: 900 + flut, width: 190, height: 380 }}>
        <Celular m={mini} t={t} />
      </div>
      {/* logo com o slogan (o próprio logo traz "CONECTANDO CONFIANÇA À SUA CONVENIÊNCIA!") */}
      <Img src={staticFile("vo/logo-transparente.png")} style={{ position: "absolute", left: 540 - 320, top: 1320, width: 640, height: 640 * 119 / 467,
        opacity: suave(k, 3.0, 3.12), transform: `scale(${escLogo})` }} />
    </AbsoluteFill>
  );
};

export const Vo: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const { quadro, kb } = origem(t);
  const des = suave(t, FIM_CENAS, INICIO_FINAL + 0.2); // último quadro desfoca e escurece
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ transform: `scale(${kb})`, filter: des > 0 ? `blur(${des * 18}px) brightness(${1 - 0.45 * des})` : undefined }}>
        <Freeze frame={quadro}>
          <OffthreadVideo src={staticFile("vo/original.mp4")} muted />
        </Freeze>
      </AbsoluteFill>
      {MOCKUPS.map((m, i) => <Celular key={i} m={m} t={t} />)}
      {SELOS.map((s, i) => <Selo key={i} s={s} t={t} />)}
      <Brilho t={t} />
      <TelaFinal t={t} />
      <Audio src={staticFile("vo/audio-final.wav")} />
    </AbsoluteFill>
  );
};
