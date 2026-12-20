// MAFC honlap – meccsnapi kártyák adatai  →  mafc-honlap/data/meccsnap.json
//
// A kiemelt felnőttcsapatok (röplabda NB I, kosárlabda NB I/B és női NB I) következő mérkőzését
// az Eredményfigyelő (index.html) beágyazott adataiból veszi, és hozzáteszi a helyszínt:
//   – röplabda: a web-export ág mentéseiből (DataProject NB I / Magyar Kupa: csarnok neve;
//     hunvolley.info napi műsor: csarnok neve és címe),
//   – kosárlabda: a mafc-honlap/data/csarnokok.json kézi táblázatából (hazai csarnok, ismert ellenfelek).
// A címeket az OpenStreetMap Nominatim szolgáltatásával térképpontra fordítja (gyorsítótárazva).
// A közvetítés linkje csapatonként a csarnokok.json „kozvetites” mezőjéből jön (ha üres, nem jelenik meg).
// Futtatás: node tools/meccsnap.js  (a .github/workflows/meccsnap.yml futtatja)
"use strict";
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const DATA = path.join(ROOT, "mafc-honlap", "data");
const OUT = path.join(DATA, "meccsnap.json");
const MANUAL = path.join(DATA, "csarnokok.json");
const UA = "MAFC-honlap/1.0 (+https://sarikzoltan-mafc.github.io/mksz-export/mafc-honlap/; mafc@mafc.hu)";

// A kártyák: [kulcs, cím, sport, versenyszűrő, MAFC-csapat neve]
const CSAPATOK = [
  ["roplabda-nb1", "Férfi röplabda – NB I Liga", "roplabda", /^Férfi (NB I Liga|Magyar Kupa)/, /^MAFC$/],
  ["kosarlabda-nb1b", "Férfi kosárlabda – NB I/B", "kosarlabda", /^(Férfi NB I\. B|Hepp Kupa, Férfi)/, /^Újbuda MAFC$/],
  ["kosarlabda-noi", "Női kosárlabda – Amatőr NB I", "kosarlabda", /^(Női Amatőr NB I|Hepp Kupa, Női)/, /^MAFC$/],
];

const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Budapest" });
const norm = s => (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase()
  .replace(/\b\d+\.\s*PALYA\b|CENTERPALYA|\s-\s.*$/g, "").replace(/[^A-Z0-9]+/g, " ").trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const readJSON = (f, d) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return d; } };
const titleVenue = s => s.toLocaleLowerCase("hu").replace(/(^|[\s.(\-–])(\p{L})/gu, (m, a, b) => a + b.toLocaleUpperCase("hu"));

function gitShow(p) {
  try { return execSync(`git show origin/web-export:${p}`, { cwd: ROOT, encoding: "utf8", maxBuffer: 64 << 20, stdio: ["ignore", "pipe", "ignore"] }); }
  catch { return ""; }
}
function gitList(dir) {
  try { return execSync(`git ls-tree --name-only origin/web-export ${dir}/`, { cwd: ROOT, encoding: "utf8" }).split("\n").filter(Boolean); }
  catch { return []; }
}

function loadMatches() {
  const t = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const m = t.match(/<script id="mafc-data" type="application\/json">([\s\S]*?)<\/script>/);
  return m ? JSON.parse(m[1]).matches || [] : [];
}

// DataProject (röplabda NB I, Magyar Kupa): „2027. 02. 14. - 19:00” / csarnok / hazai / eredmény / vendég
function dataprojectVenues() {
  const out = {};
  for (const f of ["web/dataproject/nb1-liga.txt", "web/dataproject/magyar-kupa.txt"]) {
    const L = gitShow(f).split("\n").map(s => s.trim()).filter(Boolean);
    for (let i = 0; i < L.length - 4; i++) {
      const d = L[i].match(/^(\d{4})\. (\d\d)\. (\d\d)\. - (\d\d:\d\d)$/);
      if (!d) continue;
      const [venue, home, , away] = [L[i + 1], L[i + 2], L[i + 3], L[i + 4]];
      out[`${d[1]}-${d[2]}-${d[3]}|${home}|${away}`] = venue;
    }
  }
  return out;
}

// hunvolley.info napi műsor: idő / hazai / (eredmény) / vendég / csarnok / „1139 BUDAPEST ...”
function hunvolleyVenues(cimek) {
  const out = {};
  for (const f of gitList("web/hunvolley").filter(f => f.endsWith(".txt"))) {
    const date = (f.match(/(\d{4}-\d\d-\d\d)\.txt$/) || [])[1];
    if (!date) continue;
    const L = gitShow(f).split("\n").map(s => s.trim()).filter(Boolean);
    for (let i = 0; i < L.length; i++) {
      if (!/^\d\d:\d\d$/.test(L[i])) continue;
      const blk = [];
      for (let j = i + 1; j < Math.min(L.length, i + 8); j++) {
        if (/^\d{4} [A-ZÁÉÍÓÖŐÚÜŰ]/.test(L[j])) { blk.push(L[j]); break; }
        blk.push(L[j]);
      }
      const addr = blk[blk.length - 1];
      if (!addr || !/^\d{4} /.test(addr) || blk.length < 4) continue;
      const venue = blk[blk.length - 2];
      const teams = blk.slice(0, -2).filter(x => !/^\d+ - \d+$/.test(x));
      if (teams.length < 2) continue;
      out[`${date}|${teams[0]}|${teams[teams.length - 1]}`] = { venue, address: addr };
      cimek[norm(venue)] = addr;
    }
  }
  return out;
}

async function geocode(q, cache) {
  if (!q) return null;
  if (q in cache) return cache[q];
  await sleep(1100); // Nominatim: legfeljebb 1 kérés másodpercenként
  try {
    const u = "https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=hu&q=" + encodeURIComponent(q);
    const r = await fetch(u, { headers: { "User-Agent": UA, "Accept-Language": "hu" }, signal: AbortSignal.timeout(20000) });
    const j = r.ok ? await r.json() : [];
    cache[q] = j[0] ? { lat: +(+j[0].lat).toFixed(6), lon: +(+j[0].lon).toFixed(6) } : null;
  } catch { return null; } // hálózati hibát nem tárolunk, legközelebb újra próbálja
  return cache[q];
}

(async () => {
  const old = readJSON(OUT, {});
  const manual = readJSON(MANUAL, { csapatok: {}, csarnokok: {} });
  const geo = old.geo || {};
  const cimek = { ...(old.cimek || {}) };
  const matches = loadMatches();
  const dp = dataprojectVenues();
  const hv = hunvolleyVenues(cimek);
  const now = today();
  const kartyak = [];

  for (const [kulcs, cim, sport, compRe, teamRe] of CSAPATOK) {
    const cfg = (manual.csapatok || {})[kulcs] || {};
    const list = matches.filter(m => m.sport === sport && compRe.test(m.competition) && (teamRe.test(m.home) || teamRe.test(m.away))
      && m.status !== "final" && m.date >= now).sort((a, b) => (a.date + (a.time || "99")).localeCompare(b.date + (b.time || "99")));
    // csak budapesti mérkőzés kerül a kártyára (a szurkolók vidékre nem járnak):
    // hazai meccs (a MAFC csapatai Budapesten játszanak), vagy az idegenbeli helyszín címe budapesti
    const where = m => {
      const hazai = teamRe.test(m.home);
      const key = `${m.date}|${m.home}|${m.away}`;
      let venue = "", address = "";
      if (hv[key]) ({ venue, address } = hv[key]);
      if (!venue && dp[key]) venue = dp[key];
      if (!venue) {
        const h = hazai ? cfg.hazai : (manual.csarnokok || {})[m.home];
        if (h) ({ nev: venue, cim: address } = h);
      }
      if (venue && !address) address = cimek[norm(venue)] || ((manual.csarnokok || {})[venue] || {}).cim || "";
      const budapest = address ? /budapest/i.test(address) || /^1\d{3}\b/.test(address.trim()) : hazai;
      return { hazai, venue, address, budapest };
    };
    let m = null, w = null;
    for (const x of list) { const y = where(x); if (y.budapest) { m = x; w = y; break; } }
    const card = { kulcs, cim, sport, kozvetites: cfg.kozvetites || "", kozvetitesNev: cfg.kozvetitesNev || "", meccs: null };
    if (m) {
      const { hazai, venue, address } = w;
      // térképpont csak ismert címből (a csarnok neve önmagában félrevezető találatot adhat)
      const pt = address ? await geocode(address.replace(/^(\d{4}) /, "$1 ").replace(/\s+\d+\.\s*PÁLYA$/i, ""), geo) : null;
      card.meccs = {
        date: m.date, time: m.time || "", competition: m.competition, home: m.home, away: m.away, hazai, budapest: true,
        url: m.url || "", note: m.note || "",
        helyszin: venue ? (venue === venue.toUpperCase() ? titleVenue(venue) : venue) : "",
        cim: address ? (address === address.toUpperCase() ? titleVenue(address).replace(/\b(\d{4}) /, "$1 ") : address) : "",
        lat: pt ? pt.lat : null, lon: pt ? pt.lon : null,
      };
    }
    kartyak.push(card);
    console.log(`${kulcs}: ${m ? `${m.date} ${m.time} ${m.home} – ${m.away} | ${card.meccs.helyszin || "helyszín ismeretlen"}${card.meccs.lat ? " (térkép)" : ""}` : "nincs kiírt budapesti mérkőzés"}`);
  }
  // Meccsnaptár: minden közelgő (14 napon belüli) MAFC-mérkőzés helyszíne, ha kideríthető
  const isMafc = n => /(^|[^A-Za-z])MAFC/.test(n || "");
  const end = new Date(now + "T12:00:00"); end.setDate(end.getDate() + 14);
  const endISO = end.toISOString().slice(0, 10);
  const helyszinek = {};
  for (const m of matches) {
    if (m.status === "final" || m.date < now || m.date > endISO || !(isMafc(m.home) || isMafc(m.away))) continue;
    const key = `${m.date}|${m.home}|${m.away}`;
    let venue = "", address = "";
    if (hv[key]) ({ venue, address } = hv[key]);
    if (!venue && dp[key]) venue = dp[key];
    if (!venue) {
      const team = CSAPATOK.find(([, , sp, cre, tre]) => sp === m.sport && cre.test(m.competition) && tre.test(m.home));
      const h = team ? ((manual.csapatok || {})[team[0]] || {}).hazai : (manual.csarnokok || {})[m.home];
      if (h) ({ nev: venue, cim: address } = h);
    }
    if (venue && !address) address = cimek[norm(venue)] || ((manual.csarnokok || {})[venue] || {}).cim || "";
    if (!venue && !address) continue;
    helyszinek[key] = {
      helyszin: venue ? (venue === venue.toUpperCase() ? titleVenue(venue) : venue) : "",
      cim: address ? (address === address.toUpperCase() ? titleVenue(address).replace(/\b(\d{4}) /, "$1 ") : address) : ""
    };
  }
  const out = { frissitve: new Date().toISOString(), kartyak, helyszinek, cimek, geo };
  const same = JSON.stringify({ ...old, frissitve: 0 }) === JSON.stringify({ ...out, frissitve: 0 });
  if (!same) fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
  console.log(same ? "Nincs változás." : "meccsnap.json frissítve.");
})();
