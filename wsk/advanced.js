/* =====================================================================
   Warehouse Swiss Knife — advanced inventory logic (shared, no UI)
   ---------------------------------------------------------------------
   Free locations · put-away by ABC label · merging · replenishment.
   Uses WSKWarehouse (warehouse.js) for location parsing and the
   block-pallet rule. All rules come from the Settings sheet:

   Location label = level class + zone class, e.g. AB
     level class  A 0–1 · B 2–3 · C 4–6
     zone         A 00–06, 37–43 (exit) · B 07–14, 29–36 · C 15–21, 22–28
   Product category = weight class + sales class (per client, 33/34/33,
   the same split as the ABC page) — an AB product goes to an AB location.

   Picking path: rack A → S; in each rack sections 00 → 21 (going in)
   and 22 → 43 (coming back), so the path is simply the section number.
   ===================================================================== */
(function () {
  'use strict';
  var WH = window.WSKWarehouse;
  var RACKS = WH.RACKS, POS = WH.POSITIONS, SECTIONS = WH.SECTIONS;
  var CLS = ['A', 'B', 'C'];

  function str(v) { return v == null ? '' : String(v).trim(); }
  function num(v) { var n = parseFloat(v); return isNaN(n) ? 0 : n; }
  function pad2(n) { return String(n).padStart(2, '0'); }

  /* ---------- settings (zones and level classes) ---------- */
  function ranges(text) {
    var out = [], re = /(\d+)\s*[–\-]\s*(\d+)/g, m;
    while ((m = re.exec(String(text || '')))) out.push([parseInt(m[1], 10), parseInt(m[2], 10)]);
    return out;
  }
  function readSettings(rows) {
    var cfg = {
      zone: { A: [[0, 6], [37, 43]], B: [[7, 14], [29, 36]], C: [[15, 21], [22, 28]] },
      level: { A: [[0, 1]], B: [[2, 3]], C: [[4, 6]] },
      threshold: 0.05, fifo: true
    };
    (rows || []).forEach(function (r) {
      var k = str(r[0]).toLowerCase(), v = r[1];
      var z = k.match(/^zone ([abc])/), l = k.match(/^level class ([abc])/);
      if (z && ranges(v).length) cfg.zone[z[1].toUpperCase()] = ranges(v);
      if (l && ranges(v).length) cfg.level[l[1].toUpperCase()] = ranges(v);
      if (/replenishment threshold/.test(k) && num(v) > 0) cfg.threshold = num(v) > 1 ? num(v) / 100 : num(v);
      if (/fifo/.test(k)) cfg.fifo = !/^(off|no|false|0)/i.test(str(v));
    });
    return cfg;
  }
  function inRanges(n, rs) { return rs.some(function (r) { return n >= r[0] && n <= r[1]; }); }
  function classOf(n, map) {
    for (var i = 0; i < 3; i++) if (inRanges(n, map[CLS[i]])) return CLS[i];
    return 'C';
  }
  function label(L, cfg) { return classOf(L.lvl, cfg.level) + classOf(L.sec, cfg.zone); }

  /* ---------- master data + product category ---------- */
  // MasterData: A code, B description, C client, D pcs/box, E boxes/pallet, F pcs/pallet, G kg/pc, H sales/90d, I price, J pallet type
  function readMaster(rows) {
    var md = new Map();
    (rows || []).forEach(function (r) {
      var c = str(r[0]); if (!c) return;
      var box = num(r[3]) || 1, bpp = num(r[4]);
      md.set(c, { code: c, desc: str(r[1]), client: str(r[2]), box: box, bpp: bpp,
                  full: num(r[5]) || box * bpp, kg: num(r[6]), sales: num(r[7]),
                  type: WH.parseType(r[9]) || 'EU' });
    });
    // weight class + sales class, per client, 33 / 34 / 33 by rank
    var byClient = new Map();
    md.forEach(function (m) {
      if (!byClient.has(m.client)) byClient.set(m.client, []);
      byClient.get(m.client).push(m);
    });
    byClient.forEach(function (list) {
      var n = list.length;
      var cut = function (i) { return i < n * 0.33 ? 'A' : i < n * 0.67 ? 'B' : 'C'; };
      list.slice().sort(function (a, b) { return b.kg - a.kg; }).forEach(function (m, i) { m.w = cut(i); });
      list.slice().sort(function (a, b) { return b.sales - a.sales; }).forEach(function (m, i) { m.s = cut(i); });
      list.forEach(function (m) { m.cat = m.w + m.s; });
    });
    return md;
  }

  /* rack → client: Racks sheet (A rack, B client) or Clients sheet (D = rack letters) */
  function readClients(clientRows, rackRows) {
    var names = new Map(), rackClient = {};
    (clientRows || []).forEach(function (r) {
      var id = str(r[0]); if (!id) return;
      names.set(id, str(r[1]));
      str(r[3]).toUpperCase().replace(/[^A-S]/g, '').split('').forEach(function (k) { rackClient[k] = id; });
    });
    (rackRows || []).forEach(function (r) {
      var k = str(r[0]).toUpperCase(), id = str(r[1]);
      if (RACKS.indexOf(k) !== -1 && id) rackClient[k] = id;
    });
    return { names: names, rackClient: rackClient };
  }
  function racksOf(client, rackClient) {
    return RACKS.filter(function (r) { return rackClient[r] === client; });
  }

  /* today's demand per product (Orders: F product, G quantity) */
  function readDemand(orderRows) {
    var d = new Map();
    (orderRows || []).forEach(function (r) {
      var p = str(r[5]); if (!p) return;
      d.set(p, (d.get(p) || 0) + num(r[6]));
    });
    return d;
  }

  /* ---------- the warehouse as a list of positions ---------- */
  // Stock: A location, B product, C pallet, D qty, E status, F pallet type, G reserved for, H received
  function build(stockRows, heights) {
    var locs = new Map(), list = [], outside = 0;
    RACKS.forEach(function (rack, ri) {
      var top = WH.maxLevel(rack, heights);
      for (var s = 0; s < SECTIONS; s++) for (var l = 0; l <= top; l++) POS.forEach(function (p, pi) {
        var code = rack + pad2(s) + l + p;
        var L = { code: code, rack: rack, ri: ri, sec: s, lvl: l, pos: p, pi: pi, key: rack + pad2(s),
                  product: '', pallet: '', qty: 0, ptype: null, st: null, resv: '', recv: '', auto: false };
        locs.set(code, L); list.push(L);
      });
    });
    (stockRows || []).forEach(function (r) {
      if (!r || !str(r[0])) return;
      var loc = WH.parseLoc(r[0]);
      var L = loc && locs.get(loc.code);
      if (!L) { outside++; return; }
      var prod = str(r[1]), pal = str(r[2]), q = num(r[3]);
      if (prod) L.product = prod;
      if (pal) L.pallet = pal;
      L.qty += q;
      L.st = WH.parseStatus(r[4]) || L.st;
      L.ptype = WH.parseType(r[5]) || L.ptype;
      if (str(r[6])) L.resv = str(r[6]);
      if (str(r[7])) L.recv = str(r[7]);
    });
    var W = { locs: locs, list: list, outside: outside, secs: new Map() };
    list.forEach(function (L) {
      if (!W.secs.has(L.key)) W.secs.set(L.key, []);
      W.secs.get(L.key).push(L);
    });
    W.secs.forEach(function (_, k) { refreshSection(W, k); });
    return W;
  }

  function occupied(L) { return !!(L.product || L.pallet || L.qty); }
  function isFree(L) { return !occupied(L) && !L.st && !L.auto; }
  function usable(L) { return occupied(L) && L.product && L.qty > 0 && !L.st; }   // not reserved / blocked

  function secType(W, key) {
    var t = 'none';
    W.secs.get(key).forEach(function (L) {
      if (L.ptype === 'BLOCK') t = 'BLOCK';
      else if (L.ptype === 'EU' && t === 'none') t = 'EU';
    });
    return t;
  }
  // block-pallet rule: in a BLOCK section, on every level C is blocked (or the first free of A, B, D)
  function refreshSection(W, key) {
    var ls = W.secs.get(key), type = secType(W, key);
    var byLvl = {};
    ls.forEach(function (L) { L.auto = false; (byLvl[L.lvl] = byLvl[L.lvl] || {})[L.pos] = L; });
    if (type !== 'BLOCK') return type;
    Object.keys(byLvl).forEach(function (lv) {
      var row = byLvl[lv];
      if (POS.some(function (p) { return row[p] && row[p].st === 'blocked'; })) return;
      var free = function (p) { return row[p] && !occupied(row[p]) && !row[p].st; };
      var pick = free('C') ? 'C' : ['A', 'B', 'D'].filter(free)[0];
      if (pick) row[pick].auto = true;
    });
    return type;
  }

  function empty(L) { L.product = ''; L.pallet = ''; L.qty = 0; L.ptype = null; L.resv = ''; L.recv = ''; if (L.st === 'reserved') L.st = null; }

  /* ---------- picking: take today's orders out of stock ----------
     floor (level 0) first, then the smallest pallets; returns freed locations */
  function pick(W, demand) {
    var freed = [], touched = new Set(), short = new Map();
    var byProd = new Map();
    W.list.forEach(function (L) {
      if (!L.product || L.qty <= 0 || L.st === 'blocked') return;
      if (!byProd.has(L.product)) byProd.set(L.product, []);
      byProd.get(L.product).push(L);
    });
    demand.forEach(function (need, p) {
      var ls = (byProd.get(p) || []).sort(function (a, b) { return (a.lvl === 0 ? 0 : 1) - (b.lvl === 0 ? 0 : 1) || a.qty - b.qty; });
      for (var i = 0; i < ls.length && need > 0; i++) {
        var L = ls[i], take = Math.min(L.qty, need);
        L.qty -= take; need -= take;
        if (L.qty <= 0) { empty(L); freed.push(L); touched.add(L.key); }
      }
      if (need > 0) short.set(p, need);
    });
    touched.forEach(function (k) { refreshSection(W, k); });
    return { freed: freed, short: short };
  }

  /* ---------- put-away suggestions for inbound pallets ----------
     Inbound: A PO, B client, C date, D ETA, E dock, F product, G qty */
  var I = function (c) { return CLS.indexOf(c); };
  function exitDist(sec) { return Math.min(sec, SECTIONS - 1 - sec); }

  function putAway(W, inboundRows, ctx) {
    var cfg = ctx.cfg, md = ctx.md, out = [], pallets = 0, placed = 0, unknown = 0;
    var levelOk = function (L) { return ctx.level == null || L.lvl === ctx.level; };
    (inboundRows || []).forEach(function (r) {
      var code = str(r[5]), q = num(r[6]), po = str(r[0]), client = str(r[1]);
      if (!code || q <= 0) return;
      var m = md.get(code);
      if (!m || !m.full) { unknown++; out.push({ po: po, client: client, product: code, qty: q, unknown: true }); return; }
      var n = Math.ceil(q / m.full), left = q, prevKey = null;
      var racks = ctx.racks || (client ? racksOf(client, ctx.rackClient) : null);
      if (racks && !racks.length) racks = null;
      var w = I(m.w), s = I(m.s);
      for (var k = 1; k <= n; k++) {
        var pq = Math.min(m.full, left); left -= pq; pallets++;
        var best = null, bestKey = null;
        for (var i = 0; i < W.list.length; i++) {
          var L = W.list[i];
          if (!isFree(L) || !levelOk(L) || (racks && racks.indexOf(L.rack) === -1)) continue;
          var t = W.secType ? W.secType.get(L.key) : secType(W, L.key);
          if (t !== 'none' && t !== m.type) continue;
          var lb = label(L, cfg);
          var key = [Math.abs(I(lb[0]) - w) + Math.abs(I(lb[1]) - s), L.key === prevKey ? 0 : 1, exitDist(L.sec), L.lvl === 0 ? 9 : L.lvl, L.ri, L.pi];   // floor = pick faces: last
          if (!bestKey || less(key, bestKey)) { best = L; bestKey = key; }
        }
        var row = { po: po, client: client, product: code, desc: m.desc, cat: m.cat, type: m.type, n: k, of: n, qty: pq };
        if (best) {
          var before = secType(W, best.key);
          best.product = code; best.qty = pq; best.ptype = m.type; best.planned = true; best.pallet = po + '/' + k;
          if (before === 'none') refreshSection(W, best.key);
          if (W.secType) W.secType.set(best.key, before === 'none' ? m.type : before);
          row.loc = best.code; row.label = label(best, cfg); row.exact = row.label === m.cat;
          prevKey = best.key; placed++;
        }
        out.push(row);
      }
    });
    return { rows: out, pallets: pallets, placed: placed, unplaced: pallets - placed, unknown: unknown };
  }
  function less(a, b) { for (var i = 0; i < a.length; i++) { if (a[i] !== b[i]) return a[i] < b[i]; } return false; }
  function cacheTypes(W) { W.secType = new Map(); W.secs.forEach(function (_, k) { W.secType.set(k, secType(W, k)); }); }

  /* ---------- merging ----------
     same product, whole boxes only, and only when the source location is
     emptied completely (27 + 15 > 33 → no merge). Floor sources only go
     to another floor location. Reserved and blocked locations are skipped. */
  function path(L) { return L.ri * 100000 + L.sec * 1000 + L.lvl * 10 + L.pi; }

  function merges(W, ctx) {
    var md = ctx.md, demand = ctx.demand, byProd = new Map(), moves = [];
    W.list.forEach(function (L) {
      if (!usable(L)) return;
      if (!byProd.has(L.product)) byProd.set(L.product, []);
      byProd.get(L.product).push(L);
    });
    byProd.forEach(function (ls, p) {
      var m = md.get(p);
      if (!m || !m.full || ls.length < 2) return;
      var cur = new Map(), gained = new Set(), gone = new Set();
      ls.forEach(function (L) { cur.set(L, L.qty); });
      ls.slice().sort(function (a, b) { return a.qty - b.qty || path(a) - path(b); }).forEach(function (src) {
        if (gone.has(src) || gained.has(src) || src.qty >= m.full) return;
        if (src.qty % m.box !== 0) return;                       // loose pieces: not moved
        var best = null;
        ls.forEach(function (t) {
          if (t === src || gone.has(t) || cur.get(t) + src.qty > m.full) return;
          if (src.lvl === 0 && t.lvl !== 0) return;                // never empty a pick face upwards
          if (!best) { best = t; return; }
          var a = [t.lvl === 0 ? 0 : 1, -cur.get(t), path(t)], b = [best.lvl === 0 ? 0 : 1, -cur.get(best), path(best)];
          if (less(a, b)) best = t;
        });
        if (!best) return;
        var before = cur.get(best), need = demand.get(p) || 0;
        moves.push({ product: p, desc: m.desc, client: m.client, from: src, to: best, qty: src.qty, boxes: src.qty / m.box,
                     toBefore: before, toAfter: before + src.qty, full: m.full,
                     prio: best.lvl === 0 && need > 0, demand: need, red: best.lvl === 0 && need > before });
        cur.set(best, before + src.qty); gained.add(best); gone.add(src);
      });
    });
    return moves;
  }

  /* ---------- replenishment: upper levels → floor ----------
     a floor location needs stock when it holds less than threshold × full pallet,
     or when today's orders need more than it holds (red, on top).
     Source: FIFO = oldest received pallet, otherwise the smallest quantity. */
  function replen(W, ctx) {
    var md = ctx.md, demand = ctx.demand, th = ctx.threshold, fifo = ctx.fifo;
    var faces = new Map(), uppers = new Map(), rows = [];
    W.list.forEach(function (L) {
      if (!usable(L)) return;
      var map = L.lvl === 0 ? faces : uppers;
      if (!map.has(L.product)) map.set(L.product, []);
      map.get(L.product).push(L);
    });
    var used = new Set();
    faces.forEach(function (fs, p) {
      var m = md.get(p);
      if (!m || !m.full) return;
      var need = demand.get(p) || 0;
      var floor = fs.reduce(function (s, L) { return s + L.qty; }, 0);
      fs.sort(function (a, b) { return a.qty - b.qty || path(a) - path(b); }).forEach(function (f, idx) {
        var low = f.qty < th * m.full;
        var red = need > f.qty && (idx === 0 || need > floor);
        if (!low && !red) return;
        var src = (uppers.get(p) || []).filter(function (u) { return !used.has(u); }).sort(function (a, b) {
          if (fifo) { var x = a.recv || '9999', y = b.recv || '9999'; if (x !== y) return x < y ? -1 : 1; }
          return a.qty - b.qty || path(a) - path(b);
        });
        var now = f.qty, goal = Math.min(m.full, Math.max(red ? need : 0, now + 1)), takes = [];
        for (var i = 0; i < src.length && now < goal && now < m.full; i++) {
          var u = src[i], room = m.full - now;
          var q = u.qty <= room ? u.qty : Math.floor(room / m.box) * m.box;
          if (q <= 0) continue;
          takes.push({ from: u, qty: q, boxes: Math.floor(q / m.box), whole: q === u.qty });
          used.add(u); now += q;
          if (!red) break;                                         // low stock: one pallet is enough
        }
        rows.push({ product: p, desc: m.desc, client: m.client, face: f, now: f.qty, full: m.full, pct: f.qty / m.full,
                    demand: need, prio: need > 0, red: red, takes: takes, after: now, noSource: !takes.length });
      });
    });
    return rows;
  }

  window.WSKAdv = {
    readSettings: readSettings, readMaster: readMaster, readClients: readClients, readDemand: readDemand,
    racksOf: racksOf, build: build, pick: pick, putAway: putAway, cacheTypes: cacheTypes,
    merges: merges, replen: replen, label: label, isFree: isFree, path: path, secType: secType
  };
})();
