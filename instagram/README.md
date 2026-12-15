# MAFC Instagram – automatikus átvétel a Facebook-oldalról

A `.github/workflows/instagram.yml` óránként (6:17 és 22:17 között, budapesti téli idő szerint) megnézi a
**facebook.com/mafcbme** oldal új posztjait, és kiteszi őket a MAFC Instagram-fiókra.

| Facebook-poszt | Instagramon |
|---|---|
| egy kép | ugyanaz a kép (ha túl álló vagy túl fekvő, elmosott háttérrel kiegészítve) |
| több kép (album) | körhinta (max. 10 kép, 4:5 arányban) |
| egy videó | Reels; ha az Instagram nem fogadja el, a borítóképpel megy ki |
| csak szöveg | generált MAFC-kép (cím + részlet + dátum), alatta a teljes szöveg |
| link (pl. szakosztályi cikk) | a link nagy előnézeti képe, vagy ha nincs ilyen, generált MAFC-kép a cikk címével; a felirat végén megjegyzés, hogy a link a FB-oldalon van |

- Az **első futás** csak megjegyzi az időpontot: onnantól jelenik meg minden új FB-poszt Instagramon, a régieket nem tölti fel.
- Egy futás legfeljebb 3 posztot visz át, a többi a következő órára marad.
- Ha egy posztot háromszor sem sikerül kitenni, kihagyja (lásd `naplo.txt`).
- A generált/átméretezett képek a `kepek/` mappába kerülnek, mert az Instagram nyilvános URL-ről tölti le őket. 14 nap után a folyamat törli őket.

Fájlok: `atvetel.py` (a program), `allapot.json` (mi ment már ki), `naplo.txt` (napló), `betuk/` (DejaVu betűtípus a generált képekhez).

---

## Beállítás (egyszer kell)

### 1. Instagram-fiók létrehozása
1. Telefonon az Instagram alkalmazásban hozz létre egy új fiókot (pl. `mafcbme` vagy `mafc_official`), lehetőleg a MAFC-s e-mail-címmel.
2. Állítsd át **professzionális fiókra**: Profil → ☰ → *Fióktípus és eszközök* → *Váltás professzionális fiókra* → kategória: *Sportcsapat* / *Sportklub* → **Üzleti**.

### 2. Összekötés a Facebook-oldallal
A **Meta Business Suite**-ban (business.facebook.com) a MAFC oldalnál: *Beállítások* → *Instagram-fiókok* → *Csatlakoztatás*, és lépj be az új Instagram-fiókkal.
(Vagy a Facebook-oldal beállításaiban: *Összekapcsolt fiókok* → *Instagram*.)

### 3. Meta fejlesztői alkalmazás
1. developers.facebook.com → *Saját alkalmazások* → **Alkalmazás létrehozása**, név: `MAFC Instagram átvétel`.
   Típusnak/felhasználási módnak válaszd az **Üzleti** (Business) típust, illetve azt, amelyikkel a Facebook-oldal és az Instagram kezelhető.
2. Az alkalmazás maradhat **fejlesztői módban**: mivel te vagy az alkalmazás és az oldal adminja is, nem kell Meta-jóváhagyás.

### 4. Nem lejáró oldal-token
1. Nyisd meg a **Graph API Explorert** (developers.facebook.com/tools/explorer), jobb oldalt válaszd ki az alkalmazást.
2. *Felhasználói token kérése*, és pipáld be ezeket a jogokat:
   `pages_show_list`, `pages_read_engagement`, `business_management`, `instagram_basic`, `instagram_content_publish`
   → *Generate Access Token* → engedélyezd a MAFC oldalt és az Instagram-fiókot.
3. Másold ki a tokent, és nyisd meg az **Access Token Debuggert** (developers.facebook.com/tools/debug/accesstoken). Illeszd be, *Debug*, majd alul **Extend Access Token** → másold ki a hosszú élettartamú tokent.
4. Vissza a Graph API Explorerbe: tedd be ezt a hosszú tokent az *Access Token* mezőbe, és kérdezd le:
   `me/accounts?fields=name,access_token`
   A MAFC sorában lévő `access_token` a **nem lejáró oldal-token**. (A debuggerben ellenőrizhető: *Expires: Never*.)

### 5. GitHub-titok
A repóban (github.com/sarikzoltan-mafc/mksz-export) *Settings* → *Secrets and variables* → *Actions* → **New repository secret**:
- név: `META_TOKEN`, érték: a 4. lépés oldal-tokenje.

(Nem kötelező: `IG_USER_ID`. Ha nincs megadva, a program kiolvassa az oldalból.)

### 6. Kipróbálás
*Actions* fül → **MAFC Instagram – átvétel a Facebook-oldalról** → *Run workflow*:
1. `ellenoriz`: kiírja a FB-oldal és az Instagram-fiók nevét és a közzétételi keretet. Ha itt hiba van, a hibaüzenet megmondja, mi hiányzik.
2. `futtatas`: az első futás rögzíti a kezdő időpontot. Ezután tegyél ki egy próbaposztot a FB-oldalra, és a következő óránkénti futás (vagy egy kézi `futtatas`) átviszi.

---

## Gyakori kérdések

- **Régebbi posztokat is át lehet vinni?** Igen: töröld az `allapot.json`-t, és a `KEZDET` környezeti változóban adj meg egy dátumot (pl. `2026-12-01T00:00:00+00:00`) a workflow `env:` részében. Óránként 3 poszt megy ki.
- **Lejárt/érvénytelen a token** (pl. jelszócsere után): a futás piros lesz, és a GitHub e-mailt küld. Ilyenkor a 4–5. lépést kell megismételni.
- **Egy posztot ne vigyen át:** ha még a sorban van (`allapot.json` → `sor`), töröld onnan; vagy utólag töröld Instagramon.
- **Más színek/arculat a generált képen:** `atvetel.py` elején a `SOTET`, `KOZEP`, `VILAGOS` színek.
