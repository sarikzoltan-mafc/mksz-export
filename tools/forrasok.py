#!/usr/bin/env python3
"""A MAFC Eredményfigyelő napi forráslistájának (forrasok.html, forrasok.json) elkészítése.

Az állandó címek a forrasok-alap.txt-ből jönnek; a dátumfüggő címeket (vízilabda napi
műsor, asztalitenisz heti fordulóoldalak, függő vízilabdameccsek) itt számoljuk ki.
A napi Claude-frissítés ezt az oldalt kéri le, és csak az itt linkelt címeket nyitja meg.
"""
import datetime as dt, html, json, re, sys
from zoneinfo import ZoneInfo

today = dt.datetime.now(ZoneInfo('Europe/Budapest')).date()
items = []  # (sport, felirat, url)

for line in open('forrasok-alap.txt', encoding='utf-8'):
    line = line.strip()
    if not line or line.startswith('#'):
        continue
    sport, label, url = [x.strip() for x in line.split('|', 2)]
    items.append((sport, label, url))

# Vízilabda: napi műsor 3 nappal ezelőttől 7 nap múlvaig (egy kimaradt nap így pótlódik).
for i in range(-3, 8):
    d = today + dt.timedelta(days=i)
    items.append(('vizilabda', f'Napi műsor {d.isoformat()}', f'https://www.waterpolo.hu/adatbank/musor/{d.isoformat()}'))

# Vízilabda: az oldalon függőben lévő (vagy elmúlt, de még „scheduled”) meccsek saját oldala.
try:
    page = open('index.html', encoding='utf-8').read()
    data = json.loads(re.search(r'<script id="mafc-data" type="application/json">(.*?)</script>', page, re.S).group(1))
    for m in data.get('matches', []):
        if m.get('sport') == 'vizilabda' and '/adatbank/meccs/' in (m.get('url') or '') and (
                m.get('status') == 'pending' or (m.get('status') == 'scheduled' and m.get('date', '9') <= today.isoformat())):
            items.append(('vizilabda', f'Függő mérkőzés {m["date"]}: {m["home"]} – {m["away"]}', m['url']))
except Exception as e:  # az oldal hiánya nem akadályozhatja a lista elkészítését
    print('index.html nem olvasható:', e, file=sys.stderr)

# Asztalitenisz: előző, aktuális és következő hét fordulóoldala (a hét hétfőjével).
monday = today - dt.timedelta(days=today.weekday())
for i, name in ((-1, 'előző hét'), (0, 'aktuális hét'), (1, 'következő hét')):
    w = monday + dt.timedelta(weeks=i)
    items.append(('asztalitenisz', f'Fordulók, {name} ({w.isoformat()})', f'https://csb.asztaliteniszezz.hu/fordulok?week={w.isoformat()}'))

SPORT = {'kosarlabda': 'Kosárlabda (MKOSZ)', 'vizilabda': 'Vízilabda (MVLSZ)',
         'asztalitenisz': 'Asztalitenisz (MOATSZ CSB)', 'vivas': 'Vívás (MVSZ)',
         'atletika': 'Atlétika (BAtSz)', 'tenisz': 'Tenisz (BpTSz, MTSZ)'}
out = ['<!DOCTYPE html>', '<html lang="hu"><head><meta charset="utf-8">',
       '<meta name="robots" content="noindex">',
       f'<title>MAFC Eredményfigyelő – napi forráslista {today.isoformat()}</title></head><body>',
       f'<h1>MAFC Eredményfigyelő – napi forráslista</h1><p>Készült: {today.isoformat()} (Europe/Budapest). '
       f'Összesen {len(items)} cím.</p>']
for sport in SPORT:
    rows = [(l, u) for s, l, u in items if s == sport]
    out.append(f'<h2>{SPORT[sport]} – {len(rows)} cím</h2><ol>')
    for l, u in rows:
        e = html.escape(u)
        out.append(f'<li>{html.escape(l)}: <a href="{e}">{e}</a></li>')
    out.append('</ol>')
out.append('</body></html>')
open('forrasok.html', 'w', encoding='utf-8').write('\n'.join(out) + '\n')
json.dump({'date': today.isoformat(), 'items': [{'sport': s, 'label': l, 'url': u} for s, l, u in items]},
          open('forrasok.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(f'{len(items)} cím ({today.isoformat()})')
