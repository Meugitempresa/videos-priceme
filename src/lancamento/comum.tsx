import { AbsoluteFill, Easing, Img, interpolate, staticFile } from "remotion";
import { FONTE, MAGENTA, MARINHO, MARINHO_CLARO, VAR } from "./marca";

export const suave = (t: number, a: number, b: number) =>
  interpolate(t, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
// "pop": 80 % -> 105 % -> 100 % em 0,4 s
export const pop = (t: number, t0: number, d = 0.4) => {
  const k = (t - t0) / d;
  if (k <= 0) return 0.8; if (k < 0.6) return 0.8 + 0.25 * Easing.out(Easing.cubic)(k / 0.6);
  if (k < 1) return 1.05 - 0.05 * Easing.inOut(Easing.cubic)((k - 0.6) / 0.4); return 1;
};
// espaço reservado visível para variável que ainda não chegou
export const Var: React.FC<{ v: string }> = ({ v }) =>
  v.startsWith("[") ? <span style={{ background: "#FFE14D", color: "#1E2782", padding: "0 6px", borderRadius: 6 }}>{v}</span> : <>{v}</>;

// fundo animado da marca: gradiente que se move devagar + luzes rosa desfocadas
export const FundoMarca: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ overflow: "hidden" }}>
    <AbsoluteFill style={{ background: `linear-gradient(${165 + 10 * Math.sin(t * 0.4)}deg, ${MARINHO} 0%, #23308C 55%, ${MARINHO_CLARO} 100%)` }} />
    {[[150, 560, 360, 0.18], [960, 1220, 440, 0.14], [800, 230, 260, 0.11], [240, 1560, 300, 0.12], [620, 860, 220, 0.08]].map(([x, y, r, o], i) => (
      <div key={i} style={{ position: "absolute", left: x - r + 40 * Math.sin(t * 0.35 + i * 1.7), top: y - r + 30 * Math.cos(t * 0.3 + i),
        width: 2 * r, height: 2 * r, borderRadius: 999, background: MAGENTA, opacity: o, filter: "blur(110px)" }} />
    ))}
  </AbsoluteFill>
);

// air fryer (fotos aprovadas, sem alteração): flutua, faixa de luz passando, faíscas, sombra suave.
// vista: 0 = frente, 1 = três quartos (troca com um leve "giro")
export const AirFryer: React.FC<{ t: number; x: number; y: number; largura: number; t0: number; vista?: (t: number) => number;
  entrada?: "pop" | "sobe" | "fixa"; brilho?: number; sombra?: boolean; filtro?: string }> = ({ t, x, y, largura, t0, vista, entrada = "pop", brilho = 1, sombra = true, filtro }) => {
  if (t < t0 - 0.05) return null;
  const k = t - t0;
  const e = entrada === "fixa" ? 1 : entrada === "pop" ? pop(t, t0, 0.5) : 0.55 + 0.45 * Easing.out(Easing.cubic)(Math.min(1, k / 0.9));
  const sobe = entrada === "sobe" ? (1 - Easing.out(Easing.cubic)(Math.min(1, k / 0.9))) * 220 : 0;
  const op = entrada === "fixa" ? 1 : suave(t, t0, t0 + (entrada === "pop" ? 0.15 : 0.5));
  const flut = 9 * Math.sin(k * 1.8);
  const v = vista ? vista(t) : 0;
  const vv = 0 * Math.min(1, Math.max(0, v)); // sempre a mesma foto (frente): trocar de foto parecia distorção
  const giro = 1 - 0.16 * Math.sin(Math.PI * vv);  // "gira": achata no meio da troca de vista
  const troca = interpolate(vv, [0.42, 0.58], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }); // troca rápida, sem imagem dupla
  const altura = largura * (526 / 412);
  const sweep = ((k * 0.55) % 2.2) - 0.6; // faixa de luz atravessa a cada ~4 s
  const foto = (arq: string, o: number) => (
    <div style={{ position: "absolute", inset: 0, opacity: o }}>
      <Img src={staticFile(`lancamento/airfryer-${arq}.png`)} style={{ position: "absolute", left: 0, bottom: 0, width: "100%", height: "100%", objectFit: "contain", objectPosition: "center bottom" }} />
      <div style={{ position: "absolute", inset: 0, WebkitMaskImage: `url(${staticFile(`lancamento/airfryer-${arq}.png`)})`, WebkitMaskSize: "contain",
        WebkitMaskRepeat: "no-repeat", WebkitMaskPosition: "center bottom",
        background: `linear-gradient(105deg, rgba(255,255,255,0) ${(sweep - 0.18) * 100}%, rgba(255,255,255,0.32) ${sweep * 100}%, rgba(255,255,255,0) ${(sweep + 0.18) * 100}%)` }} />
    </div>
  );
  return (
    <div style={{ position: "absolute", left: x - largura / 2, top: y - altura / 2 + sobe, width: largura, height: altura, opacity: op,
      transform: `translateY(${flut}px) scale(${e})`, transformOrigin: "50% 80%" }}>
      <div style={{ position: "absolute", left: "-25%", top: "-15%", width: "150%", height: "130%", borderRadius: 999, opacity: 0.55 * brilho,
        background: `radial-gradient(closest-side, rgba(255,220,250,0.85), rgba(248,17,239,0.25) 55%, rgba(248,17,239,0) 100%)`, filter: "blur(30px)" }} />
      {sombra ? <div style={{ position: "absolute", left: "12%", bottom: -26 - flut, width: "76%", height: 46, borderRadius: 999,
        background: "rgba(0,0,0,0.45)", filter: "blur(16px)", transform: `scale(${1 - flut / 120})` }} /> : null}
      <div style={{ position: "absolute", inset: 0, transform: `scaleX(${giro})`, filter: filtro }}>
        {troca < 1 ? foto("frente", 1) : null}
        {troca > 0 ? foto("tres-quartos", troca) : null}
      </div>
      <Faiscas t={k} w={largura} h={altura} n={14} />
    </div>
  );
};

// faíscas sutis em volta (estrelinhas de 4 pontas que piscam)
export const Faiscas: React.FC<{ t: number; w: number; h: number; n: number; cor?: string }> = ({ t, w, h, n, cor = "#FFF6FE" }) => (
  <>
    {Array.from({ length: n }, (_, i) => {
      const a = (i * 137.5) * Math.PI / 180, r = 0.55 + 0.12 * ((i * 7) % 5) / 5;
      const px = w / 2 + Math.cos(a) * w * r, py = h * 0.5 + Math.sin(a) * h * r * 0.75;
      const fase = (t * 0.9 + i * 0.37) % 1.6; const o = fase < 1 ? Math.sin(Math.PI * fase) : 0;
      const s = 14 + (i % 4) * 6;
      return (
        <svg key={i} width={s} height={s} viewBox="-1 -1 2 2" style={{ position: "absolute", left: px - s / 2, top: py - s / 2, opacity: o * 0.85 }}>
          <path d="M0,-1 Q0.13,-0.13 1,0 Q0.13,0.13 0,1 Q-0.13,0.13 -1,0 Q-0.13,-0.13 0,-1 Z" fill={cor} style={{ filter: `drop-shadow(0 0 0.2px ${MAGENTA})` }} />
        </svg>
      );
    })}
  </>
);

// selos que identificam as telas (não são legendas)
export const Selo: React.FC<{ tipo: "sorteio" | "app"; x: number; y: number; op: number; escala?: number }> = ({ tipo, x, y, op, escala = 1 }) => (
  <div style={{ position: "absolute", left: x, top: y, opacity: op, transform: `scale(${escala})`, transformOrigin: "100% 0%",
    display: "flex", alignItems: "center", gap: 10, padding: "10px 18px 10px 12px", borderRadius: 999,
    background: tipo === "sorteio" ? MAGENTA : MARINHO, boxShadow: "0 8px 22px rgba(0,0,0,0.35)", fontFamily: FONTE, fontWeight: 800,
    fontSize: 26, color: "#fff", whiteSpace: "nowrap" }}>
    {tipo === "sorteio" ? (
      <svg width={30} height={30} viewBox="0 0 24 24"><rect x="3" y="9" width="18" height="12" rx="2" fill="#fff" /><rect x="2" y="6.5" width="20" height="4" rx="1.5" fill="#fff" />
        <rect x="11" y="6.5" width="2" height="14.5" fill={MAGENTA} /><path d="M12 6.5 C9 1.5 5 4 8 6.5 Z M12 6.5 C15 1.5 19 4 16 6.5 Z" fill="#fff" /></svg>
    ) : (
      <Img src={staticFile("lancamento/logo-transparente.png")} style={{ height: 30 }} />
    )}
    {tipo === "sorteio" ? "Formulário do sorteio" : "App pHarma Online"}
  </div>
);

// ---------- telas finais (iguais nos 5 vídeos) ----------
export const DUR_TELA_FORM = 6.0, DUR_TELA_APP = 5.0;

export const TelaFormulario: React.FC<{ t: number }> = ({ t }) => {
  const palavras = ["Concorra", "a", "uma"]; const tit2 = ["Air", "Fryer", "Philco", "4L"];
  const entra = (t0: number) => ({ opacity: suave(t, t0, t0 + 0.35), transform: `translateY(${(1 - suave(t, t0, t0 + 0.45)) * 34}px)` });
  return (
    <AbsoluteFill>
      <FundoMarca t={t} />
      <div style={{ position: "absolute", left: 70, right: 70, top: 262, textAlign: "center", fontFamily: FONTE, fontWeight: 800, color: "#fff", lineHeight: 1.08 }}>
        <div style={{ fontSize: 64 }}>{palavras.map((p, i) => <span key={i} style={{ display: "inline-block", marginRight: 18, ...entra(0.25 + i * 0.12) }}>{p}</span>)}</div>
        <div style={{ fontSize: 92, color: MAGENTA, textShadow: "0 0 24px rgba(248,17,239,0.35)" }}>
          {tit2.map((p, i) => <span key={i} style={{ display: "inline-block", marginRight: 20, ...entra(0.6 + i * 0.12) }}>{p}</span>)}
        </div>
      </div>
      <AirFryer t={t} x={540} y={735} largura={440} t0={1.0} entrada="pop" />
      <div style={{ position: "absolute", left: 70, top: 1075, width: 600, fontFamily: FONTE, color: "#fff", ...entra(1.6) }}>
        <div style={{ fontSize: 44, fontWeight: 700 }}>Preencha o formulário:</div>
        <div style={{ marginTop: 18, display: "inline-block", padding: "16px 28px", borderRadius: 20, background: "#fff", color: MARINHO,
          fontSize: 50, fontWeight: 800, boxShadow: "0 12px 30px rgba(0,0,0,0.3)", ...entra(1.85) }}>
          <Var v={VAR.LINK_DO_FORMULARIO} />
        </div>
      </div>
      <div style={{ position: "absolute", right: 70, top: 1060, width: 270, height: 270, borderRadius: 24, background: "#fff", padding: 14,
        boxShadow: "0 12px 30px rgba(0,0,0,0.3)", opacity: suave(t, 2.1, 2.45), transform: `scale(${pop(t, 2.1)})` }}>
        <Img src={staticFile("lancamento/qr-formulario.png")} style={{ width: "100%", height: "100%" }} />
      </div>
      <div style={{ position: "absolute", left: 80, right: 80, top: 1385, textAlign: "center", fontFamily: FONTE, fontWeight: 500, fontSize: 28,
        lineHeight: 1.38, color: "rgba(255,255,255,0.92)", opacity: suave(t, 2.5, 2.9) }}>
        Participação gratuita, sem necessidade de compra. Imagem ilustrativa.
        Esta promoção não é patrocinada, administrada ou associada ao Instagram/Meta.
      </div>
    </AbsoluteFill>
  );
};

const Lupa: React.FC<{ c: string }> = ({ c }) => (
  <svg width={46} height={46} viewBox="0 0 24 24"><circle cx="10" cy="10" r="6.5" stroke={c} strokeWidth="2.6" fill="none" /><path d="M15 15 L21 21" stroke={c} strokeWidth="2.8" strokeLinecap="round" /></svg>
);
export const TelaApp: React.FC<{ t: number }> = ({ t }) => {
  const E = VAR.SITE_DO_APP;
  const barra = suave(t, 0.1, 0.45);
  const n = Math.max(0, Math.min(E.length, Math.floor(((t - 0.45) / 0.9) * E.length + 1e-4)));
  const cursor = t < 2.4 ? Math.floor(t * 2.4) % 2 === 0 : false;
  const anel = t > 1.35 && t < 1.95 ? Math.sin(Math.PI * (t - 1.35) / 0.6) : 0;
  const linhas: { p: React.ReactNode; t0: number }[] = [
    { p: <>Acesse o site</>, t0: 1.45 }, { p: <>pelo Google e</>, t0: 1.58 },
    { p: <span style={{ color: MAGENTA }}>baixe o aplicativo</span>, t0: 1.71 }, { p: <>no seu celular!</>, t0: 1.84 },
  ];
  return (
    <AbsoluteFill>
      <FundoMarca t={t + 3} />
      <div style={{ position: "absolute", left: 90, top: 330 - 160 * (1 - barra), width: 900, height: 120, borderRadius: 60, background: "#fff",
        opacity: barra, boxShadow: "0 18px 40px rgba(0,0,0,0.30)", display: "flex", alignItems: "center", padding: "0 34px", gap: 22 }}>
        <div style={{ width: 58, height: 58, borderRadius: 99, border: "4px solid #4B5BB8", display: "flex", alignItems: "center", justifyContent: "center",
          fontFamily: FONTE, fontWeight: 800, fontSize: 34, color: "#4B5BB8" }}>G</div>
        <div style={{ flex: 1, fontFamily: FONTE, fontWeight: 600, fontSize: 43, color: "#1C2340", whiteSpace: "nowrap" }}>
          {E.slice(0, n)}<span style={{ opacity: cursor ? 1 : 0, color: "#4B5BB8" }}>|</span>
        </div>
        <div style={{ position: "relative", width: 56, height: 56, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Lupa c="#4B5BB8" />
          {anel > 0 ? <div style={{ position: "absolute", left: -14, top: -14, width: 84, height: 84, borderRadius: 99, border: `5px solid #CB2373`,
            opacity: 0.75 * anel, transform: `scale(${0.8 + 0.3 * anel})` }} /> : null}
        </div>
      </div>
      <div style={{ position: "absolute", left: 80, right: 80, top: 540, textAlign: "center", fontFamily: FONTE, fontWeight: 800, fontSize: 74,
        lineHeight: 1.16, color: "#fff", textShadow: "0 4px 16px rgba(0,0,0,0.25)" }}>
        {linhas.map((l, i) => { const a = suave(t, l.t0, l.t0 + 0.4); return <div key={i} style={{ opacity: a, transform: `translateY(${(1 - a) * 26}px)` }}>{l.p}</div>; })}
      </div>
      <div style={{ position: "absolute", left: 80, right: 80, top: 1000, textAlign: "center", fontFamily: FONTE, fontWeight: 700, fontSize: 42, color: "#fff", whiteSpace: "nowrap",
        opacity: suave(t, 2.0, 2.35), transform: `translateY(${(1 - suave(t, 2.0, 2.4)) * 22}px)` }}>
        <span style={{ display: "inline-block", padding: "14px 30px", borderRadius: 18, background: "rgba(255,255,255,0.12)", border: "2px solid rgba(255,255,255,0.35)" }}>
          Lançamento: <Var v={VAR.DATA_DO_LANCAMENTO} />
        </span>
      </div>
      <Img src={staticFile("lancamento/logo-transparente.png")} style={{ position: "absolute", left: 540 - 330, top: 1210, width: 660, height: 660 * 119 / 467,
        opacity: suave(t, 2.1, 2.22), transform: `scale(${pop(t, 2.1)})` }} />
    </AbsoluteFill>
  );
};
