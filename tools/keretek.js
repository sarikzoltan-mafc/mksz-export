// MAFC honlap – utánpótlás-játékoskeretek frissítése
// Röplabda: hunvolley.info csapatprofilok  →  mafc-honlap/data/up-roplabda.json
// Kosárlabda: mkosz.hu csapatoldalak       →  mafc-honlap/data/up-kosarlabda.json
// Vízilabda: MVLSZ jegyzőkönyvi adatok (ivr.waterpolo.hu) – a MAFC idei meccseinek kerete  →  mafc-honlap/data/up-vizilabda.json
// Tájfutás: MTFSZ Adatbank – a MAFC versenyzőinek minősítési ranglistája  →  mafc-honlap/data/tajfutas-ranglista.json
// Kézilabda: MKSZ jegyzőkönyvek (public.mksz.hu) – a MAFC idei meccseinek kerete összesítve  →  mafc-honlap/data/up-kezilabda.json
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
  "hunu18/90037/mafc-a", "hun2au20/27010/ujbuda-mafc-u21",
  // felnőtt: MAFC Martos (NB II. Kiemelt; a regionális csapat külön kerete)
  "hun3ki/40029/mafc-martos", "hun_bud_rkfb/79010/mafc-martos",
  // felnőtt: MAFC-BME (az MKOSZ-nál Újbuda MAFC, NB I. B Piros)
  "hun2a/9218/ujbuda-mafc",
  // férfi egyetemi (MEFOB) csapat
  "hun_univk/23005/bme-mafc",
  // felnőtt női csapat (Női Amatőr NB I. Fehér csoport)
  "whun2b/51139/mafc",
  // női egyetemi (MEFOB) csapat – Leány egyetemi bajnokság, Nyugat
  "whun_univn/25130/bme-mafc"
];
// Ezeknél a csapatoknál a keret mellé a játékosstatisztika is bekerül (mkosz.hu/csapat-statisztika)
const MK_STAT = new Set(["whun2b/51139/mafc", "whun_univn/25130/bme-mafc"]);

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
      const re = new RegExp(`<a href="https://mkosz\\.hu/jatekos/${MK_EVAD}/[^/]+/([A-Z]?\\d+)/[^"]*" title="([^"]+)">[\\s\\S]*?</a>\\s*</td>\\s*<td>[^<]*</td>\\s*<td>([^<]*)</td>`, "g");
      const seen = new Set(), list = [];
      const extra = {};
      for (const m of html.matchAll(re)) {
        const id = /^\d+$/.test(m[1]) ? +m[1] : m[1]; if (seen.has(id)) continue; seen.add(id);
        const pz = m[3].trim();
        list.push([titleCase(decode(m[2])), id, pz && pz !== "1-5" ? "poszt: " + pz : ""]);
        if (MK_STAT.has(slug)) {
          // születési év és magasság csak nagykorú játékosnál kerül át
          const tail = html.slice(m.index + m[0].length, m.index + m[0].length + 400);
          const ev = +((m[0].match(/<\/td>\s*<td>\s*(\d{4})\s*<\/td>\s*<td>[^<]*<\/td>\s*$/) || [])[1] || 0);
          const mag = +((tail.match(/^\s*<td>\s*(\d{3})\s*cm/) || [])[1] || 0);
          const felnott = ev && ev <= new Date().getFullYear() - 18;
          extra[id] = { poszt: pz, ev: felnott ? ev : 0, mag: felnott ? mag : 0 };
        }
      }
      if (!list.length) throw new Error("nincs kiolvasható játékos");
      const prev = (old.csapatok[slug] || {}).jatekosok || [];
      if (prev.length >= 6 && list.length < prev.length / 2) throw new Error(`gyanúsan kevés játékos (${list.length}, korábban ${prev.length})`);
      const edzo = [...html.matchAll(/<h5>\s*([^<]*edző[^<]*)<\/h5>\s*<p>\s*Neve:\s*([^<]+)</gi)].map(m => `${decode(m[1]).trim()}: ${decode(m[2]).trim()}`).join("; ");
      out.csapatok[slug] = { url, edzo, link: `https://mkosz.hu/jatekos/${MK_EVAD}/${liga}/{id}/`, jatekosok: list };
      if (MK_STAT.has(slug)) {
        const st = await mkStat(slug).catch(e => { console.log(`kosárlabda ${slug} statisztika: HIBA (${e.message})`); return null; });
        const prevStat = (old.csapatok[slug] || {}).stat;
        if (st && Object.keys(st).length) { for (const id of Object.keys(extra)) st[id] = { ...extra[id], ...(st[id] || {}) }; out.csapatok[slug].stat = st; }
        else if (prevStat) out.csapatok[slug].stat = prevStat;
        if (out.csapatok[slug].stat) out.csapatok[slug].statUrl = `https://mkosz.hu/csapat-statisztika/${MK_EVAD}/${slug.split("/").slice(0, 2).join("/")}`;
      }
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

// mkosz.hu csapatstatisztika: az „Átlag” és az „Összes” táblázat soronként, játékos-azonosító szerint.
// Oszlopok a név után: M, K, P, közeli S/K/%, középtávoli S/K/%, távoli S/K/%, büntető S/K/%, lepattanó V/T/Ö, SZ, EL, SA, KI, Gp, blokk SA/KA, VAL, idő
async function mkStat(slug) {
  const url = `https://mkosz.hu/csapat-statisztika/${MK_EVAD}/${slug.split("/").slice(0, 2).join("/")}`;
  const html = await get(url);
  const strip = h => decode(h.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
  const num = x => { const v = parseFloat(String(x).replace(",", ".")); return isFinite(v) ? v : 0; };
  const tables = (html.match(/<table[\s\S]*?<\/table>/gi) || []).filter(t => /\/jatekos\//.test(t));
  if (tables.length < 2) throw new Error("nem található a statisztika-táblázat");
  const rows = t => {
    const o = {};
    for (const tr of t.match(/<tr[\s\S]*?<\/tr>/gi) || []) {
      const idm = tr.match(/\/jatekos\/[^/]+\/[^/]+\/([A-Z]?\d+)\//); if (!idm) continue;
      const cells = [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map(m => strip(m[1]));
      const ni = cells.findIndex(c => /[A-Za-zÁÉÍÓÖŐÚÜŰáéíóöőúüű]/.test(c));
      if (ni < 0) continue;
      o[/^\d+$/.test(idm[1]) ? +idm[1] : idm[1]] = cells.slice(ni + 1).map(num);
    }
    return o;
  };
  const avg = rows(tables[0]), tot = rows(tables[1]), out = {};
  for (const id of Object.keys(avg)) {
    const a = avg[id], t = tot[id] || [];
    if (a.length < 25) continue;
    out[id] = { m: a[0], k: a[1], pont: t[2] ?? Math.round(a[0] * a[2]), atl: a[2], tripla: a[9], lep: a[17], gp: a[22], val: a[25] };
  }
  console.log(`kosárlabda ${slug} statisztika: ${Object.keys(out).length} játékos`);
  return out;
}

// "DR. KISS JÁNOS DR." → "Dr. Kiss János"
const drName = n => { const dr = /\bDR\b\.?/i.test(n); const t = titleCase(n.replace(/\bDR\b\.?/gi, " ")); return dr ? "Dr. " + t : t; };

async function kezilabda() {
  // a mérkőzések listája az Eredményfigyelő adataiból (a tároló gyökerében lévő index.html)
  const old = read("up-kezilabda.json"), out = { forras: "MKSZ – mérkőzési jegyzőkönyvek (mksz.hu)", frissitve: old.frissitve || "", csapatok: {} };
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const D = JSON.parse(html.match(/<script id="mafc-data" type="application\/json">([\s\S]*?)<\/script>/)[1].replace(/<\\\//g, "</"));
  const keyOf = c => /U12/.test(c) ? "U12" : /U14/.test(c) ? "U14" : /U16/.test(c) ? "U16" : /^Felnőtt/.test(c) ? "felnott" : "";
  const ms = D.matches.filter(m => m.sport === "kezilabda" && m.status === "final" && /jegyzokonyv\/\d+/.test(m.url || "") && keyOf(m.competition))
    .sort((a, b) => a.date.localeCompare(b.date));
  const agg = {};
  for (const m of ms) {
    const key = keyOf(m.competition), id = m.url.match(/jegyzokonyv\/(\d+)/)[1];
    try {
      const r = await fetch(`https://public.mksz.hu/public/api/v1/versenyek/${id}/nyomtatasi-adatok`, { headers: { "User-Agent": UA, Accept: "application/json" }, signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw new Error("HTTP " + r.status);
      const j = await r.json();
      const side = String(j.hazaiCsapatSportszervezetId) === "273" ? "hazai" : String(j.vendegCsapatSportszervezetId) === "273" ? "vendeg" : "";
      if (!side) continue;
      const a = agg[key] ??= { players: new Map(), edzo: "" };
      for (const p of j[side + "JatekosDS"] || []) {
        if (!p.szemelyId || !p.szemelyNev) continue;
        const x = a.players.get(p.szemelyId) || { n: drName(p.szemelyNev), m: 0, g: 0, k: false };
        x.m++; x.g += +p.gol || 0; x.k = x.k || !!p.kapus; a.players.set(p.szemelyId, x);
      }
      const ve = (j[side + "StabDS"] || []).find(s => /vezetőedző/i.test(s.pozicio || ""));
      if (ve) a.edzo = "Vezetőedző: " + titleCase(ve.szemelyNev);
    } catch (e) { console.log(`kézilabda ${key} ${id}: HIBA (${e.message})`); }
  }
  for (const key of new Set([...Object.keys(agg), ...Object.keys(old.csapatok)])) {
    const a = agg[key], prev = (old.csapatok[key] || {}).jatekosok || [];
    const list = a ? [...a.players.entries()].map(([id, x]) => [x.n, +id, `${x.m} mérkőzés${x.k ? " · kapus" : x.g ? ` · ${x.g} gól` : ""}`]).sort((p, q) => p[0].replace(/^Dr\. /, "").localeCompare(q[0].replace(/^Dr\. /, ""), "hu")) : [];
    if (!list.length || (prev.length >= 6 && list.length < prev.length / 2)) { if (old.csapatok[key]) out.csapatok[key] = old.csapatok[key]; console.log(`kézilabda ${key}: a korábbi keret marad`); continue; }
    out.csapatok[key] = { edzo: a.edzo, jatekosok: list };
    console.log(`kézilabda ${key}: ${list.length} játékos${a.edzo ? ", " + a.edzo : ""}`);
  }
  const changed = JSON.stringify(out.csapatok) !== JSON.stringify(old.csapatok);
  if (changed) { out.frissitve = today(); write("up-kezilabda.json", out); }
  return changed;
}

async function vizilabda() {
  const old = read("up-vizilabda.json"), out = { forras: "MVLSZ – mérkőzési jegyzőkönyvek (waterpolo.hu)", frissitve: old.frissitve || "", csapatok: {} };
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const D = JSON.parse(html.match(/<script id="mafc-data" type="application\/json">([\s\S]*?)<\/script>/)[1].replace(/<\\\//g, "</"));
  const keyOf = c => /OB II\b/.test(c) ? "ob2" : /OB I\/B/.test(c) ? "noi" : /Gyarmati/.test(c) ? "bp" : "";
  const MAFC_CLUB = 44; // a MAFC egyesületi azonosítója az MVLSZ rendszerében
  const ms = D.matches.filter(m => m.sport === "vizilabda" && m.status === "final" && /adatbank\/meccs\/\d+/.test(m.url || "") && keyOf(m.competition) && (m.home === "MAFC" || m.away === "MAFC"))
    .sort((a, b) => a.date.localeCompare(b.date));
  const nm = n => { const dr = /,\s*dr\.?$/i.test(n) || /^dr\.?\s/i.test(n); const t = n.replace(/,\s*dr\.?$/i, "").replace(/^dr\.?\s+/i, "").replace(/\s+/g, " ").trim(); return dr ? "Dr. " + t : t; };
  const agg = {};
  for (const m of ms) {
    const key = keyOf(m.competition), id = m.url.match(/meccs\/(\d+)/)[1];
    try {
      const r = await fetch(`https://ivr.waterpolo.hu/api/public/games/${id}?include=gamePlayers.player,gameCoaches.coach,gameEvents`, { headers: { "User-Agent": UA, Accept: "application/json" }, signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw new Error("HTTP " + r.status);
      const j = await r.json();
      const ct = [j.homeCompetitionTeam, j.awayCompetitionTeam].find(t => t && t.club_id === MAFC_CLUB);
      if (!ct) continue;
      const goals = {};
      for (const e of j.gameEvents || []) if (e.game_event_type_id === 2 && e.player_id && e.competition_team_id === ct.id) goals[e.player_id] = (goals[e.player_id] || 0) + 1;
      const a = agg[key] ??= { players: new Map(), edzo: "" };
      for (const p of j.gamePlayers || []) {
        if (p.competition_team_id !== ct.id || !p.player) continue;
        const x = a.players.get(p.player_id) || { n: nm(p.player.name), m: 0, g: 0, poz: (p.player.position || {}).name || "" };
        if (p.is_played) x.m++;
        x.g += goals[p.player_id] || 0; a.players.set(p.player_id, x);
      }
      const hc = (j.gameCoaches || []).find(c => c.competition_team_id === ct.id && c.position === "head_coach" && c.coach);
      if (hc) a.edzo = "Vezetőedző: " + nm(hc.coach.name);
    } catch (e) { console.log(`vízilabda ${key} ${id}: HIBA (${e.message})`); }
  }
  for (const key of new Set([...Object.keys(agg), ...Object.keys(old.csapatok)])) {
    const a = agg[key], prev = (old.csapatok[key] || {}).jatekosok || [];
    const list = a ? [...a.players.entries()].map(([id, x]) => [x.n, +id, [`${x.m} mérkőzés`, x.g ? `${x.g} gól` : "", x.poz].filter(Boolean).join(" · ")])
      .sort((p, q) => p[0].replace(/^Dr\. /, "").localeCompare(q[0].replace(/^Dr\. /, ""), "hu")) : [];
    if (!list.length || (prev.length >= 6 && list.length < prev.length / 2)) { if (old.csapatok[key]) out.csapatok[key] = old.csapatok[key]; console.log(`vízilabda ${key}: a korábbi keret marad`); continue; }
    out.csapatok[key] = { edzo: a.edzo, jatekosok: list };
    console.log(`vízilabda ${key}: ${list.length} játékos${a.edzo ? ", " + a.edzo : ""}`);
  }
  const changed = JSON.stringify(out.csapatok) !== JSON.stringify(old.csapatok);
  if (changed) { out.frissitve = today(); write("up-vizilabda.json", out); }
  return changed;
}

async function tajfutas() {
  const old = (() => { try { return JSON.parse(fs.readFileSync(path.join(DATA, "tajfutas-ranglista.json"), "utf8")); } catch { return {}; } })();
  const MAFC_ID = 10228; // a MAFC azonosítója az MTFSZ Adatbankban (kód: MAF)
  const lists = ["FF", "FN", "IF", "IN", "SF", "SN"];
  const strip = h => decode(h.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
  for (const ev of [new Date().getFullYear(), new Date().getFullYear() - 1]) {
    const url = `https://adatbank.mtfsz.hu/rangsor/ranglista?${lists.map(l => "ranglista%5B%5D=" + l).join("&")}&ev=${ev}&szervezet_id%5B%5D=${MAFC_ID}&nev=`;
    try {
      const html = await get(url);
      const out = { ev, frissitve: today(), url, listak: [] };
      let cur = null;
      for (const tr of html.match(/<tr[\s\S]*?<\/tr>/gi) || []) {
        const cells = [...tr.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi)].map(m => strip(m[1]));
        const all = strip(tr);
        if (/ranglista$/i.test(all) && cells.length <= 2) { cur = { nev: all.replace(/ ranglista$/i, ""), sorok: [] }; out.listak.push(cur); continue; }
        if (!cur || cells.length < 7 || cells[0] === "Helyezés") continue;
        const [hely, kcsRaw, nev, klub] = cells;
        if (klub !== "MAF") continue;
        const [kcs, kh] = kcsRaw.split("/").map(x => x.trim());
        cur.sorok.push({ hely: hely.replace(/\.$/, "") ? hely : "", kcs, kcsHely: kh && kh !== "-" ? kh : "", nev, atlag: cells[6] });
      }
      const n = out.listak.reduce((a, l) => a + l.sorok.length, 0);
      if (!n) { console.log(`tájfutás ${ev}: nincs MAFC-sor`); continue; }
      const changed = JSON.stringify(out.listak) !== JSON.stringify(old.listak) || out.ev !== old.ev;
      if (changed) write("tajfutas-ranglista.json", out);
      console.log(`tájfutás ${ev}: ${n} sor (${out.listak.map(l => l.nev + " " + l.sorok.length).join(", ")})`);
      return changed;
    } catch (e) { console.log(`tájfutás ${ev}: HIBA (${e.message})`); }
  }
  return false;
}

(async () => {
  const a = await roplabda(), b = await kosarlabda(), c = await kezilabda(), d = await vizilabda(), e = await tajfutas();
  console.log(a || b || c || d || e ? "Változott keret – mentve." : "Nincs változás.");
})().catch(e => { console.error(e); process.exit(1); });
