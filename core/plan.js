/* =====================================================================
   WSK · floor plan of the warehouse — shared by Heat map and Forklift routes
   ---------------------------------------------------------------------
   All measures in metres. x to the right, y down. x = 0 is the middle of the passage
   from hall 1 to hall 2 (between D17 and D18).
     block  length of one block of 10 positions (-00x-, -01x-, …) along the aisle   (3 m)
     pitch  distance between the middles of two aisles                              (5.4 m)
     corr   from the last block to the middle of a cross corridor / the passage      (2 m)
   HALL 1  D51 along the left wall, bottom → top, -000- … -029-; on the wall side only -011- … -019- (D51-1).
           D52 →  (only even), D53 ← , D54 →  (only odd), blocks -0 … -5 (D5x-6 does not exist).
           Passage between -019-/-020- (D52, D54) and -039-/-040- (D53) → hall 2 between D17 and D18.
           D54 has no racks between -025- and -035-: opposite that gap are two small halls,
           D09-0 (D09-001 … -009) and D54-3 (D54-030 … -039).
   HALL 2  D10 along the top wall, from the passage to D11. D11–D21 snake: D11 ↓, D12 ↑, … D21 ↓.
   HALL 3  D60, right of hall 2, only the label -0. The way in is straight on from D54, through hall 1.
   Odd positions are on the driver's left in the driving direction, even ones on the right.
   ===================================================================== */
window.WSKPlan = (function () {
  'use strict';
  var DEF = { block: 3, pitch: 5.4, corr: 2 };
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function p3(n) { return ('00' + n).slice(-3); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function build(M) {
    M = M || DEF;
    var B = M.block, P = M.pitch, C = M.corr;
    var R = Math.min(1.2, P * 0.2), L = Math.max(1.6, P - 2 * R - 0.2);   // rack depth, lane width
    var dd = function (p) { return (Math.floor(p / 2) + 0.5) * B / 5; };    // metres from the start of the aisle to position p
    var A = {}, ORDER = [], LINES = [], STUBS = [], SNAKE = [];
    function aisle(o) { o.blocks = {}; o.chev = []; A[o.id] = o; ORDER.push(o.id); return o; }
    function cell(a, g, side, x, y, w, h, label) {
      (a.blocks[g] = a.blocks[g] || { g: g, cells: [] }).cells.push({ side: side, x: x, y: y, w: w, h: h, label: label == null ? p2(g) : label });
    }
    function line(x1, y1, x2, y2) { LINES.push([Math.min(x1, x2), Math.min(y1, y2), Math.max(x1, x2), Math.max(y1, y2)]); }
    var X2 = function (i) { return (i - 6.5) * P; };                       // hall 2: middle of aisle i (D11 = 0 … D21 = 10)

    // ----- HALL 1 -----
    var xL = -(2 * B + C), xR = xL + 6 * B + 2 * C, xC1 = xL - C, xC2 = xR + C;
    var y52 = 0, y53 = P, y54 = 2 * P, x51 = X2(0), y51b = 3 * B + 2 * C;
    var gapC = xL + 2 * C + 3 * B, rw = 0.9 * B, roomT = y54 + L / 2 + 0.4, roomH = Math.max(3.5, 1.6 * B);
    var ROOMS = { D09: [gapC - rw, roomT, rw, roomH], D543: [gapC, roomT, rw, roomH] };
    var door1 = gapC - rw / 2, door2 = gapC + rw / 2, roomCy = roomT + roomH / 2;
    var h1Bot = Math.max(roomT + roomH, y51b) + 0.6;
    // D51 — bottom → top; driver's left (odd) = west: only block 1; even (east): blocks 0–2
    var d51 = aisle({ id: 'D51', hall: 1, kind: 'v', dir: 'up', lo: 0, hi: 29,
      has: function (p) { return p >= 0 && p <= 29; }, wallSide: function (p) { return p % 2 === 1 && p >= 11 && p <= 19; },
      at: function (p) { return [x51, y51b - C - dd(p)]; }, lane: [x51 - L / 2, y51b - C - 3 * B, L, 3 * B] });
    for (var g = 0; g < 3; g++) {
      var y0 = y51b - C - (g + 1) * B;
      cell(d51, g, 'even', x51 + L / 2, y0 + 0.08, R, B - 0.16);
      if (g === 1) cell(d51, g, 'odd', x51 - L / 2 - R, y0 + 0.08, R, B - 0.16);
      d51.chev.push([x51, y0 + B / 2, 'up']);
    }
    d51.start = [x51, y51b - C + 0.8]; d51.end = [x51, y51b - C - 3 * B - 0.8];
    // D52 →, D53 ←, D54 →
    function hx(g) { return xL + g * B + (g >= 2 ? 2 * C : 0); }            // left x of block g of D52 / D54
    function hxr(g) { return xR - (g + 1) * B - (g >= 4 ? 2 * C : 0); }      // left x of block g of D53 (numbered from the right)
    [['D52', y52, 'right', false, true], ['D53', y53, 'left', true, true], ['D54', y54, 'right', true, false]].forEach(function (r) {
      var id = r[0], cy = r[1], right = r[2] === 'right';
      var a = aisle({ id: id, hall: 1, kind: 'h', dir: r[2], lo: 0, hi: 59, odd: r[3], even: r[4],
        has: function (p) {
          if (p < 0 || p > 59 || !(p % 2 ? r[3] : r[4])) return false;
          return !(id === 'D54' && p >= 25 && p <= 29);                    // D54: nothing between -025- and -035- (-03x- is the small hall)
        },
        at: function (p) {
          if (id === 'D54' && p >= 30 && p <= 39) return [door2, roomCy];
          return right ? [xL + dd(p) + (p >= 20 ? 2 * C : 0), cy] : [xR - dd(p) - (p >= 40 ? 2 * C : 0), cy];
        }, lane: [xL, cy - L / 2, xR - xL, L] });
      // driving right: odd (left) = north; driving left: odd = south
      var oddY = right ? cy - L / 2 - R : cy + L / 2, evenY = right ? cy + L / 2 : cy - L / 2 - R;
      for (var g = 0; g < 6; g++) {
        var x = right ? hx(g) : hxr(g);
        a.chev.push([x + B / 2, cy, r[2]]);
        if (id === 'D54' && g === 3) continue;
        var w = id === 'D54' && g === 2 ? B / 2 : B;                         // D54-2: only -020- … -024-
        if (a.odd) cell(a, g, 'odd', x + 0.08, oddY, w - 0.16, R);
        if (a.even) cell(a, g, 'even', x + 0.08, evenY, w - 0.16, R);
      }
      if (id === 'D54') {
        STUBS.push([xL + 2 * C + 3.6 * B + 0.08, oddY, 0.4 * B - 0.16, R]);  // -036- … -039- of the rack: no positions (they are in the small hall)
        cell(a, 3, 'room', ROOMS.D543[0], ROOMS.D543[1], ROOMS.D543[2], ROOMS.D543[3], 'D54-3');
        a.gap = [xL + 2 * C + 2.4 * B, xL + 2 * C + 3.6 * B];
      }
      a.start = right ? [xL - 0.5, cy, 'end'] : [xR + 0.5, cy, 'start'];
      a.end = right ? [xR + 0.5, cy, 'start'] : [xL - 0.5, cy, 'end'];
    });
    // D09: small hall, -001- … -009-
    var d09 = aisle({ id: 'D09', hall: 1, kind: 'room', dir: 'loop', lo: 1, hi: 9,
      has: function (p) { return p >= 1 && p <= 9; }, at: function () { return [door1, roomCy]; } });
    cell(d09, 0, 'room', ROOMS.D09[0], ROOMS.D09[1], ROOMS.D09[2], ROOMS.D09[3], 'D09-0');
    d09.start = null; d09.end = null;

    // ----- HALL 2 -----
    var yW2 = h1Bot + 0.6, yT2 = yW2 + 0.15 + R + L / 2, yA = yT2 + C, yB2 = yA + 4 * B + C, h2Bot = yB2 + L / 2 + 0.5;
    var h2L = X2(0) - L / 2 - R - 0.4, h2R = X2(10) + L / 2 + R + 0.4;
    // D10: along the top wall, from the passage (-000-) to D11
    var n10 = Math.max(1, Math.floor((-C - h2L) / B));
    var d10 = aisle({ id: 'D10', hall: 2, kind: 'h', dir: 'left', lo: 0, hi: n10 * 10 - 1, single: true,
      has: function (p) { return p >= 0 && p < n10 * 10; }, at: function (p) { return [-C - dd(p), yT2]; },
      lane: [-C - n10 * B, yT2 - L / 2, n10 * B, L] });
    for (g = 0; g < n10; g++) {
      cell(d10, g, 'one', -C - (g + 1) * B + 0.08, yW2 + 0.15, B - 0.16, R);
      if (g % 2 === 0) d10.chev.push([-C - g * B - B / 2, yT2 - L / 4, 'left']);
    }
    d10.start = [-C - 0.3, yT2 - L / 4, 'end']; d10.end = null;
    var top = yT2, bot = yB2;
    for (var i = 0; i < 11; i++) (function (i) {
      var X = X2(i), down = i % 2 === 0, lo = i === 0 ? 6 : 0, hi = 39;          // D11 starts at -006-; D11-3 (-030- … -039-) since Dec 2026
      var a = aisle({ id: 'D' + (11 + i), hall: 2, kind: 'v', dir: down ? 'down' : 'up', lo: lo, hi: hi, odd: true, even: true,
        has: function (p) { return p >= lo && p <= hi; },
        at: function (p) { return [X, down ? yA + dd(p) : yA + 4 * B - dd(p)]; }, lane: [X - L / 2, yA, L, 4 * B] });
      for (var g = 0; g * 10 <= hi; g++) {
        var y0 = down ? yA + g * B : yA + (3 - g) * B;
        // driver's left (odd): going down = east, going up = west
        cell(a, g, 'odd', down ? X + L / 2 : X - L / 2 - R, y0 + 0.08, R, B - 0.16);
        cell(a, g, 'even', down ? X - L / 2 - R : X + L / 2, y0 + 0.08, R, B - 0.16);
        a.chev.push([X, y0 + B / 2, a.dir]);
      }
      a.start = down ? [X, yA - 0.8] : [X, yA + 4 * B + 0.8];
      a.end = down ? [X, yA + 4 * B + 0.8] : [X, yA - 0.8];
      if (down) SNAKE.push([X, top], [X, bot]); else SNAKE.push([X, bot], [X, top]);
    })(i);

    // ----- HALL 3: D60 — straight on from D54 -----
    var h3x = h2R + 0.8, h3w = Math.max(4 * B, 10), h3cx = h3x + h3w / 2, h3T = y54 - L / 2 - R - 1.6;
    var d60 = aisle({ id: 'D60', hall: 3, kind: 'block', dir: 'none', lo: 0, hi: 99,
      has: function (p) { return p >= 0 && p <= 99; }, at: function () { return [h3cx, y54]; },
      lane: [h3x + 0.3, y54 - L / 2, h3cx + B / 2 - h3x - 0.3, L] });
    cell(d60, 0, 'room', h3cx - B / 2 + 0.08, y54 - L / 2 - R, B - 0.16, R, '0');
    cell(d60, 0, 'room', h3cx - B / 2 + 0.08, y54 + L / 2, B - 0.16, R, '0');
    d60.start = [h3cx, y54 + L / 2 + R + 1]; d60.end = null;

    // ----- where a truck can drive (straight lines; crossings become junctions) -----
    line(x51, y52, xC2, y52);                        // D52 (and from the top of D51 to D52)
    line(xC1, y53, xC2, y53);                        // D53
    line(xC1, y54, h3cx, y54);                       // D54, and straight on into hall 3 (D60)
    line(xC1, y52, xC1, y51b);                       // left corridor
    line(xC2, y52, xC2, y54);                        // right corridor (start of D52 … end of D54)
    line(x51, y52, x51, y51b);                       // D51
    line(x51, y51b, 0, y51b);                        // open floor under D54
    line(0, y52, 0, yT2);                            // passage into hall 2
    line(door1, y54, door1, roomCy);                 // into D09-0
    line(door2, y54, door2, roomCy);                 // into D54-3
    line(Math.min(X2(0), -C - n10 * B + 0.3), yT2, h2R - 0.4, yT2);   // hall 2: top corridor (D10)
    line(X2(0), yB2, X2(10), yB2);                   // hall 2: bottom corridor
    for (i = 0; i < 11; i++) line(X2(i), yT2, X2(i), yB2);

    var h1R = h3x + h3w;
    var HALLS = [
      { n: 1, x: h2L, y: -L / 2 - 0.4, w: h3x - 0.6 - h2L, h: h1Bot + L / 2 + 0.4 },
      { n: 2, x: h2L, y: yW2, w: h2R - h2L, h: h2Bot - yW2 },
      { n: 3, x: h3x, y: h3T, w: h3w, h: h2Bot - h3T }
    ];
    var PASS = { x: -C + 0.35, w: 2 * C - 0.7, y0: HALLS[0].y + 0.2, y1: yT2 - L / 2 };
    var DOOR3 = [h3x - 0.8, y54 - L / 2 + 0.2, 1.0, L - 0.4];               // hall 1 → hall 3, at the end of D54
    var VB = [h2L - 1.5, HALLS[0].y - 3.2, h1R - h2L + 3, h2Bot - HALLS[0].y + 5.4];
    return { M: M, B: B, P: P, C: C, R: R, L: L, A: A, ORDER: ORDER, LINES: LINES, STUBS: STUBS, SNAKE: SNAKE, HALLS: HALLS,
      PASS: PASS, DOOR3: DOOR3, ROOMS: ROOMS, VB: VB, h3: [h3x, h3T],
      hall2Lab: [h2L, h2Bot + 1.6], h1Lab: [h2L, HALLS[0].y - 1.1] };
  }

  /* ---------- positions and codes ---------- */
  function blockOf(a, p) {                                // block of position p, or -1
    if (!a.has(p)) return -1;
    if (a.id === 'D09' || a.id === 'D60') return 0;
    var g = Math.floor(p / 10);
    return a.blocks[g] ? g : -1;
  }
  function sideOf(a, p) {
    if (a.id === 'D09' || a.id === 'D60' || (a.id === 'D54' && p >= 30 && p <= 39)) return 'room';
    if (a.single) return 'one';
    if (a.wallSide) return a.wallSide(p) ? 'odd' : 'even';
    return p % 2 ? 'odd' : 'even';
  }
  function posList(a, g) {                                // { odd, even, all } of block g
    var o = { odd: [], even: [], all: [] };
    if (a.id === 'D60') return o;
    var lo = a.id === 'D09' ? 1 : g * 10, hi = a.id === 'D09' ? 9 : g * 10 + 9;
    for (var p = lo; p <= hi; p++) if (a.has(p)) { o.all.push(p); (sideOf(a, p) === 'odd' ? o.odd : o.even).push(p); }
    return o;
  }
  function blockName(a, g) {
    if (a.id === 'D09') return 'D09-0';
    if (a.id === 'D60') return 'D60-0';
    return a.id + '-' + g;
  }
  function ends(a) {                                      // first and last positions, e.g. ['-000-/-001-', '-058-/-059-']
    if (a.id === 'D60') return ['-0', '-0'];
    var all = [];
    for (var p = a.lo; p <= a.hi; p++) if (a.has(p)) all.push(p);
    if (!all.length) return ['', ''];
    var f = function (l) { return l.map(function (p) { return '-' + p3(p) + '-'; }).join('/'); };
    var first = all.filter(function (p) { return p <= all[0] + 1; }), last = all.filter(function (p) { return p >= all[all.length - 1] - 1; });
    if (a.single || a.id === 'D09') { first = [all[0]]; last = [all[all.length - 1]]; }
    return [f(first), f(last)];
  }
  function norm(v) { return String(v == null ? '' : v).toUpperCase().replace(/\s+/g, ''); }
  function secId(n) { return 'D' + p2(parseInt(n, 10)); }
  // a code: { a: 'D20', p: 13, lvl: '11' } location · { a, g } block · { a } sector · null
  // strict (Excel cells): the D is required; loose (typed): D optional, blocks D20-1 / D20-01 allowed
  function read(v, loose) {
    var s = norm(v), m;
    if (!s) return null;
    m = s.match(loose ? /^D?(\d{1,2})-(\d{3})(?:-([0-9A-Z]{1,2}))?$/ : /^D(\d{1,2})-(\d{3})(?:-([0-9A-Z]{1,2}))?$/) || s.match(/^D(\d{2})(\d{3})([0-9A-Z]{2})?$/);
    if (m) {
      if (+m[2] === 0 && m[3] === '00') return { a: secId(m[1]) };              // Sector check row without a location: D14-000-00
      return { a: secId(m[1]), p: +m[2], lvl: m[3] || '' };
    }
    m = s.match(loose ? /^D?(\d{1,2})$/ : /^D(\d{1,2})$/);
    if (m) return { a: secId(m[1]) };
    if (loose) { m = s.match(/^D?(\d{1,2})-(\d{1,2})$/); if (m) return { a: secId(m[1]), g: +m[2] }; }
    return null;
  }
  function rangeText(a) {
    if (a.id === 'D60') return '-0';
    var all = [];
    for (var p = a.lo; p <= a.hi; p++) if (a.has(p)) all.push(p);
    return all.length ? p3(all[0]) + '–' + p3(all[all.length - 1]) : '';
  }

  /* ---------- drawing ----------
     o: { s: px per metre, heat: { g: {'D20|1': n}, t: {'D20': n}, mg, mt }, sel: { a, g, p },
          hits: {'D20|1': 1}, snake: true, route: { d: 'M… L…', typed, len }, marks: [{ x, y, lab, cls }],
          labels: { hall: 'HALL {n}', pass: 'PASSAGE' } } */
  function draw(PL, o) {
    var s = o.s, V = PL.VB, out = [];
    var X = function (x) { return ((x - V[0]) * s).toFixed(1); }, Y = function (y) { return ((y - V[1]) * s).toFixed(1); }, W = function (w) { return (w * s).toFixed(1); };
    function rect(cls, x, y, w, h, extra) { out.push('<rect class="' + cls + '" x="' + X(x) + '" y="' + Y(y) + '" width="' + W(w) + '" height="' + W(h) + '"' + (extra || '') + '/>'); }
    function text(cls, x, y, str, extra) { out.push('<text class="' + cls + '" x="' + X(x) + '" y="' + Y(y) + '"' + (extra || '') + '>' + esc(str) + '</text>'); }
    var heat = o.heat, sel = o.sel, lab = o.labels || {};
    out.push('<defs><marker id="arrS" viewBox="0 0 6 6" refX="3" refY="3" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L6 3L0 6z" fill="#00ff41"/></marker></defs>');
    PL.HALLS.forEach(function (h) { rect('hall', h.x, h.y, h.w, h.h); });
    // floor where a truck drives
    PL.LINES.forEach(function (l) {
      var w = PL.L * 0.8;
      if (l[1] === l[3]) rect('floor', l[0] - w / 2, l[1] - w / 2, l[2] - l[0] + w, w); else rect('floor', l[0] - w / 2, l[1] - w / 2, w, l[3] - l[1] + w);
    });
    // aisles tinted by tasks per sector
    PL.ORDER.forEach(function (id) {
      var a = PL.A[id];
      if (!a.lane) return;
      var n = heat && heat.t[id], st = n && heat.mt ? ' style="fill:rgba(255,210,63,' + (0.05 + 0.22 * n / heat.mt).toFixed(2) + ')"' : '';
      rect('lane' + (sel && sel.a === id ? ' on' : ''), a.lane[0], a.lane[1], a.lane[2], a.lane[3], st);
    });
    // openings: passage hall 1 → hall 2, door hall 2 → hall 3
    var P = PL.PASS;
    rect('gap', P.x, PL.HALLS[0].y + PL.HALLS[0].h - 0.2, P.w, PL.HALLS[1].y - PL.HALLS[0].y - PL.HALLS[0].h + 0.4);
    rect('gap', PL.DOOR3[0], PL.DOOR3[1], PL.DOOR3[2], PL.DOOR3[3]);
    rect('pass', P.x, P.y0, P.w, P.y1 - P.y0);
    rect('door', PL.DOOR3[0] + 0.2, PL.DOOR3[1], PL.DOOR3[2] - 0.4, PL.DOOR3[3]);
    var pcx = P.x + P.w / 2, pty = PL.HALLS[0].y + PL.HALLS[0].h - 3.2;
    out.push('<text class="pass-t" transform="translate(' + X(pcx) + ' ' + Y(pty) + ') rotate(90)">' + esc(lab.pass || 'PASSAGE') + '</text>');
    out.push('<path class="pass-a" d="M' + X(pcx - 0.45) + ' ' + Y(PL.HALLS[1].y - 0.35) + 'L' + X(pcx + 0.45) + ' ' + Y(PL.HALLS[1].y - 0.35) + 'L' + X(pcx) + ' ' + Y(PL.HALLS[1].y + 0.35) + 'Z"/>');
    PL.STUBS.forEach(function (r) { rect('stub', r[0], r[1], r[2], r[3]); });
    // blocks
    PL.ORDER.forEach(function (id) {
      var a = PL.A[id];
      Object.keys(a.blocks).forEach(function (gk) {
        var g = +gk, key = id + '|' + g, n = heat ? (heat.g[key] || 0) : 0, lvl = n && heat.mg ? n / heat.mg : 0;
        a.blocks[gk].cells.forEach(function (c) {
          var on = sel && sel.a === id && sel.g === g, whole = sel && sel.a === id && sel.g == null, hit = false;
          if (on && sel.p != null) hit = c.side === 'room' || c.side === 'one' || c.side === (sel.p % 2 ? 'odd' : 'even');
          else hit = on;
          var route = o.hits && o.hits[key];
          var cls = 'cell ' + c.side + (hit ? ' sel' : (on || whole) ? ' sela' : route ? ' hitc' : '');
          var st = !hit && !route && lvl ? ' style="fill:rgba(0,255,65,' + (0.14 + 0.66 * lvl).toFixed(2) + ')"' : '';
          rect(cls, c.x, c.y, c.w, c.h, ' data-k="' + key + '"' + st);
          var big = c.side === 'room';
          var lc = hit || route || lvl > 0.55 ? ' dk' : (on || whole) ? ' lt' : '';
          if (big) text('gl big' + lc, c.x + c.w / 2, c.y + Math.min(c.h / 2, 0.9), c.label);
          else if (c.w * s >= 11 && c.h * s >= 9) text('gl' + lc, c.x + c.w / 2, c.y + c.h / 2, c.label);
        });
      });
      a.chev.forEach(function (c) {
        var x = c[0], y = c[1], k = 0.32, pts;
        if (c[2] === 'down') pts = [x - k, y - k * 0.6, x + k, y - k * 0.6, x, y + k * 0.75];
        else if (c[2] === 'up') pts = [x - k, y + k * 0.6, x + k, y + k * 0.6, x, y - k * 0.75];
        else if (c[2] === 'left') pts = [x + k * 0.6, y - k, x + k * 0.6, y + k, x - k * 0.75, y];
        else pts = [x - k * 0.6, y - k, x - k * 0.6, y + k, x + k * 0.75, y];
        out.push('<path class="chev" d="M' + X(pts[0]) + ' ' + Y(pts[1]) + 'L' + X(pts[2]) + ' ' + Y(pts[3]) + 'L' + X(pts[4]) + ' ' + Y(pts[5]) + 'Z"/>');
      });
    });
    if (o.snake) {
      out.push('<path class="snake" d="' + PL.SNAKE.map(function (p, i) { return (i ? 'L' : 'M') + X(p[0]) + ' ' + Y(p[1]); }).join(' ') + '" marker-end="url(#arrS)"/>');
    }
    // route
    if (o.route && o.route.d) {
      out.push('<path class="path draw' + (o.route.typed ? ' typed' : '') + '" d="' + o.route.d + '" style="stroke-dasharray:' + o.route.len.toFixed(1) + ';stroke-dashoffset:' + o.route.len.toFixed(1) + '"/>');
      if (o.route.truck) out.push('<circle class="truck" r="4"><animateMotion dur="' + o.route.dur + 's" begin="1.6s" repeatCount="indefinite" path="' + o.route.d + '"/></circle>');
    }
    // aisle codes: bright = start, dim = end (tap = whole aisle)
    PL.ORDER.forEach(function (id) {
      var a = PL.A[id];
      if (!a.start) return;
      var on = sel && sel.a === id && sel.g == null, anc = a.start[2] || 'middle';
      var hx = anc === 'start' ? a.start[0] - 0.2 : anc === 'end' ? a.start[0] - 2.6 : a.start[0] - 1.4;
      rect('hit', hx, a.start[1] - 0.7, 2.8, 1.4, ' data-a="' + id + '"');
      text('code' + (on ? ' on' : ''), a.start[0], a.start[1], id, anc !== 'middle' ? ' style="text-anchor:' + anc + '"' : '');
      if (a.end) text('code end', a.end[0], a.end[1], id, (a.end[2] || 'middle') !== 'middle' ? ' style="text-anchor:' + a.end[2] + '"' : '');
      if (heat && heat.t[id]) {
        var bx = anc === 'end' ? a.start[0] - 2.7 : anc === 'start' ? a.start[0] + 2.4 : a.start[0] + 1.25;
        text('cnt', bx, a.start[1], heat.t[id], anc === 'end' ? ' style="text-anchor:end"' : '');
      }
    });
    if (heat) ['D09', 'D60'].forEach(function (id) {
      if (!heat.t[id]) return;
      var c = PL.A[id].blocks[0].cells[0];
      text('cnt', c.x + c.w / 2, c.y + c.h - 0.6, heat.t[id], ' style="text-anchor:middle"');
    });
    // markers on the route
    (o.marks || []).forEach(function (m) {
      var w = Math.max(14, 6 + String(m.lab).length * 5.6);
      out.push('<g class="mk ' + (m.cls || '') + '"><rect x="' + (+X(m.x) - w / 2).toFixed(1) + '" y="' + (+Y(m.y) - 7).toFixed(1) + '" width="' + w.toFixed(1) + '" height="14" rx="7"/><text x="' + X(m.x) + '" y="' + Y(m.y) + '">' + esc(m.lab) + '</text></g>');
    });
    // hall names
    var hl = lab.hall || 'HALL {n}';
    text('ann big', PL.h1Lab[0], PL.h1Lab[1], hl.replace('{n}', 1) + '  D51–D54 · D09');
    text('ann big', PL.hall2Lab[0], PL.hall2Lab[1], hl.replace('{n}', 2) + '  D10–D21 · SNAKE');
    text('ann big', PL.h3[0], PL.h3[1] - 1.1, hl.replace('{n}', 3) + '  D60');
    var Wt = V[2] * s, Ht = V[3] * s;
    return '<svg width="' + Wt.toFixed(0) + '" height="' + Ht.toFixed(0) + '" viewBox="0 0 ' + Wt.toFixed(1) + ' ' + Ht.toFixed(1) + '" role="img">' + out.join('') + '</svg>';
  }

  /* ---------- shortest distances over the floor plan ----------
     pts: [[x, y], …] on the drive lines. Returns { D: matrix (m), path(i, j): [[x, y], …] } */
  function network(PL, pts) {
    var nodes = [], key = {}, adj = [];
    function node(x, y) {
      var k = x.toFixed(3) + ',' + y.toFixed(3);
      if (!(k in key)) { key[k] = nodes.length; nodes.push([x, y]); adj.push([]); }
      return key[k];
    }
    var lines = PL.LINES, i, j;
    lines.forEach(function (l) { node(l[0], l[1]); node(l[2], l[3]); });
    for (i = 0; i < lines.length; i++) for (j = 0; j < lines.length; j++) {
      var h = lines[i], v = lines[j];
      if (h[1] !== h[3] || v[0] !== v[2]) continue;                   // h horizontal, v vertical
      if (v[0] >= h[0] - 1e-9 && v[0] <= h[2] + 1e-9 && h[1] >= v[1] - 1e-9 && h[1] <= v[3] + 1e-9) node(v[0], h[1]);
    }
    var ids = pts.map(function (p) { return node(p[0], p[1]); });
    lines.forEach(function (l) {
      var hor = l[1] === l[3], on = [];
      nodes.forEach(function (n, k) {
        if (hor ? (Math.abs(n[1] - l[1]) < 1e-6 && n[0] >= l[0] - 1e-6 && n[0] <= l[2] + 1e-6) : (Math.abs(n[0] - l[0]) < 1e-6 && n[1] >= l[1] - 1e-6 && n[1] <= l[3] + 1e-6)) on.push(k);
      });
      on.sort(function (a, b) { return hor ? nodes[a][0] - nodes[b][0] : nodes[a][1] - nodes[b][1]; });
      for (var q = 1; q < on.length; q++) {
        var a = on[q - 1], b = on[q], w = Math.abs(nodes[a][0] - nodes[b][0]) + Math.abs(nodes[a][1] - nodes[b][1]);
        adj[a].push([b, w]); adj[b].push([a, w]);
      }
    });
    var N = nodes.length, dist = [], prev = [];
    ids.forEach(function (src) {
      var d = new Float64Array(N).fill(Infinity), pr = new Int32Array(N).fill(-1), done = new Uint8Array(N);
      d[src] = 0;
      for (var it = 0; it < N; it++) {
        var u = -1, best = Infinity;
        for (var k = 0; k < N; k++) if (!done[k] && d[k] < best) { best = d[k]; u = k; }
        if (u < 0) break;
        done[u] = 1;
        adj[u].forEach(function (e) { if (d[u] + e[1] < d[e[0]] - 1e-9) { d[e[0]] = d[u] + e[1]; pr[e[0]] = u; } });
      }
      dist.push(d); prev.push(pr);
    });
    var D = ids.map(function (a, x) { return ids.map(function (b) { return dist[x][b]; }); });
    return {
      D: D,
      path: function (x, y) {                       // nodes from point x to point y
        var out = [], u = ids[y], pr = prev[x];
        while (u >= 0) { out.push(nodes[u]); if (u === ids[x]) break; u = pr[u]; }
        return out.reverse();
      }
    };
  }

  return { DEF: DEF, build: build, draw: draw, network: network, read: read, blockOf: blockOf, sideOf: sideOf, posList: posList, blockName: blockName, ends: ends, rangeText: rangeText, p2: p2, p3: p3, esc: esc };
})();
