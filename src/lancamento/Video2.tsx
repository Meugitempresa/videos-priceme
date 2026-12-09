import { AbsoluteFill, Audio, Freeze, OffthreadVideo, staticFile, useCurrentFrame } from "remotion";
import "../fontes";
import cel from "./v2-tela-celular.json";
import mon from "./v2-tela-monitor.json";
import { Celular } from "../receita/Receita";
import { Mockup, REC } from "../receita/mockups";
import { AirFryer, DUR_TELA_APP, DUR_TELA_FORM, Selo, suave, TelaApp, TelaFormulario } from "./comum";
import { MAGENTA, MARINHO } from "./marca";

// Vídeo 2 "Do seu sofá": base = video_2 com o formulário na tela do celular da vovó e o sistema no monitor
// (scripts/origami-telas-compor.py + src/lancamento/v2-telas.json). Aqui: air fryer, celulares flutuantes, selos,
// viradas de assunto (sorteio rosa / app azul-marinho), zoom final que esconde a falha do celular e telas finais.
const FPS = 30;
const T_FIM = 44.4, T_FORM = T_FIM + 0.4, T_APP = T_FORM + DUR_TELA_FORM, T_TOTAL = T_APP + DUR_TELA_APP;
export const DURACAO_V2 = Math.round(T_TOTAL * FPS);
(REC as Record<string, { src: string; w: number; h: number }>)["sorteio"] = { src: "lancamento/form-sorteio-limpo.mp4", w: 436, h: 674 };

const M_SIMULADO: Mockup = { // fala 3: "Eu preencho os dados da minha receita no app..."
  rec: "simulado", entra: 11.62, sai: 14.25, x: 760, y: 250, largura: 290, lado: "direita",
  clips: [{ t0: 11.62, t1: 12.55, q0: 186, q1: 214 }, { t0: 12.55, t1: 13.45, q0: 285, q1: 312 }, { t0: 13.45, t1: 14.7, q0: 432, q1: 466 }],
  zooms: [{ t: 11.62, z: 1.0, x: 171, y: 338 }, { t: 12.2, z: 1.2, x: 100, y: 360 }, { t: 13.2, z: 1.25, x: 80, y: 180 }, { t: 14.2, z: 1.25, x: 220, y: 540 }],
  aneis: [{ de: 11.95, ate: 12.5, x: 92, y: 437, w: 180, h: 26 }, { de: 12.75, ate: 13.35, x: 51, y: 193, w: 40, h: 34 }, { de: 13.85, ate: 14.25, x: 231, y: 547, w: 176, h: 44 }],
  brilhos: [],
};
const M_ETAPAS: Mockup = { // fala 7: "...e o orçamento veio até mim"
  rec: "etapas", entra: 29.55, sai: 33.75, x: 770, y: 280, largura: 280, lado: "direita",
  clips: [{ t0: 29.55, t1: 34.3, q0: 52, q1: 52 }],
  zooms: [{ t: 29.55, z: 1.0, x: 60, y: 411 }, { t: 31.6, z: 1.0, x: 60, y: 411 }, { t: 32.6, z: 1.3, x: 70, y: 411 }],
  aneis: [], brilhos: [{ t: 32.05, x: 47, y: 393, r: 15 }, { t: 32.55, x: 47, y: 429, r: 15 }],
};
const M_FORM: Mockup = { // fala 9: "E o melhor: não precisa comprar nada..."
  rec: "sorteio" as never, entra: 40.75, sai: 44.0, x: 40, y: 330, largura: 270, lado: "esquerda",
  clips: [{ t0: 40.75, t1: 44.4, q0: 380, q1: 490 }],
  zooms: [{ t: 40.75, z: 1.0, x: 218, y: 337 }], aneis: [], brilhos: [],
};

// selo sobre a tela detectada (canto superior direito da tela, acompanhando o aparelho)
const SeloNaTela: React.FC<{ tipo: "sorteio" | "app"; cantos: Record<string, number[][]>; f: number; de: number; ate: number; ref: number }> = ({ tipo, cantos, f, de, ate, ref }) => {
  const t = f / FPS; if (t < de - 0.1 || t > ate + 0.3) return null;
  const q = cantos[String(f)]; if (!q) return null;
  const w = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]); const e = w / ref;
  const op = suave(t, de, de + 0.35) * (1 - suave(t, ate - 0.3, ate));
  const L = tipo === "sorteio" ? 372 : 428; // largura do selo (escala 1); o selo escala a partir do canto direito
  return <Selo tipo={tipo} x={Math.min(q[1][0], 1080 - 36) - L} y={q[1][1] - 66 * e} op={op} escala={e} />;
};
// selo junto de um celular flutuante
const SeloMock: React.FC<{ tipo: "sorteio" | "app"; m: Mockup; t: number }> = ({ tipo, m, t }) => {
  const op = suave(t, m.entra + 0.2, m.entra + 0.55) * (1 - suave(t, m.sai - 0.1, m.sai + 0.2)); if (op <= 0) return null;
  const L = tipo === "sorteio" ? 372 : 428;
  return <Selo tipo={tipo} x={Math.min(m.x + m.largura, 1080 - 36) - L} y={m.y - 52} op={op} escala={0.78} />;
};
// virada de assunto: faixa de luz na cor do assunto que atravessa o quadro (0,7 s)
const Virada: React.FC<{ t: number; t0: number; cor: string }> = ({ t, t0, cor }) => {
  const k = (t - t0) / 0.7; if (k < 0 || k > 1) return null;
  const x = -60 + 220 * suave(k, 0, 1);
  return <AbsoluteFill style={{ background: `linear-gradient(115deg, rgba(0,0,0,0) ${x - 40}%, ${cor} ${x}%, rgba(0,0,0,0) ${x + 40}%)`, opacity: 0.55, mixBlendMode: "screen" }} />;
};

export const Video2: React.FC = () => {
  const f = useCurrentFrame(); const t = f / FPS;
  const q = Math.min(1332, f);
  // zoom de câmera: aproximação lenta nas falas 8–9 (some a borda inferior direita, onde o celular desaparece)
  const z = 1 + 0.1 * suave(t, 39.6, 41.2); const ox = 470, oy = 640;
  const dis = suave(t, T_FIM, T_FORM);
  const wipe = t >= T_APP - 0.35 && t < T_APP + 0.35 ? (t < T_APP ? suave(t, T_APP - 0.35, T_APP) : 1 - suave(t, T_APP, T_APP + 0.35)) : 0;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {t < T_FORM ? (
        <AbsoluteFill style={{ filter: dis > 0 ? `blur(${dis * 18}px) brightness(${1 - 0.45 * dis})` : undefined }}>
          <AbsoluteFill style={{ transform: `scale(${z})`, transformOrigin: `${ox}px ${oy}px` }}>
            <Freeze frame={q}><OffthreadVideo src={staticFile("lancamento/v2-base.mp4")} muted /></Freeze>
            {/* fala 1: air fryer em "Air Fryer Philco" */}
            {t < 8.1 ? <AbsoluteFill style={{ opacity: 1 - suave(t, 7.7, 8.05) }}><AirFryer t={t} x={300} y={1180} largura={470} t0={4.44} entrada="pop" vista={(tt) => suave(tt, 5.6, 6.3)} /></AbsoluteFill> : null}
            {/* falas 8–9: air fryer ao lado da vovó, cobrindo a região onde o celular some */}
            {t > 35.2 ? <AirFryer t={t} x={858} y={1120} largura={440} t0={35.3} entrada="sobe" vista={(tt) => suave(tt, 38.3, 39.0)} /> : null}
          </AbsoluteFill>
          <SeloNaTela tipo="sorteio" cantos={cel as Record<string, number[][]>} f={f} de={0.4} ate={8.0} ref={245} />
          <SeloNaTela tipo="app" cantos={mon as Record<string, number[][]>} f={f} de={23.7} ate={26.75} ref={780} />
          <Celular m={M_SIMULADO} t={t} /><SeloMock tipo="app" m={M_SIMULADO} t={t} />
          <Celular m={M_ETAPAS} t={t} /><SeloMock tipo="app" m={M_ETAPAS} t={t} />
          <Celular m={M_FORM} t={t} /><SeloMock tipo="sorteio" m={M_FORM} t={t} />
          <Virada t={t} t0={8.0} cor={MARINHO} />
          <Virada t={t} t0={34.0} cor={MAGENTA} />
        </AbsoluteFill>
      ) : null}
      {t >= T_FIM && t < T_APP ? <AbsoluteFill style={{ opacity: t < T_FORM ? dis : 1 }}><TelaFormulario t={Math.max(0, t - T_FORM)} /></AbsoluteFill> : null}
      {t >= T_APP ? <TelaApp t={t - T_APP} /> : null}
      {wipe > 0 ? <AbsoluteFill style={{ background: `linear-gradient(160deg, ${MAGENTA} 0%, ${MARINHO} 70%)`, opacity: wipe }} /> : null}
      <Audio src={staticFile("lancamento/v2-audio.wav")} />
    </AbsoluteFill>
  );
};
