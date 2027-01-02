const fs = require('fs');
const { chromium } = require('playwright');
const urls = {
  'pl-m': 'https://www.plusliga.pl/games.html',
  'pl-n': 'https://www.tauronliga.pl/games.html',
  'pl-n2': 'https://www.ligasiatkowkikobiet.pl/games.html',
  'it-m': 'https://www.legavolley.it/calendario/',
  'it-m2': 'https://lml-web.dataproject.com/MainHome.aspx',
  'it-n': 'https://www.legavolleyfemminile.it/calendario/',
  'it-n2': 'https://lvf-web.dataproject.com/MainHome.aspx',
  'tr': 'https://tvf-web.dataproject.com/MainHome.aspx',
  'tr2': 'https://www.tvf.org.tr/',
  'de': 'https://vbl-web.dataproject.com/MainHome.aspx',
  'de-m': 'https://www.volleyball-bundesliga.de/cms/home/1_bundesliga_maenner/spielplan.xhtml',
  'de-n': 'https://www.volleyball-bundesliga.de/cms/home/1_bundesliga_frauen/spielplan.xhtml',
  'fr': 'https://lnv-web.dataproject.com/MainHome.aspx',
  'fr2': 'https://www.lnv.fr/',
  'hu': 'https://hvf-web.dataproject.com/MainHome.aspx',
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
