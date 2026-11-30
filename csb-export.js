// Asztalitenisz: a MOATSZ csapatbajnoki rendszeréből (csb.asztaliteniszezz.hu) menti a
// Műegyetemi Atlétikai és Football Club csapatainak mérkőzéseit.
// Források: a kluboldal, a csapatoldalak és a heti fordulóoldalak (/fordulok?week=<hétfő>)
// a szezon elejétől a következő 3 hétig; minden MAFC-mérkőzés oldalát is megnyitja.
//   out/csb.json – csapatok, és mérkőzésenként a heti listában látott sor és a mérkőzésoldal szövege
const fs = require('fs');
const { chromium } = require('playwright');
const BASE = 'https://csb.asztaliteniszezz.hu';
const CLUB = BASE + '/klubok/muegyetemi-atletikai-es-football-club';
const SEASON_START = '2026-08-31';               // a 2026/27-es szezon első hete (hétfő)
const MAFC = /MAFC|Műegyetemi Atlétikai/;
const NOT_MAFC = /MEAFC|SMAFC/;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const iso = d => d.toISOString().slice(0, 10);

async function open(page, url) {
  const resp = await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(1200);
  return resp ? resp.status() : 0;
}
// a MAFC-ot tartalmazó legkisebb sor/blokk minden mérkőzéslinkhez
const mafcLinks = page => page.$$eval('a[href*="/merkozesek/"]', as => as.map(a => {
  let el = a;
  for (let i = 0; i < 6 && el.parentElement && el.innerText.length < 40; i++) el = el.parentElement;
  return { href: a.href.split('?')[0], row: el.innerText.replace(/\s+/g, ' ').trim().slice(0, 400) };
}));

(async () => {
  fs.mkdirSync('out', { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ locale: 'hu-HU', timezoneId: 'Europe/Budapest' });
  const out = { source: CLUB, saved: null, teams: [], weeks: [], matches: [], errors: [] };
  const found = new Map();
  const note = (list, src) => list.forEach(l => {
    if (!/\/merkozesek\/[0-9a-f-]{36}$/.test(l.href)) return;
    const rec = found.get(l.href) || { url: l.href, rows: [], seenOn: [] };
    if (l.row && !rec.rows.includes(l.row)) rec.rows.push(l.row);
    if (!rec.seenOn.includes(src)) rec.seenOn.push(src);
    found.set(l.href, rec);
  });

  // 1. kluboldal és csapatoldalak
  try {
    const cst = await open(page, CLUB);
    fs.mkdirSync('out/csb-debug', { recursive: true });
    fs.writeFileSync('out/csb-debug/klub.html', `<!-- HTTP ${cst}, ${page.url()} -->\n` + await page.content());
    note(await mafcLinks(page), 'klub');
    const teams = await page.$$eval('a[href*="/csapatok/"]', as => [...new Map(as.map(a => [a.href.split('?')[0], a.innerText.trim()])).entries()]);
    for (const [url, name] of teams) {
      await sleep(800);
      try {
        await open(page, url);
        const h1 = await page.$eval('h1', h => h.innerText.trim()).catch(() => name);
        out.teams.push({ url, name: h1 || name, text: (await page.innerText('main').catch(() => '')).slice(0, 3000) });
        note(await mafcLinks(page), 'csapat');
      } catch (e) { out.errors.push({ url, error: e.message.split('\n')[0] }); }
    }
  } catch (e) { out.errors.push({ url: CLUB, error: e.message.split('\n')[0] }); }

  // 2. heti fordulóoldalak a szezon elejétől a következő 3 hétig
  const end = new Date(Date.now() + 21 * 86400000);
  for (let d = new Date(SEASON_START + 'T12:00:00Z'); d <= end; d = new Date(d.getTime() + 7 * 86400000)) {
    const url = `${BASE}/fordulok?week=${iso(d)}`;
    await sleep(800);
    try {
      const st = await open(page, url);
      const links = (await mafcLinks(page)).filter(l => MAFC.test(l.row) && !NOT_MAFC.test(l.row.replace(/MAFC/g, '')));
      note(links, 'het:' + iso(d));
      if (!out.weeks.length) fs.writeFileSync('out/csb-debug/het.html', `<!-- HTTP ${st}, ${page.url()} -->\n` + await page.content());
      out.weeks.push({ week: iso(d), status: st, mafcRows: links.length });
    } catch (e) { out.errors.push({ url, error: e.message.split('\n')[0] }); }
  }

  // 3. minden talált mérkőzés oldala (csak ha MAFC szerepel benne)
  for (const rec of found.values()) {
    await sleep(700);
    try {
      const st = await open(page, rec.url);
      const text = await page.innerText('main').catch(() => page.innerText('body'));
      if (!MAFC.test(text)) continue;
      out.matches.push({ ...rec, status: st, text: text.slice(0, 5000) });
    } catch (e) { out.errors.push({ url: rec.url, error: e.message.split('\n')[0] }); }
  }
  out.saved = new Date().toISOString();
  fs.writeFileSync('out/csb.json', JSON.stringify(out, null, 1));
  console.log(`Csapatok: ${out.teams.length}, hetek: ${out.weeks.length}, MAFC-mérkőzések: ${out.matches.length}, hibák: ${out.errors.length}`);
  await browser.close();
  if (!out.matches.length) console.error('FIGYELEM: egyetlen MAFC-mérkőzés sem került elő (lásd out/csb-debug).');
})();
