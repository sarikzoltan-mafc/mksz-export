# mksz-export
## MAFC Eredményfigyelő – napi frissítés

Időrend (téli idő, nyáron +1 óra a GitHub-mentéseknél):

1. **5:05 / 5:10** – GitHub: röplabda (`web-export.yml`) és kézilabda (`mksz-export.yml`) mentése.
2. **5:50** – GitHub: napi forráslista (`forrasok.yml` → `forrasok.html`, `forrasok.json`). Az állandó címek a `forrasok-alap.txt`-ben vannak; új MAFC-kosárcsapatnál ide kell egy új sor.
3. **6:20** – Mac: kosárlabda, vízilabda, asztalitenisz, vívás mentése (`mac-export.yml` → `web-export-mac` ág). A Macnek ébren kell lennie:
   `sudo pmset repeat wakeorpoweron MTWRFSU 06:10:00`, és tápra kötve ne aludjon el (Rendszerbeállítások → Akkumulátor/Energia → „Automatikus alvás megakadályozása, ha a kijelző ki van kapcsolva”).
4. **7:47** – Claude ütemezett feladat: a mentésekből frissíti az oldalt (webes lekérés nélkül), és naplót ír a `naplo/utolso-futas.txt`-be.

## MAFC Instagram
A MAFC Facebook-oldal posztjait óránként átviszi Instagramra: `.github/workflows/instagram.yml`, leírás és beállítás: [instagram/README.md](instagram/README.md).

## Új MAFC honlap (`mafc-honlap/`)

Élő cím: https://sarikzoltan-mafc.github.io/mksz-export/mafc-honlap/

- **Oldalak:** `index.html` (főoldal), `szakosztaly.html?sz=<kulcs>` (szakosztályok), `kozzetetelek.html` (kötelező közzétételek).
  A közös fejléc és lábléc a `tools/honlap-build.py`-ban van; a tartalomrészek a `mafc-honlap/src/` mappában.
  Módosítás után: `python3 tools/honlap-build.py`.
- **Eredmények:** az oldal az Eredményfigyelő (`index.html`) beágyazott adataiból olvas, külön frissítés nem kell.
- **Edzésrend:** a `edzesrend.html` adataiból olvas.
- **Meccsnap:** a főoldalon és a röplabda/kosárlabda oldalon a felnőttcsapatok következő meccse (helyszín, OSM-térkép, naptárba mentés, élő közvetítés).
  Adat: `mafc-honlap/data/meccsnap.json`, a `.github/workflows/meccsnap.yml` frissíti (`tools/meccsnap.js`) az Eredményfigyelő minden frissülésekor.
  Kézi adatok (hazai csarnokok, ellenfelek csarnokai, közvetítés linkje): `mafc-honlap/data/csarnokok.json`.
- **Hírek:** `.github/workflows/honlap-hirek.yml` naponta kétszer (6:20, 16:20) lefuttatja a `tools/honlap-hirek.js`-t,
  ami a mafcbasket.hu, mafcvolley.com, martos-basketball.hu (és a régi mafc.hu) hírfolyamaiból írja a `mafc-honlap/data/hirek.json`-t.
  A klub saját hírei a `mafc-honlap/data/klub-hirek.json`-ba kerülnek kézzel.
- **Régi honlap:** a `mafc-honlap/assets/app.js` elején az `ARCHIV` állandó. Az átköltözés után `https://archiv.mafc.hu`-ra kell állítani,
  és a `src/` fájlokban a `https://www.mafc.hu` linkeket is (a `data-archiv` attribútumos linkeket a szkript magától átírja).
