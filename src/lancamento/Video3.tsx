import { AbsoluteFill, Audio, Freeze, OffthreadVideo, staticFile, useCurrentFrame } from "remotion";
import "../fontes";
import { AirFryer, DUR_TELA_APP, DUR_TELA_FORM, Selo, suave, TelaApp, TelaFormulario } from "./comum";
import { MAGENTA, MARINHO } from "./marca";

// Vídeo 3 "O desafio do cafezinho": base = video_3 com o formulário na tela do celular (v3-telas.json).
// Falas 3 e 6: a air fryer flutua, brilhante, acima da xícara (pedido da cliente), sem zoom e sem bordas.
const FPS = 30;
const T_FIM = 26.75, T_FORM = T_FIM + 0.4, T_APP = T_FORM + DUR_TELA_FORM, T_TOTAL = T_APP + DUR_TELA_APP;
export const DURACAO_V3 = Math.round(T_TOTAL * FPS);
const QUENTE = "sepia(0.18) saturate(1.15) brightness(1.06) contrast(0.96)"; // luz quente da manhã
const Base: React.FC<{ q: number; estilo?: React.CSSProperties }> = ({ q, estilo }) => (
  <AbsoluteFill style={estilo}><Freeze frame={q}><OffthreadVideo src={staticFile("lancamento/v3-base.mp4")} muted /></Freeze></AbsoluteFill>
);

export const Video3: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS; const q = Math.min(802, f);
  const dis = suave(t, T_FIM, T_FORM);
  const wipe = t >= T_APP - 0.35 && t < T_APP + 0.35 ? (t < T_APP ? suave(t, T_APP - 0.35, T_APP) : 1 - suave(t, T_APP, T_APP + 0.35)) : 0;
  // falas 3 e 6: a air fryer surge flutuando, brilhante, ACIMA da xícara (no espaço da janela), sem tocar as bordas
  // do quadro e sem cobrir a xícara nem o rosto; a cena fica sem zoom e sem nada borrado
  const cena = (
    <AbsoluteFill>
      <Base q={q} />
      {t >= 10.9 && t < 13.95 ? <AbsoluteFill style={{ opacity: 1 - suave(t, 13.6, 13.9) }}>
        <AirFryer t={t} x={540} y={350} largura={400} t0={11.15} entrada="pop" sombra={false} brilho={1.6} filtro={`${QUENTE} drop-shadow(0 0 14px rgba(255,236,200,0.95)) drop-shadow(0 0 34px rgba(255,140,230,0.6))`} /></AbsoluteFill> : null}
      {t >= 22.3 ? <AirFryer t={t} x={540} y={350} largura={400} t0={22.45} entrada="pop" sombra={false} brilho={1.6} filtro={`${QUENTE} drop-shadow(0 0 14px rgba(255,236,200,0.95)) drop-shadow(0 0 34px rgba(255,140,230,0.6))`} /> : null}
    </AbsoluteFill>
  );
  const selo = suave(t, 14.2, 14.55) * (1 - suave(t, 21.6, 21.9));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {t < T_FORM ? (
        <AbsoluteFill style={{ filter: dis > 0 ? `blur(${dis * 18}px) brightness(${1 - 0.45 * dis})` : undefined }}>
          {cena}
          {selo > 0 ? <Selo tipo="sorteio" x={44} y={532} op={selo} escala={0.95} /> : null}
        </AbsoluteFill>
      ) : null}
      {t >= T_FIM && t < T_APP ? <AbsoluteFill style={{ opacity: t < T_FORM ? dis : 1 }}><TelaFormulario t={Math.max(0, t - T_FORM)} /></AbsoluteFill> : null}
      {t >= T_APP ? <TelaApp t={t - T_APP} /> : null}
      {wipe > 0 ? <AbsoluteFill style={{ background: `linear-gradient(160deg, ${MAGENTA} 0%, ${MARINHO} 70%)`, opacity: wipe }} /> : null}
      <Audio src={staticFile("lancamento/v3-audio.wav")} />
    </AbsoluteFill>
  );
};
