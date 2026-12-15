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
