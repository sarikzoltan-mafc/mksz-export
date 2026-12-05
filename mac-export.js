// A MAFC Eredményfigyelő azon forrásoldalainak mentése, amelyek a GitHub szervereit
// elutasítják (mkosz.hu: HTTP 503, waterpolo.hu: kapcsolatbontás, csb.asztaliteniszezz.hu:
// robotszűrő). Ezért ez a szkript a tulajdonos saját Macén, önálló GitHub-futtatón
// (self-hosted runner) fut – lásd .github/workflows/mac-export.yml.
// Kimenet a web/ mappába (a workflow a "web-export-mac" ágra menti, egyetlen commitként):
//   web/<forrás>/<kulcs>.html  – az oldal megjelenített HTML-je (linkekkel együtt)
//   web/<forrás>/<kulcs>.txt   – az oldal látható szövege
//   web/mafc.json              – minden oldalról a "MAFC"-ot tartalmazó sorok/blokkok és linkjeik
//   web/index.json             – a mentett oldalak listája, állapottal (ok / hiba)
// Források:
//   mkosz      – https://mkosz.hu/musor/ÉÉÉÉ-HH-NN, tegnap … +4 nap
//   waterpolo  – https://www.waterpolo.hu/adatbank/musor/ÉÉÉÉ-HH-NN, tegnap … +7 nap
//   csb        – https://csb.asztaliteniszezz.hu/fordulok (aktuális hét) + az oldalon talált
//                előző 1 és következő 2 hét linkje, valamint a MAFC kluboldala
// Pótlólagos napok: web-extra.txt soronként "mkosz ÉÉÉÉ-HH-NN" vagy "waterpolo ÉÉÉÉ-HH-NN",
// mérkőzésoldalak: "mkosz-meccs <https://mkosz.hu/merkozes/...>", "waterpolo-meccs <NNNNNN>".
const fs = require('fs');
const { chromium } = require('playwright');

const TZ = 'Europe/Budapest';
function budapestDate(offsetDays) {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => budapestDate(from + i));

const SITES = {
  mkosz: d => `https://mkosz.hu/musor/${d}`,
  waterpolo: d => `https://www.waterpolo.hu/adatbank/musor/${d}`,
};
const CSB = 'https://csb.asztaliteniszezz.hu';
const targets = [];
const add = (site, key, url) => { if (!targets.some(t => t.site === site && t.key === key)) targets.push({ site, key, url }); };
for (const d of range(-1, 4)) add('mkosz', d, SITES.mkosz(d));
for (const d of range(-1, 7)) add('waterpolo', d, SITES.waterpolo(d));
add('csb', 'fordulok', `${CSB}/fordulok`);
add('csb', 'klub', `${CSB}/klubok/muegyetemi-atletikai-es-football-club`);

if (fs.existsSync('web-extra.txt')) {
  for (const l of fs.readFileSync('web-extra.txt', 'utf8').split('\n')) {
    let m = l.trim().match(/^(mkosz|waterpolo)\s+(\d{4}-\d{2}-\d{2})$/);
    if (m) { add(m[1], m[2], SITES[m[1]](m[2])); continue; }
    m = l.trim().match(/^mkosz-meccs\s+(https:\/\/mkosz\.hu\/merkozes\/\S+)$/);
    if (m) { add('mkosz-meccs', m[1].split('/').filter(Boolean).pop(), m[1]); continue; }
    m = l.trim().match(/^waterpolo-meccs\s+(\d+)$/);
    if (m) add('waterpolo-meccs', m[1], `https://www.waterpolo.hu/adatbank/meccs/${m[1]}`);
  }
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  fs.rmSync('web', { recursive: true, force: true });
  fs.mkdirSync('web', { recursive: true });
  const t0 = Date.now();
  const browser = await chromium.launch();
  const index = [], mafc = [];
  for (let i = 0; i < targets.length; i++) {
    const t = targets[i];
    if (Date.now() - t0 > 35 * 60000) { index.push({ site: t.site, key: t.key, url: t.url, ok: false, error: 'kihagyva (időkorlát)' }); continue; }
    fs.mkdirSync(`web/${t.site}`, { recursive: true });
    let rec = { site: t.site, key: t.key, url: t.url, ok: false };
    for (let attempt = 1; attempt <= 3 && !rec.ok; attempt++) {
      const page = await browser.newPage({ locale: 'hu-HU', timezoneId: TZ });
      try {
        const resp = await page.goto(t.url, { waitUntil: 'domcontentloaded', timeout: 60000 });
        try { await page.waitForLoadState('networkidle', { timeout: 20000 }); } catch (e) {}
        await page.waitForTimeout(2500);
        const status = resp ? resp.status() : 0;
        const text = await page.innerText('body');
        if (status === 429 || /RATE_LIMIT|Too Many Requests/i.test(text.slice(0, 2000))) throw new Error(`korlátozás (HTTP ${status})`);
        if (status >= 400) throw new Error(`HTTP ${status}`);
        const html = await page.content();
        const hits = await page.evaluate(() => {
          const out = [], seen = new Set();
          const push = el => {
            const text = el.innerText.replace(/\s+\n/g, '\n').trim();
            if (!/MAFC/.test(text) || seen.has(text)) return;
            seen.add(text);
            out.push({ text, links: [...el.querySelectorAll('a[href]')].map(a => ({ text: a.innerText.trim(), href: a.href })) });
          };
          document.querySelectorAll('tr').forEach(tr => { if (!tr.querySelector('tr')) push(tr); });
          document.querySelectorAll('a[href]').forEach(a => {
            if (a.closest('tr')) return;
            let best = null;
            for (let el = a; el && el !== document.body; el = el.parentElement) {
              if (el.innerText.length > 600) break;
              if (/MAFC/.test(el.innerText)) { best = el; break; }
            }
            if (best) push(best);
          });
          return out;
        });
        // Asztalitenisz: a heti oldalon talált hétváltó linkek (előző 1, következő 2 hét)
        if (t.site === 'csb' && t.key === 'fordulok') {
          const weeks = await page.evaluate(() => [...new Set([...document.querySelectorAll('a[href*="week="]')].map(a => a.href))]);
          const cur = (weeks.map(u => new URL(u).searchParams.get('week')).sort());
          const here = new URL(page.url()).searchParams.get('week');
          // a jelenlegi hétnél korábbi legutolsó, illetve a későbbi első két hét
          const ref = here || budapestDate(0);
          const prev = cur.filter(w => w < ref).slice(-1), next = cur.filter(w => w > ref).slice(0, 2);
          for (const w of [...prev, ...next]) {
            const u = weeks.find(x => new URL(x).searchParams.get('week') === w);
            targets.splice(i + 1, 0, { site: 'csb', key: `fordulok-${w}`, url: u });
          }
          rec.weekLinks = weeks;
        }
        const stamp = new Date().toISOString();
        fs.writeFileSync(`web/${t.site}/${t.key}.html`, html);
        fs.writeFileSync(`web/${t.site}/${t.key}.txt`, `# Forrás: ${t.url}\n# Mentve: ${stamp}\n\n${text}\n`);
        rec = { ...rec, ok: true, status, saved: stamp, textChars: text.length, mafcHits: hits.length };
        mafc.push({ site: t.site, key: t.key, url: t.url, hits });
        console.log(`${t.site}/${t.key}: HTTP ${status}, ${text.length} karakter, ${hits.length} MAFC-találat`);
      } catch (e) {
        rec.error = e.message.split('\n')[0];
        console.error(`${t.site}/${t.key}: HIBA (${attempt}. próba) – ${rec.error}`);
        await sleep(10000 * attempt);
      }
      await page.close();
    }
    index.push(rec);
    fs.writeFileSync('web/index.json', JSON.stringify({ saved: new Date().toISOString(), partial: true, pages: index }, null, 1));
    await sleep(4000); // egyenként, kíméletesen (az mkosz.hu és a waterpolo.hu korlátoz)
  }
  await browser.close();
  const saved = new Date().toISOString();
  fs.writeFileSync('web/index.json', JSON.stringify({ saved, pages: index }, null, 1));
  fs.writeFileSync('web/mafc.json', JSON.stringify({ saved, pages: mafc }, null, 1));
  const bad = index.filter(r => !r.ok).length;
  console.log(`Kész: ${index.length - bad}/${index.length} oldal mentve.`);
  if (bad === index.length) process.exit(1);
})();
