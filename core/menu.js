/* =====================================================================
   WSK Toolbox — the user chip + ≡ menu. The same on the hub and in every
   module (the modules keep their own look; only this bar is added).
     [SAVE EXCEL]    every item of every module -> one master Excel
     [IMPORT EXCEL]  a master Excel replaces the data on this device
     [CLEAN CACHE]   deletes everything this site stored on this device
     Sign out
   Next to the ≡: [$] donations (bunq / PayPal) and the language list; a new language reloads the page.
   WSKMenu.mount(hostSelector, { user, extra: { title, items: [{ label, run }] }, onImported, onExit, site, langs })
   (langs: the languages to offer, default all 8)
   (onExit: after [CLEAN CACHE] / sign-out, default = the toolbox sign-in; site: the name in the texts)
   Self-contained: own CSS (ids/classes start with wskt-), own dialog and
   toast, own texts in the 8 toolbox languages.
   ===================================================================== */
(function () {
  'use strict';
  var ME = document.currentScript;
  var ROOT = ME && ME.src ? ME.src.replace(/core\/menu\.js(\?.*)?$/, '') : '';
  var SITE = (function () {
    try { return location.host + new URL(ROOT || location.href).pathname.replace(/\/[^/]*$/, ''); } catch (e) { return location.host; }
  })();
  var LANG = 'en';
  try { LANG = localStorage.getItem('wskt_lang') || 'en'; } catch (e) { /* blocked */ }

  var D = {
    hr: {
      donate: 'Donacije', don_hint: 'Hvala na podršci!', lang: 'Jezik', lang_hint: 'Stranica se ponovno učita na odabranom jeziku. Moduli bez tog jezika ostaju na engleskom.',
      menu: 'Izbornik', sec_excel: 'Master Excel', sec_dev: 'Ovaj uređaj', sec_mod: 'Modul', out: 'Odjava',
      excel_hint: 'Spremi preuzima sve podatke iz svih modula. Import zamjenjuje podatke na ovom uređaju.',
      clean_hint: 'Briše sve što je {site} spremio na ovom uređaju i vraća na prijavu.',
      saved: 'Excel spremljen: {f}', imp_t: 'Import Excela', pick: 'Odaberi Excel', imp_ok: 'Učitano: {f}', working: 'Učitavam…',
      imp_q: 'Novi Excel zamjenjuje sve podatke na ovom uređaju. Prvo spremi trenutni ako ti treba.',
      file_err: 'Ne mogu pročitati ovu datoteku. Odaberi .xlsx.',
      clean_t: 'Očistiti cache?', clean_save: 'Spremi Excel pa očisti', clean_now: 'Očisti bez spremanja',
      clean_q: 'Brišu se svi podaci koje je {site} spremio na ovom uređaju: master Excel, unosi iz svih modula, prijava i jezik. Ovo se ne može poništiti.',
      out_q: 'Odjava briše podatke s ovog uređaja. Prvo spremi Excel.', out_save: 'Spremi i odjavi', out_now: 'Odjavi bez spremanja',
      cancel: 'Odustani', err: 'Nešto nije u redu: {e}'
    },
    en: {
      donate: 'Donations', don_hint: 'Thanks for the support!', lang: 'Language', lang_hint: 'The page reloads in the chosen language. Modules without it stay in English.',
      menu: 'Menu', sec_excel: 'Master Excel', sec_dev: 'This device', sec_mod: 'Module', out: 'Sign out',
      excel_hint: 'Save downloads the data of every module. Import replaces the data on this device.',
      clean_hint: 'Deletes everything {site} stored on this device and goes back to sign-in.',
      saved: 'Excel saved: {f}', imp_t: 'Import Excel', pick: 'Choose Excel', imp_ok: 'Loaded: {f}', working: 'Loading…',
      imp_q: 'A new Excel replaces all data on this device. Save the current one first if you need it.',
      file_err: "Can't read this file. Choose an .xlsx.",
      clean_t: 'Clean the cache?', clean_save: 'Save Excel, then clean', clean_now: 'Clean without saving',
      clean_q: 'Everything {site} stored on this device is deleted: the master Excel, the entries of every module, the sign-in and the language. This cannot be undone.',
      out_q: 'Signing out deletes the data on this device. Save the Excel first.', out_save: 'Save and sign out', out_now: 'Sign out without saving',
      cancel: 'Cancel', err: 'Something went wrong: {e}'
    },
    nl: {
      donate: 'Donaties', don_hint: 'Bedankt voor de steun!', lang: 'Taal', lang_hint: 'De pagina laadt opnieuw in de gekozen taal. Modules zonder die taal blijven Engels.',
      menu: 'Menu', sec_excel: 'Master Excel', sec_dev: 'Dit apparaat', sec_mod: 'Module', out: 'Uitloggen',
      excel_hint: 'Opslaan downloadt de gegevens van alle modules. Importeren vervangt de gegevens op dit apparaat.',
      clean_hint: 'Wist alles wat {site} op dit apparaat heeft opgeslagen en gaat terug naar inloggen.',
      saved: 'Excel opgeslagen: {f}', imp_t: 'Excel importeren', pick: 'Kies Excel', imp_ok: 'Geladen: {f}', working: 'Laden…',
      imp_q: 'Een nieuwe Excel vervangt alle gegevens op dit apparaat. Sla eerst de huidige op als je die nodig hebt.',
      file_err: 'Dit bestand kan niet worden gelezen. Kies een .xlsx.',
      clean_t: 'Cache wissen?', clean_save: 'Excel opslaan, dan wissen', clean_now: 'Wissen zonder opslaan',
      clean_q: 'Alles wat {site} op dit apparaat heeft opgeslagen wordt gewist: de master Excel, de invoer van alle modules, de login en de taal. Dit kan niet ongedaan worden gemaakt.',
      out_q: 'Uitloggen wist de gegevens op dit apparaat. Sla eerst de Excel op.', out_save: 'Opslaan en uitloggen', out_now: 'Uitloggen zonder opslaan',
      cancel: 'Annuleren', err: 'Er ging iets mis: {e}'
    },
    pl: {
      donate: 'Darowizny', don_hint: 'Dziękujemy za wsparcie!', lang: 'Język', lang_hint: 'Strona wczyta się ponownie w wybranym języku. Moduły bez tego języka zostają po angielsku.',
      menu: 'Menu', sec_excel: 'Master Excel', sec_dev: 'To urządzenie', sec_mod: 'Moduł', out: 'Wyloguj',
      excel_hint: 'Zapisz pobiera dane ze wszystkich modułów. Import zastępuje dane na tym urządzeniu.',
      clean_hint: 'Usuwa wszystkie dane zapisane przez {site} na tym urządzeniu i wraca do logowania.',
      saved: 'Excel zapisany: {f}', imp_t: 'Import Excela', pick: 'Wybierz Excel', imp_ok: 'Wczytano: {f}', working: 'Wczytywanie…',
      imp_q: 'Nowy Excel zastąpi wszystkie dane na tym urządzeniu. Najpierw zapisz obecny, jeśli go potrzebujesz.',
      file_err: 'Nie można odczytać tego pliku. Wybierz .xlsx.',
      clean_t: 'Wyczyścić pamięć podręczną?', clean_save: 'Zapisz Excel i wyczyść', clean_now: 'Wyczyść bez zapisu',
      clean_q: 'Zostaną usunięte wszystkie dane zapisane przez {site} na tym urządzeniu: master Excel, wpisy ze wszystkich modułów, logowanie i język. Tego nie można cofnąć.',
      out_q: 'Wylogowanie usuwa dane z tego urządzenia. Najpierw zapisz Excel.', out_save: 'Zapisz i wyloguj', out_now: 'Wyloguj bez zapisu',
      cancel: 'Anuluj', err: 'Coś poszło nie tak: {e}'
    },
    pt: {
      donate: 'Donativos', don_hint: 'Obrigado pelo apoio!', lang: 'Idioma', lang_hint: 'A página volta a carregar no idioma escolhido. Os módulos sem esse idioma ficam em inglês.',
      menu: 'Menu', sec_excel: 'Master Excel', sec_dev: 'Este dispositivo', sec_mod: 'Módulo', out: 'Terminar sessão',
      excel_hint: 'Guardar descarrega os dados de todos os módulos. Importar substitui os dados neste dispositivo.',
      clean_hint: 'Apaga tudo o que {site} guardou neste dispositivo e volta ao início de sessão.',
      saved: 'Excel guardado: {f}', imp_t: 'Importar Excel', pick: 'Escolher Excel', imp_ok: 'Carregado: {f}', working: 'A carregar…',
      imp_q: 'Um novo Excel substitui todos os dados neste dispositivo. Guarde primeiro o atual se precisar dele.',
      file_err: 'Não foi possível ler este ficheiro. Escolha um .xlsx.',
      clean_t: 'Limpar a cache?', clean_save: 'Guardar Excel e limpar', clean_now: 'Limpar sem guardar',
      clean_q: 'Tudo o que {site} guardou neste dispositivo é apagado: o Excel mestre, os registos de todos os módulos, a sessão e o idioma. Não é possível anular.',
      out_q: 'Terminar sessão apaga os dados deste dispositivo. Guarde primeiro o Excel.', out_save: 'Guardar e sair', out_now: 'Sair sem guardar',
      cancel: 'Cancelar', err: 'Algo correu mal: {e}'
    },
    et: {
      donate: 'Annetused', don_hint: 'Aitäh toetuse eest!', lang: 'Keel', lang_hint: 'Leht laaditakse valitud keeles uuesti. Selle keeleta moodulid jäävad inglise keelde.',
      menu: 'Menüü', sec_excel: 'Master Excel', sec_dev: 'See seade', sec_mod: 'Moodul', out: 'Logi välja',
      excel_hint: 'Salvesta laadib alla kõigi moodulite andmed. Import asendab selle seadme andmed.',
      clean_hint: 'Kustutab kõik, mille {site} on sellesse seadmesse salvestanud, ja viib tagasi sisselogimisse.',
      saved: 'Excel salvestatud: {f}', imp_t: 'Exceli import', pick: 'Vali Excel', imp_ok: 'Laaditud: {f}', working: 'Laadin…',
      imp_q: 'Uus Excel asendab kõik selle seadme andmed. Salvesta enne praegune, kui seda vajad.',
      file_err: 'Seda faili ei saa lugeda. Vali .xlsx.',
      clean_t: 'Tühjendada vahemälu?', clean_save: 'Salvesta Excel, siis tühjenda', clean_now: 'Tühjenda salvestamata',
      clean_q: 'Kustutatakse kõik, mille {site} on sellesse seadmesse salvestanud: master Excel, kõigi moodulite kirjed, sisselogimine ja keel. Seda ei saa tagasi võtta.',
      out_q: 'Väljalogimine kustutab selle seadme andmed. Salvesta enne Excel.', out_save: 'Salvesta ja logi välja', out_now: 'Logi välja salvestamata',
      cancel: 'Tühista', err: 'Midagi läks valesti: {e}'
    },
    es: {
      donate: 'Donaciones', don_hint: '¡Gracias por el apoyo!', lang: 'Idioma', lang_hint: 'La página se recarga en el idioma elegido. Los módulos sin ese idioma quedan en inglés.',
      menu: 'Menú', sec_excel: 'Master Excel', sec_dev: 'Este dispositivo', sec_mod: 'Módulo', out: 'Cerrar sesión',
      excel_hint: 'Guardar descarga los datos de todos los módulos. Importar reemplaza los datos de este dispositivo.',
      clean_hint: 'Borra todo lo que {site} guardó en este dispositivo y vuelve al inicio de sesión.',
      saved: 'Excel guardado: {f}', imp_t: 'Importar Excel', pick: 'Elegir Excel', imp_ok: 'Cargado: {f}', working: 'Cargando…',
      imp_q: 'Un Excel nuevo reemplaza todos los datos de este dispositivo. Guarda antes el actual si lo necesitas.',
      file_err: 'No se puede leer este archivo. Elige un .xlsx.',
      clean_t: '¿Limpiar la caché?', clean_save: 'Guardar Excel y limpiar', clean_now: 'Limpiar sin guardar',
      clean_q: 'Se borra todo lo que {site} guardó en este dispositivo: el Excel maestro, las entradas de todos los módulos, la sesión y el idioma. No se puede deshacer.',
      out_q: 'Cerrar sesión borra los datos de este dispositivo. Guarda antes el Excel.', out_save: 'Guardar y salir', out_now: 'Salir sin guardar',
      cancel: 'Cancelar', err: 'Algo salió mal: {e}'
    },
    it: {
      donate: 'Donazioni', don_hint: 'Grazie per il supporto!', lang: 'Lingua', lang_hint: 'La pagina si ricarica nella lingua scelta. I moduli senza quella lingua restano in inglese.',
      menu: 'Menu', sec_excel: 'Master Excel', sec_dev: 'Questo dispositivo', sec_mod: 'Modulo', out: 'Esci',
      excel_hint: 'Salva scarica i dati di tutti i moduli. Importa sostituisce i dati su questo dispositivo.',
      clean_hint: 'Cancella tutto ciò che {site} ha salvato su questo dispositivo e torna all’accesso.',
      saved: 'Excel salvato: {f}', imp_t: 'Importa Excel', pick: 'Scegli Excel', imp_ok: 'Caricato: {f}', working: 'Caricamento…',
      imp_q: 'Un nuovo Excel sostituisce tutti i dati su questo dispositivo. Salva prima quello attuale se ti serve.',
      file_err: 'Impossibile leggere questo file. Scegli un .xlsx.',
      clean_t: 'Svuotare la cache?', clean_save: 'Salva Excel e svuota', clean_now: 'Svuota senza salvare',
      clean_q: 'Viene cancellato tutto ciò che {site} ha salvato su questo dispositivo: il master Excel, le voci di tutti i moduli, l’accesso e la lingua. Non si può annullare.',
      out_q: 'Uscire cancella i dati da questo dispositivo. Salva prima l’Excel.', out_save: 'Salva ed esci', out_now: 'Esci senza salvare',
      cancel: 'Annulla', err: 'Qualcosa è andato storto: {e}'
    }
  };
  function t(k, v) {
    var s = (D[LANG] && D[LANG][k] != null) ? D[LANG][k] : (D.en[k] != null ? D.en[k] : k);
    if (v) s = s.replace(/\{(\w+)\}/g, function (m, p) { return v[p] != null ? v[p] : m; });
    return s;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---------- look (the hub's chip + ≡, the options panel of rep2) ---------- */
  var F = '"WSKT Mono","JetBrains Mono",ui-monospace,Menlo,Consolas,monospace';
  var CSS =
    '@font-face{font-family:"WSKT Mono";src:url("' + ROOT + 'fonts/JetBrainsMono.ttf") format("truetype");font-weight:100 800;font-display:swap}' +
    '#wskt-bar,#wskt-bar *,#wskt-dlg,#wskt-dlg *,#wskt-toast{box-sizing:border-box}' +
    '#wskt-bar button,#wskt-dlg button{all:unset;box-sizing:border-box;cursor:pointer;font-family:' + F + '}' +
    '#wskt-bar button:focus-visible,#wskt-dlg button:focus-visible{outline:2px solid #00ff41;outline-offset:2px}' +
    '#wskt-bar{display:flex;align-items:center;justify-content:flex-end;gap:8px;flex:none;margin:0;font:400 13px/1.2 ' + F + ';color:#b6ffc8;text-transform:none;letter-spacing:normal}' +
    '#wskt-bar.float{position:fixed;top:10px;right:10px;z-index:2147481000}' +
    '#wskt-bar .wskt-chip{display:block;font-size:13px;line-height:1.2;color:#e6ffec;border:1px solid #0f4d22;padding:6px 10px;max-width:34vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;background:rgba(3,12,5,.6)}' +
    '#wskt-bar .wskt-mw{position:relative}' +
    '#wskt-bar .wskt-ib{width:38px;height:38px;display:grid;place-items:center;background:rgba(3,12,5,.88);border:1px solid #1f7a3a;color:#7d8f82}' +
    '#wskt-bar .wskt-ib:hover,#wskt-bar .wskt-ib[aria-expanded="true"]{border-color:#00ff41;background:#062b11;color:#b6ffc8}' +
    '#wskt-bar .wskt-ib svg{width:19px;height:19px}' +
    /* [$] donations: matrix rain behind the sign, like the sign-in screen */
    '#wskt-bar .wskt-don{position:relative;overflow:hidden;color:#00ff41;box-shadow:0 0 10px rgba(0,255,65,.15)}' +
    '#wskt-bar .wskt-don[aria-expanded="true"]{box-shadow:0 0 14px rgba(0,255,65,.35)}' +
    '#wskt-bar .wskt-rain{position:absolute;inset:0;display:flex;justify-content:space-around;overflow:hidden;font:400 8px/1.05 ' + F + ';color:#00ff41;opacity:.38;pointer-events:none}' +
    '#wskt-bar .wskt-rain i{font-style:normal;writing-mode:vertical-rl;text-orientation:upright;animation:wskt-fall 3.2s linear infinite}' +
    '#wskt-bar .wskt-rain i:nth-child(2){animation-duration:2.4s;animation-delay:-1.1s}#wskt-bar .wskt-rain i:nth-child(3){animation-duration:2.9s;animation-delay:-.6s}' +
    '@keyframes wskt-fall{from{transform:translateY(-50%)}to{transform:translateY(0)}}' +
    '#wskt-bar .wskt-sign{position:relative;font:700 21px/1 ' + F + ';color:#00ff41;text-shadow:0 0 9px rgba(0,255,65,.85);animation:wskt-flick 6s steps(1) infinite}' +
    '@keyframes wskt-flick{0%,100%{opacity:1}91%{opacity:.55}92%{opacity:1}95%{opacity:.7}96%{opacity:1}}' +
    /* language: globe + the code of the current language */
    '#wskt-bar .wskt-lg{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;color:#b6ffc8}' +
    '#wskt-bar .wskt-lg svg{width:15px;height:15px;color:#00ff41}' +
    '#wskt-bar .wskt-lg b{font:700 10px/1 ' + F + ';letter-spacing:.06em}' +
    '#wskt-bar .wskt-menu.sm{width:240px}' +
    '#wskt-bar .wskt-opts a{display:flex;align-items:center;gap:10px;width:100%;min-height:44px;padding:8px 12px;color:#a6f0bb;border-top:1px solid #0f4d22;font-size:14px;letter-spacing:.04em;text-decoration:none}' +
    '#wskt-bar .wskt-opts a:first-child{border-top:0}#wskt-bar .wskt-opts a:hover{background:#062b11;color:#e6ffec}' +
    '#wskt-bar .wskt-opts .ext{margin-left:auto;color:#5fd47f}' +
    '#wskt-bar .wskt-opts .cd{width:24px;flex:none;font-weight:700;color:#00ff41;letter-spacing:.06em}' +
    '#wskt-bar .wskt-opts [aria-checked="true"]{background:#00ff41;color:#020602}#wskt-bar .wskt-opts [aria-checked="true"] .cd{color:#020602}' +
    '#wskt-bar .wskt-opts [aria-checked="true"]:hover{background:#b6ffc8;color:#020602}' +
    '#wskt-bar .wskt-opts .ok{margin-left:auto;font-weight:700}' +
    '@media (max-width:420px){#wskt-bar{gap:6px}#wskt-bar .wskt-ib{width:34px;height:34px}#wskt-bar .wskt-chip{max-width:24vw;padding:6px 7px;font-size:12px}#wskt-bar .wskt-sign{font-size:19px}}' +
    '@media (prefers-reduced-motion:reduce){#wskt-bar .wskt-rain i,#wskt-bar .wskt-sign{animation:none}}' +
    '#wskt-bar .wskt-menu{position:absolute;right:0;top:calc(100% + 6px);width:270px;max-width:calc(100vw - 16px);max-height:calc(100vh - 90px);overflow-y:auto;z-index:2147481000;' +
      'background:#030c05;border:1px solid #1f7a3a;box-shadow:0 12px 40px rgba(0,0,0,.6);padding:12px;display:flex;flex-direction:column;gap:12px;text-align:left;color:#b6ffc8;font-size:14px}' +
    '#wskt-bar .wskt-menu[hidden]{display:none}' +
    '#wskt-bar .wskt-lbl{display:block;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#a6f0bb;margin:0 0 8px}' +
    '#wskt-bar .wskt-opts{display:flex;flex-direction:column;border:1px solid #0f4d22}' +
    '#wskt-bar .wskt-opts button{display:flex;align-items:center;gap:10px;width:100%;min-height:44px;padding:8px 12px;color:#a6f0bb;border-top:1px solid #0f4d22;font-size:14px;letter-spacing:.04em}' +
    '#wskt-bar .wskt-opts button:first-child{border-top:0}' +
    '#wskt-bar .wskt-opts button:hover{background:#062b11;color:#e6ffec}' +
    '#wskt-bar .wskt-opts .ic{width:16px;flex:none;text-align:center;color:#00ff41}' +
    '#wskt-bar .wskt-opts .warn .ic{color:#ff6b5e}' +
    '#wskt-bar .wskt-hint{margin:6px 0 0;font-size:12px;line-height:1.45;color:#5fd47f}' +
    '#wskt-bar .wskt-out{display:block;width:100%;min-height:44px;text-align:center;border:1px solid #ff6b5e;color:#ff6b5e;font-size:14px}' +
    '#wskt-bar .wskt-out:hover{background:rgba(255,107,94,.12);color:#ffb3ab}' +
    '#wskt-dlg{width:min(420px,calc(100% - 24px));max-width:none;margin:auto;padding:18px;background:#030c05;color:#b6ffc8;border:1px solid #1f7a3a;font:400 14px/1.5 ' + F + ';box-shadow:0 12px 40px rgba(0,0,0,.6)}' +
    '#wskt-dlg::backdrop{background:rgba(0,0,0,.72)}' +
    '#wskt-dlg h2{margin:0 0 10px;font:600 16px/1.3 ' + F + ';color:#e6ffec;letter-spacing:.02em}' +
    '#wskt-dlg p{margin:0 0 16px;color:#a6f0bb}' +
    '#wskt-dlg .acts{display:flex;flex-direction:column;gap:8px}' +
    '#wskt-dlg .acts button{display:block;min-height:44px;padding:8px 12px;text-align:center;border:1px solid #1f7a3a;color:#b6ffc8;font-size:14px}' +
    '#wskt-dlg .acts button:hover{background:#062b11;border-color:#00ff41;color:#e6ffec}' +
    '#wskt-dlg .acts .primary{background:#00ff41;border-color:#00ff41;color:#020602;font-weight:700}' +
    '#wskt-dlg .acts .primary:hover{background:#b6ffc8;color:#020602}' +
    '#wskt-dlg .acts .danger{border-color:#ff6b5e;color:#ff6b5e}' +
    '#wskt-dlg .acts .danger:hover{background:rgba(255,107,94,.12);color:#ffb3ab}' +
    '#wskt-toast{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:2147482500;max-width:calc(100% - 32px);padding:10px 16px;background:#030c05;border:1px solid #00ff41;color:#e6ffec;font:400 14px/1.4 ' + F + ';box-shadow:0 0 24px rgba(0,255,65,.2)}' +
    '#wskt-toast.err{border-color:#ff6b5e;color:#ffb3ab}#wskt-toast[hidden]{display:none}' +
    '@media print{#wskt-bar,#wskt-toast{display:none!important}}';
  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
  var GLOBE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.5 3.9 5.5 3.9 9s-1.3 6.5-3.9 9c-2.6-2.5-3.9-5.5-3.9-9S9.4 5.5 12 3z"/></svg>';
  var RAIN = '<span class="wskt-rain" aria-hidden="true"><i>ｦ7ﾊﾂ3ｦ7ﾊﾂ3</i><i>3ﾈﾀ0ｷ3ﾈﾀ0ｷ</i><i>ﾐ0ｷ1ﾈﾐ0ｷ1ﾈ</i></span>';
  var DONATE = [                                                       // the same links as on the sign-in screen
    { label: 'iDEAL · bunq', href: 'https://bunq.me/g4row' },
    { label: 'PayPal', href: 'https://www.paypal.com/donate/?hosted_button_id=8Q5SHNLLDPPGY' }
  ];
  var ALL_LANGS = ['hr', 'en', 'nl', 'pl', 'pt', 'et', 'es', 'it'];
  var NAMES = { hr: 'Hrvatski', en: 'English', nl: 'Nederlands', pl: 'Polski', pt: 'Português', et: 'Eesti', es: 'Español', it: 'Italiano' };

  function style() {
    if (document.getElementById('wskt-menu-css')) return;
    var s = document.createElement('style');
    s.id = 'wskt-menu-css';
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  /* ---------- toast + dialog ---------- */
  var toastTimer = 0;
  function toast(msg, err) {
    var el = document.getElementById('wskt-toast');
    if (!el) { el = document.createElement('div'); el.id = 'wskt-toast'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
    el.className = err ? 'err' : '';
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 3600);
  }
  /* buttons: [{ label, value, cls, now }] — now() runs inside the tap itself (a file picker needs that) */
  function dialog(o) {
    return new Promise(function (resolve) {
      var old = document.getElementById('wskt-dlg');
      if (old) old.remove();
      var d = document.createElement('dialog'), val = null;
      d.id = 'wskt-dlg';
      d.innerHTML = '<h2>' + esc(o.title) + '</h2>' + (o.text ? '<p>' + esc(o.text) + '</p>' : '') + '<div class="acts">' +
        o.buttons.map(function (b, i) { return '<button type="button" data-i="' + i + '" class="' + (b.cls || '') + '">' + esc(b.label) + '</button>'; }).join('') + '</div>';
      document.body.appendChild(d);
      d.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-i]');
        if (b) {
          var def = o.buttons[+b.getAttribute('data-i')];
          val = def.value == null ? null : def.value;
          if (def.now) def.now();
          d.close();
        } else if (e.target === d) d.close();
      });
      d.addEventListener('close', function () { d.remove(); resolve(val); });
      d.showModal();
    });
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* ---------- actions ---------- */
  var opts = {};
  function sync() { return window.WSKT_SYNC ? WSKT_SYNC.flush() : Promise.resolve(); }      // the module's last change first
  function quiet() { if (window.WSKT_SYNC) WSKT_SYNC.suspend(); }                          // nothing more from the module
  function save() {
    return sync().then(function () { return WSKStore.saveExcel(); })
      .then(function (f) { toast(t('saved', { f: f })); return f; })
      .catch(function (e) { toast(t('err', { e: e && e.message ? e.message : e }), true); throw e; });
  }
  var input = null;
  function picker() {
    if (!input) {
      input = document.createElement('input');
      input.type = 'file';
      input.accept = '.xlsx,.xlsm,.xls,.ods,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      input.hidden = true;
      document.body.appendChild(input);
      input.addEventListener('change', function () {
        var f = input.files && input.files[0];
        if (!f) return;
        toast(t('working'));
        sync().then(function () {
          quiet();
          return WSKStore.parseFile(f);
        }).then(function (p) {
          return WSKStore.replaceAll(p).then(function () { return p; });
        }).then(function (p) {
          toast(t('imp_ok', { file: p.fileName, f: p.fileName }));
          if (opts.onImported) opts.onImported(p);
          else setTimeout(function () { location.reload(); }, 700);          // the module reads its data again
        }).catch(function () {
          if (window.WSKT_SYNC) WSKT_SYNC.resume();
          toast(t('file_err'), true);
        });
      });
    }
    input.value = '';
    return input;
  }
  function importExcel() {
    dialog({ title: t('imp_t'), text: t('imp_q'), buttons: [
      { label: t('pick'), value: 'ok', cls: 'primary', now: function () { picker().click(); } },
      { label: t('cancel'), value: null }
    ] });
  }
  function clean() {
    dialog({ title: t('clean_t'), text: t('clean_q', { site: site() }), buttons: [
      { label: t('clean_save'), value: 'save', cls: 'primary' },
      { label: t('clean_now'), value: 'now', cls: 'danger' },
      { label: t('cancel'), value: null }
    ] }).then(function (v) {
      if (!v) return;
      var p = v === 'save' ? save().then(function () { return wait(900); }) : Promise.resolve();
      return p.then(function () { quiet(); return WSKStore.wipe(); })
        .then(exit);
    }).catch(function () { /* save failed: nothing deleted */ });
  }
  function signOut() {
    dialog({ title: t('out'), text: t('out_q'), buttons: [
      { label: t('out_save'), value: 'save', cls: 'primary' },
      { label: t('out_now'), value: 'now', cls: 'danger' },
      { label: t('cancel'), value: null }
    ] }).then(function (v) {
      if (!v) return;
      var p = v === 'save' ? save().then(function () { return wait(900); }) : Promise.resolve();
      return p.then(function () { quiet(); return WSKStore.signOut(); })
        .then(exit);
    }).catch(function () { /* save failed: stay signed in */ });
  }
  function exit() { if (opts.onExit) opts.onExit(); else location.replace(ROOT + 'index.html'); }   // back to the sign-in
  function site() { return opts.site || SITE; }
  function setLang(l) {
    if (!l || l === LANG) return;
    try { localStorage.setItem('wskt_lang', l); } catch (e) { /* blocked */ }
    LANG = l;
    sync().catch(function () {}).then(function () { location.reload(); });   // the page and the module open again in it
  }
  var ACT = { save: function () { save().catch(function () {}); }, imp: importExcel, clean: clean, out: signOut };

  /* ---------- the bar ---------- */
  var bar = null;
  function build() {
    var ex = opts.extra && opts.extra.items && opts.extra.items.length ? opts.extra : null;
    var langs = (opts.langs && opts.langs.length ? opts.langs : ALL_LANGS).filter(function (l) { return NAMES[l]; });
    var cur = langs.indexOf(LANG) > -1 ? LANG : (langs.indexOf('en') > -1 ? 'en' : langs[0]);
    var el = document.createElement('div');
    el.id = 'wskt-bar';
    el.innerHTML = '<span class="wskt-chip" title="' + esc(opts.user) + '">' + esc(opts.user) + '</span>' +
      /* [$] donations */
      '<div class="wskt-mw"><button type="button" class="wskt-ib wskt-don" data-wp="don" aria-haspopup="true" aria-expanded="false" aria-label="' + esc(t('donate')) + '" title="' + esc(t('donate')) + '">' + RAIN + '<span class="wskt-sign" aria-hidden="true">$</span></button>' +
      '<div class="wskt-menu sm" data-wp="don" hidden><div><span class="wskt-lbl">' + esc(t('donate')) + '</span><div class="wskt-opts">' +
        DONATE.map(function (d) { return '<a href="' + esc(d.href) + '" target="_blank" rel="noopener"><span class="ic" aria-hidden="true">›</span><span>' + esc(d.label) + '</span><span class="ext" aria-hidden="true">↗</span></a>'; }).join('') +
      '</div><p class="wskt-hint">' + esc(t('don_hint')) + '</p></div></div></div>' +
      /* language */
      (langs.length > 1 ? '<div class="wskt-mw"><button type="button" class="wskt-ib wskt-lg" data-wp="lg" aria-haspopup="true" aria-expanded="false" aria-label="' + esc(t('lang') + ': ' + NAMES[cur]) + '" title="' + esc(t('lang') + ': ' + NAMES[cur]) + '">' + GLOBE + '<b>' + cur.toUpperCase() + '</b></button>' +
      '<div class="wskt-menu sm" data-wp="lg" role="menu" hidden><div><span class="wskt-lbl">' + esc(t('lang')) + '</span><div class="wskt-opts">' +
        langs.map(function (l) { return '<button type="button" role="menuitemradio" aria-checked="' + (l === cur) + '" data-wl="' + l + '" lang="' + l + '"><span class="cd">' + l.toUpperCase() + '</span><span>' + esc(NAMES[l]) + '</span>' + (l === cur ? '<span class="ok" aria-hidden="true">✓</span>' : '') + '</button>'; }).join('') +
      '</div><p class="wskt-hint">' + esc(t('lang_hint')) + '</p></div></div></div>' : '') +
      /* ≡ menu */
      '<div class="wskt-mw"><button type="button" class="wskt-ib" data-wp="menu" aria-haspopup="true" aria-expanded="false" aria-label="' + esc(t('menu')) + '" title="' + esc(t('menu')) + '">' + ICON + '</button>' +
      '<div class="wskt-menu" data-wp="menu" role="menu" hidden>' +
        '<div><span class="wskt-lbl">' + esc(t('sec_excel')) + '</span><div class="wskt-opts">' +
          '<button type="button" role="menuitem" data-wa="save"><span class="ic">↓</span><span>[SAVE EXCEL]</span></button>' +
          '<button type="button" role="menuitem" data-wa="imp"><span class="ic">↑</span><span>[IMPORT EXCEL]</span></button>' +
        '</div><p class="wskt-hint">' + esc(t('excel_hint')) + '</p></div>' +
        (ex ? '<div><span class="wskt-lbl">' + esc(ex.title || t('sec_mod')) + '</span><div class="wskt-opts">' +
          ex.items.map(function (x, i) { return '<button type="button" role="menuitem" data-wx="' + i + '"><span class="ic">›</span><span>' + esc(x.label) + '</span></button>'; }).join('') +
        '</div></div>' : '') +
        '<div><span class="wskt-lbl">' + esc(t('sec_dev')) + '</span><div class="wskt-opts">' +
          '<button type="button" role="menuitem" data-wa="clean" class="warn"><span class="ic">×</span><span>[CLEAN CACHE]</span></button>' +
        '</div><p class="wskt-hint">' + esc(t('clean_hint', { site: site() })) + '</p></div>' +
        '<button type="button" role="menuitem" class="wskt-out" data-wa="out">' + esc(t('out')) + '</button>' +
      '</div></div>';
    var btns = [].slice.call(el.querySelectorAll('button.wskt-ib')), panels = [].slice.call(el.querySelectorAll('.wskt-menu'));
    function panelOf(b) { return el.querySelector('.wskt-menu[data-wp="' + b.getAttribute('data-wp') + '"]'); }
    function fit(p) {                                   // keep an open list inside the screen
      p.style.right = '';
      var r = p.getBoundingClientRect(), W = document.documentElement.clientWidth;
      if (r.left < 8) p.style.right = (r.left - 8) + 'px';
      else if (r.right > W - 8) p.style.right = (r.right - (W - 8)) + 'px';
    }
    function closeAll() { panels.forEach(function (p) { p.hidden = true; }); btns.forEach(function (b) { b.setAttribute('aria-expanded', 'false'); }); }
    function open(b, on) {
      closeAll();
      if (!on) return;
      var p = panelOf(b);
      p.hidden = false; b.setAttribute('aria-expanded', 'true'); fit(p);
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { open(b, panelOf(b).hidden); }); });
    panels.forEach(function (p) {
      p.addEventListener('click', function (e) {
        e.stopPropagation();
        if (e.target.closest('a[href]')) { closeAll(); return; }          // a donation link opens in a new tab
        var a = e.target.closest('[data-wa]'), x = e.target.closest('[data-wx]'), l = e.target.closest('[data-wl]');
        if (!a && !x && !l) return;
        closeAll();
        if (a) ACT[a.getAttribute('data-wa')]();
        else if (x) ex.items[+x.getAttribute('data-wx')].run();
        else setLang(l.getAttribute('data-wl'));
      });
    });
    document.addEventListener('click', function (e) { if (!el.contains(e.target)) closeAll(); }, true);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeAll(); });
    return el;
  }
  /* the bar goes into the page's own header (host: a selector, or a function that returns the element
     or null); pages that redraw or hide their header get it back, floating top right when there is none */
  function mount(host, o) {
    opts = o || {};
    style();
    bar = build();
    function target() {
      if (typeof host === 'function') return host();
      var h = host ? document.querySelector(host) : null;
      return h && (h.offsetParent !== null || getComputedStyle(h).position === 'fixed') ? h : null;
    }
    function place() {
      var h = target();
      if (h) { if (bar.parentNode !== h) { bar.classList.remove('float'); h.appendChild(bar); } }
      else if (!bar.classList.contains('float') || bar.parentNode !== document.body) { bar.classList.add('float'); document.body.appendChild(bar); }
    }
    place();
    var queued = false;
    new MutationObserver(function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; place(); });
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    return bar;
  }

  window.WSKMenu = { mount: mount, save: function () { return save(); }, importExcel: importExcel, clean: clean, signOut: signOut, toast: toast, dialog: dialog, t: t };
})();
