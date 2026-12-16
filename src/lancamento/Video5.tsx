import { AbsoluteFill, Audio, Freeze, OffthreadVideo, staticFile, useCurrentFrame } from "remotion";
import "../fontes";
import { Celular } from "../receita/Receita";
import { Mockup, REC } from "../receita/mockups";
import { AirFryer, DUR_TELA_APP, DUR_TELA_FORM, Faiscas, Selo, suave, TelaApp, TelaFormulario } from "./comum";
import { MAGENTA, MARINHO } from "./marca";

// Vídeo 5 "O presente esperando o dono": chuva de interrogações, air fryer saindo da caixa, celular flutuante
// com o formulário; na fala 6 a air fryer fica em primeiro plano sobre a mesa, à esquerda da caixa (sem recuo de câmera).
const FPS = 30;
const T_FIM = 24.95, T_FORM = T_FIM + 0.4, T_APP = T_FORM + DUR_TELA_FORM, T_TOTAL = T_APP + DUR_TELA_APP;
export const DURACAO_V5 = Math.round(T_TOTAL * FPS);
(REC as Record<string, { src: string; w: number; h: number }>)["sorteio"] = { src: "lancamento/form-sorteio-limpo.mp4", w: 436, h: 674 };
const QUENTE = "sepia(0.14) saturate(1.1) brightness(1.05)";

// chuva de interrogações (fala 2): caem girando nas laterais e no alto, longe do rosto da caixa
const CORES = ["#FF8BF7", "#FFFFFF", "#FFD36B"];
const Chuva: React.FC<{ t: number }> = ({ t }) => {
  if (t < 4.5 || t > 7.3) return null;
  const fora = 1 - suave(t, 6.7, 7.2);
  return (
    <>
      {Array.from({ length: 34 }, (_, i) => {
        const lado = i % 3; const x = lado === 0 ? 30 + (i * 37) % 180 : lado === 1 ? 870 + (i * 53) % 170 : 260 + (i * 97) % 560;
        const t0 = 4.5 + (i * 0.083) % 1.5; const k = t - t0; if (k < 0) return null;
        const yMax = lado === 2 ? 560 : 1850; const y = -80 + k * (lado === 2 ? 260 : 520);
        if (y > yMax) return null;
        const s = 64 + (i * 13) % 48; const op = Math.min(1, k / 0.3) * fora * (lado === 2 ? Math.max(0, 1 - y / yMax) * 1.4 : 1);
        return (
          <div key={i} style={{ position: "absolute", left: x, top: y, width: s, opacity: Math.min(1, op), transform: `rotate(${(k * 90 + i * 40) % 360}deg)`,
            fontFamily: "Montserrat, sans-serif", fontWeight: 900, fontSize: s, lineHeight: 1, textAlign: "center", color: CORES[i % 3],
            textShadow: `0 0 16px ${i % 3 === 2 ? "#FFB800" : MAGENTA}` }}>?</div>
        );
      })}
    </>
  );
};
const MF: Mockup = { rec: "sorteio" as never, entra: 12.3, sai: 16.7, x: 46, y: 640, largura: 300, lado: "esquerda",
  clips: [{ t0: 12.3, t1: 17.3, q0: 120, q1: 260 }], zooms: [{ t: 0, z: 1, x: 218, y: 337 }], aneis: [], brilhos: [] };
const MF2: Mockup = { rec: "sorteio" as never, entra: 23.15, sai: 24.95, x: 46, y: 170, largura: 250, lado: "esquerda",
  clips: [{ t0: 23.15, t1: 25.5, q0: 0, q1: 40 }], zooms: [{ t: 0, z: 1, x: 218, y: 337 }], aneis: [], brilhos: [] };
const SeloMock: React.FC<{ m: Mockup; t: number }> = ({ m, t }) => {
  const op = suave(t, m.entra + 0.2, m.entra + 0.5) * (1 - suave(t, m.sai - 0.1, m.sai + 0.2)); if (op <= 0) return null;
  return <Selo tipo="sorteio" x={m.x + m.largura + 40 - 372} y={m.y - 50} op={op} escala={0.74} />;
};

export const Video5: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS; const q = Math.min(748, f);
  const dis = suave(t, T_FIM, T_FORM);
  const wipe = t >= T_APP - 0.35 && t < T_APP + 0.35 ? (t < T_APP ? suave(t, T_APP - 0.35, T_APP) : 1 - suave(t, T_APP, T_APP + 0.35)) : 0;
  // fala 3: a air fryer sobe de dentro da caixa (pela fresta da tampa) até ficar grande no alto, sobre a caixa
  const sobe = suave(t, 9.4, 10.6);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {t < T_FORM ? (
        <AbsoluteFill style={{ filter: dis > 0 ? `blur(${dis * 18}px) brightness(${1 - 0.45 * dis})` : undefined }}>
          <AbsoluteFill><Freeze frame={q}><OffthreadVideo src={staticFile("lancamento/video_5.mp4")} muted /></Freeze></AbsoluteFill>
          <Chuva t={t} />
          {t > 9.3 && t < 12.2 ? (
            <AbsoluteFill style={{ opacity: 1 - suave(t, 11.85, 12.1) }}>
              <div style={{ position: "absolute", left: 340, top: 560, width: 560, height: 260, borderRadius: 999, opacity: 0.7 * suave(t, 9.2, 9.6),
                background: "radial-gradient(closest-side, rgba(255,240,250,0.95), rgba(255,180,240,0.4) 55%, rgba(255,180,240,0))", filter: "blur(10px)" }} />
              <AirFryer t={t} x={620} y={880 - 470 * sobe} largura={250 + 200 * sobe} t0={9.4} entrada="fixa" brilho={1.2} sombra={false} filtro={QUENTE} />
              <div style={{ position: "absolute", left: 300, top: 120, width: 640, height: 640 }}><Faiscas t={t} w={640} h={640} n={18} cor="#FFF2C9" /></div>
            </AbsoluteFill>
          ) : null}
          {t >= 20.5 ? <AirFryer t={t} x={235} y={1515} largura={430} t0={20.85} entrada="pop" filtro={QUENTE} /> : null}
          <Celular m={MF} t={t} /><SeloMock m={MF} t={t} />
          <Celular m={MF2} t={t} /><SeloMock m={MF2} t={t} />
        </AbsoluteFill>
      ) : null}
      {t >= T_FIM && t < T_APP ? <AbsoluteFill style={{ opacity: t < T_FORM ? dis : 1 }}><TelaFormulario t={Math.max(0, t - T_FORM)} /></AbsoluteFill> : null}
      {t >= T_APP ? <TelaApp t={t - T_APP} /> : null}
      {wipe > 0 ? <AbsoluteFill style={{ background: `linear-gradient(160deg, ${MAGENTA} 0%, ${MARINHO} 70%)`, opacity: wipe }} /> : null}
      <Audio src={staticFile("lancamento/v5-audio.wav")} />
    </AbsoluteFill>
  );
};
