const fs = require('fs');
const { chromium } = require('playwright');
const urls = {
  'fr-m': 'https://www.lnv.fr/competitions/alterna-volstar',
  'fr-team': 'https://www.lnv.fr/d1m/equipes/paris-180',
  'de-hs-n': 'https://www.hessenschau.de/sport/ergebnisse-tabellen/volleyball-110~_current-false.html',
  'de-hs-m': 'https://www.hessenschau.de/sport/ergebnisse-tabellen/volleyball-132~_current-false.html',
  'de-s1': 'https://www.sport1.de/daten/volleyball/bundesliga-maenner/ergebnisse',
  'it-es': 'https://www.eurosport.it/pallavolo/superlega-uomini/calendario-risultati.shtml',
  'fr-es': 'https://www.eurosport.fr/volleyball/ligue-a/calendrier-resultats.shtml',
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
      await p.waitForTimeout(9000);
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
