/* =====================================================================
   WSK Toolbox — bridge, loaded first in every original app (WSK, Sector check,
   rep2, g4r2o0w, Budget, Forklift routes, Heat map). The apps keep their own look; the bridge only
     · sends you to the toolbox sign-in if you are not signed in (one sign-in)
     · plays the matrix opening animation (Coffeeshop finder: globe + [ +18 ])
     · adds a small ◂ tab on the left edge back to the modules
     · uses the language chosen at sign-in (the apps' own language buttons are hidden)
     · puts the toolbox user chip + ≡ menu in the app's header (core/menu.js) instead of
       the app's own user name, language and sign-out
     · saves what the app stores into the master Excel (core/apps.js)
     · rep2: tap a location → its barcode (D14-001-11 → D1400111)
   <script src="../core/bridge.js" data-app="wsk|sector|rep2|g4|budget|route|heat"></script>
   ===================================================================== */
(function () {
  'use strict';
  if (window.WSKT_LEAVING) return;                 // the page is already on its way to another one (Forklift routes [2])
  var me = document.currentScript, app = me.getAttribute('data-app');
  var root = me.src.replace(/core\/bridge\.js(\?.*)?$/, '');
  var sess = null;
  try { sess = JSON.parse(localStorage.getItem('wskt_session') || 'null'); } catch (e) { /* blocked */ }
  if (!sess || !sess.user) { location.replace(root + 'index.html'); return; }

  var K = WSKApps.K, lang = 'en';
  try { lang = localStorage.getItem('wskt_lang') || 'en'; } catch (e) { /* ignore */ }
  var rep2User = String(sess.user).trim().toLowerCase().replace(/\s+/g, '.').slice(0, 24);
  var readyQ = [], isReady = false;
  function fireReady() { if (isReady) return; isReady = true; readyQ.splice(0).forEach(function (f) { try { f(); } catch (e) { console.error(e); } }); }
  window.WSKT_EMBED = {
    user: sess.user, userId: sess.userId, app: app, root: root, rep2User: rep2User,
    ready: function (fn) { if (isReady) setTimeout(fn, 0); else readyQ.push(fn); }      // after the opening animation
  };

  /* ---------- the language chosen at sign-in, before the app reads its own setting ---------- */
  var appLang = WSKApps.LANGS[app].indexOf(lang) > -1 ? lang : 'en';
  function putLang(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  function putLangIn(k) {
    try {
      var o = JSON.parse(localStorage.getItem(k) || 'null');
      if (!o || typeof o !== 'object') o = {};
      if (o.lang !== appLang) { o.lang = appLang; localStorage.setItem(k, JSON.stringify(o)); }
    } catch (e) { /* ignore */ }
  }
  if (app === 'wsk') { putLang(K.wskLang, appLang); try { sessionStorage.setItem(K.wskLang, appLang); } catch (e) { /* ignore */ } }
  else if (app === 'sector') putLangIn(K.sector);
  else if (app === 'budget') putLangIn(K.budget);
  else if (app === 'route') { putLangIn(K.route); putLangIn(K.route2); }
  else if (app === 'heat') putLangIn(K.heat);
  else if (app === 'rep2') putLang(K.rep2Lang, JSON.stringify(appLang));
  else if (app === 'g4') putLang(K.g4 + 'lang', JSON.stringify(appLang));
  if (app === 'rep2') {
    try { if (!sessionStorage.getItem('wskt_rep2_session_v1')) sessionStorage.setItem('wskt_rep2_session_v1', JSON.stringify({ user: rep2User, role: 'replenishment' })); } catch (e) { /* ignore */ }
  }

  /* ---------- every save of the app also goes into the master Excel ---------- */
  function watched(k) {
    if (app === 'sector') return k === K.sector;
    if (app === 'rep2') return k === K.rep2;
    if (app === 'budget') return k === K.budget;
    if (app === 'route') return k === K.route || k === K.route2 || k === K.routePlan;
    if (app === 'heat') return k === K.heat;
    if (app === 'g4') return k.indexOf(K.g4) === 0 && /(reviews|favorites|userShops|votes)$/.test(k);
    return false;
  }
  var timer = 0, off = false;
  function flush() { timer = 0; if (!off) WSKApps.mirror(app); }
  function schedule() { if (off) return; clearTimeout(timer); timer = setTimeout(flush, 400); }
  /* the ≡ menu: [SAVE EXCEL] takes the last change first; [IMPORT EXCEL], [CLEAN CACHE] and sign-out stop the copying */
  window.WSKT_SYNC = {
    flush: function () { if (timer) { clearTimeout(timer); flush(); } return WSKApps.idle(); },
    suspend: function () { off = true; clearTimeout(timer); timer = 0; },
    resume: function () { off = false; }
  };
  /* [CLEAN CACHE] in another tab: this one goes back to the sign-in too */
  if (window.WSKStore) WSKStore.onChange(function (m) { if (m && m.wipe) { off = true; location.replace(root + 'index.html'); } });
  var setI = Storage.prototype.setItem, remI = Storage.prototype.removeItem;
  Storage.prototype.setItem = function (k, v) {
    setI.call(this, k, v);
    try { if (this === window.localStorage && watched(String(k))) schedule(); } catch (e) { /* ignore */ }
  };
  Storage.prototype.removeItem = function (k) {
    remI.call(this, k);
    try { if (this === window.localStorage && watched(String(k))) schedule(); } catch (e) { /* ignore */ }
  };
  window.addEventListener('pagehide', function () { if (timer) { clearTimeout(timer); flush(); } });

  /* ---------- look ---------- */
  var T = {
    cfg: { hr: 'Target, vrijeme i Excel log', en: 'Target, time and Excel log', nl: 'Target, tijd en Excel-log', pl: 'Cel, czas i log Excel', pt: 'Meta, tempo e registo Excel', et: 'Siht, aeg ja Exceli logi', es: 'Objetivo, tiempo y registro Excel', it: 'Obiettivo, tempo e log Excel' },
    back: { hr: 'Moduli', en: 'Modules', nl: 'Modules', pl: 'Moduły', pt: 'Módulos', et: 'Moodulid', es: 'Módulos', it: 'Moduli' },
    skip: { hr: 'dodirni za preskok', en: 'tap to skip', nl: 'tik om over te slaan', pl: 'stuknij, aby pominąć', pt: 'toque para saltar', et: 'puuduta vahelejätmiseks', es: 'toca para saltar', it: 'tocca per saltare' },
    close: { hr: 'Zatvori', en: 'Close', nl: 'Sluiten', pl: 'Zamknij', pt: 'Fechar', et: 'Sulge', es: 'Cerrar', it: 'Chiudi' },
    bright: { hr: 'Za skener pojačaj svjetlinu ekrana.', en: 'Turn the screen brightness up for the scanner.', nl: 'Zet de schermhelderheid hoger voor de scanner.', pl: 'Zwiększ jasność ekranu dla skanera.', pt: 'Aumente o brilho do ecrã para o leitor.', et: 'Skanneri jaoks suurenda ekraani heledust.', es: 'Sube el brillo de la pantalla para el escáner.', it: 'Aumenta la luminosità dello schermo per lo scanner.' }
  };
  function tx(k) { return T[k][lang] || T[k].en; }
  var HEAT_I = '<rect x="3" y="3" width="5" height="5" fill="currentColor"/><rect x="9.5" y="3" width="5" height="5" fill="currentColor" fill-opacity=".35"/><rect x="16" y="3" width="5" height="5"/>' +
    '<rect x="3" y="9.5" width="5" height="5" fill="currentColor" fill-opacity=".35"/><rect x="9.5" y="9.5" width="5" height="5" fill="currentColor"/><rect x="16" y="9.5" width="5" height="5" fill="currentColor" fill-opacity=".35"/>' +
    '<rect x="3" y="16" width="5" height="5"/><rect x="9.5" y="16" width="5" height="5" fill="currentColor" fill-opacity=".35"/><rect x="16" y="16" width="5" height="5" fill="currentColor"/>';
  var NAME = { wsk: 'WAREHOUSE ARCHITECTURE', sector: 'TRAINING', rep2: 'COMMUNICATION', g4: 'COFFEESHOP FINDER', budget: 'BUDGET', route: 'FORKLIFT ROUTES', heat: 'HEAT MAP' };
  var ICON = {
    wsk: '<path d="M2.5 21V8.5L12 3l9.5 5.5V21"/><path d="M6.5 21v-9.5h11V21M6.5 14.7h11M6.5 17.9h11"/>',
    sector: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.8 1.8M9.5 2.5h5M12 2.5V6M18.5 6.5l1.5-1.5"/>',
    rep2: '<path d="M3 4.5h12v8.5H8l-5 3.5z"/><path d="M15 8.5h6v9l-3.5-2.5H10V13"/>',
    budget: '<circle cx="12" cy="12" r="9"/><path d="M15.6 8.6a4.6 4.6 0 1 0 0 6.8M7 10.8h6.5M7 13.3h6.5"/>',
    route: '<circle cx="5.5" cy="18.5" r="2"/><circle cx="18.5" cy="5.5" r="2"/><path d="M7.5 18.5h8a3 3 0 0 0 0-6h-7a3 3 0 0 1 0-6h8"/>',
    heat: HEAT_I
  };
  /* the toolbox chip + ≡ replace the app's own user name, language and sign-out */
  var TOP = '#topbar .who,#topbar .lang-mini{display:none!important}' +
    '#topbar>.tb-left{flex:1 1 0;min-width:0}#topbar>#wskt-bar{order:1}#topbar>.tb-acts{order:2}' +
    '@media (min-width:520px){#topbar>#wskt-bar{order:3}}' +
    '.home .field:has(.lang-row),.home .field:has(#fName){display:none!important}';
  var HIDE = {
    wsk: '#userBadge,#btnSignOut,[data-install-btn],[data-g4row],[data-lang-switcher]{display:none!important}.site-header .header-right{margin-left:auto}',
    sector: TOP,
    budget: TOP + '.card:has(#sName){display:none!important}',
    rep2: '.topbar>.tb-right>#userChip,#roleMenu>div:has(.lang-mini),#roleMenu [data-logout]{display:none!important}' +
      'body .topbar{grid-template-columns:minmax(0,1fr) auto minmax(0,1fr) auto}' +
      '@media (max-width:760px){body .topbar{grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"mid bar" "left right"}body .topbar>#wskt-bar{grid-area:bar}body .topbar>.tb-mid{justify-content:flex-start}}',
    route: '.topbar>#langs{display:none!important}.topbar>.tb-right{margin-left:auto}',
    heat: '.topbar>#langs{display:none!important}.topbar>.tb-right{margin-left:auto}',
    g4: '.app-header>#langSel,.app-header>#userChip,.app-header>#btnLogout{display:none!important}' +
      '@media (max-width:900px){body .app-header>#wskt-bar{order:1}body .app-header>#btnAddShop{order:2}}'
  };
  function appTop() { var a = document.getElementById('scrApp'); return a && !a.hidden ? document.getElementById('topbar') : null; }   // start screen: the bar floats
  var HOST = { wsk: '.site-header .header-right, .app-header-inner', sector: appTop, budget: appTop, rep2: '.topbar', g4: '.app-header', route: '.topbar .tb-right', heat: '.topbar .tb-right' };
  var css =
    '@font-face{font-family:"WSKT Mono";src:url("' + root + 'fonts/JetBrainsMono.ttf") format("truetype");font-weight:100 800}' +
    '@font-face{font-family:"WSKT VT";src:url("' + root + 'fonts/VT323.ttf") format("truetype")}' +
    'html.wskt-cover body>*:not(#wskt-intro){visibility:hidden!important}' +
    '#wskt-intro{position:fixed;inset:0;z-index:2147483000;background:#020602;display:grid;place-items:center;transition:opacity .3s;cursor:pointer;font-family:"WSKT Mono",monospace}' +
    '#wskt-intro.gate{cursor:default}#wskt-intro.out{opacity:0;pointer-events:none}' +
    '#wskt-intro canvas.r{position:absolute;inset:0;width:100%;height:100%}' +
    '#wskt-intro .c{position:relative;display:flex;flex-direction:column;align-items:center;gap:14px;padding:20px;text-align:center;background:radial-gradient(closest-side,rgba(2,6,2,.92),rgba(2,6,2,.55) 70%,transparent)}' +
    '#wskt-intro .i{width:96px;height:96px;display:grid;place-items:center;color:#00ff41;border:1px solid #00ff41;background:rgba(2,6,2,.9);box-shadow:0 0 30px rgba(0,255,65,.25)}' +
    '#wskt-intro .i svg{width:56px;height:56px}' +
    '#wskt-intro h1{margin:0;font:400 clamp(2rem,9vw,3.2rem)/1 "WSKT VT",monospace;color:#e6ffec;text-shadow:0 0 16px rgba(0,255,65,.4);letter-spacing:0}' +
    '#wskt-intro h1:after{content:"";display:inline-block;width:.5em;height:.8em;margin-left:.12em;background:#00ff41;vertical-align:-.05em;animation:wskt-b 1s steps(1) infinite}' +
    '@keyframes wskt-b{50%{opacity:0}}' +
    '#wskt-intro .s{font-size:11px;color:#5fd47f;letter-spacing:.14em;text-transform:uppercase}' +
    '#wskt-intro canvas.g{width:min(78vw,340px);height:min(78vw,340px)}' +
    '#wskt-intro button{width:min(78vw,300px);min-height:54px;background:#00ff41;color:#020602;border:1px solid #00ff41;font:700 18px "WSKT Mono",monospace;letter-spacing:.14em;cursor:pointer}' +
    '#wskt-intro button:hover{background:#b6ffc8}' +
    '#wskt-back{position:fixed;left:0;top:50%;transform:translateY(-50%);z-index:2147482000;width:24px;height:58px;display:grid;place-items:center;background:rgba(2,6,2,.88);border:1px solid #1f7a3a;border-left:0;color:#00ff41;text-decoration:none;box-shadow:0 0 12px rgba(0,255,65,.12)}' +
    '#wskt-back:hover,#wskt-back:focus-visible{background:#062b11;border-color:#00ff41;outline:none}' +
    '#wskt-back svg{width:16px;height:16px}' +
    '@media print{#wskt-back,#wskt-intro{display:none!important}}' +
    '#wskt-bc{max-width:min(460px,calc(100% - 24px));width:100%;background:#030c05;color:#b6ffc8;border:1px solid #1f7a3a;padding:18px;font-family:"WSKT Mono",monospace}' +
    '#wskt-bc::backdrop{background:rgba(0,0,0,.72)}' +
    '#wskt-bc .code{font:400 40px/1 "WSKT VT",monospace;color:#e6ffec;display:flex;align-items:center;gap:10px;flex-wrap:wrap}' +
    '#wskt-bc .bc{background:#fff;padding:16px 18px;display:flex;justify-content:center;overflow:hidden;margin:12px 0 6px}' +
    '#wskt-bc .bc svg{display:block;width:100%;height:96px}' +
    '#wskt-bc .tag{font-size:11px;letter-spacing:.12em;text-transform:uppercase;border:1px solid currentColor;padding:2px 6px;color:#00ff41}' +
    '#wskt-bc .tag.bulk{color:#b9a6ff}#wskt-bc .sub{text-align:center;font-size:13px;color:#a6f0bb}' +
    '#wskt-bc button{margin-top:14px;width:100%;min-height:46px;background:transparent;color:#b6ffc8;border:1px solid #1f7a3a;font:500 14px "WSKT Mono",monospace;cursor:pointer}' +
    (app === 'rep2' ? '.loc-tag{cursor:pointer}' : '') + (HIDE[app] || '');
  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  var gate = app === 'g4', flagKey = 'wskt_intro_' + app, show = gate;
  try { show = gate || !sessionStorage.getItem(flagKey); } catch (e) { /* ignore */ }
  if (show) document.documentElement.classList.add('wskt-cover');

  function svg(paths, w) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (w || 1.5) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>'; }
  function intro() {
    var el = document.createElement('div');
    el.id = 'wskt-intro';
    if (gate) el.className = 'gate';
    el.innerHTML = '<canvas class="r" aria-hidden="true"></canvas><div class="c">' +
      (gate ? '<canvas class="g" aria-hidden="true"></canvas>' : '<div class="i">' + svg(ICON[app]) + '</div>') +
      '<h1>' + NAME[app] + '</h1>' + (gate ? '<button type="button">[ +18 ]</button>' : '<div class="s">' + tx('skip') + '</div>') + '</div>';
    document.body.appendChild(el);
    if (window.WSKRain) WSKRain.start(el.querySelector('canvas.r'));
    var globe = gate && window.WSKGlobe ? WSKGlobe.start(el.querySelector('canvas.g')) : null, done = false;
    function close() {
      if (done) return;
      done = true;
      try { sessionStorage.setItem(flagKey, '1'); } catch (e) { /* ignore */ }
      document.documentElement.classList.remove('wskt-cover');
      el.classList.add('out');
      setTimeout(function () { if (window.WSKRain) WSKRain.stop(); if (globe) globe.stop(); el.remove(); window.dispatchEvent(new Event('resize')); fireReady(); }, 320);
    }
    if (gate) { var b = el.querySelector('button'); b.addEventListener('click', close); setTimeout(function () { b.focus(); }, 50); }
    else {
      el.addEventListener('click', close);
      setTimeout(close, window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? 400 : 1400);
    }
  }
  function backTab() {
    var a = document.createElement('a');
    a.id = 'wskt-back';
    a.href = root + 'hub.html';
    a.title = tx('back');
    a.setAttribute('aria-label', tx('back'));
    a.innerHTML = svg('<path d="M15 5l-7 7 7 7"/>', 2);
    document.body.appendChild(a);
  }

  /* ---------- rep2: tap a location → barcode ---------- */
  function rep2Barcodes() {
    if (!window.WSKLoc || !window.WSKCode) return;
    WSKLoc.load();
    var d = document.createElement('dialog');
    d.id = 'wskt-bc';
    document.body.appendChild(d);
    d.addEventListener('click', function (e) { if (e.target === d || e.target.closest('button')) d.close(); });
    document.addEventListener('click', function (e) {
      var tag = e.target.closest && e.target.closest('.loc-tag');
      if (!tag) return;
      var p = WSKLoc.parse(tag.textContent.trim());
      if (!p) return;
      var bulk = WSKLoc.isBulk(p);
      d.innerHTML = '<div class="code">' + p.code + ' <span class="tag' + (bulk ? ' bulk' : '') + '">' + (bulk ? 'Bulk' : 'Picking') + '</span></div>' +
        '<div class="bc">' + WSKCode.code128(p.barcode) + '</div><div class="sub">' + p.barcode + ' · ' + tx('bright') + '</div>' +
        '<button type="button">' + tx('close') + '</button>';
      d.showModal();
      requestAnimationFrame(function () { WSKCode.fit(d); });
    });
  }

  if (!document.querySelector('link[rel~="icon"]')) {
    var ic = document.createElement('link');
    ic.rel = 'icon'; ic.href = root + 'icons/favicon-32.png';
    document.head.appendChild(ic);
  }

  function bar() {
    if (!window.WSKMenu) return;
    var extra = null;
    if (app === 'sector') extra = { items: [{ label: tx('cfg'), run: function () { var w = document.querySelector('#topbar .who'); if (w) w.click(); } }] };
    WSKMenu.mount(HOST[app], { user: sess.user, extra: extra });
  }

  document.addEventListener('DOMContentLoaded', function () {
    backTab();
    bar();
    if (show) intro(); else setTimeout(fireReady, 0);
    if (app === 'rep2') rep2Barcodes();
  });
})();
