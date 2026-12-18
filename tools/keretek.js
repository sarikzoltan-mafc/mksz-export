// MAFC honlap – utánpótlás-játékoskeretek frissítése
// Röplabda: hunvolley.info csapatprofilok  →  mafc-honlap/data/up-roplabda.json
// Kosárlabda: mkosz.hu csapatoldalak       →  mafc-honlap/data/up-kosarlabda.json
// Futtatás: node tools/keretek.js  (hetente a GitHub-folyamat futtatja)
// Ha egy csapat oldala nem érhető el, vagy egy játékost sem sikerül kiolvasni,
// annak a csapatnak a korábbi kerete változatlanul megmarad.
// Kiskorú játékosokról csak a nevet és a mérkőzésszámot / posztot tároljuk
// (születési dátum, magasság, testsúly, fotó nem kerül át).
"use strict";
const fs = require("fs");
const path = require("path");

// ÚJ IDÉNYNÉL ezt a két értéket és a csapatlistákat kell átírni.
const HV_EVAD = "2026";      // hunvolley p_evad_kod
const MK_EVAD = "x2627";     // mkosz idénykód

const DATA = path.join(__dirname, "..", "mafc-honlap", "data");
const UA = "Mozilla/5.0 (compatible; MAFC-honlap/1.0; +https://www.mafc.hu)";

// röplabda: "<korosztály>|<csapatnév az Eredményfigyelőben>" → hunvolley csapat_fo_kod
const HV_TEAMS = {
  "20|MAFC": 56, "20|MAFC Piros": 57,
  "18|MAFC": 166, "18|MAFC Piros": 167,
  "16|MAFC": 284, "16|MAFC Piros": 285,
  "14|MAFC Piros": 425, "14|MAFC-NLG": 426
};
// kosárlabda: mkosz csapat-azonosítók (<bajnokság>/<csapat>/<név>)
const MK_TEAMS = [
  "hunu11/1484/mafc-bikszadi", "hunu11/10519/mafc-grosics",
  "hunu12/2652/mafc-gabanyi", "hunu12/3085/mafc-heisler", "hunu12/787/mafc-mokos", "hun_jas_kiv/69668/mafc",
  "hunu14/2066/mafc-a", "hunu14/10101/mafc-b", "hun_bud_rfs/3367/mafc-c", "hun_bud_fsb/79105/mafc-u14", "hunu14_3x3/3879/mafc",
  "hunu16/2067/mafc-a", "hunu16/4862/mafc-b", "hun_bud_fkb/79138/mafc-u16",
  "hunu18/90037/mafc-a", "hun2au20/27010/ujbuda-mafc-u21"
];

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = s => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m);
const titleCase = n => n.trim().split(/\s+/).map(w => w.split("-").map(p => p.charAt(0).toLocaleUpperCase("hu") + p.slice(1).toLocaleLowerCase("hu")).join("-")).join(" ");

async function get(url, enc) {
  const r = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error("HTTP " + r.status);
  const b = await r.arrayBuffer();
  return new TextDecoder(enc || "utf-8").decode(b);
}
const read = f => { try { return JSON.parse(fs.readFileSync(path.join(DATA, f), "utf8")); } catch { return { csapatok: {} }; } };
const write = (f, o) => fs.writeFileSync(path.join(DATA, f), JSON.stringify(o, null, 1) + "\n", "utf8");
const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Budapest" });

async function roplabda() {
  const old = read("up-roplabda.json"), out = { forras: "MRSZ – hunvolley.info csapatprofilok", frissitve: old.frissitve || "", csapatok: {} };
  let changed = false;
  for (const [key, fo] of Object.entries(HV_TEAMS)) {
    const url = `https://www.hunvolley.info/pr_a/920/003/p_003.asp?p_sportszervezet_kod=26&p_csapat_fo_kod=${fo}&p_evad_kod=${HV_EVAD}&p_nev=MUEGYETEMIATLETIKAIESFOOTBALLCLUBBUDAPEST`;
    try {
      const html = await get(url, "windows-1250");
      const parts = html.split(/oldal_submit_publikus\('\/pr_a\/900\/002\/p_002\.asp\?p_szemely_kod=/).slice(1);
      const seen = new Set(), list = [];
      for (const p of parts) {
        const id = +(p.match(/^(\d+)/) || [])[1];
        const nm = decode((p.match(/class="vw_black_cc_01"[^>]*>([^<]+)</) || [])[1] || "").trim();
        if (!id || !nm || /^\d+\.$/.test(nm) || seen.has(id)) continue;
        seen.add(id);
        const m = +((p.match(/M:<\/td>\s*<td[^>]*>\s*<\/td>\s*<td[^>]*>\s*(\d*)\s*<\/td>/) || [])[1] || 0);
        list.push([titleCase(nm), id, m]);
      }
      if (!list.length) throw new Error("nincs kiolvasható játékos");
      const prev = (old.csapatok[key] || {}).jatekosok || [];
      if (prev.length >= 6 && list.length < prev.length / 2) throw new Error(`gyanúsan kevés játékos (${list.length}, korábban ${prev.length})`);
      out.csapatok[key] = { fo, url, jatekosok: list };
      console.log(`röplabda ${key}: ${list.length} játékos`);
    } catch (e) {
      console.log(`röplabda ${key}: HIBA (${e.message}) – a korábbi keret marad`);
      if (old.csapatok[key]) out.csapatok[key] = old.csapatok[key];
    }
  }
  changed = JSON.stringify(out.csapatok) !== JSON.stringify(old.csapatok);
  if (changed) { out.frissitve = today(); write("up-roplabda.json", out); }
  return changed;
}

async function kosarlabda() {
  const old = read("up-kosarlabda.json"), out = { forras: "MKOSZ – mkosz.hu csapatoldalak", frissitve: old.frissitve || "", csapatok: {} };
  for (const slug of MK_TEAMS) {
    const liga = slug.split("/")[0], url = `https://mkosz.hu/csapat/${MK_EVAD}/${slug}`;
    try {
      const html = await get(url);
      const re = new RegExp(`<a href="https://mkosz\\.hu/jatekos/${MK_EVAD}/[^/]+/(\\d+)/[^"]*" title="([^"]+)">[\\s\\S]*?</a>\\s*</td>\\s*<td>[^<]*</td>\\s*<td>([^<]*)</td>`, "g");
      const seen = new Set(), list = [];
      for (const m of html.matchAll(re)) {
        const id = +m[1]; if (seen.has(id)) continue; seen.add(id);
        const pz = m[3].trim();
        list.push([titleCase(decode(m[2])), id, pz && pz !== "1-5" ? "poszt: " + pz : ""]);
      }
      if (!list.length) throw new Error("nincs kiolvasható játékos");
      const prev = (old.csapatok[slug] || {}).jatekosok || [];
      if (prev.length >= 6 && list.length < prev.length / 2) throw new Error(`gyanúsan kevés játékos (${list.length}, korábban ${prev.length})`);
      const edzo = [...html.matchAll(/<h5>\s*([^<]*edző[^<]*)<\/h5>\s*<p>\s*Neve:\s*([^<]+)</gi)].map(m => `${decode(m[1]).trim()}: ${decode(m[2]).trim()}`).join("; ");
      out.csapatok[slug] = { url, edzo, link: `https://mkosz.hu/jatekos/${MK_EVAD}/${liga}/{id}/`, jatekosok: list };
      console.log(`kosárlabda ${slug}: ${list.length} játékos${edzo ? ", " + edzo : ""}`);
    } catch (e) {
      console.log(`kosárlabda ${slug}: HIBA (${e.message}) – a korábbi keret marad`);
      if (old.csapatok[slug]) out.csapatok[slug] = old.csapatok[slug];
    }
  }
  const changed = JSON.stringify(out.csapatok) !== JSON.stringify(old.csapatok);
  if (changed) { out.frissitve = today(); write("up-kosarlabda.json", out); }
  return changed;
}

(async () => {
  const a = await roplabda(), b = await kosarlabda();
  console.log(a || b ? "Változott keret – mentve." : "Nincs változás.");
})().catch(e => { console.error(e); process.exit(1); });
