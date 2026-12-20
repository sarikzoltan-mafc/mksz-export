# mksz-export
## MAFC Eredményfigyelő – napi frissítés

**Automatikusan (naponta):** röplabda és kézilabda.

1. **5:05 / 5:10** – GitHub: röplabda (`web-export.yml`) és kézilabda (`mksz-export.yml`) mentése.
2. **5:50** – GitHub: napi forráslista (`forrasok.yml` → `forrasok.html`, `forrasok.json`). Az állandó címek a `forrasok-alap.txt`-ben vannak; új MAFC-kosárcsapatnál ide kell egy új sor.
3. **7:47** – Claude ütemezett feladat: a két mentésből frissíti a röplabdát és a kézilabdát (webes lekérés nélkül), és naplót ír a `naplo/utolso-futas.txt`-be.

**Parancsra:** kosárlabda, vízilabda, asztalitenisz, vívás, atlétika, tenisz. Egy Claude-beszélgetésben (bármelyik eszközről)
ezt kell írni: „Frissítsd az Eredményfigyelőt”. A Claude a `mafc-frissites` utasítás szerint a forráslista oldalait
egyenként, a beszélgetésben olvassa végig (az első lekéréseknél jóvá kell hagyni az oldalak megnyitását), és mind a nyolc
sportágat frissíti. A források a teljes szezont mutatják, így ritkább parancsnál sem vész el eredmény.
A súlyemelés kézi adat (a szakosztály küldi).

A Maces mentés (`mac-export.yml`) ütemezése kikapcsolva (2026-12-19); kézzel indítható, ha kell.

## MAFC Instagram
A MAFC Facebook-oldal posztjait óránként átviszi Instagramra: `.github/workflows/instagram.yml`, leírás és beállítás: [instagram/README.md](instagram/README.md).

## Új MAFC honlap (`mafc-honlap/`)

Élő cím: https://sarikzoltan-mafc.github.io/mksz-export/mafc-honlap/

- **Oldalak:** `index.html` (főoldal), `szakosztaly.html?sz=<kulcs>` (szakosztályok), `kozzetetelek.html` (kötelező közzétételek).
  A közös fejléc és lábléc a `tools/honlap-build.py`-ban van; a tartalomrészek a `mafc-honlap/src/` mappában.
  Módosítás után: `python3 tools/honlap-build.py`.
- **Eredmények:** az oldal az Eredményfigyelő (`index.html`) beágyazott adataiból olvas, külön frissítés nem kell.
- **Edzésrend:** a `edzesrend.html` adataiból olvas.
- **Meccsnaptár:** a főoldalon (a kiválasztott szakosztály fülén) és a szakosztályoldalak alján a következő 7 nap MAFC-mérkőzései,
  naptárba mentéssel (.ics, Google Naptár) és útvonaltervvel. A meccsek az Eredményfigyelő adataiból jönnek; a helyszíneket a
  `tools/meccsnap.js` gyűjti a `mafc-honlap/data/meccsnap.json`-ba (`.github/workflows/meccsnap.yml`), kézi kiegészítés: `mafc-honlap/data/csarnokok.json`.
- **Hírképek:** a `tools/kepoptimalizalas.py` kicsinyíti őket és a PNG-fotókat JPEG-gé alakítja (a hírfrissítés után automatikusan fut).
  Kézi adatok (hazai csarnokok, ellenfelek csarnokai, közvetítés linkje): `mafc-honlap/data/csarnokok.json`.
- **Hírek:** `.github/workflows/honlap-hirek.yml` naponta kétszer (6:20, 16:20) lefuttatja a `tools/honlap-hirek.js`-t,
  ami a mafcbasket.hu, mafcvolley.com, martos-basketball.hu (és a régi mafc.hu) hírfolyamaiból írja a `mafc-honlap/data/hirek.json`-t.
  A klub saját hírei a `mafc-honlap/data/klub-hirek.json`-ba kerülnek kézzel.
- **Régi honlap:** a `mafc-honlap/assets/app.js` elején az `ARCHIV` állandó. Az átköltözés után `https://archiv.mafc.hu`-ra kell állítani,
  és a `src/` fájlokban a `https://www.mafc.hu` linkeket is (a `data-archiv` attribútumos linkeket a szkript magától átírja).
