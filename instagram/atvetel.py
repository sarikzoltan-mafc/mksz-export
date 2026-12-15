#!/usr/bin/env python3
"""MAFC Facebook -> Instagram átvétel.

A MAFC Facebook-oldal (facebook.com/mafcbme) új posztjait kiteszi a MAFC Instagram-fiókra.

Parancsok:
  ellenoriz   – megnézi, jó-e a token, megvan-e az összekötött Instagram-fiók
  elokeszit   – beolvassa az új FB-posztokat, elkészíti a képeket (kepek/), sorba teszi őket
  kozzetesz   – a sorban lévő posztokat kiteszi Instagramra

Két lépés kell, mert az Instagram egy nyilvános URL-ről tölti le a képet: az elkészült képeket
a GitHub-folyamat előbb feltölti a repóba, és csak utána kéri a közzétételt.

Környezeti változók:
  META_TOKEN      Facebook-oldal hozzáférési token (kötelező; GitHub secret)
  FB_PAGE         oldal azonosító (alapból "me", ami oldal-tokennel maga az oldal)
  IG_USER_ID      Instagram üzleti fiók azonosító (nem kötelező, az oldalból kiolvassa)
  GRAPH_VERSION   Graph API verzió (alapból v23.0)
  KEP_ALAP_URL    a kepek/ mappa nyilvános címe
  MAX_PER_FUTAS   egy futás alatt legfeljebb ennyi új poszt (alapból 3)
  KEZDET          ISO dátum; ennél régebbi posztokat nem visz át (első futáskor alapból: most)
  SZARAZ          ha "1", semmit nem tesz ki Instagramra, csak naplóz
"""
import datetime as dt
import io
import json
import os
import re
import sys
import textwrap
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

MAPPA = Path(__file__).resolve().parent
KEPEK = MAPPA / "kepek"
ALLAPOT = MAPPA / "allapot.json"
NAPLO = MAPPA / "naplo.txt"
BETU_VASTAG = MAPPA / "betuk" / "DejaVuSans-Bold.ttf"
BETU_NORMAL = MAPPA / "betuk" / "DejaVuSans.ttf"

TOKEN = os.environ.get("META_TOKEN", "").strip()
FB_PAGE = os.environ.get("FB_PAGE", "").strip() or "me"
IG_USER_ID = os.environ.get("IG_USER_ID", "").strip()
GRAPH = "https://graph.facebook.com/" + (os.environ.get("GRAPH_VERSION", "").strip() or "v23.0")
KEP_ALAP_URL = (os.environ.get("KEP_ALAP_URL", "").strip()
                or "https://raw.githubusercontent.com/sarikzoltan-mafc/mksz-export/main/instagram/kepek/")
MAX_PER_FUTAS = int(os.environ.get("MAX_PER_FUTAS", "") or 3)
SZARAZ = os.environ.get("SZARAZ", "") == "1"
MAX_HIBA = 3
KEP_MEGORZES_NAP = 14

# Arculat (a generált képekhez)
SOTET = (11, 42, 91)       # sötétkék háttér
KOZEP = (24, 74, 140)
VILAGOS = (120, 180, 240)  # kiemelő szín
FEHER = (255, 255, 255)
HALVANY = (205, 220, 240)

HONAPOK = ["január", "február", "március", "április", "május", "június", "július",
           "augusztus", "szeptember", "október", "november", "december"]

try:
    from zoneinfo import ZoneInfo
    BP = ZoneInfo("Europe/Budapest")
except Exception:  # pragma: no cover
    BP = dt.timezone(dt.timedelta(hours=1))


# ---------------------------------------------------------------- segédek

def most():
    return dt.datetime.now(dt.timezone.utc)


def naplo(szoveg):
    sor = f"{dt.datetime.now(BP):%Y-%m-%d %H:%M} {szoveg}"
    print(sor)
    regi = NAPLO.read_text(encoding="utf-8").splitlines() if NAPLO.exists() else []
    regi.append(sor)
    NAPLO.write_text("\n".join(regi[-400:]) + "\n", encoding="utf-8")


def allapot_be():
    if ALLAPOT.exists():
        a = json.loads(ALLAPOT.read_text(encoding="utf-8"))
    else:
        a = {}
    a.setdefault("kezdet", None)
    a.setdefault("kesz", {})
    a.setdefault("hibak", {})
    a.setdefault("sor", [])
    return a


def allapot_ki(a):
    ALLAPOT.write_text(json.dumps(a, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def ido(s):
    """Facebook időbélyeg (2026-12-15T10:00:00+0000) -> datetime."""
    s = s.replace("Z", "+00:00")
    if re.search(r"[+-]\d{4}$", s):
        s = s[:-2] + ":" + s[-2:]
    return dt.datetime.fromisoformat(s)


class GraphHiba(Exception):
    pass


def graph(ut, params=None, post=False, probalkozas=3):
    params = dict(params or {})
    params["access_token"] = TOKEN
    url = ut if ut.startswith("http") else f"{GRAPH}/{ut.lstrip('/')}"
    adat = urllib.parse.urlencode(params).encode()
    for i in range(probalkozas):
        try:
            if post:
                req = urllib.request.Request(url, data=adat, method="POST")
            else:
                req = urllib.request.Request(url + ("&" if "?" in url else "?") + adat.decode())
            with urllib.request.urlopen(req, timeout=60) as v:
                return json.loads(v.read().decode())
        except urllib.error.HTTPError as e:
            torzs = e.read().decode(errors="replace")
            try:
                hiba = json.loads(torzs).get("error", {})
            except ValueError:
                hiba = {"message": torzs[:300]}
            atmeneti = hiba.get("is_transient") or e.code >= 500
            if atmeneti and i < probalkozas - 1:
                time.sleep(5 * (i + 1))
                continue
            uzenet = hiba.get("error_user_msg") or hiba.get("message") or torzs[:300]
            raise GraphHiba(f"{e.code} {uzenet} (kód {hiba.get('code')}/{hiba.get('error_subcode')})")
        except urllib.error.URLError as e:
            if i < probalkozas - 1:
                time.sleep(5 * (i + 1))
                continue
            raise GraphHiba(str(e))


def letolt(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (MAFC Instagram atvetel)"})
    with urllib.request.urlopen(req, timeout=60) as v:
        return v.read()


def ig_fiok():
    global IG_USER_ID
    if IG_USER_ID:
        return IG_USER_ID
    r = graph(FB_PAGE, {"fields": "id,name,instagram_business_account"})
    ig = (r.get("instagram_business_account") or {}).get("id")
    if not ig:
        raise GraphHiba(f"A(z) „{r.get('name')}” Facebook-oldalhoz nincs összekötött Instagram "
                        "üzleti/alkotói fiók. Kösd össze a Meta Fiókközpontban.")
    IG_USER_ID = ig
    return ig


# ---------------------------------------------------------------- képek

def _pil():
    from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps
    return Image, ImageDraw, ImageFilter, ImageFont, ImageOps


def kep_normalizal(nyers, cel_arany=None):
    """JPEG-et készít, ami belefér az Instagram 4:5 … 1,91:1 képarányába.
    cel_arany megadásakor (pl. 0.8) pontosan arra az arányra párnáz (körhintához)."""
    Image, _, ImageFilter, _, ImageOps = _pil()
    k = Image.open(io.BytesIO(nyers))
    k = ImageOps.exif_transpose(k).convert("RGB")
    w, h = k.size
    arany = w / h
    if cel_arany is None:
        if 0.8 <= arany <= 1.91:
            cel_arany = arany
        else:
            cel_arany = 0.8 if arany < 0.8 else 1.91
    szel = 1080
    mag = round(szel / cel_arany)
    if abs(arany - cel_arany) < 0.01:
        ki = k.resize((szel, mag), Image.LANCZOS)
    else:
        # elmosott, sötétített háttér + középre a teljes kép
        hatter = ImageOps.fit(k, (szel // 4, mag // 4), Image.BILINEAR)
        hatter = hatter.filter(ImageFilter.GaussianBlur(12)).resize((szel, mag), Image.BILINEAR)
        hatter = Image.blend(hatter, Image.new("RGB", hatter.size, SOTET), 0.45)
        meret = min(szel / w, mag / h)
        kicsi = k.resize((max(1, round(w * meret)), max(1, round(h * meret))), Image.LANCZOS)
        hatter.paste(kicsi, ((szel - kicsi.width) // 2, (mag - kicsi.height) // 2))
        ki = hatter
    buf = io.BytesIO()
    ki.save(buf, "JPEG", quality=90)
    return buf.getvalue()


_NEM_RAJZOLHATO = re.compile(
    "[\U0001F000-\U0001FAFF\U00002600-\U000027BF\U0000FE00-\U0000FE0F\U0000200D\U00002B00-\U00002BFF"
    "\U0001F1E6-\U0001F1FF\U000E0000-\U000E007F]")


def kartya_szoveg(s):
    s = re.sub(r"https?://\S+", "", s or "")
    s = re.sub(r"#\w+", "", s)
    s = _NEM_RAJZOLHATO.sub("", s)
    s = re.sub(r"[ \t]+", " ", s)
    s = re.sub(r"\n\s*\n+", "\n\n", s)
    return s.strip()


def _tordel(rajz, szoveg, betu, szel):
    sorok = []
    for bekezdes in szoveg.split("\n"):
        szavak = bekezdes.split()
        if not szavak:
            sorok.append("")
            continue
        akt = ""
        for szo in szavak:
            proba = (akt + " " + szo).strip()
            if rajz.textlength(proba, font=betu) <= szel:
                akt = proba
            else:
                if akt:
                    sorok.append(akt)
                while rajz.textlength(szo, font=betu) > szel:  # nagyon hosszú szó
                    for v in range(len(szo), 0, -1):
                        if rajz.textlength(szo[:v] + "-", font=betu) <= szel:
                            sorok.append(szo[:v] + "-")
                            szo = szo[v:]
                            break
                akt = szo
        sorok.append(akt)
    return sorok


def magyar_datum(d):
    d = d.astimezone(BP)
    return f"{d.year}. {HONAPOK[d.month - 1]} {d.day}."


def kartya(cim, torzs, datum):
    """1080×1350-es MAFC-arculatú kép szöveges hírhez."""
    Image, ImageDraw, _, ImageFont, _ = _pil()
    W, H, M = 1080, 1350, 84
    k = Image.new("RGB", (W, H), SOTET)
    r = ImageDraw.Draw(k)
    # finom átmenet
    for y in range(H):
        t = y / H
        szin = tuple(round(SOTET[i] * (1 - t) + KOZEP[i] * t * 0.55 + SOTET[i] * t * 0.45) for i in range(3))
        r.line([(0, y), (W, y)], fill=szin)
    # fejléc
    r.rectangle([0, 0, W, 14], fill=VILAGOS)
    fej = ImageFont.truetype(str(BETU_VASTAG), 72)
    r.text((M, 70), "MAFC", font=fej, fill=FEHER)
    al = ImageFont.truetype(str(BETU_NORMAL), 26)
    r.text((M, 160), "Műegyetemi Atlétikai és Football Club", font=al, fill=HALVANY)
    r.rectangle([M, 214, M + 120, 222], fill=VILAGOS)

    # cím: a legnagyobb betűméret, ami kifér
    felso, also = 290, H - 190
    cim = cim.strip() or "MAFC hírek"
    for meret in (76, 68, 60, 54, 48, 42):
        cb = ImageFont.truetype(str(BETU_VASTAG), meret)
        csorok = _tordel(r, cim, cb, W - 2 * M)
        if len(csorok) * meret * 1.22 <= (also - felso) * 0.62:
            break
    else:
        maxs = int((also - felso) * 0.62 // (meret * 1.22))
        csorok = csorok[:maxs]
        csorok[-1] = csorok[-1].rstrip(" .,") + "…"
    y = felso
    for s in csorok:
        r.text((M, y), s, font=cb, fill=FEHER)
        y += round(meret * 1.22)

    # törzsszöveg-részlet
    torzs = torzs.strip()
    if torzs:
        y += 34
        tb = ImageFont.truetype(str(BETU_NORMAL), 34)
        tsorok = _tordel(r, torzs, tb, W - 2 * M)
        hely = int((also - y) // (34 * 1.4))
        if hely > 0:
            if len(tsorok) > hely:
                tsorok = tsorok[:hely]
                tsorok[-1] = tsorok[-1].rstrip(" .,") + " …"
            for s in tsorok:
                r.text((M, y), s, font=tb, fill=HALVANY)
                y += round(34 * 1.4)

    # lábléc
    r.line([(M, H - 150), (W - M, H - 150)], fill=KOZEP, width=2)
    lb = ImageFont.truetype(str(BETU_NORMAL), 30)
    r.text((M, H - 118), datum, font=lb, fill=HALVANY)
    jobb = "facebook.com/mafcbme"
    r.text((W - M - r.textlength(jobb, font=lb), H - 118), jobb, font=lb, fill=HALVANY)

    buf = io.BytesIO()
    k.save(buf, "JPEG", quality=92)
    return buf.getvalue()


def cim_es_torzs(szoveg):
    """Az első mondat/sor lesz a cím, a maradék a törzs."""
    s = kartya_szoveg(szoveg)
    if not s:
        return "", ""
    elso_sor, _, maradek = s.partition("\n")
    if len(elso_sor) <= 140:
        return elso_sor.strip(), maradek.strip()
    m = re.match(r"(.{20,140}?[.!?])\s+(.*)", elso_sor, re.S)
    if m:
        return m.group(1), (m.group(2) + "\n" + maradek).strip()
    vag = elso_sor[:120].rsplit(" ", 1)[0]
    return vag + "…", s


# ---------------------------------------------------------------- FB poszt -> Instagram tétel

def _elemek(poszt):
    """A poszt mellékletei egyszerű listában: [{'tipus','kep','video_id','szeles','url','cim','leiras'}]."""
    ki = []
    for att in (poszt.get("attachments") or {}).get("data", []):
        subs = (att.get("subattachments") or {}).get("data") or [att]
        for s in subs:
            media = s.get("media") or {}
            kep = (media.get("image") or {})
            tipus = (s.get("media_type") or s.get("type") or "").lower()
            ki.append({
                "tipus": "video" if "video" in tipus else ("link" if tipus in ("share", "link") else "kep"),
                "kep": kep.get("src"),
                "szeles": kep.get("width") or 0,
                "video_forras": media.get("source"),
                "video_id": (s.get("target") or {}).get("id") if "video" in tipus else None,
                "url": s.get("url") or att.get("url"),
                "cim": att.get("title") or s.get("title") or "",
                "leiras": att.get("description") or s.get("description") or "",
            })
    return ki


def felirat(poszt, elemek):
    szoveg = (poszt.get("message") or "").strip()
    link = next((e for e in elemek if e["tipus"] == "link"), None)
    if not szoveg and elemek:
        e = elemek[0]
        szoveg = "\n\n".join(x for x in (e["cim"], e["leiras"]) if x).strip()
    if link and link.get("url"):
        szoveg += "\n\n🔗 A teljes cikk linkje a MAFC Facebook-oldalán: facebook.com/mafcbme"
    # Instagram: max 2200 karakter, max 30 hashtag
    db = 0

    def hashtag(m):
        nonlocal db
        db += 1
        return m.group(0) if db <= 30 else m.group(0)[1:]
    szoveg = re.sub(r"#\w+", hashtag, szoveg)
    if len(szoveg) > 2200:
        szoveg = szoveg[:2190].rsplit(" ", 1)[0] + " …"
    return szoveg.strip()


def tetel_keszit(poszt):
    pid = poszt["id"]
    letrehozva = ido(poszt["created_time"])
    elemek = _elemek(poszt)
    cap = felirat(poszt, elemek)
    fajl_elotag = pid.replace("_", "-")
    tetel = {"post_id": pid, "letrehozva": poszt["created_time"], "permalink": poszt.get("permalink_url"),
             "felirat": cap, "fajta": "kep", "fajlok": [], "tartalek_fajl": None, "video_url": None}

    kepes = [e for e in elemek if e["tipus"] == "kep" and e["kep"]]
    videok = [e for e in elemek if e["tipus"] == "video"]
    link = next((e for e in elemek if e["tipus"] == "link"), None)

    def ment(nyers, n, arany=None):
        nev = f"{fajl_elotag}-{n}.jpg"
        (KEPEK / nev).write_bytes(kep_normalizal(nyers, arany) if arany != "kartya" else nyers)
        return nev

    def kartya_fajl(n):
        szoveg = poszt.get("message") or ""
        if link and (link["cim"] or link["leiras"]):
            cim, torzs = kartya_szoveg(link["cim"]), kartya_szoveg(link["leiras"] or szoveg)
            if not cim:
                cim, torzs = cim_es_torzs(szoveg)
        else:
            cim, torzs = cim_es_torzs(szoveg)
        return ment(kartya(cim, torzs, magyar_datum(letrehozva)), n, "kartya")

    # 1) egyetlen videó -> Reels (a borítóképet tartaléknak elmentjük)
    if len(videok) == 1 and not kepes:
        v = videok[0]
        forras = v["video_forras"]
        if not forras and v["video_id"]:
            try:
                forras = graph(v["video_id"], {"fields": "source"}).get("source")
            except GraphHiba as e:
                naplo(f"  videó forrása nem olvasható ({e}); képként megy")
        if v["kep"]:
            tetel["tartalek_fajl"] = ment(letolt(v["kep"]), 0)
        else:
            tetel["tartalek_fajl"] = kartya_fajl(0)
        if forras:
            tetel["fajta"] = "reels"
            tetel["video_url"] = forras
        else:
            tetel["fajlok"] = [tetel["tartalek_fajl"]]
        return tetel

    # 2) képek (albumnál körhinta, max 10); videó-albumban a videók borítóképe is mehet
    kepek = kepes + [e for e in videok if e["kep"]]
    if len(kepek) > 1:
        tetel["fajta"] = "korhinta"
        for n, e in enumerate(kepek[:10], 1):
            tetel["fajlok"].append(ment(letolt(e["kep"]), n, 0.8))
        return tetel
    if len(kepek) == 1:
        tetel["fajlok"] = [ment(letolt(kepek[0]["kep"]), 1)]
        return tetel

    # 3) linkes poszt: ha az előnézeti kép elég nagy, azt használjuk, különben generált kép
    if link and link["kep"] and link["szeles"] >= 600:
        tetel["fajlok"] = [ment(letolt(link["kep"]), 1)]
        return tetel

    # 4) csak szöveg (vagy apró linkkép) -> generált MAFC-kép
    tetel["fajlok"] = [kartya_fajl(1)]
    return tetel


# ---------------------------------------------------------------- Instagram közzététel

def _var_kesz(konteiner, max_mp):
    hatar = time.time() + max_mp
    while True:
        r = graph(konteiner, {"fields": "status_code,status"})
        kod = r.get("status_code")
        if kod in ("FINISHED", "PUBLISHED"):
            return
        if kod in ("ERROR", "EXPIRED"):
            raise GraphHiba(f"Instagram feldolgozási hiba: {r.get('status')}")
        if time.time() > hatar:
            raise GraphHiba("Instagram feldolgozás időtúllépés")
        time.sleep(5)


def ig_kozzetesz(tetel):
    ig = ig_fiok()
    url = lambda f: KEP_ALAP_URL + urllib.parse.quote(f)
    if tetel["fajta"] == "reels":
        k = graph(f"{ig}/media", {"media_type": "REELS", "video_url": tetel["video_url"],
                                  "caption": tetel["felirat"], "share_to_feed": "true"}, post=True)["id"]
        _var_kesz(k, 600)
    elif tetel["fajta"] == "korhinta":
        gyerekek = []
        for f in tetel["fajlok"]:
            g = graph(f"{ig}/media", {"image_url": url(f), "is_carousel_item": "true"}, post=True)["id"]
            _var_kesz(g, 120)
            gyerekek.append(g)
        k = graph(f"{ig}/media", {"media_type": "CAROUSEL", "children": ",".join(gyerekek),
                                  "caption": tetel["felirat"]}, post=True)["id"]
        _var_kesz(k, 180)
    else:
        k = graph(f"{ig}/media", {"image_url": url(tetel["fajlok"][0]), "caption": tetel["felirat"]},
                  post=True)["id"]
        _var_kesz(k, 120)
    return graph(f"{ig}/media_publish", {"creation_id": k}, post=True)["id"]


# ---------------------------------------------------------------- parancsok

MEZOK = ("id,created_time,message,permalink_url,status_type,"
         "attachments{type,media_type,media,url,title,description,target,"
         "subattachments.limit(20){type,media_type,media,url,target}}")


def cmd_ellenoriz():
    oldal = graph(FB_PAGE, {"fields": "id,name,instagram_business_account{id,username,name}"})
    print(f"Facebook-oldal: {oldal.get('name')} (id {oldal.get('id')})")
    ig = oldal.get("instagram_business_account")
    if not ig and not IG_USER_ID:
        print("HIBA: nincs összekötött Instagram üzleti/alkotói fiók.")
        return 1
    igid = IG_USER_ID or ig["id"]
    if ig:
        print(f"Instagram-fiók: @{ig.get('username')} (id {ig['id']})")
    posztok = graph(f"{FB_PAGE}/posts", {"fields": "id,created_time", "limit": 3}).get("data", [])
    print(f"Legutóbbi FB-posztok olvashatók: {len(posztok)} db")
    try:
        k = graph(f"{igid}/content_publishing_limit", {"fields": "quota_usage,config"}).get("data", [{}])[0]
        print(f"Instagram-közzétételi keret: {k.get('quota_usage')} / {(k.get('config') or {}).get('quota_total')} (24 óra)")
    except GraphHiba as e:
        print(f"HIBA: a közzétételi keret nem olvasható – hiányzik az instagram_content_publish jog? ({e})")
        return 1
    print("Minden rendben, az átvétel működhet.")
    return 0


def cmd_elokeszit():
    a = allapot_be()
    if not a["kezdet"]:
        a["kezdet"] = os.environ.get("KEZDET", "").strip() or most().isoformat(timespec="seconds")
        naplo(f"Első futás: a {a['kezdet']} után megjelenő FB-posztok mennek át Instagramra.")
    kezdet = dt.datetime.fromisoformat(a["kezdet"])
    if kezdet.tzinfo is None:
        kezdet = kezdet.replace(tzinfo=dt.timezone.utc)

    r = graph(f"{FB_PAGE}/posts", {"fields": MEZOK, "limit": 25})
    sorban = {t["post_id"] for t in a["sor"]}
    ujak = [p for p in r.get("data", [])
            if ido(p["created_time"]) > kezdet and p["id"] not in a["kesz"] and p["id"] not in sorban
            and a["hibak"].get(p["id"], 0) < MAX_HIBA]
    ujak.sort(key=lambda p: p["created_time"])
    hely = max(0, MAX_PER_FUTAS - len(a["sor"]))
    for p in ujak[:hely]:
        try:
            t = tetel_keszit(p)
        except Exception as e:  # egy rossz poszt ne állítsa meg a többit
            a["hibak"][p["id"]] = a["hibak"].get(p["id"], 0) + 1
            naplo(f"HIBA előkészítés {p['id']}: {e}")
            continue
        a["sor"].append(t)
        naplo(f"Sorba téve: {p['id']} ({t['fajta']}, {len(t['fajlok']) or 1} elem) – "
              f"{(t['felirat'][:60] or '(szöveg nélkül)').replace(chr(10), ' ')}")
    if len(ujak) > hely:
        naplo(f"{len(ujak) - hely} további új poszt a következő futásra marad.")
    allapot_ki(a)
    return 0


def cmd_kozzetesz():
    a = allapot_be()
    marad = []
    for t in a["sor"]:
        pid = t["post_id"]
        if SZARAZ:
            naplo(f"[száraz futás] kitenném: {pid} ({t['fajta']})")
            marad.append(t)
            continue
        try:
            try:
                mid = ig_kozzetesz(t)
            except GraphHiba as e:
                if t["fajta"] == "reels" and t.get("tartalek_fajl"):
                    naplo(f"  Reels nem sikerült ({e}); borítóképpel próbálom")
                    t = dict(t, fajta="kep", fajlok=[t["tartalek_fajl"]])
                    mid = ig_kozzetesz(t)
                else:
                    raise
            a["kesz"][pid] = {"ig_media_id": mid, "ido": most().isoformat(timespec="seconds"),
                              "fajlok": t["fajlok"] + ([t["tartalek_fajl"]] if t.get("tartalek_fajl") else [])}
            a["hibak"].pop(pid, None)
            naplo(f"Kitéve Instagramra: {pid} -> {mid}")
        except Exception as e:
            n = a["hibak"].get(pid, 0) + 1
            a["hibak"][pid] = n
            if n >= MAX_HIBA:
                naplo(f"HIBA {pid}: {e} – {n}. próbálkozás, kihagyom.")
            else:
                naplo(f"HIBA {pid}: {e} – később újra próbálom ({n}/{MAX_HIBA}).")
                marad.append(t)
    a["sor"] = marad

    # régi képek törlése (az Instagram már a saját példányát tárolja)
    hatar = most() - dt.timedelta(days=KEP_MEGORZES_NAP)
    for pid, k in a["kesz"].items():
        if k.get("fajlok") and dt.datetime.fromisoformat(k["ido"]) < hatar:
            for f in k["fajlok"]:
                (KEPEK / f).unlink(missing_ok=True)
            k["fajlok"] = []
    # a kész-lista ne nőjön a végtelenségig
    if len(a["kesz"]) > 500:
        for pid in sorted(a["kesz"], key=lambda x: a["kesz"][x]["ido"])[:-500]:
            del a["kesz"][pid]
    allapot_ki(a)
    return 0


def main():
    parancs = sys.argv[1] if len(sys.argv) > 1 else ""
    if parancs not in ("ellenoriz", "elokeszit", "kozzetesz"):
        print(__doc__)
        return 2
    if not TOKEN:
        print("Nincs META_TOKEN beállítva – az Instagram-átvétel még nincs bekapcsolva, kihagyom.")
        return 0
    KEPEK.mkdir(exist_ok=True)
    try:
        return {"ellenoriz": cmd_ellenoriz, "elokeszit": cmd_elokeszit, "kozzetesz": cmd_kozzetesz}[parancs]()
    except GraphHiba as e:
        naplo(f"HIBA ({parancs}): {e}")
        return 1


if __name__ == "__main__":
    sys.exit(main())
