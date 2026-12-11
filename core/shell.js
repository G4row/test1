/* WSK Toolbox — shared UI: icons, dialog, toast, laptop (mode) icon, install icon, service worker. */
(function () {
  'use strict';
  var t = function (k, v) { return WSKi18n.t(k, v); };

  var ICON = {
    laptop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="11"/><path d="M2 19h20M9 19l1-3h4l1 3"/></svg>',
    install: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19"/><path d="M12 7v8M8.8 12l3.2 3.2 3.2-3.2M10.5 19h3"/></svg>',
    server: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="4" y="4" width="16" height="6"/><rect x="4" y="14" width="16" height="6"/><path d="M7 7h.01M7 17h.01" stroke-width="2.4" stroke-linecap="round"/></svg>',
    offline: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19"/><path d="M11 18.5h2"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    warehouse: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 21V8.5L12 3l9.5 5.5V21"/><path d="M6.5 21v-9.5h11V21M6.5 14.7h11M6.5 17.9h11"/></svg>',
    training: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.8 1.8M9.5 2.5h5M12 2.5V6M18.5 6.5l1.5-1.5"/></svg>',
    comms: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M3 4.5h12v8.5H8l-5 3.5z"/><path d="M15 8.5h6v9l-3.5-2.5H10V13"/></svg>',
    places: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M4.5 7.5h15M4.5 16.5h15M12 3c3.2 3.3 3.2 14.7 0 18M12 3c-3.2 3.3-3.2 14.7 0 18"/></svg>',
    whf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 20.5V9.5L11 4l8.5 5.5V11"/><path d="M6 20.5v-7h6M6 16.5h4"/><circle cx="16" cy="16" r="3.6"/><path d="M18.6 18.6l2.9 2.9"/></svg>',
    budget: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M15.6 8.6a4.6 4.6 0 1 0 0 6.8M7 10.8h6.5M7 13.3h6.5"/></svg>',
    route: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="5.5" cy="18.5" r="2"/><circle cx="18.5" cy="5.5" r="2"/><path d="M7.5 18.5h8a3 3 0 0 0 0-6h-7a3 3 0 0 1 0-6h8"/></svg>',
    heat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="5" height="5" fill="currentColor"/><rect x="9.5" y="3" width="5" height="5" fill="currentColor" fill-opacity=".35"/><rect x="16" y="3" width="5" height="5"/><rect x="3" y="9.5" width="5" height="5" fill="currentColor" fill-opacity=".35"/><rect x="9.5" y="9.5" width="5" height="5" fill="currentColor"/><rect x="16" y="9.5" width="5" height="5" fill="currentColor" fill-opacity=".35"/><rect x="3" y="16" width="5" height="5"/><rect x="9.5" y="16" width="5" height="5" fill="currentColor" fill-opacity=".35"/><rect x="16" y="16" width="5" height="5" fill="currentColor"/></svg>',
    data: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><ellipse cx="12" cy="5.5" rx="7.5" ry="2.8"/><path d="M4.5 5.5v13c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8v-13M4.5 12c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8"/></svg>'
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }

  /* ---------- toast ---------- */
  var toastTimer = 0;
  function toast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 3200);
  }

  /* ---------- dialog: dialog({title, html, buttons:[{label, value, cls}]}) -> Promise<value|null> ---------- */
  function dialog(o) {
    var d = document.getElementById('dlg');
    return new Promise(function (resolve) {
      var btns = (o.buttons || [{ label: t('close'), value: null }]).map(function (b, i) {
        return '<button type="button" class="btn ' + (b.cls || '') + '" data-b="' + i + '">' + esc(b.label) + '</button>';
      }).join('');
      d.innerHTML = '<div class="dlg-in">' + (o.title ? '<h2>' + esc(o.title) + '</h2>' : '') + (o.html || '') +
        '<div class="dlg-btns">' + btns + '</div></div>';
      var done = false;
      function finish(v) { if (done) return; done = true; if (d.open) d.close(); resolve(v); }
      d.onclick = function (e) {
        var b = e.target.closest('[data-b]');
        if (b) { finish((o.buttons || [{ value: null }])[+b.dataset.b].value); return; }
        if (o.onClick) o.onClick(e, finish);
        if (e.target === d) finish(null);                    // tap on the backdrop
      };
      d.oncancel = function (e) { e.preventDefault(); finish(null); };
      if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
    });
  }

  /* ---------- laptop icon: offline (client) / laptop (home) / server ---------- */
  function modeIcon(m) { return m === 'server' ? ICON.server : ICON.laptop; }
  function renderMode(btn) {
    var m = WSKStore.mode();
    btn.dataset.mode = m;
    btn.innerHTML = modeIcon(m) + (btn.classList.contains('sm') ? '<span class="dot"></span>' : '');
    var label = t('mode_aria') + ': ' + t(m === 'laptop' ? 'm_lap' : m === 'server' ? 'm_srv' : 'm_off');
    btn.setAttribute('aria-label', label);
    btn.title = label;
  }
  function openMode(btn) {
    var m = WSKStore.mode();
    function opt(id, icon, title, desc, enabled) {
      var on = m === id;
      return '<button type="button" class="opt" data-mode="' + id + '" aria-pressed="' + on + '"' + (enabled ? '' : ' disabled') + '>' +
        icon + '<span><strong>' + esc(title) + '</strong><small>' + esc(desc) + '</small></span>' +
        '<span class="tag ' + (on ? 'on' : enabled ? '' : 'soon') + '">' + esc(on ? t('active') : enabled ? '' : t('soon')) + '</span></button>';
    }
    // Phase 1: only offline works. Laptop + server come with the laptop phase (server.py + SQLite at home).
    var html = opt('offline', ICON.offline, t('m_off'), t('m_off_d'), true) +
      opt('laptop', ICON.laptop, t('m_lap'), t('m_lap_d'), false) +
      (WSKStore.isServerHost() ? opt('server', ICON.server, t('m_srv'), t('m_srv_d'), false) : '');
    return dialog({
      title: t('mode_t'), html: html, buttons: [{ label: t('close'), value: null }],
      onClick: function (e, finish) {
        var o = e.target.closest('.opt');
        if (!o || o.disabled) return;
        WSKStore.setMode(o.dataset.mode);
        renderMode(btn);
        finish(o.dataset.mode);
      }
    });
  }
  function modeButton(btn) {
    renderMode(btn);
    btn.addEventListener('click', function () { openMode(btn); });
    return { render: function () { renderMode(btn); } };
  }

  /* ---------- install icon (sign-in screen only) ---------- */
  var bip = null, installListeners = [];
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); bip = e; emitInstall(); });
  window.addEventListener('appinstalled', function () { bip = null; emitInstall(); });
  function emitInstall() { installListeners.forEach(function (f) { f(); }); }
  function standalone() {
    return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  }
  function isIOS() {
    return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function canInstall() { return !standalone() && (!!bip || isIOS()); }
  function iosHint() {
    return dialog({
      title: t('ios_t'),
      html: '<ol><li>' + esc(t('ios_1')) + '</li><li>' + esc(t('ios_2')) + '</li></ol><p class="small">' + esc(t('ios_3')) + '</p>',
      buttons: [{ label: t('close'), value: null }]
    });
  }
  function installButton(btn) {
    function render() {
      btn.hidden = !canInstall();
      btn.innerHTML = ICON.install;
      btn.setAttribute('aria-label', t('inst_aria'));
      btn.title = t('inst_aria');
    }
    installListeners.push(render);
    btn.addEventListener('click', function () {
      if (bip) { var p = bip; bip = null; p.prompt(); p.userChoice.then(emitInstall, emitInstall); return; }
      if (isIOS()) iosHint();
    });
    render();
    return { render: render };
  }

  /* ---------- service worker (offline + installable) ---------- */
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () { /* offline cache is optional */ }); });
  }

  /* ---------- formatting ---------- */
  function bytes(n) {
    if (n == null) return '?';
    var u = ['B', 'KB', 'MB', 'GB', 'TB'], i = 0;
    while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
    return (i ? n.toFixed(n < 10 ? 1 : 0) : n) + ' ' + u[i];
  }
  function num(n) { try { return new Intl.NumberFormat(WSKi18n.get()).format(n); } catch (e) { return String(n); } }
  function when(iso) {
    try { return new Intl.DateTimeFormat(WSKi18n.get(), { dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso)); } catch (e) { return iso; }
  }

  window.WSKShell = {
    ICON: ICON, esc: esc, toast: toast, dialog: dialog,
    modeButton: modeButton, installButton: installButton, standalone: standalone, isIOS: isIOS,
    bytes: bytes, num: num, when: when
  };
})();
