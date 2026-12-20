// MAFC Kosársuli oldal építője. A titkos tartalom (sablon + adatok) a bundle.enc fájlban van titkosítva.
// Használat: KOSARSULI_PW=... node kosarsuli/build.js   (a tároló gyökeréből)
// A kosarsuli/index.html csak titkosított tartalmat tartalmaz.
const fs=require('fs'),crypto=require('crypto'),path=require('path');
const DIR=__dirname, ROOT=path.join(DIR,'..');
const ITER=600000;
const pw=process.env.KOSARSULI_PW;
if(!pw){console.log('Nincs KOSARSULI_PW, kihagyva.');process.exit(0);}

const unb=s=>Buffer.from(s,'base64');
function decrypt(buf){ // salt16|iv12|ciphertext|tag16
  const salt=buf.subarray(0,16),iv=buf.subarray(16,28),ct=buf.subarray(28,buf.length-16),tag=buf.subarray(buf.length-16);
  const key=crypto.pbkdf2Sync(pw,salt,ITER,32,'sha256');
  const d=crypto.createDecipheriv('aes-256-gcm',key,iv);d.setAuthTag(tag);
  return Buffer.concat([d.update(ct),d.final()]).toString('utf8');
}
const bundle=JSON.parse(decrypt(fs.readFileSync(path.join(DIR,'bundle.enc'))));

/* ---- az edzésrend-oldal Kosársuli-edzéseinek kiolvasása ---- */
const html=fs.readFileSync(path.join(ROOT,'edzesrend.html'),'utf8');
const dec=s=>s.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&nbsp;/g,' ').trim();
const strip=s=>dec(s.replace(/<[^>]+>/g,''));
const DAYS=['Hétfő','Kedd','Szerda','Csütörtök','Péntek'];
const updated=(html.match(/Utoljára frissítve:\s*([^<]+)</)||[,'ismeretlen'])[1].trim();
const start=html.indexOf('<h2>Hétfő</h2>');
const end=html.indexOf('<h2>Rendszeres',start);
const body=html.slice(start,end);
const parts=body.split(/<h2>([^<]+)<\/h2>/); // ['', nap, szöveg, nap, szöveg...]
const tmin=h=>{const m=h.match(/(\d{1,2}):(\d{2})/);return +m[1]*60+ +m[2]};
const web=[];
// az edzésrendben átnevezett felnőtt/egyetemi csoportok a Kosársuli-táblázat régi nevén (az összevetéshez)
const ALIAS={'MEFOB férfi (BME-MAFC)':'MEFOB Fiú','Női felnőtt (Amatőr NB I.) és BME-MAFC női (MEFOB)':'Női amatőr NB I/B'};
for(let i=1;i<parts.length;i+=2){
  const day=parts[i]; if(!DAYS.includes(day)) continue;
  for(const ch of parts[i+1].split('<div class="sess"').slice(1)){
    const sp=ch.match(/<span class="sp"[^>]*>([^<]*)<\/span>([^<]*)<\/div>/); if(!sp) continue;
    const spt=dec(sp[1]); if(!/^Kosárlabda/.test(spt)) continue;
    const tag=spt.replace(/^Kosárlabda\s*–?\s*/,'').replace(/^Kosársuli$/,'');
    const t=ch.match(/<div class="t">(\d{1,2}:\d{2})\s*[–-]\s*(\d{1,2}:\d{2})/);
    const venue=(ch.match(/<div class="meta"><b>([^<]*)<\/b>/)||[,''])[1];
    const coach=(ch.match(/Edző:\s*<b>([^<]*)<\/b>/)||[,''])[1];
    web.push({day,s:tmin(t[1]),e:tmin(t[2]),tag,group:ALIAS[dec(sp[2])]||dec(sp[2]),venue:dec(venue),coaches:dec(coach).split(',').map(x=>x.trim()).filter(Boolean).sort()});
  }
}
const sheet=bundle.data.sessions.map(s=>({day:s.day,s:s.s,e:s.e,group:s.group,venue:s.venue,coaches:[...s.coaches].sort()}));
const hm=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const disp=x=>(x.tag&&!norm(x.group).includes(norm(x.tag)))?x.group+' ('+x.tag+')':x.group;
const lab=x=>hm(x.s)+'–'+hm(x.e)+' · '+x.coaches.join(', ');
const norm=s=>s.toLowerCase().replace(/\s+/g,' ').trim();
const key=x=>[x.day,x.s,x.e,norm(x.group),norm(x.venue)].join('|');
const gkey=x=>[x.day,norm(x.group),norm(x.venue)].join('|');
const items=[];let same=0;
const wLeft=[],xLeft=[...sheet];
for(const w of web){
  const i=xLeft.findIndex(x=>key(x)===key(w));
  if(i<0){wLeft.push(w);continue;}
  const x=xLeft.splice(i,1)[0];
  if(x.coaches.join('|')!==w.coaches.join('|')) items.push({type:'coach',day:w.day,group:disp(w),venue:w.venue,web:lab(w),xlsx:lab(x)});
  else same++;
}
const w2=[];
for(const w of wLeft){
  const i=xLeft.findIndex(x=>gkey(x)===gkey(w));
  if(i<0){w2.push(w);continue;}
  const x=xLeft.splice(i,1)[0];
  items.push({type:'time',day:w.day,group:disp(w),venue:w.venue,web:lab(w),xlsx:lab(x)});
}
for(const w of w2) items.push({type:'web-only',day:w.day,group:disp(w),venue:w.venue,web:lab(w),xlsx:''});
for(const x of xLeft) items.push({type:'xlsx-only',day:x.day,group:x.group,venue:x.venue,web:'',xlsx:lab(x)});
const order={Hétfő:0,Kedd:1,Szerda:2,Csütörtök:3,Péntek:4};
items.sort((a,b)=>order[a.day]-order[b.day]||a.group.localeCompare(b.group,'hu'));
const diff={updated,webCount:web.length,xlsxCount:sheet.length,same,items};

/* ---- kihagyás, ha semmi sem változott ---- */
const sig=crypto.createHash('sha256').update(JSON.stringify(diff)+bundle.templateHash).digest('hex');
const sigFile=path.join(DIR,'state.txt');
if(fs.existsSync(sigFile)&&fs.readFileSync(sigFile,'utf8').trim()===sig&&fs.existsSync(path.join(DIR,'index.html'))&&!process.env.FORCE){
  console.log('Nincs változás, az oldal marad.');process.exit(0);
}

/* ---- oldal összeállítása és titkosítása ---- */
const page=bundle.template.replace('__DATA__',JSON.stringify(bundle.data)).replace('__DIFF__',JSON.stringify(diff));
const full='<!doctype html>\n<html lang="hu"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow"><style>:root{color-scheme:light}</style>\n'+page.replace('<meta name="claude:viewport-fit-sides" content="cover">\n','')+'\n</body></html>';
const salt=crypto.randomBytes(16),iv=crypto.randomBytes(12);
const key2=crypto.pbkdf2Sync(pw,salt,ITER,32,'sha256');
const c=crypto.createCipheriv('aes-256-gcm',key2,iv);
const ct=Buffer.concat([c.update(full,'utf8'),c.final(),c.getAuthTag()]);
const shell=fs.readFileSync(path.join(DIR,'shell.html'),'utf8')
  .replace('__SALT__',salt.toString('base64')).replace('__IV__',iv.toString('base64')).replace('__ITER__',ITER).replace('__CT__',ct.toString('base64'));
fs.writeFileSync(path.join(DIR,'index.html'),shell);
fs.writeFileSync(sigFile,sig+'\n');
console.log('Kész. Eltérés:',items.length,'· egyező:',same,'· frissítve:',updated);
