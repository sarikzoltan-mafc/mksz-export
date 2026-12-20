/* MAFC honlap – sportáganként változó, mozgó ábrák („taktikai tábla”)
   SPORTART.scene(kulcs)  → nagy jelenet (400×300) a bordó fejlécbe és a menü előnézetébe
   SPORTART.icon(kulcs)   → kis ikon (64×64, currentColor) kártyákra, menüpontokra
   A mozgás SVG-animáció; ha a látogató a rendszerében kikapcsolta az animációkat,
   az ábrák állóképként jelennek meg. */
"use strict";
(function () {
  const W = "rgba(255,255,255,.42)", W2 = "rgba(255,255,255,.2)", HL = "#F4D6DB", GOLD = "#F2C14E";
  const reduce = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* --- segédek --- */
  // vonal, ami „krétával” rajzolódik ki, majd újrakezdődik
  const draw = (d, { c = HL, w = 3, dur = 4, begin = 0, cap = "round", arrow = false } = {}) => {
    const kt = `keyTimes="0;.45;.85;1" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"`;
    let h = `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="${cap}" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"><animate attributeName="stroke-dashoffset" values="1;0;0;1" ${kt}/></path>`;
    if (arrow) { // nyílhegy a vonal végén, csak amikor a vonal odaért
      const n = d.match(/-?\d+(\.\d+)?/g).map(Number), x = n[n.length - 2], y = n[n.length - 1], px = n[n.length - 4], py = n[n.length - 3];
      const a = Math.atan2(y - py, x - px) * 180 / Math.PI;
      h += `<path d="M0 0L-11 -6L-11 6Z" fill="${c}" opacity="0" transform="translate(${x} ${y}) rotate(${a.toFixed(1)})"><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;.43;.46;.85;1" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/></path>`;
    }
    return h;
  };
  // tárgy mozgatása egy útvonalon
  const move = (d, inner, { dur = 3, begin = 0, rotate = "", kt = "", kp = "" } = {}) =>
    `<g><animateMotion path="${d}" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"${rotate ? ` rotate="${rotate}"` : ""}${kt ? ` keyTimes="${kt}" keyPoints="${kp}" calcMode="linear"` : ""}/>${inner}</g>`;
  const spin = (dur = 1.2, from = 0, to = 360) => `<animateTransform attributeName="transform" type="rotate" from="${from}" to="${to}" dur="${dur}s" repeatCount="indefinite"/>`;
  const X = (x, y, s = 9, c = W) => `<path d="M${x - s} ${y - s}L${x + s} ${y + s}M${x + s} ${y - s}L${x - s} ${y + s}" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/>`;
  const O = (x, y, r = 9, c = HL) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="3.5"/>`;
  const pulse = (x, y, r = 14, c = GOLD, dur = 2, begin = 0) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="2"><animate attributeName="r" values="${r * .4};${r * 2.2}" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/></circle>`;
  const field = s => `<g fill="none" stroke="${W}" stroke-width="2.5" stroke-linejoin="round">${s}</g>`;
  const label = (t, x = 22, y = 284) => `<text x="${x}" y="${y}" font-family="Space Grotesk,Inter,sans-serif" font-size="13" letter-spacing="2" fill="${W}">${t}</text>`;

  // labdák
  const bBall = r => `<g><circle r="${r}" fill="#E2621B"/><g fill="none" stroke="#3a1608" stroke-width="${r / 7}"><path d="M${-r} 0H${r}M0 ${-r}V${r}"/><path d="M${-r * .7} ${-r * .7}a${r} ${r} 0 0 1 0 ${r * 1.4}M${r * .7} ${-r * .7}a${r} ${r} 0 0 0 0 ${r * 1.4}"/></g><circle r="${r}" fill="none" stroke="#3a1608" stroke-width="${r / 8}"/></g>`;
  const vBall = r => `<g><circle r="${r}" fill="#FFF7E0"/><g fill="none" stroke="#2E5EAA" stroke-width="${r / 5}"><path d="M0 ${-r}C${r * .5} ${-r * .3} ${r * .5} ${r * .3} 0 ${r}"/><path d="M${-r * .95} ${-r * .3}C${-r * .2} 0 ${r * .4} ${-r * .1} ${r * .9} ${-r * .45}"/></g><path d="M${-r * .9} ${r * .4}C${-r * .2} ${r * .2} ${r * .3} ${r * .5} ${r * .7} ${r * .7}" fill="none" stroke="${GOLD}" stroke-width="${r / 5}"/><circle r="${r}" fill="none" stroke="#1b2b4a" stroke-width="${r / 9}"/></g>`;
  const hBall = r => `<g><circle r="${r}" fill="#F7F7F2"/><path d="M0 ${-r * .45}L${r * .43} ${-r * .14}L${r * .27} ${r * .36}H${-r * .27}L${-r * .43} ${-r * .14}Z" fill="#8A1F2E"/><circle r="${r}" fill="none" stroke="#2b2b2b" stroke-width="${r / 8}"/></g>`;
  const wBall = r => `<g><circle r="${r}" fill="${GOLD}"/><path d="M${-r} 0C${-r * .3} ${-r * .5} ${r * .3} ${r * .5} ${r} 0M0 ${-r}C${-r * .5} ${-r * .3} ${r * .5} ${r * .3} 0 ${r}" fill="none" stroke="#2E5EAA" stroke-width="${r / 5}"/><circle r="${r}" fill="none" stroke="#6b4a00" stroke-width="${r / 9}"/></g>`;
  const tBall = (r, c = "#D7F542") => `<g><circle r="${r}" fill="${c}"/><path d="M${-r * .7} ${-r * .7}C0 ${-r * .2} 0 ${r * .2} ${-r * .7} ${r * .7}M${r * .7} ${-r * .7}C0 ${-r * .2} 0 ${r * .2} ${r * .7} ${r * .7}" fill="none" stroke="#fff" stroke-width="${r / 5}"/></g>`;
  const dot = (r, c = "#fff") => `<circle r="${r}" fill="${c}"/>`;
  const shadow = (rx = 8) => `<ellipse rx="${rx}" ry="${rx / 3}" fill="#000" opacity=".25"/>`;

  const DEFS = `<defs><marker id="sa-arr" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${HL}"/></marker>` +
    `<radialGradient id="sa-glow" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>` +
    `<pattern id="sa-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#fff" stroke-opacity=".05"/></pattern></defs>`;

  /* --- jelenetek (400×300) --- */
  const S = {
    kosarlabda: () =>
      field(`<rect x="20" y="20" width="360" height="250" rx="2"/><path d="M380 95H262V195H380"/><circle cx="262" cy="145" r="38"/><path d="M262 145m0 -38a38 38 0 0 0 0 76" stroke-dasharray="6 7"/><path d="M380 38H352A112 112 0 0 0 352 252H380"/><path d="M20 20V270" stroke-width="4"/><circle cx="20" cy="145" r="38"/>`) +
      `<path d="M362 125V165" stroke="#fff" stroke-width="5"/><circle cx="350" cy="145" r="9" fill="none" stroke="#E2621B" stroke-width="3.5"/>` +
      X(95, 90) + X(120, 210) + X(175, 145) + O(150, 70) + O(200, 225) + O(225, 120) +
      draw("M95 90C150 60 200 70 235 100", { arrow: true, dur: 5 }) + draw("M120 210C170 240 230 220 255 190", { arrow: true, dur: 5, begin: .8 }) + draw("M175 145Q215 160 240 140", { arrow: true, dur: 5, begin: 1.6, c: GOLD }) +
      move("M190 150Q270 20 350 140", `<g>${bBall(11)}<g>${spin(1)}</g></g>`, { dur: 2.6, kt: "0;.7;1", kp: "0;1;1" }) +
      pulse(350, 145, 12, GOLD, 2.6, 1.8) + label("KOSÁRLABDA · TAKTIKAI TÁBLA"),
    roplabda: () =>
      field(`<path d="M30 230H370"/><path d="M60 230V245M340 230V245"/><path d="M140 230v8M260 230v8"/>`) +
      `<path d="M200 230V120" stroke="#fff" stroke-width="4"/><rect x="196" y="120" width="8" height="40" fill="url(#sa-grid)" stroke="#fff" stroke-opacity=".7"/><g stroke="#fff" stroke-opacity=".55">${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<path d="M196 ${124 + i * 5}H204"/>`).join("")}</g>` +
      `<path d="M200 112V120" stroke="${GOLD}" stroke-width="3"/>` +
      [[70, 210, 1], [120, 210, 6], [170, 210, 5], [70, 180, 2], [120, 175, 3], [170, 182, 4]].map(([x, y, n]) => `<circle cx="${x}" cy="${y}" r="11" fill="none" stroke="${HL}" stroke-width="2.5"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-size="11" font-family="Inter,sans-serif" font-weight="700" fill="${HL}">${n}</text>`).join("") +
      [[240, 205], [290, 210], [340, 205], [235, 176], [290, 172], [340, 180]].map(([x, y]) => X(x, y, 7)).join("") +
      move("M90 160Q140 30 290 165Q245 40 90 160", `<g>${vBall(12)}<g>${spin(.9)}</g></g>`, { dur: 4 }) +
      draw("M170 182L196 130", { c: GOLD, arrow: true, dur: 4, begin: .2 }) + label("RÖPLABDA · ALAPFELÁLLÁS"),
    kezilabda: () =>
      field(`<rect x="20" y="30" width="360" height="230"/><path d="M200 30V260"/><path d="M380 85A60 60 0 0 0 320 145A60 60 0 0 0 380 205" /><path d="M380 55A90 90 0 0 0 290 145A90 90 0 0 0 380 235" stroke-dasharray="7 8"/><path d="M20 85A60 60 0 0 1 80 145A60 60 0 0 1 20 205"/><path d="M314 145h-8" />`) +
      `<path d="M380 125H392V165H380" fill="none" stroke="#fff" stroke-width="4"/>` +
      O(250, 90) + O(240, 200) + O(195, 145) + X(300, 100) + X(300, 190) + X(285, 145) +
      draw("M195 145C230 120 250 110 250 90", { arrow: true, dur: 4.5 }) + draw("M250 90C280 60 320 70 330 110", { arrow: true, dur: 4.5, begin: 1, c: GOLD }) +
      move("M195 145Q240 60 330 115L386 140", `<g>${hBall(9)}<g>${spin(.7)}</g></g>`, { dur: 3, kt: "0;.8;1", kp: "0;1;1" }) +
      pulse(386, 145, 12, GOLD, 3, 2.3) + label("KÉZILABDA · BEJÁTSZÁS"),
    vizilabda: () => {
      const waves = [60, 100, 140, 180, 220, 260].map((y, i) => `<path d="M10 ${y}q20 -6 40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0t40 0" fill="none" stroke="#fff" stroke-opacity=".13" stroke-width="2"><animateTransform attributeName="transform" type="translate" values="0 0;-40 0" dur="${3 + i * .4}s" repeatCount="indefinite"/></path>`).join("");
      return `<rect x="20" y="30" width="360" height="240" rx="6" fill="#1d4f8a" fill-opacity=".35"/>` + waves +
        field(`<rect x="20" y="30" width="360" height="240" rx="6"/><path d="M60 30V270M340 30V270" stroke="${GOLD}" stroke-opacity=".6" stroke-dasharray="4 6"/><path d="M95 30V270M305 30V270" stroke="#F4D6DB" stroke-opacity=".6" stroke-dasharray="4 6"/><path d="M200 30V270" stroke-dasharray="2 6"/>`) +
        `<path d="M20 125h-10v50h10M380 125h10v50h-10" fill="none" stroke="#fff" stroke-width="4"/>` +
        O(150, 100) + O(230, 190) + O(180, 150) + X(270, 110) + X(250, 160) + X(300, 200) +
        draw("M180 150C220 120 260 130 300 150", { arrow: true, dur: 4 }) +
        move("M180 150C220 90 300 110 384 148", `<g>${wBall(10)}<animateTransform attributeName="transform" type="translate" values="0 0;0 -3;0 0" dur=".8s" repeatCount="indefinite"/></g>`, { dur: 3.4, kt: "0;.75;1", kp: "0;1;1" }) +
        pulse(384, 150, 12, GOLD, 3.4, 2.5) + label("VÍZILABDA · EMBERELŐNY");
    },
    floorball: () =>
      field(`<rect x="20" y="30" width="360" height="240" rx="44"/><path d="M200 30V270"/><circle cx="200" cy="150" r="5" fill="${W}"/><path d="M60 30V270M340 30V270" stroke-dasharray="3 7"/><rect x="330" y="125" width="30" height="50" rx="3"/><rect x="40" y="125" width="30" height="50" rx="3"/>`) +
      `<path d="M352 138v24M48 138v24" stroke="#fff" stroke-width="4"/>` +
      O(120, 90) + O(150, 200) + O(230, 150) + X(280, 110) + X(270, 200) +
      move("M120 90L150 200L230 150L300 120L350 150", `<g>${dot(7, "#fff")}<g fill="#8A1F2E">${[[-3, -3], [3, -3], [0, 3]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="1.6"/>`).join("")}</g></g>`, { dur: 3.2 }) +
      draw("M120 90L150 200L230 150L300 120L350 150", { c: GOLD, dur: 3.2, w: 2 }) +
      `<g transform="translate(230 150)"><path d="M0 0l-34 -30" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M0 0l8 2" stroke="#fff" stroke-width="6" stroke-linecap="round"/><animateTransform attributeName="transform" type="rotate" values="0 230 150;-14 230 150;0 230 150" dur="3.2s" additive="sum" repeatCount="indefinite"/></g>` +
      label("FLOORBALL · PASSZJÁTÉK"),
    tenisz: () =>
      `<rect x="40" y="30" width="320" height="240" fill="#2f6b4f" fill-opacity=".35"/>` +
      field(`<rect x="40" y="30" width="320" height="240"/><path d="M40 60H360M40 240H360"/><path d="M120 60V240M280 60V240"/><path d="M120 150H280"/><path d="M40 150h8M360 150h-8"/>`) +
      `<path d="M200 22V278" stroke="#fff" stroke-width="4"/><path d="M200 22V278" stroke="#000" stroke-opacity=".3" stroke-width="1" stroke-dasharray="2 3"/>` +
      move("M80 90L250 200L330 110L150 70L80 90", shadow(8), { dur: 3.6 }) +
      move("M80 82Q165 100 250 192Q290 130 330 102Q240 40 150 62Q115 60 80 82", tBall(8), { dur: 3.6 }) +
      pulse(250, 200, 10, "#D7F542", 3.6, 1.2) + pulse(150, 70, 10, "#D7F542", 3.6, 3) + label("TENISZ · KERESZTLABDA"),
    asztalitenisz: () =>
      `<path d="M40 200H360" stroke="#fff" stroke-width="6"/><path d="M70 206V262M330 206V262" stroke="${W}" stroke-width="4"/><rect x="40" y="194" width="320" height="6" fill="#1d4f8a"/>` +
      `<path d="M200 200V168" stroke="#fff" stroke-width="3"/><path d="M200 168h0" stroke="${GOLD}" stroke-width="6" stroke-linecap="round"/>` +
      `<path d="M200 200v-32" stroke="url(#sa-grid)" stroke-width="10"/>` +
      move("M30 150Q90 90 130 196Q170 80 290 196Q340 110 375 140Q300 80 260 196Q210 70 110 196Q60 110 30 150", `<g>${dot(6, "#FFB347")}</g>`, { dur: 2.8 }) +
      `<g transform="translate(30 150)"><circle r="16" fill="#C8102E"/><rect x="-3" y="14" width="6" height="18" rx="2" fill="#d9b48f"/><animateTransform attributeName="transform" type="rotate" values="-20;25;-20" dur="2.8s" additive="sum" repeatCount="indefinite"/></g>` +
      `<g transform="translate(372 140)"><circle r="16" fill="#111" stroke="#fff" stroke-opacity=".5"/><rect x="-3" y="14" width="6" height="18" rx="2" fill="#d9b48f"/><animateTransform attributeName="transform" type="rotate" values="20;-25;20" dur="2.8s" begin="1.2s" additive="sum" repeatCount="indefinite"/></g>` +
      label("ASZTALITENISZ · TOPSPIN-CSATA"),
    fallabda: () =>
      field(`<path d="M40 40H360V250H40Z" fill="#fff" fill-opacity=".04"/><path d="M40 80H360" stroke="${HL}"/><path d="M40 175H360" stroke="${HL}"/><path d="M40 228H360" stroke-width="10" stroke="#C8102E" stroke-opacity=".7"/><path d="M200 175V250"/>`) +
      `<text x="48" y="74" font-size="11" fill="${W}" font-family="Inter,sans-serif">OUT</text><text x="48" y="170" font-size="11" fill="${W}" font-family="Inter,sans-serif">SERVICE</text><text x="48" y="222" font-size="11" fill="${W}" font-family="Inter,sans-serif">TIN</text>` +
      move("M80 280L250 120L340 260", `<g>${dot(7, "#1a1a1a")}<circle r="7" fill="none" stroke="#fff" stroke-width="1.5"/><circle cx="-2" r="1.3" fill="${GOLD}"/><circle cx="2" r="1.3" fill="${GOLD}"/></g>`, { dur: 2.4 }) +
      pulse(250, 120, 16, GOLD, 2.4, 1.15) + draw("M80 280L250 120L340 260", { c: W2, dur: 2.4, w: 2 }) + label("FALLABDA · ELSŐ FAL"),
    atletika: () => {
      const tr = i => { const r = 70 + i * 14; return `<path d="M130 ${150 - r}H270A${r} ${r} 0 0 1 270 ${150 + r}H130A${r} ${r} 0 0 1 130 ${150 - r}Z"/>`; };
      return `<path d="M130 52H270A98 98 0 0 1 270 248H130A98 98 0 0 1 130 52Z" fill="#C0392B" fill-opacity=".35"/>` +
        field([0, 1, 2].map(tr).join("") + `<path d="M230 52V108" stroke="#fff" stroke-width="4"/><rect x="130" y="110" width="140" height="80" rx="4" stroke-opacity=".5"/>`) +
        `<g fill="${HL}" font-size="10" font-family="Inter,sans-serif" font-weight="700"><text x="238" y="72">1</text><text x="238" y="86">2</text><text x="238" y="100">3</text></g>` +
        `<g stroke="#fff" stroke-width="2">${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${226 + (i % 2) * 4} ${54 + i * 9}h4"/>`).join("")}</g>` +
        move("M230 80H270A70 70 0 0 1 270 220H130A70 70 0 0 1 130 80Z", `<g>${dot(7, GOLD)}<circle r="13" fill="url(#sa-glow)"/></g>`, { dur: 4 }) +
        move("M230 94H270A56 56 0 0 1 270 206H130A56 56 0 0 1 130 94Z", dot(6, HL), { dur: 4.4 }) +
        move("M230 66H270A84 84 0 0 1 270 234H130A84 84 0 0 1 130 66Z", dot(6, "#fff"), { dur: 4.8 }) +
        `<text x="200" y="158" text-anchor="middle" font-family="Space Grotesk,Inter,sans-serif" font-size="22" font-weight="700" fill="#fff" fill-opacity=".85">400 m</text>` + label("ATLÉTIKA · KÖRPÁLYA");
    },
    tajfutas: () => {
      const cont = [[200, 150, 150, 95], [200, 150, 120, 72], [200, 150, 90, 52], [200, 150, 60, 32], [205, 150, 30, 14]]
        .map(([x, y, rx, ry], i) => `<ellipse cx="${x + i * 6}" cy="${y - i * 3}" rx="${rx}" ry="${ry}" transform="rotate(-12 200 150)" fill="none" stroke="#C67B3A" stroke-opacity=".7" stroke-width="2"/>`).join("") +
        `<path d="M20 230C90 200 120 260 200 240S330 210 380 250" fill="none" stroke="#5DADE2" stroke-width="3" stroke-opacity=".7"/>`;
      const pts = [[60, 70], [150, 60], [255, 105], [320, 190], [190, 215], [95, 170]];
      const route = "M60 70" + pts.slice(1).map(p => `L${p[0]} ${p[1]}`).join("");
      return `<rect x="20" y="20" width="360" height="260" rx="6" fill="#fff" fill-opacity=".06"/>` + cont +
        `<path d="M60 56L72 78H48Z" fill="none" stroke="#E040FB" stroke-width="3"/>` +
        pts.slice(1).map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="12" fill="none" stroke="#E040FB" stroke-width="3"/><text x="${x + 15}" y="${y - 10}" font-size="13" font-weight="700" fill="#E040FB" font-family="Inter,sans-serif">${i + 1}</text>`).join("") +
        draw(route, { c: "#E040FB", w: 2.5, dur: 6 }) + move(route, `<g>${dot(5, GOLD)}<circle r="11" fill="url(#sa-glow)"/></g>`, { dur: 6, kt: "0;.45;1", kp: "0;1;1" }) +
        `<g transform="translate(350 50)"><path d="M0 -16V16M-5 -12L0 -18L5 -12" stroke="#fff" stroke-width="2" fill="none"/><text y="30" text-anchor="middle" font-size="11" fill="#fff" font-family="Inter,sans-serif">É</text></g>` + label("TÁJFUTÁS · PÁLYA");
    },
    uszas: () => {
      const lanes = [70, 115, 160, 205].map(y => `<path d="M20 ${y}H380" stroke="#fff" stroke-width="3" stroke-dasharray="6 6" stroke-opacity=".55"><animate attributeName="stroke-dashoffset" values="0;12" dur="1s" repeatCount="indefinite"/></path>`).join("");
      const sw = (y, dur, begin, c) => move(`M30 ${y}H370H30`, `<g><path d="M-40 0q10 -6 20 0t20 0" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2"/><circle r="7" fill="${c}"/><path d="M4 -8q8 6 0 16" stroke="#fff" stroke-width="2" fill="none"><animateTransform attributeName="transform" type="rotate" values="0;360" dur=".7s" repeatCount="indefinite"/></path></g>`, { dur, begin, rotate: "auto" });
      return `<rect x="20" y="25" width="360" height="225" rx="4" fill="#1d6fa8" fill-opacity=".38"/>` + lanes +
        field(`<rect x="20" y="25" width="360" height="225" rx="4"/><path d="M60 25V250M340 25V250" stroke-dasharray="2 8"/>`) +
        sw(92, 5, 0, GOLD) + sw(137, 5.6, .4, HL) + sw(182, 5.2, .9, "#fff") + sw(227, 6, .2, "#7FD1FF") +
        `<g fill="${W}" font-family="Inter,sans-serif" font-size="11"><text x="26" y="96">1</text><text x="26" y="141">2</text><text x="26" y="186">3</text><text x="26" y="231">4</text></g>` + label("ÚSZÁS · 50 M-ES MEDENCE", 22, 280);
    },
    vizisport: () => {
      const waves = [210, 235, 260].map((y, i) => `<path d="M-40 ${y}q25 -10 50 0t50 0t50 0t50 0t50 0t50 0t50 0t50 0t50 0t50 0" fill="none" stroke="#7FD1FF" stroke-opacity="${.5 - i * .12}" stroke-width="3"><animateTransform attributeName="transform" type="translate" values="0 0;-50 0" dur="${2 + i * .6}s" repeatCount="indefinite"/></path>`).join("");
      return `<circle cx="320" cy="70" r="30" fill="${GOLD}" fill-opacity=".8"/><circle cx="320" cy="70" r="46" fill="url(#sa-glow)"/>` +
        field(`<path d="M20 120L80 90L130 110L190 70L250 105L300 85L380 115" stroke-opacity=".5"/>`) + waves +
        `<g><animateTransform attributeName="transform" type="translate" values="40 0;250 0;40 0" dur="12s" repeatCount="indefinite"/>` +
        `<g><animateTransform attributeName="transform" type="rotate" values="-3 80 200;3 80 200;-3 80 200" dur="2s" repeatCount="indefinite"/>` +
        `<path d="M10 200Q80 214 150 200Q80 192 10 200Z" fill="#C8102E"/><circle cx="80" cy="188" r="7" fill="#fff"/><path d="M80 194v6" stroke="#fff" stroke-width="5"/>` +
        `<g><animateTransform attributeName="transform" type="rotate" values="35 80 196;-35 80 196;35 80 196" dur="1.2s" repeatCount="indefinite"/><path d="M40 196H120" stroke="#fff" stroke-width="3"/><path d="M34 190l10 6l-10 6zM126 190l-10 6l10 6z" fill="${GOLD}"/></g></g></g>` +
        label("VÍZISPORT · KAJAK-KENU");
    },
    vitorlazas: () => {
      const waves = [215, 240, 265].map((y, i) => `<path d="M-40 ${y}q25 -10 50 0t50 0t50 0t50 0t50 0t50 0t50 0t50 0t50 0t50 0" fill="none" stroke="#7FD1FF" stroke-opacity="${.55 - i * .14}" stroke-width="3"><animateTransform attributeName="transform" type="translate" values="0 0;-50 0" dur="${2.4 + i * .7}s" repeatCount="indefinite"/></path>`).join("");
      const wind = [60, 95, 130].map((y, i) => `<path d="M20 ${y}h60q15 0 15 -10" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1"><animate attributeName="stroke-dashoffset" values="1;0;-1" dur="3s" begin="${i * .5}s" repeatCount="indefinite"/></path>`).join("");
      return wind + field(`<path d="M150 230L300 120L330 230" stroke-dasharray="4 8" stroke="${GOLD}"/>`) +
        `<g transform="translate(300 120)"><circle r="8" fill="${GOLD}"/><path d="M0 8v10" stroke="${GOLD}" stroke-width="3"/>${pulse(0, 0, 10, GOLD, 2.5)}</g>` +
        `<g><animateTransform attributeName="transform" type="translate" values="0 0;8 -4;0 0" dur="3s" repeatCount="indefinite"/><g><animateTransform attributeName="transform" type="rotate" values="-4 170 220;4 170 220;-4 170 220" dur="3s" repeatCount="indefinite"/>` +
        `<path d="M110 218H232L214 238H128Z" fill="#fff"/><path d="M170 212V60" stroke="#fff" stroke-width="4"/><path d="M174 66Q235 130 226 206H174Z" fill="${HL}"/><path d="M166 80Q118 150 124 206H166Z" fill="#fff" fill-opacity=".85"/><path d="M170 60l18 6l-18 6z" fill="#C8102E"/></g></g>` + waves + label("VITORLÁZÁS · REGATTA");
    },
    buvar: () => {
      const bub = (x, d, b, r) => `<circle cx="${x}" cy="270" r="${r}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.5"><animate attributeName="cy" values="270;10" dur="${d}s" begin="${b}s" repeatCount="indefinite"/><animate attributeName="cx" values="${x};${x + 8};${x - 6};${x}" dur="${d}s" begin="${b}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;1;0" dur="${d}s" begin="${b}s" repeatCount="indefinite"/></circle>`;
      return `<rect x="0" y="0" width="400" height="300" fill="url(#sa-dg)"/>` +
        `<defs><linearGradient id="sa-dg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5DADE2" stop-opacity=".25"/><stop offset="1" stop-color="#0b2545" stop-opacity=".5"/></linearGradient></defs>` +
        `<g fill="${W}" font-family="Inter,sans-serif" font-size="11">${[0, 10, 20, 30, 40].map((m, i) => `<text x="22" y="${40 + i * 52}">${m} m</text><path d="M58 ${36 + i * 52}H74" stroke="${W}"/>`).join("")}</g>` +
        [bub(250, 6, 0, 4), bub(262, 7, 1.2, 3), bub(240, 5.5, 2.4, 5), bub(255, 6.5, 3.6, 2.5)].join("") +
        `<g><animateTransform attributeName="transform" type="translate" values="0 0;-20 10;0 0" dur="7s" repeatCount="indefinite"/>` +
        `<g transform="translate(250 190)"><path d="M-70 0q35 -16 70 -6l40 -4" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round"/><circle cx="48" cy="-12" r="11" fill="#fff"/><rect x="44" y="-18" width="14" height="9" rx="3" fill="#5DADE2"/><rect x="-30" y="-24" width="40" height="11" rx="5" fill="${GOLD}"/>` +
        `<path d="M-70 0l-22 -10M-70 0l-24 6" stroke="${HL}" stroke-width="7" stroke-linecap="round"><animateTransform attributeName="transform" type="rotate" values="-10 -70 0;12 -70 0;-10 -70 0" dur="1.4s" repeatCount="indefinite"/></path></g></g>` +
        move("M420 80H-40", `<path d="M0 0q14 -10 26 0q-12 10 -26 0zM26 0l10 -7v14z" fill="${HL}" opacity=".85"/>`, { dur: 9 }) +
        move("M420 120H-40", `<path d="M0 0q10 -7 18 0q-8 7 -18 0zM18 0l7 -5v10z" fill="#fff" opacity=".7"/>`, { dur: 11, begin: 2 }) + label("BÚVÁRSPORT · MERÜLÉS", 120, 284);
    },
    vivas: () =>
      field(`<rect x="20" y="170" width="360" height="40" fill="#fff" fill-opacity=".06"/><path d="M200 170V210M140 170V210M260 170V210"/><path d="M40 170V210M360 170V210" stroke-dasharray="3 4"/>`) +
      `<g font-family="Inter,sans-serif" font-size="10" fill="${W}"><text x="135" y="226">2 m</text><text x="195" y="226">0</text><text x="255" y="226">2 m</text></g>` +
      `<g><animateTransform attributeName="transform" type="translate" values="0 0;28 0;0 0" dur="2.4s" repeatCount="indefinite"/><g transform="translate(130 150)"><circle cx="0" cy="-58" r="12" fill="#fff"/><path d="M0 -46V-6M0 -6L-22 18M0 -6L18 18M0 -36L30 -42" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M30 -42L100 -60" stroke="#e8e8e8" stroke-width="2.5"><animateTransform attributeName="transform" type="rotate" values="0 30 -42;-6 30 -42;0 30 -42" dur="2.4s" repeatCount="indefinite"/></path></g></g>` +
      `<g><animateTransform attributeName="transform" type="translate" values="0 0;-20 0;0 0" dur="2.4s" begin=".3s" repeatCount="indefinite"/><g transform="translate(270 150)"><circle cx="0" cy="-58" r="12" fill="${HL}"/><path d="M0 -46V-6M0 -6L22 18M0 -6L-18 18M0 -36L-30 -44" stroke="${HL}" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M-30 -44L-98 -56" stroke="#e8e8e8" stroke-width="2.5"/></g></g>` +
      `<g transform="translate(205 96)"><path d="M0 -14L4 -4L14 0L4 4L0 14L-4 4L-14 0L-4 -4Z" fill="${GOLD}"><animate attributeName="opacity" values="0;0;1;0;0" keyTimes="0;.4;.5;.62;1" dur="2.4s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="scale" values=".2;.2;1.4;.2;.2" keyTimes="0;.4;.5;.62;1" dur="2.4s" repeatCount="indefinite"/></path></g>` +
      `<g transform="translate(40 40)"><rect width="56" height="22" rx="4" fill="#000" fill-opacity=".25"/><circle cx="14" cy="11" r="6" fill="#2ECC71"><animate attributeName="opacity" values=".2;.2;1;1;.2" keyTimes="0;.48;.5;.8;1" dur="2.4s" repeatCount="indefinite"/></circle><circle cx="42" cy="11" r="6" fill="#E74C3C" opacity=".2"/></g>` +
      label("VÍVÁS · TOUCHÉ"),
    ottusa: () => {
      const ic = [["M-8 4L0 -8L8 4M0 -8V8", "Lovaglás"], ["M-10 2q5 -6 10 0t10 0M-10 8q5 -6 10 0t10 0", "Úszás"], ["M-10 10L10 -10M-6 -10L10 6", "Vívás"], ["M0 -10V10M-10 0H10", "Lövészet"], ["M-6 10L0 -2L6 10M0 -2V-10M-6 -6L6 -6", "Futás"]];
      return `<g transform="translate(200 150)"><circle r="60" fill="none" stroke="${W}" stroke-width="2.5"/><circle r="42" fill="none" stroke="${W}" stroke-width="2.5"/><circle r="24" fill="none" stroke="${HL}" stroke-width="2.5"/><circle r="8" fill="${GOLD}"/>` +
        `<path d="M-80 0H80M0 -80V80" stroke="${W2}" stroke-width="1.5"/>` +
        `<g>${spin(24)}${ic.map(([d, t], i) => { const a = (i * 72 - 90) * Math.PI / 180, x = Math.cos(a) * 110, y = Math.sin(a) * 110; return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><g>${spin(24, 360, 0)}<circle r="22" fill="#fff" fill-opacity=".1" stroke="${HL}" stroke-width="2"/><path d="${d}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g></g>`; }).join("")}</g>` +
        `<circle r="4" fill="#E74C3C"><animate attributeName="cx" values="30;-6;12;2;0" dur="3s" repeatCount="indefinite"/><animate attributeName="cy" values="-36;20;-8;3;0" dur="3s" repeatCount="indefinite"/></circle>${pulse(0, 0, 10, "#E74C3C", 3, 2.6)}</g>` +
        label("ÖTTUSA · ÖT SPORTÁG");
    },
    sulyemeles: () =>
      field(`<rect x="70" y="240" width="260" height="14" rx="2" fill="#fff" fill-opacity=".08"/>`) +
      `<g font-family="Inter,sans-serif" font-size="11" fill="${W}">${[0, 1, 2, 3].map(i => `<path d="M350 ${230 - i * 50}h16" stroke="${W}"/><text x="370" y="${234 - i * 50}">${i * 50}</text>`).join("")}</g>` +
      `<g><animateTransform attributeName="transform" type="translate" values="0 0;0 0;0 -150;0 -150;0 0" keyTimes="0;.15;.45;.75;1" dur="4s" repeatCount="indefinite" calcMode="spline" keySplines="0 0 1 1;.3 0 .2 1;0 0 1 1;.6 0 .8 1"/>` +
      `<path d="M60 220H340" stroke="#ddd" stroke-width="6" stroke-linecap="round"/>` +
      [[88, 64, "#C8102E"], [106, 54, "#2E5EAA"], [122, 44, GOLD], [312, 64, "#C8102E"], [294, 54, "#2E5EAA"], [278, 44, GOLD]].map(([x, h, c]) => `<rect x="${x - 7}" y="${220 - h / 2}" width="14" height="${h}" rx="3" fill="${c}"/>`).join("") +
      `<path d="M66 214v12M334 214v12" stroke="#fff" stroke-width="4"/></g>` +
      `<g transform="translate(200 110)"><text text-anchor="middle" font-family="Space Grotesk,Inter,sans-serif" font-size="30" font-weight="700" fill="#fff" opacity="0">GOOD LIFT<animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;.45;.5;.72;.8" dur="4s" repeatCount="indefinite"/></text></g>` +
      `<g transform="translate(150 140)">${[0, 1, 2].map(i => `<circle cx="${i * 50}" r="7" fill="#fff" opacity=".15"><animate attributeName="opacity" values=".15;.15;1;1;.15" keyTimes="0;.47;.52;.72;.8" dur="4s" repeatCount="indefinite"/></circle>`).join("")}</g>` +
      label("SÚLYEMELÉS · LÖKÉS"),
    aikido: () =>
      `<rect x="40" y="30" width="320" height="240" fill="url(#sa-grid)"/>` +
      field(`<path d="M40 30H360V270H40Z M200 30V270M40 150H360" stroke-opacity=".35"/>`) +
      draw("M200 70A80 80 0 1 1 140 98", { c: "#fff", w: 14, dur: 5 }) +
      `<g transform="translate(200 150)"><g>${spin(3.6)}<circle cx="50" cy="0" r="10" fill="${HL}"/><circle cx="-50" cy="0" r="10" fill="#fff"/><path d="M-50 0A50 50 0 0 1 50 0" fill="none" stroke="${GOLD}" stroke-width="2.5" stroke-dasharray="4 6"/></g></g>` +
      label("AIKIDO · IRIMI TENKAN"),
    aerobik: () => {
      const bars = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => `<rect x="${60 + i * 24}" y="120" width="14" height="60" rx="4" fill="${i % 3 ? HL : GOLD}" fill-opacity=".85"><animate attributeName="height" values="20;${50 + (i * 37) % 60};30;${70 - (i * 13) % 40};20" dur="${1.1 + (i % 4) * .15}s" repeatCount="indefinite"/><animate attributeName="y" values="160;${130 - (i * 37) % 60};150;${110 + (i * 13) % 40};160" dur="${1.1 + (i % 4) * .15}s" repeatCount="indefinite"/></rect>`).join("");
      return bars + `<path d="M40 180H360" stroke="${W}" stroke-width="2"/>` +
        `<rect x="120" y="215" width="160" height="22" rx="6" fill="#fff" fill-opacity=".15" stroke="${W}"/><path d="M135 237v12M265 237v12" stroke="${W}" stroke-width="4"/>` +
        draw("M30 70H120L135 40L150 100L165 55L178 70H370", { c: "#fff", w: 3, dur: 3 }) +
        `<text x="345" y="60" font-family="Space Grotesk,Inter,sans-serif" font-size="13" fill="#fff" text-anchor="end">128 BPM</text>` + label("AEROBIK · STEP");
    },
    klub: () =>
      `<g transform="translate(200 150)"><circle r="96" fill="none" stroke="${W}" stroke-width="2.5"/><circle r="78" fill="none" stroke="${W2}" stroke-width="2"/><g>${spin(30)}${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => `<circle cx="0" cy="-96" r="4" fill="${i % 3 ? W : GOLD}" transform="rotate(${i * 30})"/>`).join("")}</g>` +
      `<path d="M0 -58L14 -18L56 -18L22 6L35 48L0 22L-35 48L-22 6L-56 -18L-14 -18Z" fill="#fff"><animateTransform attributeName="transform" type="scale" values="1;1.06;1" dur="3s" repeatCount="indefinite"/></path></g>` + label("MAFC · 1897")
  };
  S.szabadido = S.klub;

  /* --- ikonok (64×64, a szövegszínnel) --- */
  const I = {
    kosarlabda: `<circle cx="32" cy="32" r="22"/><path d="M10 32H54M32 10V54M16 16a24 24 0 0 1 0 32M48 16a24 24 0 0 0 0 32"/>`,
    roplabda: `<circle cx="32" cy="32" r="22"/><path d="M32 10c10 10 10 28 0 44M12 24c12 6 28 4 40-6M14 44c10-6 26-6 38 2"/>`,
    kezilabda: `<circle cx="32" cy="32" r="22"/><path d="M32 22l9 7-3 11H26l-3-11z"/><path d="M32 10v12M41 29l11-4M38 40l7 9M26 40l-7 9M23 29l-11-4"/>`,
    vizilabda: `<circle cx="32" cy="26" r="15"/><path d="M17 26c8-6 22-6 30 0M32 11c-6 8-6 22 0 30"/><path d="M6 50q6-5 13 0t13 0t13 0t13 0"/>`,
    floorball: `<circle cx="44" cy="44" r="10"/><circle cx="41" cy="41" r="1.6" fill="currentColor"/><circle cx="47" cy="43" r="1.6" fill="currentColor"/><circle cx="43" cy="48" r="1.6" fill="currentColor"/><path d="M10 8l20 30q2 4 8 4"/>`,
    tenisz: `<ellipse cx="26" cy="24" rx="14" ry="17" transform="rotate(-35 26 24)"/><path d="M35 37l14 16M18 18l14 12M16 28l14-10"/><circle cx="50" cy="16" r="6"/>`,
    asztalitenisz: `<circle cx="26" cy="28" r="15"/><path d="M36 39l12 12" stroke-width="7"/><circle cx="50" cy="16" r="5"/>`,
    fallabda: `<ellipse cx="24" cy="20" rx="10" ry="14" transform="rotate(-30 24 20)"/><path d="M31 31l18 22"/><circle cx="46" cy="18" r="5"/><path d="M8 58H56"/>`,
    atletika: `<path d="M12 50a20 20 0 0 1 0-36h40a20 20 0 0 1 0 36z"/><path d="M18 42a12 12 0 0 1 0-20h28a12 12 0 0 1 0 20z"/><path d="M38 6v14"/>`,
    tajfutas: `<path d="M14 10v46"/><path d="M14 12h30v24H14z"/><path d="M14 12l30 24" /><path d="M14 36L44 12V36Z" fill="currentColor" fill-opacity=".25"/>`,
    uszas: `<circle cx="40" cy="18" r="6"/><path d="M10 32l16-8 10 8 10-4"/><path d="M6 44q6-5 13 0t13 0t13 0t13 0M6 54q6-5 13 0t13 0t13 0t13 0"/>`,
    vizisport: `<path d="M6 42q26 10 52 0q-26-6-52 0z"/><path d="M14 18L50 54"/><path d="M10 14l8 2-2 8zM54 58l-8-2 2-8z" fill="currentColor"/>`,
    vitorlazas: `<path d="M30 8v38"/><path d="M33 12c12 10 14 22 12 32H33z"/><path d="M27 18c-8 8-10 18-9 26h9z"/><path d="M12 48h40l-6 6H18z"/>`,
    buvar: `<rect x="12" y="18" width="40" height="22" rx="10"/><path d="M32 18v22"/><path d="M52 30h4v-14"/><circle cx="22" cy="52" r="3"/><circle cx="32" cy="56" r="2"/><circle cx="14" cy="58" r="2"/>`,
    vivas: `<path d="M10 54L48 12M54 54L16 12"/><path d="M14 44l6 6M50 44l-6 6"/><circle cx="12" cy="56" r="3" fill="currentColor"/><circle cx="52" cy="56" r="3" fill="currentColor"/>`,
    ottusa: `<path d="M32 6l7 18h19l-15 11 6 19-17-12-17 12 6-19L6 24h19z"/>`,
    sulyemeles: `<path d="M8 32h48"/><rect x="12" y="20" width="6" height="24" rx="2"/><rect x="20" y="24" width="5" height="16" rx="2"/><rect x="46" y="20" width="6" height="24" rx="2"/><rect x="39" y="24" width="5" height="16" rx="2"/>`,
    aikido: `<path d="M32 10a22 22 0 1 1-18 9" stroke-width="5"/><circle cx="32" cy="32" r="4" fill="currentColor"/>`,
    aerobik: `<path d="M4 34h14l5-14 8 26 7-18 5 6h17"/><rect x="16" y="48" width="32" height="7" rx="3"/>`,
    klub: `<path d="M32 8l6 16h17l-14 10 5 17-14-10-14 10 5-17L9 24h17z"/>`
  };
  I.szabadido = I.klub;
  // ikon-mozgás a kártya fölé vitt egérre
  const MOT = { kosarlabda: "bounce", roplabda: "spin", kezilabda: "spin", vizilabda: "bob", floorball: "swing", tenisz: "swing", asztalitenisz: "swing", fallabda: "swing", atletika: "run", tajfutas: "wave", uszas: "bob", vizisport: "bob", vitorlazas: "bob", buvar: "bob", vivas: "swing", ottusa: "spin", sulyemeles: "lift", aikido: "spin", aerobik: "beat", klub: "spin" };

  const strip = s => reduce() ? s.replace(/<animate[^>]*\/>/g, "").replace(/<animate[^>]*>.*?<\/animate[^>]*>/g, "") : s;
  window.SPORTART = {
    has: k => !!S[k],
    scene(k, title) {
      const f = S[k] || S.klub;
      return strip(`<svg class="sport-scene" viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${title ? title.replace(/"/g, "") + " – " : ""}sematikus ábra">${DEFS}${f()}</svg>`);
    },
    icon(k, cls = "") {
      return `<svg class="sport-ic mot-${MOT[k] || "spin"} ${cls}" viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><g class="ic-g">${I[k] || I.klub}</g></svg>`;
    }
  };
})();
