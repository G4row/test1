# WSK Toolbox

Jedna prijava, jedan master Excel, sedam modula. Moduli su originalne aplikacije, svaka u svojoj mapi,
a toolbox ih samo povezuje. Statična stranica: radi na GitHub Pagesu, bez servera i bez interneta nakon prvog otvaranja.

## Postavljanje (repo `test`)

1. Na GitHubu napravi repo **test** (Public).
2. **Add file → Upload files** → prenesi sve datoteke i mape iz zipa (ne sam zip). **Commit changes.**
3. **Settings → Pages**: *Deploy from a branch*, grana `main`, mapa `/ (root)` → **Save**.
4. Nakon minute-dvije: **https://g4row.github.io/test/**

## Kako je složeno

| Hub | Mapa | Original |
|---|---|---|
| WAREHOUSE ARCHITECTURE | `wsk/` | WSK (bez vlastite prijave) |
| TRAINING | `sector/` | WSK Training / Sector check (štoperica s tlocrtom u pozadini, smjene od 16:00, analitika s karticama do [Vožnja], Bulk/Picking s blokom, Colli, Sys Fit, Safety, Full) |
| COMMUNICATION | `rep2/` | rep2 + barkod kad dodirneš lokaciju (D14-001-11 → D1400111) |
| COFFEESHOP FINDER | `g4r2o0w/` | g4r2o0w + ★ omiljeni coffeeshopovi s recenzijom |
| BUDGET | `budget/` | WSK Budžet |
| FORKLIFT ROUTES | `route/` | WSK forklift routes. Gore **[1] [2]** bira tlocrt (izbor se pamti): **[1]** `route/index.html` = WSK model A–S (A013D), prednji, srednji i stražnji hodnik, mjere u Settings `RouteSectionM`, `RouteAislePitchM`, `RouteCorridorM`, [Primjer] iz lista Stock; **[2]** `route/plan2.html` = hale 1–3, sektori D09–D60 (D20-013-11, D2001311, D20-013 ili blok D20-1), mjere u Settings `Route2BlockM`, `Route2AislePitchM`, `Route2CorridorM`. Oba: **Optimizirano** ili **Upisani redoslijed**; popis, izbor i tlocrt u AppData |
| HEAT MAP | `heat/` | WSK Heat map: na tlocrtu hala 1–3 boja blokova i sektora po broju zadataka. Podaci iz Treninga (svaki put svježe) ili iz uvezenog Excela; filteri dan, status, tko je dodijelio. Pogled u AppData |

Toolbox oko njih:

- `index.html` prijava (jednom, 8 jezika, ikona laptopa lijevo, **$ donacije** u sredini, ikona aplikacije desno), `hub.html` ikone modula.
- Donacije (samo na prijavi): iDEAL preko bunq.me/g4row i PayPal donate link. Linkovi su u `index.html`.
- Jezik se bira **samo na prijavi**. Moduli ga preuzimaju; gdje ga original nema, otvara se na engleskom.
- `core/bridge.js` je prvi u svakom originalu: bez prijave vraća na prijavu, pušta matrix animaciju
  (Coffeeshop finder: globus i **[ +18 ]**), dodaje mali ◂ jezičak lijevo za povratak na module,
  skriva vlastiti jezik, korisnika i odjavu originala.
- `core/menu.js`: korisnik + ≡ u zaglavlju huba i svakog modula. Izbornik:
  **[SAVE EXCEL]** (sve iz svih modula u jedan master Excel), **[IMPORT EXCEL]** (Excel zamjenjuje podatke na uređaju),
  **[CLEAN CACHE]** (briše sve što je toolbox spremio na uređaju: ključeve `wskt…`, baze `wsk_toolbox` i `wskt_wsk`,
  offline cache — samostalne verzije na /wsk, /rep2, /g4r2o0w ostaju netaknute) i **Odjava**.
  Training ima i stavku *Target, vrijeme i Excel log* (početni ekran Sector checka).
- `core/apps.js` predaje master Excel originalima pri prijavi, a sve što original spremi vraća u Excel.
- `core/plan.js` je tlocrt hala 1–3 (D09–D60, blok od 10 pozicija = 3 m): isti u Treningu, Heat mapu i Forklift routes [2].
- Svaki original ima vlastite ključeve pohrane (`wskt_…`), pa se ne miješa sa samostalnim verzijama na
  g4row.github.io/wsk, /rep2 i /g4r2o0w.

## Master Excel

| Listovi | Tko ih koristi |
|---|---|
| Settings, Clients, Racks, MasterData, Stock, Inbound, Orders, Outbound | WSK — isti nazivi i **isti redoslijed stupaca** kao WSK master |
| Tasks (Origin SECTOR / COMMS / LOG), TaskLog, Notes | Sector check i rep2 |
| Favorites, Reviews, Places | g4r2o0w |
| AppData | Budget, Forklift routes, Heat map i ostalo bez vlastitog lista (tekst, ne mijenjati ručno) |
| LocationFormat, Zones | barkod lokacija u rep2 |
| Users | svi |

- Pravi Excel s podacima tvrtke **nikad** ne stavljaj u repo. U repou je samo demo predložak.
- **Reset** u Sector checku briše i njegove retke u master Excelu (kao i prije: briše sve unose).
- Training: `ShiftDay` = datum smjene (smjena od 16:00 nosi svoj datum i poslije ponoći), `Start`/`End` s
  sekundama. Target i vrijeme su u Settings: `TrainingTarget` (125), `TrainingHours` (7).
- Training, neobavezno po zadatku: `Bulk` i `Picking` (sektor i blok, npr. D14-2), `Colli` (broj kutija),
  `SysFit` i `Safety` (yes / no / prazno), `Full` (yes = cijela paleta otišla na picking, zadatak završava na pickingu). Pregled ima omjer za Safety i Sys Fit, Vrijeme graf po satu.
- Training: Bulk i Picking dobiju D racka koji je dodirnut (može se promijeniti). Kućica [Drugi] je za sektor
  kojeg nema na tlocrtu (npr. D11-4): sprema se kako je upisan, a karta ide do najbližeg (D11-3).
  `Note` (poruka uz zadatak) upisuje se u [EDIT] u detaljima zadatka; datum, vrijeme i trajanje se ne mijenjaju.
- Analiza Treninga: [1] = 1 zadatak je 1, [2] = bodovi (paleta natrag na bulk 2, Full 1, bez bulka 0;
  vrijeme zadatka bez bulka oduzima se od smjene za realni target). Tjedan i Dan su višestruki odabir
  (prva stavka [Svi]); Vrijeme i Colli imaju [Sat] [Dan] [Timeline]; dodir na rack otvara pop-up cijelog racka
  s odabirom sektora. Colli target po lokaciji je u Settings: `TrainingColliTarget` (10).
- `tools/build_training_html.py` radi WSK-training.html: Trening i analiza u jednoj datoteci (s `core/plan.js` unutra), s istim master Excelom.

## Kad nešto promijeniš

- U `sw.js` povećaj `VERSION`, inače mobiteli zadrže staru verziju.
- Novi stupac ili list: `core/schema.js`, pa `python3 tools/build_template.py`.

## Sljedeće

Laptop server doma (server.py + SQLite, sinkronizacija s mobitelom) · vlastita baza na hostingu (iste tablice iz `_Schema`).
