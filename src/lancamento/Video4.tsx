import { AbsoluteFill, Audio, Freeze, OffthreadVideo, staticFile, useCurrentFrame } from "remotion";
import "../fontes";
import tela from "./v4-tela.json";
import { Celular } from "../receita/Receita";
import { Mockup, REC } from "../receita/mockups";
import { AirFryer, DUR_TELA_APP, DUR_TELA_FORM, Selo, suave, TelaApp, TelaFormulario } from "./comum";
import { MAGENTA, MARINHO } from "./marca";

// Vídeo 4 "Chega de fritura respingando": só air fryer + gravações, com aproximações no ritmo da conversa.
const FPS = 30;
const T_FIM = 31.55, T_FORM = T_FIM + 0.4, T_APP = T_FORM + DUR_TELA_FORM, T_TOTAL = T_APP + DUR_TELA_APP;
export const DURACAO_V4 = Math.round(T_TOTAL * FPS);
(REC as Record<string, { src: string; w: number; h: number }>)["sorteio"] = { src: "lancamento/form-sorteio-limpo.mp4", w: 436, h: 674 };
const QUENTE = "sepia(0.12) saturate(1.1) brightness(1.04)";

// aproximações: [início, fim, zoom, x, y] — no rosto de quem fala (esposa ~ (300,600), marido ~ (800,520)) ou no celular
const PUNCH: [number, number, number, number, number][] = [
  [0.0, 3.2, 1.08, 470, 700], [3.4, 6.9, 1.07, 760, 600], [7.9, 10.1, 1.08, 300, 620], [10.2, 14.1, 1.16, 850, 900],
  [14.4, 17.2, 1.06, 760, 560], [19.4, 21.2, 1.08, 330, 640], [21.6, 24.4, 1.06, 760, 560], [26.3, 28.2, 1.07, 330, 640], [28.8, 31.55, 1.06, 320, 640],
];
const camera = (t: number) => {
  for (const [a, b, z, x, y] of PUNCH) if (t >= a - 0.1 && t <= b + 0.5) {
    const k = suave(t, a, a + 0.5) * (1 - suave(t, b, b + 0.5)); return { z: 1 + (z - 1) * k, x, y };
  }
  return { z: 1, x: 540, y: 960 };
};
const M7: Mockup = { rec: "sorteio" as never, entra: 22.6, sai: 24.6, x: 40, y: 110, largura: 260, lado: "esquerda",
  clips: [{ t0: 22.6, t1: 25.2, q0: 130, q1: 200 }], zooms: [{ t: 0, z: 1, x: 218, y: 337 }], aneis: [], brilhos: [] };
const M9: Mockup = { rec: "sorteio" as never, entra: 28.75, sai: 31.3, x: 40, y: 110, largura: 260, lado: "esquerda",
  clips: [{ t0: 28.75, t1: 31.9, q0: 380, q1: 470 }], zooms: [{ t: 0, z: 1, x: 218, y: 337 }], aneis: [], brilhos: [] };
const SeloMock: React.FC<{ m: Mockup; t: number }> = ({ m, t }) => {
  const op = suave(t, m.entra + 0.2, m.entra + 0.5) * (1 - suave(t, m.sai - 0.1, m.sai + 0.2)); if (op <= 0) return null;
  return <Selo tipo="sorteio" x={m.x + m.largura + 30 - 372} y={m.y - 50} op={op} escala={0.74} />;
};

export const Video4: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS; const q = Math.min(946, f);
  const { z, x, y } = camera(t);
  const dis = suave(t, T_FIM, T_FORM);
  const wipe = t >= T_APP - 0.35 && t < T_APP + 0.35 ? (t < T_APP ? suave(t, T_APP - 0.35, T_APP) : 1 - suave(t, T_APP, T_APP + 0.35)) : 0;
  // selo do app sobre a tela do marido (fala 4), acompanhando o aparelho; posição levada pelo zoom de câmera
  const qt = (tela as Record<string, number[][]>)[String(f)];
  // selos sobre a tela do celular do marido: sorteio (falas 2–3 e 5) e app (fala 4)
  const FASES: [number, number, "sorteio" | "app"][] = [[3.5, 9.9, "sorteio"], [10.4, 14.0, "app"], [14.55, 19.0, "sorteio"]];
  const fase = FASES.find(([a, b]) => t > a - 0.1 && t < b + 0.3);
  const seloOp = fase ? suave(t, fase[0], fase[0] + 0.3) * (1 - suave(t, fase[1] - 0.3, fase[1])) : 0;
  let seloXY: [number, number] | null = null;
  if (qt && seloOp > 0 && fase) {
    const px = x + (qt[1][0] - x) * z, py = y + (qt[1][1] - y) * z;
    seloXY = [Math.min(px + 40, 1044) - (fase[2] === "app" ? 428 : 372), py - 70];
  }
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {t < T_FORM ? (
        <AbsoluteFill style={{ filter: dis > 0 ? `blur(${dis * 18}px) brightness(${1 - 0.45 * dis})` : undefined }}>
          <AbsoluteFill style={{ transform: `scale(${z})`, transformOrigin: `${x}px ${y}px` }}>
            <Freeze frame={q}><OffthreadVideo src={staticFile("lancamento/v4-base.mp4")} muted /></Freeze>
          </AbsoluteFill>
          {/* fala 5 e fala 9: air fryer sobre a bancada, no lado do marido (abaixo dos rostos) */}
          {t > 17.3 && t < 19.4 ? <AbsoluteFill style={{ opacity: 1 - suave(t, 19.05, 19.3) }}>
            <AirFryer t={t} x={770} y={1470} largura={440} t0={17.38} entrada="sobe" filtro={QUENTE} vista={(tt) => suave(tt, 18.2, 18.8)} /></AbsoluteFill> : null}
          {t > 28.6 ? <AirFryer t={t} x={770} y={1470} largura={440} t0={28.7} entrada="pop" filtro={QUENTE} /> : null}
          <Celular m={M7} t={t} /><SeloMock m={M7} t={t} />
          <Celular m={M9} t={t} /><SeloMock m={M9} t={t} />
          {seloXY && fase ? <Selo tipo={fase[2]} x={seloXY[0]} y={seloXY[1]} op={seloOp} escala={0.8} /> : null}
        </AbsoluteFill>
      ) : null}
      {t >= T_FIM && t < T_APP ? <AbsoluteFill style={{ opacity: t < T_FORM ? dis : 1 }}><TelaFormulario t={Math.max(0, t - T_FORM)} /></AbsoluteFill> : null}
      {t >= T_APP ? <TelaApp t={t - T_APP} /> : null}
      {wipe > 0 ? <AbsoluteFill style={{ background: `linear-gradient(160deg, ${MAGENTA} 0%, ${MARINHO} 70%)`, opacity: wipe }} /> : null}
      <Audio src={staticFile("lancamento/v4-audio.wav")} />
    </AbsoluteFill>
  );
};
