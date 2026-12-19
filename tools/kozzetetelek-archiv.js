// Közzétételek áthozása a régi mafc.hu-ról (Wayback Machine-másolatból) az új honlapra.
// Végigjárja a régi oldal közzétételi oldalait, letölti a PDF/DOC/XLS fájlokat a
// mafc-honlap/dokumentumok/ mappába, és összeírja őket: mafc-honlap/data/kozzetetelek.json
// Futtatás: node tools/kozzetetelek-archiv.js   (a GitHub Actions futtatja, kézi indítással)
'use strict';
const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');

const ROOT = path.join(__dirname, '..', 'mafc-honlap');
const OUT = path.join(ROOT, 'dokumentumok');
const MANIFEST = path.join(ROOT, 'data', 'kozzetetelek.json');
const WB = 'https://web.archive.org/web/2026id_/';
// FORRAS=elo: közvetlenül a régi www.mafc.hu-ról; FORRAS=archiv: a Wayback-másolatból
const FORRAS = process.env.FORRAS || 'elo';
// CSAK=tao: csak a TAO-dokumentumok (üres: minden kategória)
const CSAK = process.env.CSAK || '';
const pageUrl = p => FORRAS === 'archiv' ? WB + 'https://mafc.hu/' + p : 'https://www.mafc.hu/' + p;
const fileUrl = src => FORRAS === 'archiv' ? WB + src : src.replace(/^https?:\/\/(www\.)?mafc\.hu/i, 'https://www.mafc.hu');

// [kategória, régi útvonal, évad/címke]
const PAGES = [
  ['beszamolok', 'club/beszamolok', ''],
  ['kuldottgyules', 'club/kuldottgyules', ''],
  ['elnokseg', 'elnokseg/elnoksegiulesek', ''],
  ['alapszabaly', 'alapszabaly', ''],
  ['szabalyzatok', 'szabalyok', ''],
  ['gdpr', 'gdpr', ''],
  ['tao', 'node/6130', '2026/2027'],
  ['tao', 'node/6129', '2025/2026'],
  ...['2024-25', '2023-24', '2022-23', '2021-22', '2020-21', '2019-20', '2018-19', '2017-18',
      '2016-17', '2015-16', '2014-15', '2013-14', '2012-13', '2011-12']
    .map(s => ['tao', 'tao/' + s, '20' + s.slice(2, 4) + '/20' + s.slice(5)]),
];
const FILE_RE = /\.(pdf|docx?|xlsx?|odt|ods)(\?.*)?$/i;
const MAX_TOTAL = 700 * 1024 * 1024;
// időkorlát percben (a macOS-en nincs `timeout` parancs, ezért a szkript maga figyeli)
const DEADLINE = Date.now() + (Number(process.env.IDOKORLAT_PERC) || 120) * 60000;
const timeUp = () => Date.now() > DEADLINE;

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function fetchRetry(url, asText, tries = 7) {
  let wait = 4000;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { redirect: 'follow', headers: { 'User-Agent': 'MAFC-honlap-archiv/1.0 (mafc@mafc.hu)' } });
      if (r.ok) return asText ? await r.text() : Buffer.from(await r.arrayBuffer());
      if (r.status === 404) return null;
      console.log(`  ${r.status} – újrapróba (${i + 1}) ${url}`);
    } catch (e) {
      console.log(`  hiba: ${e.message} – újrapróba (${i + 1})`);
    }
    await sleep(wait);
    wait = Math.min(wait * 2, 60000);
  }
  return null;
}

const clean = s => (s || '').replace(/\s+/g, ' ').trim();

function safeName(p) {
  let n = decodeURIComponent(p.split('/').pop().split('?')[0]);
  n = n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9._-]+/g, '_');
  return n.replace(/_+/g, '_');
}

function extract(html) {
  const $ = cheerio.load(html);
  let root = $('.field-name-body').first();
  if (!root.length) root = $('.node .content').first();
  if (!root.length) root = $('#content, .region-content, main').first();
  if (!root.length) root = $('body');
  const items = [];
  let ctx = '';
  root.find('*').each((_, el) => {
    const tag = el.tagName.toLowerCase();
    const $el = $(el);
    if (/^h[1-6]$/.test(tag)) { const t = clean($el.text()); if (t && t.length < 120) ctx = t; return; }
    if ((tag === 'p' || tag === 'div') && !$el.find('a').length) {
      const strong = $el.children('strong,b').first();
      const t = clean($el.text());
      if (t && t.length < 100 && (strong.length || $el.find('strong,b').text().trim() === t)) ctx = t;
      return;
    }
    if (tag === 'a') {
      const href = $el.attr('href') || '';
      if (!FILE_RE.test(href)) return;
      let title = clean($el.text());
      const par = clean($el.closest('p,li,td').text());
      if ((!title || title.length < 18) && par && par.length < 220) title = par;
      items.push({ ctx, title, href });
    }
  });
  return items;
}

function absolute(href) {
  if (/^https?:/i.test(href)) return href.replace(/^https?:\/\/web\.archive\.org\/web\/[^/]+\//, '');
  if (href.startsWith('/')) return 'http://mafc.hu' + href;
  return 'http://mafc.hu/' + href;
}

// menet közben is ment (ha a futás időtúllépés miatt megszakad, a már letöltöttek megmaradnak)
function save(docs, old, pagesOk, final) {
  const keys = new Set(docs.map(d => d.cat + '|' + d.src));
  // a még fel nem dolgozott vagy most elérhetetlen oldalak korábbi listáját megtartjuk
  const keep = (old.docs || []).filter(d => !keys.has(d.cat + '|' + d.src) && (pagesOk[d.page] === undefined || pagesOk[d.page] === false));
  fs.mkdirSync(path.dirname(MANIFEST), { recursive: true });
  fs.writeFileSync(MANIFEST, JSON.stringify({ updated: new Date().toISOString(), complete: final, source: FORRAS === 'archiv' ? 'web.archive.org – mafc.hu' : 'www.mafc.hu', docs: docs.concat(keep) }, null, 1));
}

(async () => {
  const old = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) : { docs: [] };
  const known = new Map((old.docs || []).map(d => [d.src, d]));
  const docs = [];
  const seen = new Set();
  let total = 0;
  const pagesOk = {};
  for (const [cat, p, season] of PAGES) {
    if (CSAK && cat !== CSAK) continue;
    if (timeUp()) { console.log('Időkorlát – a többi oldal a következő futásra marad.'); break; }
    console.log(`Oldal: ${p}`);
    const html = await fetchRetry(pageUrl(p), true);
    await sleep(2500);
    if (!html) { console.log('  nem elérhető'); pagesOk[p] = false; continue; }
    pagesOk[p] = true;
    const items = extract(html);
    console.log(`  ${items.length} fájlhivatkozás`);
    let order = 0;
    for (const it of items) {
      const src = absolute(it.href).replace(/^https?:\/\/(www\.)?mafc\.hu/i, 'http://mafc.hu');
      const key = cat + '|' + src;
      if (seen.has(key)) continue;
      seen.add(key);
      const name = safeName(src);
      const rel = `dokumentumok/${cat}/${name}`;
      const dest = path.join(ROOT, rel);
      let size = 0, ok = false;
      if (fs.existsSync(dest)) { size = fs.statSync(dest).size; ok = true; }
      else if (total < MAX_TOTAL && !timeUp()) {
        const buf = await fetchRetry(fileUrl(src), false);
        await sleep(1500);
        if (buf && buf.length > 200 && !/^\s*<(!doctype|html)/i.test(buf.slice(0, 64).toString())) {
          fs.mkdirSync(path.dirname(dest), { recursive: true });
          fs.writeFileSync(dest, buf);
          size = buf.length; ok = true;
          console.log(`  ✓ ${rel} (${Math.round(size / 1024)} kB)`);
        } else console.log(`  ✗ nem tölthető le: ${src}`);
      }
      total += size;
      docs.push({ cat, page: p, season, ctx: it.ctx, title: it.title || name, src, file: ok ? rel : null, size, order: order++ });
    }
    save(docs, old, pagesOk, false);
  }
  console.log(`Forrás: ${FORRAS === 'archiv' ? 'web.archive.org' : 'www.mafc.hu'}${CSAK ? ', csak: ' + CSAK : ''}`);
  save(docs, old, pagesOk, !timeUp() && Object.values(pagesOk).every(Boolean));
  const okN = docs.filter(d => d.file).length;
  console.log(`Kész: ${docs.length} dokumentum, ebből letöltve ${okN}, összesen ${Math.round(total / 1048576)} MB`);
})();
