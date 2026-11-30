// Felderítés: az msszeredmenyek.hu (MSSZ eredményarchívum) oldalai hogyan töltik be az adatot.
const fs = require('fs');
const { chromium } = require('playwright');
const PAGES = ['robots.txt', 'klubok.aspx', 'egyeni.aspx', 'versenynaptar.aspx', 'versenyzok.aspx'];
(async () => {
  fs.mkdirSync('probe', { recursive: true });
  const browser = await chromium.launch();
  for (const p of PAGES) {
    const key = p.replace(/\W/g, '_');
    const page = await browser.newPage({ locale: 'hu-HU', timezoneId: 'Europe/Budapest' });
    const log = [];
    page.on('request', r => { if (!/\.(png|jpe?g|gif|svg|woff2?|ttf|css)(\?|$)/i.test(r.url())) log.push({ t: 'req', method: r.method(), url: r.url(), post: (r.postData() || '').slice(0, 3000) }); });
    page.on('response', async r => {
      const ct = r.headers()['content-type'] || '';
      if (/json|text\/plain|html|javascript/.test(ct)) {
        let body = ''; try { body = await r.text(); } catch (e) {}
        log.push({ t: 'resp', status: r.status(), ct, url: r.url(), len: body.length, body: body.slice(0, /msszeredmenyek/.test(r.url()) ? 150000 : 3000) });
      }
    });
    try {
      await page.goto('https://msszeredmenyek.hu/' + p, { waitUntil: 'networkidle', timeout: 90000 });
      await page.waitForTimeout(4000);
      const dom = await page.evaluate(() => ({
        selects: [...document.querySelectorAll('select')].map(s => ({ id: s.id, name: s.name, onchange: s.getAttribute('onchange'), options: [...s.options].map(o => [o.value, o.text, o.selected]) })),
        inputs: [...document.querySelectorAll('input,button,a[href^="javascript"]')].map(e => ({ tag: e.tagName, id: e.id, name: e.name, type: e.type, text: (e.innerText || e.value || '').slice(0, 60), href: e.getAttribute('href'), onclick: e.getAttribute('onclick') })).slice(0, 300),
        mafcLinks: [...document.querySelectorAll('a')].filter(a => /MAFC|Műegyetem/i.test(a.innerText)).map(a => [a.innerText, a.href]),
      }));
      fs.writeFileSync(`probe/${key}.dom.json`, JSON.stringify(dom, null, 1));
      fs.writeFileSync(`probe/${key}.txt`, await page.innerText('body'));
      // Ha van MAFC-opció egy listában, kiválasztjuk és mentjük az eredményt
      const sel = await page.evaluate(() => {
        for (const s of document.querySelectorAll('select')) {
          const o = [...s.options].find(o => /MAFC|Műegyetem/i.test(o.text) && !/MEAFC|SMAFC/i.test(o.text));
          if (o) return { id: s.id, name: s.name, value: o.value, text: o.text };
        }
        return null;
      });
      if (sel) {
        await page.selectOption(sel.id ? '#' + sel.id : `select[name="${sel.name}"]`, sel.value).catch(() => {});
        try { await page.waitForLoadState('networkidle', { timeout: 30000 }); } catch (e) {}
        await page.waitForTimeout(4000);
        fs.writeFileSync(`probe/${key}.mafc.txt`, JSON.stringify(sel) + '\n\n' + await page.innerText('body'));
        fs.writeFileSync(`probe/${key}.mafc.html`, await page.content());
      }
    } catch (e) { fs.writeFileSync(`probe/${key}.error.txt`, String(e)); }
    fs.writeFileSync(`probe/${key}.network.json`, JSON.stringify(log, null, 1));
    await page.close();
  }
  await browser.close();
})();
