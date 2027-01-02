const fs = require('fs');
const { chromium } = require('playwright');
const urls = {
  'pl-m': 'https://www.tauronliga.pl/games.html',
  'pl-n': 'https://www.tauronligakobiet.pl/games.html',
  'it-n': 'https://www.legavolleyfemminile.it/calendario/',
  'it-m-vw': 'https://en.volleyballworld.com/volleyball/competitions/legavolley-superlega/schedule/',
  'tr-m': 'https://panel.volleystation.com/website2/488/tr/',
  'tr-n': 'https://panel.volleystation.com/website2/489/tr/',
  'tr-m2': 'https://tvf.org.tr/lig/efeler-ligi',
  'de-m': 'https://vbl-web.dataproject.com/CompetitionMatches.aspx?ID=191',
  'de-n': 'https://vbl-web.dataproject.com/CompetitionMatches.aspx?ID=193',
  'fr': 'https://lnv-web.dataproject.com/MainHome.aspx',
  'fr2': 'https://www.lnv.fr/accueil',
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
