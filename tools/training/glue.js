/* =====================================================================
   WSK Training — one-file version (built by tools/build_training_html.py)
   Takes the place of core/bridge.js. The Training module and the Excel code
   are the same as in the WSK Toolbox, so the saved file is the same master Excel:
     · not signed in → sign-in here: language, name, the master Excel
     · signed in     → Training straight away, with the toolbox chip + ≡ menu
                        ([SAVE EXCEL] [IMPORT EXCEL] [CLEAN CACHE] Sign out)
     · every change of the Training goes into the master Excel (IndexedDB) like in the toolbox
   ===================================================================== */
(function () {
  'use strict';
  var K = WSKApps.K, LANGS = WSKApps.LANGS.sector;     // en / nl / hr
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* blocked */ } }
  var lang = lsGet('wskt_lang');
  if (LANGS.indexOf(lang) < 0) {
    var nav = String(navigator.language || '').slice(0, 2).toLowerCase();
    lang = LANGS.indexOf(nav) > -1 ? nav : (lang && lang !== 'en' && /^(hr|bs|sr)$/.test(lang) ? 'hr' : 'en');
  }
  var T = {
    en: { kicker: 'WAREHOUSE_SWISS_KNIFE', title: 'Training', language: 'Language', name: 'Your name', name_ph: 'Name', name_err: 'Enter your name.',
      excel: 'Master Excel', pick: 'Tap to choose the master Excel', pick_hint: 'The same file as in the WSK Toolbox (WSK_master_… .xlsx)',
      reading: 'Reading…', read_ok: 'Sheets: {s} · Training tasks: {n}', read_last: 'last shift: {d}', read_err: "Can't read this file. Choose an .xlsx.",
      not_master: 'This is not a WSK master Excel (none of its sheets are known).', remove: 'Remove',
      start: 'Start', no_file: 'Without an Excel you start with a new, empty master Excel.', working: 'Loading…',
      note: 'Data stays in this browser. Save it with ≡ → [SAVE EXCEL]: the file opens in the WSK Toolbox as it is.',
      cfg: 'Target, time and Excel log', skip: 'tap to skip', site: 'WSK Training' },
    nl: { kicker: 'WAREHOUSE_SWISS_KNIFE', title: 'Training', language: 'Taal', name: 'Je naam', name_ph: 'Naam', name_err: 'Vul je naam in.',
      excel: 'Master Excel', pick: 'Tik om de master Excel te kiezen', pick_hint: 'Hetzelfde bestand als in de WSK Toolbox (WSK_master_… .xlsx)',
      reading: 'Lezen…', read_ok: 'Bladen: {s} · Training-taken: {n}', read_last: 'laatste dienst: {d}', read_err: 'Dit bestand kan niet worden gelezen. Kies een .xlsx.',
      not_master: 'Dit is geen WSK master Excel (geen bekende bladen).', remove: 'Verwijderen',
      start: 'Start', no_file: 'Zonder Excel begin je met een nieuwe, lege master Excel.', working: 'Laden…',
      note: 'Gegevens blijven in deze browser. Sla ze op met ≡ → [SAVE EXCEL]: het bestand opent zo in de WSK Toolbox.',
      cfg: 'Target, tijd en Excel-log', skip: 'tik om over te slaan', site: 'WSK Training' },
    hr: { kicker: 'WAREHOUSE_SWISS_KNIFE', title: 'Trening', language: 'Jezik', name: 'Tvoje ime', name_ph: 'Ime', name_err: 'Upiši ime.',
      excel: 'Master Excel', pick: 'Dodirni za odabir master Excela', pick_hint: 'Ista datoteka kao u WSK Toolboxu (WSK_master_… .xlsx)',
      reading: 'Čitam…', read_ok: 'Listova: {s} · Zadataka u Treningu: {n}', read_last: 'zadnja smjena: {d}', read_err: 'Ne mogu pročitati ovu datoteku. Odaberi .xlsx.',
      not_master: 'Ovo nije WSK master Excel (nijedan list nije poznat).', remove: 'Ukloni',
      start: 'Start', no_file: 'Bez Excela počinješ s novim, praznim master Excelom.', working: 'Učitavam…',
      note: 'Podaci ostaju u ovom pregledniku. Spremi ih preko ≡ → [SAVE EXCEL]: datoteka se takva otvara u WSK Toolboxu.',
      cfg: 'Target, vrijeme i Excel log', skip: 'dodirni za preskok', site: 'WSK Training' }
  };
  function tx(k, v) {
    var s = (T[lang] && T[lang][k] != null) ? T[lang][k] : T.en[k];
    if (v) s = s.replace(/\{(\w+)\}/g, function (m, p) { return v[p] != null ? v[p] : m; });
    return s;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function css(text) { var st = document.createElement('style'); st.textContent = text; document.head.appendChild(st); }

  var sess = WSKStore.session();

  /* =================== not signed in: the sign-in =================== */
  if (!sess) {
    document.documentElement.classList.add('wskt-gate');
    css('html.wskt-gate #scrHome,html.wskt-gate #scrApp,html.wskt-gate #toast{display:none!important}' +
      '#wsktLogin{position:relative;z-index:1;min-height:100vh;display:flex;flex-direction:column;padding:20px 0}' +
      '#wsktLogin .file-box .msg{margin:2px 0 0}');
    var parsed = null, busy = false;
    var render = function () {
      var el = document.getElementById('wsktLogin');
      var nm = el ? (document.getElementById('lgName') || {}).value || '' : '';
      if (!el) { el = document.createElement('section'); el.id = 'wsktLogin'; document.body.insertBefore(el, document.body.firstChild); }
      document.documentElement.lang = lang;
      document.title = 'WSK · ' + tx('title');
      el.innerHTML = '<div class="home">' +
        '<div class="home-head"><span class="kicker">' + tx('kicker') + '</span><h1 class="display">' + esc(tx('title')) + '<span class="cursor"></span></h1><span class="cmd">$ wsk --training</span></div>' +
        '<div class="field"><span class="lbl">' + esc(tx('language')) + '</span><div class="lang-row" role="group" aria-label="' + esc(tx('language')) + '">' +
          LANGS.map(function (l) { return '<button type="button" data-lg="' + l + '" aria-pressed="' + (l === lang) + '">' + l.toUpperCase() + '</button>'; }).join('') + '</div></div>' +
        '<div class="field"><label class="lbl" for="lgName">' + esc(tx('name')) + '</label>' +
          '<input type="text" id="lgName" value="' + esc(nm) + '" placeholder="' + esc(tx('name_ph')) + '" autocomplete="username" maxlength="40" enterkeyhint="go" list="lgUsers">' +
          '<datalist id="lgUsers">' + users().map(function (u) { return '<option value="' + esc(u) + '"></option>'; }).join('') + '</datalist>' +
          '<p class="msg err" id="lgNameMsg"></p></div>' +
        '<div class="field"><span class="lbl">' + esc(tx('excel')) + '</span>' +
          '<label class="drop" id="lgDrop"><input type="file" id="lgFile" class="sr" accept=".xlsx,.xlsm,.xls,.ods,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet">' +
          '<span class="ico">⇪</span><span>' + esc(tx('pick')) + '</span><span class="hint">' + esc(tx('pick_hint')) + '</span></label>' +
          '<div id="lgInfo">' + info() + '</div></div>' +
        '<button type="button" class="btn btn-primary btn-block big" id="lgGo">' + esc(tx('start')) + ' →</button>' +
        '<p class="hint" style="margin-top:12px;text-align:center">' + esc(parsed && parsed.ok ? tx('note') : tx('no_file') + ' ' + tx('note')) + '</p>' +
      '</div>';
    };
    var users = function () {
      var u = parsed && parsed.ok && parsed.p.tables.Users ? parsed.p.tables.Users.rows : [];
      return u.map(function (r) { return r.Name; }).filter(Boolean);
    };
    var info = function () {
      if (!parsed) return '';
      var head = '<div class="file-box"><div class="file-head"><b>' + esc(parsed.name) + '</b><button type="button" class="link danger" id="lgClear">' + esc(tx('remove')) + '</button></div>';
      if (parsed.busy) return head + '<p class="msg">' + esc(tx('reading')) + '</p></div>';
      if (!parsed.ok) return head + '<p class="msg err">' + esc(parsed.err) + '</p></div>';
      var tasks = parsed.p.tables.Tasks ? parsed.p.tables.Tasks.rows.filter(function (r) { return r.Origin === 'SECTOR' || r.Origin === 'LOG'; }) : [];
      var last = tasks.map(function (r) { return String(r.ShiftDay || '').slice(0, 10); }).filter(Boolean).sort().pop();
      return head + '<p class="msg ok">✓ ' + esc(tx('read_ok', { s: parsed.p.found + parsed.p.extra, n: tasks.length })) + (last ? ' · ' + esc(tx('read_last', { d: last.split('-').reverse().join('-') })) : '') + '</p></div>';
    };
    var readFile = function (f) {
      if (!f) return;
      parsed = { name: f.name, busy: true };
      document.getElementById('lgInfo').innerHTML = info();
      WSKStore.parseFile(f).then(function (p) {
        parsed = p.found ? { name: f.name, ok: true, p: p } : { name: f.name, ok: false, err: tx('not_master') };
      }).catch(function () { parsed = { name: f.name, ok: false, err: tx('read_err') }; })
        .then(render);
    };
    var go = function () {
      if (busy) return;
      var inp = document.getElementById('lgName'), name = (inp.value || '').trim().replace(/\s+/g, ' ');
      if (!name) { inp.classList.add('invalid'); inp.focus(); document.getElementById('lgNameMsg').textContent = tx('name_err'); return; }
      if (parsed && (parsed.busy || !parsed.ok)) return;
      busy = true;
      var b = document.getElementById('lgGo'); b.disabled = true; b.textContent = tx('working');
      lsSet('wskt_lang', lang);
      WSKStore.signIn(name, parsed && parsed.ok ? parsed.p : null)
        .then(function () { location.reload(); })
        .catch(function (e) { busy = false; b.disabled = false; b.textContent = tx('start') + ' →'; document.getElementById('lgNameMsg').textContent = String(e && e.message || e); });
    };
    document.addEventListener('click', function (e) {
      var l = e.target.closest('[data-lg]');
      if (l) { lang = l.getAttribute('data-lg'); lsSet('wskt_lang', lang); render(); return; }
      if (e.target.closest('#lgGo')) { go(); return; }
      if (e.target.closest('#lgClear')) { e.preventDefault(); parsed = null; render(); }
    });
    document.addEventListener('change', function (e) { if (e.target.id === 'lgFile') readFile(e.target.files && e.target.files[0]); });
    document.addEventListener('input', function (e) { if (e.target.id === 'lgName') { e.target.classList.remove('invalid'); document.getElementById('lgNameMsg').textContent = ''; } });
    document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'lgName') { e.preventDefault(); go(); } });
    document.addEventListener('dragover', function (e) { var d = e.target.closest && e.target.closest('#lgDrop'); if (d) { e.preventDefault(); d.classList.add('over'); } });
    document.addEventListener('dragleave', function (e) { var d = e.target.closest && e.target.closest('#lgDrop'); if (d) d.classList.remove('over'); });
    document.addEventListener('drop', function (e) {
      var d = e.target.closest && e.target.closest('#lgDrop');
      if (!d) return;
      e.preventDefault(); d.classList.remove('over');
      readFile(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]);
    });
    document.addEventListener('DOMContentLoaded', function () {
      render();
      var rain = document.getElementById('rain');                 // the Training's own matrix rain behind the sign-in
      if (rain && window.G4Rain) { rain.hidden = false; G4Rain.start(rain); }
    });
    return;
  }

  /* =================== signed in: Training, like in the toolbox =================== */
  window.WSKT_EMBED = { user: sess.user, userId: sess.userId, app: 'sector', root: '', rep2User: '',
    ready: function (fn) { if (isReady) setTimeout(fn, 0); else readyQ.push(fn); } };
  var readyQ = [], isReady = false;
  function fireReady() { if (isReady) return; isReady = true; readyQ.splice(0).forEach(function (f) { try { f(); } catch (e) { console.error(e); } }); }

  // the language chosen at sign-in, before the Training reads its own setting
  try {
    var o = JSON.parse(lsGet(K.sector) || 'null');
    if (!o || typeof o !== 'object') o = {};
    if (o.lang !== lang) { o.lang = lang; localStorage.setItem(K.sector, JSON.stringify(o)); }
  } catch (e) { /* ignore */ }

  // every save of the Training also goes into the master Excel (same as core/bridge.js)
  var timer = 0, off = false;
  function flush() { timer = 0; if (!off) WSKApps.mirror('sector'); }
  function schedule() { if (off) return; clearTimeout(timer); timer = setTimeout(flush, 400); }
  window.WSKT_SYNC = {
    flush: function () { if (timer) { clearTimeout(timer); flush(); } return WSKApps.idle(); },
    suspend: function () { off = true; clearTimeout(timer); timer = 0; },
    resume: function () { off = false; }
  };
  WSKStore.onChange(function (m) { if (m && m.wipe) { off = true; location.reload(); } });     // [CLEAN CACHE] in another tab
  var setI = Storage.prototype.setItem, remI = Storage.prototype.removeItem;
  Storage.prototype.setItem = function (k, v) {
    setI.call(this, k, v);
    try { if (this === window.localStorage && String(k) === K.sector) schedule(); } catch (e) { /* ignore */ }
  };
  Storage.prototype.removeItem = function (k) {
    remI.call(this, k);
    try { if (this === window.localStorage && String(k) === K.sector) schedule(); } catch (e) { /* ignore */ }
  };
  window.addEventListener('pagehide', function () { if (timer) { clearTimeout(timer); flush(); } });

  // the chip + ≡ take the place of the Training's own name and language (as in the toolbox)
  var ICON = '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.8 1.8M9.5 2.5h5M12 2.5V6M18.5 6.5l1.5-1.5"/>';
  css('#topbar .who,#topbar .lang-mini{display:none!important}' +
    '#topbar>.tb-left{flex:1 1 0;min-width:0}#topbar>#wskt-bar{order:1}#topbar>.tb-acts{order:2}' +
    '@media (min-width:520px){#topbar>#wskt-bar{order:3}}' +
    '.home .field:has(.lang-row),.home .field:has(#fName){display:none!important}' +
    'html.wskt-cover body>*:not(#wskt-intro){visibility:hidden!important}' +
    '#wskt-intro{position:fixed;inset:0;z-index:2147483000;background:#020602;display:grid;place-items:center;transition:opacity .3s;cursor:pointer;font-family:"JetBrains Mono",monospace}' +
    '#wskt-intro.out{opacity:0;pointer-events:none}' +
    '#wskt-intro canvas{position:absolute;inset:0;width:100%;height:100%}' +
    '#wskt-intro .c{position:relative;display:flex;flex-direction:column;align-items:center;gap:14px;padding:20px;text-align:center;background:radial-gradient(closest-side,rgba(2,6,2,.92),rgba(2,6,2,.55) 70%,transparent)}' +
    '#wskt-intro .i{width:96px;height:96px;display:grid;place-items:center;color:#00ff41;border:1px solid #00ff41;background:rgba(2,6,2,.9);box-shadow:0 0 30px rgba(0,255,65,.25)}' +
    '#wskt-intro .i svg{width:56px;height:56px}' +
    '#wskt-intro h1{margin:0;font:400 clamp(2rem,9vw,3.2rem)/1 VT323,monospace;color:#e6ffec;text-shadow:0 0 16px rgba(0,255,65,.4)}' +
    '#wskt-intro h1:after{content:"";display:inline-block;width:.5em;height:.8em;margin-left:.12em;background:#00ff41;vertical-align:-.05em;animation:wskt-b 1s steps(1) infinite}' +
    '@keyframes wskt-b{50%{opacity:0}}' +
    '#wskt-intro .s{font-size:11px;color:#5fd47f;letter-spacing:.14em;text-transform:uppercase}');

  var show = true;
  try { show = !sessionStorage.getItem('wskt_intro_sector'); } catch (e) { /* ignore */ }
  if (show) document.documentElement.classList.add('wskt-cover');
  function intro() {                                 // the matrix opening animation, once per visit
    var el = document.createElement('div');
    el.id = 'wskt-intro';
    el.innerHTML = '<canvas aria-hidden="true"></canvas><div class="c"><div class="i"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON + '</svg></div>' +
      '<h1>TRAINING</h1><div class="s">' + esc(tx('skip')) + '</div></div>';
    document.body.appendChild(el);
    if (window.WSKRain) WSKRain.start(el.querySelector('canvas'));
    var done = false;
    function close() {
      if (done) return;
      done = true;
      try { sessionStorage.setItem('wskt_intro_sector', '1'); } catch (e) { /* ignore */ }
      document.documentElement.classList.remove('wskt-cover');
      el.classList.add('out');
      setTimeout(function () { if (window.WSKRain) WSKRain.stop(); el.remove(); window.dispatchEvent(new Event('resize')); fireReady(); }, 320);
    }
    el.addEventListener('click', close);
    setTimeout(close, window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? 400 : 1400);
  }
  function appTop() { var a = document.getElementById('scrApp'); return a && !a.hidden ? document.getElementById('topbar') : null; }
  document.addEventListener('DOMContentLoaded', function () {
    WSKMenu.mount(appTop, {
      user: sess.user, site: tx('site'), langs: LANGS,          // this file has en / nl / hr
      extra: { items: [{ label: tx('cfg'), run: function () { var w = document.querySelector('#topbar .who'); if (w) w.click(); } }] },
      onExit: function () { try { sessionStorage.removeItem('wskt_intro_sector'); } catch (e) { /* ignore */ } location.reload(); }
    });
    if (show) intro(); else setTimeout(fireReady, 0);
  });
})();
