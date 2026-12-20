// MAFC honlap – Meccsnaptár: a közelgő mérkőzések helyszínei  →  mafc-honlap/data/meccsnap.json
//
// A honlap Meccsnaptára az Eredményfigyelő (index.html) beágyazott adataiból mutatja a következő 7 nap
// MAFC-mérkőzéseit; ez a szkript csak a helyszínt (csarnok neve, címe) teszi hozzá, ha kideríthető:
//   – röplabda: a web-export ág mentéseiből (DataProject NB I / Magyar Kupa: csarnok neve;
//     hunvolley.info napi műsor: csarnok neve és címe),
//   – egyéb: a mafc-honlap/data/csarnokok.json kézi táblázatából (hazai: MAFC-csapat → csarnok; csarnokok: ellenfél → csarnok).
// Futtatás: node tools/meccsnap.js  (a .github/workflows/meccsnap.yml futtatja)
"use strict";
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const DATA = path.join(ROOT, "mafc-honlap", "data");
const OUT = path.join(DATA, "meccsnap.json");
const MANUAL = path.join(DATA, "csarnokok.json");


const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Budapest" });
const norm = s => (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase()
  .replace(/\b\d+\.\s*PALYA\b|CENTERPALYA|\s-\s.*$/g, "").replace(/[^A-Z0-9]+/g, " ").trim();
const readJSON = (f, d) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return d; } };
const ACRO = new Set(["BME", "ELTE", "MTK", "TF", "TFSE", "NLG", "TÓK", "PTE", "SZTE", "SZE", "DE", "KSE", "SE", "SC", "DSK", "MAFC", "BVSC", "KSI", "ÁMK", "EKKE", "MATE"]);
const SMALL = new Set(["és", "a", "az", "u.", "utca", "út", "útja", "tér", "körút", "sor", "köz", "park", "sétány", "rakpart", "pálya", "terem"]);
const titleVenue = s => s.split(/(\s+|(?<=[(\-–.])|(?=[)]))/).map((w, i) => {
  const up = w.toLocaleUpperCase("hu");
  if (ACRO.has(up.replace(/[^\p{L}]/gu, ""))) return up;
  const lo = w.toLocaleLowerCase("hu");
  if (i > 0 && SMALL.has(lo)) return lo;
  if (/^\d/.test(w)) return lo;               // „2-ES” → „2-es”
  return lo.replace(/^(\p{L})/u, c => c.toLocaleUpperCase("hu"));
}).join("").replace(/(\d)-(\p{Lu})/gu, (m, d, c) => d + "-" + c.toLocaleLowerCase("hu"));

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


(() => {
  const old = readJSON(OUT, {});
  const manual = readJSON(MANUAL, { csapatok: {}, csarnokok: {} });
  const cimek = { ...(old.cimek || {}) };
  const matches = loadMatches();
  const dp = dataprojectVenues();
  const hv = hunvolleyVenues(cimek);
  const now = today();
  // minden közelgő (14 napon belüli) MAFC-mérkőzés helyszíne, ha kideríthető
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
      const h = isMafc(m.home) ? ((manual.hazai || {})[m.home]) : (manual.csarnokok || {})[m.home];
      if (h) ({ nev: venue, cim: address } = h);
    }
    if (venue && !address) address = cimek[norm(venue)] || ((manual.csarnokok || {})[venue] || {}).cim || "";
    if (!venue && !address) continue;
    helyszinek[key] = {
      helyszin: venue ? (venue === venue.toUpperCase() ? titleVenue(venue) : venue) : "",
      cim: address ? (address === address.toUpperCase() ? titleVenue(address).replace(/\b(\d{4}) /, "$1 ") : address) : ""
    };
  }
  console.log(`${Object.keys(helyszinek).length} mérkőzés helyszíne ismert.`);
  const out = { frissitve: new Date().toISOString(), helyszinek, cimek };
  const same = JSON.stringify({ ...old, frissitve: 0 }) === JSON.stringify({ ...out, frissitve: 0 });
  if (!same) fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
  console.log(same ? "Nincs változás." : "meccsnap.json frissítve.");
})();
