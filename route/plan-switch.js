/* WSK Toolbox · FORKLIFT ROUTES — [1] [2] at the top: which floor plan the routes are drawn on.
   [1] = WSK model (aisles A–S, route/index.html) · [2] = halls 1–3, sectors D09–D60 (route/plan2.html).
   The choice is kept (WSKApps.K.routePlan, copied into the master Excel: AppData route/plan), so the hub
   opens the last one again. Load it after the page's own script: <script src="plan-switch.js" data-here="1"></script> */
(function () {
  'use strict';
  var me = document.currentScript, here = me && me.getAttribute('data-here') === '2' ? '2' : '1';
  var KP = (window.WSKApps && WSKApps.K.routePlan) || 'wskt_route_plan';
  var T = {
    hr: ['Tlocrt', 'Tlocrt 1 · WSK model, prolazi A–S', 'Tlocrt 2 · hale 1–3, sektori D09–D60'],
    en: ['Floor plan', 'Floor plan 1 · WSK model, aisles A–S', 'Floor plan 2 · halls 1–3, sectors D09–D60'],
    nl: ['Plattegrond', 'Plattegrond 1 · WSK-model, gangen A–S', 'Plattegrond 2 · hallen 1–3, sectoren D09–D60'],
    pl: ['Plan magazynu', 'Plan 1 · model WSK, alejki A–S', 'Plan 2 · hale 1–3, sektory D09–D60'],
    pt: ['Planta', 'Planta 1 · modelo WSK, corredores A–S', 'Planta 2 · pavilhões 1–3, setores D09–D60'],
    et: ['Põrandaplaan', 'Plaan 1 · WSK mudel, vahekäigud A–S', 'Plaan 2 · hallid 1–3, sektorid D09–D60'],
    es: ['Plano', 'Plano 1 · modelo WSK, pasillos A–S', 'Plano 2 · naves 1–3, sectores D09–D60'],
    it: ['Pianta', 'Pianta 1 · modello WSK, corsie A–S', 'Pianta 2 · capannoni 1–3, settori D09–D60']
  };
  var box = document.getElementById('planSw');
  if (!box || window.WSKT_LEAVING) return;
  var tx = T[document.documentElement.lang] || T.en;
  box.setAttribute('aria-label', tx[0]);
  try { if (localStorage.getItem(KP) !== here) localStorage.setItem(KP, here); } catch (e) { /* ignore */ }
  Array.prototype.forEach.call(box.querySelectorAll('[data-plan]'), function (b) {
    var p = b.getAttribute('data-plan');
    b.setAttribute('aria-pressed', String(p === here));
    b.title = tx[+p]; b.setAttribute('aria-label', tx[+p]);
    b.addEventListener('click', function () {
      if (p === here) return;
      try { localStorage.setItem(KP, p); } catch (e) { /* ignore */ }
      var go = function () { location.replace(p === '2' ? 'plan2.html' : 'index.html'); };
      if (window.WSKT_SYNC) WSKT_SYNC.flush().then(go, go); else go();     // the choice reaches the master Excel first
    });
  });
})();
