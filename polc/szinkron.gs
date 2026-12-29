/** Polcom – szinkron és cím-keresés. Egy Google-táblázathoz tartozó szkript.
 *  Kulcsot NEM kell a kódba írni: az összekötő kódot a beallitas() készíti,
 *  a TMDB-kulcsot a Projektbeállítások → Szkripttulajdonságok közé kell felvenni (TMDB_KEY).
 *  @OnlyCurrentDoc  (a szkript csak ehhez az egy táblázathoz fér hozzá)
 */
function beallitas() {
  const p = PropertiesService.getScriptProperties();
  let t = p.getProperty('TOKEN');
  if (!t) { t = Utilities.getUuid().replace(/-/g, ''); p.setProperty('TOKEN', t); }
  lap_();
  UrlFetchApp.getRequest('https://www.libri.hu'); // hogy az engedélykérés egyszerre jöjjön
}
/* A webalkalmazás címe az „Összekötés” lap B1 cellájába kerül; ez a függvény kattintható összekötő linket készít mellé. */
function link() {
  beallitas();
  const t = PropertiesService.getScriptProperties().getProperty('TOKEN');
  const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Összekötés');
  const u = String(s.getRange('B1').getValue()).trim();
  const l = 'https://sarikzoltan-mafc.github.io/mksz-export/polc/#kapcsolat=' + Utilities.base64Encode(JSON.stringify({ u: u, k: t }));
  s.getRange('A3').setRichTextValue(SpreadsheetApp.newRichTextValue().setText('➡ KATTINTS IDE: a Polcom összekötése ezen az eszközön').setLinkUrl(l).build());
}
function lap_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName('adatok');
  if (!s) { s = ss.insertSheet('adatok'); s.appendRow(['kulcs', 'ido', 'ertek']); }
  return s;
}
function valasz_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
/* true = az oldal kód nélkül is elérheti a polcot (bárki, aki a címet ismeri). Visszazárás: false, majd új verzió bevezetése. */
const NYILVANOS = true;
/* Ami e-mailbe kerülhet, abból kivesszük a linkeket, és rövidre vágjuk. */
function tiszta_(v) {
  return String(v == null ? '' : v).replace(/[a-z]+:\/\/\S*|www\.\S*|\S+\.(com|net|org|hu|ru|io|ly)(\/\S*)?/gi, '').replace(/[\r\n]+/g, ' ').slice(0, 120);
}
/* Naponta egy mentés a hét minden napjára: a „mentés 1”–„mentés 7” lapok. */
function mentes_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), s = ss.getSheetByName('adatok');
  if (!s || s.getLastRow() < 2) return;
  const nev = 'mentés ' + Utilities.formatDate(new Date(), 'Europe/Budapest', 'u');
  const c = ss.getSheetByName(nev) || ss.insertSheet(nev);
  const adat = s.getDataRange().getValues().map(function (r) { return r.map(String); });
  c.clearContents();
  c.getRange(1, 1, adat.length, adat[0].length).setNumberFormat('@').setValues(adat);
}
function mentesMost() { mentes_(); }
function doGet() { return valasz_({ ok: true, info: 'Polcom szinkron fut.' }); }
function doPost(e) {
  try {
    if (e.postData.contents.length > 600000) return valasz_({ ok: false, error: 'Túl nagy kérés.' });
    const q = JSON.parse(e.postData.contents);
    const p = PropertiesService.getScriptProperties();
    if (!NYILVANOS && (!p.getProperty('TOKEN') || q.k !== p.getProperty('TOKEN'))) return valasz_({ ok: false, error: 'Hibás összekötő kód.' });
    if (q.op === 'sync') return valasz_({ ok: true, items: szinkron_(q.items || {}) });
    if (q.op === 'lista') { lista_(q); return valasz_({ ok: true }); }
    if (q.op === 'arak') return valasz_({ ok: true, arak: arak_(q) });
    if (q.op === 'kovet') { kovet_(q); return valasz_({ ok: true }); }
    if (q.op === 'keres') return valasz_({ ok: true, list: q.kind === 'f' ? filmKeres_(q.q) : konyvKeres_(q.q) });
    if (q.op === 'reszlet') return valasz_({ ok: true, item: q.kind === 'f' ? filmReszlet_(q.ref) : konyvReszlet_(q.ref) });
    return valasz_({ ok: false, error: 'Ismeretlen kérés.' });
  } catch (err) {
    return valasz_({ ok: false, error: String(err.message || err) });
  }
}
/* Tételenként a frissebb időbélyeg nyer. */
function szinkron_(be) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const s = lap_(), sorok = s.getDataRange().getValues().slice(1), m = {};
    sorok.forEach(function (r) { if (r[0]) m[r[0]] = [Number(r[1]) || 0, JSON.parse(r[2])]; });
    let valtozott = false;
    Object.keys(be).forEach(function (k) {
      const uj = be[k], regi = m[k];
      if (!regi || uj[0] > regi[0]) { m[k] = uj; valtozott = true; }
    });
    if (valtozott) {
      const ki = Object.keys(m).map(function (k) { return [k, m[k][0], JSON.stringify(m[k][1])]; });
      const n = s.getLastRow() - 1;
      if (n > 0) s.getRange(2, 1, n, 3).clearContent();
      s.getRange(2, 1, ki.length, 3).setNumberFormat('@').setValues(ki.map(function (r) { return [r[0], String(r[1]), r[2]]; }));
    }
    return m;
  } finally { lock.releaseLock(); }
}
/* Olvasható listák: a „Filmek” és „Könyvek” lapot minden változáskor újraírja – oda ne írj kézzel. */
function lista_(q) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    lapra_('Filmek', ['Cím', 'Év', 'Típus', 'Műfaj', 'Hol nézhető', 'Megnéztem', 'Állapot', 'Pontszám', 'Dátum', 'Jegyzet'], q.f, 7);
    lapra_('Könyvek', ['Cím', 'Szerző', 'Műfaj', 'Elolvastam', 'Állapot', 'Pontszám', 'Dátum', 'Jegyzet'], q.b, 5);
  } finally { lock.releaseLock(); }
}
function lapra_(nev, fej, sorok, pont) {
  if (!Array.isArray(sorok) || !sorok.length || sorok.length > 5000) return;
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const s = ss.getSheetByName(nev) || ss.insertSheet(nev);
  const adat = [fej].concat(sorok.map(function (r) {
    return fej.map(function (_, i) {
      if (i === pont) return Number(r[i]) || '';
      const v = String(r[i] == null ? '' : r[i]);
      return /^[=+\-@]/.test(v) ? "'" + v : v; // ne legyen belőle képlet
    });
  }));
  const szuro = s.getFilter();
  if (szuro) szuro.remove();
  s.clearContents();
  s.getRange(1, 1, adat.length, fej.length).setNumberFormat('@').setValues(adat);
  s.getRange(2, pont + 1, adat.length - 1, 1).setNumberFormat('0');
  s.getRange(2, pont + 1, adat.length - 1, 1).setValues(adat.slice(1).map(function (r) { return [r[pont]]; }));
  s.getRange(1, 1, 1, fej.length).setFontWeight('bold');
  s.setFrozenRows(1);
  s.getRange(1, 1, adat.length, fej.length).createFilter();
}
/* ---------- filmek: TMDB ---------- */
function tmdb_(ut, par) {
  const key = PropertiesService.getScriptProperties().getProperty('TMDB_KEY');
  if (!key) throw new Error('Nincs beállítva a TMDB_KEY a szkript tulajdonságai között.');
  let url = 'https://api.themoviedb.org/3' + ut + '?language=hu-HU&api_key=' + encodeURIComponent(key.trim());
  if (par) url += '&' + par;
  const r = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('A TMDB hibát jelzett (' + r.getResponseCode() + '). Ellenőrizd a TMDB_KEY értékét.');
  return JSON.parse(r.getContentText());
}
function kep_(p) { return p ? 'https://media.themoviedb.org/t/p/w300_and_h450_face' + p : ''; }
function filmKeres_(q) {
  return tmdb_('/search/multi', 'query=' + encodeURIComponent(q)).results
    .filter(function (x) { return x.media_type === 'movie' || x.media_type === 'tv'; }).slice(0, 8)
    .map(function (x) {
      return { ref: x.media_type + '/' + x.id, t: x.title || x.name, m: kep_(x.poster_path),
        info: String(x.release_date || x.first_air_date || '').slice(0, 4) + ' · ' + (x.media_type === 'tv' ? 'Sorozat' : 'Film') };
    });
}
function filmReszlet_(ref) {
  if (!/^(movie|tv)\/\d+$/.test(ref)) throw new Error('Hibás azonosító.');
  const d = tmdb_('/' + ref, 'append_to_response=credits,watch/providers');
  const tv = ref.indexOf('tv/') === 0;
  const hu = ((d['watch/providers'] || {}).results || {}).HU || {};
  const nev = { 'Disney Plus': 'Disney+', 'Amazon Prime Video': 'Prime Video', 'HBO Max': 'HBO Max', 'Max': 'HBO Max' };
  const hol = (hu.flatrate || []).map(function (x) { return nev[x.provider_name] || x.provider_name; })
    .filter(function (x, i, a) { return !/Channel|with Ads/.test(x) && a.indexOf(x) === i; });
  const mufaj = { 'Action & Adventure': 'Akció, kaland', 'Sci-Fi & Fantasy': 'Sci-fi', 'War & Politics': 'Háborús' };
  const g = (d.genres || []).map(function (x) { return mufaj[x.name] || x.name; });
  const dok = (d.genres || []).some(function (x) { return x.id === 99; });
  const t = d.title || d.name, o = d.original_title || d.original_name || '';
  return { t: t, o: o !== t ? o : '', y: String(d.release_date || d.first_air_date || '').slice(0, 4),
    k: dok ? 'Dokumentum' : tv ? 'Sorozat' : 'Film', g: g.length ? g : ['Egyéb'], w: hol,
    c: ((d.credits || {}).cast || []).slice(0, 5).map(function (x) { return x.name; }).join(', '),
    d: d.overview || '', m: kep_(d.poster_path), se: tv ? (d.number_of_seasons || 1) : 0 };
}
/* ---------- könyvek: Libri.hu ---------- */
const LIBRI = 'https://www.libri.hu';
function libriLap_(r) {
  if (r.getResponseCode() !== 200) throw new Error('A Libri.hu most nem elérhető (' + r.getResponseCode() + ').');
  return r.getContentText('ISO-8859-2');
}
function szoveg_(s) {
  return String(s || '').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();
}
function libriAdat_(h) {
  const meta = function (n) { const m = new RegExp('<meta [^>]*property="' + n + '"[^>]*>').exec(h); const c = m && /content="([^"]*)"/.exec(m[0]); return c ? szoveg_(c[1]) : ''; };
  const og = meta('og:title'), x = /^(.*) \(([^()]*)\)$/.exec(og);
  return { t: x ? x[1] : og, a: x ? x[2] : '', d: meta('og:description'), m: meta('og:image') };
}
function konyvKeres_(q) {
  const h = libriLap_(UrlFetchApp.fetch(LIBRI + '/talalatok/?text=' + encodeURIComponent(q), { muteHttpExceptions: true }));
  const re = /href="(?:https:\/\/www\.libri\.hu)?\/konyv\/([^"\/?#]+)\.html/g, refs = [], volt = {};
  let x;
  while ((x = re.exec(h)) && refs.length < 12) {
    const k = x[1].toLowerCase();
    if (!volt[k]) { volt[k] = 1; refs.push(x[1]); }
  }
  if (!refs.length) return [];
  const valaszok = UrlFetchApp.fetchAll(refs.map(function (r) { return { url: LIBRI + '/konyv/' + r + '.html', muteHttpExceptions: true }; }));
  const ki = [], cimek = {};
  valaszok.forEach(function (r, i) {
    if (r.getResponseCode() !== 200 || ki.length >= 8) return;
    const d = libriAdat_(r.getContentText('ISO-8859-2')), k = (d.t + '|' + d.a).toLowerCase();
    if (!d.t || cimek[k]) return;
    cimek[k] = 1;
    ki.push({ ref: refs[i], t: d.t, info: d.a, m: d.m });
  });
  return ki;
}
function konyvReszlet_(ref) {
  if (!/^[^\/?#"<>\s]+$/.test(ref)) throw new Error('Hibás azonosító.');
  const d = libriAdat_(libriLap_(UrlFetchApp.fetch(LIBRI + '/konyv/' + ref + '.html', { muteHttpExceptions: true })));
  let l = d.d.replace(/^.{0,80}?-sorozat \d+\. kötet\s*/, '');
  if (l.length > 300) l = l.slice(0, 300).replace(/\s+\S*$/, '') + '…';
  return { t: d.t, a: d.a, d: l ? l + ' (Forrás: Libri.hu)' : '', m: d.m, g: 'Saját felvétel' };
}
/* ---------- napi e-mail értesítés új évadról és új könyvről ---------- */
const CIMZETT = '';
const OLDAL = 'https://sarikzoltan-mafc.github.io/mksz-export/polc/';
/* Egyszer kell lefuttatni: beállítja a napi ellenőrzést (reggel 7 és 8 között) és azonnal ellenőriz. */
function ertesitesBeallitas() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'napiEllenorzes') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('napiEllenorzes').timeBased().everyDays(1).atHour(7).inTimezone('Europe/Budapest').create();
  napiEllenorzes();
}
function kovLap_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName('követés') || ss.insertSheet('követés');
}
/* Az oldal küldi a követett sorozatokat és szerzőket. A1: a lista, A2: a már elküldött újdonságok. */
function kovet_(q) {
  const j = JSON.stringify({
    s: (q.s || []).slice(0, 40).map(function (x) { return { id: tiszta_(x.id), n: tiszta_(x.n), t: tiszta_(x.t), y: Number(x.y) || 0, se: Number(x.se) || 1, have: Number(x.have) || 0 }; }),
    a: (q.a || []).slice(0, 25).map(tiszta_), b: (q.b || []).slice(0, 1000).map(tiszta_) });
  if (j.length > 45000) throw new Error('Túl hosszú követési lista.');
  kovLap_().getRange('A1').setNumberFormat('@').setValue(j);
}
function egyszeru_(v) {
  return String(v || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}
function json_(url) {
  const r = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('HTTP ' + r.getResponseCode());
  return JSON.parse(r.getContentText());
}
function evadok_(x) {
  const hit = json_('https://api.tvmaze.com/search/shows?q=' + encodeURIComponent(x.n)).map(function (r) { return r.show; })
    .filter(function (s) { return egyszeru_(s.name) === egyszeru_(x.n) && (!x.y || Math.abs(Number(String(s.premiered || '').slice(0, 4)) - x.y) <= 1); })[0];
  if (!hit) return [];
  const ma = Utilities.formatDate(new Date(), 'Europe/Budapest', 'yyyy-MM-dd');
  const tol = Utilities.formatDate(new Date(Date.now() - 365 * 864e5), 'Europe/Budapest', 'yyyy-MM-dd');
  return json_('https://api.tvmaze.com/shows/' + hit.id + '/seasons')
    .filter(function (s) { return s.number > x.have && s.number > 1 && (s.premiereDate ? s.premiereDate >= tol : s.number > (x.se || 1)); })
    .map(function (s) {
      return { key: x.id + ':' + s.number + (s.premiereDate ? ':d' : ''), sor: x.t + ' – ' + s.number + '. évad: ' +
        (s.premiereDate ? (s.premiereDate > ma ? 'érkezik ' : 'megjelent ') + s.premiereDate : 'bejelentették, dátum még nincs') };
    });
}
function ujKonyvek_(a, megvan) {
  const ev = new Date().getFullYear(), volt = {}, ki = [];
  (json_('https://openlibrary.org/search.json?author=' + encodeURIComponent(a) + '&sort=new&limit=20&fields=title,first_publish_year').docs || [])
    .forEach(function (d) {
      const c = egyszeru_(d.title);
      if (ki.length < 3 && d.first_publish_year >= ev && d.first_publish_year <= ev + 1 && !volt[c] && megvan.indexOf(c) < 0) {
        volt[c] = 1;
        ki.push({ key: 'b:' + egyszeru_(a) + ':' + c, sor: a + ': ' + d.title + ' (' + d.first_publish_year + ')' });
      }
    });
  return ki;
}
function napiEllenorzes() {
  try { mentes_(); } catch (e) { console.warn('mentés: ' + e.message); }
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const l = kovLap_(), k = JSON.parse(l.getRange('A1').getValue() || '{}');
    const kuldve = JSON.parse(l.getRange('A2').getValue() || '[]');
    const megvan = (k.b || []).map(egyszeru_);
    let talalt = [];
    (k.s || []).forEach(function (x) { try { talalt = talalt.concat(evadok_(x)); } catch (e) { console.warn(x.t + ': ' + e.message); } });
    (k.a || []).forEach(function (a) { try { talalt = talalt.concat(ujKonyvek_(a, megvan)); } catch (e) { console.warn(a + ': ' + e.message); } });
    const uj = talalt.filter(function (i) { return kuldve.indexOf(i.key) < 0; });
    if (!uj.length) return;
    MailApp.sendEmail(CIMZETT, 'Polcom – újdonság (' + uj.length + ')',
      'Új a követett sorozatoknál és szerzőknél:\n\n' + uj.map(function (i) { return '• ' + i.sor; }).join('\n') +
      '\n\nMegnyitás: ' + OLDAL + '\nForrás: TVmaze, Open Library.');
    l.getRange('A2').setNumberFormat('@').setValue(JSON.stringify(kuldve.concat(uj.map(function (i) { return i.key; })).slice(-500)));
  } finally { lock.releaseLock(); }
}
/* ---------- Libri-ár és -állapot: kapható / előrendelhető / nem kapható ---------- */
/* Csak szövegfeldolgozás (a böngészőben is tesztelhető). */
function libriJeloltek_(html, t, a) {
  const cim = egyszeru_(t), szavak = egyszeru_(a).split(' ').filter(function (w) { return w.length > 2; });
  const re = /href="(?:https:\/\/www\.libri\.hu)?\/konyv\/([^"\/?#]+)\.html/g, volt = {}, pontos = [], hosszabb = [];
  let x;
  while ((x = re.exec(html))) {
    let slug = x[1];
    if (volt[slug]) continue;
    volt[slug] = 1;
    try { slug = decodeURIComponent(slug); } catch (e) {}
    const i = slug.indexOf('.'), szerzo = egyszeru_(slug.slice(0, i)), c = egyszeru_(slug.slice(i + 1).replace(/--\d+$/, ''));
    if (szavak.length && szerzo && !szavak.some(function (w) { return szerzo.split(' ').indexOf(w) >= 0; })) continue;
    if (c === cim) pontos.push(x[1]); else if (c.indexOf(cim + ' ') === 0 && szavak.length && szerzo) hosszabb.push(x[1]);
  }
  return (pontos.length ? pontos : hosszabb).slice(0, 4);
}
/* s: k = kapható, e = előrendelhető, n = most nem kapható; null = nem termékoldal */
function libriAllapot_(h) {
  if (!/<h1[^>]*itemprop="name"/.test(h)) return null;
  const fo = (h.match(/<div\b[^>]*>/g) || []).filter(function (d) { return /class="main"/.test(d) && /data-price="\d+"/.test(d); })[0];
  const p = fo ? Number(/data-price="(\d+)"/.exec(fo)[1]) : 0;
  const kosar = /class="[^"]*add-to-cart-button/.test(h);
  const m = /Várható megjelenés:?[\s\S]{0,200}?(\d{4})\.\s*(\d{1,2})\.\s*(\d{1,2})/.exec(h);
  if (m) return { s: 'e', p: p, m: m[1] + '. ' + ('0' + m[2]).slice(-2) + '. ' + ('0' + m[3]).slice(-2) + '.' };
  return { s: kosar ? 'k' : 'n', p: kosar ? p : 0, m: '' };
}
/* Lap: kulcs | cím | szerző | állapot | ár | megjelenés | oldal | ellenőrizve */
function arLap_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName('Libri árak');
  if (!s) { s = ss.insertSheet('Libri árak'); s.appendRow(['kulcs', 'Cím', 'Szerző', 'Állapot (k/e/n/x)', 'Ár (Ft)', 'Megjelenés', 'Libri oldal', 'Ellenőrizve']); s.setFrozenRows(1); }
  return s;
}
function arSorok_(s) {
  return s.getLastRow() > 1 ? s.getRange(2, 1, s.getLastRow() - 1, 8).getValues() : [];
}
function arKulcs_(t, a) { return egyszeru_(t) + '|' + egyszeru_(a); }
/* Az oldal elküldi a könyvlistát ([cím, szerző]), cserébe megkapja az ismert árakat. */
function arak_(q) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const s = arLap_(), regi = {};
    arSorok_(s).forEach(function (r) { regi[r[0]] = r; });
    const volt = {}, ki = [];
    (q.b || []).slice(0, 600).forEach(function (x) {
      const k = arKulcs_(x[0], x[1]);
      if (k === '|' || volt[k]) return;
      volt[k] = 1;
      const nev = [x[0], x[1]].map(function (v) { v = tiszta_(v); return /^[=+\-@]/.test(v) ? "'" + v : v; });
      ki.push(regi[k] || [k, nev[0], nev[1], '', '', '', '', '']);
    });
    if (ki.length && (ki.length !== Object.keys(regi).length || ki.some(function (r) { return !regi[r[0]]; }))) {
      const n = s.getLastRow() - 1;
      if (n > 0) s.getRange(2, 1, n, 8).clearContent();
      s.getRange(2, 1, ki.length, 8).setNumberFormat('@').setValues(ki.map(function (r) { return r.map(String); }));
    }
    const m = {};
    ki.forEach(function (r) { if (r[3]) m[r[0]] = { s: r[3], p: Number(r[4]) || 0, m: String(r[5]), u: String(r[6]) }; });
    return m;
  } finally { lock.releaseLock(); }
}
/* Lassan kérdezünk, mert a Libri a sok gyors kérést letiltja (429). */
function libriLetolt_(url) {
  Utilities.sleep(3000);
  const r = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  if (r.getResponseCode() === 429) throw new Error('LIBRI_429');
  return r.getResponseCode() === 200 ? r.getContentText('ISO-8859-2') : '';
}
function libriEgy_(t, a, u) {
  if (u) {
    const d = libriAllapot_(libriLetolt_(u));
    if (d) { d.u = u; return d; }
    return null; // átmeneti hiba: marad a korábbi állapot
  }
  const h = libriLetolt_(LIBRI + '/talalatok/?text=' + encodeURIComponent((t + ' ' + a).trim()));
  if (!h) return null;
  let legjobb = null;
  libriJeloltek_(h, t, a).forEach(function (ref) {
    if (legjobb && legjobb.s === 'k') return;
    const url = LIBRI + '/konyv/' + ref + '.html', d = libriAllapot_(libriLetolt_(url));
    if (d && (!legjobb || 'nek'.indexOf(d.s) > 'nek'.indexOf(legjobb.s))) { d.u = url; legjobb = d; }
  });
  return legjobb || { s: 'x', p: 0, m: '', u: '' };
}
/* Óránként fut: legfeljebb 12, legalább 20 órája nem ellenőrzött könyvet néz meg (az újak elöl). */
function libriEllenorzes() {
  const kezd = Date.now(), s = arLap_();
  const teendo = arSorok_(s).filter(function (r) { return r[0] && (!r[7] || kezd - Number(r[7]) > 20 * 36e5); })
    .sort(function (a, b) { return Number(a[7] || 0) - Number(b[7] || 0); });
  const eredmeny = {};
  for (let i = 0; i < teendo.length && i < 12 && Date.now() - kezd < 240000; i++) {
    const r = teendo[i];
    try {
      // a nem talált vagy nem kapható könyvet újra keressük (hátha új kiadás jött)
      const d = libriEgy_(String(r[1]), String(r[2]), r[3] === 'k' || r[3] === 'e' ? String(r[6]) : '');
      eredmeny[r[0]] = d || {};
    } catch (e) {
      console.warn(r[1] + ': ' + e.message);
      if (e.message === 'LIBRI_429') break; // most sok volt: a következő körben folytatja
    }
  }
  if (!Object.keys(eredmeny).length) return;
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  const megjelent = [];
  try {
    const sorok = arSorok_(s);
    sorok.forEach(function (r) {
      const d = eredmeny[r[0]];
      if (!d) return;
      if (d.s) {
        if (r[3] === 'e' && d.s === 'k') megjelent.push('• ' + r[2] + ': ' + r[1] + (d.p ? ' – ' + d.p + ' Ft' : '') + '\n  ' + d.u);
        r[3] = d.s; r[4] = d.p || ''; r[5] = d.m; r[6] = d.u;
      }
      r[7] = Date.now();
    });
    if (megjelent.length) {
      MailApp.sendEmail(CIMZETT, 'Polcom – megjelent és kapható (' + megjelent.length + ')',
        'Az előrendelhető könyvek közül most már kapható:\n\n' + megjelent.join('\n\n') + '\n\nMegnyitás: ' + OLDAL + '#konyvek\nForrás: Libri.hu');
    }
    if (sorok.length) s.getRange(2, 1, sorok.length, 8).setNumberFormat('@').setValues(sorok.map(function (r) { return r.map(String); }));
  } finally { lock.releaseLock(); }
}
/* Egyszer kell lefuttatni: beállítja az óránkénti ellenőrzést, és azonnal indít egy kört. */
function libriBeallitas() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'libriEllenorzes') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('libriEllenorzes').timeBased().everyHours(1).create();
  libriEllenorzes();
}
