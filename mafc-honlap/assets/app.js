/* MAFC honlap – élő adatok (eredmények, edzésrend, hírek) */
"use strict";

// A régi honlap címe. Az átköltözés után: "https://archiv.mafc.hu"
// A régi mafc.hu tárhelye 509-es hibát ad (sávszélesség-korlát), ezért a linkek az Internet Archive mentéseire mutatnak.
// Ha a régi oldal újra elérhető, ide elég visszaírni: "https://www.mafc.hu"
const ARCHIV = "https://web.archive.org/web/2026/https://www.mafc.hu";
const EREDMENYFIGYELO = "../";
const EDZESREND = "../edzesrend.html";
// A honlapon belüli oldalak (azonos fejléccel), amelyek beágyazva mutatják a fenti kettőt
const EF_LINK = "eredmenyek.html", ER_LINK = "edzesrend.html";
const CIMER = "assets/mafc-cimer-nagy.png";

const MON = ["jan.", "febr.", "márc.", "ápr.", "máj.", "jún.", "júl.", "aug.", "szept.", "okt.", "nov.", "dec."];
const DAYS_LONG = ["Hétfő", "Kedd", "Szerda", "Csütörtök", "Péntek", "Szombat", "Vasárnap"];

/* Szakosztályok: kulcs → adatok. eredmeny = az Eredményfigyelő sportág-kulcsa,
   edzes = az edzésrend szakosztálynevének eleje, regi = a régi honlap oldala. */
const SZ = {
  kosarlabda: { n: "Kosárlabda", eredmeny: "kosarlabda", edzes: "Kosárlabda", regi: "/kosarlabda",
    csapatok: [["Kosársuli", "Nemzeti Kosárlabda Akadémia – utánpótlás", "#kosarsuli"], ["MAFC-Martos", "felnőtt férfi csapat", "#martos"], ["MAFC Kardinális", "felnőtt férfi csapat – regionális bajnokság", "#kardinalis"], ["Női kosárlabda", "felnőtt női csapat – NB I. Fehér csoport", "#kos-noi"], ["BME-MAFC (MEFOB)", "férfi egyetemi csapat", "#mefob"], ["BME-MAFC női (MEFOB)", "női egyetemi csapat", "#mefob-noi"], ["Újbuda MAFC", "felnőtt férfi kosárlabdacsapat", "#mafc-bme", "kulso"]],
    honlap: [["https://mafcbasket.hu", "mafcbasket.hu", "A MAFC kosárlabda honlapja"], ["https://www.martos-basketball.hu", "martos-basketball.hu", "A MAFC-Martos csapat honlapja"]],
    hirek: ["mafcbasket", "martos"],
    hirekLink: [["https://www.martos-basketball.hu/aktualis/", "MAFC-Martos hírek a csapat saját oldalán"]],
    utanpotlas: [{"cim": "Kenguru Kupa (U11) – MAFC Bikszádi", "team": "MAFC Bikszádi", "re": "Kenguru Kupa", "mk": "hunu11/1484/mafc-bikszadi"}, {"cim": "Kenguru Kupa (U11) – MAFC Grosics", "team": "MAFC Grosics", "re": "Kenguru Kupa", "mk": "hunu11/10519/mafc-grosics"}, {"cim": "Gyermek Kupa (U12) – MAFC Gabányi", "team": "MAFC Gabányi", "re": "Gyermek Kupa", "mk": "hunu12/2652/mafc-gabanyi"}, {"cim": "Gyermek Kupa (U12) – MAFC Heisler", "team": "MAFC Heisler", "re": "Gyermek Kupa", "mk": "hunu12/3085/mafc-heisler"}, {"cim": "Gyermek Kupa (U12) – MAFC Mokos", "team": "MAFC Mokos", "re": "Gyermek Kupa", "mk": "hunu12/787/mafc-mokos"}, {"cim": "Kiváló Kölykök Kupája (U12) – MAFC", "team": "MAFC", "re": "Kiváló Kölykök", "mk": "hun_jas_kiv/69668/mafc"}, {"cim": "Serdülő (U14) – MAFC/A", "team": "MAFC/A", "re": "^Fiú Serdülő", "mk": "hunu14/2066/mafc-a"}, {"cim": "Serdülő (U14) – MAFC/B", "team": "MAFC/B", "re": "^Fiú Serdülő", "mk": "hunu14/10101/mafc-b"}, {"cim": "Regionális serdülő – MAFC/C", "team": "MAFC/C", "re": "^Regionális Fiú Serdülő", "mk": "hun_bud_rfs/3367/mafc-c"}, {"cim": "Budapesti serdülő B – MAFC-U14", "team": "MAFC-U14", "re": "^Budapest, Fiú Serdülő B", "mk": "hun_bud_fsb/79105/mafc-u14"}, {"cim": "3x3 serdülő – MAFC", "team": "MAFC", "re": "^3x3", "mk": "hunu14_3x3/3879/mafc"}, {"cim": "Kadett (U16) – MAFC/A", "team": "MAFC/A", "re": "^Fiú Kadett", "mk": "hunu16/2067/mafc-a"}, {"cim": "Kadett (U16) – MAFC/B", "team": "MAFC/B", "re": "^Fiú Kadett", "mk": "hunu16/4862/mafc-b"}, {"cim": "Budapesti kadett B – MAFC U16", "team": "MAFC U16", "re": "^Budapest, Fiú Kadett B", "mk": "hun_bud_fkb/79138/mafc-u16"}, {"cim": "Junior (U19) – MAFC/A", "team": "MAFC/A", "re": "^Fiú Junior", "mk": "hunu18/90037/mafc-a"}, {"cim": "U21 – Újbuda MAFC U21", "team": "Újbuda MAFC U21", "re": "Fiú U21", "mk": "hun2au20/27010/ujbuda-mafc-u21"}],
    blokk: [{"id": "mefob", "rejtett": true, "cim": "BME-MAFC (MEFOB)", "info": {"cim": "BME-MAFC – 2026/2027-es idény", "re": "^Fiú egyetemi", "team": "BME-MAFC", "mk": "hun_univk/23005/bme-mafc", "edzo": "Vezetőedző: Weisz Miklós"}, "html": "<h2>BME-MAFC – férfi egyetemi (MEFOB) csapat</h2><p>A BME-MAFC a MAFC férfi egyetemi csapata. A 2026/2027-es idényben a Nemzeti Egyetemi Kosárlabda Bajnokság (MEFOB) férfi Keleti csoportjában szerepel; az MKOSZ versenyrendszerében „Fiú egyetemi bajnokság, Kelet” néven.</p><p class=\"btns\"><a class=\"btn btn-ghost-dark\" href=\"https://mkosz.hu/csapat/x2627/hun_univk/23005/bme-mafc\" target=\"_blank\" rel=\"noopener\">Csapatoldal az mkosz.hu-n ↗</a></p>"}, {"id": "mefob-noi", "rejtett": true, "cim": "BME-MAFC női (MEFOB)", "info": {"cim": "BME-MAFC női – 2026/2027-es idény", "re": "^Leány egyetemi", "team": "BME-MAFC", "mk": "whun_univn/25130/bme-mafc"}, "html": "<h2>BME-MAFC – női egyetemi (MEFOB) csapat</h2>\n<p>A BME-MAFC a MAFC női egyetemi csapata. A 2026/2027-es idényben a Nemzeti Egyetemi Kosárlabda Bajnokság (MEFOB) női Nyugati csoportjában szerepel; az MKOSZ versenyrendszerében „Leány egyetemi bajnokság, Nyugat” néven. A csoportban hat egyetemi csapat játszik: a BME-MAFC mellett az UNI Győr SZESE, a Közgáz SC és DSK, a Semmelweis Egyetem, a PTE-PEAC és a Szombathelyi Egyetemi Sportegyesület. A keretben a MAFC felnőtt női (NB I.) csapatának több játékosa is szerepel.</p>\n<div class=\"kos-noi-adat\">\n<div><h4>Hazai pálya</h4><p><b>Camugo Sportlab</b><br>1117 Budapest, Hunyadi János út 16.<br><a href=\"https://www.google.com/maps/search/?api=1&query=Camugo+Sportlab+Budapest+Hunyadi+J%C3%A1nos+%C3%BAt+16\" target=\"_blank\" rel=\"noopener\">Térkép ↗</a></p></div>\n<div><h4>Bajnokság</h4><p>Nemzeti Egyetemi Kosárlabda Bajnokság (MEFOB)<br>Leány egyetemi bajnokság, Nyugat · 6 csapat</p></div>\n<div><h4>Az idény</h4><p>Alapszakasz: 2026. október – 2027. április<br>A bajnok csapat jogot szerez az egyetemi Európa-bajnokságon (Zadar, 2027) való indulásra.</p></div>\n</div>\n<p class=\"btns\"><a class=\"btn btn-bordo\" href=\"https://mkosz.hu/csapat/x2627/whun_univn/25130/bme-mafc\" target=\"_blank\" rel=\"noopener\">Csapatoldal az MKOSZ-on ↗</a> <a class=\"btn btn-ghost-dark\" href=\"https://mkosz.hu/csapat-musor/x2627/whun_univn/25130/bme-mafc\" target=\"_blank\" rel=\"noopener\">Teljes műsor ↗</a> <a class=\"btn btn-ghost-dark\" href=\"https://mkosz.hu/csapat-statisztika/x2627/whun_univn/25130\" target=\"_blank\" rel=\"noopener\">Részletes statisztika ↗</a> <a class=\"btn btn-ghost-dark\" href=\"https://mkosz.hu/bajnoksag/x2627/whun_univn\" target=\"_blank\" rel=\"noopener\">A bajnokság oldala ↗</a> <a class=\"btn btn-ghost-dark\" href=\"https://mefs.hu/esemeny/kosarlabda-mefob-2026-2027/\" target=\"_blank\" rel=\"noopener\">MEFOB versenykiírás (MEFS) ↗</a></p>"}, {"id": "mafc-bme", "rejtett": true, "cim": "Újbuda MAFC", "info": {"cim": "Újbuda MAFC – 2026/2027-es idény", "re": "^Férfi NB I\\. B Piros|^Hepp Kupa", "team": "Újbuda MAFC", "mk": "hun2a/9218/ujbuda-mafc"}, "html": "<h2>Újbuda MAFC</h2><p>Újbuda MAFC felnőtt férfi kosárlabdacsapat.</p><p class=\"btns\"><a class=\"btn btn-ghost-dark\" href=\"https://mafcbasket.hu\" target=\"_blank\" rel=\"noopener\">A csapat honlapja: mafcbasket.hu ↗</a> <a class=\"btn btn-ghost-dark\" href=\"https://mkosz.hu/csapat/x2627/hun2a/9218/ujbuda-mafc\" target=\"_blank\" rel=\"noopener\">Csapatoldal az mkosz.hu-n ↗</a></p>"}, {"id": "martos", "rejtett": true, "cim": "MAFC-Martos", "info": {"cim": "MAFC Martos – 2026/2027-es idény", "re": "NB II\\. Kiemelt|Regionális Kiemelt Férfi|Hepp Kupa", "team": "MAFC Martos", "mk": ["hun3ki/40029/mafc-martos", "hun_bud_rkfb/79010/mafc-martos"], "mkCim": ["NB II. Kiemelt", "Regionális Kiemelt (Cziffra Mihály bajnokság)"]}, "html": "<h2>MAFC-Martos – felnőtt férfi csapat</h2><p>A MAFC-Martos a klub nagy múltú felnőtt férfi kosárlabdacsapata. 1976-ban Cseh Tibor szervezte meg az akkori fiatalokból, a MAFC keretein belül, MAFC Martos néven.</p><p>A csapat a legalsó osztályból indult, és hat év alatt négy osztályt lépett feljebb: 1981/82-ben már az NB II-ben szerepelt. Az 1986/87-es idény óta megszakítás nélkül NB II-es csapat, 2011 óta pedig a regionális bajnokságban is játszik.</p><p>Legnagyobb sikerei közé tartozik a 2004-es Magyar Kupa-győzelem (a mai Hepp Kupa) és két országos bajnoki cím; a másodikat a 2014/2015-ös idényben, a miskolci négyes döntőben szerezte.</p><p class=\"btns\"><a class=\"btn btn-bordo\" href=\"https://www.martos-basketball.hu\" target=\"_blank\" rel=\"noopener\">A MAFC-Martos honlapja ↗</a> <a class=\"btn btn-ghost-dark\" href=\"https://www.martos-basketball.hu/tortenet/\" target=\"_blank\" rel=\"noopener\">A csapat teljes története ↗</a></p>"}, {"id": "kardinalis", "rejtett": true, "cim": "MAFC Kardinális", "info": {"cim": "Az idény – tabella, mérkőzések, eredmények", "re": "Regionális Kiemelt Férfi", "team": "MAFC Kardinális"}, "html": "<h2>MAFC Kardinális – felnőtt férfi csapat</h2>\n<p>A MAFC Kardinális a klub amatőr felnőtt férfi kosárlabdacsapata, amely a budapesti <b>Regionális Kiemelt Férfi bajnokságban (Cziffra Mihály bajnokság)</b> szerepel – ugyanabban a 16 csapatos bajnokságban, mint a MAFC-Martos regionális csapata. A 2026/2027-es idény őszi része után a mérlege 6 győzelem és 4 vereség (pontarány 640:617).</p>\n<div class=\"kos-noi-adat\">\n<div><h4>Szakmai stáb</h4><p><b>Pintér Csaba</b> – vezetőedző</p><p class=\"muted\" style=\"margin-top:6px;font-size:14px\">Az előző idényben Schwarczinger Csaba volt a vezetőedző; ma is a keret tagja.</p></div>\n<div><h4>Hazai pálya</h4><p><b>BGéSZC Mechatronikai Technikum tornaterme</b><br>1118 Budapest, Rétköz utca 39.<br><a href=\"https://www.google.com/maps/search/?api=1&query=Budapest+R%C3%A9tk%C3%B6z+utca+39\" target=\"_blank\" rel=\"noopener\">Térkép ↗</a></p></div>\n<div><h4>Bajnokság</h4><p>Budapest, Regionális Kiemelt Férfi<br>Cziffra Mihály bajnokság · 16 csapat</p></div>\n</div>\n<h3>Játékoskeret – 19 játékos</h3>\n<div style=\"overflow-x:auto\"><table class=\"t kos-keret\"><thead><tr><th>Játékos</th><th class=\"r hide-m\">Poszt</th><th class=\"r hide-m\">Szül.</th><th class=\"r hide-m\">Magasság</th><th class=\"r\" title=\"Lejátszott mérkőzés\">M</th><th class=\"r\" title=\"Összes pont (átlag × mérkőzés, kerekítve)\">Pont</th><th class=\"r\" title=\"Pont / mérkőzés\">Átlag</th><th class=\"r hide-m\" title=\"Hárompontos / mérkőzés\">Tripla/m</th></tr></thead><tbody><tr><td><a href=\"https://mkosz.hu/jatekos/x2627/hun_bud_rkfb/134313/meszaros-andras\" target=\"_blank\" rel=\"noopener\"><b>Mészáros András</b></a><span class=\"show-m muted\"> · poszt: 1</span></td><td class=\"r hide-m\">1</td><td class=\"r hide-m\">1998</td><td class=\"r hide-m\">191 cm</td><td class=\"r\">7</td><td class=\"r\">87</td><td class=\"r\">12,4</td><td class=\"r hide-m\">1,3</td></tr><tr><td><a href=\"https://mkosz.hu/jatekos/x2627/hun_bud_rkfb/114113/turbok-adam-laszlo\" target=\"_blank\" rel=\"noopener\"><b>Turbók Ádám László</b></a><span class=\"show-m muted\"> · poszt: 4</span></td><td class=\"r hide-m\">4</td><td class=\"r hide-m\">1988</td><td class=\"r hide-m\">190 cm</td><td class=\"r\">10</td><td class=\"r\">84</td><td class=\"r\">8,4</td><td class=\"r hide-m\">0,1</td></tr><tr><td><a href=\"https://mkosz.hu/jatekos/x2627/hun_bud_rkfb/115293/tuba-zoltan\" target=\"_blank\" rel=\"noopener\"><b>Tuba Zoltán</b></a><span class=\"show-m muted\"> · poszt: 1-2</span></td><td class=\"r hide-m\">1-2</td><td class=\"r hide-m\">1985</td><td class=\"r hide-m\">178 cm</td><td class=\"r\">8</td><td class=\"r\">65</td><td class=\"r\">8,1</td><td class=\"r hide-m\">0,5</td></tr><tr><td><a href=\"https://mkosz.hu/jatekos/x2627/hun_bud_rkfb/111572/kozma-laszlo\" target=\"_blank\" rel=\"noopener\"><b>Kozma László</b></a><span class=\"show-m muted\"> · poszt: 5</span></td><td class=\"r hide-m\">5</td><td class=\"r hide-m\">1974</td><td class=\"r hide-m\">202 cm</td><td class=\"r\">9</td><td class=\"r\">58</td><td class=\"r\">6,4</td><td class=\"r hide-m\">0,0</td></tr><tr><td><a href=\"https://mkosz.hu/jatekos/x2627/hun_bud_rkfb/130362/petheo-gergely-peter\" target=\"_blank\" rel=\"noopener\"><b>Petheő Gergely Péter</b></a><span class=\"show-m muted\"> · poszt: 2</span></td><td class=\"r hide-m\">2</td><td class=\"r hide-m\">1986</td><td class=\"r hide-m\">182 cm</td><td class=\"r\">8</td><td class=\"r\">51</td><td class=\"r\">6,4</td><td class=\"r hide-m\">0,5</td></tr><tr><td><a href=\"https://mkosz.hu/jatekos/x2627/hun_bud_rkfb/112759/bakay-daniel\" target=\"_blank\" rel=\"noopener\"><b>Bakay Dániel</b></a><span class=\"show-m muted\"> · poszt: 1</span></td><td class=\"r hide-m\">1</td><td class=\"r hide-m\">1991</td><td class=\"r hide-m\">181 cm</td><td class=\"r\">5</td><td class=\"r\">47</td><td class=\"r\">9,4</td><td class=\"r hide-m\">1,4</td></tr><tr><td><a href=\"https://mkosz.hu/jatekos/x2627/hun_bud_rkfb/111178/kerenyi-gergo-karoly\" target=\"_blank\" rel=\"noopener\"><b>Kerényi Gergő Károly</b></a><span class=\"show-m muted\"> · poszt: 3</span></td><td class=\"r hide-m\">3</td><td class=\"r hide-m\">1988</td><td class=\"r hide-m\">185 cm</td><td class=\"r\">8</td><td class=\"r\">47</td><td class=\"r\">5,9</td><td class=\"r hide-m\">1,0</td></tr><tr><td><a href=\"https://mkosz.hu/jatekos/x2627/hun_bud_rkfb/145905/nagy-sandor\" target=\"_blank\" rel=\"noopener\"><b>Nagy Sándor</b></a><span class=\"show-m muted\"> · poszt: 4</span></td><td class=\"r hide-m\">4</td><td class=\"r hide-m\">1988</td><td class=\"r hide-m\">191 cm</td><td class=\"r\">6</td><td class=\"r\">39</td><td class=\"r\">6,5</td><td class=\"r hide-m\">0,7</td></tr><tr><td><a href=\"https://mkosz.hu/jatekos/x2627/hun_bud_rkfb/115820/pinter-csaba-tamas\" target=\"_blank\" rel=\"noopener\"><b>Pintér Csaba Tamás</b></a><span class=\"show-m muted\"> · poszt: 3</span></td><td class=\"r hide-m\">3</td><td class=\"r hide-m\">1988</td><td class=\"r hide-m\">189 cm</td><td class=\"r\">8</td><td class=\"r\">37</td><td class=\"r\">4,6</td><td class=\"r hide-m\">0,8</td></tr><tr><td><a href=\"https://mkosz.hu/jatekos/x2627/hun_bud_rkfb/114107/szel-marton-kalman\" target=\"_blank\" rel=\"noopener\"><b>Szél Márton Kálmán</b></a><span class=\"show-m muted\"> · poszt: 2-3</span></td><td class=\"r hide-m\">2-3</td><td class=\"r hide-m\">1988</td><td class=\"r hide-m\">186 cm</td><td class=\"r\">3</td><td class=\"r\">36</td><td class=\"r\">12,0</td><td class=\"r hide-m\">1,7</td></tr><tr><td><a href=\"https://mkosz.hu/jatekos/x2627/hun_bud_rkfb/115043/racz-tibor\" target=\"_blank\" rel=\"noopener\"><b>Rácz Tibor</b></a><span class=\"show-m muted\"> · poszt: 5</span></td><td class=\"r hide-m\">5</td><td class=\"r hide-m\">1986</td><td class=\"r hide-m\">198 cm</td><td class=\"r\">7</td><td class=\"r\">26</td><td class=\"r\">3,7</td><td class=\"r hide-m\">0,0</td></tr><tr><td><a href=\"https://mkosz.hu/jatekos/x2627/hun_bud_rkfb/123946/schwarczinger-csaba\" target=\"_blank\" rel=\"noopener\"><b>Schwarczinger Csaba</b></a><span class=\"show-m muted\"> · poszt: 4</span></td><td class=\"r hide-m\">4</td><td class=\"r hide-m\">1985</td><td class=\"r hide-m\">189 cm</td><td class=\"r\">5</td><td class=\"r\">24</td><td class=\"r\">4,8</td><td class=\"r hide-m\">0,6</td></tr><tr><td><a href=\"https://mkosz.hu/jatekos/x2627/hun_bud_rkfb/115819/meszaros-janos-gyula\" target=\"_blank\" rel=\"noopener\"><b>Mészáros János Gyula</b></a><span class=\"show-m muted\"> · poszt: 5</span></td><td class=\"r hide-m\">5</td><td class=\"r hide-m\">1989</td><td class=\"r hide-m\">202 cm</td><td class=\"r\">2</td><td class=\"r\">23</td><td class=\"r\">11,5</td><td class=\"r hide-m\">0,0</td></tr><tr><td><a href=\"https://mkosz.hu/jatekos/x2627/hun_bud_rkfb/101789/nagy-attila\" target=\"_blank\" rel=\"noopener\"><b>Nagy Attila</b></a><span class=\"show-m muted\"> · poszt: 3</span></td><td class=\"r hide-m\">3</td><td class=\"r hide-m\">1987</td><td class=\"r hide-m\">187 cm</td><td class=\"r\">3</td><td class=\"r\">16</td><td class=\"r\">5,3</td><td class=\"r hide-m\">0,7</td></tr><tr><td><a href=\"https://mkosz.hu/jatekos/x2627/hun_bud_rkfb/202592/jakobicz-balazs\" target=\"_blank\" rel=\"noopener\"><b>Jakobicz Balázs</b></a><span class=\"show-m muted\"> · poszt: 1-2</span></td><td class=\"r hide-m\">1-2</td><td class=\"r hide-m\">2001</td><td class=\"r hide-m\">188 cm</td><td class=\"r\">–</td><td class=\"r\">–</td><td class=\"r\">–</td><td class=\"r hide-m\">–</td></tr><tr><td><a href=\"https://mkosz.hu/jatekos/x2627/hun_bud_rkfb/121025/kovacs-bence\" target=\"_blank\" rel=\"noopener\"><b>Kovács Bence</b></a><span class=\"show-m muted\"> · poszt: 1-2</span></td><td class=\"r hide-m\">1-2</td><td class=\"r hide-m\">1991</td><td class=\"r hide-m\">180 cm</td><td class=\"r\">–</td><td class=\"r\">–</td><td class=\"r\">–</td><td class=\"r hide-m\">–</td></tr><tr><td><a href=\"https://mkosz.hu/jatekos/x2627/hun_bud_rkfb/105150/pruck-marton\" target=\"_blank\" rel=\"noopener\"><b>Pruck Márton</b></a><span class=\"show-m muted\"> · poszt: 3-4</span></td><td class=\"r hide-m\">3-4</td><td class=\"r hide-m\">1986</td><td class=\"r hide-m\">190 cm</td><td class=\"r\">–</td><td class=\"r\">–</td><td class=\"r\">–</td><td class=\"r hide-m\">–</td></tr><tr><td><a href=\"https://mkosz.hu/jatekos/x2627/hun_bud_rkfb/108349/szihalmy-daniel\" target=\"_blank\" rel=\"noopener\"><b>Szihalmy Dániel</b></a><span class=\"show-m muted\"> · poszt: 4-5</span></td><td class=\"r hide-m\">4-5</td><td class=\"r hide-m\">1991</td><td class=\"r hide-m\">202 cm</td><td class=\"r\">–</td><td class=\"r\">–</td><td class=\"r\">–</td><td class=\"r hide-m\">–</td></tr><tr><td><a href=\"https://mkosz.hu/jatekos/x2627/hun_bud_rkfb/111946/vittay-marton\" target=\"_blank\" rel=\"noopener\"><b>Vittay Márton</b></a><span class=\"show-m muted\"> · poszt: 1-2</span></td><td class=\"r hide-m\">1-2</td><td class=\"r hide-m\">1990</td><td class=\"r hide-m\">181 cm</td><td class=\"r\">–</td><td class=\"r\">–</td><td class=\"r\">–</td><td class=\"r hide-m\">–</td></tr></tbody></table></div>\n<p class=\"note\">Posztok: 1 – irányító, 2 – dobóhátvéd, 3 – bedobó, 4 – erőcsatár, 5 – center. Statisztika: az idény eddigi adatai az MKOSZ szerint (2026. december 20.); az összes pont az átlagból számolt, kerekített érték. „–”: ebben az idényben még nem lépett pályára. A névre kattintva a játékos MKOSZ-adatlapja nyílik meg. Mészáros András a csapat legeredményesebb játékosa (12,4 pont/mérkőzés), büntetőből a bajnokság hetedik legpontosabbja (26/35, 74%).</p>\n<p class=\"btns\"><a class=\"btn btn-bordo\" href=\"https://mkosz.hu/csapat/x2627/hun_bud_rkfb/79059/mafc-kardinalis\" target=\"_blank\" rel=\"noopener\">Csapatoldal az MKOSZ-on ↗</a> <a class=\"btn btn-ghost-dark\" href=\"https://mkosz.hu/csapat-musor/x2627/hun_bud_rkfb/79059/\" target=\"_blank\" rel=\"noopener\">Teljes műsor ↗</a> <a class=\"btn btn-ghost-dark\" href=\"https://mkosz.hu/csapat-statisztika/x2627/hun_bud_rkfb/79059\" target=\"_blank\" rel=\"noopener\">Részletes statisztika ↗</a> <a class=\"btn btn-ghost-dark\" href=\"https://mkosz.hu/bajnoksag/x2627/hun_bud_rkfb\" target=\"_blank\" rel=\"noopener\">A bajnokság oldala ↗</a></p>"}, {"id": "kos-noi", "rejtett": true, "cim": "Női kosárlabda", "info": {"cim": "Női kosárlabda – 2026/2027-es idény", "re": "^Női Amatőr NB I\\.", "team": "MAFC", "mk": "whun2b/51139/mafc"}, "html": "<h2>Női kosárlabda – felnőtt női csapat</h2>\n<p>A MAFC felnőtt női kosárlabdacsapata a 2026/2027-es idényben a <b>Női Amatőr NB I. Fehér csoportjában</b> szerepel. A szakmai stáb, a játékoskeret statisztikákkal, a tabella, a mérkőzések és az eredmények lent láthatók: a keret és a statisztika hetente, a tabella és az eredmények naponta frissülnek az MKOSZ adataiból.</p>\n<div class=\"kos-noi-adat\">\n<div><h4>Hazai pálya</h4><p><b>Camugo Sportlab</b><br>1117 Budapest, Hunyadi János út 16.<br><a href=\"https://www.google.com/maps/search/?api=1&query=Camugo+Sportlab+Budapest+Hunyadi+J%C3%A1nos+%C3%BAt+16\" target=\"_blank\" rel=\"noopener\">Térkép ↗</a></p></div>\n<div><h4>Bajnokság</h4><p>Női Amatőr NB I. Fehér csoport<br>10 csapat · alapszakasz</p></div>\n</div>\n<p class=\"btns\"><a class=\"btn btn-bordo\" href=\"https://mkosz.hu/csapat/x2627/whun2b/51139/mafc\" target=\"_blank\" rel=\"noopener\">Csapatoldal az MKOSZ-on ↗</a> <a class=\"btn btn-ghost-dark\" href=\"https://mkosz.hu/csapat-musor/x2627/whun2b/51139/\" target=\"_blank\" rel=\"noopener\">Teljes műsor ↗</a> <a class=\"btn btn-ghost-dark\" href=\"https://mkosz.hu/csapat-statisztika/x2627/whun2b/51139\" target=\"_blank\" rel=\"noopener\">Részletes statisztika ↗</a> <a class=\"btn btn-ghost-dark\" href=\"https://mkosz.hu/bajnoksag/x2627/whun2b\" target=\"_blank\" rel=\"noopener\">A bajnokság oldala ↗</a> <a class=\"btn btn-ghost-dark\" href=\"https://mkosz.hu/tabella-matrix/x2627/whun2b\" target=\"_blank\" rel=\"noopener\">Eredménymátrix ↗</a> <a class=\"btn btn-ghost-dark\" href=\"https://mkosz.hu/hirek/csapat/51139\" target=\"_blank\" rel=\"noopener\">Csapathírek ↗</a></p>"}, {"id": "kosarsuli", "rejtett": true, "cim": "Kosársuli", "html": "<h2>Kosársuli – utánpótlás csapataink</h2><p>A MAFC Kosársuli a Nemzeti Kosárlabda Akadémia programjában az előkészítő csoportoktól a juniorokig neveli a fiatal kosarasokat. Alább az összes bajnokságban szereplő utánpótlás-csapatunk; a csempére kattintva megnyílik a csapat adatlapja tabellával, mérkőzésekkel és eredményekkel.</p><div id=\"up-csapatok\" class=\"teams\"><p class=\"muted\">Csapatok betöltése…</p></div><p class=\"note\">Az edzésidőpontok a <a href=\"edzesrend.html\">MAFC heti edzésrendjében</a> láthatók.</p>"}] },
  roplabda: { n: "Röplabda", eredmeny: "roplabda", edzes: "Röplabda", regi: "/node/6006",
    csapatok: [["Férfi röplabda", "felnőtt férfi csapat – NB I", "#sz-keret-sec"], ["Utánpótlás röplabda csapataink", "U14–U20", "#utanpotlas"], ["MAFC-Kármán", "BRSZ férfi I. osztály, A csoport", "#rop-karman"], ["MAFC-Vásárhelyi", "BRSZ férfi I. osztály, B csoport", "#rop-vasarhelyi"], ["MAFC-Schönherz", "BRSZ férfi I. osztály, B csoport", "#rop-schonherz"], ["MAFC-ÉPK", "női csapat – BRSZ női I. osztály", "#rop-epk"], ["BME Röplabda", "szabadidős röplabda", "#bme-roplabda"]],
    honlap: [["https://www.mafcvolley.com", "mafcvolley.com", "A MAFC röplabda honlapja"], ["https://www.instagram.com/mafcvolleyball/", "Instagram", ""]],
    hirek: ["mafcvolley", "bmeroplabda"], keret: "assets/keret-roplabda.js", keretRejtett: true, keretInfo: { cim: "Az idény – tabella, mérkőzések, eredmények", re: "NB I Liga|Magyar Kupa", team: "MAFC" },
    blokk: [{"id": "utanpotlas", "rejtett": true, "cim": "Utánpótlás röplabda csapataink", "html": "<h2>Utánpótlás röplabda csapataink</h2><p>A MAFC röplabda-utánpótlása U14-től U20-ig több korosztályban edz és versenyez; az U20-as csapat az NB I-es férfi csapattal közösen készül.</p><div id=\"up-edzes\" class=\"teams\"><p class=\"muted\">Csapatok betöltése…</p></div><p class=\"note\">Az edzésidőpontok a MAFC heti edzésrendjéből frissülnek. A korosztályos mérkőzések az <a href=\"eredmenyek.html\">Eredmények</a> oldalon láthatók.</p>"}, {"id": "rop-karman", "rejtett": true, "cim": "MAFC-Kármán", "info": {"cim": "MAFC-Kármán – 2026/2027-es idény", "re": "^Férfi Budapest I\\. osztály", "team": "MAFC-Kármán", "forras": "BRSZ (brsz.hu) – tabella; versenyprogram és eredmények: hunvolley.info", "edzes": {"s": "ropkoll", "g": "^Kármán"}}, "html": "<h2>MAFC-Kármán</h2><p>A MAFC-Kármán a Röplabda szakosztály egyetemi-kollégiumi férfi csapata. A 2026/2027-es idényben a Budapesti Röplabda Szövetség (BRSZ) <b>férfi I. osztályának A csoportjában</b> szerepel; hazai mérkőzéseit és edzéseit a BME Bercsényi 28–30 Kollégium tornatermében tartja. A tabella, a mérkőzések és az eredmények lent, a MAFC Eredményfigyelő adataiból automatikusan frissülnek.</p><div class=\"kos-noi-adat\"><div><h4>Bajnokság</h4><p>BRSZ férfi I. osztály<br>alapszakasz, A csoport · 7 csapat</p></div><div><h4>Hazai terem</h4><p>BME Bercsényi 28–30 Kollégium<br>1117 Budapest, Bercsényi utca 28–30.<br><a href=\"https://www.google.com/maps/search/?api=1&query=Budapest+Bercs%C3%A9nyi+utca+28\" target=\"_blank\" rel=\"noopener\">Térkép ↗</a></p></div><div><h4>Kapcsolat</h4><p>Szabó Gábor – <a href=\"mailto:szab.gab12@gmail.com\">szab.gab12@gmail.com</a><br>Nonn Szabolcs – <a href=\"mailto:nonnszabi@gmail.com\">nonnszabi@gmail.com</a></p></div></div><p class=\"btns\"><a class=\"btn btn-bordo\" href=\"https://www.brsz.hu/csapatok.php?csapat_id=13\" target=\"_blank\" rel=\"noopener\">Csapatoldal a BRSZ-en ↗</a> <a class=\"btn btn-ghost-dark\" href=\"https://www.brsz.hu/bajnoksagok.php?bajnoksag_id=1119\" target=\"_blank\" rel=\"noopener\">A csoport tabellája és műsora ↗</a> <a class=\"btn btn-ghost-dark\" href=\"edzesrend.html\">Heti edzésrend ↗</a></p>"}, {"id": "rop-vasarhelyi", "rejtett": true, "cim": "MAFC-Vásárhelyi", "info": {"cim": "MAFC-Vásárhelyi – 2026/2027-es idény", "re": "^Férfi Budapest I\\. osztály", "team": "MAFC-Vásárhelyi", "forras": "BRSZ (brsz.hu) – tabella; versenyprogram és eredmények: hunvolley.info", "edzes": {"s": "vasarhelyi", "g": "Vásárhelyi"}}, "html": "<h2>MAFC-Vásárhelyi</h2><p>A MAFC-Vásárhelyi a Röplabda szakosztály egyetemi-kollégiumi férfi csapata. A 2026/2027-es idényben a BRSZ <b>férfi I. osztályának B csoportjában</b> játszik – ugyanabban a csoportban, mint a MAFC-Schönherz, így a két MAFC-csapat bajnoki rangadót is vív egymással. Hazai mérkőzéseit és edzéseit a BME Bercsényi 28–30 Kollégiumban tartja.</p><div class=\"kos-noi-adat\"><div><h4>Bajnokság</h4><p>BRSZ férfi I. osztály<br>alapszakasz, B csoport · 7 csapat</p></div><div><h4>Hazai terem</h4><p>BME Bercsényi 28–30 Kollégium<br>1117 Budapest, Bercsényi utca 28–30.<br><a href=\"https://www.google.com/maps/search/?api=1&query=Budapest+Bercs%C3%A9nyi+utca+28\" target=\"_blank\" rel=\"noopener\">Térkép ↗</a></p></div><div><h4>Kapcsolat</h4><p>Dr. Csizmadia Péter – <a href=\"mailto:csizmpeti@gmail.com\">csizmpeti@gmail.com</a></p></div></div><p class=\"btns\"><a class=\"btn btn-bordo\" href=\"https://www.brsz.hu/csapatok.php?csapat_id=45\" target=\"_blank\" rel=\"noopener\">Csapatoldal a BRSZ-en ↗</a> <a class=\"btn btn-ghost-dark\" href=\"https://www.brsz.hu/bajnoksagok.php?bajnoksag_id=1137\" target=\"_blank\" rel=\"noopener\">A csoport tabellája és műsora ↗</a> <a class=\"btn btn-ghost-dark\" href=\"edzesrend.html\">Heti edzésrend ↗</a></p>"}, {"id": "rop-schonherz", "rejtett": true, "cim": "MAFC-Schönherz", "info": {"cim": "MAFC-Schönherz – 2026/2027-es idény", "re": "^Férfi Budapest I\\. osztály", "team": "MAFC-Schönherz", "forras": "BRSZ (brsz.hu) – tabella; versenyprogram és eredmények: hunvolley.info", "edzes": {"s": "schonherz", "g": "^MAFC-Schönherz férfi"}}, "html": "<h2>MAFC-Schönherz</h2><p>A MAFC-Schönherz a Röplabda szakosztály egyetemi-kollégiumi férfi csapata. A 2026/2027-es idényben a BRSZ <b>férfi I. osztályának B csoportjában</b> szerepel, a MAFC-Vásárhelyivel egy csoportban. Hazai mérkőzéseit a Budai Ciszterci Szent Imre Gimnázium tornatermében játssza, edzései a BME Bercsényi 28–30 Kollégiumban és a gimnáziumban vannak.</p><div class=\"kos-noi-adat\"><div><h4>Bajnokság</h4><p>BRSZ férfi I. osztály<br>alapszakasz, B csoport · 7 csapat</p></div><div><h4>Hazai terem</h4><p>Budai Ciszterci Szent Imre Gimnázium<br>1114 Budapest, Villányi út 27.<br><a href=\"https://www.google.com/maps/search/?api=1&query=Budapest+Vill%C3%A1nyi+%C3%BAt+27\" target=\"_blank\" rel=\"noopener\">Térkép ↗</a></p></div><div><h4>Kapcsolat</h4><p>Merth Attila – <a href=\"mailto:merth.attila@mafc.hu\">merth.attila@mafc.hu</a><br>Matulai Marcell – edző, csapatképviselő</p></div></div><p class=\"btns\"><a class=\"btn btn-bordo\" href=\"https://www.brsz.hu/csapatok.php?csapat_id=640\" target=\"_blank\" rel=\"noopener\">Csapatoldal a BRSZ-en ↗</a> <a class=\"btn btn-ghost-dark\" href=\"https://www.brsz.hu/bajnoksagok.php?bajnoksag_id=1137\" target=\"_blank\" rel=\"noopener\">A csoport tabellája és műsora ↗</a> <a class=\"btn btn-ghost-dark\" href=\"edzesrend.html\">Heti edzésrend ↗</a></p>"}, {"id": "rop-epk", "rejtett": true, "cim": "MAFC-ÉPK", "info": {"cim": "MAFC-ÉPK – 2026/2027-es idény", "re": "^Női Budapest I\\. osztály", "team": "MAFC-ÉPK", "forras": "BRSZ (brsz.hu) – tabella; versenyprogram és eredmények: hunvolley.info", "edzes": {"s": "ropkoll", "g": "^ÉPK"}}, "html": "<h2>MAFC-ÉPK – női csapat</h2><p>A MAFC-ÉPK a Röplabda szakosztály egyetemi-kollégiumi női csapata. A 2026/2027-es idényben a Budapesti Röplabda Szövetség (BRSZ) <b>női I. osztályában</b> szerepel, amely 12 csapattal, egy csoportban zajlik. Hazai mérkőzéseit és edzéseit – hetente kétszer – a BME Bercsényi 28–30 Kollégium tornatermében tartja. A tabella, a mérkőzések és az eredmények lent, a MAFC Eredményfigyelő adataiból automatikusan frissülnek.</p><div class=\"kos-noi-adat\"><div><h4>Bajnokság</h4><p>BRSZ női I. osztály<br>12 csapat · egy csoport</p></div><div><h4>Hazai terem</h4><p>BME Bercsényi 28–30 Kollégium<br>1117 Budapest, Bercsényi utca 28–30.<br><a href=\"https://www.google.com/maps/search/?api=1&query=Budapest+Bercs%C3%A9nyi+utca+28\" target=\"_blank\" rel=\"noopener\">Térkép ↗</a></p></div><div><h4>Kapcsolat</h4><p>Posztós Bendegúz – edző, <a href=\"mailto:posztos.bendi@gmail.com\">posztos.bendi@gmail.com</a><br>Takács Flóra – csapatképviselő</p></div></div><p class=\"btns\"><a class=\"btn btn-bordo\" href=\"https://www.brsz.hu/csapatok.php?csapat_id=835\" target=\"_blank\" rel=\"noopener\">Csapatoldal a BRSZ-en ↗</a> <a class=\"btn btn-ghost-dark\" href=\"https://www.brsz.hu/bajnoksagok.php?bajnoksag_id=1121\" target=\"_blank\" rel=\"noopener\">A bajnokság tabellája és műsora ↗</a> <a class=\"btn btn-ghost-dark\" href=\"edzesrend.html\">Heti edzésrend ↗</a></p>"}, {"id": "bme-roplabda", "rejtett": true, "cim": "BME Röplabda (szabadidős)", "html": "<h2>BME Röplabda – szabadidős röplabda</h2><p>A Röplabda szakosztályon belül működő <b>MűEgyetemi Röplabda</b> közösség 2013 óta szervez edzéseket, mérkőzéseket és tornákat teremben és homokon, verseny- és hobbiszinten – bárkinek, aki szeretne röplabdázni.</p><p>Az edzésekre hétről hétre online lehet jelentkezni; a jelentkezési lapot, az aktuális híreket és a tornák – például a MűEgyetemi Röplabda Kupa – kiírásait a csoport Facebook-oldalán teszik közzé. Kapcsolat: <a href=\"mailto:muer@mafc.hu\">muer@mafc.hu</a></p><p class=\"btns\"><a class=\"btn btn-bordo\" href=\"https://www.facebook.com/muegyetmi.roplabda/\" target=\"_blank\" rel=\"noopener\">Facebook ↗</a> <a class=\"btn btn-bordo\" href=\"https://www.instagram.com/muegyetemi.roplabda/\" target=\"_blank\" rel=\"noopener\">Instagram ↗</a></p>"}] },
  kezilabda: { n: "Kézilabda", eredmeny: "kezilabda", edzes: "Kézilabda", regi: "/kezilabda",
    csapatok: [["Felnőtt csapat", "MAFC Masters Handball", "#felnott"], ["Utánpótlás csapataink", "U12–U16", "#kz-utanpotlas"]],
    utanpotlas: [{"cim": "U12 fiú – gyermekbajnokság", "team": "MAFC", "re": "^Gyermekbajnokság U12", "mk": "U12"}, {"cim": "U14 fiú – gyermekbajnokság", "team": "MAFC", "re": "^Gyermekbajnokság U14", "mk": "U14"}, {"cim": "U16 fiú – II. osztály", "team": "MAFC", "re": "^U16 fiú", "mk": "U16"}],
    blokk: [{"id": "kz-utanpotlas", "rejtett": true, "cim": "Utánpótlás csapataink", "html": "<h2>Utánpótlás csapataink</h2><p>A MAFC kézilabda-utánpótlása az U12-es és U14-es gyermekbajnokságban, valamint az U16-os országos II. osztályban szerepel. A csempére kattintva megnyílik a csapat adatlapja: játékoskeret, tabella, mérkőzések és eredmények.</p><div id=\"up-csapatok\" class=\"teams\"><p class=\"muted\">Csapatok betöltése…</p></div><p class=\"note\">Az edzésidőpontok a <a href=\"edzesrend.html\">MAFC heti edzésrendjében</a> láthatók.</p>"}, {"id": "felnott", "info": {"cim": "Férfi felnőtt csapat – Budapest Férfi II. osztály, 2026/2027", "re": "^Felnőtt férfi", "team": "MAFC", "mk": "felnott"}, "cim": "Felnőtt csapat", "html": "<h2>Felnőtt csapat – MAFC Masters Handball</h2>\n<p>A MAFC felnőtt kézilabdacsapata Masters-korosztályban nemzetközi tornákon képviseli a klubot és Magyarországot: 2025-ben a horvátországi Masters Handball World Cupon, 2026-ban Ostravában szerepelt.</p>\n<div class=\"btns\"><a class=\"btn btn-ghost-dark\" href=\"https://www.facebook.com/reel/2230887274526512/\" target=\"_blank\" rel=\"noopener\">▶ Videó a Facebookon</a><a class=\"btn btn-ghost-dark\" href=\"https://www.facebook.com/reel/1635708374423433/\" target=\"_blank\" rel=\"noopener\">▶ Újabb videó a Facebookon</a></div>\n<div class=\"mafc-gallery-grid team-gal\">\n<figure><img src=\"kepek/kezilabda/masters-csapat.jpg\" alt=\"A MAFC Masters kézilabdacsapat a MAFC címer előtt, magyar zászlóval\" loading=\"lazy\"><figcaption>A MAFC Masters kézilabdacsapat</figcaption></figure>\n<figure><img src=\"kepek/kezilabda/masters-2025-horvatorszag.jpg\" alt=\"MAFC Masters Handball Team 2025 – Masters Handball World Cup, Horvátország\" loading=\"lazy\"><figcaption>MAFC Masters Handball Team 2025 – Masters Handball World Cup, Horvátország</figcaption></figure>\n<figure><img src=\"kepek/kezilabda/masters-ostrava-2026.jpg\" alt=\"MAFC Masters Handball – Ostrava 2026\" loading=\"lazy\"><figcaption>Ostrava, 2026</figcaption></figure>\n<figure><img src=\"kepek/kezilabda/masters-ermesek.jpg\" alt=\"A MAFC Masters csapat tagjai érmekkel és trófeával\" loading=\"lazy\"><figcaption>Éremmel a nyakban – a MAFC Masters csapat</figcaption></figure>\n</div>"}] },
  vizilabda: { n: "Vízilabda", eredmeny: "vizilabda", edzes: "Vízilabda", regi: "/vizilabda",
    honlap: [["https://www.facebook.com/bmewaterpolo", "Facebook", ""], ["https://www.instagram.com/bmewaterpolo/", "Instagram", ""]],
    csapatok: [["Férfi OB II.", "országos bajnokság", "#vz-ob2"], ["Női OB I/B.", "országos bajnokság", "#vz-noi"], ["Budapesti bajnokság", "Gyarmati Dezső felnőtt férfi bajnokság", "#vz-bp"]],
    blokk: [{"id": "vz-ob2", "rejtett": true, "cim": "Férfi OB II.", "info": {"cim": "Férfi OB II. – 2026/2027", "re": "OB II\\.", "team": "MAFC", "mk": "ob2"}, "html": "<h2>Férfi OB II.</h2><p>A MAFC férfi vízilabdacsapata az országos bajnokság másodosztályában (OB II.) szerepel.</p>"}, {"id": "vz-noi", "rejtett": true, "cim": "Női OB I/B.", "info": {"cim": "Női OB I/B. – 2026/2027", "re": "OB I/B", "team": "MAFC", "mk": "noi"}, "html": "<h2>Női OB I/B.</h2><p>A MAFC női vízilabdacsapata az OB I/B. osztályban játszik.</p>"}, {"id": "vz-bp", "rejtett": true, "cim": "Budapesti bajnokság (férfi)", "info": {"cim": "Budapesti bajnokság (férfi) – 2026/2027", "re": "Gyarmati", "team": "MAFC", "mk": "bp"}, "html": "<h2>Budapesti bajnokság (férfi)</h2><p>A MAFC férfi csapata a budapesti Gyarmati Dezső felnőtt férfi bajnokságban is szerepel.</p>"}] },
  atletika: { n: "Atlétika", eredmeny: "atletika", regi: "/atletika1" },
  uszas: { n: "Úszás", edzes: "Úszás", regi: "/uszas1", hirek: ["uszas"],
    honlap: [["https://www.tintahaluszosuli.hu", "Tintahal Úszósuli", "A MAFC úszósulija"], ["https://www.facebook.com/profile.php?id=61551486093166", "Facebook", ""], ["https://www.instagram.com/tintahaluszosuli", "Instagram", ""]] },
  vivas: { n: "Vívás", eredmeny: "vivas", edzes: "Vívás", regi: "/vivas" },
  asztalitenisz: { n: "Asztalitenisz", eredmeny: "asztalitenisz", regi: "/szakosztalyok" },
  tenisz: { n: "Tenisz", regi: "/tenisz" },
  sulyemeles: { n: "Súlyemelés", eredmeny: "sulyemeles", edzes: "Súlyemelés", regi: "/sulyemeles",
    honlap: [["https://mafcsulyemeles.hu", "mafcsulyemeles.hu", ""], ["https://www.facebook.com/mafcssz", "Facebook", ""], ["https://www.instagram.com/mafcweightlifting/", "Instagram", ""]],
    hirek: ["sulyemeles"] },
  ottusa: { n: "Öttusa", regi: "/ottusa" },
  tajfutas: { n: "Tájfutás", ranglista: "data/tajfutas-ranglista.json", regi: "/tajfutas" },
  vitorlazas: { n: "Vitorlázás", regi: "/vitorlas",
    honlap: [["https://vitorlazz.hu", "vitorlazz.hu", "A Műegyetemi Vitorlás Klub honlapja"], ["https://www.facebook.com/mafcvitorlastabor", "Facebook", ""], ["https://sites.google.com/site/mafcmvk/", "MAFC MVK korábbi oldala", "A vitorlás klub korábbi honlapja"]],
    hirek: ["vitorlas"] },
  floorball: { n: "Floorball", edzes: "Floorball", regi: "/floorball" },
  fallabda: { n: "Fallabda", edzes: "Fallabda", regi: "/fallabda" },
  aerobik: { n: "Aerobik", edzes: "Aerobik", regi: "/aerobik", bem: {"lede": "Szabadidős aerobik a MAFC Szabadidő szakosztályában – jó hangulatú kis csapat, amely szívesen fogad új tagokat.", "html": "<h2>Bemutatkozás</h2>\n<p>2011 óta a Műegyetemi Atlétikai és Football Club Szabadidő szakosztályának aerobik-tanfolyamvezetője Dr. Cséfalvay Edit. Aerobik-sportoktatói oklevelét a Semmelweis Egyetem Testnevelési és Sporttudományi Karán (TF) szerezte 2011-ben.</p>\n<p>Az aerobikórákat jelenleg a BME ÉL csarnokban, az emeleti „Dühöngőben”, illetve az alagsori kisteremben tartjuk.</p>\n<p>Az órák a klasszikus aerobikórára épülnek: fejlesztjük a koordinációs képességet, a ritmusérzéket és az állóképességet. Az órák keretében koreográfiás aerobik, erősítő, alakformáló, boksz-, zsírégető, labdás és súlyzós edzések, step aerobik, továbbá gerinctorna-gyakorlatok kerülnek terítékre. Az óra elengedhetetlen része a megfelelő bemelegítés és az óra végi nyújtás – valamint a jó hangulat!</p>\n<p><strong>A MAFC aerobik kellemes szabadidős mozgásforma, a jó hangulatú kis csapat szívesen veszi új tagok csatlakozását!</strong></p>"} },
  aikido: { n: "Aikido", edzes: "Aikido", bem: {"lede": "Aikido a Műegyetemen 1989 óta – testnevelésként is választható harcművészet, kezdőtől haladó szintig.", "html": "<h2>Aikido – az ellent nem állás művészete</h2>\n<p>Ősi alapokon nyugvó modern önvédelmi rendszer, amely egyszerre harcművészet, életmód és önvédelem. Származási helye Japán. Célja az ellenfél támadási energiájának kihasználása és önmagára történő visszafordítása a technikák végrehajtása közben; pusztakezes és eszközös elemeket is tartalmaz.</p>\n<p>A klub 1989 őszén alakult meg a BME-n. Először a Vásárhelyi DSK keretein belül működött, majd 1991 őszén került a MAFC-hoz, ahol azóta is sikeresen működik. 1994 őszétől testnevelésként is választható.</p>\n<p>Az elmúlt években nagyon sok diák, tanár és külsős fordult meg az edzéseken, és ismerkedett hosszabb-rövidebb ideig e harcművészet mozgásanyagával. Tagjaink heti rendszerességgel csiszolhatják tudásukat az edzéseken, és edzőtáborokban is részt veszünk. Csoportjaink a kezdőtől a haladóig minden szinten fejlődési lehetőséget nyújtanak; tudásukról a rendszeres vizsgákon adhatnak számot. Kapcsolatrendszerünk belföldön és külföldön is szerteágazó.</p>\n"} },
  buvar: { n: "Búvár" },
  vizisport: { n: "Vízisport",
    helyszin: { cim: "MAFC vízitelep, 2131 Göd, Bischof házaspár utca 8.", reszlet: "Göd belterület, 419 helyrajzi szám. A telep a Duna-parton, a gödi strand szomszédságában, a Bischof házaspár utca és a Jávorka Sándor utca között fekszik.", terkep: "assets/terkep-god-vizitelep.svg", osm: "https://www.openstreetmap.org/?mlat=47.68024&mlon=19.12763#map=17/47.68024/19.12763" } }
};
const VEZETOK = [["aerobik", "Aerobik", "Dr. Cséfalvay Edit", "szakosztályvezető", "csefalvay.edit@gpk.bme.hu"], ["aikido", "Aikido / Shotokan karate", "Vass Zoltán", "szakosztályvezető", "vzoltanf@gmail.com"], ["asztalitenisz", "Asztalitenisz", "Dobi László", "szakosztályvezető", "dobi.laszlo87@gmail.com"], ["atletika", "Atlétika", "Kurucz Gergely", "szakosztályvezető", "gergely.kurucz@gmail.com"], ["buvar", "Búvárklub", "Dr. Szieberth Dénes", "szakosztályvezető", "dinogep@gmail.com"], ["fallabda", "Fallabda", "Dr. Martinek Péter", "szakosztályvezető", "martinek.peter@vik.bme.hu"], ["floorball", "Floorball", "Dr. Knolmár Marcell", "szakosztályvezető", "knolmar@vkkt.bme.hu"], ["kezilabda", "Kézilabda", "Dr. Györke Gábor", "szakosztályvezető", "gyorke.gabor@mafc.hu"], ["kosarlabda", "Kosárlabda – MAFC-Martos", "Dr. Horváth Géza", "szakosztályvezető", "ugyved.horvath.geza@gmail.com"], ["kosarlabda", "Kosársuli", "Kangyal Gergő", "szakosztályvezető", "kangyal.gergo@mafc.hu"], ["kosarlabda", "Kosársuli", "Papp Zsolt", "ügyintéző", "papp.zsolt@mafc.hu"], ["ottusa", "Öttusa", "Krasznai Gabriella", "szakosztályvezető", "akgabesz@gmail.com"], ["roplabda", "Röplabda – férfi", "Posztós Bendegúz", "szakosztályvezető", "posztos.bendi@gmail.com"], ["roplabda", "Röplabda – MAFC-Kármán", "Szabó Gábor", "szakosztályvezető", "szab.gab12@gmail.com"], ["roplabda", "Röplabda – MAFC-Kármán", "Nonn Szabolcs", "szakosztályvezető", "nonnszabi@gmail.com"], ["roplabda", "Röplabda – MAFC-Schönherz", "Merth Attila", "szakosztályvezető", "merth.attila@mafc.hu"], ["roplabda", "Röplabda – MAFC-Vásárhelyi", "Csizmadia Péter", "szakosztályvezető", "csizmpeti@gmail.com"], ["roplabda", "Strandröplabda", "Posztós Bendegúz", "szakosztályvezető", "posztos.bendi@gmail.com"], ["sulyemeles", "Súlyemelés", "Orosz Péter", "szakosztályvezető", "orosz.peter@mafc.hu"], ["sulyemeles", "Súlyemelés", "Iffy Attila", "kapcsolattartó", "laciattilaiffy@gmail.com"], ["tajfutas", "Tájfutás", "Török Imre", "szakosztályvezető", "toreny73@gmail.com"], ["tenisz", "Tenisz", "Kószó Tamás", "szakosztályvezető", "koszotamas75@gmail.com"], ["uszas", "Úszósuli (Tintahal)", "Karsai Gergő", "szakosztályvezető", "karsai.gergo@mafc.hu"], ["vitorlazas", "Vitorlázás", "Meszéna Zsolt", "szakosztályvezető", "meszena@gmail.com"], ["vivas", "Vívás", "Szabó Edina", "szakosztályvezető", "szabo.edina@mafc.hu"], ["vizilabda", "Vízilabda – MAFC-BME", "Csigó Tibor", "szakosztályvezető", "csigo.tibor@mafc.hu"], ["vizisport", "Vízisport", "Dr. Slezsák István", "szakosztályvezető", "i.slezsak@gmail.com"]];
const KIEMELT = [
  { cim: "Judik Zoltán: Hét évtized a teremtő tenyerén", datum: "2026-10-22", forras: "Nemzeti Sport", url: "https://www.nemzetisport.hu/kepessport/2026/10/judik-zoltan-het-evtized-a-teremto-tenyeren", sport: "kosarlabda",
    lead: "A 93 éves Judik Zoltán, a MAFC egykori kosárlabdázója, a Műegyetemen szerzett 70 éves diplomájáról, a MAFC-os csapattársakkal tartott jubileumról és az 1956-os évről mesél." }
];
const TAB_SPORTS = ["asztalitenisz", "kezilabda", "kosarlabda", "roplabda", "vivas", "vizilabda"]; // ABC-sorrend

const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const safeUrl = u => /^(https?:\/\/|kepek\/)/i.test(u || "") ? u : "#";
const fmtDate = d => { const x = new Date(d.length <= 10 ? d + "T12:00:00" : d); return isNaN(x) ? "" : `${x.getFullYear()}. ${MON[x.getMonth()]} ${x.getDate()}.`; };
const todayISO = () => { const t = new Date(); return new Date(t.getTime() - t.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const isMafc = n => /(^|[^A-Za-z])MAFC/.test(n || "");

/* ---------- adatbetöltés (egyszer) ---------- */
let _res, _sched, _news;
function loadResults() {
  return _res ??= fetch(EREDMENYFIGYELO, { cache: "no-cache" }).then(r => r.text()).then(t => {
    const m = t.match(/<script id="mafc-data" type="application\/json">([\s\S]*?)<\/script>/);
    if (!m) throw new Error("nincs adat");
    return JSON.parse(m[1]);
  });
}
function loadSchedule() {
  return _sched ??= fetch(EDZESREND, { cache: "no-cache" }).then(r => r.text()).then(t => {
    const m = t.match(/^const DATA=(\{.*?\});\s*$/m);
    if (!m) throw new Error("nincs edzésrend");
    const D = JSON.parse(m[1]);
    D.stats = [...t.matchAll(/class="stat"><b>(\d+)<\/b><span>([^<]+)/g)].map(x => [x[1], x[2]]).slice(0, 4);
    return D;
  });
}
function loadNews() {
  return _news ??= fetch("data/hirek.json", { cache: "no-cache" }).then(r => r.json());
}

/* ---------- eredmények ---------- */
function outcome(m) {
  if (m.status !== "final" || !m.score) return "";
  const [a, b] = m.score.split(/[-:–]/).map(x => parseInt(x, 10));
  if (isNaN(a) || isNaN(b)) return "";
  const home = isMafc(m.home), away = isMafc(m.away);
  if (home === away) return "";
  const mine = home ? a : b, their = home ? b : a;
  return mine > their ? "W" : mine < their ? "L" : "D";
}
function resultsTable(D, sport, limit) {
  if (sport === "atletika") {
    const list = (D.athletics || []).slice().sort((a, b) => b.date.localeCompare(a.date) || (a.place || 99) - (b.place || 99)).slice(0, limit);
    if (!list.length) return `<p class="empty">Ebben a szezonban még nincs rögzített eredmény.</p>`;
    return `<table class="t rt"><thead><tr><th scope="col">Dátum</th><th scope="col">Versenyző</th><th scope="col" class="hide-m">Verseny</th><th scope="col" class="r">Eredmény</th></tr></thead><tbody>` +
      list.map(x => `<tr><td>${fmtDate(x.date)}</td><td><b>${esc(x.athlete)}</b><br><span class="muted">${esc([x.age, x.event].filter(Boolean).join(" · "))}</span><span class="show-m muted">${esc(x.competition)}</span></td><td class="hide-m"><a href="${esc(safeUrl(x.url))}" rel="noopener">${esc(x.competition)}</a></td><td class="r"><b>${esc(x.result || "")}</b>${x.place ? `<br><span class="badge ${x.place <= 3 ? "w" : "d"}">${x.place}. hely</span>` : ""}</td></tr>`).join("") + `</tbody></table>`;
  }
  if (sport === "vivas" || sport === "sulyemeles") {
    const list = (sport === "vivas" ? D.fencing : D.lifts).slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit);
    if (!list.length) return `<p class="empty">Ebben a szezonban még nincs rögzített eredmény.</p>`;
    return `<table class="t rt"><thead><tr><th scope="col">Dátum</th><th scope="col">Versenyző</th><th scope="col" class="hide-m">Verseny</th><th scope="col" class="r">Helyezés</th></tr></thead><tbody>` +
      list.map(x => `<tr><td>${fmtDate(x.date)}</td><td><b>${esc(x.athlete)}</b><br><span class="muted">${esc(x.category)}</span><span class="show-m muted">${esc(x.competition)}</span></td><td class="hide-m"><a href="${esc(safeUrl(x.url))}" rel="noopener">${esc(x.competition)}</a></td><td class="r score">${x.place ? x.place + "." : "–"}${x.field ? ` <span class="muted">/ ${x.field}</span>` : ""}</td></tr>`).join("") + `</tbody></table>`;
  }
  const list = D.matches.filter(m => m.sport === sport && m.status === "final").sort((a, b) => (b.date + (b.time || "")).localeCompare(a.date + (a.time || ""))).slice(0, limit);
  if (!list.length) return `<p class="empty">Ebben a szezonban még nincs lejátszott mérkőzés.</p>`;
  return `<table class="t rt"><thead><tr><th scope="col">Dátum</th><th scope="col">Mérkőzés</th><th scope="col" class="hide-m">Bajnokság</th><th scope="col" class="r">Eredmény</th></tr></thead><tbody>` +
    list.map(m => {
      const o = outcome(m), cls = o === "W" ? "w" : o === "L" ? "l" : "d";
      const lab = o === "W" ? "GY" : o === "L" ? "V" : o === "D" ? "D" : "";
      return `<tr><td>${fmtDate(m.date)}</td><td>${isMafc(m.home) ? `<b>${esc(m.home)}</b>` : esc(m.home)} – ${isMafc(m.away) ? `<b>${esc(m.away)}</b>` : esc(m.away)}<span class="show-m muted">${esc(m.competition)}</span></td><td class="muted hide-m">${esc(m.competition)}</td><td class="r"><a class="score" href="${esc(safeUrl(m.url))}" rel="noopener">${esc(m.score)}</a>${lab ? `<span class="badge ${cls}">${lab}</span>` : ""}</td></tr>`;
    }).join("") + `</tbody></table>`;
}
const nowHM = () => { const n = new Date(); return String(n.getHours()).padStart(2, "0") + ":" + String(n.getMinutes()).padStart(2, "0"); };
function upcoming(D, sport) {
  const t = todayISO(), d3 = new Date(t + "T12:00:00"); d3.setDate(d3.getDate() + 3);
  const end = d3.toISOString().slice(0, 10);
  const all = D.matches.filter(m => m.sport === sport && (m.status === "scheduled" || m.status === "pending") && m.date >= t && !(m.date === t && m.time && m.time < nowHM()))
    .sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")));
  const soon = all.filter(m => m.date <= end);
  return { soon, first: all[0] };
}
const DAYNAME = ["vasárnap", "hétfő", "kedd", "szerda", "csütörtök", "péntek", "szombat"];
function dayLabel(d) {
  const t = todayISO(), x = new Date(d + "T12:00:00"), diff = Math.round((x - new Date(t + "T12:00:00")) / 864e5);
  const base = `${MON[x.getMonth()]} ${x.getDate()}., ${DAYNAME[x.getDay()]}`;
  return diff === 0 ? "Ma · " + base : diff === 1 ? "Holnap · " + base : base;
}
const mnKey = m => `${m.date}|${m.home}|${m.away}`;
// Meccsnap: csak budapesti mérkőzés (hazai, vagy budapesti cím)
const mnBp = m => !!m && (m.hazai || m.budapest || /budapest/i.test(m.cim || "") || /^1\d{3}\b/.test((m.cim || "").trim()));
function nextCard(D, sport, mn, shown) {
  const name = SZ[sport]?.n || "", { soon, first } = upcoming(D, sport);
  const byKey = new Map((mn || []).filter(c => mnBp(c.meccs)).map(c => [mnKey(c.meccs), c]));
  const li = m => { if (shown) shown.add(mnKey(m)); const c = byKey.get(mnKey(m)); return `<li><span class="day">${dayLabel(m.date)}${m.time ? " · " + esc(m.time) : ""}</span><b>${esc(m.home)} – ${esc(m.away)}</b><span>${esc(m.competition)}</span>${c ? mnBtns(c) : ""}</li>`; };
  if (soon.length) return `<span class="eyebrow">A következő 3 nap · ${esc(name)}</span><ul>${soon.slice(0, 6).map(li).join("")}</ul>${soon.length > 6 ? `<span>és további ${soon.length - 6} mérkőzés</span>` : ""}<a href="${EF_LINK}">Teljes menetrend →</a>`;
  if (first) return `<span class="eyebrow">A következő 3 napban nincs mérkőzés · ${esc(name)}</span><span>A legközelebbi:</span><ul>${li(first)}</ul><a href="${EF_LINK}">Teljes menetrend →</a>`;
  return `<span class="eyebrow">Következő mérkőzések · ${esc(name)}</span><b>Nincs kiírt mérkőzés</b><span>A naptár az Eredményfigyelőben frissül.</span><a href="${EF_LINK}">Teljes menetrend →</a>`;
}

/* ---------- Meccsnaptár: a következő 7 nap budapesti mérkőzései, szakosztályonként ---------- */
const MNT_DAYS = 7;
// budapesti: hazai MAFC-meccs, budapesti bajnokság, vagy budapesti helyszín
const mntBp = (m, h) => { const c = ((h && h.cim) || "").trim(); return c ? /budapest/i.test(c) || /^1\d{3}\b/.test(c) : isMafc(m.home) || /Budapest/.test(m.competition || ""); };
function mntList(D, H, sport) {
  const t = todayISO(), e = new Date(t + "T12:00:00"); e.setDate(e.getDate() + MNT_DAYS);
  const end = e.toISOString().slice(0, 10), seen = new Set();
  const nowT = new Date().toLocaleTimeString("hu-HU", { timeZone: "Europe/Budapest", hour: "2-digit", minute: "2-digit" });
  return (D.matches || []).filter(m => m.sport === sport && m.status !== "final" && m.date >= t && m.date <= end && !(m.date === t && m.time && m.time < nowT) && (isMafc(m.home) || isMafc(m.away)))
    .map(m => { const k = `${m.date}|${m.home}|${m.away}`, h = (H || {})[k] || {}; return { ...m, k, helyszin: h.helyszin || "", cim: h.cim || "", hazai: isMafc(m.home), bp: mntBp(m, h) }; })
    .filter(m => m.bp && !seen.has(m.k) && seen.add(m.k))
    .sort((a, b) => (a.date + (a.time || "99")).localeCompare(b.date + (b.time || "99")));
}
function mntItem(m, i) {
  const c = { cim: "MAFC", kulcs: m.sport };
  const place = mnPlace(m), route = place ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(place + (/budapest/i.test(place) ? "" : ", Budapest"))}` : "";
  const nm = n => isMafc(n) ? `<b>${esc(n)}</b>` : esc(n);
  return `<article class="mn-mini">
<div class="mn-mini-top"><span class="eyebrow">${esc(dayLabel(m.date))}${m.time ? " · " + esc(m.time) : ""}</span><span class="mn-badge${m.hazai ? " home" : ""}">${m.hazai ? "Hazai" : "Vendég"}</span></div>
<span class="mn-mini-teams">${nm(m.home)} – ${nm(m.away)}</span>
<span class="mn-mini-when">${esc(m.competition)}${m.helyszin ? ` · ${esc(m.helyszin)}` : ""}${!m.time ? " · kezdés még nincs megerősítve" : ""}</span>
<div class="mn-mini-btns"><button type="button" class="mnt-ics" data-i="${i}">📅 Naptárba</button><a href="${esc(mnGcal(c, m))}" target="_blank" rel="noopener">Google Naptár ↗</a>${route ? `<a href="${esc(route)}" target="_blank" rel="noopener">Útvonal ↗</a>` : ""}${m.url ? `<a href="${esc(safeUrl(m.url))}" target="_blank" rel="noopener">Részletek ↗</a>` : ""}</div>
</article>`;
}
// box: a doboz eleme; sport: szakosztály-kulcs; a lista az elemhez kötve marad a naptárletöltéshez
function mntRender(box, D, H, sport) {
  const L = mntList(D, H, sport), name = SZ[sport]?.n || "";
  box._mnt = L;
  box.innerHTML = `<h3 class="mn-side-h">Meccsnaptár · ${esc(name)} <span>a következő ${MNT_DAYS} nap budapesti mérkőzései – gyere el, szurkolj!</span></h3>` +
    (L.length ? `<div class="mn-grid">${L.slice(0, 8).map(mntItem).join("")}</div>${L.length > 8 ? `<p class="mnt-more">és további ${L.length - 8} mérkőzés</p>` : ""}`
      : `<p class="mnt-empty">A következő ${MNT_DAYS} napban nincs budapesti ${esc(name.toLowerCase())}mérkőzésünk.</p>`) +
    `<a class="mnt-all" href="${EF_LINK}">Teljes menetrend →</a>`;
  if (!box._mntClick) { box._mntClick = true; box.addEventListener("click", e => { const b = e.target.closest(".mnt-ics"); if (!b) return; const m = box._mnt[+b.dataset.i]; if (m) mnDownload({ cim: "MAFC", kulcs: m.sport }, m); }); }
}
/* ---------- meccsnapi kártyák (data/meccsnap.json, tools/meccsnap.js) ---------- */
let _mn;
const loadMeccsnap = () => _mn ??= fetch("data/meccsnap.json", { cache: "no-cache" }).then(r => r.json());
const mnPad = n => String(n).padStart(2, "0");
function mnTimes(m) {
  const d = m.date.replace(/-/g, "");
  if (!m.time) { const x = new Date(m.date + "T12:00:00"); x.setDate(x.getDate() + 1); return { allDay: true, start: d, end: x.toISOString().slice(0, 10).replace(/-/g, "") }; }
  const [h, mi] = m.time.split(":").map(Number), e = h + 2;
  const x = new Date(m.date + "T12:00:00"); if (e >= 24) x.setDate(x.getDate() + 1);
  return { allDay: false, start: `${d}T${mnPad(h)}${mnPad(mi)}00`, end: `${x.toISOString().slice(0, 10).replace(/-/g, "")}T${mnPad(e % 24)}${mnPad(mi)}00` };
}
const mnPlace = m => [m.helyszin, m.cim].filter(Boolean).join(", ");
function mnDetails(c, m) {
  return [`${c.cim} – ${m.competition}`, m.note, c.kozvetites ? `Élő közvetítés: ${c.kozvetites}` : "", m.url ? `Részletek: ${m.url}` : "", "MAFC – https://sarikzoltan-mafc.github.io/mksz-export/mafc-honlap/"].filter(Boolean).join("\n");
}
function mnIcs(c, m) {
  const t = mnTimes(m), e = s => String(s || "").replace(/[\\;,]/g, x => "\\" + x).replace(/\n/g, "\\n");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const dt = (k, v) => t.allDay ? `${k};VALUE=DATE:${v}` : `${k};TZID=Europe/Budapest:${v}`;
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//MAFC//Meccsnap//HU", "CALSCALE:GREGORIAN",
    "BEGIN:VTIMEZONE", "TZID:Europe/Budapest",
    "BEGIN:STANDARD", "DTSTART:19701025T030000", "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU", "TZOFFSETFROM:+0200", "TZOFFSETTO:+0100", "TZNAME:CET", "END:STANDARD",
    "BEGIN:DAYLIGHT", "DTSTART:19700329T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU", "TZOFFSETFROM:+0100", "TZOFFSETTO:+0200", "TZNAME:CEST", "END:DAYLIGHT", "END:VTIMEZONE",
    "BEGIN:VEVENT", `UID:${c.kulcs}-${m.date}-${(m.home + m.away).replace(/[^A-Za-z0-9]/g, "")}@mafc.hu`, `DTSTAMP:${stamp}`,
    dt("DTSTART", t.start), dt("DTEND", t.end), `SUMMARY:${e(`${m.home} – ${m.away}`)}`, `LOCATION:${e(mnPlace(m))}`, `DESCRIPTION:${e(mnDetails(c, m))}`,
    m.url ? `URL:${m.url}` : "", "END:VEVENT", "END:VCALENDAR"].filter(Boolean).join("\r\n") + "\r\n";
}
function mnGcal(c, m) {
  const t = mnTimes(m);
  const q = new URLSearchParams({ action: "TEMPLATE", text: `${m.home} – ${m.away}`, dates: `${t.start}/${t.end}`, details: mnDetails(c, m), location: mnPlace(m) });
  if (!t.allDay) q.set("ctz", "Europe/Budapest");
  return "https://calendar.google.com/calendar/render?" + q;
}
function meccsnapCard(c, i) {
  const m = c.meccs;
  if (!m) return `<article class="mn-card"><span class="eyebrow">${esc(c.cim)}</span><b class="mn-teams">Nincs kiírt mérkőzés</b><p class="mn-sub">Amint a szövetség kiírja a következő meccset, itt megjelenik.</p></article>`;
  const place = mnPlace(m);
  const map = m.lat != null ? `<iframe class="mn-map" title="Térkép: ${esc(m.helyszin)}" loading="lazy" src="https://www.openstreetmap.org/export/embed.html?bbox=${m.lon - 0.006}%2C${m.lat - 0.003}%2C${m.lon + 0.006}%2C${m.lat + 0.003}&amp;layer=mapnik&amp;marker=${m.lat}%2C${m.lon}"></iframe>` : "";
  const route = place ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(m.lat != null ? `${m.lat},${m.lon}` : place)}` : "";
  const osm = m.lat != null ? `https://www.openstreetmap.org/?mlat=${m.lat}&mlon=${m.lon}#map=17/${m.lat}/${m.lon}` : place ? `https://www.openstreetmap.org/search?query=${encodeURIComponent(place)}` : "";
  return `<article class="mn-card">
<span class="eyebrow">${esc(c.cim)}</span>
<div class="mn-when">${esc(dayLabel(m.date))}${m.time ? ` · <b>${esc(m.time)}</b>` : " · <i>kezdés még nincs megerősítve</i>"}<span class="mn-badge${m.hazai ? " home" : ""}">${m.hazai ? "Hazai meccs" : "Idegenben"}</span></div>
<b class="mn-teams">${esc(m.home)} – ${esc(m.away)}</b>
<span class="mn-sub">${esc(m.competition)}</span>
<div class="mn-place">${m.helyszin ? `<b>${esc(m.helyszin)}</b>${m.cim ? `<span>${esc(m.cim)}</span>` : ""}` : `<span>A helyszínt a szövetségi oldalon találod.</span>`}</div>
${map}
${m.note ? `<p class="mn-note">${esc(m.note)}</p>` : ""}
<div class="mn-btns">
<button type="button" class="btn btn-bordo mn-ics" data-i="${i}">Naptárba (.ics)</button>
<a class="btn btn-ghost-light" href="${esc(mnGcal(c, m))}" target="_blank" rel="noopener">Google Naptár ↗</a>
${c.kozvetites ? `<a class="btn btn-live" href="${esc(safeUrl(c.kozvetites))}" target="_blank" rel="noopener">● ${esc(c.kozvetitesNev || "Élő közvetítés")} ↗</a>` : ""}
${route ? `<a class="btn btn-ghost-light" href="${esc(route)}" target="_blank" rel="noopener">Útvonal ↗</a>` : ""}
${osm && !map ? `<a class="btn btn-ghost-light" href="${esc(osm)}" target="_blank" rel="noopener">Térkép ↗</a>` : ""}
${m.url ? `<a class="mn-link" href="${esc(safeUrl(m.url))}" target="_blank" rel="noopener">Részletek a szövetség oldalán ↗</a>` : ""}
</div></article>`;
}
// kompakt elemek a főoldal jobb oszlopába
function mnBtns(c) {
  const m = c.meccs, place = mnPlace(m);
  const route = place ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(m.lat != null ? `${m.lat},${m.lon}` : place)}` : "";
  return `<div class="mn-mini-btns"><button type="button" class="mn-ics" data-k="${esc(c.kulcs)}">📅 Naptárba</button><a href="${esc(mnGcal(c, m))}" target="_blank" rel="noopener">Google Naptár ↗</a>${route ? `<a href="${esc(route)}" target="_blank" rel="noopener">Útvonal ↗</a>` : ""}${m.url ? `<a href="${esc(safeUrl(m.url))}" target="_blank" rel="noopener">Részletek ↗</a>` : ""}</div>`;
}
function meccsnapMini(c) {
  const m = c.meccs; if (!m) return "";
  return `<article class="mn-mini">
<div class="mn-mini-top"><span class="eyebrow">${esc(c.cim)}</span><span class="mn-badge${m.hazai ? " home" : ""}">${m.hazai ? "Hazai" : "Idegenben"}</span></div>
<b class="mn-mini-teams">${esc(m.home)} – ${esc(m.away)}</b>
<span class="mn-mini-when">${esc(dayLabel(m.date))}${m.time ? ` · <b>${esc(m.time)}</b>` : " · kezdés még nincs megerősítve"}${m.helyszin ? ` · ${esc(m.helyszin)}` : ""}</span>
${mnBtns(c)}
</article>`;
}
function mnDownload(c, mm) {
  const m = mm || c.meccs, url = URL.createObjectURL(new Blob([mnIcs(c, m)], { type: "text/calendar;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: `MAFC-${m.date}-${c.kulcs}.ics` });
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
function renderMeccsnap(el, sport) {
  if (!el) return;
  loadMeccsnap().then(J => {
    const cards = (J.kartyak || []).filter(c => (!sport || c.sport === sport) && mnBp(c.meccs));
    if (!cards.length) return;
    el.querySelector(".mn-grid").innerHTML = cards.map(meccsnapCard).join("");
    el.hidden = false;
    el.addEventListener("click", e => {
      const b = e.target.closest(".mn-ics"); if (!b) return;
      const c = cards[+b.dataset.i], m = c.meccs;
      const url = URL.createObjectURL(new Blob([mnIcs(c, m)], { type: "text/calendar;charset=utf-8" }));
      const a = Object.assign(document.createElement("a"), { href: url, download: `MAFC-${m.date}-${c.kulcs}.ics` });
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
    });
  }).catch(() => {});
}

function updatedLine(D) {
  if (!D.updated) return "";
  const u = new Date(D.updated);
  return `Frissítve: ${fmtDate(D.updated)} ${String(u.getHours()).padStart(2, "0")}:${String(u.getMinutes()).padStart(2, "0")}.`;
}

/* ---------- hírek ---------- */
function newsPic(n, cls) {
  const fb = `assets/kep-${["kosarlabda", "roplabda", "sulyemeles", "vitorlazas", "uszas"].includes(n.sport) ? n.sport : "klub"}.svg`;
  return n.image ? `<img class="photo" src="${esc(safeUrl(n.image))}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${fb}'">` : `<img class="photo" src="${fb}" alt="">`;
}
function newsCard(n) {
  const host = (n.link.match(/^https?:\/\/(?:www\.)?([^/]+)/) || [])[1] || "";
  return `<article><a class="pic" href="${esc(safeUrl(n.link))}" tabindex="-1" aria-hidden="true">${newsPic(n)}</a>
<span class="tag">${esc((n.team || n.tag || "").toUpperCase())} · ${fmtDate(n.date)}</span>
<h3><a href="${esc(safeUrl(n.link))}">${esc(n.title)}</a></h3>
${n.excerpt ? `<p>${esc(n.excerpt)}</p>` : ""}
${host ? `<a class="src" href="${esc(safeUrl(n.link))}">Tovább: ${esc(host)} ↗</a>` : ""}</article>`;
}
function newsItem(n) {
  const host = (n.link.match(/^https?:\/\/(?:www\.)?([^/]+)/) || [])[1] || "";
  return `<a class="item" href="${esc(safeUrl(n.link))}"><span class="thumb">${newsPic(n)}</span><span><span class="tag" style="color:var(--bordo);font-size:13px;font-weight:600">${esc(n.team || n.tag || "")} · ${fmtDate(n.date)} · ${esc(host)}</span><b>${esc(n.title)}</b></span></a>`;
}
/* forrásonként a legfrissebb, majd dátum szerint */
function pickNews(items, sources, limit, perSource) {
  const seen = {}, out = [];
  items.slice().sort((a, b) => b.date.localeCompare(a.date)).forEach(n => {
    if (sources && !sources.includes(n.src)) return;
    seen[n.src] = (seen[n.src] || 0) + 1;
    if (seen[n.src] <= perSource) out.push(n);
  });
  return out.slice(0, limit);
}

/* ---------- edzésrend ---------- */
function schedStats(S) {
  const mins = S.S.reduce((s, x) => { const [a, b] = [x.a, x.b].map(t => { const [h, m] = t.split(":").map(Number); return h * 60 + m; }); return s + Math.max(0, b - a); }, 0);
  return { sz: Object.keys(S.SP).length, edzes: S.S.length, hely: new Set(S.S.map(x => x.v)).size, ora: Math.round(mins / 60) };
}
// edzők egy csoporthoz az edzésrendből (opts.coach: kiírja; opts.noCoach: ezeknél a csoportoknál nem)
function schedCoaches(S, keys, g) {
  const c = [...new Set(S.S.filter(x => keys.includes(x.s) && x.g === g).flatMap(x => x.c || []))];
  const fit = [...new Set(S.S.filter(x => keys.includes(x.s) && x.g === g + " – erőnléti").flatMap(x => x.c || []))].filter(n => !c.includes(n));
  return { c, fit };
}
function schedTiles(S, prefix, filt, opts = {}) {
  const keys = Object.keys(S.SP).filter(k => S.SP[k].n.split(" – ")[0] === prefix);
  const rows = S.S.filter(x => keys.includes(x.s) && (!filt || filt(x.g))).sort((a, b) => a.d - b.d || a.a.localeCompare(b.a));
  const groups = new Map();
  rows.forEach(x => { if (!groups.has(x.g)) groups.set(x.g, []); groups.get(x.g).push(x); });
  const age = g => +((g.match(/U(\d+)/) || [0, 99])[1]);
  const list = [...groups.entries()].sort((a, b) => age(a[0]) - age(b[0]) || a[0].localeCompare(b[0], "hu"));
  return list.map(([g, xs]) => {
    const places = [...new Set(xs.map(x => (S.V[x.v] || {}).n).filter(Boolean))];
    const co = opts.coach && !(opts.noCoach && opts.noCoach.test(g)) ? schedCoaches(S, keys, g) : { c: [], fit: [] };
    const coTxt = (co.c.length ? `Edző: ${co.c.join(", ")}` : "") + (co.fit.length ? `${co.c.length ? " · " : ""}Erőnléti edző: ${co.fit.join(", ")}` : "");
    return `<div class="card tile-btn" role="button" tabindex="0" aria-expanded="false" data-g="${esc(g)}"${coTxt ? ` data-edzo="${esc(coTxt)}"` : ""}><b>${esc(g)}</b>${coTxt ? `<span class="tile-coach">${esc(coTxt)}</span>` : ""}<span class="muted">${xs.length} edzés hetente</span><ul class="tile-times">${xs.map(x => `<li>${DAYS_LONG[x.d] || ""} ${esc(x.a)}–${esc(x.b)}</li>`).join("")}</ul><span class="tile-place">${places.map(esc).join("<br>")}</span><span class="more">Csapatadatok →</span></div>`;
  }).join("");
}
/* ---------- utánpótlás-csapat adatlap (Eredményfigyelő: mérkőzések + hunvolley tabellák) ---------- */
function upTeam(g) {
  const age = (g.match(/U(\d+)/) || [])[1];
  const team = /piros/i.test(g) ? "MAFC Piros" : /NLG/.test(g) ? "MAFC-NLG" : "MAFC";
  return { age, team };
}
function upDetail(D, g, sport, R, o) {
  const { age, team } = o ? { age: "", team: o.team } : upTeam(g);
  if (!o && !age) return `<p class="muted">Ehhez a csoporthoz nincs bajnoki adat.</p>`;
  const re = o ? new RegExp(o.re) : new RegExp(`\\bU${age}\\b`);
  const ms = D.matches.filter(m => m.sport === sport && re.test(m.competition) && (m.home === team || m.away === team));
  const res = ms.filter(m => m.status === "final" && m.score).sort((a, b) => (b.date + (b.time || "")).localeCompare(a.date + (a.time || "")));
  const today = new Date().toISOString().slice(0, 10);
  const open_ = ms.filter(m => m.status !== "final").sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")));
  const next = open_.filter(m => m.date >= today), wait = open_.filter(m => m.date < today);
  const diff = m => { const [h, a] = m.score.split("-").map(Number); return m.home === team ? h - a : a - h; };
  const won = m => diff(m) > 0;
  const w = res.filter(won).length, dr = res.filter(m => diff(m) === 0).length;
  // a tabellában a csapatnév írásmódja eltérhet (pl. „MAFC Kármán” – „MAFC-Kármán”)
  const same = (a, b) => a === b || String(a).replace(/[\s-]+/g, " ") === String(b).replace(/[\s-]+/g, " ");
  const tabs = (D.tables || []).filter(t => t.sport === sport && re.test(t.competition) && t.rows.some(r => same(r.team, team)))
    .sort((a, b) => (a.final === b.final ? 0 : a.final ? 1 : -1));
  const comps = [...new Set(ms.map(m => m.competition))];
  const nm = n => same(n, team) ? `<b>${esc(n)}</b>` : esc(n);
  let h = o && !o.close ? `<div class="up-head"><h3>${esc(g)}</h3></div>` : `<div class="up-head"><h3>${esc(g)}${o && o.close ? "" : ` <span class="muted">· ${esc(team)}</span>`}</h3><button type="button" class="up-close" aria-label="Bezárás">×</button></div>`;
  h += `<div class="up-stats"><div><b>${res.length}</b><span>lejátszott</span></div><div><b>${w}</b><span>győzelem</span></div>${dr ? `<div><b>${dr}</b><span>döntetlen</span></div>` : ""}<div><b>${res.length - w - dr}</b><span>vereség</span></div><div><b>${next.length}</b><span>hátralévő</span></div></div>`;
  if (comps.length) h += `<p class="muted">Bajnokság: ${comps.map(esc).join(" · ")}</p>`;
  const mks = o && Array.isArray(o.mk) ? o.mk : [o && o.mk ? o.mk : `${age}|${team}`];
  const edzok = o && o.edzo ? [o.edzo] : [...new Set(mks.map(x => R && R.csapatok && R.csapatok[x] && R.csapatok[x].edzo).filter(Boolean))];
  if (edzok.length) h += `<p><b>${esc(edzok.join("; "))}</b></p>`;
  mks.forEach((mk, mi) => {
  const k = R && R.csapatok && R.csapatok[mk];
  const kc = o && o.mkCim && o.mkCim[mi] ? ` – ${esc(o.mkCim[mi])}` : "";
  if (k && k.jatekosok.length && k.stat) { h += kosStatTable(k, kc); return; }
  if (k && k.jatekosok.length) {
    const kos = sport === "kosarlabda", kz = sport === "kezilabda", vz = sport === "vizilabda", lnk = id => kos ? k.link.replace("{id}", id) : vz ? `https://www.waterpolo.hu/adatbank/jatekos/${id}` : `https://www.hunvolley.info/pr_a/900/002/p_002.asp?p_szemely_kod=${id}`;
    h += `<h4>Játékoskeret${kc} – ${k.jatekosok.length} játékos</h4><ul class="up-roster">` +
      k.jatekosok.map(([n, id, m]) => `<li>${kz ? `<b>${esc(n)}</b>` : `<a href="${esc(lnk(id))}" target="_blank" rel="noopener">${esc(n)}</a>`}<span>${kos || kz || vz ? esc(m || "") : m ? m + " mérkőzés" : "még nem játszott"}</span></li>`).join("") +
      `</ul><p class="note">${vz ? "Az idei bajnoki mérkőzések jegyzőkönyvei alapján (MVLSZ). A névre kattintva a játékos adatlapja nyílik meg a waterpolo.hu-n." : kz ? "Az idei bajnoki mérkőzések jegyzőkönyvei alapján (MKSZ)." : `A névre kattintva a játékos ${kos ? "MKOSZ" : "MRSZ"}-profilja nyílik meg. <a href="${esc(safeUrl(k.url))}" target="_blank" rel="noopener">Csapatoldal a ${kos ? "mkosz.hu" : "hunvolley.info"}-n ↗</a>`}</p>`;
  }
  });
  tabs.forEach(t => {
    h += `<h4>Tabella – ${esc(t.competition)}${t.final ? ' <span class="muted">(lezárult szakasz)</span>' : ""}</h4><div style="overflow-x:auto"><table class="t up-tab"><thead><tr><th>#</th><th>Csapat</th><th class="r">M</th><th class="r">GY</th>${t.rows.some(r => r.d) || sport === "kezilabda" ? '<th class="r">D</th>' : ""}<th class="r">V</th><th class="r">${t.kind === "szett" ? "Szettek" : t.kind === "gól" ? "Gólarány" : "Pontarány"}</th><th class="r">Pont</th></tr></thead><tbody>` +
      t.rows.map(r => `<tr${same(r.team, team) ? ' class="me"' : ""}><td>${r.pos}.</td><td>${nm(r.team)}</td><td class="r">${r.m}</td><td class="r">${r.w}</td>${t.rows.some(r => r.d) || sport === "kezilabda" ? `<td class="r">${r.d || 0}</td>` : ""}<td class="r">${r.l}</td><td class="r">${r.f}:${r.a}</td><td class="r"><b>${r.pts}</b></td></tr>`).join("") +
      `</tbody></table></div><p class="note"><a href="${esc(safeUrl(t.url))}" target="_blank" rel="noopener">Tabella a ${/brsz\.hu/.test(t.url || "") ? "BRSZ oldalán" : sport === "roplabda" ? "hunvolley.info-n" : "szövetségi oldalon"} ↗</a> · frissítve: ${fmtDate(t.updated)}</p>`;
  });
  if (next.length) h += `<h4>Következő mérkőzések</h4><ul class="up-list">` + next.map(m => `<li><span>${fmtDate(m.date)}${m.time ? " " + esc(m.time) : ""}</span> ${nm(m.home)} – ${nm(m.away)} <span class="muted">· ${esc(m.competition)}</span></li>`).join("") + `</ul>`;
  if (wait.length) h += `<h4>Eredményre vár</h4><ul class="up-list">` + wait.map(m => `<li><span>${fmtDate(m.date)}${m.time ? " " + esc(m.time) : ""}</span> ${nm(m.home)} – ${nm(m.away)} <span class="muted">· a hivatalos eredmény még nem jelent meg</span></li>`).join("") + `</ul>`;
  if (res.length) h += `<h4>Eredmények</h4><div style="overflow-x:auto"><table class="t rt"><thead><tr><th>Dátum</th><th>Mérkőzés</th><th class="hide-m">Bajnokság</th><th class="r">Eredmény</th></tr></thead><tbody>` +
    res.map(m => { const o = won(m), dd = diff(m) === 0; return `<tr><td>${fmtDate(m.date)}</td><td>${nm(m.home)} – ${nm(m.away)}<span class="show-m muted">${esc(m.competition)}</span></td><td class="muted hide-m">${esc(m.competition)}</td><td class="r"><a class="score" href="${esc(safeUrl(m.url))}" target="_blank" rel="noopener">${esc(m.score)}</a><span class="badge ${dd ? "d" : o ? "w" : "l"}">${dd ? "D" : o ? "GY" : "V"}</span></td></tr>`; }).join("") + `</tbody></table></div>`;
  if (!ms.length && !tabs.length) h += `<p class="muted">Az Eredményfigyelőben ehhez a csapathoz még nincs mérkőzés.</p>`;
  h += `<p class="note">Forrás: ${o && o.forras ? esc(o.forras) : sport === "vizilabda" ? "MVLSZ (waterpolo.hu)" : sport === "kezilabda" ? "MKSZ (mksz.hu)" : sport === "kosarlabda" ? "MKOSZ (mkosz.hu)" : `MRSZ (hunvolley.info${o ? ", DataProject" : ""})`}, a MAFC Eredményfigyelő napi frissítésével.</p>`;
  return h;
}
/* kosárlabda-keret statisztikával (mkosz.hu csapatstatisztika, heti frissítés: tools/keretek.js) */
function kosStatTable(k, kc) {
  const f = x => (Math.round((+x || 0) * 10) / 10).toFixed(1).replace(".", ",");
  const rows = k.jatekosok.map(([n, id]) => ({ n, id, s: k.stat[id] || {} }))
    .sort((a, b) => (b.s.pont || 0) - (a.s.pont || 0) || (b.s.m || 0) - (a.s.m || 0) || a.n.localeCompare(b.n, "hu"));
  const top = rows[0] && rows[0].s.pont ? rows[0] : null;
  return `<h4>Játékoskeret${kc} – ${rows.length} játékos</h4><div style="overflow-x:auto"><table class="t kos-keret"><thead><tr><th>Játékos</th><th class="r hide-m">Poszt</th><th class="r hide-m">Szül.</th><th class="r hide-m">Magasság</th><th class="r" title="Lejátszott mérkőzés">M</th><th class="r" title="Összes pont">Pont</th><th class="r" title="Pont / mérkőzés">Átlag</th><th class="r hide-m" title="Hárompontos / mérkőzés">Tripla/m</th><th class="r hide-m" title="Lepattanó / mérkőzés">Lep./m</th><th class="r hide-m" title="Gólpassz / mérkőzés">Gp/m</th></tr></thead><tbody>` +
    rows.map(({ n, id, s }) => `<tr><td><a href="${esc(k.link.replace("{id}", id))}" target="_blank" rel="noopener"><b>${esc(n)}</b></a>${s.poszt ? `<span class="show-m muted"> · poszt: ${esc(s.poszt)}</span>` : ""}</td><td class="r hide-m">${esc(s.poszt || "")}</td><td class="r hide-m">${s.ev || ""}</td><td class="r hide-m">${s.mag ? s.mag + " cm" : ""}</td><td class="r">${s.m || 0}</td><td class="r">${s.pont || 0}</td><td class="r">${f(s.atl)}</td><td class="r hide-m">${f(s.tripla)}</td><td class="r hide-m">${f(s.lep)}</td><td class="r hide-m">${f(s.gp)}</td></tr>`).join("") +
    `</tbody></table></div><p class="note">Posztok: 1 – irányító, 2 – dobóhátvéd, 3 – bedobó, 4 – erőcsatár, 5 – center. Statisztika: az idény eddigi összesítése az MKOSZ adatai szerint, hetente frissül. A névre kattintva a játékos MKOSZ-adatlapja nyílik meg; kiskorú játékosnál születési év és magasság nem jelenik meg.${top ? ` A csapat legeredményesebb pontszerzője ${esc(top.n)} (${f(top.s.atl)} pont/mérkőzés).` : ""} <a href="${esc(safeUrl(k.statUrl || k.url))}" target="_blank" rel="noopener">Részletes statisztika az MKOSZ-on ↗</a></p>`;
}
/* edzésidők egy csapatnak az edzésrendből (b.info.edzes: { s: szakosztálykulcs, g: csoportnév-minta }) */
function teamSchedule(S, e) {
  const re = new RegExp(e.g, "i");
  const xs = S.S.filter(x => x.s === e.s && re.test(x.g)).sort((a, b) => a.d - b.d || a.a.localeCompare(b.a));
  if (!xs.length) return `<h4>Edzések</h4><p class="muted">Az edzésrendben ehhez a csapathoz nincs rögzített időpont.</p>`;
  const coaches = [...new Set(xs.flatMap(x => x.c || []))];
  return `<h4>Edzések és hazai mérkőzés-idősávok</h4><ul class="up-list">` + xs.map(x => { const v = S.V[x.v] || {}; return `<li><span>${DAYS_LONG[x.d] || ""} ${esc(x.a)}–${esc(x.b)}</span> ${esc(v.n || "")}${v.a ? ` <span class="muted">· ${esc(v.a)}</span>` : ""}${x.n ? ` <span class="muted">· ${esc(x.n)}</span>` : ""}</li>`; }).join("") + `</ul>` +
    (coaches.length ? `<p class="note">Edző az edzésrend szerint: ${coaches.map(esc).join(", ")}. <a href="${ER_LINK}">A teljes heti edzésrend →</a></p>` : `<p class="note"><a href="${ER_LINK}">A teljes heti edzésrend →</a></p>`);
}
function schedTable(S, prefix, filt) {
  const keys = Object.keys(S.SP).filter(k => S.SP[k].n.split(" – ")[0] === prefix);
  const rows = S.S.filter(x => keys.includes(x.s) && (!filt || filt(x.g)));
  if (!rows.length) return "";
  // csoportonként egy sor, benne az összes heti időpont
  const groups = new Map();
  rows.sort((a, b) => a.d - b.d || a.a.localeCompare(b.a)).forEach(x => {
    const sub = S.SP[x.s].n.split(" – ")[1] || "";
    const k = x.g + "|" + sub;
    if (!groups.has(k)) groups.set(k, { g: x.g, sub, t: [] });
    groups.get(k).t.push(`<span class="tm">${DAYS_LONG[x.d] || ""} ${esc(x.a)}–${esc(x.b)}</span> · <span class="muted">${esc((S.V[x.v] || {}).n || "")}</span>`);
  });
  const list = [...groups.values()].sort((a, b) => a.sub.localeCompare(b.sub, "hu") || a.g.localeCompare(b.g, "hu", { numeric: true }));
  const tr = x => `<tr><td><b>${esc(x.g)}</b>${x.sub ? `<br><span class="muted">${esc(x.sub)}</span>` : ""}</td><td>${x.t.join("<br>")}</td></tr>`;
  const head = `<table class="t st"><thead><tr><th scope="col" style="width:30%">Csapat, csoport</th><th scope="col">Heti edzések</th></tr></thead><tbody>`;
  const FIRST = 8;
  let h = head + list.slice(0, FIRST).map(tr).join("") + `</tbody></table>`;
  if (list.length > FIRST) h += `<details class="more-rows"><summary>Mind a ${list.length} csoport megjelenítése</summary>${head}${list.slice(FIRST).map(tr).join("")}</tbody></table></details>`;
  return h;
}

/* ---------- csapatkeret ---------- */
function monogram(n) { return n.split(" ").slice(0, 2).map(w => w[0]).join(""); }
function personCard(p, coach) {
  const pic = p.f ? `<img src="${esc(p.f)}" alt="${esc(p.n)}" loading="lazy">` : `<span class="mono" aria-hidden="true">${esc(monogram(p.n))}</span>`;
  const num = p.sz ? `<span class="num">${p.sz}</span>` : "";
  const u = p.u ? esc(safeUrl(p.u)) : "";
  const prof = u && /hunvolley\.info/i.test(p.u) ? `<a class="prof" href="${u}" target="_blank" rel="noopener">hunvolley.info-profil ↗</a>` : "";
  const name = u ? `<a href="${u}" target="_blank" rel="noopener">${esc(p.n)}</a>` : esc(p.n);
  const ph = u ? `<a class="ph" href="${u}" target="_blank" rel="noopener" aria-label="${esc(p.n)} – profil">${pic}${num}</a>` : `<div class="ph">${pic}${num}</div>`;
  return `<figure class="person${coach ? " coach" : ""}">${ph}<figcaption><b>${name}</b><span>${esc(p.p)}${p.y ? " · " + p.y : ""}</span>${prof}</figcaption></figure>`;
}
function keretHtml(K) {
  const photos = (K.fotok || []).map((f, i) => `<img src="${esc(f)}" alt="${esc(K.cim)} – csapatfotó ${i + 1}" loading="lazy">`).join("");
  return `<h2 style="font-size:32px;margin-bottom:8px">${esc(K.cim)}</h2>
<p class="muted" style="margin:0 0 20px">A fotóra vagy a névre kattintva a játékos, illetve az edző MRSZ-profilja nyílik meg a hunvolley.info oldalon.</p>
<div class="teamphotos">${photos}</div>
<h3 class="kh">Szakmai stáb</h3><div class="people">${K.edzok.map(p => personCard(p, true)).join("")}</div>
<h3 class="kh">Játékosok</h3><div class="people">${K.jatekosok.map(p => personCard(p)).join("")}</div>`;
}

/* ---------- oldalak ---------- */
function kiemeltHtml() {
  return KIEMELT.map(k => `<a class="feat" href="${safeUrl(k.url)}" target="_blank" rel="noopener"><img src="assets/kep-${k.sport}.svg" alt=""><span><small>Kiemelt · ${esc(k.forras)} · ${esc(k.datum.replace(/-/g, ". "))}.</small><b>${esc(k.cim)}</b><em>${esc(k.lead)}</em><i>Elolvasom a cikket ↗</i></span></a>`).join("");
}
function initHome() {
  const fe = $("#kiemelt"); if (fe && KIEMELT.length) fe.innerHTML = kiemeltHtml();
  // eredmények fülekkel; jobbra a Meccsnaptár (a kiválasztott szakosztály következő 7 napjának budapesti meccsei)
  const tabs = $("#res-tabs"), box = $("#res-table"), mnt = $("#meccsnaptar"), upd = $("#res-updated");
  if (tabs) {
    let cur = "kosarlabda", H = {}, lastD = null;
    tabs.innerHTML = TAB_SPORTS.map(s => `<button class="tab" role="tab" data-s="${s}" aria-selected="${s === cur}">${SZ[s].n}</button>`).join("");
    const draw = D => {
      lastD = D;
      tabs.querySelectorAll(".tab").forEach(b => b.setAttribute("aria-selected", b.dataset.s === cur));
      box.innerHTML = resultsTable(D, cur, 6);
      if (mnt) mntRender(mnt, D, H, cur);
      upd.textContent = updatedLine(D);
    };
    loadMeccsnap().then(J => { H = J.helyszinek || {}; if (lastD) draw(lastD); }).catch(() => {});
    loadResults().then(D => {
      draw(D);
      tabs.addEventListener("click", e => { const b = e.target.closest(".tab"); if (b) { cur = b.dataset.s; draw(D); } });
    }).catch(() => { box.innerHTML = `<p class="empty">Az eredmények most nem tölthetők be. <a href="${EF_LINK}">Megnyitás az Eredményfigyelőben →</a></p>`; });
  }
  // hírek
  const nb = $("#news");
  if (nb) loadNews().then(N => { const list = pickNews(N.items || [], null, 6, 2); nb.innerHTML = list.map(newsCard).join("") || `<p class="muted">Még nincs hír.</p>`; })
    .catch(() => { nb.innerHTML = `<p class="muted">A hírek most nem tölthetők be.</p>`; });
  // edzésrend számai
  const st = $("#train-stats");
  if (st) loadSchedule().then(S => { const x = schedStats(S); st.innerHTML = (S.stats.length ? S.stats : [[x.sz, "szakosztály, csapat"], [x.edzes, "heti edzés"], [x.hely, "helyszín"], [x.ora, "edzésóra hetente"]]).map(([n, l]) => `<div class="stat"><b>${n}</b><span>${l}</span></div>`).join(""); }).catch(() => { st.remove(); });
  // szakosztály-gombok
  const pills = $("#pills");
  if (pills) pills.innerHTML = Object.keys(SZ).filter(k => !["kosarlabda", "roplabda", "kezilabda", "vizilabda"].includes(k))
    .sort((a, b) => SZ[a].n.localeCompare(SZ[b].n, "hu")).map(k => `<a href="szakosztaly-${k}.html">${SZ[k].n}</a>`).join("");
}

/* csapatdobozok színkódja: felnőtt (bordó), női (rózsa), utánpótlás (kék), egyetemi-kollégiumi (lila), szabadidős (zöldeskék) */
function csapatTipus(n, d, h, x) {
  if (x === "kulso") return { cls: "ct-kulso", chip: "" };
  const t = `${n} ${d || ""} ${h || ""}`, noi = /női|noi\b|ÉPK/i.test(t);
  const [k, label] = /utanpotlas|kosarsuli|utánpótlás|\bU\d/i.test(t) ? ["up", "Utánpótlás"]
    : /szabadidős|hobbi|bme-roplabda/i.test(t) ? ["szab", "Szabadidős"]
    : /egyetemi|kollégiumi|mefob|#rop-|BRSZ/i.test(t) ? ["egy", "Egyetemi"]
    : noi ? ["noi", "Női felnőtt"] : ["fel", "Felnőtt"];
  return { cls: "ct ct-" + k, chip: `<span class="ct-chip">${label}${noi && k !== "noi" ? " · női" : ""}</span>` };
}
function initSection() {
  const qk = new URLSearchParams(location.search).get("sz");
  if (!document.body.dataset.sz && qk && SZ[qk]) { location.replace(`szakosztaly-${qk}.html${location.hash}`); return; }
  const key = document.body.dataset.sz || qk || "kosarlabda";
  const sz = SZ[key];
  if (!sz) { $("#sz-title").textContent = "Nincs ilyen szakosztály"; return; }
  if (!document.body.dataset.sz) document.title = `${sz.n} – MAFC`;
  $("#sz-title").textContent = sz.n;
  $("#sz-crumb").textContent = sz.n;
  const szm = $("#sz-meccsnaptar");
  if (szm && sz.eredmeny) Promise.all([loadResults(), loadMeccsnap().catch(() => ({}))]).then(([D, J]) => {
    if (!mntList(D, J.helyszinek, sz.eredmeny).length) return;
    mntRender(szm.querySelector(".mn-side"), D, J.helyszinek || {}, sz.eredmeny); szm.hidden = false;
  }).catch(() => {});
  $("#sz-lede").textContent = sz.bem ? sz.bem.lede : `A Műegyetemi Atlétikai és Football Club ${sz.n.toLowerCase()} szakosztálya.`;
  if (sz.blokk) { const el = $("#sz-blokk"); el.hidden = false; el.innerHTML = sz.blokk.map(b => `<div class="wrap blokk" id="${b.id}"${b.rejtett ? " hidden" : ""}>${b.html}</div>`).join(""); const mb = sz.blokk.filter(b => !b.rejtett); const m = $("#sz-menu"); if (mb.length) { m.hidden = false; m.innerHTML = `<div class="wrap"><nav class="submenu" aria-label="${esc(sz.n)} – almenü">${mb.map(b => `<a href="#${b.id}">${esc(b.cim)}</a>`).join("")}<a href="#sz-sched">Edzésrend</a><a href="#sz-results">Eredmények</a></nav></div>`; } }
  const uc = document.getElementById("up-csapatok");
  if (uc && sz.utanpotlas) Promise.all([loadResults(), fetch(`data/up-${sz.eredmeny}.json`, { cache: "no-cache" }).then(r => r.json()).catch(() => null)]).then(([D, R]) => {
    const T = sz.utanpotlas.map((t, i) => {
      const re = new RegExp(t.re);
      const ms = D.matches.filter(m => m.sport === sz.eredmeny && re.test(m.competition) && (m.home === t.team || m.away === t.team));
      const res = ms.filter(m => m.status === "final" && m.score);
      const won = m => { const [h, a] = m.score.split("-").map(Number); return m.home === t.team ? h > a : a > h; };
      const nx = ms.filter(m => m.status !== "final" && m.date >= new Date().toISOString().slice(0, 10)).sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")))[0];
      const comps = [...new Set(ms.map(m => m.competition.replace(/ – .*$/, "")))];
      return { ...t, i, n: ms.length, h: `<div class="card tile-btn" role="button" tabindex="0" aria-expanded="false" data-i="${i}"><b>${esc(t.cim)}</b><span class="muted">${esc(comps.join(" · ") || "")}</span>` +
        `<span class="tile-rec">${res.length} meccs · ${res.filter(won).length} GY${res.some(m => { const [h, a] = m.score.split("-").map(Number); return h === a; }) ? ` · ${res.filter(m => { const [h, a] = m.score.split("-").map(Number); return h === a; }).length} D` : ""} · ${res.filter(m => { const [h, a] = m.score.split("-").map(Number); return (m.home === t.team ? h - a : a - h) < 0; }).length} V</span>` +
        (nx ? `<span class="tile-place">Következő: ${fmtDate(nx.date)}${nx.time ? " " + esc(nx.time) : ""}<br>${esc(nx.home)} – ${esc(nx.away)}</span>` : `<span class="tile-place">Nincs kiírt mérkőzés.</span>`) +
        `<span class="more">Csapatadatok →</span></div>` };
    }).filter(t => t.n);
    uc.innerHTML = T.map(t => t.h).join("") || `<p class="muted">Az Eredményfigyelőben még nincs utánpótlás-mérkőzés.</p>`;
    const det = document.createElement("div"); det.className = "card up-detail"; det.hidden = true; uc.after(det);
    const open = card => {
      const was = card.getAttribute("aria-expanded") === "true";
      uc.querySelectorAll(".tile-btn").forEach(c => c.setAttribute("aria-expanded", "false"));
      if (was) { det.hidden = true; return; }
      const t = sz.utanpotlas[+card.dataset.i];
      card.setAttribute("aria-expanded", "true");
      det.innerHTML = upDetail(D, t.cim, sz.eredmeny, R, { re: t.re, team: t.team, mk: t.mk, close: true }); det.hidden = false;
      det.querySelector(".up-close").onclick = () => { det.hidden = true; card.setAttribute("aria-expanded", "false"); card.focus(); };
      det.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    uc.addEventListener("click", e => { const c = e.target.closest(".tile-btn"); if (c) open(c); });
    uc.addEventListener("keydown", e => { const c = e.target.closest(".tile-btn"); if (c && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); open(c); } });
  }).catch(() => { uc.innerHTML = `<p><a href="${EF_LINK}">Eredmények az Eredményfigyelőben →</a></p>`; });
  const up = document.getElementById("up-edzes");
  if (up) loadSchedule().then(S => { up.innerHTML = schedTiles(S, sz.edzes, g => /^U\d|\bU20\b/.test(g) && !/erőnléti/i.test(g), { coach: true, noCoach: /U20 piros/i }) || `<p class="muted">Nincs rögzített utánpótlás-edzés.</p>`;
    Promise.all([loadResults(), fetch("data/up-roplabda.json", { cache: "no-cache" }).then(r => r.json()).catch(() => null)]).then(([D, R]) => {
      // edzésrend nélküli korosztályok (pl. U12 Kismini) is kapjanak csempét
      const have = new Set([...up.querySelectorAll("[data-g]")].map(x => upTeam(x.dataset.g).age + "|" + upTeam(x.dataset.g).team));
      const extra = new Map();
      D.matches.filter(m => m.sport === "roplabda").forEach(m => { const a = (m.competition.match(/\bU(\d+)\b/) || [])[1]; if (!a) return;
        [m.home, m.away].filter(t => /^MAFC/.test(t)).forEach(t => { const g = `U${a}${t === "MAFC Piros" ? " piros" : t === "MAFC-NLG" ? " NLG" : ""}`; if (!have.has(a + "|" + t)) extra.set(g, m.competition.replace(/,.*$/, "")); }); });
      up.insertAdjacentHTML("beforeend", [...extra].map(([g, c]) => `<div class="card tile-btn" role="button" tabindex="0" aria-expanded="false" data-g="${esc(g)}"><b>${esc(g)}</b><span class="muted">${esc(c)}</span><span class="tile-place">Edzésidőpont még nincs rögzítve az edzésrendben.</span><span class="more">Csapatadatok →</span></div>`).join(""));
      let det = document.getElementById("up-detail");
      if (!det) { det = document.createElement("div"); det.id = "up-detail"; det.className = "card up-detail"; det.hidden = true; up.after(det); }
      const open = card => {
        const was = card.getAttribute("aria-expanded") === "true";
        up.querySelectorAll(".tile-btn").forEach(c => c.setAttribute("aria-expanded", "false"));
        if (was) { det.hidden = true; return; }
        card.setAttribute("aria-expanded", "true");
        det.innerHTML = upDetail(D, card.dataset.g, "roplabda", R); det.hidden = false;
        if (card.dataset.edzo) det.querySelector(".up-head").insertAdjacentHTML("afterend", `<p class="up-coach"><b>${esc(card.dataset.edzo)}</b></p>`);
        det.querySelector(".up-close").onclick = () => { det.hidden = true; card.setAttribute("aria-expanded", "false"); card.focus(); };
        det.scrollIntoView({ behavior: "smooth", block: "start" });
      };
      up.addEventListener("click", e => { const c = e.target.closest(".tile-btn"); if (c) open(c); });
      up.addEventListener("keydown", e => { const c = e.target.closest(".tile-btn"); if (c && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); open(c); } });
    }).catch(() => {});
  })
    .catch(() => { up.innerHTML = `<p><a href="${ER_LINK}">MAFC heti edzésrend →</a></p>`; });
  // blokkhoz csatolt idény-adatlap (pl. kézilabda felnőtt csapat)
  (sz.blokk || []).filter(b => b.info).forEach(b => {
    Promise.all([loadResults(), fetch(`data/up-${sz.eredmeny}.json`, { cache: "no-cache" }).then(r => r.json()).catch(() => null)]).then(([D, R]) => {
      const el = document.getElementById(b.id);
      if (!el) return;
      el.insertAdjacentHTML("beforeend", `<div class="card up-detail keret-info">${upDetail(D, b.info.cim, sz.eredmeny, R, b.info)}</div>`);
      if (b.info.edzes) { const card = el.lastElementChild; loadSchedule().then(S => card.insertAdjacentHTML("beforeend", teamSchedule(S, b.info.edzes))).catch(() => {}); }
    }).catch(() => {});
  });
  // rejtett részek: csak a gombra kattintva nyílnak ki (újabb kattintásra bezárulnak)
  const rejtett = [...(sz.blokk || []).filter(x => x.rejtett).map(x => x.id), ...(sz.keretRejtett ? ["sz-keret-sec"] : [])];
  if (sz.keretRejtett) $("#sz-keret-sec").hidden = true;
  document.addEventListener("click", e => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    const id = a.getAttribute("href").slice(1); if (!rejtett.includes(id)) return;
    e.preventDefault();
    const el = document.getElementById(id), open = el.hidden;
    el.hidden = !open;
    document.querySelectorAll(`a[href="#${id}"]`).forEach(x => x.setAttribute("aria-expanded", open));
    if (open) { if (el.closest("#sz-blokk")) $("#sz-blokk").hidden = false; el.scrollIntoView({ behavior: "smooth", block: "start" }); }
  });
  // keresőből / linkből érkezve (#utanpotlas stb.) a rejtett rész magától kinyílik
  const hid = decodeURIComponent(location.hash.slice(1));
  if (rejtett.includes(hid)) setTimeout(() => { const a = document.querySelector(`a[href="#${hid}"]`); if (a) a.click(); else { const el = document.getElementById(hid); el.hidden = false; if (el.closest("#sz-blokk")) $("#sz-blokk").hidden = false; el.scrollIntoView(); } }, 300);
  if (sz.bem) { const el = $("#sz-bem"); el.hidden = false; el.innerHTML = `<div class="wrap bem">${sz.bem.html}</div>`; }
  const btns = [`<a class="btn btn-join btn-cta" href="csatlakozas.html?sz=${key}">Jelentkezés próbaedzésre</a>`, ...(sz.honlap || []).map(([u, d]) => `<a class="btn btn-ghost" href="${u}">${d} ↗</a>`)];
  if (sz.regi) btns.push(`<a class="btn btn-ghost" href="${ARCHIV}${sz.regi}">Korábbi szakosztályi oldal ↗</a>`);
  $("#sz-btns").innerHTML = btns.join("");
  if (sz.helyszin) { const h = sz.helyszin, el = $("#sz-hely"); el.hidden = false; el.innerHTML = `<div class="wrap hely"><div><h2>Edzéshelyszín</h2><p class="addr"><strong>${esc(h.cim)}</strong></p><p>${esc(h.reszlet)}</p><div class="btns"><a class="btn btn-ghost-dark" href="${safeUrl(h.osm)}">Megnyitás térképen ↗</a></div></div><figure class="contact-map"><img src="${esc(h.terkep)}" alt="Térkép: ${esc(h.cim)}" width="600" height="490"><figcaption>Térképadatok: © OpenStreetMap-közreműködők.</figcaption></figure></div>`; }
  const vez = VEZETOK.filter(v => v[0] === key);
  if (vez.length) { const el = document.createElement("div"); el.className = "sz-vez"; el.innerHTML = `<b>${vez.length > 1 ? "Kapcsolattartók" : "Szakosztályvezető"}</b>` + vez.map(v => `<span>${vez.length > 1 && v[1] !== sz.n ? esc(v[1]) + ": " : ""}${esc(v[2])}${v[3] !== "szakosztályvezető" ? " (" + esc(v[3]) + ")" : ""} · <a href="mailto:${esc(v[4])}">${esc(v[4])}</a></span>`).join(""); $("#sz-btns").after(el); }

  const teams = $("#sz-teams");
  if (sz.csapatok) teams.innerHTML = sz.csapatok.map(([n, d, h, x]) => h ? `<a class="card ${csapatTipus(n, d, h, x).cls}${x === "kulso" ? " card-kulso" : ""}" href="${h}">${csapatTipus(n, d, h, x).chip}<b>${esc(n)}</b>${d ? `<span class="muted">${esc(d)}</span>` : ""}<span class="more">${h === "#sz-keret-sec" ? "Csapat és fotók →" : h === "#utanpotlas" ? "Csapatok és edzések →" : h === "#kosarsuli" || h === "#kz-utanpotlas" ? "Utánpótlás csapatok →" : h === "#felnott" ? "Bemutatkozás és fotók →" : /^#vz-|^#mefob-noi$|^#kos-noi$|^#kardinalis$/.test(h) ? "Keret és eredmények →" : /^#rop-/.test(h) ? "Csapatadatok →" : "Bemutatkozás →"}</span></a>` : `<div class="card"><b>${esc(n)}</b>${d ? `<span class="muted">${esc(d)}</span>` : ""}</div>`).join("");
  else teams.closest("section").remove();

  // csapatkeret (pl. röplabda NB I)
  const kb = $("#sz-keret");
  if (!sz.keret) kb.closest("section").remove();
  else {
    const sc = document.createElement("script");
    sc.src = sz.keret;
    sc.onload = () => { try { kb.innerHTML = keretHtml(KERET_ROPLABDA); kb.hidden = false;
      if (sz.keretInfo) loadResults().then(D => { kb.insertAdjacentHTML("beforeend", `<div class="card up-detail keret-info">${upDetail(D, sz.keretInfo.cim, sz.eredmeny, null, sz.keretInfo)}</div>`); }).catch(() => {});
    } catch (e) {} };
    document.head.appendChild(sc);
  }

  // edzésrend
  const sb = $("#sz-sched");
  if (sz.edzes) loadSchedule().then(S => { const h = schedTable(S, sz.edzes); sb.innerHTML = h ? `<div class="card" style="overflow-x:auto">${h}</div><p class="note">Forrás: <a href="${ER_LINK}">MAFC heti edzésrend</a> – a teljes, szűrhető lista ott található.</p>` : `<p class="muted">Ehhez a szakosztályhoz még nincs rögzített edzésidőpont. <a href="${ER_LINK}">MAFC heti edzésrend →</a></p>`; })
    .catch(() => { sb.innerHTML = `<p><a href="${ER_LINK}">MAFC heti edzésrend →</a></p>`; });
  else sb.innerHTML = `<p class="muted">Ehhez a szakosztályhoz még nincs rögzített edzésidőpont. <a href="${ER_LINK}">MAFC heti edzésrend →</a></p>`;

  // eredmények
  const rb = $("#sz-results");
  if (sz.eredmeny) loadResults().then(D => { rb.innerHTML = `<div class="card" style="overflow-x:auto">${resultsTable(D, sz.eredmeny, 8)}</div><p class="note">${esc(updatedLine(D))} <a href="${EF_LINK}">Összes eredmény →</a></p>`; })
    .catch(() => { rb.innerHTML = `<p><a href="${EF_LINK}">Eredmények az Eredményfigyelőben →</a></p>`; });
  else if (sz.ranglista) fetch(sz.ranglista, { cache: "no-cache" }).then(r => r.json()).then(R => {
    const h2 = rb.closest("div.res-col").querySelector("h2"); if (h2) h2.textContent = `Minősítési ranglista ${R.ev}`;
    const L = (R.listak || []).filter(l => l.sorok.length);
    rb.innerHTML = L.length ? L.map(l => `<h3 class="rl-cim">${esc(l.nev)}</h3><div class="card" style="overflow-x:auto"><table class="t"><thead><tr><th>Országos hely</th><th>Versenyző</th><th>Korcsoport / hely</th><th class="r">Átlagpont</th></tr></thead><tbody>` +
      l.sorok.map(x => `<tr><td>${x.hely ? esc(x.hely) : '<span class="muted">–</span>'}</td><td><b>${esc(x.nev)}</b></td><td>${esc(x.kcs)}${x.kcsHely ? " · " + esc(x.kcsHely) + " hely" : ""}</td><td class="r">${x.atlag ? esc(x.atlag) : '<span class="muted">kevés futam</span>'}</td></tr>`).join("") + `</tbody></table></div>`).join("") +
      `<p class="note">Forrás: MTFSZ Adatbank, a MAFC versenyzőinek ${esc(R.ev)}. évi minősítési ranglistája (frissítve: ${fmtDate(R.frissitve)}). <a href="${esc(safeUrl(R.url))}" target="_blank" rel="noopener">Teljes ranglista ↗</a></p>`
      : `<p class="muted">A ranglistán még nincs MAFC-versenyző.</p>`;
  }).catch(() => rb.closest("div.res-col").remove());
  else rb.closest("div.res-col").remove();

  // hírek
  const nb = $("#sz-news");
  if (sz.hirek) loadNews().then(N => { const l = pickNews(N.items || [], sz.hirek, 5, 3); const more = (sz.hirekLink || []).map(([u, d]) => `<p class="note"><a href="${esc(safeUrl(u))}" target="_blank" rel="noopener">${esc(d)} ↗</a></p>`).join(""); nb.innerHTML = (l.length ? `<div class="news-list">${l.map(newsItem).join("")}</div>` : `<p class="muted">Még nincs hír.</p>`) + more; })
    .catch(() => { nb.innerHTML = ""; });
  else nb.closest("div.news-col").remove();
}

function initInfra() {
  const box = $("#infra-mafc");
  if (!box) return;
  loadSchedule().then(S => {
    const vs = Object.keys(S.V).filter(k => /^BME/.test(S.V[k].n));
    const rows = vs.map(k => {
      const list = S.S.filter(x => x.v === k);
      const secs = [...new Set(list.map(x => S.SP[x.s].n.split(" – ")[0]))].sort((a, b) => a.localeCompare(b, "hu"));
      return { n: S.V[k].n, a: S.V[k].a || "", c: list.length, secs };
    }).filter(r => r.c).sort((a, b) => b.c - a.c);
    const tot = rows.reduce((s, r) => s + r.c, 0);
    box.innerHTML = `<div class="stat-row"><div><b>${tot}</b><span>heti MAFC-edzés BME-s helyszínen</span></div><div><b>${rows.length}</b><span>BME-s helyszín</span></div></div>
<div class="card" style="overflow-x:auto;margin-top:14px"><table class="t"><thead><tr><th scope="col">Helyszín</th><th scope="col">Szakosztályok</th><th scope="col" class="r">Heti edzés</th></tr></thead><tbody>` +
      rows.map(r => `<tr><td><b>${esc(r.n)}</b><br><span class="muted">${esc(r.a)}</span></td><td>${esc(r.secs.join(", "))}</td><td class="r score">${r.c}</td></tr>`).join("") + `</tbody></table></div>`;
  }).catch(() => { box.innerHTML = `<p><a href="${ER_LINK}">MAFC heti edzésrend →</a></p>`; });
}


/* ---------- csatlakozás / próbaedzés ---------- */
const JOIN_EXTRA = { roplabda: [["roplabda", "BME Röplabda (szabadidős)", "MűEgyetemi Röplabda", "kapcsolat", "muer@mafc.hu"]] };
function initJoin() {
  const f = $("#join-form"), sel = $("#j-sz"), gw = $("#j-group-wrap"), gs = $("#j-group");
  const keys = Object.keys(SZ).sort((a, b) => SZ[a].n.localeCompare(SZ[b].n, "hu"));
  sel.insertAdjacentHTML("beforeend", keys.map(k => `<option value="${k}">${esc(SZ[k].n)}</option>`).join("") + `<option value="?">Még nem tudom – segítsetek választani</option>`);
  const leaders = k => [...VEZETOK.filter(v => v[0] === k), ...(JOIN_EXTRA[k] || [])];
  const groups = k => [...new Set(leaders(k).map(v => v[1]))];
  const fillGroups = () => {
    const g = groups(sel.value);
    gw.hidden = g.length < 2;
    gs.innerHTML = `<option value="">Nem tudom / bármelyik</option>` + g.map(x => `<option>${esc(x)}</option>`).join("");
  };
  sel.addEventListener("change", fillGroups);
  const pre = new URLSearchParams(location.search).get("sz");
  if (pre && SZ[pre]) { sel.value = pre; fillGroups(); }
  f.querySelectorAll('input[name="j-ki"]').forEach(r => r.addEventListener("change", () => { $("#j-szulo-wrap").hidden = f.querySelector('input[name="j-ki"]:checked').value !== "gyerek"; }));
  f.addEventListener("submit", e => {
    e.preventDefault();
    const err = $("#j-err"), gyerek = f.querySelector('input[name="j-ki"]:checked').value === "gyerek";
    const v = id => $(id).value.trim();
    const miss = [];
    if (!sel.value) miss.push("sportág");
    if (!v("#j-nev")) miss.push("név");
    if (!v("#j-kor")) miss.push("születési év / életkor");
    if (gyerek && !v("#j-szulo")) miss.push("szülő neve");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v("#j-email"))) miss.push("érvényes e-mail-cím");
    if (!$("#j-ok").checked) miss.push("hozzájárulás az adatkezeléshez");
    if (miss.length) { err.hidden = false; err.textContent = "Kérjük, add meg: " + miss.join(", ") + "."; return; }
    err.hidden = true;
    const k = sel.value, sport = k === "?" ? "Még nem tudja, melyik sportág" : SZ[k].n, grp = gs.value;
    let to = k === "?" ? [] : leaders(k).filter(x => !grp || x[1] === grp).map(x => x[4]).filter(Boolean);
    to = [...new Set(to)];
    const cc = "mafc@mafc.hu";
    if (!to.length) to = [cc];
    const subj = `Próbaedzés-jelentkezés – ${sport}${grp ? " (" + grp + ")" : ""}`;
    const body = [
      "Kedves Szakosztályvezető!", "",
      `A MAFC honlapján keresztül jelentkezem próbaedzésre.`, "",
      `Sportág: ${sport}${grp ? " – " + grp : ""}`,
      `Sportoló neve: ${v("#j-nev")}${gyerek ? " (gyermek)" : ""}`,
      `Születési év / életkor: ${v("#j-kor")}`,
      `Tapasztalat: ${v("#j-szint")}`,
      gyerek ? `Szülő / kapcsolattartó: ${v("#j-szulo")}` : null,
      `E-mail: ${v("#j-email")}`,
      v("#j-tel") ? `Telefon: ${v("#j-tel")}` : null,
      v("#j-uzenet") ? `\nÜzenet:\n${v("#j-uzenet")}` : null,
      "", "Köszönöm, várom a válaszát!", gyerek ? v("#j-szulo") : v("#j-nev")
    ].filter(x => x !== null).join("\n");
    const href = `mailto:${to.join(",")}?cc=${encodeURIComponent(to.includes(cc) ? "" : cc)}&subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`.replace("cc=&", "");
    const done = $("#j-done");
    done.hidden = false;
    done.innerHTML = `<h2>Már csak el kell küldened!</h2><p>Megnyitottuk a levelezőprogramodban a kitöltött e-mailt. Küldd el, és a szakosztály hamarosan jelentkezik.</p>
      <p><b>Címzett:</b> ${to.map(esc).join(", ")}${to.includes(cc) ? "" : `<br><b>Másolat:</b> ${cc}`}</p>
      <p class="note">Nem nyílt meg a levelező? Másold ki a címet és a szöveget, és küldd el bármilyen levelezőből:</p>
      <div class="btns"><button type="button" class="btn btn-ghost-dark" id="j-copy-to">Címzett másolása</button><button type="button" class="btn btn-ghost-dark" id="j-copy-body">Levél szövegének másolása</button><a class="btn btn-bordo" href="${esc(href)}">Levelező megnyitása újra</a></div>`;
    const cp = (t, b) => navigator.clipboard && navigator.clipboard.writeText(t).then(() => { b.textContent = "Kimásolva ✓"; });
    $("#j-copy-to").onclick = ev => cp(to.join(", "), ev.target);
    $("#j-copy-body").onclick = ev => cp(subj + "\n\n" + body, ev.target);
    done.scrollIntoView({ behavior: "smooth", block: "start" });
    location.href = href;
  });
}

/* ---------- keresés ---------- */
const norm = s => (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const plain = h => (h || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const getJSON = u => fetch(u, { cache: "no-cache" }).then(r => r.json()).catch(() => null);
async function buildIndex() {
  const [pages, rop, kos, kez, viz, news, keretTxt] = await Promise.all([
    getJSON("data/kereses-oldalak.json"), getJSON("data/up-roplabda.json"), getJSON("data/up-kosarlabda.json"),
    getJSON("data/up-kezilabda.json"), getJSON("data/up-vizilabda.json"), getJSON("data/hirek.json"),
    fetch("assets/keret-roplabda.js").then(r => r.text()).catch(() => "")]);
  const I = [];
  const add = (cat, t, u, d, x) => I.push({ cat, t, u, d: d || "", x: x || "", nt: norm(t), nx: norm((d || "") + " " + (x || "")) });
  for (const [k, z] of Object.entries(SZ)) {
    const bl = (z.blokk || []).map(b => plain(b.html)).join(" ");
    add("Szakosztályok", `${z.n} szakosztály`, `szakosztaly-${k}.html`, z.bem ? z.bem.lede : `A MAFC ${z.n.toLowerCase()} szakosztálya`,
      [(z.csapatok || []).map(c => c.slice(0, 2).join(" ")).join(", "), z.bem ? plain(z.bem.html) : "", bl].join(" "));
    (z.utanpotlas || []).forEach(t => add("Csapatok", t.cim, `szakosztaly-${k}.html`, `${z.n} – utánpótlás`));
    (z.csapatok || []).forEach(c => add("Csapatok", `${c[0]}`, `szakosztaly-${k}.html${c[2] || ""}`, `${z.n}${c[1] ? " – " + c[1] : ""}`));
  }
  VEZETOK.forEach(v => add("Személyek", v[2], SZ[v[0]] ? `szakosztaly-${v[0]}.html` : "kozzetetelek.html#szakosztalyvezetok", `${v[3]} – ${v[1]}`, v[4]));
  const team = (R, sport, link, label) => R && Object.entries(R.csapatok || {}).forEach(([key, c]) => {
    const where = label(key);
    if (c.edzo) add("Személyek", c.edzo.replace(/^[^:]*:\s*/, ""), link(key), `${c.edzo.split(":")[0]} – ${SZ[sport].n}, ${where}`);
    (c.jatekosok || []).forEach(p => add("Személyek", p[0], link(key), `Játékos – ${SZ[sport].n}, ${where}`, typeof p[2] === "string" ? p[2] : ""));
  });
  team(rop, "roplabda", () => "szakosztaly-roplabda.html#utanpotlas", k => `utánpótlás ${k.replace("|", " ")}`);
  const kosCim = Object.fromEntries((SZ.kosarlabda.utanpotlas || []).map(t => [t.mk, t.cim]));
  team(kos, "kosarlabda", () => "szakosztaly-kosarlabda.html#kosarsuli", k => kosCim[k] || "Kosársuli");
  team(kez, "kezilabda", k => k === "felnott" ? "szakosztaly-kezilabda.html#felnott" : "szakosztaly-kezilabda.html#kz-utanpotlas", k => k === "felnott" ? "felnőtt csapat" : `${k} utánpótlás`);
  const vzc = { ob2: ["#vz-ob2", "Férfi OB II."], noi: ["#vz-noi", "Női OB I/B."], bp: ["#vz-bp", "budapesti bajnokság"] };
  team(viz, "vizilabda", k => `szakosztaly-vizilabda.html${(vzc[k] || [""])[0]}`, k => (vzc[k] || ["", k])[1]);
  try {
    const K = JSON.parse(keretTxt.slice(keretTxt.indexOf("{"), keretTxt.lastIndexOf("}") + 1));
    [...(K.edzok || []), ...(K.jatekosok || [])].forEach(p => add("Személyek", p.n, "szakosztaly-roplabda.html#sz-keret-sec", `${p.p || "Játékos"} – Röplabda, NB I-es férfi csapat`));
  } catch (e) {}
  (pages || []).forEach(p => add("Oldalak", p.t, p.u, p.d, p.x));
  (KIEMELT || []).forEach(k => add("Hírek", k.cim, k.url, `${k.forras} · ${k.datum}`, k.lead));
  ((news && news.items) || []).forEach(n => add("Hírek", n.title, n.link, `${n.team || n.tag || ""} · ${fmtDate(n.date)}`, n.excerpt));
  return I;
}
function snippet(x, words) {
  if (!x) return "";
  const nx = norm(x); let i = -1;
  for (const w of words) { i = nx.indexOf(w); if (i >= 0) break; }
  if (i < 0) return x.length > 180 ? x.slice(0, 180) + "…" : x;
  const a = Math.max(0, i - 70), b = Math.min(x.length, i + 130);
  let s = esc((a ? "…" : "") + x.slice(a, b) + (b < x.length ? "…" : ""));
  for (const w of words) s = s.replace(new RegExp(`(${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi"), "<mark>$1</mark>");
  return s;
}
async function initSearch() {
  const inp = $("#kereso"), box = $("#talalatok"), info = $("#kereso-info");
  const q = new URLSearchParams(location.search).get("q") || "";
  inp.value = q;
  let I = null;
  const run = async () => {
    const qq = inp.value.trim(), words = norm(qq).split(/\s+/).filter(w => w.length > 1 || /\d/.test(w));
    history.replaceState(null, "", qq ? `kereses.html?q=${encodeURIComponent(qq)}` : "kereses.html");
    if (!words.length) { box.innerHTML = ""; return; }
    box.innerHTML = `<p class="muted">Keresés…</p>`;
    I ??= await buildIndex();
    const hits = I.map(e => {
      let sc = 0;
      for (const w of words) { if (e.nt.includes(w)) sc += e.nt.startsWith(w) || e.nt.includes(" " + w) ? 12 : 8; else if (e.nx.includes(w)) sc += 2; else return null; }
      if (e.cat === "Személyek" && !words.some(w => e.nt.includes(w))) return null; // személyt csak névre
      if (e.nt === norm(qq)) sc += 20;
      return { e, sc };
    }).filter(Boolean).sort((a, b) => b.sc - a.sc);
    const seen = new Set(), uniq = hits.filter(h => { const k = h.e.cat + "|" + h.e.t + "|" + h.e.u; if (seen.has(k)) return false; seen.add(k); return true; });
    document.title = `${qq} – Keresés – MAFC`;
    info.textContent = uniq.length ? `${uniq.length} találat erre: „${qq}”` : `Nincs találat erre: „${qq}”. Próbálj rövidebb vagy más kifejezést.`;
    const cats = ["Szakosztályok", "Csapatok", "Személyek", "Oldalak", "Hírek"];
    box.innerHTML = cats.map(c => {
      const l = uniq.filter(h => h.e.cat === c); if (!l.length) return "";
      const li = h => { const ext = /^https?:/.test(h.e.u); return `<li><a href="${esc(h.e.u)}"${ext ? ' target="_blank" rel="noopener"' : ""}>${snippet(h.e.t, words).replace(/…/g, "")}${ext ? " ↗" : ""}</a><span class="muted">${esc(h.e.d)}</span>${h.e.x && c !== "Személyek" ? `<p>${snippet(h.e.x, words)}</p>` : ""}</li>`; };
      return `<div class="kereso-csoport"><h2>${c} <span class="muted">(${l.length})</span></h2><ul class="kereso-lista">${l.slice(0, 12).map(li).join("")}</ul>` +
        (l.length > 12 ? `<details><summary>Még ${l.length - 12} találat</summary><ul class="kereso-lista">${l.slice(12, 200).map(li).join("")}</ul></details>` : "") + `</div>`;
    }).join("");
  };
  $("#kereso-form").addEventListener("submit", e => { e.preventDefault(); run(); });
  let tmr; inp.addEventListener("input", () => { clearTimeout(tmr); tmr = setTimeout(run, 250); });
  if (q) run(); else inp.focus();
}

document.addEventListener("DOMContentLoaded", () => {
  const cp = document.getElementById("adoszam-masol");
  if (cp) cp.addEventListener("click", () => { navigator.clipboard.writeText("19805755143").then(() => { cp.textContent = "Kimásolva ✓"; setTimeout(() => cp.textContent = "Adószám másolása", 2000); }); });
  document.querySelectorAll("iframe.embed").forEach(fr => {
    const fit = () => { try { const d = fr.contentDocument; if (d && d.body) fr.style.height = Math.max(d.documentElement.scrollHeight, d.body.scrollHeight) + "px"; } catch (e) {} };
    fr.addEventListener("load", () => {
      fit();
      try {
        const d = fr.contentDocument;
        new ResizeObserver(fit).observe(d.body);
        d.addEventListener("click", e => { const a = e.target.closest("a[href]"); if (!a || a.target || a.getAttribute("href").startsWith("#")) return; a.target = "_top"; });
      } catch (e) {}
    });
  });
  const tg = document.querySelector(".nav-toggle");
  if (tg) tg.addEventListener("click", () => { const o = document.body.classList.toggle("nav-open"); tg.setAttribute("aria-expanded", o); });
  document.querySelectorAll(".dd-btn").forEach(b => b.addEventListener("click", () => { const d = b.parentElement, o = !d.classList.contains("open"); document.querySelectorAll(".dd.open").forEach(x => x.classList.remove("open")); d.classList.toggle("open", o); b.setAttribute("aria-expanded", o); }));
  document.addEventListener("click", e => { if (!e.target.closest(".dd")) document.querySelectorAll(".dd.open").forEach(x => { x.classList.remove("open"); x.querySelector(".dd-btn").setAttribute("aria-expanded", "false"); }); });
  document.querySelectorAll("[data-until]").forEach(el => { if (todayISO() > el.dataset.until) el.remove(); });
  document.querySelectorAll("a[data-archiv]").forEach(a => a.href = ARCHIV + a.dataset.archiv);
  const p = document.body.dataset.page;
  if (p === "home") initHome();
  if (p === "section") initSection();
  if (p === "infra") initInfra();
  if (p === "search") initSearch();
  if (p === "join") initJoin();
});

/* Híres sportolóink – sportág-szűrő */
(function(){
  var box=document.getElementById('sport-filter'); if(!box) return;
  var cards=[].slice.call(document.querySelectorAll('article.olim, article.proud'));
  var MAP=[['Kosárlabda',/kosárlabda/],['Atlétika',/atlétika/],['Úszás',/úszás/],['Vízilabda',/vízilabda/],['Vívás',/vívás/],['Öttusa',/öttusa/],['Kézilabda',/kézilabda/],['Röplabda',/röplabda/],['Téli sportok',/· sí/],['Egyéb',null]];
  cards.forEach(function(c){var m=(c.querySelector('.proud-meta')||{}).textContent||'';m=m.toLowerCase();var t=[];MAP.forEach(function(x){if(x[1]&&x[1].test(m))t.push(x[0]);});if(!t.length)t.push('Egyéb');c.dataset.sport=t.join('|');});
  var cur='';
  function apply(){cards.forEach(function(c){c.hidden=!!cur&&c.dataset.sport.split('|').indexOf(cur)<0;});
    [].forEach.call(document.querySelectorAll('#buszkek,#olimpikonok,#valogatottak'),function(s){
      [].forEach.call(s.querySelectorAll('.olim-grid'),function(g){var any=[].some.call(g.querySelectorAll('article'),function(a){return !a.hidden;});g.hidden=!any;var h=g.previousElementSibling;if(h&&h.classList.contains('kh'))h.hidden=!any;});});
    [].forEach.call(box.querySelectorAll('button'),function(b){b.setAttribute('aria-pressed',b.dataset.s===cur?'true':'false');});}
  var used={};cards.forEach(function(c){c.dataset.sport.split('|').forEach(function(s){used[s]=(used[s]||0)+1;});});
  var lab=document.createElement('span');lab.textContent='Sportág:';lab.style.cssText='align-self:center;font-weight:600;margin-right:4px';box.appendChild(lab);
  [['','Mind']].concat(MAP.filter(function(x){return used[x[0]];}).map(function(x){return [x[0],x[0]+' ('+used[x[0]]+')'];})).forEach(function(x){var b=document.createElement('button');b.type='button';b.dataset.s=x[0];b.textContent=x[1];b.onclick=function(){cur=x[0];apply();};box.appendChild(b);});
  apply();
})();

// oldalsó fejezetmenü: az éppen olvasott fejezet linkje kiemelve
(() => {
  const links = [...document.querySelectorAll("nav.side a[href^='#']")];
  const map = new Map(links.map(a => [decodeURIComponent(a.getAttribute("href").slice(1)), a]).filter(([id]) => id && document.getElementById(id)));
  if (!map.size || !("IntersectionObserver" in window)) return;
  const vis = new Set();
  const mark = () => {
    const ids = [...map.keys()].filter(id => vis.has(id));
    const cur = ids[0] || null;
    map.forEach((a, id) => { a.classList.toggle("on", id === cur); if (id === cur) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    const sel = cur && map.get(cur); if (sel && window.innerWidth <= 860) sel.scrollIntoView({ block: "nearest", inline: "center" });
  };
  const io = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? vis.add(e.target.id) : vis.delete(e.target.id)); mark(); }, { rootMargin: "-120px 0px -55% 0px" });
  map.forEach((a, id) => io.observe(document.getElementById(id)));
})();
/* ---------- sportágas ábrák: fejléc, menü, kártyák (assets/sport-art.js) ---------- */
const SA_TAG = {
  kosarlabda: "Kosársuli, MAFC-Martos, Kardinális, női csapat", roplabda: "NB I-es férfi csapat, utánpótlás, egyetemi csapatok", kezilabda: "Felnőtt és utánpótlás csapatok",
  vizilabda: "Férfi OB II., női OB I/B., budapesti bajnokság", atletika: "Futás, ugrás, dobás – pályán és terepen", uszas: "Medence, technika, versenyek",
  vivas: "Kard, tőr, párbaj – a pást ritmusa", asztalitenisz: "Gyorsaság és pörgetés a zöld asztalon", tenisz: "Csapatbajnokság és szabadidős tenisz",
  sulyemeles: "Szakítás és lökés – erő és technika", ottusa: "Öt sportág egy versenyben", tajfutas: "Térkép, iránytű, ellenőrzőpontok",
  vitorlazas: "Szél, víz, regatta – Gödön és a Balatonon", floorball: "Gyors, látványos teremsport", fallabda: "Squash – négy fal között",
  aerobik: "Ritmus, step, jó hangulat", aikido: "Az ellent nem állás művészete", buvar: "Merülés, uszonyos sport, víz alatti világ", vizisport: "Kajak, kenu, evezés a Dunán"
};
function saKeys() { return Object.keys(SZ).sort((a, b) => SZ[a].n.localeCompare(SZ[b].n, "hu")); } // ABC-sorrend
const saReduce = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
function saReplay(el) { const s = el.querySelector("svg"); try { s.pauseAnimations(); s.setCurrentTime(0); s.unpauseAnimations(); } catch (e) {} }
function saTilt(box, area) {
  if (saReduce() || !matchMedia("(hover: hover)").matches) return;
  area.addEventListener("mousemove", e => {
    const r = area.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    box.style.transform = `perspective(900px) rotateY(${(x * 10).toFixed(2)}deg) rotateX(${(-y * 8).toFixed(2)}deg) translate3d(${(x * 10).toFixed(1)}px, ${(y * 8).toFixed(1)}px, 0)`;
  });
  area.addEventListener("mouseleave", () => { box.style.transform = ""; });
}
function saInit() {
  const A = window.SPORTART; if (!A) return;
  const key = document.body.dataset.sz;
  // 1. a szakosztályoldal fejléce: a sportág mozgó ábrája
  if (key && SZ[key]) {
    const ph = document.querySelector(".pagehead"), wr = ph && ph.querySelector(".wrap");
    if (wr) {
      wr.classList.add("has-art");
      const d = document.createElement("button");
      d.type = "button"; d.className = "ph-art"; d.title = "Kattints, és újraindul az ábra";
      d.innerHTML = A.scene(key, SZ[key].n);
      d.addEventListener("click", () => saReplay(d));
      const lede = wr.querySelector("#sz-lede");
      if (lede) lede.after(d); else wr.appendChild(d);
      saTilt(d, ph);
    }
    // csapatkártyák: a sportág ikonja
    const teams = document.getElementById("sz-teams");
    const deco = () => teams.querySelectorAll(".card:not(.has-ic)").forEach(c => { c.classList.add("has-ic"); c.insertAdjacentHTML("afterbegin", A.icon(key, "card-ic")); });
    if (teams) { deco(); new MutationObserver(deco).observe(teams, { childList: true }); }
  }
  // 2. főoldal: szakosztály-kártyák és -gombok ikonnal
  document.querySelectorAll('.big4 a[href^="szakosztaly-"], .pills a[href^="szakosztaly-"]').forEach(a => {
    const k = (a.getAttribute("href").match(/szakosztaly-([a-z]+)\.html/) || [])[1]; if (!k || a.querySelector(".sport-ic")) return;
    a.classList.add("sa-link"); a.insertAdjacentHTML("afterbegin", A.icon(k, a.closest(".big4") ? "big-ic" : "pill-ic"));
  });
  // 3. „Szakosztályok” menü: helyérzékeny lenyíló panel élő előnézettel
  const nav = document.querySelector(".navbar"), trg = nav && nav.querySelector('.mainnav > a[href$="#szakosztalyok"]');
  if (!trg || !matchMedia("(hover: hover) and (min-width: 861px)").matches) return;
  const keys = saKeys(), cur = key && SZ[key] ? key : "kosarlabda";
  const mega = document.createElement("div");
  mega.className = "mega"; mega.id = "sa-mega"; mega.hidden = true;
  mega.innerHTML = `<div class="wrap mega-in"><div class="mega-list" role="menu" aria-label="Szakosztályok">${keys.map(k => `<a role="menuitem" class="sa-link${k === key ? " cur" : ""}" href="szakosztaly-${k}.html" data-k="${k}">${A.icon(k)}<span>${esc(SZ[k].n)}</span></a>`).join("")}<a class="mega-all" href="index.html#szakosztalyok">Összes szakosztály a főoldalon →</a></div>` +
    `<a class="mega-prev" href="szakosztaly-${cur}.html"><div class="mega-art"></div><div class="mega-txt"><b></b><span></span><em>Megnyitom →</em></div></a></div>`;
  nav.appendChild(mega);
  trg.setAttribute("aria-haspopup", "true"); trg.setAttribute("aria-expanded", "false"); trg.classList.add("mega-trg");
  const prev = mega.querySelector(".mega-prev"), art = mega.querySelector(".mega-art"), cache = {};
  let shown = "";
  const show = k => {
    if (k === shown) return; shown = k;
    art.innerHTML = cache[k] || (cache[k] = A.scene(k, SZ[k].n));
    prev.href = `szakosztaly-${k}.html`;
    prev.querySelector("b").textContent = SZ[k].n;
    prev.querySelector("span").textContent = SA_TAG[k] || "";
    mega.querySelectorAll(".mega-list a[data-k]").forEach(a => a.classList.toggle("on", a.dataset.k === k));
    art.classList.remove("pop"); void art.offsetWidth; art.classList.add("pop");
  };
  let t;
  const open = () => { clearTimeout(t); if (mega.hidden) { mega.hidden = false; show(cur); requestAnimationFrame(() => mega.classList.add("in")); trg.setAttribute("aria-expanded", "true"); } };
  const close = (now) => { clearTimeout(t); t = setTimeout(() => { mega.classList.remove("in"); mega.hidden = true; shown = ""; trg.setAttribute("aria-expanded", "false"); }, now ? 0 : 220); };
  trg.addEventListener("mouseenter", open); trg.addEventListener("focus", open);
  mega.addEventListener("mouseenter", open); mega.addEventListener("mouseleave", () => close());
  trg.addEventListener("mouseleave", e => { if (!mega.contains(e.relatedTarget)) close(); });
  mega.addEventListener("mouseover", e => { const a = e.target.closest("a[data-k]"); if (a) show(a.dataset.k); });
  mega.addEventListener("focusin", e => { const a = e.target.closest("a[data-k]"); if (a) show(a.dataset.k); });
  mega.addEventListener("focusout", e => { if (!mega.contains(e.relatedTarget) && e.relatedTarget !== trg) close(true); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !mega.hidden) { close(true); trg.focus(); } });
  trg.addEventListener("keydown", e => { if (e.key === "ArrowDown") { e.preventDefault(); open(); mega.querySelector(".mega-list a").focus(); } });
}
document.addEventListener("DOMContentLoaded", saInit);
