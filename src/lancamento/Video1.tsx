import { AbsoluteFill, Audio, Freeze, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import "../fontes";
import cantos5 from "./v1-cena5-cantos.json";
import telaA from "./v1-tela-A.json";
import { AirFryer, DUR_TELA_APP, DUR_TELA_FORM, Faiscas, Selo, suave, TelaApp, TelaFormulario } from "./comum";
import { MAGENTA, MARINHO } from "./marca";

// Vídeo 1 "Tem algo chegando": cenas em câmera lenta leve (public/lancamento/v1/*.mp4, minterpolate),
// mergulho na tela, interrogações, air fryer no clarão, formulário dentro da tela (cena5.mp4) e telas finais.
const FPS = 30;
// [início no vídeo final (s), arquivo, nº de quadros]
const CLIPES: [number, string, number][] = [[0, "A", 139], [139 / 30, "B", 287], [426 / 30, "C1", 80], [506 / 30, "C2", 46]];
const T_HOLD = 552 / 30, T_C5 = 20.8, T_FIM_C5 = 29.6, T_FORM = 30.1, T_APP = T_FORM + DUR_TELA_FORM, T_TOTAL = T_APP + DUR_TELA_APP;
export const DURACAO_V1 = Math.round(T_TOTAL * FPS);

const Clip: React.FC<{ arq: string; q: number; z?: number; ox?: number; oy?: number; estilo?: React.CSSProperties }> = ({ arq, q, z = 1, ox = 540, oy = 960, estilo }) => (
  <AbsoluteFill style={{ transform: `scale(${z})`, transformOrigin: `${ox}px ${oy}px`, ...estilo }}>
    <Freeze frame={q}><OffthreadVideo src={staticFile(`lancamento/v1/${arq}.mp4`)} muted /></Freeze>
  </AbsoluteFill>
);

// pontos de interrogação brilhantes (cena 3), longe da receita (x 120–870, y 520–1370)
const PERG = [[90, 380, 0.0, 96], [960, 300, 0.35, 80], [190, 1520, 0.7, 88], [930, 1640, 1.0, 104], [540, 240, 1.3, 70], [70, 900, 1.6, 64], [1010, 980, 1.9, 72]];
const Interrogacoes: React.FC<{ t: number }> = ({ t }) => (
  <>
    {PERG.map(([x, y, d, s], i) => {
      const t0 = 10.8 + d; const k = t - t0;
      if (k < 0 || t > 14.35) return null;
      const op = suave(t, t0, t0 + 0.4) * (1 - suave(t, 13.9, 14.3));
      return (
        <div key={i} style={{ position: "absolute", left: x - s / 2, top: y - s / 2 - k * 22, width: s, height: s * 1.2, opacity: op,
          transform: `rotate(${10 * Math.sin(k * 1.3 + i)}deg) scale(${0.7 + 0.3 * suave(t, t0, t0 + 0.5)})`,
          fontFamily: "Montserrat, sans-serif", fontWeight: 900, fontSize: s, lineHeight: 1, textAlign: "center",
          color: i % 2 ? "#FFFFFF" : "#FF8BF7", textShadow: `0 0 18px ${MAGENTA}, 0 0 36px rgba(248,17,239,0.6)` }}>?</div>
      );
    })}
  </>
);

const Cenas: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  // 1) clipes em câmera lenta
  if (t < T_HOLD) {
    const i = CLIPES.findIndex(([t0], k) => t < (CLIPES[k + 1]?.[0] ?? T_HOLD));
    const [t0, arq, n] = CLIPES[i]; const q = Math.min(n - 1, f - Math.round(t0 * FPS));
    if (arq === "A") { // mergulho: zoom para dentro da tela acesa nos últimos 0,6 s
      const z = 1 + 0.6 * suave(t, 4.03, 4.63); return <Clip arq="A-tela" q={Math.max(q, 3)} z={z} ox={540} oy={940} />;
    }
    if (arq === "B") {
      const k = t - t0; const dz = suave(t, t0, t0 + 0.35); // o mundo mágico entra ainda "dentro" do mergulho
      const kb = 1 + 0.05 * (k / 9.57);
      return (
        <AbsoluteFill>
          <Clip arq="B" q={q} z={kb * (1.12 - 0.12 * dz)} />
          {k < 0.27 ? <AbsoluteFill style={{ opacity: 1 - k / 0.27 }}><Clip arq="A-tela" q={138} z={1.6} ox={540} oy={940} /></AbsoluteFill> : null}
          <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 50%, rgba(255,230,255,0.9), rgba(255,230,255,0) 60%)", opacity: k < 0.3 ? 1 - k / 0.3 : 0 }} />
        </AbsoluteFill>
      );
    }
    return <Clip arq={arq} q={q} z={1 + 0.03 * suave(t, 14.2, 18.4)} />;
  }
  // 2) clarão segurado com zoom lento e luz pulsando (air fryer por cima)
  if (t < T_C5) {
    const z = 1.03 + 0.06 * suave(t, T_HOLD, T_C5);
    return (
      <AbsoluteFill>
        <Clip arq="C2" q={45} z={z} />
        <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 52%, rgba(255,240,255,0.55), rgba(255,240,255,0) 55%)",
          opacity: 0.6 + 0.4 * Math.sin((t - T_HOLD) * 2.2) }} />
      </AbsoluteFill>
    );
  }
  // 3) cena 5 com o formulário (ou o último quadro, durante a transição para a tela final)
  const q5 = Math.min(263, f - Math.round(T_C5 * FPS));
  return (
    <AbsoluteFill>
      <AbsoluteFill><Freeze frame={q5}><OffthreadVideo src={staticFile("lancamento/v1/cena5.mp4")} muted /></Freeze></AbsoluteFill>
    </AbsoluteFill>
  );
};

// selo do app sobre o celular da cena 1 (tela inicial do app)
const SeloCena1: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const op = suave(t, 1.3, 1.65) * (1 - suave(t, 3.7, 4.0)); if (op <= 0) return null;
  const q = (telaA as Record<string, number[][]>)[String(Math.min(138, f))]; if (!q) return null;
  return <Selo tipo="app" x={Math.min(q[1][0] + 30, 1044) - 428} y={q[1][1] - 70} op={op} escala={0.9} />;
};
const SeloTela: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  if (t < T_C5 + 0.2 || t > T_FIM_C5 + 0.4) return null;
  const q = (cantos5 as Record<string, number[][]>)[String(Math.min(f, Math.round(T_C5 * FPS) + 263))];
  if (!q) return null;
  const [tl, tr] = q; const op = suave(t, T_C5 + 0.4, T_C5 + 0.8) * (1 - suave(t, T_FIM_C5 - 0.1, T_FIM_C5 + 0.2));
  const w = tr[0] - tl[0];
  return <Selo tipo="sorteio" x={tr[0] - 360 * (w / 480)} y={tr[1] - 74 * (w / 480)} op={op} escala={w / 480} />;
};

export const Video1: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS;
  const dis = suave(t, T_FIM_C5, T_FORM); // desfoca/escurece e dissolve na tela do formulário
  const branco = t > 20.45 && t < 21.15 ? (t < T_C5 ? suave(t, 20.45, T_C5) : 1 - suave(t, T_C5, 21.15)) : 0;
  const wipe = t >= T_APP - 0.35 && t < T_APP + 0.35 ? (t < T_APP ? suave(t, T_APP - 0.35, T_APP) : 1 - suave(t, T_APP, T_APP + 0.35)) : 0;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {t < T_FORM ? (
        <AbsoluteFill style={{ filter: dis > 0 ? `blur(${dis * 18}px) brightness(${1 - 0.45 * dis})` : undefined }}>
          <Cenas t={t} f={f} />
          <Interrogacoes t={t} />
          {t > 17.3 && t < T_C5 + 0.1 ? (
            <AbsoluteFill style={{ opacity: 1 - suave(t, 20.55, 20.8) }}>
              <AirFryer t={t} x={540} y={930} largura={600} t0={17.41} entrada="sobe" brilho={1.3} sombra={false}
                vista={(tt) => suave(tt, 18.6, 19.4) * (1 - suave(tt, 20.0, 20.5)) * 1} />
            </AbsoluteFill>
          ) : null}
          <SeloTela t={t} f={f} />
          <SeloCena1 t={t} f={f} />
        </AbsoluteFill>
      ) : null}
      {t >= T_FIM_C5 && t < T_APP ? <AbsoluteFill style={{ opacity: t < T_FORM ? dis : 1 }}><TelaFormulario t={Math.max(0, t - T_FORM)} /></AbsoluteFill> : null}
      {t >= T_APP ? <TelaApp t={t - T_APP} /> : null}
      {wipe > 0 ? <AbsoluteFill style={{ background: `linear-gradient(160deg, ${MAGENTA} 0%, ${MARINHO} 70%)`, opacity: wipe }} /> : null}
      {branco > 0 ? <AbsoluteFill style={{ background: "#FFF3FD", opacity: branco }} /> : null}
      <Audio src={staticFile("lancamento/v1/audio-final.wav")} />
    </AbsoluteFill>
  );
};

// telas finais avulsas (iguais nos 5 vídeos)
export const TelaFormularioAvulsa: React.FC = () => { const f = useCurrentFrame(); return (<AbsoluteFill><TelaFormulario t={f / FPS} /><Audio src={staticFile("lancamento/tela-formulario.wav")} /></AbsoluteFill>); };
export const TelaAppAvulsa: React.FC = () => { const f = useCurrentFrame(); return (<AbsoluteFill><TelaApp t={f / FPS} /><Audio src={staticFile("lancamento/tela-app.wav")} /></AbsoluteFill>); };
export const DURACAO_TELA_FORM = Math.round(DUR_TELA_FORM * FPS), DURACAO_TELA_APP = Math.round(DUR_TELA_APP * FPS);
