const fs = require('fs');
const { chromium } = require('playwright');
const urls = {
  'tr-m': 'https://tvf.org.tr/lig/efeler-ligi',
  'fr-m': 'https://www.lnv.fr/competitions/alterna-volstar',
  'fr-n': 'https://www.lnv.fr/competitions/saforelle-volstar',
};
(async () => {
  fs.mkdirSync('out', { recursive: true });
  const b = await chromium.launch();
  const index = [];
  for (const [k, u] of Object.entries(urls)) {
    const p = await b.newPage();
    const api = [];
    p.on('response', r => { if (['xhr','fetch'].includes(r.request().resourceType())) api.push(r.url()); });
    try {
      const r = await p.goto(u, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await p.waitForTimeout(8000);
      if (k.startsWith('tr')) { try { await p.getByText('Fikstür', { exact: false }).first().click({ timeout: 8000 }); await p.waitForTimeout(8000); } catch (e) {} }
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
