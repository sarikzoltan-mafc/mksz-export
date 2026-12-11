// A MAFC Eredményfigyelő asztalitenisz- és vívásforrásainak napi mentése (a kosárlabda és a vízilabda
// oldalai az automatikus lekérést elutasítják, lásd SKIP lent).
// Ezek az oldalak (mkosz.hu, waterpolo.hu, csb.asztaliteniszezz.hu) a GitHub szervereit elutasítják,
// ezért a szkript a tulajdonos saját Macén, önálló GitHub-futtatón (self-hosted runner) fut,
// naponta EGYSZER, oldalanként szünettel – lásd .github/workflows/mac-export.yml.
//
// A lekérendő címek a napi forráslistából (forrasok.json, a tools/forrasok.py készíti) jönnek:
//   kosarlabda    – a MAFC-csapatok teljes szezonműsora (mkosz.hu/csapat-musor/...)
//   vizilabda     – napi műsor (3 nappal ezelőttől 7 nap múlvaig) + a függő MAFC-meccsek oldala
//   asztalitenisz – a MAFC kluboldal + az előző, aktuális és következő hét fordulóoldala
//   vivas         – a versenylista két oldala + az elmúlt 10 nap versenyeinek eredménylapja
//                   (ezeket a versenylistán talált linkekből veszi)
// Kimenet a web/ mappába (a workflow a "web-export-mac" ágra menti, egyetlen commitként):
//   web/<sportág>/<kulcs>.txt        – az oldal látható szövege
//   web/<sportág>/<kulcs>.rows.json  – az oldal táblázatsorai: cellák, linkek, és a sor előtti fejléc
//   web/index.json                   – a mentett oldalak listája, állapottal (ok / hiba)
const fs = require('fs');
const { chromium } = require('playwright');

const TZ = 'Europe/Budapest';
const today = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const daysAgo = d => Math.round((Date.parse(today) - Date.parse(d)) / 86400000);

function keyFor(sport, url) {
  const u = new URL(url);
  if (sport === 'kosarlabda') return u.pathname.split('/').filter(Boolean).slice(2).join('_');      // liga_id_slug
  if (sport === 'vizilabda') return u.pathname.includes('/meccs/') ? 'meccs-' + u.pathname.split('/').pop() : 'musor-' + u.pathname.split('/').pop();
  if (sport === 'asztalitenisz') return u.searchParams.get('week') ? 'het-' + u.searchParams.get('week') : 'klub';
  if (sport === 'vivas') return u.searchParams.get('sorszam') ? 'eredmeny-' + u.searchParams.get('sorszam') : 'lista-' + (u.searchParams.get('curPage') || '1');
  return u.pathname.replace(/\W+/g, '_');
}

const src = JSON.parse(fs.readFileSync('forrasok.json', 'utf8'));
// 2026-12-11: az mkosz.hu (HTTP 503) és a waterpolo.hu (kapcsolatbontás) a Macről is minden
// automatikus lekérést elutasít, ezért ezeket a mentés kihagyja (csak az időt vinnék el).
const SKIP = new Set(['kosarlabda', 'vizilabda']);
const targets = src.items.filter(it => !SKIP.has(it.sport)).map(it => ({ sport: it.sport, label: it.label, url: it.url, key: keyFor(it.sport, it.url) }));
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  fs.rmSync('web', { recursive: true, force: true });
  fs.mkdirSync('web', { recursive: true });
  const t0 = Date.now();
  const browser = await chromium.launch();
  const index = [];
  for (let i = 0; i < targets.length; i++) {
    const t = targets[i];
    if (Date.now() - t0 > 40 * 60000) { index.push({ ...t, ok: false, error: 'kihagyva (időkorlát)' }); continue; }
    fs.mkdirSync(`web/${t.sport}`, { recursive: true });
    let rec = { ...t, ok: false };
    for (let attempt = 1; attempt <= 2 && !rec.ok; attempt++) {
      const page = await browser.newPage({ locale: 'hu-HU', timezoneId: TZ });
      try {
        const resp = await page.goto(t.url, { waitUntil: 'domcontentloaded', timeout: 60000 });
        try { await page.waitForLoadState('networkidle', { timeout: 20000 }); } catch (e) {}
        await page.waitForTimeout(2500);
        const status = resp ? resp.status() : 0;
        const text = await page.innerText('body');
        if (status === 429 || /RATE_LIMIT|Too Many Requests/i.test(text.slice(0, 2000))) throw new Error(`korlátozás (HTTP ${status})`);
        if (status >= 400) throw new Error(`HTTP ${status}`);
        const rows = await page.evaluate(() => {
          const clean = s => (s || '').replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, ' / ').trim();
          const headingBefore = el => {
            // a táblázat előtti legközelebbi címsor / feliratszöveg (pl. dátum, bajnokság neve)
            const table = el.closest('table');
            const cap = table && table.querySelector('caption');
            if (cap) return clean(cap.innerText).slice(0, 200);
            for (let n = table || el; n && n !== document.body; n = n.parentElement) {
              for (let s = n.previousElementSibling; s; s = s.previousElementSibling) {
                const tx = clean(s.innerText);
                if (tx) return tx.slice(-200);
              }
            }
            return '';
          };
          const out = [];
          document.querySelectorAll('tr').forEach(tr => {
            if (tr.querySelector('tr')) return;
            const cells = [...tr.children].map(c => clean(c.innerText));
            if (!cells.some(Boolean)) return;
            out.push({
              before: headingBefore(tr),
              header: tr.querySelector('th') && !tr.querySelector('td') ? true : undefined,
              cells,
              links: [...tr.querySelectorAll('a[href]')].map(a => ({ text: clean(a.innerText), href: a.href })),
            });
          });
          return out;
        });
        // Vívás: a versenylistáról az elmúlt 10 nap versenyeinek eredménylapjai
        if (t.sport === 'vivas' && t.key.startsWith('lista-')) {
          for (const r of rows) {
            const link = r.links.find(l => /p=pEredmeny&sorszam=\d+/.test(l.href));
            const m = r.cells.join(' ').match(/(\d{4})[.\-](\d{2})[.\-](\d{2})/);
            if (!link || !m) continue;
            const d = `${m[1]}-${m[2]}-${m[3]}`;
            if (daysAgo(d) < 0 || daysAgo(d) > 10) continue;
            const key = keyFor('vivas', link.href);
            if (!targets.some(x => x.key === key)) targets.push({ sport: 'vivas', label: `Eredménylap ${d}: ${r.cells.join(' ').slice(0, 80)}`, url: link.href, key });
          }
        }
        const stamp = new Date().toISOString();
        fs.writeFileSync(`web/${t.sport}/${t.key}.txt`, `# Forrás: ${t.url}\n# Mentve: ${stamp}\n\n${text}\n`);
        fs.writeFileSync(`web/${t.sport}/${t.key}.rows.json`, JSON.stringify({ url: t.url, label: t.label, saved: stamp, rows }, null, 1));
        rec = { ...rec, ok: true, status, saved: stamp, textChars: text.length, rows: rows.length, mafcRows: rows.filter(r => /MAFC/.test(r.cells.join(' '))).length };
        console.log(`${t.sport}/${t.key}: HTTP ${status}, ${text.length} karakter, ${rows.length} sor`);
      } catch (e) {
        rec.error = e.message.split('\n')[0];
        console.error(`${t.sport}/${t.key}: HIBA (${attempt}. próba) – ${rec.error}`);
        await sleep(20000);
      }
      await page.close();
    }
    index.push(rec);
    fs.writeFileSync('web/index.json', JSON.stringify({ saved: new Date().toISOString(), partial: true, pages: index }, null, 1));
    await sleep(6000); // egyenként, kíméletesen
  }
  await browser.close();
  fs.writeFileSync('web/index.json', JSON.stringify({ saved: new Date().toISOString(), sourceListDate: src.date, pages: index }, null, 1));
  const bad = index.filter(r => !r.ok).length;
  console.log(`Kész: ${index.length - bad}/${index.length} oldal mentve.`);
  if (bad === index.length) process.exit(1);
})();
