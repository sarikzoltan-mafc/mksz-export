// MAFC honlap – hírek átvétele a csapatok honlapjainak hírfolyamaiból.
// Futtatás: node tools/honlap-hirek.js  →  mafc-honlap/data/hirek.json
// Ha egy forrás nem érhető el, annak korábbi hírei megmaradnak.
"use strict";
const fs = require("fs");
const path = require("path");

const OUT = path.join(__dirname, "..", "mafc-honlap", "data", "hirek.json");
const KLUB = path.join(__dirname, "..", "mafc-honlap", "data", "klub-hirek.json");
const PER_SOURCE = 10;

const FEEDS = [
  { src: "mafcbasket", url: "https://mafcbasket.hu/feed/", tag: "Kosárlabda", team: "Újbuda MAFC", sport: "kosarlabda" },
  { src: "mafcvolley", url: "https://www.mafcvolley.com/blog-feed.xml", tag: "Röplabda", team: "Röplabda", sport: "roplabda" },
  // a martos-basketball.hu üzemeltetője nem engedi az automatikus lekérést: az ő híreik kézzel kerülnek a klub-hirek.json-ba (src "martos")
  { src: "sulyemeles", url: "https://mafcsulyemeles.hu/feed/", tag: "Súlyemelés", team: "Súlyemelés", sport: "sulyemeles" },
  { src: "mafc", url: "https://www.mafc.hu/rss.xml", tag: "Klub", team: "Klub", sport: "" }
];

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", ndash: "–", mdash: "—", laquo: "«", raquo: "»", bdquo: "„", rdquo: "”", ldquo: "“" };
const decode = s => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m);
const cdata = s => (s || "").replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, "$1");
const tag = (xml, name) => { const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i")); return m ? cdata(m[1]) : ""; };
const text = html => decode(decode(html).replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

function excerpt(desc) {
  let t = text(desc)
    .replace(/\s*(Continue reading|Read more|Tovább(?: olvasom)?|Bővebben)\b.*$/i, "")
    .replace(/\s*The post .* appeared first on .*$/i, "")
    .replace(/\s*\[(…|\.\.\.)\]\s*$/, "…").trim();
  if (t.length > 200) t = t.slice(0, 200).replace(/\s+\S*$/, "") + "…";
  return t;
}
function image(item) {
  const enc = item.match(/<enclosure[^>]*url="([^"]+)"[^>]*>/i);
  if (enc && /image|\.(jpe?g|png|webp)/i.test(enc[0])) return decode(enc[1]);
  const media = item.match(/<media:(?:content|thumbnail)[^>]*url="([^"]+)"/i);
  if (media) return decode(media[1]);
  const html = decode(cdata(tag(item, "content:encoded")) + " " + cdata(tag(item, "description")));
  const img = html.match(/<img[^>]+src="([^"]+)"/i);
  return img ? img[1] : "";
}

async function pageImage(url) {
  try {
    const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (compatible; MAFC-honlap/1.0; +https://www.mafc.hu)" }, signal: AbortSignal.timeout(20000) });
    if (!r.ok) return "";
    const html = (await r.text()).slice(0, 300000);
    const meta = p => { const m = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${p}["'][^>]*content=["']([^"']+)["']`, "i")) || html.match(new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']${p}["']`, "i")); return m ? decode(m[1]) : ""; };
    // WordPress kiemelt kép (wp-post-image), ha nincs megosztási kép
    const wp = html.match(/<img[^>]*class=["'][^"']*wp-post-image[^"']*["'][^>]*>/i);
    const wpSrc = wp ? (wp[0].match(/\ssrc=["']([^"']+)["']/i) || [])[1] : "";
    let img = meta("og:image") || meta("twitter:image") || (wpSrc ? decode(wpSrc) : "");
    if (!img) {
      // első tartalmi kép a cikkben (logók, ikonok nélkül)
      const body = html.split(/<article|class=["'][^"']*entry-content/i)[1] || "";
      const m = [...body.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)].map(x => x[1]).find(u => !/logo|icon|avatar|emoji|gravatar|\.svg/i.test(u));
      img = m ? decode(m) : "";
    }
    if (!img || /logo|favicon/i.test(img)) return "";
    return new URL(img, url).href;
  } catch { return ""; }
}

async function readFeed(f) {
  const r = await fetch(f.url, { headers: { "User-Agent": "MAFC-honlap/1.0 (+https://www.mafc.hu)", Accept: "application/rss+xml, application/xml, text/xml" }, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const xml = await r.text();
  const items = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || [];
  if (!items.length) throw new Error("üres hírfolyam");
  return items.slice(0, PER_SOURCE).map(it => {
    const d = new Date(text(tag(it, "pubDate")) || text(tag(it, "dc:date")));
    const link = text(tag(it, "link")) || text(tag(it, "guid"));
    return {
      src: f.src, tag: f.tag, team: f.team, sport: f.sport,
      title: text(tag(it, "title")),
      date: isNaN(d) ? "" : d.toISOString(),
      link, excerpt: excerpt(tag(it, "description")), image: image(it)
    };
  }).filter(x => x.title && /^https?:\/\//.test(x.link) && x.date);
}

(async () => {
  let old = { items: [] };
  try { old = JSON.parse(fs.readFileSync(OUT, "utf8")); } catch {}
  const all = [], log = [];
  for (const f of FEEDS) {
    try {
      const got = await readFeed(f);
      all.push(...got);
      log.push(`${f.src}: ${got.length} hír`);
    } catch (e) {
      const kept = (old.items || []).filter(x => x.src === f.src);
      all.push(...kept);
      log.push(`${f.src}: HIBA (${e.message}) – ${kept.length} korábbi hír megtartva`);
    }
  }
  try {
    const klub = JSON.parse(fs.readFileSync(KLUB, "utf8"));
    all.push(...(klub.items || []).map(x => ({ src: "klub", tag: "Klub", team: "Klub", sport: "", excerpt: "", image: "", ...x })));
  } catch {}
  // hiányzó képek: a cikkoldal megosztási képe (og:image), a korábbi futásokból megjegyezve
  const known = new Map((old.items || []).filter(x => x.image).map(x => [x.link, x.image]));
  let looked = 0;
  const isLogo = u => /logo|favicon|icon/i.test(u || "");
  for (const x of all) if (isLogo(x.image)) x.image = "";
  const kc = {};
  for (const v of known.values()) kc[v] = (kc[v] || 0) + 1;
  for (const [k, v] of known) if (isLogo(v) || kc[v] >= 3) known.delete(k);
  const noFetch = u => /(^|\.)martos-basketball\.hu$/i.test((() => { try { return new URL(u).hostname; } catch { return ""; } })());
  for (const x of all) {
    if (x.image || noFetch(x.link)) continue;
    if (known.has(x.link)) { x.image = known.get(x.link); continue; }
    if (looked >= 25) continue;
    looked++;
    x.image = await pageImage(x.link);
  }
  log.push(`képkeresés a cikkoldalakon: ${looked}`);
  // ugyanaz a kép több hírnél = az oldal általános megosztási képe, nem a hírhez tartozik
  const cnt = {};
  all.forEach(x => { if (x.image) cnt[x.image] = (cnt[x.image] || 0) + 1; });
  all.forEach(x => { if (x.image && cnt[x.image] >= 3) x.image = ""; });
  // képek helyi másolata (a Facebook-képlinkek lejárnak, más oldalak közvetlen linkelése is törékeny)
  const IMGDIR = path.join(path.dirname(OUT), "..", "kepek", "hirek");
  fs.mkdirSync(IMGDIR, { recursive: true });
  const crypto = require("crypto");
  let saved = 0;
  for (const x of all) {
    if (!x.image || x.image.startsWith("kepek/")) continue;
    const name = crypto.createHash("sha1").update(x.image).digest("hex").slice(0, 16);
    const have = fs.readdirSync(IMGDIR).find(f => f.startsWith(name + "."));
    if (have) { x.image = "kepek/hirek/" + have; continue; }
    try {
      const r = await fetch(x.image, { headers: { "User-Agent": "Mozilla/5.0 (compatible; MAFC-honlap/1.0; +https://www.mafc.hu)" }, signal: AbortSignal.timeout(20000) });
      const ct = r.headers.get("content-type") || "";
      const buf = Buffer.from(await r.arrayBuffer());
      if (!r.ok || !/^image\//.test(ct) || buf.length < 2000 || buf.length > 3e6) throw new Error("nem kép");
      const ext = /png/.test(ct) ? "png" : /webp/.test(ct) ? "webp" : /gif/.test(ct) ? "gif" : "jpg";
      fs.writeFileSync(path.join(IMGDIR, `${name}.${ext}`), buf);
      x.image = `kepek/hirek/${name}.${ext}`; saved++;
    } catch { if (/fbcdn|fbsbx|cdninstagram/.test(x.image)) x.image = ""; }
  }
  log.push(`helyben mentett hírképek: ${saved}`);
  const seen = new Set();
  const items = all.filter(x => !seen.has(x.link) && seen.add(x.link)).sort((a, b) => b.date.localeCompare(a.date));
  // a már nem használt helyi képek törlése
  const usedImg = new Set(items.map(x => x.image).filter(Boolean).map(u => path.basename(u)));
  for (const f of fs.readdirSync(IMGDIR)) if (!usedImg.has(f)) fs.unlinkSync(path.join(IMGDIR, f));
  const changed = JSON.stringify(items) !== JSON.stringify(old.items);
  if (changed) fs.writeFileSync(OUT, JSON.stringify({ updated: new Date().toISOString(), items }, null, 1) + "\n");
  console.log(log.join("\n"));
  console.log(changed ? `Mentve: ${items.length} hír.` : "Nincs változás.");
})();
