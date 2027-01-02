"""Röplabda-mérkőzések gyűjtése -> adatok.json (időpontok budapesti idő szerint)."""
import json, os, re, sys, time, datetime as dt
from zoneinfo import ZoneInfo
from bs4 import BeautifulSoup

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'adatok.json')
BP = ZoneInfo('Europe/Budapest')
SEASON = (dt.date(2026, 9, 1), dt.date(2027, 5, 31))

def stamp(d, m, y, hm, tz=BP):
    h, mi = map(int, hm.split(':'))
    return dt.datetime(int(y), int(m), int(d), h, mi, tzinfo=tz).astimezone(BP).strftime('%Y-%m-%dT%H:%M')

ALIAS = {'Volley Monza': 'Vero Volley Monza', 'Cannes AS': 'Cannes', 'Cannes RC': 'Cannes',
         'France Avenir Féminin': 'France Avenir', 'Reale Mutua Fenera Chieri': "Reale Mutua Fenera Chieri '76"}

def match(liga, when, home, away, score=None, sets='', place=''):
    home, away = (ALIAS.get(x.strip(), x.strip()) for x in (home, away))
    return {'l': liga, 't': when, 'h': home, 'v': away, 'e': score, 's': sets, 'p': place}

def txt(el):
    return ' '.join(el.get_text(' ', strip=True).split()) if el else ''

def hunvolley(html, day):
    out, liga = [], None
    for box in BeautifulSoup(html, 'lxml').select('div.moff'):
        head = box.select_one('td.vw_blue_02_cl_01')
        if head:
            n = txt(head).lower()
            liga = None
            sex = 'n' if 'női' in n else 'f' if 'férfi' in n else None
            kind = 'ex' if 'extraliga' in n else 'nb1' if re.search(r'nb ?i\b', n) else None
            if sex and kind and not re.search(r'u\d\d|kupa|utánpótlás bajnok', n):
                liga = f'hu-{kind}-{sex}'
            continue
        home, away = box.select_one('td.vw_black_cr_01'), box.select_one('td.vw_black_cl_01')
        if not (liga and home and away):
            continue
        cells = [txt(c) for c in box.select('td.vw_black_cc_01')]
        hm = next((c for c in cells if re.fullmatch(r'\d{1,2}:\d\d', c)), '00:00')
        sc = next((re.fullmatch(r'([0-3]) ?- ?([0-3])', c) for c in cells if re.fullmatch(r'[0-3] ?- ?[0-3]', c)), None)
        place = box.select_one('td.vw_black_cl_00_dot_60')
        out.append(match(liga, stamp(day.day, day.month, day.year, hm), txt(home), txt(away),
                         [int(sc[1]), int(sc[2])] if sc else None, '', txt(place)))
    return out

def poland(html, liga):
    out = []
    for g in BeautifulSoup(html, 'lxml').select('section.filterable-content[data-game-id]'):
        m = re.search(r'(\d\d)\.(\d\d)\.(\d{4}), (\d\d:\d\d)', txt(g.select_one('.game-date')))
        h, a = g.select_one('.game-team.left'), g.select_one('.game-team.right')
        if not (m and h and a):
            continue
        s = [txt(x) for x in g.select('.game-result .game-score')]
        done = len(s) == 2 and all(x.isdigit() for x in s) and max(map(int, s)) == 3
        out.append(match(liga, stamp(m[1], m[2], m[3], m[4]), txt(h), txt(a), [int(s[0]), int(s[1])] if done else None))
    return out

def germany(html, liga):
    out = []
    for tr in BeautifulSoup(html, 'lxml').select('table tr'):
        d = re.search(r'(\d\d)\.(\d\d)\.(\d{4})\s*(\d\d?:\d\d)', txt(tr.select_one('td.matchdayResults__col.-date')))
        h, a = tr.select_one('abbr.-home[title]'), tr.select_one('abbr.-visitor[title]')
        if not (d and h and a):
            continue
        r = re.fullmatch(r'([0-3]):([0-3])', txt(tr.select_one('td.-result')))
        score = [int(r[1]), int(r[2])] if r and '3' in r.groups() else None
        out.append(match(liga, stamp(d[1], d[2], d[3], d[4]), h['title'], a['title'], score))
    return out

def france(html, liga):
    s, out = BeautifulSoup(html, 'lxml'), []
    for d in s.select('span[id$="_LB_DataOra"]'):
        pre = d['id'][:-len('LB_DataOra')]
        get = lambda *n: next((txt(e) for e in (s.find(id=pre + x) for x in n) if e), '')
        h, a = get('Label2', 'LBL_HomeTeamName'), get('Label4', 'LBL_GuestTeamName')
        m = re.search(r'(\d\d)/(\d\d)/(\d{4}) - (\d\d:\d\d)', txt(d))
        if not (m and h and a):
            continue
        x, y = get('LB_SetCasa'), get('LB_SetOspiti')
        hm = get('LBL_LocalTime')
        hm = hm if re.fullmatch(r'\d\d:\d\d', hm) else m[4]
        done = x.isdigit() and y.isdigit() and max(int(x), int(y)) == 3
        out.append(match(liga, stamp(m[1], m[2], m[3], hm), h, a, [int(x), int(y)] if done else None, '', get('LB_Palasport')))
    return out

MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august',
          'september', 'october', 'november', 'december']

def italy_men(html, liga):  # volleytimes.com: dátumsorok, alattuk "• 18.00 (Local Time) | A – B 3-1 (…)"
    box = BeautifulSoup(html, 'lxml').select_one('.entry-content')
    if not box:
        return []
    for x in box.select('script, style'):
        x.decompose()
    for x in box.select('br'):
        x.replace_with('\n')
    for x in box.select('p, div, h1, h2, h3, h4, li'):
        x.append('\n')
    out, day = [], None
    for line in box.get_text().replace('\xa0', ' ').replace('•', '\n•').split('\n'):
        line = ' '.join(line.split())
        d = re.search(r'day,? (%s) (\d{1,2}),? (\d{4})' % '|'.join(MONTHS), line, re.I)
        if d:
            day = (d[2], MONTHS.index(d[1].lower()) + 1, d[3])
        m = re.match(r'• ?(\d{1,2})[.:](\d\d) \(Local Time\) ?\| ?(.+?) [–-] (.+?)(?: ([0-3]) ?- ?([0-3])(?: ?\(([^)]*)\))?)?$', line, re.I)
        if not (m and day) or 'Kioene Arena' in (m[3], m[4]):  # a forrásban elírt sor: csarnok áll csapatnév helyén
            continue
        done = m[5] is not None and '3' in (m[5], m[6])
        sets = ', '.join(f'{a}-{b}' for a, b in re.findall(r'(\d+) ?[:-] ?(\d+)', m[7] or '')) if done else ''
        out.append(match(liga, stamp(day[0], day[1], day[2], f'{m[1]}:{m[2]}'), m[3], m[4],
                         [int(m[5]), int(m[6])] if done else None, sets))
    return out

def turkey(html, liga):
    out, rows = [], BeautifulSoup(html, 'lxml').select('tr')
    for tr in rows:
        c = [txt(x) for x in tr.find_all('td', recursive=False)]
        m = c and re.fullmatch(r'(\d\d)\.(\d\d)\.(\d{4})', c[0])
        if not m or len(c) < 8 or not re.fullmatch(r'\d{1,2}:\d\d', c[1]):
            continue
        h, hs, vs, a = c[4:8]
        done = hs.isdigit() and vs.isdigit() and max(int(hs), int(vs)) == 3
        sets = ', '.join(f'{x}-{y}' for x, y in re.findall(r'\((\d+)-(\d+)\)', c[8] if len(c) > 8 else '') if (x, y) != ('0', '0')) if done else ''
        out.append(match(liga, stamp(m[1], m[2], m[3], c[1], ZoneInfo('Europe/Istanbul')), h, a,
                         [int(hs), int(vs)] if done else None, sets, c[3]))
    return out

def italy(html, liga):
    out = []
    for t in BeautifulSoup(html, 'lxml').select('table.risultati'):
        th = [txt(x) for x in t.select('thead th')]
        rows = t.select('tbody tr')
        if len(th) < 5 or len(rows) < 2 or 'A1' not in th[3]:
            continue
        d = re.fullmatch(r'(\d\d)/(\d\d)/(\d{4})', th[1])
        if not d:
            continue
        teams, scores = [], []
        for r in rows[:2]:
            a = r.select_one('a[href*="/club/"]')
            teams.append(txt(a))
            rest = [txt(c) for c in r.find_all('td')]
            nums = [x for x in rest[1:] if x.isdigit()]
            scores.append(int(nums[0]) if nums else None)
        done = None not in scores and max(scores) == 3
        hm = th[2] if re.fullmatch(r'\d\d:\d\d', th[2]) else '00:00'
        out.append(match(liga, stamp(d[1], d[2], d[3], hm), teams[0], teams[1], scores if done else None, '', th[4]))
    return out

TVF = 'https://tvf.org.tr/lig/{}?sekme=fikstur'
SOURCES = [
    ('pl-f', 'https://www.tauronliga.pl/games.html', poland),
    ('pl-n', 'https://www.tauronligakobiet.pl/games.html', poland),
    ('de-f', 'https://www.hessenschau.de/sport/ergebnisse-tabellen/volleyball-132~_current-false.html', germany),
    ('de-n', 'https://www.hessenschau.de/sport/ergebnisse-tabellen/volleyball-110~_current-false.html', germany),
    ('fr-f', 'https://lnv-web.dataproject.com/CompetitionMatches.aspx?ID=137', france),
    ('fr-n', 'https://lnv-web.dataproject.com/CompetitionMatches.aspx?ID=135', france),
    ('it-f', ('https://volleytimes.com/2026-27-superlega-credem-banca-first-leg/',
             'https://volleytimes.com/2026-27-superlega-credembanca-second-leg/'), italy_men),
    ('tr-f', TVF.format('efeler-ligi'), turkey),
    ('tr-n', TVF.format('sultanlar-ligi'), turkey),
    ('it-n', 'https://www.legavolleyfemminile.it/calendario/?serie=0&campionato=710339&stagione=2026', italy),
]

def main():
    from playwright.sync_api import sync_playwright
    old = json.load(open(OUT, encoding='utf-8')) if os.path.exists(OUT) else {'meccsek': [], 'forrasok': {}, 'hu_napok': []}
    now = dt.datetime.now(BP)
    today, iso = now.date(), now.strftime('%Y-%m-%dT%H:%M')
    by_liga = {}
    for m in old['meccsek']:
        by_liga.setdefault(m['l'], []).append(m)
    status = old.get('forrasok', {})
    debug = os.environ.get('DEBUG_DIR')
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(locale='hu-HU', timezone_id='Europe/Budapest')
        def get(url, wait):
            r = page.goto(url, wait_until='domcontentloaded', timeout=60000)
            page.wait_for_timeout(wait)
            if r and r.status >= 400:
                raise RuntimeError(f'HTTP {r.status}')
            return page.content()
        for liga, url, parse in SOURCES:
            try:
                found = []
                for i, u in enumerate((url,) if isinstance(url, str) else url):
                    html = get(u, 7000)
                    if debug:
                        open(f'{debug}/{liga}{i}.html', 'w').write(html)
                    found += parse(html, liga)
                if not found:
                    raise RuntimeError('0 mérkőzés')
                if liga == 'it-n':  # a naptároldal a lejátszott meccseket elhagyja
                    keys = {(m['h'], m['v'], m['t'][:10]) for m in found}
                    found += [m for m in by_liga.get(liga, []) if m['t'] < iso and (m['h'], m['v'], m['t'][:10]) not in keys]
                by_liga[liga] = found
                status[liga] = {'ok': True, 'ideje': iso}
            except Exception as e:
                status[liga] = {**status.get(liga, {}), 'ok': False}
                print(liga, 'HIBA', e, file=sys.stderr)
            print(liga, len(by_liga.get(liga, [])))
        # Magyar ligák: naponkénti oldal; az első futás a teljes szezont olvassa be.
        done = set(old.get('hu_napok', []))
        hu = {(m['l'], m['t'], m['h'], m['v']): m for k, v in by_liga.items() if k.startswith('hu-') for m in v}
        day, errors, t0 = SEASON[0], 0, time.time()
        while day <= SEASON[1] and errors < 5 and time.time() - t0 < 30 * 60:
            key = day.isoformat()
            if key not in done or -7 <= (day - today).days <= 30:
                try:
                    found = hunvolley(get(f'https://www.hunvolley.info/pr_a/010/200/p_200.asp?p_datum={key}', 900), day)
                    hu = {k: v for k, v in hu.items() if not v['t'].startswith(key)}
                    hu.update({(m['l'], m['t'], m['h'], m['v']): m for m in found})
                    done.add(key)
                    errors = 0
                except Exception as e:
                    errors += 1
                    print('hunvolley', key, e, file=sys.stderr)
                    time.sleep(10)
                time.sleep(1)
            day += dt.timedelta(1)
        browser.close()
    for k in [k for k in by_liga if k.startswith('hu-')]:
        del by_liga[k]
    for m in hu.values():
        by_liga.setdefault(m['l'], []).append(m)
    for k in ('hu-ex-f', 'hu-ex-n', 'hu-nb1-f', 'hu-nb1-n'):
        status[k] = {'ok': errors < 5, 'ideje': iso}
        print(k, len(by_liga.get(k, [])))
    games = sorted((m for v in by_liga.values() for m in v), key=lambda m: (m['t'], m['l'], m['h']))
    json.dump({'frissitve': iso, 'forrasok': status, 'hu_napok': sorted(done), 'meccsek': games},
              open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

if __name__ == '__main__':
    main()
