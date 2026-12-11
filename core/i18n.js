/* WSK Toolbox — languages. The language is chosen on the sign-in screen (later: the globe next to ≡);
   every other page uses the stored choice. Missing keys fall back to English. */
(function () {
  'use strict';

  var LANGS = ['hr', 'en', 'nl', 'pl', 'pt', 'et', 'es', 'it'];
  var NAMES = { hr: 'Hrvatski', en: 'English', nl: 'Nederlands', pl: 'Polski', pt: 'Português', et: 'Eesti', es: 'Español', it: 'Italiano' };
  var KEY = 'wskt_lang';

  var D = {
    hr: {
      sub: 'Jedna prijava za sve module.', lang: 'Jezik', name: 'Ime', name_ph: 'npr. marko',
      master: 'Master Excel', pick: 'Odaberi Excel', demo: 'Demo predložak',
      no_file: 'Bez datoteke kreneš s praznim tablicama.', file_ok: '{file} · tablica: {n}',
      file_extra: 'Ostali listovi ({n}) ostaju kakvi jesu.', file_err: 'Ne mogu pročitati ovu datoteku. Odaberi .xlsx.',
      enter: '[ PRIJAVA ]', note: 'Podaci ostaju na ovom uređaju. Ništa se ne šalje.', tpl: 'Preuzmi prazan predložak', donate: 'Donacije',
      err_name: 'Upiši ime.', loading: 'Učitavam…', clear: 'Ukloni',
      mode_t: 'Način rada', m_off: 'Offline · klijent', m_off_d: 'Sve ostaje na ovom uređaju.',
      m_lap: 'Laptop · doma', m_lap_d: 'Sinkronizacija s laptopom na kućnoj mreži.',
      m_srv: 'Ovaj laptop je server', m_srv_d: 'Mobiteli se spajaju na ovaj laptop.',
      soon: 'uskoro', active: 'aktivno', close: 'Zatvori', mode_aria: 'Način rada',
      inst_aria: 'Instaliraj aplikaciju', ios_t: 'Instaliraj na iPhone', ios_1: 'U Safariju dodirni Dijeli.',
      ios_2: 'Odaberi Dodaj na početni zaslon.', ios_3: 'Prijavi se tek u instaliranoj aplikaciji: ona ima vlastitu pohranu.',
      modules: 'Moduli', d_wh: 'Lokacije, layout, inventar, barkod i QR.', d_tr: 'Sector check i KPI.',
      d_co: 'Zadaci i poruke među radnicima.', d_cf: 'Skladišta oko 6 gradova i praćenje prijava za posao.', d_bu: 'Kako skladište troši novac.',
      phase: 'faza {n}', soon_toast: '{m} je u izradi ({p}).', old: 'stara verzija ↗',
      data: 'Podaci', src: 'Izvor', src_none: 'bez datoteke', loaded: 'učitano {d}',
      storage: 'Pohrana: {u} od {q}', persist_ok: 'trajna pohrana uključena', persist_no: 'preglednik smije obrisati podatke — spremaj Excel',
      warn_rows: '{t}: {n} redaka. Vrijeme je za laptop.', save: 'Spremi Excel', load: 'Učitaj Excel',
      load_q: 'Novi Excel zamjenjuje sve podatke na ovom uređaju. Nastaviti?', saved: 'Excel spremljen.', replaced: 'Učitano: {file}',
      out: 'Odjava', out_q: 'Odjava briše podatke s ovog uređaja. Prvo spremi Excel.', out_save: 'Spremi i odjavi',
      out_now: 'Odjavi bez spremanja', cancel: 'Odustani', yes: 'Nastavi', tables_n: 'tablica: {n} · redaka: {r}',
      footer: 'Faza 1 · core', menu: 'Izbornik', device: 'uređaj', err_generic: 'Nešto nije uspjelo: {e}', other: 'Ostali listovi'
    },
    en: {
      sub: 'One sign-in for every module.', lang: 'Language', name: 'Name', name_ph: 'e.g. marko',
      master: 'Master Excel', pick: 'Choose Excel', demo: 'Demo template',
      no_file: 'No file: you start with empty tables.', file_ok: '{file} · {n} tables',
      file_extra: '{n} other sheets are kept as they are.', file_err: "Can't read this file. Choose an .xlsx.",
      enter: '[ SIGN IN ]', note: 'Data stays on this device. Nothing is sent.', tpl: 'Download empty template', donate: 'Donations',
      err_name: 'Enter a name.', loading: 'Loading…', clear: 'Remove',
      mode_t: 'Mode', m_off: 'Offline · client', m_off_d: 'Everything stays on this device.',
      m_lap: 'Laptop · home', m_lap_d: 'Sync with the laptop on your home network.',
      m_srv: 'This laptop is the server', m_srv_d: 'Phones connect to this laptop.',
      soon: 'soon', active: 'active', close: 'Close', mode_aria: 'Mode',
      inst_aria: 'Install app', ios_t: 'Install on iPhone', ios_1: 'In Safari, tap Share.',
      ios_2: 'Choose Add to Home Screen.', ios_3: 'Sign in only in the installed app: it has its own storage.',
      modules: 'Modules', d_wh: 'Locations, layout, inventory, barcode and QR.', d_tr: 'Sector check and KPIs.',
      d_co: 'Tasks and messages between workers.', d_cf: 'Warehouses around 6 cities and a job-application tracker.', d_bu: 'How the warehouse spends money.',
      phase: 'phase {n}', soon_toast: '{m} is being built ({p}).', old: 'old version ↗',
      data: 'Data', src: 'Source', src_none: 'no file', loaded: 'loaded {d}',
      storage: 'Storage: {u} of {q}', persist_ok: 'persistent storage on', persist_no: 'the browser may delete data — save the Excel',
      warn_rows: '{t}: {n} rows. Time for the laptop.', save: 'Save Excel', load: 'Load Excel',
      load_q: 'A new Excel replaces all data on this device. Continue?', saved: 'Excel saved.', replaced: 'Loaded: {file}',
      out: 'Sign out', out_q: 'Signing out deletes the data on this device. Save the Excel first.', out_save: 'Save and sign out',
      out_now: 'Sign out without saving', cancel: 'Cancel', yes: 'Continue', tables_n: '{n} tables · {r} rows',
      footer: 'Phase 1 · core', menu: 'Menu', device: 'device', err_generic: 'Something went wrong: {e}', other: 'Other sheets'
    },
    nl: {
      sub: 'Eén keer inloggen voor alle modules.', lang: 'Taal', name: 'Naam', name_ph: 'bijv. marko',
      master: 'Master-Excel', pick: 'Kies Excel', demo: 'Demo-sjabloon',
      no_file: 'Geen bestand: je begint met lege tabellen.', file_ok: '{file} · {n} tabellen',
      file_extra: '{n} andere bladen blijven bewaard.', file_err: 'Dit bestand kan niet worden gelezen. Kies een .xlsx.',
      enter: '[ INLOGGEN ]', note: 'Gegevens blijven op dit apparaat. Er wordt niets verstuurd.', tpl: 'Leeg sjabloon downloaden', donate: 'Donaties',
      err_name: 'Vul een naam in.', loading: 'Laden…', clear: 'Verwijderen',
      mode_t: 'Werkmodus', m_off: 'Offline · client', m_off_d: 'Alles blijft op dit apparaat.',
      m_lap: 'Laptop · thuis', m_lap_d: 'Synchroniseren met de laptop op je thuisnetwerk.',
      m_srv: 'Deze laptop is de server', m_srv_d: 'Telefoons maken verbinding met deze laptop.',
      soon: 'binnenkort', active: 'actief', close: 'Sluiten', mode_aria: 'Werkmodus',
      inst_aria: 'App installeren', ios_t: 'Installeren op iPhone', ios_1: 'Tik in Safari op Deel.',
      ios_2: 'Kies Zet op beginscherm.', ios_3: 'Log pas in de geïnstalleerde app in: die heeft eigen opslag.',
      modules: 'Modules', d_wh: 'Locaties, layout, voorraad, barcode en QR.', d_tr: "Sector check en KPI's.",
      d_co: 'Taken en berichten tussen collega’s.', d_cf: 'Magazijnen rond 6 steden en je sollicitaties bijhouden.', d_bu: 'Hoe het magazijn geld uitgeeft.',
      phase: 'fase {n}', soon_toast: '{m} is in aanbouw ({p}).', old: 'oude versie ↗',
      data: 'Gegevens', src: 'Bron', src_none: 'geen bestand', loaded: 'geladen {d}',
      storage: 'Opslag: {u} van {q}', persist_ok: 'permanente opslag aan', persist_no: 'de browser mag gegevens wissen — sla de Excel op',
      warn_rows: '{t}: {n} rijen. Tijd voor de laptop.', save: 'Excel opslaan', load: 'Excel laden',
      load_q: 'Een nieuwe Excel vervangt alle gegevens op dit apparaat. Doorgaan?', saved: 'Excel opgeslagen.', replaced: 'Geladen: {file}',
      out: 'Uitloggen', out_q: 'Uitloggen wist de gegevens op dit apparaat. Sla eerst de Excel op.', out_save: 'Opslaan en uitloggen',
      out_now: 'Uitloggen zonder opslaan', cancel: 'Annuleren', yes: 'Doorgaan', tables_n: '{n} tabellen · {r} rijen',
      footer: 'Fase 1 · core', menu: 'Menu', device: 'apparaat', err_generic: 'Er ging iets mis: {e}', other: 'Andere bladen'
    },
    pl: {
      sub: 'Jedno logowanie do wszystkich modułów.', lang: 'Język', name: 'Imię', name_ph: 'np. marko',
      master: 'Główny Excel', pick: 'Wybierz Excel', demo: 'Szablon demo',
      no_file: 'Bez pliku: zaczynasz od pustych tabel.', file_ok: '{file} · tabele: {n}',
      file_extra: 'Inne arkusze ({n}) zostają bez zmian.', file_err: 'Nie można odczytać tego pliku. Wybierz .xlsx.',
      enter: '[ ZALOGUJ ]', note: 'Dane zostają na tym urządzeniu. Nic nie jest wysyłane.', tpl: 'Pobierz pusty szablon', donate: 'Darowizny',
      err_name: 'Wpisz imię.', loading: 'Wczytywanie…', clear: 'Usuń',
      mode_t: 'Tryb pracy', m_off: 'Offline · klient', m_off_d: 'Wszystko zostaje na tym urządzeniu.',
      m_lap: 'Laptop · w domu', m_lap_d: 'Synchronizacja z laptopem w sieci domowej.',
      m_srv: 'Ten laptop jest serwerem', m_srv_d: 'Telefony łączą się z tym laptopem.',
      soon: 'wkrótce', active: 'aktywny', close: 'Zamknij', mode_aria: 'Tryb pracy',
      inst_aria: 'Zainstaluj aplikację', ios_t: 'Instalacja na iPhonie', ios_1: 'W Safari stuknij Udostępnij.',
      ios_2: 'Wybierz Do ekranu początkowego.', ios_3: 'Zaloguj się dopiero w zainstalowanej aplikacji: ma własną pamięć.',
      modules: 'Moduły', d_wh: 'Lokalizacje, układ, zapasy, kody kreskowe i QR.', d_tr: 'Sector check i KPI.',
      d_co: 'Zadania i wiadomości między pracownikami.', d_cf: 'Magazyny wokół 6 miast i śledzenie aplikacji o pracę.', d_bu: 'Jak magazyn wydaje pieniądze.',
      phase: 'etap {n}', soon_toast: '{m} jest w budowie ({p}).', old: 'stara wersja ↗',
      data: 'Dane', src: 'Źródło', src_none: 'brak pliku', loaded: 'wczytano {d}',
      storage: 'Pamięć: {u} z {q}', persist_ok: 'trwała pamięć włączona', persist_no: 'przeglądarka może usunąć dane — zapisz Excel',
      warn_rows: '{t}: {n} wierszy. Czas na laptop.', save: 'Zapisz Excel', load: 'Wczytaj Excel',
      load_q: 'Nowy Excel zastąpi wszystkie dane na tym urządzeniu. Kontynuować?', saved: 'Excel zapisany.', replaced: 'Wczytano: {file}',
      out: 'Wyloguj', out_q: 'Wylogowanie usuwa dane z tego urządzenia. Najpierw zapisz Excel.', out_save: 'Zapisz i wyloguj',
      out_now: 'Wyloguj bez zapisu', cancel: 'Anuluj', yes: 'Kontynuuj', tables_n: 'tabele: {n} · wiersze: {r}',
      footer: 'Etap 1 · core', menu: 'Menu', device: 'urządzenie', err_generic: 'Coś poszło nie tak: {e}', other: 'Inne arkusze'
    },
    pt: {
      sub: 'Um só início de sessão para todos os módulos.', lang: 'Idioma', name: 'Nome', name_ph: 'ex.: marko',
      master: 'Excel principal', pick: 'Escolher Excel', demo: 'Modelo de demonstração',
      no_file: 'Sem ficheiro: começa com tabelas vazias.', file_ok: '{file} · {n} tabelas',
      file_extra: '{n} outras folhas são mantidas.', file_err: 'Não é possível ler este ficheiro. Escolha um .xlsx.',
      enter: '[ ENTRAR ]', note: 'Os dados ficam neste dispositivo. Nada é enviado.', tpl: 'Transferir modelo vazio', donate: 'Donativos',
      err_name: 'Escreva um nome.', loading: 'A carregar…', clear: 'Remover',
      mode_t: 'Modo de trabalho', m_off: 'Offline · cliente', m_off_d: 'Tudo fica neste dispositivo.',
      m_lap: 'Portátil · em casa', m_lap_d: 'Sincronização com o portátil na rede de casa.',
      m_srv: 'Este portátil é o servidor', m_srv_d: 'Os telemóveis ligam-se a este portátil.',
      soon: 'em breve', active: 'ativo', close: 'Fechar', mode_aria: 'Modo de trabalho',
      inst_aria: 'Instalar aplicação', ios_t: 'Instalar no iPhone', ios_1: 'No Safari, toque em Partilhar.',
      ios_2: 'Escolha Adicionar ao ecrã principal.', ios_3: 'Inicie sessão só na aplicação instalada: tem armazenamento próprio.',
      modules: 'Módulos', d_wh: 'Localizações, layout, inventário, código de barras e QR.', d_tr: 'Sector check e KPI.',
      d_co: 'Tarefas e mensagens entre colegas.', d_cf: 'Armazéns à volta de 6 cidades e candidaturas de emprego.', d_bu: 'Como o armazém gasta dinheiro.',
      phase: 'fase {n}', soon_toast: '{m} está em construção ({p}).', old: 'versão antiga ↗',
      data: 'Dados', src: 'Origem', src_none: 'sem ficheiro', loaded: 'carregado {d}',
      storage: 'Armazenamento: {u} de {q}', persist_ok: 'armazenamento persistente ativo', persist_no: 'o navegador pode apagar os dados — guarde o Excel',
      warn_rows: '{t}: {n} linhas. Está na hora do portátil.', save: 'Guardar Excel', load: 'Carregar Excel',
      load_q: 'Um novo Excel substitui todos os dados neste dispositivo. Continuar?', saved: 'Excel guardado.', replaced: 'Carregado: {file}',
      out: 'Terminar sessão', out_q: 'Terminar sessão apaga os dados deste dispositivo. Guarde primeiro o Excel.', out_save: 'Guardar e sair',
      out_now: 'Sair sem guardar', cancel: 'Cancelar', yes: 'Continuar', tables_n: '{n} tabelas · {r} linhas',
      footer: 'Fase 1 · core', menu: 'Menu', device: 'dispositivo', err_generic: 'Algo correu mal: {e}', other: 'Outras folhas'
    },
    et: {
      sub: 'Üks sisselogimine kõigi moodulite jaoks.', lang: 'Keel', name: 'Nimi', name_ph: 'nt marko',
      master: 'Põhi-Excel', pick: 'Vali Excel', demo: 'Demomall',
      no_file: 'Ilma failita alustad tühjade tabelitega.', file_ok: '{file} · {n} tabelit',
      file_extra: '{n} muud lehte jäävad alles.', file_err: 'Seda faili ei saa lugeda. Vali .xlsx-fail.',
      enter: '[ LOGI SISSE ]', note: 'Andmed jäävad sellesse seadmesse. Midagi ei saadeta.', tpl: 'Laadi alla tühi mall', donate: 'Annetused',
      err_name: 'Sisesta nimi.', loading: 'Laadimine…', clear: 'Eemalda',
      mode_t: 'Töörežiim', m_off: 'Võrguühenduseta · klient', m_off_d: 'Kõik jääb sellesse seadmesse.',
      m_lap: 'Sülearvuti · kodus', m_lap_d: 'Sünkroonimine sülearvutiga koduvõrgus.',
      m_srv: 'See sülearvuti on server', m_srv_d: 'Telefonid ühenduvad selle sülearvutiga.',
      soon: 'varsti', active: 'aktiivne', close: 'Sulge', mode_aria: 'Töörežiim',
      inst_aria: 'Paigalda rakendus', ios_t: 'Paigalda iPhone’i', ios_1: 'Puuduta Safaris nuppu Jaga.',
      ios_2: 'Vali Lisa avakuvale.', ios_3: 'Logi sisse alles paigaldatud rakenduses: sellel on oma salvestusruum.',
      modules: 'Moodulid', d_wh: 'Asukohad, paigutus, laoseis, vöötkood ja QR.', d_tr: 'Sector check ja KPI-d.',
      d_co: 'Ülesanded ja sõnumid töötajate vahel.', d_cf: 'Laod 6 linna ümber ja tööavalduste jälgimine.', d_bu: 'Kuidas ladu raha kulutab.',
      phase: 'etapp {n}', soon_toast: '{m} on valmimisel ({p}).', old: 'vana versioon ↗',
      data: 'Andmed', src: 'Allikas', src_none: 'fail puudub', loaded: 'laaditud {d}',
      storage: 'Salvestusruum: {u} / {q}', persist_ok: 'püsiv salvestus sees', persist_no: 'brauser võib andmed kustutada — salvesta Excel',
      warn_rows: '{t}: {n} rida. Aeg sülearvuti jaoks.', save: 'Salvesta Excel', load: 'Laadi Excel',
      load_q: 'Uus Excel asendab kõik selle seadme andmed. Jätkata?', saved: 'Excel salvestatud.', replaced: 'Laaditud: {file}',
      out: 'Logi välja', out_q: 'Väljalogimine kustutab selle seadme andmed. Salvesta enne Excel.', out_save: 'Salvesta ja logi välja',
      out_now: 'Logi välja salvestamata', cancel: 'Tühista', yes: 'Jätka', tables_n: '{n} tabelit · {r} rida',
      footer: 'Etapp 1 · core', menu: 'Menüü', device: 'seade', err_generic: 'Midagi läks valesti: {e}', other: 'Muud lehed'
    },
    es: {
      sub: 'Un solo inicio de sesión para todos los módulos.', lang: 'Idioma', name: 'Nombre', name_ph: 'p. ej. marko',
      master: 'Excel maestro', pick: 'Elegir Excel', demo: 'Plantilla demo',
      no_file: 'Sin archivo: empiezas con tablas vacías.', file_ok: '{file} · {n} tablas',
      file_extra: 'Se conservan otras {n} hojas.', file_err: 'No se puede leer este archivo. Elige un .xlsx.',
      enter: '[ ENTRAR ]', note: 'Los datos se quedan en este dispositivo. No se envía nada.', tpl: 'Descargar plantilla vacía', donate: 'Donaciones',
      err_name: 'Escribe un nombre.', loading: 'Cargando…', clear: 'Quitar',
      mode_t: 'Modo de trabajo', m_off: 'Sin conexión · cliente', m_off_d: 'Todo se queda en este dispositivo.',
      m_lap: 'Portátil · en casa', m_lap_d: 'Sincronización con el portátil en la red de casa.',
      m_srv: 'Este portátil es el servidor', m_srv_d: 'Los móviles se conectan a este portátil.',
      soon: 'pronto', active: 'activo', close: 'Cerrar', mode_aria: 'Modo de trabajo',
      inst_aria: 'Instalar la app', ios_t: 'Instalar en iPhone', ios_1: 'En Safari, toca Compartir.',
      ios_2: 'Elige Añadir a pantalla de inicio.', ios_3: 'Inicia sesión solo en la app instalada: tiene su propio almacenamiento.',
      modules: 'Módulos', d_wh: 'Ubicaciones, layout, inventario, código de barras y QR.', d_tr: 'Sector check y KPI.',
      d_co: 'Tareas y mensajes entre trabajadores.', d_cf: 'Almacenes alrededor de 6 ciudades y seguimiento de candidaturas.', d_bu: 'Cómo gasta dinero el almacén.',
      phase: 'fase {n}', soon_toast: '{m} está en construcción ({p}).', old: 'versión antigua ↗',
      data: 'Datos', src: 'Origen', src_none: 'sin archivo', loaded: 'cargado {d}',
      storage: 'Almacenamiento: {u} de {q}', persist_ok: 'almacenamiento persistente activado', persist_no: 'el navegador puede borrar los datos — guarda el Excel',
      warn_rows: '{t}: {n} filas. Es hora del portátil.', save: 'Guardar Excel', load: 'Cargar Excel',
      load_q: 'Un Excel nuevo sustituye todos los datos de este dispositivo. ¿Continuar?', saved: 'Excel guardado.', replaced: 'Cargado: {file}',
      out: 'Cerrar sesión', out_q: 'Cerrar sesión borra los datos de este dispositivo. Guarda antes el Excel.', out_save: 'Guardar y salir',
      out_now: 'Salir sin guardar', cancel: 'Cancelar', yes: 'Continuar', tables_n: '{n} tablas · {r} filas',
      footer: 'Fase 1 · core', menu: 'Menú', device: 'dispositivo', err_generic: 'Algo salió mal: {e}', other: 'Otras hojas'
    },
    it: {
      sub: 'Un solo accesso per tutti i moduli.', lang: 'Lingua', name: 'Nome', name_ph: 'es. marko',
      master: 'Excel principale', pick: 'Scegli Excel', demo: 'Modello demo',
      no_file: 'Senza file: inizi con tabelle vuote.', file_ok: '{file} · {n} tabelle',
      file_extra: 'Altri {n} fogli vengono conservati.', file_err: 'Impossibile leggere questo file. Scegli un .xlsx.',
      enter: '[ ACCEDI ]', note: 'I dati restano su questo dispositivo. Non viene inviato nulla.', tpl: 'Scarica il modello vuoto', donate: 'Donazioni',
      err_name: 'Inserisci un nome.', loading: 'Caricamento…', clear: 'Rimuovi',
      mode_t: 'Modalità di lavoro', m_off: 'Offline · client', m_off_d: 'Tutto resta su questo dispositivo.',
      m_lap: 'Portatile · a casa', m_lap_d: 'Sincronizzazione con il portatile sulla rete di casa.',
      m_srv: 'Questo portatile è il server', m_srv_d: 'I telefoni si collegano a questo portatile.',
      soon: 'presto', active: 'attiva', close: 'Chiudi', mode_aria: 'Modalità di lavoro',
      inst_aria: "Installa l'app", ios_t: 'Installa su iPhone', ios_1: 'In Safari, tocca Condividi.',
      ios_2: 'Scegli Aggiungi alla schermata Home.', ios_3: "Accedi solo nell'app installata: ha una memoria propria.",
      modules: 'Moduli', d_wh: 'Ubicazioni, layout, inventario, codice a barre e QR.', d_tr: 'Sector check e KPI.',
      d_co: 'Compiti e messaggi tra colleghi.', d_cf: 'Magazzini intorno a 6 città e candidature di lavoro.', d_bu: 'Come il magazzino spende i soldi.',
      phase: 'fase {n}', soon_toast: '{m} è in costruzione ({p}).', old: 'versione vecchia ↗',
      data: 'Dati', src: 'Origine', src_none: 'nessun file', loaded: 'caricato {d}',
      storage: 'Memoria: {u} di {q}', persist_ok: 'memoria persistente attiva', persist_no: "il browser può cancellare i dati — salva l'Excel",
      warn_rows: '{t}: {n} righe. È ora del portatile.', save: 'Salva Excel', load: 'Carica Excel',
      load_q: 'Un nuovo Excel sostituisce tutti i dati su questo dispositivo. Continuare?', saved: 'Excel salvato.', replaced: 'Caricato: {file}',
      out: 'Esci', out_q: "Uscire cancella i dati su questo dispositivo. Salva prima l'Excel.", out_save: 'Salva ed esci',
      out_now: 'Esci senza salvare', cancel: 'Annulla', yes: 'Continua', tables_n: '{n} tabelle · {r} righe',
      footer: 'Fase 1 · core', menu: 'Menu', device: 'dispositivo', err_generic: 'Qualcosa è andato storto: {e}', other: 'Altri fogli'
    }
  };

  function detect() {
    var s = null;
    try { s = localStorage.getItem(KEY); } catch (e) { /* blocked */ }
    if (LANGS.indexOf(s) > -1) return s;
    var n = ((navigator.languages && navigator.languages[0]) || navigator.language || 'en').slice(0, 2).toLowerCase();
    return LANGS.indexOf(n) > -1 ? n : 'en';
  }
  var lang = detect();

  function t(k, v) {
    var s = D[lang] && D[lang][k] != null ? D[lang][k] : (D.en[k] != null ? D.en[k] : k);
    if (v) s = s.replace(/\{(\w+)\}/g, function (m, p) { return v[p] != null ? v[p] : m; });
    return s;
  }
  function apply(root) {
    root = root || document;
    document.documentElement.lang = lang;
    root.querySelectorAll('[data-i]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i')); });
    root.querySelectorAll('[data-i-ph]').forEach(function (el) { el.placeholder = t(el.getAttribute('data-i-ph')); });
    root.querySelectorAll('[data-i-aria]').forEach(function (el) {
      var s = t(el.getAttribute('data-i-aria'));
      el.setAttribute('aria-label', s);
      el.title = s;
    });
  }

  window.WSKi18n = {
    LANGS: LANGS,
    NAMES: NAMES,
    get: function () { return lang; },
    set: function (l) {
      if (LANGS.indexOf(l) < 0) return;
      lang = l;
      try { localStorage.setItem(KEY, l); } catch (e) { /* only the language is remembered */ }
    },
    t: t,
    apply: apply,
    /* modules add their own texts: WSKi18n.add({ hr: {...}, en: {...}, ... }) */
    add: function (dict) {
      Object.keys(dict).forEach(function (l) { D[l] = Object.assign(D[l] || {}, dict[l]); });
    },
    /* compact form: WSKi18n.list('a b c', { hr: ['A', 'B', 'C'], en: [...] }) */
    list: function (keys, langs) {
      var k = keys.trim().split(/\s+/);
      Object.keys(langs).forEach(function (l) {
        var o = {};
        k.forEach(function (key, i) { if (langs[l][i] != null) o[key] = langs[l][i]; });
        D[l] = Object.assign(D[l] || {}, o);
      });
    }
  };
})();
