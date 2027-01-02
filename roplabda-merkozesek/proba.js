const fs = require('fs');
const { chromium } = require('playwright');
const urls = {
  'vt-robots': 'https://volleytimes.com/robots.txt',
  'vt-1': 'https://volleytimes.com/2026-27-superlega-credembanca-first-leg/',
  'vt-2': 'https://volleytimes.com/2026-27-superlega-credembanca-second-leg/',
};
(async () => {
  fs.mkdirSync('out', { recursive: true });
  const b = await chromium.launch();
  const index = [];
  for (const [k, u] of Object.entries(urls)) {
    const p = await b.newPage();
    const api = [];
    p.on('response', async r => {
      if (!['xhr','fetch'].includes(r.request().resourceType())) return;
      api.push(`${r.status()} ${r.request().method()} ${r.url()} ${r.request().postData() || ''}`.slice(0, 300));
      if (/lnv\.fr\/ajax/.test(r.url())) { try { fs.appendFileSync(`out/${k}.api`, `\n### ${r.url()} ${r.request().postData()}\n` + await r.text()); } catch (e) {} }
    });
    try {
      const r = await p.goto(u, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await p.waitForTimeout(6000);
      for (const sel of ['[data-id="tab-calendar"]', 'text=Calendrier']) { try { await p.locator(sel).first().click({ timeout: 5000, force: true }); await p.waitForTimeout(6000); break; } catch (e) {} }
      const text = await p.innerText('body');
      const links = await p.$$eval('a[href]', a => a.map(x => x.innerText.trim().replace(/\s+/g,' ') + ' -> ' + x.href));
      fs.writeFileSync(`out/${k}.txt`, text);
      fs.writeFileSync(`out/${k}.html`, await p.content());
      fs.writeFileSync(`out/${k}.links`, [...new Set(links)].join('\n') + '\n--- API ---\n' + api.join('\n'));
      index.push(`${k} ${r && r.status()} ${text.length} ${p.url()}`);
    } catch (e) { index.push(`${k} HIBA ${e.message.split('\n')[0]}`); }
    await p.close();
  }
  await b.close();
  fs.writeFileSync('out/index.txt', index.join('\n') + '\n');
})();
