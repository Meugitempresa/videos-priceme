import { AbsoluteFill, Audio, Freeze, OffthreadVideo, staticFile, useCurrentFrame } from "remotion";
import "../fontes";
import { AirFryer, DUR_TELA_APP, DUR_TELA_FORM, Selo, suave, TelaApp, TelaFormulario } from "./comum";
import { MAGENTA, MARINHO } from "./marca";

// Vídeo 3 "O desafio do cafezinho": base = video_3 com o formulário na tela do celular (v3-telas.json).
// Fala 3: panorâmica para a esquerda revelando a air fryer na mesma mesa (o trecho novo à esquerda é a própria
// cena espelhada; a emenda fica atrás da air fryer). Fala 6: a câmera recua um pouco (bordas = a própria cena
// desfocada, como o fundo já é) e a air fryer aparece ao lado da xícara.
const FPS = 30;
const T_FIM = 26.75, T_FORM = T_FIM + 0.4, T_APP = T_FORM + DUR_TELA_FORM, T_TOTAL = T_APP + DUR_TELA_APP;
export const DURACAO_V3 = Math.round(T_TOTAL * FPS);
const QUENTE = "sepia(0.18) saturate(1.15) brightness(1.06) contrast(0.96)"; // luz quente da manhã
const Base: React.FC<{ q: number; estilo?: React.CSSProperties }> = ({ q, estilo }) => (
  <AbsoluteFill style={estilo}><Freeze frame={q}><OffthreadVideo src={staticFile("lancamento/v3-base-cam.mp4")} muted /></Freeze></AbsoluteFill>
);

export const Video3: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS; const q = Math.min(802, f);
  const dis = suave(t, T_FIM, T_FORM);
  const wipe = t >= T_APP - 0.35 && t < T_APP + 0.35 ? (t < T_APP ? suave(t, T_APP - 0.35, T_APP) : 1 - suave(t, T_APP, T_APP + 0.35)) : 0;
  // fala 3: panorâmica (embutida em v3-base-cam.mp4, dx = 400 px); a air fryer acompanha o deslocamento
  const dx = t >= 9.07 && t < 13.9 ? 400 * suave(t, 10.75, 11.45) : 0;
  const cena = (
    <AbsoluteFill>
      <Base q={q} />
      {dx > 0 ? <AirFryer t={t} x={dx - 155} y={1005} largura={420} t0={10.7} entrada="fixa" filtro={QUENTE} brilho={suave(t, 11.5, 12.0) * 0.9} /> : null}
      {t >= 22.4 ? <AirFryer t={t} x={240} y={1172} largura={400} t0={22.45} entrada="pop" filtro={QUENTE} /> : null}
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
