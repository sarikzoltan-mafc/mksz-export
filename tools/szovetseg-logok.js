// Egyszeri: a szakszövetségek logóinak letöltése a hivatalos honlapjukról.
const fs = require("fs"), path = require("path");
const OUT = "mafc-honlap/assets/szovetsegek";
const FED = [
  ["mkosz", ["https://www.hunbasketball.hu", "https://mkosz.hu"]],
  ["mrsz", ["https://hunvolley.hu", "https://www.hunvolley.hu"]],
  ["mksz", ["https://www.keziszovetseg.hu", "https://handball.hu"]],
  ["mvlsz", ["https://waterpolo.hu", "https://www.waterpolo.hu"]],
  ["mvsz-vivas", ["https://www.hunfencing.hu", "https://hunfencing.hu"]],
  ["moatsz", ["https://www.moatsz.hu", "https://moatsz.hu"]],
  ["mssz", ["https://www.hunweightlifting.hu", "https://sulyemeles.hu", "https://www.sulyemelo.hu"]],
  ["mvsz-vitorlas", ["https://hunsail.hu", "https://www.hunsail.hu"]],
  ["musz", ["https://www.musz.hu", "https://musz.hu"]],
  ["mosz", ["https://www.pentathlon.hu", "https://hunpentathlon.hu", "https://www.otusa.hu"]],
  ["mtfsz", ["https://www.mtfsz.hu", "https://mtfsz.hu"]],
  ["mtsz", ["https://www.huntennis.hu", "https://huntennis.hu", "https://www.mtsz.hu"]],
  ["squash", ["https://www.squash.hu", "https://hunsquash.hu", "https://www.hunsquash.hu"]],
];
const UA = { "user-agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36" };
const abs = (u, base) => { try { return new URL(u.replace(/&amp;/g, "&"), base).href; } catch { return null; } };
function candidates(html, base) {
  const c = [];
  const tags = html.match(/<img\b[^>]*>/gi) || [];
  for (const t of tags) {
    const src = (t.match(/\b(?:data-src|src)=["']([^"']+)["']/i) || [])[1];
    if (src && /logo/i.test(t) && !/sponsor|partner|tamogat|footer-logo-\d/i.test(t)) c.push(abs(src, base));
  }
  for (const m of html.matchAll(/<(?:a|div|span)[^>]*class=["'][^"']*logo[^"']*["'][^>]*>[\s\S]{0,400}?<img[^>]*\bsrc=["']([^"']+)["']/gi)) c.push(abs(m[1], base));
  const svg = html.match(/<svg[^>]*class=["'][^"']*logo[\s\S]*?<\/svg>/i); if (svg) c.push("SVG:" + svg[0]);
  for (const r of [/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)/i, /<link[^>]+rel=["']apple-touch-icon[^"']*["'][^>]+href=["']([^"']+)/i, /<link[^>]+rel=["']icon["'][^>]+href=["']([^"']+)/i]) { const m = html.match(r); if (m) c.push(abs(m[1], base)); }
  return [...new Set(c.filter(Boolean))];
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const report = {};
  for (const [id, sites] of FED) {
    report[id] = { tried: [], saved: [] };
    for (const site of sites) {
      let html;
      try { const r = await fetch(site, { headers: UA, redirect: "follow", signal: AbortSignal.timeout(20000) }); report[id].tried.push(site + " " + r.status + " -> " + r.url); if (!r.ok) continue; html = await r.text(); var base = r.url; } catch (e) { report[id].tried.push(site + " ERR " + e.message); continue; }
      const cands = candidates(html, base).slice(0, 4);
      let n = 0;
      for (const u of cands) {
        try {
          let buf, ext;
          if (u.startsWith("SVG:")) { buf = Buffer.from(u.slice(4)); ext = "svg"; }
          else {
            const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(20000) }); if (!r.ok) continue;
            const ct = r.headers.get("content-type") || ""; buf = Buffer.from(await r.arrayBuffer());
            ext = /svg/.test(ct) ? "svg" : /png/.test(ct) ? "png" : /webp/.test(ct) ? "webp" : /jpe?g/.test(ct) ? "jpg" : /icon/.test(ct) ? "ico" : (u.split("?")[0].split(".").pop() || "bin").slice(0, 4);
            if (buf.length < 200) continue;
          }
          const f = `${id}-${++n}.${ext}`; fs.writeFileSync(path.join(OUT, f), buf); report[id].saved.push({ f, u: u.startsWith("SVG:") ? "inline svg" : u, bytes: buf.length });
        } catch (e) {}
      }
      if (n) break;
    }
  }
  fs.writeFileSync(path.join(OUT, "forras.json"), JSON.stringify(report, null, 1));
  console.log(JSON.stringify(report, null, 1));
})();
