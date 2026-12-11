/* WSK Toolbox — sign-in. Name + optional master Excel. Language is chosen here only. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var t = WSKi18n.t, esc = WSKShell.esc;
  var parsed = null, busy = false;

  if (WSKStore.hasSession()) { location.replace('hub.html'); return; }

  var mode = WSKShell.modeButton($('btnMode'));
  var install = WSKShell.installButton($('btnInstall'));
  WSKRain.start($('rain'));

  /* ---------- donations ($ top centre): bunq (iDEAL) and PayPal ---------- */
  var donBtn = $('btnDonate'), donMenu = $('donMenu');
  function donOpen(on) { donMenu.hidden = !on; donBtn.setAttribute('aria-expanded', String(on)); }
  donBtn.addEventListener('click', function () { donOpen(donMenu.hidden); });
  donMenu.addEventListener('click', function (e) { if (e.target.closest('a')) donOpen(false); });
  document.addEventListener('click', function (e) { if (!donMenu.hidden && !e.target.closest('.don')) donOpen(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !donMenu.hidden) { donOpen(false); donBtn.focus(); } });

  /* ---------- language ---------- */
  function renderLangs() {
    var cur = WSKi18n.get();
    $('langs').innerHTML = WSKi18n.LANGS.map(function (l) {
      return '<button type="button" data-l="' + l + '" lang="' + l + '" aria-pressed="' + (l === cur) + '" title="' + esc(WSKi18n.NAMES[l]) + '">' + l.toUpperCase() + '</button>';
    }).join('');
    $('langName').textContent = WSKi18n.NAMES[cur];
  }
  function renderAll() {
    WSKi18n.apply();
    renderLangs();
    renderFile();
    mode.render();
    install.render();
    $('msg').textContent = '';
  }
  $('langs').addEventListener('click', function (e) {
    var b = e.target.closest('[data-l]');
    if (!b) return;
    WSKi18n.set(b.dataset.l);
    renderAll();
  });

  /* ---------- master Excel ---------- */
  function renderFile() {
    var st = $('fileStat');
    if (!parsed) {
      st.classList.remove('ok');
      $('fileTxt').textContent = t('no_file');
      $('clear').hidden = true;
      $('fileSub').hidden = true;
      return;
    }
    st.classList.add('ok');
    $('fileTxt').textContent = t('file_ok', { file: parsed.fileName, n: parsed.found });
    $('clear').hidden = false;
    $('fileSub').hidden = !parsed.extra;
    $('fileSub').textContent = parsed.extra ? t('file_extra', { n: parsed.extra }) : '';
  }
  function fillUsers() {
    var users = parsed && parsed.tables.Users ? parsed.tables.Users.rows : [];
    $('users').innerHTML = users.filter(function (r) { return r.Name; }).map(function (r) {
      return '<option value="' + esc(r.Name) + '"></option>';
    }).join('');
  }
  function setBusy(on, label) {
    busy = on;
    ['pick', 'demo', 'go'].forEach(function (id) { $(id).disabled = on; });
    if (on) $('fileTxt').textContent = label || t('loading');
  }
  function load(p) {
    setBusy(true);
    $('msg').textContent = '';
    return p.then(function (res) {
      parsed = res;
      fillUsers();
    }).catch(function () {
      parsed = null;
      $('msg').textContent = t('file_err');
    }).then(function () {
      setBusy(false);
      renderFile();
    });
  }
  $('pick').addEventListener('click', function () { $('file').value = ''; $('file').click(); });
  $('file').addEventListener('change', function () {
    var f = this.files && this.files[0];
    if (f) load(WSKStore.parseFile(f));
  });
  $('demo').addEventListener('click', function () {
    load(WSKStore.parseUrl('templates/WSK_master.xlsx', 'WSK_master.xlsx'));
  });
  $('clear').addEventListener('click', function () { parsed = null; fillUsers(); renderFile(); });

  /* ---------- sign in ---------- */
  $('f').addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;
    var name = $('u').value.trim();
    if (!name) { $('msg').textContent = t('err_name'); $('u').focus(); return; }
    WSKi18n.set(WSKi18n.get());          // remember the language: the modules open in it
    setBusy(true, parsed ? t('loading') : t('no_file'));
    WSKStore.signIn(name, parsed).then(function () {
      location.replace('hub.html');
    }).catch(function (err) {
      setBusy(false);
      renderFile();
      $('msg').textContent = t('err_generic', { e: err && err.message ? err.message : err });
    });
  });

  renderAll();
  // preload the Excel reader in the background so the first file opens faster
  setTimeout(function () { WSKStore.loadXlsx().catch(function () {}); }, 1200);
})();
