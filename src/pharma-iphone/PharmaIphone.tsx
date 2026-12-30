// Tutorial de instalação da pHarma Online no iPhone: gêmeo do tutorial de Android (src/instalacao), nas cores da pHarma.
// Fundo, celular, legendas, setas, anéis, toques, zooms, abertura e encerramento com os mesmos valores da referência;
// todo azul vira tons de #140274 e todo ciano vira magenta #E000CE.
// As telas são camadas recortadas dos prints (scripts/pharma-iphone-camadas.py) e animadas como uma gravação de tela.
import { AbsoluteFill, Audio, Easing, Img, interpolate, staticFile, useCurrentFrame, delayRender, continueRender } from "remotion";
import "../fontes";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import C from "./camadas.json";

// paleta pHarma Online (mesmos papéis das cores da referência)
const COR = {
  azul: "#140274", claro: "#2A1A9C", escuro: "#0B0147", moldura: "#08012E", magenta: "#E000CE", branco: "#FFFFFF",
  caixa: "rgba(11,1,71,0.82)", borda: "rgba(224,0,206,0.35)", contorno: "rgba(11,1,71,0.35)",
};

const espera = delayRender("Inter");
Promise.all(["400", "500"].map((p) => document.fonts.load(`${p} 28px Inter`))).then(() => continueRender(espera));

const FONTE = "Montserrat, sans-serif";
const W = 720, H = 1520, PX = (1080 - W) / 2, PY = 44; // tela do celular, igual à referência
export const INICIO_CARTAO = 36.14;
export const FIM_FALA = 40.2;
export const DURACAO_PHARMA_IPHONE = Math.round((FIM_FALA + 1.1) * 30);

const suave = (t: number, a: number, b: number) =>
  interpolate(t, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
const ios = (t: number, a: number, b: number) => // curva das folhas e telas modais do iOS
  interpolate(t, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.32, 0.72, 0, 1) });
const mola = (p: number) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.exp(-6 * p) * Math.cos(9 * p)); // "spring" do iOS
const img = (n: string) => staticFile(`pharma-iphone/${n}.png`);
type R = number[];
const cx = (r: R) => r[0] + r[2] / 2, cy = (r: R) => r[1] + r[3] / 2;

// ---------------- roteiro (tempos da narração, transcrição palavra por palavra) ----------------
const T = {
  digitaDe: 5.46, digitaAte: 9.4, sugestao: 9.45, ir: 9.65, teclado: 9.8, progDe: 9.95, progAte: 10.95, site: 10.98,
  pontos: 12.34, menuDe: 12.38, compartilhar: 16.58, folhaDe: 16.67, rolarDe: 17.54, rolarAte: 18.5, item: 19.38, modalDe: 19.5,
  adicionar: 24.98, casa: 25.3, icone: 26.74, toqueIcone: 32.42, abreDe: 32.5, abreAte: 32.95,
};
// digitação no ritmo da fala: "orcpharm.app" (5,46–7,70), "/" em "barra" (8,02), "pharmaonline" (8,66–9,40)
const TEXTO = "orcpharm.app/pharmaonline";
const QUANDO = [
  ...Array.from({ length: 12 }, (_, i) => 5.46 + (i * 2.24) / 11),
  8.02,
  ...Array.from({ length: 12 }, (_, i) => 8.66 + (i * 0.74) / 11),
];

type Lado = "cima" | "baixo" | "esquerda" | "direita";
type Destaque = { de: number; ate: number; toque?: number; r: R; raio?: number; margem?: number; seta?: Lado };
// seta e anel 0,3 s antes da palavra; o toque cai na palavra
const DESTAQUES: Destaque[] = [
  { de: 5.16, ate: 9.4, r: C.t1_campo, raio: 37, margem: 0 }, // campo de endereço
  { de: 9.35, ate: 9.8, toque: T.ir, r: C.t1_ir, raio: 14, margem: 2, seta: "baixo" }, // "ir"
  { de: 12.04, ate: 12.55, toque: T.pontos, r: C.t2_pontos, raio: 41, margem: 2, seta: "baixo" }, // três pontinhos
  { de: 16.28, ate: 16.75, toque: T.compartilhar, r: C.t3_compartilhar, raio: 16, margem: 2, seta: "esquerda" }, // Compartilhar
  { de: 19.08, ate: 19.55, toque: T.item, r: C.t4_item, raio: 22, margem: 4, seta: "cima" }, // Adicionar à Tela de Início
  { de: 21.64, ate: 23.9, r: C.t5_toggle, raio: 30, margem: 4 }, // Abrir como app web (sem toque)
  { de: 24.68, ate: 25.25, toque: T.adicionar, r: C.t5_adicionar, raio: 30, margem: 0, seta: "cima" }, // Adicionar
  { de: 27.88, ate: 32.5, toque: T.toqueIcone, r: C.t6_icone, raio: 28, seta: "direita" }, // ícone
  { de: 33.24, ate: 36.1, r: C.t7_fazer, raio: 47, seta: "cima" }, // Fazer meu orçamento (sem toque)
];

// câmera (zoom na tela, como na referência): chaves (t, escala, origem x, origem y), ease-in-out cúbico
const campo = [cx(C.t1_campo), cy(C.t1_campo)], ir = [700, cy(C.t1_ir)], pts = [690, cy(C.t2_pontos)];
// origens de "Compartilhar" e "Adicionar" um pouco à direita do centro, para o anel não sair da tela no zoom
const comp = [640, cy(C.t3_compartilhar)], adic = [690, cy(C.t5_adicionar)], ico = [cx(C.t6_icone), cy(C.t6_icone)];
const CAM: [number, number, number[]][] = [
  [0, 1, campo], [4.95, 1, campo], [5.55, 1.1, campo], [9.2, 1.1, campo], [9.5, 1.1, ir], [9.7, 1.1, ir], [10.2, 1, ir],
  [11.69, 1, pts], [12.29, 1.15, pts], [12.7, 1.15, pts], [14.9, 1.18, comp], [16.8, 1.18, comp], [17.3, 1, comp],
  [24.38, 1, adic], [24.98, 1.12, adic], [25.3, 1.12, adic], [25.8, 1, adic],
  [27.6, 1, ico], [28.2, 1.2, ico], [32.42, 1.2, ico], [32.92, 1, ico],
];
const camera = (t: number) => {
  let i = CAM.findIndex((k) => k[0] > t);
  if (i === -1) return CAM[CAM.length - 1];
  if (i === 0) return CAM[0];
  const [a, za, oa] = CAM[i - 1], [b, zb, ob] = CAM[i];
  const p = suave(t, a, b);
  return [t, za + (zb - za) * p, [oa[0] + (ob[0] - oa[0]) * p, oa[1] + (ob[1] - oa[1]) * p]] as [number, number, number[]];
};

// ---------------- peças ----------------
const Camada: React.FC<{ nome: string; r?: R; style?: React.CSSProperties }> = ({ nome, r, style }) => (
  <Img src={img(nome)} style={{ position: "absolute", left: r ? r[0] : 0, top: r ? r[1] : 0, width: r ? r[2] : W, height: r ? r[3] : H, ...style }} />
);
// escurecimento medido entre os prints (y = a·x + b por canal; os coeficientes vêm em BGR)
const Escurecer: React.FC<{ id: string; k: number[][] }> = ({ id, k }) => (
  <svg width={0} height={0} style={{ position: "absolute" }}>
    <filter id={id} colorInterpolationFilters="sRGB">
      <feComponentTransfer>
        <feFuncR type="linear" slope={k[2][0]} intercept={k[2][1] / 255} />
        <feFuncG type="linear" slope={k[1][0]} intercept={k[1][1] / 255} />
        <feFuncB type="linear" slope={k[0][0]} intercept={k[0][1] / 255} />
      </feComponentTransfer>
    </filter>
  </svg>
);
const mistura = (a: number[][], b: number[][], p: number) => a.map((c, i) => [c[0] + (b[i][0] - c[0]) * p, c[1] + (b[i][1] - c[1]) * p]);
const UM = [[1, 0], [1, 0], [1, 0]];

const Aperto: React.FC<{ r: R; t: number; quando: number; raio?: number; cor?: string }> = ({ r, t, quando, raio = 14, cor = "rgba(0,0,0,0.16)" }) => {
  const k = t - quando;
  if (k < 0 || k > 0.3) return null;
  const a = k < 0.15 ? 1 : 1 - (k - 0.15) / 0.15;
  return <div style={{ position: "absolute", left: r[0], top: r[1], width: r[2], height: r[3], borderRadius: raio, background: cor, opacity: a }} />;
};

// Tela 1: digitação de "priceme.com.br" no campo do Safari
const Digitacao: React.FC<{ t: number }> = ({ t }) => {
  const n = QUANDO.filter((q) => t >= q).length;
  const digitando = n > 0 && t - QUANDO[n - 1] < 0.4;
  const piscaOn = digitando || Math.floor(t / 0.5) % 2 === 0;
  const atual = QUANDO.findIndex((q) => t >= q && t < q + 0.1);
  const tecla = atual >= 0 ? (C.teclas as Record<string, R>)[TEXTO[atual]] : undefined; // "." e "/" vêm do teclado 123: sem balão
  const sug = suave(t, T.sugestao, T.sugestao + 0.15);
  const x = C.t1_texto;
  return (
    <>
      <Camada nome="t1" />
      {sug > 0 ? <Camada nome="t1-sugestao" r={C.t1_sugestao} style={{ opacity: sug }} /> : null}
      {n > 0 ? <Camada nome="t1-x" r={C.t1_x} /> : null}
      <div style={{ position: "absolute", left: x.x, top: x.cy - x.ch / 2, height: x.ch, display: "flex", alignItems: "center",
        fontFamily: "Inter, sans-serif", fontWeight: 400, fontSize: x.tam, color: x.cor, whiteSpace: "pre", letterSpacing: x.esp }}>
        <span>{TEXTO.slice(0, n)}</span>
        <span style={{ display: "inline-block", width: 3, height: x.ch * 0.92, marginLeft: 1, borderRadius: 2, background: x.cursor, opacity: piscaOn ? 1 : 0 }} />
      </div>
      {tecla ? ( // tecla "salta" como no iOS
        <div style={{ position: "absolute", left: tecla[0] - 9, top: tecla[1] - tecla[3] * 0.95, width: tecla[2] + 18, height: tecla[3] * 1.95,
          borderRadius: 14, background: "#fff", boxShadow: "0 2px 6px rgba(0,0,0,0.35)", display: "flex", justifyContent: "center",
          fontFamily: "Inter, sans-serif", fontSize: 54, color: "#000", paddingTop: 6 }}>{TEXTO[atual]}</div>
      ) : null}
      <Aperto r={C.t1_ir} t={t} quando={T.ir} raio={12} cor="rgba(0,0,0,0.22)" />
    </>
  );
};

// Carregamento: teclado descendo, página branca, barra inferior do Safari e progresso azul fino
const Carregando: React.FC<{ t: number }> = ({ t }) => {
  const desce = ios(t, T.teclado, T.teclado + 0.3);
  const prog = interpolate(t, [T.progDe, T.progDe + 0.35, T.progAte], [0, 0.55, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const corte = C.teclas.q[1] - 40;
  const url = C.t2_url, pt = C.t2_pontos, volta = C.t2_volta;
  const vidro: React.CSSProperties = { position: "absolute", background: "rgba(246,246,248,0.96)", boxShadow: "0 6px 20px rgba(0,0,0,0.10), inset 0 0 0 1px rgba(0,0,0,0.06)" };
  return (
    <AbsoluteFill style={{ background: "#fff" }}>
      {t < T.teclado + 0.3 ? (
        <div style={{ position: "absolute", left: 0, top: corte, width: W, height: H - corte, overflow: "hidden", transform: `translateY(${desce * (H - corte)}px)` }}>
          <Img src={img("t1")} style={{ position: "absolute", left: 0, top: -corte, width: W, height: H }} />
        </div>
      ) : null}
      <div style={{ opacity: suave(t, T.teclado + 0.1, T.teclado + 0.3) }}>
        <div style={{ ...vidro, left: volta[0], top: volta[1], width: volta[2], height: volta[3], borderRadius: 99 }}>
          <svg width="100%" height="100%" viewBox="0 0 100 100"><path d="M58 30 L40 50 L58 70" fill="none" stroke="#111" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
        <div style={{ ...vidro, left: url[0], top: url[1], width: url[2], height: url[3], borderRadius: 99, overflow: "hidden",
          display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Inter, sans-serif", fontWeight: 500, fontSize: 27, color: "#111" }}>
          orcpharm.app
          {t >= T.progDe && t < T.site ? <div style={{ position: "absolute", left: 0, bottom: 0, height: 4, width: `${prog * 100}%`, background: "#0075FD", borderRadius: 2 }} /> : null}
        </div>
        <div style={{ ...vidro, left: pt[0], top: pt[1], width: pt[2], height: pt[3], borderRadius: 99, display: "flex", alignItems: "center", justifyContent: "center", gap: 7 }}>
          {[0, 1, 2].map((i) => <div key={i} style={{ width: 8, height: 8, borderRadius: 9, background: "#111" }} />)}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// Site no Safari + menu do ⋯ + folha de compartilhamento + tela "Adicionar à Tela de Início"
const Safari: React.FC<{ t: number }> = ({ t }) => {
  const menuP = interpolate(t, [T.menuDe, T.menuDe + 0.32], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const menuSai = suave(t, T.folhaDe - 0.03, T.folhaDe + 0.12);
  const esc1 = suave(t, T.pontos + 0.02, T.pontos + 0.25), esc2 = suave(t, T.folhaDe, T.folhaDe + 0.4);
  const k = mistura(mistura(UM, C.escurecer_menu, esc1), C.escurecer_folha, esc2);
  const folha = ios(t, T.folhaDe, T.folhaDe + 0.4);
  // rolagem curta da lista com inércia (e volta elástica, porque a lista cabe na folha)
  const rol = t < T.rolarDe ? 0 : t < T.rolarDe + 0.35 ? -42 * Easing.out(Easing.cubic)((t - T.rolarDe) / 0.35)
    : -42 * (1 - Easing.inOut(Easing.cubic)(Math.min(1, (t - T.rolarDe - 0.35) / (T.rolarAte - T.rolarDe - 0.35))));
  const fy = C.t4_folha_y + (1 - folha) * (H - C.t4_folha_y), fh = H - C.t4_folha_y + 40, cab = C.t4_cabecalho_ate;
  const m = C.t3_menu, origem = [cx(C.t2_pontos) - m[0], cy(C.t2_pontos) - m[1]];
  const modal = ios(t, T.modalDe, T.modalDe + 0.45);
  const piscar = Math.floor((t - T.modalDe) / 0.5) % 2 === 0;
  return (
    <AbsoluteFill>
      <Escurecer id="esc" k={k} />
      <Camada nome="t2" style={{ filter: "url(#esc)" }} />
      <Aperto r={C.t2_pontos} t={t} quando={T.pontos} raio={45} cor="rgba(255,255,255,0.35)" />
      {menuP > 0 && menuSai < 1 ? (
        <div style={{ position: "absolute", left: m[0], top: m[1], width: m[2], height: m[3], opacity: Math.min(1, menuP / 0.78) * (1 - menuSai),
          transform: `scale(${0.8 + 0.2 * mola(menuP)})`, transformOrigin: `${origem[0]}px ${origem[1]}px` }}>
          <Camada nome="t3-menu" r={[0, 0, m[2], m[3]]} />
          <Aperto r={[C.t3_compartilhar[0] - m[0], C.t3_compartilhar[1] - m[1], C.t3_compartilhar[2], C.t3_compartilhar[3]]} t={t} quando={T.compartilhar} raio={14} />
        </div>
      ) : null}
      {folha > 0 && modal < 1 ? (
        <div style={{ position: "absolute", left: 0, top: fy, width: W, height: fh }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: W, height: cab, overflow: "hidden" }}>
            <Camada nome="t4-folha" r={[0, 0, W, fh - 40]} />
          </div>
          <div style={{ position: "absolute", left: 0, top: cab, width: W, height: fh - cab, overflow: "hidden" }}>
            <div style={{ position: "absolute", left: 0, top: -cab + rol, width: W, height: fh }}>
              <Camada nome="t4-folha" r={[0, 0, W, fh - 40]} />
              {t >= T.item ? ( // item apertado: escurece no toque e fica assim até a tela seguinte subir
                <div style={{ position: "absolute", left: C.t4_item[0], top: C.t4_item[1] - C.t4_folha_y, width: C.t4_item[2], height: C.t4_item[3],
                  borderRadius: 22, background: "rgba(0,0,0,0.14)", opacity: suave(t, T.item, T.item + 0.08) }} />
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
      {modal > 0 ? (
        <div style={{ position: "absolute", left: 0, top: (1 - modal) * H, width: W, height: H }}>
          <Camada nome="t5" />
          {t > T.modalDe + 0.45 && piscar ? <div style={{ position: "absolute", left: C.t5_cursor[0], top: C.t5_cursor[1], width: 3.4, height: C.t5_cursor[3], borderRadius: 2, background: "#0075FD" }} /> : null}
          <Aperto r={C.t5_adicionar} t={t} quando={T.adicionar} raio={30} cor="rgba(0,60,160,0.18)" />
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

// Tela de Início: ícone com "pulo" (0 → 110 % → 100 %); toque; o app abre crescendo a partir do ícone
const Inicio: React.FC<{ t: number }> = ({ t }) => {
  const p = (t - T.icone) / 0.35;
  const esc = p <= 0 ? 0 : p < 0.6 ? 1.1 * Easing.out(Easing.cubic)(p / 0.6) : 1.1 - 0.1 * Easing.inOut(Easing.cubic)((p - 0.6) / 0.4);
  const e = Math.min(esc, 1.1);
  const ic = C.t6_icone, rt = C.t6_rotulo;
  const a = ios(t, T.abreDe, T.abreAte);
  const x0 = ic[0] * (1 - a), y0 = ic[1] * (1 - a), w = ic[2] + (W - ic[2]) * a, h = ic[3] + (H - ic[3]) * a;
  return (
    <AbsoluteFill>
      <Camada nome="t6" />
      {t >= T.icone ? (
        <div style={{ transform: `scale(${p >= 1 ? 1 : e})`, transformOrigin: `${cx(ic)}px ${cy(ic)}px`, position: "absolute", inset: 0 }}>
          <Camada nome="t6-icone" r={ic} />
          <Camada nome="t6-rotulo" r={rt} />
          <Aperto r={ic} t={t} quando={T.toqueIcone} raio={32} cor="rgba(0,0,0,0.3)" />
        </div>
      ) : null}
      {a > 0 ? (
        <div style={{ position: "absolute", left: x0, top: y0, width: w, height: h, borderRadius: 32 * (1 - a) + 42 * a, overflow: "hidden",
          opacity: Math.min(1, a / 0.15) }}>
          <Img src={img("t7")} style={{ position: "absolute", left: 0, top: 0, width: w, height: h }} />
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

// Barra de status única (do print 1) e barrinha de início: mesma posição em todas as telas
const Sistema: React.FC<{ clara: boolean }> = ({ clara }) => (
  <>
    <Img src={img(clara ? "barra-preta" : "barra-branca")} style={{ position: "absolute", left: 0, top: C.barra.y, width: W, height: C.barra.h }} />
    <div style={{ position: "absolute", left: C.ilha[0], top: C.ilha[1], width: C.ilha[2], height: C.ilha[3], borderRadius: 99, background: "#000" }} />
    <div style={{ position: "absolute", left: (W - C.inicio.w) / 2, top: H - 15 - C.inicio.h / 2, width: C.inicio.w, height: C.inicio.h,
      borderRadius: 9, background: clara ? "#000" : "#fff" }} />
  </>
);

const Tela: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.teclado) return <Digitacao t={t} />;
  if (t < T.site) return <Carregando t={t} />;
  if (t < T.casa + 0.2) {
    const d = suave(t, T.casa, T.casa + 0.2);
    return (
      <>
        <Safari t={t} />
        {d > 0 ? <AbsoluteFill style={{ opacity: d }}><Inicio t={t} /></AbsoluteFill> : null}
      </>
    );
  }
  return <Inicio t={t} />;
};
const telaClara = (t: number) =>
  t < T.site ? true : t < T.modalDe + 0.25 ? false : t < T.casa + 0.1 ? true : false;

// ---------------- destaques: mesmos anel, seta e toque da referência ----------------
const Seta: React.FC<{ lado: Lado; x: number; y: number; w: number; h: number; a: number; t: number }> = ({ lado, x, y, w, h, a, t }) => {
  const v = 10 * Math.sin(t * 8);
  const rot = { cima: 0, baixo: 180, esquerda: 90, direita: -90 }[lado];
  const pos = lado === "cima" ? { left: x - 28, top: y + h / 2 + 22 + v }
    : lado === "baixo" ? { left: x - 28, top: y - h / 2 - 90 - v }
    : lado === "esquerda" ? { left: x - w / 2 - 100 - v, top: y - 28 }
    : { left: x + w / 2 + 44 + v, top: y - 28 }; // à direita do alvo, apontando para a esquerda
  return (
    <svg width={56} height={64} viewBox="0 0 56 64" style={{ position: "absolute", ...pos, opacity: a,
      transform: `rotate(${rot}deg)`, filter: "drop-shadow(0 3px 6px rgba(0,0,0,0.5))" }}>
      <path d="M28 2 L54 32 L38 32 L38 62 L18 62 L18 32 L2 32 Z" fill={COR.magenta} stroke="#fff" strokeWidth={3} strokeLinejoin="round" />
    </svg>
  );
};
const Destaques: React.FC<{ t: number }> = ({ t }) => (
  <>
    {DESTAQUES.filter((d) => t >= d.de - 0.3 && t < d.ate + 0.3).map((d, i) => {
      const a = suave(t, d.de - 0.2, d.de + 0.1) * (1 - suave(t, d.ate - 0.1, d.ate + 0.2));
      const pulso = 1 + 0.04 * Math.sin((t - d.de) * 7);
      const x = cx(d.r), y = cy(d.r), w = d.r[2], h = d.r[3], m = d.margem ?? 8;
      const k = d.toque !== undefined ? (t - d.toque) / 0.5 : -1;
      return (
        <div key={i}>
          <div style={{ position: "absolute", left: x - w / 2 - m, top: y - h / 2 - m, width: w + 2 * m, height: h + 2 * m,
            borderRadius: (d.raio ?? 16) + m, border: `5px solid ${COR.magenta}`, opacity: a,
            boxShadow: `0 0 0 4px ${COR.contorno}, 0 0 26px ${COR.magenta}`, transform: `scale(${pulso})` }} />
          {d.seta ? <Seta lado={d.seta} x={x} y={y} w={w} h={h} a={a} t={t} /> : null}
          {k >= 0 && k <= 1 ? (
            <>
              <div style={{ position: "absolute", left: x - 34, top: y - 34, width: 68, height: 68, borderRadius: 99,
                background: "rgba(255,255,255,0.75)", opacity: 1 - k, transform: `scale(${0.6 + 0.3 * k})` }} />
              <div style={{ position: "absolute", left: x - 50, top: y - 50, width: 100, height: 100, borderRadius: 99,
                border: `6px solid ${COR.magenta}`, opacity: 1 - k, transform: `scale(${0.5 + 1.3 * k})` }} />
            </>
          ) : null}
        </div>
      );
    })}
  </>
);

const Celular: React.FC<{ t: number }> = ({ t }) => {
  const [, z, o] = camera(t);
  return (
    <div style={{ position: "absolute", left: PX - 10, top: PY - 10, width: W + 20, height: H + 20, borderRadius: 52,
      background: COR.moldura, boxShadow: "0 24px 60px rgba(0,0,0,0.45), inset 0 0 0 2px rgba(255,255,255,0.18)" }}>
      <div style={{ position: "absolute", left: 10, top: 10, width: W, height: H, borderRadius: 42, overflow: "hidden", background: "#000" }}>
        <div style={{ position: "absolute", width: W, height: H, transform: `scale(${z})`, transformOrigin: `${o[0]}px ${o[1]}px` }}>
          <Tela t={t} />
          <Sistema clara={telaClara(t)} />
          <Destaques t={t} />
        </div>
      </div>
    </div>
  );
};

// ---------------- legendas (mesma caixa da referência) ----------------
export const LEGENDAS_PHARMA_IPHONE: { inicio: number; fim: number; texto: string }[] = [
  { inicio: 0.0, fim: 3.2, texto: "Instalar a [pHarma Online] no seu [iPhone] é rapidinho!" },
  { inicio: 3.3, fim: 9.75, texto: "Abra o [Safari] e acesse [orcpharm.app/pharmaonline]!" },
  { inicio: 9.85, fim: 11.55, texto: "Assim que a página carregar," },
  { inicio: 11.62, fim: 15.0, texto: "toque nos [três pontinhos], no canto de baixo, à direita!" },
  { inicio: 15.08, fim: 17.3, texto: "Depois, toque em “[Compartilhar]”!" },
  { inicio: 17.45, fim: 21.3, texto: "Role a lista e escolha “[Adicionar à Tela de Início]”!" },
  { inicio: 21.4, fim: 23.98, texto: "Deixe “[Abrir como app web]” ativado" },
  { inicio: 24.05, fim: 25.9, texto: "e toque em “[Adicionar]”!" },
  { inicio: 26.6, fim: 28.05, texto: "Sensacional!" },
  { inicio: 28.1, fim: 30.75, texto: "A [pHarma Online] já está na sua [tela de início]" },
  { inicio: 30.8, fim: 31.9, texto: "como um [aplicativo]!" },
  { inicio: 31.95, fim: 33.3, texto: "É só tocar no [ícone]" },
  { inicio: 33.35, fim: 36.2, texto: "e enviar a sua [receita] de onde você estiver!" },
];
const Legenda: React.FC<{ t: number }> = ({ t }) => {
  const b = LEGENDAS_PHARMA_IPHONE.find((l) => t >= l.inicio && t < l.fim);
  if (!b) return null;
  const a = suave(t, b.inicio, b.inicio + 0.15) * (1 - suave(t, b.fim - 0.1, b.fim));
  const y = interpolate(a, [0, 1], [12, 0]);
  const partes = b.texto.split(/(\[[^\]]+\])/).filter(Boolean);
  return (
    <div style={{ position: "absolute", left: 40, right: 40, top: PY + H + 34, height: 1920 - (PY + H + 34) - 40,
      display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ opacity: a, transform: `translateY(${y}px)`, padding: "20px 30px", borderRadius: 26,
        background: COR.caixa, border: `2px solid ${COR.borda}`, textAlign: "center",
        fontFamily: FONTE, fontWeight: 800, fontSize: 50, lineHeight: 1.22, color: COR.branco, maxWidth: 1000 }}>
        {partes.map((p, i) => p.startsWith("[") ? <span key={i} style={{ color: COR.magenta }}>{p.slice(1, -1)}</span> : <span key={i}>{p}</span>)}
      </div>
    </div>
  );
};

// Encerramento: mesma entrada da referência (fade + escala 94 % → 100 % em 0,55 s); logo oficial da pHarma Online (fundo transparente)
const Encerramento: React.FC<{ t: number }> = ({ t }) => {
  const a = suave(t, INICIO_CARTAO, INICIO_CARTAO + 0.55);
  if (a <= 0) return null;
  const s = interpolate(a, [0, 1], [0.94, 1]);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${COR.azul} 0%, ${COR.escuro} 100%)`, opacity: a, alignItems: "center", justifyContent: "center" }}>
      <Img src={staticFile("lancamento/logo-transparente.png")} style={{ width: 760, height: (760 * 119) / 467, transform: `scale(${s})` }} />
      <div style={{ marginTop: 70, fontFamily: FONTE, fontWeight: 800, fontSize: 52, color: COR.branco, letterSpacing: 0.5 }}>orcpharm.app/pharmaonline</div>
      <div style={{ marginTop: 18, fontFamily: FONTE, fontWeight: 800, fontSize: 52, color: COR.magenta, letterSpacing: 0.5 }}>@pharmaonlineplus</div>
    </AbsoluteFill>
  );
};

export const PharmaIphone: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / 30;
  const entrada = interpolate(f, [0, 6], [1, 0], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${COR.claro} 0%, ${COR.azul} 50%, ${COR.escuro} 100%)` }}>
      <Celular t={t} />
      <Legenda t={t} />
      <Encerramento t={t} />
      {/* capa: o 1º quadro (miniatura do WhatsApp) mostra a logo da pHarma Online sobre o degradê, que some em 0,2 s como a abertura da referência */}
      {entrada > 0 ? (
        <AbsoluteFill style={{ background: `linear-gradient(180deg, ${COR.azul} 0%, ${COR.escuro} 100%)`, opacity: entrada, alignItems: "center", justifyContent: "flex-start", paddingTop: 560 - (760 * 119) / 467 / 2 }}>
          <Img src={staticFile("lancamento/logo-transparente.png")} style={{ width: 760, height: (760 * 119) / 467 }} />
        </AbsoluteFill>
      ) : null}
      <Audio src={staticFile("pharma-iphone/narracao.wav")} />
    </AbsoluteFill>
  );
};
