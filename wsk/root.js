/* =====================================================================
   Warehouse Swiss Knife — [G4ROW] / [About] menu: [ROOT] + [CV]
   [ROOT] opens "CORE CODE": the Excel formulas behind the warehouse,
   typed like the daily report (text scrolls up and fades at the top).
   Any element with data-g4row opens the menu. Needs i18n.js.
   ===================================================================== */
(function () {
  'use strict';
  var CV = 'CV_Marko_Vidovic-Turina.pdf';

  var L = {
    en: { root: '[ ROOT ]', cv: '[ CV ]', title: 'ROOT', exit: 'Exit', skip: 'Tap to show everything', cmd: '> sudo wsk --source-code',
          total: 'Total', sum: '{f} formulas · {c} cells', cells: 'cells', menu: 'G4ROW menu',
          d: ['Inbound (goods receipt)', 'Putaway & storage', 'Inventory & stock control', 'Location management', 'Picking & quality control', 'Labor management', 'Item master data', 'Planning & slotting'],
          c: { look: 'Lookup & reference', logic: 'Logical', math: 'Math & trig', text: 'Text' } },
    nl: { root: '[ ROOT ]', cv: '[ CV ]', title: 'ROOT', exit: 'Sluiten', skip: 'Tik om alles te tonen', cmd: '> sudo wsk --source-code',
          total: 'Totaal', sum: '{f} formules · {c} cellen', cells: 'cellen', menu: 'G4ROW-menu',
          d: ['Inkomend (goederenontvangst)', 'Wegzetten & opslag', 'Voorraad & voorraadbeheer', 'Locatiebeheer', 'Picking & kwaliteitscontrole', 'Personeelsbeheer', 'Artikelstamgegevens', 'Planning & slotting'],
          c: { look: 'Zoeken & verwijzen', logic: 'Logisch', math: 'Wiskunde & trigonometrie', text: 'Tekst' } },
    hr: { root: '[ ROOT ]', cv: '[ CV ]', title: 'ROOT', exit: 'Izlaz', skip: 'Dodirnite za prikaz svega', cmd: '> sudo wsk --source-code',
          total: 'Ukupno', sum: '{f} formula · {c} ćelija', cells: 'ćelija', menu: 'G4ROW izbornik',
          d: ['Ulaz robe (prijem)', 'Put-away i skladištenje', 'Inventar i kontrola zaliha', 'Upravljanje lokacijama', 'Picking i kontrola kvalitete', 'Upravljanje radom', 'Matični podaci artikala', 'Planiranje i slotting'],
          c: { look: 'Pretraživanje i reference', logic: 'Logičke', math: 'Matematičke', text: 'Tekst' } }
  };

  /* department → category → [formula, cells]  (plain arithmetic and simple references left out) */
  var DATA = [
    [['look', [['=XLOOKUP(K1,A2:B17,B2:B17)', 1]]]],
    [['look', [['=XLOOKUP(G3,B1:B32,A1:A32)', 46]]], ['logic', [['=IF(H3+K3>100,FALSE,TRUE)', 13]]]],
    [['look', [['=FILTER(A1:B16,B1:B16=E1,"Unknown")', 1], ['=FILTER(A:A, ISNUMBER(SEARCH(B1, A:A)))', 1], ['=UNIQUE(Table10[location])', 2]]],
     ['logic', [['=IF(MOD(D2, E2)=0, TRUE, FALSE)', 15]]],
     ['math', [['=MOD(D2,E2)', 15], ['=SUMIF(Table10[[product]:[location]],$G:$G,ANCHORARRAY(H2))', 5], ['=SUMIFS($C:$C,$A:$A,E2,$B:$B,F2)', 31]]]],
    [['look', [['=XLOOKUP(M1,L1:L100,K1:K100)', 1]]], ['math', [['=ROUNDUP(ROW()/13, 0)', 15]]],
     ['text', [['=A2 & "-" & TEXT(B2, "000") & "-" & C2', 537], ['=TEXT(ROUNDUP(ROW()/12, 0), "0")', 362]]]],
    [['look', [['=FILTER(Table2[user_id],Criteria=I2)', 7]]], ['math', [['=SUMIF(Table2[#All],I3,Table2[[#All],[mistake]])', 4]]]],
    [['logic', [['=IF(MOD(F2, G2)=0, TRUE, FALSE)', 15]]], ['math', [['=MOD(F2,G2)', 15]]]],
    [['look', [['=XLOOKUP(H1, D:D, E:E, "")', 1]]]],
    [['logic', [['=IF(RANK.EQ(B2,$B$2:$B$14)<=ROUNDUP(COUNT($B$2:$B$14)*0.33,0),"A", IF(RANK.EQ(B2,$B$2:$B$101)<=ROUNDUP(COUNT($B$2:$B$101)*0.67,0),"B","C"))', 39]]]]
  ];

  function tx() { var l = (window.WSK && WSK.getLang()) || 'en'; return L[l] || L.en; }
  function fmt(n) { return Number(n).toLocaleString({ en: 'en-GB', nl: 'nl-NL', hr: 'hr-HR' }[(window.WSK && WSK.getLang()) || 'en']); }
  function still() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

  // index.html has its own stylesheet (no style.css), so everything ROOT needs is here
  var css = '' +
    '.cc{--cc-soft:var(--soft,var(--text-soft,#a6f0bb));--cc-muted:var(--muted,var(--text-muted,#5fd47f))}' +
    '.cc .term-win{max-height:var(--term-h);overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;scrollbar-width:none}' +
    '.cc .term-win::-webkit-scrollbar{display:none}' +
    '.cc .term-win.scrolled{-webkit-mask-image:linear-gradient(to bottom,transparent 0,rgba(0,0,0,.35) 2.2em,#000 5em);mask-image:linear-gradient(to bottom,transparent 0,rgba(0,0,0,.35) 2.2em,#000 5em)}' +
    '.cc .term-cur{display:inline-block;width:.55em;height:1.05em;vertical-align:-.15em;margin-left:1px;background:var(--accent);animation:cc-blink 1s steps(1) infinite}' +
    '@keyframes cc-blink{50%{opacity:0}}' +
    '.g4-btn{animation:g4-glow 4.5s ease-in-out infinite}' +
    '@keyframes g4-glow{0%,100%{box-shadow:0 0 0 rgba(0,255,65,0);border-color:var(--line)}50%{box-shadow:0 0 7px rgba(0,255,65,.16),inset 0 0 5px rgba(0,255,65,.06);border-color:rgba(0,255,65,.45)}}' +
    '.g4-menu{position:fixed;z-index:2900;display:flex;gap:8px;padding:8px;background:#010401;border:1px solid var(--line);box-shadow:0 8px 30px rgba(0,0,0,.6)}' +
    '.g4-menu[hidden]{display:none}' +
    '.g4-menu a,.g4-menu button{display:inline-flex;align-items:center;min-height:40px;padding:0 14px;font:700 12px/1 var(--mono);letter-spacing:.16em;color:var(--accent);background:transparent;border:1px solid var(--accent);cursor:pointer;text-decoration:none;white-space:nowrap}' +
    '.g4-menu a:hover,.g4-menu button:hover,.g4-menu a:focus-visible,.g4-menu button:focus-visible{background:var(--accent);color:var(--bg);outline:none}' +
    '.cc{position:fixed;inset:0;z-index:3000;display:flex;flex-direction:column;background:#010401;padding:env(safe-area-inset-top,0) env(safe-area-inset-right,0) env(safe-area-inset-bottom,0) env(safe-area-inset-left,0)}' +
    '.cc[hidden]{display:none}' +
    '.cc::after{content:"";position:fixed;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.25) 0,rgba(0,0,0,.25) 1px,transparent 1px,transparent 3px)}' +
    '.cc-top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;border-bottom:1px solid var(--line)}' +
    '.cc-title{margin:0;font-family:var(--display);font-weight:400;font-size:32px;line-height:1;color:var(--accent);text-shadow:0 0 12px rgba(0,255,65,.4);letter-spacing:.06em}' +
    '.cc-exit{flex:0 0 auto;min-height:40px;width:auto;padding:0 16px;background:transparent;border:1px solid #ff5a4f;color:#ff5a4f;font:12px/1 var(--mono);letter-spacing:.12em;cursor:pointer}.cc-exit:hover,.cc-exit:focus-visible{background:#ff5a4f;color:#010401;outline:none}' +
    '.cc-main{flex:1 1 auto;width:100%;max-width:980px;margin:0 auto;padding:20px 16px 24px;display:flex;flex-direction:column;gap:14px;min-height:0}' +
    '.cc-term{--term-h:calc(100dvh - 160px);font-size:14px;line-height:1.7;color:var(--cc-soft)}' +
    '.cc-cmd{color:var(--accent);margin-bottom:6px}' +
    '.cc-dep{margin-top:16px;color:var(--accent);letter-spacing:.14em;text-transform:uppercase;font-size:13px;text-shadow:0 0 8px rgba(0,255,65,.35)}' +
    '.cc-cat{margin-top:4px;padding-left:1.4em;color:#5fbf7a;font-size:12px;letter-spacing:.08em}' +
    '.cc-row{display:grid;grid-template-columns:minmax(0,max-content) minmax(1.5em,1fr) auto;column-gap:8px;align-items:end;padding-left:2.8em}' +
    '.cc-f{color:var(--white);word-break:break-word;font-family:var(--mono)}' +
    '.cc-dots{overflow:hidden;white-space:nowrap;color:#1f7a3a;line-height:1.7}' +
    '.cc-n{font-family:var(--display);font-size:24px;line-height:1;color:var(--white);text-align:right;min-width:4ch;text-shadow:0 0 10px rgba(0,255,65,.35);font-variant-numeric:tabular-nums}' +
    '.cc-tot{margin-top:18px;padding-top:10px;border-top:1px dashed var(--line);display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;color:var(--accent);letter-spacing:.1em;text-transform:uppercase;font-size:13px}' +
    '.cc-tot b{font-family:var(--display);font-weight:400;font-size:26px;color:var(--accent);letter-spacing:0;text-transform:none}' +
    '.cc-skip{font-size:12px;color:var(--cc-muted);text-align:center}' +
    '@media (max-width:640px){.cc-term{font-size:12.5px}.cc-row{padding-left:1em}.cc-cat{padding-left:.6em}.cc-n{font-size:21px}.cc-title{font-size:26px}.cc-tot b{font-size:21px}}' +
    '@media (prefers-reduced-motion:reduce){.g4-btn,.cc .term-cur{animation:none}}';

  var menu, cc, term, skipEl, tok = 0, skip = false, opener = null, cvLink, rootBtn;

  function build() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

    menu = document.createElement('div');
    menu.className = 'g4-menu'; menu.hidden = true; menu.setAttribute('role', 'menu');
    rootBtn = document.createElement('button'); rootBtn.type = 'button'; rootBtn.setAttribute('role', 'menuitem');
    cvLink = document.createElement('a'); cvLink.href = CV; cvLink.target = '_blank'; cvLink.rel = 'noopener'; cvLink.setAttribute('role', 'menuitem');
    menu.append(rootBtn, cvLink);
    document.body.appendChild(menu);

    cc = document.createElement('div');
    cc.className = 'cc'; cc.hidden = true;
    cc.setAttribute('role', 'dialog'); cc.setAttribute('aria-modal', 'true'); cc.setAttribute('aria-labelledby', 'ccTitle');
    cc.innerHTML = '<div class="cc-top"><h2 class="cc-title" id="ccTitle"></h2><button type="button" class="cc-exit" id="ccExit"></button></div>' +
      '<div class="cc-main" id="ccMain"><div class="cc-term" id="ccTerm" aria-live="off"></div><p class="cc-skip" id="ccSkip"></p></div>';
    document.body.appendChild(cc);
    term = cc.querySelector('#ccTerm'); skipEl = cc.querySelector('#ccSkip');
    if (window.WSK && WSK.termWindow) WSK.termWindow(term);

    rootBtn.addEventListener('click', function () { hideMenu(); openRoot(); });
    cvLink.addEventListener('click', hideMenu);
    cc.querySelector('#ccExit').addEventListener('click', closeRoot);
    cc.querySelector('#ccMain').addEventListener('click', function () { skip = true; });
    document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-g4row]');
      if (t) { e.preventDefault(); if (menu.hidden || opener !== t) showMenu(t); else hideMenu(); return; }
      if (!menu.hidden && !menu.contains(e.target)) hideMenu();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { if (!cc.hidden) closeRoot(); else if (!menu.hidden) { hideMenu(); if (opener) opener.focus(); } }
      if (!cc.hidden && (e.key === ' ' || e.key === 'Enter') && document.activeElement === document.body) { e.preventDefault(); skip = true; }
    });
    window.addEventListener('resize', hideMenu);
    document.addEventListener('wsk:langchange', function () { texts(); if (!cc.hidden) run(true); });
    texts();
  }

  function texts() {
    var t = tx();
    rootBtn.textContent = t.root; cvLink.textContent = t.cv;
    menu.setAttribute('aria-label', t.menu);
    cc.querySelector('#ccTitle').textContent = t.title;
    cc.querySelector('#ccExit').textContent = t.exit;
    skipEl.textContent = t.skip;
  }

  function showMenu(trigger) {
    opener = trigger; menu.hidden = false;
    var r = trigger.getBoundingClientRect(), mw = menu.offsetWidth, mh = menu.offsetHeight;
    var left = Math.max(8, Math.min(window.innerWidth - mw - 8, r.right - mw));
    var top = r.bottom + 6;
    if (top + mh > window.innerHeight - 8) top = r.top - mh - 6;      // trigger near the bottom: open upwards
    menu.style.left = left + 'px'; menu.style.top = Math.max(8, top) + 'px';
    rootBtn.focus({ preventScroll: true });
  }
  function hideMenu() { if (menu) menu.hidden = true; }

  function openRoot() {
    cc.hidden = false; document.body.style.overflow = 'hidden';
    cc.querySelector('#ccExit').focus({ preventScroll: true });
    run(false);
  }
  function closeRoot() {
    tok++; cc.hidden = true; document.body.style.overflow = '';
    if (opener) opener.focus({ preventScroll: true });
  }

  function wait(ms, my) { return new Promise(function (r) { setTimeout(r, skip || my !== tok ? 0 : ms); }); }
  function typeInto(node, text, ms, my, cur) {
    return (async function () {
      if (cur) node.parentNode.appendChild(cur);
      if (skip) { node.data = text; return; }
      var step = Math.max(1, Math.ceil(text.length / 70));
      for (var i = step; i < text.length + step; i += step) {
        if (my !== tok) return;
        if (skip) { node.data = text; return; }
        node.data = text.slice(0, i);
        await wait(ms, my);
      }
    })();
  }
  function line(cls, parent) { var d = document.createElement('div'); d.className = cls; (parent || term).appendChild(d); return d; }

  async function run(instant) {
    var my = ++tok, t = tx();
    skip = !!instant || still();
    term.innerHTML = ''; if (term.termReset) term.termReset();
    skipEl.hidden = skip;
    var cur = document.createElement('span'); cur.className = 'term-cur';
    var nF = 0, nC = 0;

    var cmd = line('cc-cmd'), cn = document.createTextNode(''); cmd.appendChild(cn);
    await typeInto(cn, t.cmd, 18, my, cur); await wait(250, my);

    for (var d = 0; d < DATA.length; d++) {
      if (my !== tok) return;
      var dep = line('cc-dep'), dn = document.createTextNode(''); dep.appendChild(dn);
      await typeInto(dn, t.d[d], 6, my, cur);
      for (var c = 0; c < DATA[d].length; c++) {
        var grp = DATA[d][c];
        var cat = line('cc-cat'), catn = document.createTextNode(''); cat.appendChild(catn);
        await typeInto(catn, t.c[grp[0]], 5, my, cur);
        for (var f = 0; f < grp[1].length; f++) {
          if (my !== tok) return;
          var row = line('cc-row'), fe = document.createElement('span'), de = document.createElement('span'), ne = document.createElement('span');
          fe.className = 'cc-f'; de.className = 'cc-dots'; ne.className = 'cc-n'; row.append(fe, de, ne);
          var fn = document.createTextNode(''); fe.appendChild(fn);
          await typeInto(fn, grp[1][f][0], 7, my, cur);
          de.textContent = '.'.repeat(200);
          ne.appendChild(cur);
          await wait(90, my);
          ne.insertBefore(document.createTextNode(fmt(grp[1][f][1])), cur);
          nF++; nC += grp[1][f][1];
          await wait(60, my);
        }
      }
    }
    if (my !== tok) return;
    var tot = line('cc-tot'), tl = document.createElement('span'), tb = document.createElement('b');
    tl.textContent = t.total; tot.append(tl, tb);
    var tn = document.createTextNode(''); tb.appendChild(tn);
    await typeInto(tn, t.sum.replace('{f}', fmt(nF)).replace('{c}', fmt(nC)), 20, my, cur);
    if (my !== tok) return;
    skipEl.hidden = true;
    setTimeout(function () { if (my === tok) cur.remove(); }, still() ? 0 : 2400);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
