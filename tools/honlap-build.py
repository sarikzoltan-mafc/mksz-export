#!/usr/bin/env python3
"""MAFC honlap – az oldalak összerakása közös fejléccel és lábléccel.
Futtatás a repó gyökeréből: python3 tools/honlap-build.py
A forrásrészek a mafc-honlap/src/ mappában vannak; a kész oldalak a mafc-honlap/ mappába kerülnek."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "mafc-honlap"
# A honlap végleges címe. Ha a mafc.hu átáll az új oldalra, elég ezt átírni (pl. "https://www.mafc.hu/").
BASE = "https://sarikzoltan-mafc.github.io/mksz-export/mafc-honlap/"
SRC = ROOT / "src"

import hashlib as _h, pathlib as _pl
def _ver(f):
    return _h.md5((_pl.Path(__file__).resolve().parent.parent / "mafc-honlap" / "assets" / f).read_bytes()).hexdigest()[:8]
V_CSS, V_JS, V_SA = _ver("style.css"), _ver("app.js"), _ver("sport-art.js")

NAV = [("index.html", "Hírek", "home"), ("eredmenyek.html", "Eredmények", "results"), ("index.html#szakosztalyok", "Szakosztályok", "section"),
       ("edzesrend.html", "Edzésrend", "schedule"), ("#", "Történet", ("history", "hist-sport", "hist-szak", "hist-doc", "adattar"), [("tortenet.html", "A MAFC története"), ("tortenet-sportolok.html", "Híres sportolóink"), ("tortenet-szakosztalyok.html", "Szakosztályaink története"), ("tortenet-dokumentumok.html", "Dokumentumok"), ("tortenet-adattar.html", "Adattár 1897–1997")]), ("#", "BME Sport", ("infra", "tsk"), [("sportinfrastruktura.html", "BME Sportinfrastruktúra"), ("bme-testneveles.html", "BME Testnevelési Központ")]), ("kozzetetelek.html", "Közzétételek", "docs"), ("alapitvany.html", "Alapítvány", "foundation"), ("csatlakozas.html", "Csatlakozz!", "join"), ("1szazalek.html", "1%", "egyszazalek"),
       ("kapcsolat.html", "Kapcsolat", "contact")]


def head(title, page, desc, fname="index.html", body_attr="", extra_head=""):
    items = []
    for it in NAV:
        if len(it) == 4:
            h, t, pages, kids = it
            cur = " aria-current=page" if page in pages else ""
            links = "".join(f'<a href="{kh}">{kt}</a>' for kh, kt in kids)
            items.append(f'<div class="dd"><button type="button" class="dd-btn"{cur} aria-expanded="false" aria-haspopup="true">{t} <span aria-hidden="true">▾</span></button><div class="dd-menu">{links}</div></div>')
        else:
            h, t, p = it
            items.append(f'<a href="{h}"{" aria-current=page" if p == page else ""}>{t}</a>')
    nav = "\n".join(items)
    return f"""<!DOCTYPE html>
<html lang="hu">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{BASE}{"" if fname == "index.html" else fname}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="MAFC – Műegyetemi Atlétikai és Football Club">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{BASE}{"" if fname == "index.html" else fname}">
<meta property="og:image" content="{BASE}assets/mafc-cimer-nagy.png">
<meta property="og:locale" content="hu_HU">
<link rel="search" href="kereses.html">
{extra_head}<link rel="icon" href="assets/favicon.png">
<link rel="apple-touch-icon" href="assets/favicon.png">
<link rel="stylesheet" href="assets/fonts.css">
<link rel="stylesheet" href="assets/style.css?v={V_CSS}">
<script src="assets/sport-art.js?v={V_SA}" defer></script>
<script src="assets/app.js?v={V_JS}" defer></script>
</head>
<body data-page="{page}"{body_attr}>
<a class="sr" href="#tartalom">Ugrás a tartalomra</a>
<header class="site-head"><div class="wrap head-row">
<a class="brand" href="index.html"><img src="assets/mafc-cimer-felirattal.png" alt="MAFC címer" width="63" height="60"><span><b>MAFC</b><small>Műegyetemi Atlétikai és Football Club · 1897</small></span></a>
<div class="head-info">
<a href="tel:+3614632541">+36 1 463-2541</a>
<a href="mailto:mafc@mafc.hu">mafc@mafc.hu</a>
<a href="https://www.facebook.com/mafcbme">Facebook</a>
<a href="https://web.archive.org/web/2026/https://www.mafc.hu" data-archiv="/">Archívum</a>
</div>
<form class="head-search" action="kereses.html" role="search"><label class="sr" for="fejkereso">Keresés a honlapon</label><input id="fejkereso" type="search" name="q" placeholder="Keresés…" autocomplete="off"><button type="submit" aria-label="Keresés">⌕</button></form>
<a class="nav-cta" href="https://egyesuletonline.hu" target="_blank" rel="noopener">EgyesületOnline ↗</a>
<button class="nav-toggle" type="button" aria-expanded="false" aria-controls="fomenu"><span aria-hidden="true">☰</span> Menü</button>
</div>
<nav class="navbar" aria-label="Főmenü"><div class="wrap mainnav" id="fomenu">
{nav}
</div></nav>
</header>
<main id="tartalom">
"""


FOOT = """</main>
<section class="sponsors" id="tamogatok" aria-labelledby="tamogatok-cim"><div class="wrap">
<h2 id="tamogatok-cim">Támogatóink</h2>
<ul class="sponsor-row">
<li><a href="https://www.tippmixpro.hu"><img loading="lazy" decoding="async" src="assets/tamogatok/tippmixpro.png" alt="TippmixPRO" class="sp-wide"></a></li>
<li><img loading="lazy" decoding="async" src="assets/tamogatok/bm-sportallamtitkarsag.png" alt="Belügyminisztérium – Sportért Felelős Államtitkárság"></li>
<li><a href="https://ujbuda.hu"><img loading="lazy" decoding="async" src="assets/tamogatok/ujbuda.png" alt="Újbuda"></a></li>
<li><img loading="lazy" decoding="async" src="assets/tamogatok/nsmi.png" alt="Nemzeti Sportfejlesztési és Módszertani Intézet" class="sp-wide"></li>
<li><img loading="lazy" decoding="async" src="assets/tamogatok/drk.png" alt="DRK"></li>
<li><a href="https://mefs.hu"><img loading="lazy" decoding="async" src="assets/tamogatok/mefs.png" alt="MEFS – Magyar Egyetemi-Főiskolai Sportszövetség"></a></li>
</ul>
</div></section>
<section class="sponsors feds" aria-labelledby="szov-cim"><div class="wrap">
<h2 id="szov-cim">Szakszövetségek, amelyeknek tagjai vagyunk</h2>
<ul class="fed-grid">
<li><a href="https://moatsz.hu" target="_blank" rel="noopener" title="Magyar Asztalitenisz Szövetség – honlap"><span class="fed-logo"><img loading="lazy" decoding="async" src="assets/szovetsegek/moatsz.png" alt=""></span><b>Asztalitenisz</b><small>Magyar Asztalitenisz Szövetség</small></a></li>
<li><a href="https://squash.hu" target="_blank" rel="noopener" title="Magyar Fallabda (Squash) Szövetség – honlap"><span class="fed-logo"><img loading="lazy" decoding="async" src="assets/szovetsegek/squash.png" alt=""></span><b>Fallabda (squash)</b><small>Magyar Fallabda (Squash) Szövetség</small></a></li>
<li><a href="https://mksz.hu" target="_blank" rel="noopener" title="Magyar Kézilabda Szövetség – honlap"><span class="fed-logo"><img loading="lazy" decoding="async" src="assets/szovetsegek/mksz.png" alt=""></span><b>Kézilabda</b><small>Magyar Kézilabda Szövetség</small></a></li>
<li><a href="https://hunbasket.hu" target="_blank" rel="noopener" title="Magyar Kosárlabdázók Országos Szövetsége – honlap"><span class="fed-logo"><img loading="lazy" decoding="async" src="assets/szovetsegek/mkosz.png" alt=""></span><b>Kosárlabda</b><small>Magyar Kosárlabdázók Országos Szövetsége</small></a></li>
<li><a href="https://www.pentathlon.hu" target="_blank" rel="noopener" title="Magyar Öttusa Szövetség – honlap"><span class="fed-logo"><img loading="lazy" decoding="async" src="assets/szovetsegek/mosz.png" alt=""></span><b>Öttusa</b><small>Magyar Öttusa Szövetség</small></a></li>
<li><a href="https://hunvolley.hu" target="_blank" rel="noopener" title="Magyar Röplabda Szövetség – honlap"><span class="fed-logo"><img loading="lazy" decoding="async" src="assets/szovetsegek/mrsz.png" alt=""></span><b>Röplabda</b><small>Magyar Röplabda Szövetség</small></a></li>
<li><a href="https://sulyemelok.hu" target="_blank" rel="noopener" title="Magyar Súlyemelő Szövetség – honlap"><span class="fed-logo"><img loading="lazy" decoding="async" src="assets/szovetsegek/mssz.png" alt=""></span><b>Súlyemelés</b><small>Magyar Súlyemelő Szövetség</small></a></li>
<li><a href="https://www.mtfsz.hu" target="_blank" rel="noopener" title="Magyar Tájékozódási Futó Szövetség – honlap"><span class="fed-logo"><img loading="lazy" decoding="async" src="assets/szovetsegek/mtfsz.png" alt=""></span><b>Tájfutás</b><small>Magyar Tájékozódási Futó Szövetség</small></a></li>
<li><a href="https://huntennis.hu" target="_blank" rel="noopener" title="Magyar Tenisz Szövetség – honlap"><span class="fed-logo"><img loading="lazy" decoding="async" src="assets/szovetsegek/mtsz.png" alt=""></span><b>Tenisz</b><small>Magyar Tenisz Szövetség</small></a></li>
<li><a href="https://hunswim.com" target="_blank" rel="noopener" title="Magyar Úszó Szövetség – honlap"><span class="fed-logo"><img loading="lazy" decoding="async" src="assets/szovetsegek/musz.png" alt=""></span><b>Úszás</b><small>Magyar Úszó Szövetség</small></a></li>
<li><a href="https://hunsail.hu" target="_blank" rel="noopener" title="Magyar Vitorlás Szövetség – honlap"><span class="fed-logo"><img loading="lazy" decoding="async" src="assets/szovetsegek/mvsz-vitorlas.png" alt=""></span><b>Vitorlázás</b><small>Magyar Vitorlás Szövetség</small></a></li>
<li><a href="https://hunfencing.hu" target="_blank" rel="noopener" title="Magyar Vívó Szövetség – honlap"><span class="fed-logo"><img loading="lazy" decoding="async" src="assets/szovetsegek/mvsz-vivas.png" alt=""></span><b>Vívás</b><small>Magyar Vívó Szövetség</small></a></li>
<li><a href="https://waterpolo.hu" target="_blank" rel="noopener" title="Magyar Vízilabda Szövetség – honlap"><span class="fed-logo"><img loading="lazy" decoding="async" src="assets/szovetsegek/mvlsz.png" alt=""></span><b>Vízilabda</b><small>Magyar Vízilabda Szövetség</small></a></li>
</ul>
</div></section>
<footer id="kapcsolat"><div class="wrap">
<div class="fcols">
<div><span class="name">MAFC</span><span>Műegyetemi Atlétikai és Football Club</span><span>Iroda: BME Sportközpont, 1111 Budapest, Bertalan Lajos u. 4–6. (<a href="kapcsolat.html">térkép</a>)</span><span>+36 1 463-2541 · <a class="strong" href="mailto:mafc@mafc.hu">mafc@mafc.hu</a></span></div>
<div><b>Közzétételek</b><a href="kozzetetelek.html#beszamolok">Beszámolók és közhasznúsági mellékletek</a><a href="kozzetetelek.html#tao">TAO – sportfejlesztési programok</a><a href="kozzetetelek.html#alapszabaly">Alapszabály és vezetés</a><a href="#tamogatok">Támogatóink</a></div>
<div><b>Jogi információk</b><a href="kozzetetelek.html#impresszum">Impresszum</a><a href="kozzetetelek.html#adatkezeles">Adatkezelési tájékoztató</a><a class="strong" href="https://web.archive.org/web/2026/https://www.mafc.hu" data-archiv="/">Korábbi honlap (archívum) →</a></div>
</div>
<div class="legal"><span>Nyilvántartási szám: 01-02-0002122</span><span>Adószám: 19805755-1-43</span><span>© MAFC</span></div>
</div></footer>
</body>
</html>
"""

PAGES = [
    ("index.html", "MAFC – Műegyetemi Atlétikai és Football Club", "home",
     "A MAFC, a Műegyetem 1897-ben alapított sportegyesülete: hírek, eredmények, szakosztályok, edzésrend."),
    ("szakosztaly.html", "Szakosztály – MAFC", "section", "A MAFC szakosztályai: csapatok, edzésrend, eredmények, hírek."),
    ("tortenet-adattar.html", "Adattár 1897–1997 – MAFC", "adattar",
     "Névsorok és eredmények a MAFC első száz évéből: alapítók, elnökök, olimpikonok, világ- és Európa-bajnoki érmesek, válogatottak, magyar bajnokok."),
    ("tortenet.html", "A MAFC története (1897–napjainkig) – MAFC", "history",
     "A MAFC 1897 óta tartó története: korszakok, a klub nevei, elnökök, valamint híres sportolóink, szakosztályaink története és dokumentumaink."),
    ("tortenet-sportolok.html", "Híres sportolóink – olimpikonok, világbajnokok, válogatottak – MAFC", "hist-sport",
     "A MAFC olimpiai bajnokai, olimpikonjai, világbajnokai, válogatottjai és sportvezetői: több mint 80 pályakép képekkel."),
    ("tortenet-szakosztalyok.html", "Szakosztályaink története – MAFC", "hist-szak",
     "A MAFC szakosztályainak története: kosárlabda-aranykor, Gabányi László, bajnokcsapatok, női kosárlabda, röplabda és további sportágak."),
    ("tortenet-dokumentumok.html", "Dokumentumok és kiadványok – MAFC története", "hist-doc",
     "A MAFC történetének dokumentumai, jubileumi kötetei, kiadványai és forrásai."),
    ("sportinfrastruktura.html", "BME Sportinfrastruktúra – MAFC", "infra",
     "A BME Sportközpont és Sporttelep létesítményei, nyitvatartása, foglalási elérhetőségei és a MAFC edzései a BME-n."),
    ("bme-testneveles.html", "BME Testnevelési Központ – MAFC", "tsk",
     "A BME Testnevelési Központ: választható sportágak, jelentkezés a testnevelésórákra, helyszínek, kapcsolat."),
    ("1szazalek.html", "Adó 1% a MAFC-nak – MAFC", "egyszazalek",
     "Támogasd adód 1%-ával a MAFC-ot! Adószám: 19805755-1-43. Rendelkezési határidő: 2027. május 20."),
    ("kapcsolat.html", "Kapcsolat – MAFC", "contact",
     "A MAFC irodája a BME Sportközpontban: 1111 Budapest, Bertalan Lajos u. 4–6. Telefon: +36 1 463-2541, e-mail: mafc@mafc.hu. Térkép és megközelítés."),
    ("alapitvany.html", "MAFC Sportjáért Alapítvány – MAFC", "foundation",
     "A MAFC Sportjáért Alapítvány kuratóriuma és adatai: adószám 19654614-1-43, székhely 1111 Budapest, Műegyetem rakpart 3."),
    ("eredmenyek.html", "Eredmények – MAFC Eredményfigyelő – MAFC", "results",
     "A MAFC csapatainak eredményei, következő mérkőzései és tabellái – naponta frissül a szakszövetségek oldalairól."),
    ("edzesrend.html", "Edzésrend – MAFC", "schedule",
     "A MAFC szakosztályainak heti edzésrendje: naponként, sportáganként és helyszínenként szűrhetően."),
    ("kozzetetelek.html", "Klub és közzétételek – MAFC", "docs",
     "A MAFC kötelező közzétételei: beszámolók, TAO, alapszabály, impresszum, adatkezelés."),
]

PAGES.append(("csatlakozas.html", "Csatlakozz! – jelentkezés próbaedzésre – MAFC", "join",
     "Jelentkezz próbaedzésre a MAFC valamelyik szakosztályába! Gyerekeknek és felnőtteknek, kezdőknek és versenyzőknek – a jelentkezés egyenesen a szakosztályvezetőhöz kerül."))
PAGES.append(("kereses.html", "Keresés – MAFC", "search",
     "Keresés a MAFC honlapján: szakosztályok, csapatok, edzők, játékosok, hírek, történet és közzétételek."))

import re as _re, json as _json, html as _html, datetime as _dt

JSONLD = """<script type="application/ld+json">""" + _json.dumps({
    "@context": "https://schema.org", "@type": "SportsOrganization",
    "name": "Műegyetemi Atlétikai és Football Club", "alternateName": ["MAFC", "MAFC Budapest"],
    "foundingDate": "1897", "url": BASE, "logo": BASE + "assets/mafc-cimer-nagy.png",
    "email": "mafc@mafc.hu", "telephone": "+36 1 463 2541",
    "address": {"@type": "PostalAddress", "streetAddress": "Bertalan Lajos u. 4–6.", "postalCode": "1111", "addressLocality": "Budapest", "addressCountry": "HU"},
    "sameAs": ["https://www.facebook.com/mafcbme"]
}, ensure_ascii=False) + "</script>\n"

# ---------- közzétételi dokumentumok (data/kozzetetelek.json → <!--DOCS:kategória--> helyére) ----------
def _docs_html(cat):
    mf = ROOT / "data" / "kozzetetelek.json"
    if not mf.exists(): return ""
    docs = [d for d in _json.loads(mf.read_text(encoding="utf-8"))["docs"] if d["cat"] == cat]
    if not docs: return ""
    if cat == "beszamolok":  # évek szerint csökkenő sorrend (a kézzel hozzáadott tételek is a helyükre kerülnek)
        _y = lambda d: int((_re.search(r"(\d{4})", d.get("ctx") or "") or [0, 0])[1] or 0)
        docs = sorted(docs, key=lambda d: -_y(d))
    def link(d):
        t = _html.escape(d["title"])
        if d.get("file"):
            ext = d["file"].rsplit(".", 1)[-1].upper()
            kb = d.get("size", 0) / 1024
            sz = f"{kb/1024:.1f} MB".replace(".", ",") if kb >= 1024 else f"{max(1, round(kb))} kB"
            return f'<li><a href="{d["file"]}" target="_blank" rel="noopener">{t}</a> <span class="doc-meta">{ext}, {sz}</span></li>'
        return f'<li><span>{t}</span> <span class="doc-meta">kérésre: <a href="mailto:mafc@mafc.hu">mafc@mafc.hu</a></span></li>'
    def groups(items):
        out, cur, buf = [], None, []
        for d in items:
            c = d.get("ctx") or ""
            if c != cur and buf: out.append((cur, buf)); buf = []
            cur = c; buf.append(d)
        if buf: out.append((cur, buf))
        return out
    def block(items, h="h4"):
        html = ""
        for c, its in groups(items):
            hh = f"<{h} class=\"doc-h\">{_html.escape(c)}</{h}>" if c and c.lower() not in ("hibaüzenet",) else ""
            html += hh + '<ul class="doclist">' + "".join(link(d) for d in its) + "</ul>"
        return html
    if cat == "tao":
        SP = [("kézilabda", "Kézilabda"), ("kosárlabda", "Kosárlabda"), ("röplabda", "Röplabda"), ("vízilabda", "Vízilabda"), ("labdarúg", "Labdarúgás"), ("jégkorong", "Jégkorong")]
        last = {}
        for d in docs:
            c = (d.get("ctx") or "").strip()
            low = (c + " " + d["title"]).lower()
            sp = next((v for k, v in SP if k in low), None) or last.get(d["season"], "Egyéb")
            if "nonprofit" in c.lower() or " kft" in d["title"].lower(): sp += " – MAFC Sport Nonprofit Kft."
            last[d["season"]] = sp.split(" – ")[0]
            d["ctx"] = sp
            if sp.split(" – ")[0].lower() not in d["title"].lower():
                d["title"] = sp.split(" – ")[0] + ": " + d["title"]
        # azonos nevű tételek sorszámozása
        cnt = {}
        for d in docs:
            k = (d["season"], d["title"]); cnt[k] = cnt.get(k, 0) + 1
        seen = {}
        for d in docs:
            k = (d["season"], d["title"])
            if cnt[k] > 1:
                seen[k] = seen.get(k, 0) + 1; d["title"] = f'{d["title"]} ({seen[k]})'
        seasons = []
        for d in docs:
            if d["season"] not in seasons: seasons.append(d["season"])
        html = ""
        for i, sn in enumerate(seasons):
            its = [d for d in docs if d["season"] == sn]
            html += f'<details class="doc-season"{" open" if i < 2 else ""}><summary><b>{sn}</b> <span class="doc-meta">{len(its)} dokumentum</span></summary>{block(its)}</details>'
        return html
    return block(docs)

def _render_docs(body):
    def rep(m):
        h = _docs_html(m.group(1))
        arch = m.group(2)
        if not h:
            return f'<div class="doclinks"><a href="https://web.archive.org/web/2026/https://www.mafc.hu{arch}" data-archiv="{arch}">Megnyitás a régi honlap archívumában ↗</a></div>'
        return h
    return _re.sub(r"<!--DOCS:([a-z]+)\|([^>]*?)-->", rep, body)

for name, title, page, desc in PAGES:
    body = (SRC / name).read_text(encoding="utf-8")
    if name == "kozzetetelek.html": body = _render_docs(body)
    (ROOT / name).write_text(head(title, page, desc, name, extra_head=JSONLD if name == "index.html" else "") + body + FOOT, encoding="utf-8")
    print("kész:", name)

# ---------- szakosztályonként saját oldal (Google: rendes cím, leírás, tartalom JS nélkül is) ----------
_app = (ROOT / "assets" / "app.js").read_text(encoding="utf-8")
_a = _app.index("const SZ = {"); _b = _app.index("\n};", _a)
_szsrc = _app[_a:_b]
_heads = list(_re.finditer(r'^  (\w+): \{ n: "([^"]+)"', _szsrc, _re.M))
SZAK = []
for i, m in enumerate(_heads):
    seg = _szsrc[m.start(): _heads[i + 1].start() if i + 1 < len(_heads) else len(_szsrc)]
    lede = _re.search(r'"?lede"?:\s*"((?:[^"\\]|\\.)*)"', seg)
    teams = _re.search(r'csapatok: \[(.*?)\]\],', seg)
    tnames = _re.findall(r'\["([^"]+)"', teams.group(1)) if teams else []
    SZAK.append((m.group(1), m.group(2), _json.loads('"' + lede.group(1) + '"') if lede else "", tnames))
_sztpl = (SRC / "szakosztaly.html").read_text(encoding="utf-8")
for key, n, lede, tnames in SZAK:
    nl = n[0].lower() + n[1:]
    title = f"{n} szakosztály – MAFC"
    desc = lede or f"A Műegyetemi Atlétikai és Football Club (MAFC) {nl} szakosztálya: csapatok, edzésrend, eredmények, kapcsolat."
    if tnames and not lede: desc = desc.rstrip(".") + ". Csapataink: " + ", ".join(tnames[:6]) + "."
    desc = desc[:300]
    body = _sztpl.replace('<span id="sz-crumb">Szakosztály</span>', f'<span id="sz-crumb">{_html.escape(n)}</span>') \
                 .replace('<h1 id="sz-title">Szakosztály</h1>', f'<h1 id="sz-title">{_html.escape(n)}</h1>') \
                 .replace('<p id="sz-lede"></p>', f'<p id="sz-lede">{_html.escape(lede or f"A Műegyetemi Atlétikai és Football Club {nl} szakosztálya.")}</p>')
    fn = f"szakosztaly-{key}.html"
    (ROOT / fn).write_text(head(_html.escape(title), "section", _html.escape(desc, quote=True), fn, body_attr=f' data-sz="{key}"') + body + FOOT, encoding="utf-8")
print("kész:", len(SZAK), "szakosztályoldal")

# ---------- sitemap.xml, robots.txt ----------
_today = _dt.date.today().isoformat()
_urls = [("", "1.0", "daily")] + [(f, "0.7", "weekly") for f, *_ in PAGES if f not in ("index.html", "szakosztaly.html", "kereses.html")] \
        + [(f"szakosztaly-{k}.html", "0.8", "weekly") for k, *_ in SZAK]
(ROOT / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    "".join(f"<url><loc>{BASE}{u}</loc><lastmod>{_today}</lastmod><changefreq>{c}</changefreq><priority>{p}</priority></url>\n" for u, p, c in _urls) + "</urlset>\n", encoding="utf-8")
(ROOT / "robots.txt").write_text(f"User-agent: *\nAllow: /\nDisallow: /src/\nSitemap: {BASE}sitemap.xml\n", encoding="utf-8")
print("kész: sitemap.xml,", len(_urls), "cím")

# ---------- keresőindex az oldalak szövegéből ----------
def _txt(h):
    h = _re.sub(r"<(script|style)[\s\S]*?</\1>", " ", h)
    return _re.sub(r"\s+", " ", _html.unescape(_re.sub(r"<[^>]+>", " ", h))).strip()
IDX = []
for fname, title, page, desc in PAGES:
    if fname in ("szakosztaly.html", "kereses.html"): continue
    src = (SRC / fname).read_text(encoding="utf-8")
    if fname == "kozzetetelek.html": src = _render_docs(src)
    ptitle = title.replace(" – MAFC", "")
    IDX.append({"t": ptitle, "u": fname, "d": _html.unescape(desc), "x": ""})
    # fejezetek: id-vel ellátott section / h2 / h3
    parts = _re.split(r'(?=<(?:section|h2|h3|div)[^>]*\bid="[^"]+")', src)
    for part in parts:
        m = _re.match(r'<(section|h2|h3|div)[^>]*\bid="([^"]+)"', part)
        if not m: continue
        hm = _re.search(r"<h[1-4][^>]*>([\s\S]*?)</h[1-4]>", part)
        if not hm: continue
        txt = _txt(part)
        if len(txt) < 40: continue
        IDX.append({"t": _txt(hm.group(1)), "u": f"{fname}#{m.group(2)}", "d": ptitle, "x": txt[:6000]})
(ROOT / "data" / "kereses-oldalak.json").write_text(_json.dumps(IDX, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print("kész: keresőindex,", len(IDX), "tétel")
