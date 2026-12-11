/* WSK Toolbox — hub: only module icons with names. Excel, cache and sign-out live in the ≡ menu (core/menu.js),
   the same menu every module has. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var t = WSKi18n.t, esc = WSKShell.esc, S = WSKShell;
  var sess = WSKStore.session();
  if (!sess) { location.replace('index.html'); return; }

  /* the modules are the original apps, each in its own folder */
  var MODULES = [
    { href: 'wsk/index.html', icon: 'warehouse', name: 'WAREHOUSE ARCHITECTURE' },
    { href: 'sector/index.html', icon: 'training', name: 'TRAINING' },
    { href: 'rep2/index.html', icon: 'comms', name: 'COMMUNICATION' },
    { href: 'g4r2o0w/index.html', icon: 'places', name: 'COFFEESHOP FINDER' },
    { href: 'budget/index.html', icon: 'budget', name: 'BUDGET' },
    { href: 'route/index.html', icon: 'route', name: 'FORKLIFT ROUTES' },
    { href: 'heat/index.html', icon: 'heat', name: 'HEAT MAP' }
  ];
  /* Forklift routes: open the floor plan chosen last time ([1] WSK model, [2] halls 1–3) */
  try { if (localStorage.getItem(WSKApps.K.routePlan) === '2') MODULES[5].href = 'route/plan2.html'; } catch (e) { /* ignore */ }
  /* opening a module from here plays its animation again */
  try { Object.keys(sessionStorage).forEach(function (k) { if (k.indexOf('wskt_intro_') === 0) sessionStorage.removeItem(k); }); } catch (e) { /* ignore */ }
  /* signed in before the modules were connected: hand the master Excel to them now */
  try { if (!localStorage.getItem('wskt_hydrated') && window.WSKApps) WSKApps.hydrateFromStore(); } catch (e) { /* ignore */ }
  var GROUPS = [['core', 'Core'], ['warehouse', 'Warehouse architecture (WSK)'], ['training', 'Training'], ['comms', 'Communication'], ['places', 'Coffeeshop finder']];

  var mode = S.modeButton($('btnMode'));
  WSKi18n.list('data_view', { hr: ['Pregled tablica'], en: ['Table overview'], nl: ['Overzicht tabellen'], pl: ['Przegląd tabel'],
    pt: ['Resumo das tabelas'], et: ['Tabelite ülevaade'], es: ['Resumen de tablas'], it: ['Panoramica delle tabelle'] });
  WSKMenu.mount('#tbRight', { user: sess.user, extra: { title: t('data'), items: [{ label: t('data_view'), run: showData }] }, onImported: function () {} });
  WSKStore.onChange(function (m) { if (m && m.wipe) location.replace('index.html'); });   // [CLEAN CACHE] in another tab

  $('apps').innerHTML = MODULES.map(function (m) {
    return '<a class="app" href="' + m.href + '"><span class="app-i">' + S.ICON[m.icon] + '</span><span class="app-n">' + esc(m.name) + '</span></a>';
  }).join('');

  /* ---------- data dialog (source, tables, storage) ---------- */
  function dataHtml(st, limit) {
    var src = st.source, sto = st.storage, html = '<dl class="kv"><dt>' + esc(t('src')) + '</dt><dd>' +
      esc(src && src.fileName ? src.fileName + ' · ' + S.bytes(src.size) : t('src_none')) +
      (src && src.loadedAt ? '<br><span class="small">' + esc(t('loaded', { d: S.when(src.loadedAt) })) + '</span>' : '') + '</dd>' +
      '<dt>' + esc(t('data')) + '</dt><dd>' + esc(t('tables_n', { n: st.tables.filter(function (x) { return x.present; }).length, r: S.num(st.rows) })) + '</dd>' +
      '<dt>' + esc(t('device')) + '</dt><dd>' + esc(WSKStore.device()) + '</dd></dl>';
    if (sto && sto.quota) {
      html += '<div class="small">' + esc(t('storage', { u: S.bytes(sto.usage), q: S.bytes(sto.quota) })) + '</div>' +
        '<div class="meter" aria-hidden="true"><i style="width:' + Math.min(100, sto.usage / sto.quota * 100).toFixed(2) + '%"></i></div>';
    }
    html += '<div class="small">' + esc(sto && sto.persisted ? t('persist_ok') : t('persist_no')) + '</div>';
    st.tables.filter(function (x) { return !x.grid && x.rows > limit; }).forEach(function (w) {
      html += '<p class="warn">' + esc(t('warn_rows', { t: w.name, n: S.num(w.rows) })) + '</p>';
    });
    html += '<div style="margin-top:12px">';
    GROUPS.forEach(function (g) {
      var list = st.tables.filter(function (x) { return x.modules[0] === g[0]; });
      var sum = list.reduce(function (a, x) { return a + (x.grid ? 0 : x.rows); }, 0);
      html += '<details class="grp"><summary><span>' + esc(g[1]) + '</span><span>' + S.num(sum) + '</span></summary><table class="tbl"><tbody>' +
        list.map(function (x) {
          return '<tr class="' + (x.present ? '' : 'none') + '"><td>' + esc(x.name) + (x.grid ? ' (grid)' : '') + '</td><td>' + (x.present ? S.num(x.rows) : '—') + '</td></tr>';
        }).join('') + '</tbody></table></details>';
    });
    if (st.extra.length) {
      html += '<details class="grp"><summary><span>' + esc(t('other')) + '</span><span>' + st.extra.length + '</span></summary><table class="tbl"><tbody>' +
        st.extra.map(function (x) { return '<tr><td>' + esc(x.name) + '</td><td>' + S.num(x.rows) + '</td></tr>'; }).join('') + '</tbody></table></details>';
    }
    return html + '</div>';
  }
  function showData() {
    Promise.all([WSKStore.stats(), WSKStore.setting('WarnRowsPerSheet', 50000)]).then(function (r) {
      return S.dialog({ title: t('data'), html: dataHtml(r[0], parseInt(r[1], 10) || 50000), buttons: [
        { label: t('save'), value: 'save', cls: 'primary' }, { label: t('load'), value: 'load' }, { label: t('close'), value: null }
      ] });
    }).then(function (v) { if (v === 'save') WSKMenu.save().catch(function () {}); if (v === 'load') WSKMenu.importExcel(); });
  }

  WSKi18n.apply();
  mode.render();
})();
