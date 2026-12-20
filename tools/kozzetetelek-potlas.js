// Hiányzó közzétételi dokumentumok pótlása a Mac Letöltések mappájából:
// ha a kozzetetelek.json egy file:null tételének eredeti fájlneve megvan a ~/Downloads-ban,
// bemásolja a helyére (mafc-honlap/dokumentumok/<kategória>/) és frissíti a listát.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.join(__dirname, '..', 'mafc-honlap');
const MF = path.join(ROOT, 'data', 'kozzetetelek.json');
const DL = path.join(os.homedir(), 'Downloads');
const m = JSON.parse(fs.readFileSync(MF, 'utf8'));
const safe = n => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/_+/g, '_');
let n = 0;
for (const d of m.docs) {
  if (d.file) continue;
  const base = decodeURIComponent(d.src.split('/').pop().split('?')[0]);
  const cands = [base, safe(base)].map(b => path.join(DL, b));
  const hit = cands.find(f => fs.existsSync(f));
  if (!hit) continue;
  const rel = `dokumentumok/${d.cat}/${safe(base)}`;
  fs.mkdirSync(path.join(ROOT, path.dirname(rel)), { recursive: true });
  fs.copyFileSync(hit, path.join(ROOT, rel));
  d.file = rel; d.size = fs.statSync(hit).size; n++;
  console.log('Pótolva:', rel);
}
fs.writeFileSync(MF, JSON.stringify(m, null, 1));
console.log(`${n} dokumentum pótolva.`);
