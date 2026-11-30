// Felderítés: a sulyemelok.hu/adattar oldal milyen kérésekkel tölti be az adatot.
const fs = require('fs');
const { chromium } = require('playwright');
(async () => {
  fs.mkdirSync('probe', { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ locale: 'hu-HU', timezoneId: 'Europe/Budapest' });
  const log = [];
  page.on('request', r => { if (!/\.(png|jpe?g|gif|svg|woff2?|ttf|css)(\?|$)/i.test(r.url())) log.push({ t: 'req', method: r.method(), url: r.url(), post: r.postData() }); });
  page.on('response', async r => {
    const ct = r.headers()['content-type'] || '';
    if (/json|javascript|text\/plain|html/.test(ct) && !/\.(png|jpe?g|css)/.test(r.url())) {
      let body = ''; try { body = await r.text(); } catch (e) {}
      log.push({ t: 'resp', status: r.status(), ct, url: r.url(), len: body.length, body: body.slice(0, /javascript/.test(ct) && /sulyemelok/.test(r.url()) && !/wp-includes|jquery/.test(r.url()) ? 200000 : 20000) });
    }
  });
  await page.goto('https://sulyemelok.hu/adattar/', { waitUntil: 'networkidle', timeout: 90000 });
  await page.waitForTimeout(6000);
  const dom = await page.evaluate(() => ({
    selects: [...document.querySelectorAll('select')].map(s => ({ id: s.id, name: s.name, cls: s.className, options: [...s.options].map(o => [o.value, o.text]).slice(0, 400) })),
    inputs: [...document.querySelectorAll('input,button')].map(e => ({ tag: e.tagName, id: e.id, name: e.name, type: e.type, cls: e.className, text: (e.innerText || e.value || '').slice(0, 60), onclick: e.getAttribute('onclick') })),
    tabs: [...document.querySelectorAll('[data-tab],[role=tab],.tab,.tabs a,.tabs button')].map(e => ({ tag: e.tagName, id: e.id, cls: e.className, text: e.innerText.slice(0, 40), attrs: [...e.attributes].map(a => a.name + '=' + a.value) })),
    inlineScripts: [...document.querySelectorAll('script:not([src])')].map(s => s.textContent).filter(t => t.length > 50).map(t => t.slice(0, 60000)),
    scriptSrcs: [...document.querySelectorAll('script[src]')].map(s => s.src),
  }));
  fs.writeFileSync('probe/dom.json', JSON.stringify(dom, null, 1));
  fs.writeFileSync('probe/page.html', await page.content());
  // Próba: klub-szűrő MAFC-ra, ha van ilyen lista
  try {
    const r = await page.evaluate(() => {
      const out = [];
      for (const s of document.querySelectorAll('select')) {
        const o = [...s.options].find(o => /MAFC|Műegyetem/i.test(o.text) && !/MEAFC|SMAFC/i.test(o.text));
        if (o) { out.push({ id: s.id, value: o.value, text: o.text }); }
      }
      return out;
    });
    fs.writeFileSync('probe/mafc-options.json', JSON.stringify(r, null, 1));
  } catch (e) {}
  fs.writeFileSync('probe/network.json', JSON.stringify(log, null, 1));
  fs.writeFileSync('probe/text.txt', await page.innerText('body'));
  await browser.close();
})();
