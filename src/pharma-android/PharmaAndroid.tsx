// Tutorial de instalação da pHarma Online no Android: gêmeo do tutorial de Android da PriceMe (src/instalacao) e par do
// vídeo do iPhone (src/pharma-iphone): mesmas cores, legendas, setas, anéis, toques, zooms e o mesmo cartão final.
// As telas são camadas montadas a partir dos prints (scripts/pharma-android-telas.py), na resolução dos prints (841×1870);
// a tela do celular (720×1520) mostra o print escalado por S = 720/841, cortando 20 px em cima.
import { AbsoluteFill, Audio, Easing, Img, interpolate, staticFile, useCurrentFrame, delayRender, continueRender } from "remotion";
import "../fontes";
import C from "./camadas.json";

const COR = {
  azul: "#140274", claro: "#2A1A9C", escuro: "#0B0147", moldura: "#08012E", magenta: "#E000CE", branco: "#FFFFFF",
  caixa: "rgba(11,1,71,0.82)", borda: "rgba(224,0,206,0.35)", contorno: "rgba(11,1,71,0.35)",
};

// fonte do Android (Roboto), para as letras digitadas e os balões das teclas
const espera = delayRender("Roboto");
const roboto = new FontFace("RobotoAndroid", `url(${staticFile("pharma-android/roboto-400.woff")})`);
roboto.load().then((f) => { (document.fonts as unknown as { add: (x: FontFace) => void }).add(f); continueRender(espera); });

const FONTE = "Montserrat, sans-serif";
const W = 720, H = 1520, PX = (1080 - W) / 2, PY = 44; // tela do celular, igual à referência
const PW = 841, PH = 1870, S = W / PW, CY = 17; // print -> tela: X = x·S, Y = y·S − 17
export const INICIO_CARTAO = 32.22;
export const FIM_FALA = 36.2;
export const DURACAO_PHARMA_ANDROID = Math.round((FIM_FALA + 1.1) * 30);

const suave = (t: number, a: number, b: number) =>
  interpolate(t, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
const curva = (t: number, a: number, b: number, e: (x: number) => number) =>
  interpolate(t, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: e });
const desacelera = Easing.bezier(0, 0, 0.2, 1), acelera = Easing.bezier(0.4, 0, 1, 1), padrao = Easing.bezier(0.2, 0, 0, 1); // curvas do Material
const img = (n: string) => staticFile(`pharma-android/${n}.png`);
type R = number[];
const tela = (r: R): R => [r[0] * S, r[1] * S - CY, r[2] * S, r[3] * S]; // retângulo do print -> tela
const cx = (r: R) => r[0] + r[2] / 2, cy = (r: R) => r[1] + r[3] / 2;

// ---------------- roteiro (tempos da narração, transcrição palavra por palavra) ----------------
const T = {
  digita: [5.3, 5.45, 5.6], completa: 5.75, seta: 9.45, teclado: 9.6, progDe: 9.75, progAte: 10.75, site: 10.82,
  pontos: 12.1, menuDe: 12.15, rolarDe: 14.95, rolarAte: 15.8, item: 16.82, menuSai: 18.0, janelaDe: 18.05, janelaAte: 18.4,
  instalar: 20.1, janelaDesce: 20.4, aviso: 20.85, casa: 22.35, icone: 22.58, toqueIcone: 28.5, abreDe: 28.55, abreAte: 28.95,
};

type Lado = "cima" | "baixo" | "esquerda" | "direita";
type Destaque = { de: number; ate: number; toque?: number; r: R; raio?: number; margem?: number; seta?: Lado };
// seta e anel 0,3 s antes da palavra; o toque cai na palavra (retângulos já na tela de 720×1520)
const DESTAQUES: Destaque[] = [
  { de: 5.0, ate: 8.9, r: tela(C.t1_anel_campo), raio: 22, margem: 2 }, // campo de endereço
  { de: 9.15, ate: 9.6, toque: T.seta, r: tela(C.t1_anel_seta), raio: 40, margem: 0, seta: "baixo" }, // tecla →
  { de: 11.8, ate: 12.3, toque: T.pontos, r: tela(C.t2_anel_pontos), raio: 22, margem: 2, seta: "cima" }, // três pontinhos
  { de: 16.52, ate: 17.1, toque: T.item, r: tela(C.t3_instalar), raio: 18, margem: 2, seta: "esquerda" }, // Instalar e criar atalho
  { de: 19.8, ate: 20.35, toque: T.instalar, r: tela(C.t4_anel_instalar), raio: 40, margem: 4, seta: "direita" }, // Instalar
  { de: 23.8, ate: 28.55, toque: T.toqueIcone, r: tela(C.t6_icone), raio: 80, margem: 6, seta: "esquerda" }, // ícone
  { de: 29.16, ate: 32.2, r: tela(C.t7_fazer), raio: 46, seta: "cima" }, // Fazer meu orçamento (sem toque)
];

// câmera (zoom na tela, como na referência): chaves (t, escala, origem), ease-in-out cúbico
const campo = [cx(tela(C.t1_anel_campo)), cy(tela(C.t1_anel_campo))];
const pts = [700, cy(tela(C.t2_anel_pontos))]; // origens à direita do centro: o anel não sai da tela no zoom
const item = [705, cy(tela(C.t3_instalar))];
const inst = [30, cy(tela(C.t4_anel_instalar))];
const aviso = [cx(tela(C.t5_aviso)), cy(tela(C.t5_aviso))];
const ico = [cx(tela(C.t6_icone)), cy(tela(C.t6_icone))];
const CAM: [number, number, number[]][] = [
  [0, 1, campo], [5.0, 1, campo], [5.6, 1.1, campo], [8.85, 1.1, campo], [9.35, 1, campo],
  [11.45, 1, pts], [12.05, 1.15, pts], [13.6, 1.15, pts], [14.1, 1, pts],
  [16.2, 1, item], [16.8, 1.18, item], [17.1, 1.18, item], [17.6, 1, item],
  [19.5, 1, inst], [20.1, 1.12, inst], [20.35, 1.12, inst], [20.85, 1, inst],
  [20.86, 1, aviso], [21.45, 1.12, aviso], [21.9, 1.12, aviso], [22.4, 1, aviso],
  [23.5, 1, ico], [24.1, 1.2, ico], [28.5, 1.2, ico], [29.0, 1, ico],
];
const camera = (t: number) => {
  const i = CAM.findIndex((k) => k[0] > t);
  if (i === -1) return CAM[CAM.length - 1];
  if (i === 0) return CAM[0];
  const [a, za, oa] = CAM[i - 1], [b, zb, ob] = CAM[i];
  const p = suave(t, a, b);
  return [t, za + (zb - za) * p, [oa[0] + (ob[0] - oa[0]) * p, oa[1] + (ob[1] - oa[1]) * p]] as [number, number, number[]];
};

// ---------------- peças (coordenadas do print, dentro do Print) ----------------
const Print: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ position: "absolute", left: 0, top: -CY, width: PW, height: PH, transform: `scale(${S})`, transformOrigin: "0 0" }}>{children}</div>
);
const Camada: React.FC<{ nome: string; r?: R; style?: React.CSSProperties }> = ({ nome, r, style }) => (
  <Img src={img(nome)} style={{ position: "absolute", left: r ? r[0] : 0, top: r ? r[1] : 0, width: r ? r[2] : PW, height: r ? r[3] : PH, ...style }} />
);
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
// toque: o botão escurece/clareia por ~0,15 s
const Aperto: React.FC<{ r: R; t: number; quando: number; raio?: number; cor?: string; fica?: number }> = ({ r, t, quando, raio = 14, cor = "rgba(255,255,255,0.16)", fica = 0 }) => {
  const k = t - quando;
  if (k < 0 || k > 0.3 + fica) return null;
  const a = k < 0.15 + fica ? 1 : 1 - (k - 0.15 - fica) / 0.15;
  return <div style={{ position: "absolute", left: r[0], top: r[1], width: r[2], height: r[3], borderRadius: raio, background: cor, opacity: a }} />;
};

// P1: "o", "r", "c" digitados; o Chrome completa o endereço e a sugestão aparece (fica igual ao print)
const LETRAS = "orc";
const Digitacao: React.FC<{ t: number }> = ({ t }) => {
  const n = T.digita.filter((q) => t >= q).length;
  const completo = t >= T.completa;
  const atual = T.digita.findIndex((q) => t >= q && t < q + 0.12);
  const tecla = atual >= 0 ? (C.teclas as Record<string, R>)[LETRAS[atual]] : undefined;
  const pisca = (n > 0 && t - T.digita[n - 1] < 0.4) || Math.floor(t / 0.5) % 2 === 0;
  const x = C.t1_texto;
  return (
    <>
      <Camada nome={completo ? "t1" : "t1-vazio"} />
      {!completo ? (
        <div style={{ position: "absolute", left: x.x, top: x.base - x.tam * 1.0, height: x.tam * 1.25, display: "flex", alignItems: "center",
          fontFamily: "RobotoAndroid", fontSize: x.tam, color: "#fff", whiteSpace: "pre" }}>
          <span>{LETRAS.slice(0, n)}</span>
          <span style={{ display: "inline-block", width: 3, height: x.tam * 1.1, marginLeft: 1, background: C.cursor_cor, opacity: pisca ? 1 : 0 }} />
        </div>
      ) : null}
      {completo && t < T.completa + 0.12 ? ( // a sugestão e o resto do endereço entram com um fade curto
        <div style={{ position: "absolute", inset: 0, background: "transparent" }}>
          <Camada nome="t1-vazio" r={[0, 0, PW, 345]} style={{ clipPath: "inset(0 0 0 0)", opacity: 1 - (t - T.completa) / 0.12 }} />
        </div>
      ) : null}
      {tecla ? ( // balão da tecla, como no Gboard
        <div style={{ position: "absolute", left: tecla[0] - 6, top: tecla[1] - tecla[3] * 1.05, width: tecla[2] + 12, height: tecla[3] * 1.0,
          borderRadius: 16, background: "#4a4a50", boxShadow: "0 3px 8px rgba(0,0,0,0.45)", display: "flex", justifyContent: "center",
          alignItems: "center", fontFamily: "RobotoAndroid", fontSize: 52, color: "#fff" }}>{LETRAS[atual]}</div>
      ) : null}
      {tecla ? <div style={{ position: "absolute", left: tecla[0], top: tecla[1], width: tecla[2], height: tecla[3], borderRadius: 14, background: "rgba(255,255,255,0.12)" }} /> : null}
      <Aperto r={C.t1_seta} t={t} quando={T.seta} raio={50} cor="rgba(0,0,0,0.22)" />
    </>
  );
};

// Carregamento: o teclado desce, a área do site fica branca e a barra de progresso desliza sob a barra do Chrome
const Carregando: React.FC<{ t: number }> = ({ t }) => {
  const desce = curva(t, T.teclado, T.teclado + 0.25, acelera);
  const prog = interpolate(t, [T.progDe, T.progDe + 0.35, T.progAte], [0, 0.55, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const corte = 1190;
  return (
    <>
      <div style={{ position: "absolute", left: 0, top: 0, width: PW, height: 197, overflow: "hidden" }}><Camada nome="t2" /></div>
      <div style={{ position: "absolute", left: 0, top: 197, width: PW, height: PH - 197, background: "#fff" }} />
      {t >= T.progDe ? <div style={{ position: "absolute", left: 0, top: 193, height: 6, width: PW * prog, background: "#A8C7FA" }} /> : null}
      {desce < 1 ? (
        <div style={{ position: "absolute", left: 0, top: corte, width: PW, height: PH - corte, overflow: "hidden", transform: `translateY(${desce * (PH - corte)}px)` }}>
          <Camada nome="t1" r={[0, -corte, PW, PH]} />
        </div>
      ) : null}
    </>
  );
};

// Site no Chrome + menu do ⋮ + janela "Instalar e criar atalho" + aviso "Instalando…"
const Chrome: React.FC<{ t: number }> = ({ t }) => {
  const menuP = curva(t, T.menuDe, T.menuDe + 0.22, padrao);
  const menuSai = curva(t, T.menuSai, T.menuSai + 0.15, acelera);
  const esc = suave(t, T.menuDe, T.menuDe + 0.2) * (1 - suave(t, T.menuSai, T.menuSai + 0.15));
  const k = mistura(UM, C.escurecer_menu, esc);
  const janela = curva(t, T.janelaDe, T.janelaAte, desacelera) * (1 - curva(t, T.janelaDesce, T.janelaDesce + 0.35, acelera));
  const sombra = suave(t, T.janelaDe, T.janelaAte) * (1 - suave(t, T.janelaDesce, T.janelaDesce + 0.35));
  // rolagem curta do menu, com desaceleração e volta elástica (a lista cabe no menu)
  const rol = t < T.rolarDe ? 0 : t < T.rolarDe + 0.35 ? -40 * Easing.out(Easing.cubic)((t - T.rolarDe) / 0.35)
    : -40 * (1 - Easing.inOut(Easing.cubic)(Math.min(1, (t - T.rolarDe - 0.35) / (T.rolarAte - T.rolarDe - 0.35))));
  const m = C.t3_menu, ins = C.t3_instalar;
  const av = suave(t, T.aviso, T.aviso + 0.2);
  return (
    <>
      <Escurecer id="esc" k={k} />
      <Camada nome="t2" />
      {esc > 0 ? <div style={{ position: "absolute", left: 0, top: 197, width: PW, height: PH - 197, overflow: "hidden" }}>
        <Camada nome="t2" r={[0, -197, PW, PH]} style={{ filter: "url(#esc)" }} />
      </div> : null}
      <Aperto r={[C.t2_pontos[0] - 4, C.t2_pontos[1], C.t2_pontos[2] + 8, C.t2_pontos[3]]} t={t} quando={T.pontos} raio={40} />
      {menuP > 0 && menuSai < 1 ? (
        <>
          <div style={{ position: "absolute", left: 760, top: 103, width: 70, height: 82, background: C.barra_cor }} />
          <div style={{ position: "absolute", left: m[0], top: m[1], width: m[2], height: m[3], borderRadius: 30, overflow: "hidden",
            opacity: Math.min(1, menuP / 0.9) * (1 - menuSai), transform: `scale(${0.85 + 0.15 * menuP})`, transformOrigin: `${m[2] - 30}px 0px`,
            boxShadow: "0 10px 30px rgba(0,0,0,0.45)" }}>
            <div style={{ position: "absolute", left: 0, top: rol, width: m[2], height: m[3] }}>
              <Camada nome="t3-menu" r={[0, 0, m[2], m[3]]} />
              {t >= T.item ? <div style={{ position: "absolute", left: ins[0] - m[0], top: ins[1] - m[1], width: ins[2], height: ins[3], borderRadius: 16,
                background: "rgba(255,255,255,0.14)", opacity: suave(t, T.item, T.item + 0.08) }} /> : null}
            </div>
          </div>
        </>
      ) : null}
      {sombra > 0 ? <div style={{ position: "absolute", left: 0, top: 90, width: PW, height: PH - 90, background: "#000", opacity: 0.5 * sombra }} /> : null}
      {janela > 0 ? (
        <div style={{ position: "absolute", left: 0, top: C.t4_janela_y + (1 - janela) * (C.t4_janela_h + 60), width: PW, height: C.t4_janela_h + 60 }}>
          <Camada nome="t4-janela" r={[0, 0, PW, C.t4_janela_h]} />
          <div style={{ position: "absolute", left: 0, top: C.t4_janela_h - 1, width: PW, height: 61, background: "#1e1e20" }} />
          <Aperto r={[C.t4_instalar[0], C.t4_instalar[1] - C.t4_janela_y, C.t4_instalar[2], C.t4_instalar[3]]} t={t} quando={T.instalar} raio={0} cor="rgba(255,255,255,0.12)" />
        </div>
      ) : null}
      {av > 0 ? <Camada nome="t5-aviso" r={C.t5_aviso} style={{ opacity: av }} /> : null}
    </>
  );
};

// Tela inicial: ícone com "pulo" (0 → 110 % → 100 %); toque; o app abre crescendo a partir do ícone
const Inicio: React.FC<{ t: number }> = ({ t }) => {
  const p = (t - T.icone) / 0.35;
  const esc = p <= 0 ? 0 : p < 0.6 ? 1.1 * Easing.out(Easing.cubic)(p / 0.6) : 1.1 - 0.1 * Easing.inOut(Easing.cubic)((p - 0.6) / 0.4);
  const ic = C.t6_icone, rt = C.t6_rotulo;
  const a = curva(t, T.abreDe, T.abreAte, padrao);
  const x0 = ic[0] * (1 - a), y0 = ic[1] * (1 - a), w = ic[2] + (PW - ic[2]) * a, h = ic[3] + (PH - ic[3]) * a;
  return (
    <>
      <Camada nome="t6" />
      {t >= T.icone ? (
        <div style={{ transform: `scale(${p >= 1 ? 1 : Math.min(esc, 1.1)})`, transformOrigin: `${cx(ic)}px ${cy(ic)}px`, position: "absolute", inset: 0 }}>
          <Camada nome="t6-icone" r={ic} />
          <Camada nome="t6-rotulo" r={rt} />
          <Aperto r={ic} t={t} quando={T.toqueIcone} raio={93} cor="rgba(0,0,0,0.25)" />
        </div>
      ) : null}
      {a > 0 ? (
        <div style={{ position: "absolute", left: x0, top: y0, width: w, height: h, borderRadius: 93 * (1 - a) + 50 * a, overflow: "hidden", opacity: Math.min(1, a / 0.15) }}>
          <Img src={img("t7")} style={{ position: "absolute", left: 0, top: 0, width: w, height: h }} />
        </div>
      ) : null}
    </>
  );
};

// barra de status única (do P1) e câmera em furinho; sempre na mesma posição
const Sistema: React.FC = () => (
  <>
    <Img src={img("barra")} style={{ position: "absolute", left: 0, top: 0, width: PW, height: 90 }} />
    <div style={{ position: "absolute", left: C.camera[0], top: C.camera[1], width: C.camera[2], height: C.camera[3], borderRadius: 99, background: "#000" }} />
  </>
);

const Telas: React.FC<{ t: number }> = ({ t }) => {
  if (t < T.teclado) return <Digitacao t={t} />;
  if (t < T.site) return <Carregando t={t} />;
  if (t < T.casa + 0.2) {
    const d = suave(t, T.casa, T.casa + 0.2);
    return (
      <>
        <Chrome t={t} />
        {d > 0 ? <AbsoluteFill style={{ opacity: d }}><Inicio t={t} /></AbsoluteFill> : null}
      </>
    );
  }
  return <Inicio t={t} />;
};

// ---------------- destaques: mesmos anel, seta e toque da referência, em magenta ----------------
const Seta: React.FC<{ lado: Lado; x: number; y: number; w: number; h: number; a: number; t: number }> = ({ lado, x, y, w, h, a, t }) => {
  const v = 10 * Math.sin(t * 8);
  const rot = { cima: 0, baixo: 180, esquerda: 90, direita: -90 }[lado];
  const pos = lado === "cima" ? { left: x - 28, top: y + h / 2 + 22 + v }
    : lado === "baixo" ? { left: x - 28, top: y - h / 2 - 90 - v }
    : lado === "esquerda" ? { left: x - w / 2 - 100 - v, top: y - 28 }
    : { left: x + w / 2 + 44 + v, top: y - 28 };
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
  const nav = C.navegacao;
  return (
    <div style={{ position: "absolute", left: PX - 10, top: PY - 10, width: W + 20, height: H + 20, borderRadius: 52,
      background: COR.moldura, boxShadow: "0 24px 60px rgba(0,0,0,0.45), inset 0 0 0 2px rgba(255,255,255,0.18)" }}>
      <div style={{ position: "absolute", left: 10, top: 10, width: W, height: H, borderRadius: 42, overflow: "hidden", background: "#000" }}>
        <div style={{ position: "absolute", width: W, height: H, transform: `scale(${z})`, transformOrigin: `${o[0]}px ${o[1]}px` }}>
          <Print>
            <Telas t={t} />
            <Sistema />
          </Print>
          {/* barrinha de navegação: mesma posição em todas as telas */}
          <div style={{ position: "absolute", left: (W - nav[2] * S) / 2, top: H - 15 - (nav[3] * S) / 2, width: nav[2] * S, height: nav[3] * S, borderRadius: 9, background: "#fff" }} />
          <Destaques t={t} />
        </div>
      </div>
    </div>
  );
};

// ---------------- legendas (mesma caixa da referência e do vídeo do iPhone) ----------------
export const LEGENDAS_PHARMA_ANDROID: { inicio: number; fim: number; texto: string }[] = [
  { inicio: 0.0, fim: 3.3, texto: "Instalar a [pHarma Online] no seu [Android] é rapidinho!" },
  { inicio: 3.38, fim: 9.6, texto: "Abra o [Chrome] e acesse [orcpharm.app/pharmaonline]!" },
  { inicio: 9.68, fim: 11.35, texto: "Assim que a página carregar," },
  { inicio: 11.4, fim: 14.8, texto: "toque nos [três pontinhos] lá no canto de cima, à direita!" },
  { inicio: 14.85, fim: 18.6, texto: "Role o menu e escolha “[Instalar e criar atalho]”!" },
  { inicio: 18.75, fim: 22.3, texto: "Agora, toque em “[Instalar]” e confirme!" },
  { inicio: 22.45, fim: 24.0, texto: "Sensacional!" },
  { inicio: 24.05, fim: 28.0, texto: "A [pHarma Online] já está na sua [tela inicial] como um [aplicativo]!" },
  { inicio: 28.05, fim: 29.4, texto: "É só tocar no [ícone]" },
  { inicio: 29.42, fim: 32.3, texto: "e enviar a sua [receita] de onde você estiver!" },
];
const Legenda: React.FC<{ t: number }> = ({ t }) => {
  const b = LEGENDAS_PHARMA_ANDROID.find((l) => t >= l.inicio && t < l.fim);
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

// Encerramento: idêntico ao do vídeo do iPhone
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

export const PharmaAndroid: React.FC = () => {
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
      <Audio src={staticFile("pharma-android/narracao.wav")} />
    </AbsoluteFill>
  );
};
