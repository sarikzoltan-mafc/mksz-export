#!/usr/bin/env python3
"""MAFC honlap – képek optimalizálása (mafc-honlap/kepek/**).

- A 250 KB-nál nagyobb képeket legfeljebb 1400 px szélesre kicsinyíti.
- Az átlátszóság nélküli PNG-ket JPEG-gé alakítja (fotóknál ez töredék méret),
  és a hivatkozásokat átírja a mafc-honlap/data/*.json és mafc-honlap/src/*.html fájlokban,
  valamint az app.js-ben.
- Ami már kicsi, ahhoz nem nyúl, így többször is futtatható.
Futtatás a repó gyökeréből: python3 tools/kepoptimalizalas.py
(a hírek frissítésekor a .github/workflows/honlap-hirek.yml is lefuttatja)
"""
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent / "mafc-honlap"
KEPEK = ROOT / "kepek"
LIMIT = 250_000
MAXW = 1400


def has_alpha(im):
    if im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info):
        a = im.convert("RGBA").getchannel("A")
        return a.getextrema()[0] < 250
    return False


renames = {}
saved = 0
for f in sorted(KEPEK.rglob("*")):
    if f.suffix.lower() not in (".jpg", ".jpeg", ".png", ".webp") or f.stat().st_size <= LIMIT:
        continue
    before = f.stat().st_size
    try:
        im = Image.open(f)
        im = ImageOps.exif_transpose(im)
    except Exception as e:
        print("kihagyva:", f, e)
        continue
    if im.width > MAXW:
        im = im.resize((MAXW, round(im.height * MAXW / im.width)), Image.LANCZOS)
    if f.suffix.lower() == ".png" and not has_alpha(im):
        out = f.with_suffix(".jpg")
        if out.exists():
            out = f.with_name(f.stem + "-o.jpg")
        im.convert("RGB").save(out, "JPEG", quality=82, optimize=True, progressive=True)
        f.unlink()
        renames[str(f.relative_to(ROOT))] = str(out.relative_to(ROOT))
        after = out.stat().st_size
    elif f.suffix.lower() in (".jpg", ".jpeg"):
        tmp = f.with_name(f.name + ".tmp")
        im.convert("RGB").save(tmp, "JPEG", quality=82, optimize=True, progressive=True)
        if tmp.stat().st_size < before * 0.95:
            tmp.replace(f)
        else:  # nem lett érdemben kisebb: marad az eredeti
            tmp.unlink()
        after = f.stat().st_size
    elif f.suffix.lower() == ".webp":
        im.save(f, "WEBP", quality=80)
        after = f.stat().st_size
    else:  # átlátszó PNG: csak kicsinyítés + optimalizálás
        im.save(f, "PNG", optimize=True)
        after = f.stat().st_size
    saved += before - after
    print(f"{f.relative_to(ROOT)}: {before // 1024} KB → {after // 1024} KB")

if renames:
    targets = list((ROOT / "data").glob("*.json")) + list((ROOT / "src").glob("*.html")) + [ROOT / "assets" / "app.js"]
    for t in targets:
        s = t.read_text(encoding="utf-8")
        n = s
        for a, b in renames.items():
            n = n.replace(a, b)
        if n != s:
            t.write_text(n, encoding="utf-8")
            print("hivatkozások frissítve:", t.relative_to(ROOT))
print(f"Megtakarítás: {saved // 1024} KB, átnevezve: {len(renames)}")
