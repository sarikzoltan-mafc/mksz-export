#!/usr/bin/env python3
"""MAFC honlap – az oldalak összerakása közös fejléccel és lábléccel.
Futtatás a repó gyökeréből: python3 tools/honlap-build.py
A forrásrészek a mafc-honlap/src/ mappában vannak; a kész oldalak a mafc-honlap/ mappába kerülnek."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "mafc-honlap"
SRC = ROOT / "src"

import hashlib as _h, pathlib as _pl
def _ver(f):
    return _h.md5((_pl.Path(__file__).resolve().parent.parent / "mafc-honlap" / "assets" / f).read_bytes()).hexdigest()[:8]
V_CSS, V_JS = _ver("style.css"), _ver("app.js")

NAV = [("index.html", "Hírek", "home"), ("eredmenyek.html", "Eredmények", "results"), ("index.html#szakosztalyok", "Szakosztályok", "section"),
       ("edzesrend.html", "Edzésrend", "schedule"), ("#", "Történet", ("history", "adattar"), [("tortenet.html", "A MAFC története"), ("tortenet-adattar.html", "Adattár 1897–1997")]), ("#", "BME Sport", ("infra", "tsk"), [("sportinfrastruktura.html", "BME Sportinfrastruktúra"), ("bme-testneveles.html", "BME Testnevelési Központ")]), ("kozzetetelek.html", "Közzétételek", "docs"), ("alapitvany.html", "Alapítvány", "foundation"), ("1szazalek.html", "1%", "egyszazalek"),
       ("kapcsolat.html", "Kapcsolat", "contact")]


def head(title, page, desc):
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
<link rel="icon" href="assets/favicon.png">
<link rel="apple-touch-icon" href="assets/favicon.png">
<link rel="stylesheet" href="assets/fonts.css">
<link rel="stylesheet" href="assets/style.css?v={V_CSS}">
<script src="assets/app.js?v={V_JS}" defer></script>
</head>
<body data-page="{page}">
<a class="sr" href="#tartalom">Ugrás a tartalomra</a>
<header class="site-head"><div class="wrap head-row">
<a class="brand" href="index.html"><img src="assets/mafc-cimer-felirattal.png" alt="MAFC címer" width="63" height="60"><span><b>MAFC</b><small>Műegyetemi Atlétikai és Football Club · 1897</small></span></a>
<div class="head-info">
<a href="tel:+3614632541">+36 1 463-2541</a>
<a href="mailto:mafc@mafc.hu">mafc@mafc.hu</a>
<a href="https://www.facebook.com/mafcbme">Facebook</a>
<a href="https://web.archive.org/web/2026/https://www.mafc.hu" data-archiv="/">Archívum</a>
</div>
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
<li><a href="https://www.tippmixpro.hu"><img src="assets/tamogatok/tippmixpro.png" alt="TippmixPRO" class="sp-wide"></a></li>
<li><img src="assets/tamogatok/bm-sportallamtitkarsag.png" alt="Belügyminisztérium – Sportért Felelős Államtitkárság"></li>
<li><a href="https://ujbuda.hu"><img src="assets/tamogatok/ujbuda.png" alt="Újbuda"></a></li>
<li><img src="assets/tamogatok/nsmi.png" alt="Nemzeti Sportfejlesztési és Módszertani Intézet" class="sp-wide"></li>
<li><img src="assets/tamogatok/drk.png" alt="DRK"></li>
<li><a href="https://mefs.hu"><img src="assets/tamogatok/mefs.png" alt="MEFS – Magyar Egyetemi-Főiskolai Sportszövetség"></a></li>
</ul>
</div></section>
<section class="sponsors feds" aria-labelledby="szov-cim"><div class="wrap">
<h2 id="szov-cim">Szakszövetségek, amelyeknek tagjai vagyunk</h2>
<ul class="fed-row">
<li><a href="https://hunbasket.hu" title="Magyar Kosárlabdázók Országos Szövetsége"><img src="assets/szovetsegek/mkosz.png" alt="Magyar Kosárlabdázók Országos Szövetsége"></a></li>
<li><a href="https://hunvolley.hu" title="Magyar Röplabda Szövetség"><img src="assets/szovetsegek/mrsz.png" alt="Magyar Röplabda Szövetség"></a></li>
<li><a href="https://mksz.hu" title="Magyar Kézilabda Szövetség"><img src="assets/szovetsegek/mksz.png" alt="Magyar Kézilabda Szövetség"></a></li>
<li><a href="https://waterpolo.hu" title="Magyar Vízilabda Szövetség"><img src="assets/szovetsegek/mvlsz.png" alt="Magyar Vízilabda Szövetség"></a></li>
<li><a href="https://hunfencing.hu" title="Magyar Vívó Szövetség"><img src="assets/szovetsegek/mvsz-vivas.png" alt="Magyar Vívó Szövetség"></a></li>
<li><a href="https://hunswim.com" title="Magyar Úszó Szövetség"><img src="assets/szovetsegek/musz.png" alt="Magyar Úszó Szövetség"></a></li>
<li><a href="https://hunsail.hu" title="Magyar Vitorlás Szövetség"><img src="assets/szovetsegek/mvsz-vitorlas.png" alt="Magyar Vitorlás Szövetség"></a></li>
<li><a href="https://huntennis.hu" title="Magyar Tenisz Szövetség"><img src="assets/szovetsegek/mtsz.png" alt="Magyar Tenisz Szövetség"></a></li>
<li><a href="https://squash.hu" title="Magyar Fallabda (Squash) Szövetség"><img src="assets/szovetsegek/squash.png" alt="Magyar Fallabda (Squash) Szövetség"></a></li>
<li><a href="https://www.pentathlon.hu" title="Magyar Öttusa Szövetség"><img src="assets/szovetsegek/mosz.png" alt="Magyar Öttusa Szövetség"></a></li>
<li><a href="https://www.mtfsz.hu" title="Magyar Tájékozódási Futó Szövetség"><img src="assets/szovetsegek/mtfsz.png" alt="Magyar Tájékozódási Futó Szövetség"></a></li>
<li><img src="assets/szovetsegek/mssz.png" alt="Magyar Súlyemelő Szövetség" title="Magyar Súlyemelő Szövetség"></li>
<li><img src="assets/szovetsegek/moatsz.png" alt="Magyar Asztalitenisz Szövetség (MOATSZ)" title="Magyar Asztalitenisz Szövetség"></li>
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
     "A MAFC 1897 óta tartó története: korszakok, kosárlabda-bajnoki címek és kupák, Gabányi László, szakosztályok, elnökök, kiadványok."),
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

for name, title, page, desc in PAGES:
    body = (SRC / name).read_text(encoding="utf-8")
    (ROOT / name).write_text(head(title, page, desc) + body + FOOT, encoding="utf-8")
    print("kész:", name)
