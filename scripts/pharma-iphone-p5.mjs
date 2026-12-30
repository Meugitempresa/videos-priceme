// Monta a tela "Adicionar à Tela de Início" (P5, que não veio como print) em HTML e captura em 852×1846,
// o mesmo tamanho dos outros prints. Ícone recortado do P4 (círculo, sobre quadrado branco); teclado recortado do P1 com "ir" trocado por "concluído".
// Saída: edicao/pharma-iphone/print5.png e edicao/pharma-iphone/p5-cursor.json (posição do cursor, que pisca no vídeo)
import { createRequire } from "module";
const { chromium } = createRequire(import.meta.url)("playwright");
import fs from "fs";
import path from "path";
const R = path.resolve("."), E = `${R}/edicao/pharma-iphone`, F = `${R}/node_modules/@fontsource/inter/files`;
const html = `<!doctype html><html><head><style>
@font-face{font-family:I;font-weight:400;src:url(file://${F}/inter-latin-400-normal.woff)}
@font-face{font-family:I;font-weight:500;src:url(file://${F}/inter-latin-500-normal.woff)}
@font-face{font-family:I;font-weight:600;src:url(file://${F}/inter-latin-600-normal.woff)}
*{margin:0;padding:0;box-sizing:border-box} body{width:852px;height:1846px;background:#F2F2F7;position:relative;overflow:hidden;font-family:I,sans-serif;-webkit-font-smoothing:antialiased}
.a{position:absolute}
</style></head><body>
<div class="a" style="left:30px;top:150px;font-size:34px;color:#007AFF;line-height:40px">Cancelar</div>
<div class="a" style="left:0;width:852px;top:150px;text-align:center;font-size:31px;font-weight:600;color:#000;line-height:40px;letter-spacing:-0.3px">Adicionar à Tela de Início</div>
<div class="a" style="left:654px;top:134px;width:176px;height:72px;border-radius:36px;background:rgba(0,122,255,0.14);color:#007AFF;font-size:33px;font-weight:500;display:flex;align-items:center;justify-content:center">Adicionar</div>
<div class="a" style="left:24px;top:265px;width:804px;height:210px;border-radius:40px;background:#fff"></div>
<div class="a" style="left:49px;top:297px;width:147px;height:147px;border-radius:34px;background:#fff;box-shadow:inset 0 0 0 1.5px #E3E3E8;overflow:hidden">
 <img class="a" src="file://${E}/print4.png" style="left:-44.5px;top:-744.5px;width:852px;height:1846px;clip-path:circle(66px at 118px 818px)"></div>
<div class="a" style="left:218px;top:297px;width:588px;height:86px;border-radius:22px;border:1.5px solid #E3E3E8;background:#fff"></div>
<div class="a" id="nome" style="left:233px;top:318px;font-size:35px;font-weight:500;color:#000;line-height:44px;letter-spacing:-0.2px">OrcPharm/pHarmaOnline</div>
<div class="a" style="left:756px;top:324px;width:34px;height:34px;border-radius:17px;background:#A3A3A8;display:flex;align-items:center;justify-content:center">
 <svg width="16" height="16" viewBox="0 0 16 16"><path d="M3 3 L13 13 M13 3 L3 13" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg></div>
<div class="a" style="left:233px;top:407px;font-size:31px;color:#8E8E93;line-height:40px;letter-spacing:-0.2px">https://orcpharm.app/pharmaonline</div>
<div class="a" style="left:24px;top:540px;width:804px;height:112px;border-radius:36px;background:#fff"></div>
<div class="a" style="left:63px;top:574px;font-size:34px;color:#000;line-height:44px">Abrir como app web</div>
<div class="a" style="left:676px;top:560px;width:120px;height:72px;border-radius:36px;background:#34C759"></div>
<div class="a" style="left:728px;top:564px;width:64px;height:64px;border-radius:32px;background:#fff;box-shadow:0 3px 8px rgba(0,0,0,0.15),0 1px 1px rgba(0,0,0,0.12)"></div>
<div class="a" style="left:0;top:1236px;width:852px;height:610px;overflow:hidden"><img class="a" src="file://${E}/print1.png" style="left:0;top:-1236px;width:852px;height:1846px"></div>
<div class="a" id="ir" style="left:651px;top:1593px;width:186px;height:82px;border-radius:13px;background:#0075FD;color:#fff;font-size:33px;display:flex;align-items:center;justify-content:center">concluído</div>
</body></html>`;
fs.writeFileSync(`${E}/p5.html`, html);
const b = await chromium.launch({ args: ["--allow-file-access-from-files"] });
const p = await b.newPage({ viewport: { width: 852, height: 1846 }, deviceScaleFactor: 1 });
await p.goto(`file://${E}/p5.html`);
await p.evaluate(() => document.fonts.ready);
await p.waitForTimeout(300);
const r = await p.evaluate(() => { const e = document.getElementById("nome").getBoundingClientRect(); return { x: e.right + 3, y: e.top + 1, h: e.height - 2 }; });
fs.writeFileSync(`${E}/p5-cursor.json`, JSON.stringify(r));
await p.screenshot({ path: `${E}/print5.png` });
await b.close();
console.log("ok", r);
