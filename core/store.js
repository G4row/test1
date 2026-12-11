/* =====================================================================
   WSK Toolbox — data layer (the ONLY place that knows where data lives)
   ---------------------------------------------------------------------
   Today:  Excel adapter. The master Excel is read once at sign-in and kept
           in this browser (IndexedDB). "Save Excel" writes everything back.
   Later:  Laptop adapter (server.py + SQLite at home). Modules keep calling
           the same functions; only this file changes.

     WSKStore.hasSession()            -> true / false (sync)
     WSKStore.session()               -> {user, userId, since, device} | null
     WSKStore.loadXlsx()              -> Promise (loads lib/xlsx.full.min.js once)
     WSKStore.parseFile(file)         -> Promise<parsed>
     WSKStore.parseUrl(url, name)     -> Promise<parsed>
     WSKStore.signIn(name, parsed)    -> Promise<session>
     WSKStore.replaceAll(parsed)      -> Promise  (new Excel, same user)
     WSKStore.signOut()               -> Promise
     WSKStore.table(name)             -> Promise<{headers, rows}>
     WSKStore.addRow(name, row)       -> Promise<row>  (ID + CreatedBy/At filled in)
     WSKStore.setting(key, fallback)  -> Promise<value>
     WSKStore.saveExcel()             -> Promise<fileName>
     WSKStore.stats()                 -> Promise<{tables, extra, rows, source, storage}>
     WSKStore.mode() / setMode(m)     -> 'offline' | 'laptop' | 'server'
   ===================================================================== */
(function () {
  'use strict';

  var DB_NAME = 'wsk_toolbox';            // not 'wsk': the old /wsk/ pages share this origin
  var LS = { session: 'wskt_session', device: 'wskt_device', mode: 'wskt_mode' };
  var ME = document.currentScript;
  var XLSX_SRC = ME && ME.src ? ME.src.replace(/core\/store\.js(\?.*)?$/, 'lib/xlsx.full.min.js') : 'lib/xlsx.full.min.js';   // also from the module folders
  var S = window.WSK_SCHEMA;
  var SKIP = ['instructions', 'upute', 'schema'];   // rebuilt on every save

  /* ---------- helpers ---------- */
  function norm(s) {
    return String(s == null ? '' : s).toLowerCase().normalize('NFD')
      .replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
  }
  function pad(n, w) { return String(n).padStart(w || 2, '0'); }
  function nowStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* blocked */ } }

  var BY = {};
  S.tables.forEach(function (t) {
    BY[norm(t.name)] = t;
    (t.aliases || []).forEach(function (a) { BY[norm(a)] = t; });
  });
  function def(name) { return BY[norm(name)] || null; }
  function colNames(t) {
    var c = t.cols.map(function (x) { return x[0]; });
    if (t.audit) c = c.concat(['CreatedBy', 'CreatedAt']);
    return c;
  }
  function colTypes(t) {
    var m = {};
    t.cols.forEach(function (x) { m[x[0]] = x[1]; });
    if (t.audit) { m.CreatedBy = 'text'; m.CreatedAt = 'datetime'; }
    return m;
  }
  function colIndex(t) {               // normalized header -> column name (exact names win over aliases)
    var m = {};
    t.cols.forEach(function (x) { (x[5] || []).forEach(function (a) { m[norm(a)] = x[0]; }); });
    colNames(t).forEach(function (n) { m[norm(n)] = n; });
    return m;
  }

  /* ---------- device code (for IDs that never clash between phone and laptop) ---------- */
  function device() {
    var d = lsGet(LS.device);
    if (!d || !/^[A-Z0-9]{4}$/.test(d)) {
      var a = new Uint32Array(1);
      (window.crypto || window.msCrypto).getRandomValues(a);
      d = (a[0] % 1679616).toString(36).toUpperCase().padStart(4, '0');   // 36^4
      lsSet(LS.device, d);
    }
    return d;
  }
  function newId(prefix, rows, key) {
    var dev = device(), re = new RegExp('^' + prefix + '-' + dev + '-(\\d+)$'), max = 0;
    rows.forEach(function (r) { var m = re.exec(String(r[key] || '')); if (m) max = Math.max(max, +m[1]); });
    return prefix + '-' + dev + '-' + pad(max + 1, 4);
  }

  /* ---------- IndexedDB ---------- */
  var dbp = null;
  function db() {
    if (!dbp) dbp = new Promise(function (resolve, reject) {
      if (!('indexedDB' in window)) { reject(new Error('no_indexeddb')); return; }
      var r = indexedDB.open(DB_NAME, 1);
      r.onupgradeneeded = function () {
        var d = r.result;
        if (!d.objectStoreNames.contains('tables')) d.createObjectStore('tables');
        if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta');
      };
      r.onsuccess = function () {
        var d = r.result;
        d.onversionchange = function () { d.close(); dbp = null; };   // another tab cleans the cache
        resolve(d);
      };
      r.onerror = function () { dbp = null; reject(r.error); };
    });
    return dbp;
  }
  function run(store, mode, fn) {
    return db().then(function (d) {
      return new Promise(function (resolve, reject) {
        var tx = d.transaction(store, mode), out = fn(tx.objectStore(store));
        tx.oncomplete = function () { resolve(out && 'readyState' in out ? out.result : out); };
        tx.onerror = function () { reject(tx.error); };
        tx.onabort = function () { reject(tx.error || new Error('aborted')); };
      });
    });
  }
  function allTables() {
    return run('tables', 'readonly', function (st) { return st.getAll(); }).then(function (list) {
      var m = {};
      (list || []).forEach(function (t) { m[t.name] = t; });
      return m;
    });
  }
  function writeAll(tables, source) {
    return run('tables', 'readwrite', function (st) {
      st.clear();
      Object.keys(tables).forEach(function (k) { st.put(tables[k], k); });
    }).then(function () {
      return run('meta', 'readwrite', function (st) { st.put(source, 'source'); });
    });
  }
  function meta(key) { return run('meta', 'readonly', function (st) { return st.get(key); }); }

  /* ---------- reading Excel ---------- */
  var xlsxp = null;
  function loadXlsx() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    if (!xlsxp) xlsxp = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = XLSX_SRC;
      s.onload = function () { resolve(window.XLSX); };
      s.onerror = function () { xlsxp = null; reject(new Error('xlsx_missing')); };
      document.head.appendChild(s);
    });
    return xlsxp;
  }
  function cellVal(c) {
    if (!c || c.v == null || c.t === 'e' || c.t === 'z') return null;
    if (c.t === 'n' && c.z && XLSX.SSF.is_date(c.z)) {
      var p = XLSX.SSF.parse_date_code(c.v);
      var date = p.y + '-' + pad(p.m) + '-' + pad(p.d), time = pad(p.H) + ':' + pad(p.M);
      if (c.v < 1) return time;
      if (!p.H && !p.M && !p.S) return date;
      return date + ' ' + time + (p.S ? ':' + pad(p.S) : '');
    }
    if (c.t === 'd') {
      var d = c.v instanceof Date ? c.v : new Date(c.v);
      return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    }
    if (c.t === 'b') return c.v ? 'YES' : 'NO';
    if (typeof c.v === 'string' && c.v.trim() === '') return null;
    return c.v;
  }
  function toAoa(ws) {
    if (!ws || !ws['!ref']) return [];
    var r = XLSX.utils.decode_range(ws['!ref']), dense = ws['!data'], out = [];
    for (var R = 0; R <= r.e.r; R++) {
      var row = [], last = -1;
      for (var C = 0; C <= r.e.c; C++) {
        var cell = dense ? (dense[R] && dense[R][C]) : ws[XLSX.utils.encode_cell({ r: R, c: C })];
        var v = cellVal(cell);
        row.push(v);
        if (v !== null) last = C;
      }
      out.push(row.slice(0, last + 1));
    }
    while (out.length && !out[out.length - 1].length) out.pop();
    return out;
  }
  function toTable(t, aoa) {
    var headers = colNames(t), rows = [];
    var hi = aoa.findIndex(function (r) { return r.length > 0; });
    if (hi < 0) return { name: t.name, kind: 'table', headers: headers, rows: rows };
    var idx = colIndex(t);
    var map = aoa[hi].map(function (h) {
      if (h == null || String(h).trim() === '') return null;
      var hit = idx[norm(h)];
      if (hit) return hit;
      var name = String(h).trim();               // unknown column: keep it
      if (headers.indexOf(name) < 0) headers.push(name);
      return name;
    });
    for (var i = hi + 1; i < aoa.length; i++) {
      var r = aoa[i], o = {}, any = false;
      if (!r.length) continue;
      map.forEach(function (k, j) {
        if (!k) return;
        var v = r[j] === undefined ? null : r[j];
        if (v !== null) any = true;
        o[k] = v;
      });
      if (any) rows.push(o);
    }
    fillKeys(t, rows);
    return { name: t.name, kind: 'table', headers: headers, rows: rows };
  }
  function empty(v) { return v == null || v === ''; }
  function fillKeys(t, rows) {                   // every row needs an ID (later it becomes the database key)
    if (!t.key) return;
    var missing = rows.filter(function (r) { return empty(r[t.key]); });
    if (t.keyFrom) missing.forEach(function (r) {
      var parts = t.keyFrom.map(function (k) { return r[k]; });
      if (!parts.some(empty)) r[t.key] = parts.join('-');
    });
    missing = missing.filter(function (r) { return empty(r[t.key]); });
    if (!missing.length || !t.prefix) return;
    var dev = device(), re = new RegExp('^' + t.prefix + '-' + dev + '-(\\d+)$'), max = 0;
    rows.forEach(function (r) { var m = re.exec(String(r[t.key] || '')); if (m) max = Math.max(max, +m[1]); });
    missing.forEach(function (r) { r[t.key] = t.prefix + '-' + dev + '-' + pad(++max, 4); });
  }
  function parseBuffer(buf, fileName, size) {
    return loadXlsx().then(function () {
      var wb = XLSX.read(buf, { type: 'array', cellNF: true, cellDates: false });
      var out = { fileName: fileName, size: size, tables: {}, found: 0, extra: 0, rows: 0 };
      wb.SheetNames.forEach(function (sn) {
        var key = norm(sn);
        if (SKIP.indexOf(key) > -1) return;
        var aoa = toAoa(wb.Sheets[sn]), t = BY[key];
        if (t && out.tables[t.name]) t = null;                 // same table twice: keep the 2nd as an extra sheet
        if (t && t.grid) { out.tables[t.name] = { name: t.name, kind: 'grid', aoa: aoa }; out.found++; return; }
        if (t) {
          var tb = toTable(t, aoa);
          out.tables[t.name] = tb; out.found++; out.rows += tb.rows.length;
          return;
        }
        out.tables[sn] = { name: sn, kind: 'extra', aoa: aoa }; out.extra++;
      });
      return out;
    });
  }
  function parseFile(file) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(new Uint8Array(fr.result)); };
      fr.onerror = function () { reject(fr.error); };
      fr.readAsArrayBuffer(file);
    }).then(function (buf) { return parseBuffer(buf, file.name, file.size); });
  }
  function parseUrl(url, fileName) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error('http_' + r.status);
      return r.arrayBuffer();
    }).then(function (ab) { return parseBuffer(new Uint8Array(ab), fileName, ab.byteLength); });
  }

  /* ---------- writing Excel ---------- */
  function serial(s, type) {           // 'YYYY-MM-DD' / 'HH:MM' / 'YYYY-MM-DD HH:MM' -> Excel serial (no time zone shifts)
    var m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(s), t = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(s);
    if (m) {
      var v = Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5 + 25569;
      if (m[4]) v += (+m[4] * 3600 + +m[5] * 60 + +(m[6] || 0)) / 86400;
      return { t: 'n', v: v, z: m[6] ? 'yyyy-mm-dd hh:mm:ss' : m[4] || type === 'datetime' ? 'yyyy-mm-dd hh:mm' : 'yyyy-mm-dd' };
    }
    if (t) return { t: 'n', v: (+t[1] * 60 + +t[2]) / 1440, z: 'hh:mm' };
    return s;
  }
  function outVal(v, type) {
    if (v == null) return null;
    if ((type === 'date' || type === 'time' || type === 'datetime') && typeof v === 'string') return serial(v, type);
    return v;
  }
  function addSheet(wb, name, aoa, widths, filter) {
    var ws = XLSX.utils.aoa_to_sheet(aoa.length ? aoa : [[]]);
    if (widths) ws['!cols'] = widths.map(function (w) { return { wch: w }; });
    if (filter && aoa.length && aoa[0].length) {
      ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: aoa.length - 1, c: aoa[0].length - 1 } }) };
    }
    var n = name.slice(0, 31), k = 2;
    while (wb.SheetNames.indexOf(n) > -1) n = name.slice(0, 28) + '_' + (k++);
    XLSX.utils.book_append_sheet(wb, ws, n);
  }
  function schemaAoa() {
    var a = [['Table', 'Column', 'Type', 'Required', 'References', 'Description', 'Modules']];
    S.tables.forEach(function (t) {
      if (t.grid) { a.push([t.name, '(grid)', 'grid', '', '', t.desc, t.modules.join(', ')]); return; }
      t.cols.forEach(function (c) { a.push([t.name, c[0], c[1], c[2] ? 'YES' : '', c[3], c[4], t.modules.join(', ')]); });
      if (t.audit) {
        a.push([t.name, 'CreatedBy', 'text', '', 'Users.UserID', 'Who made the row (filled in by the app)', t.modules.join(', ')]);
        a.push([t.name, 'CreatedAt', 'datetime', '', '', 'When the row was made (filled in by the app)', t.modules.join(', ')]);
      }
    });
    return a;
  }
  function buildWorkbook(all) {
    var wb = XLSX.utils.book_new();
    addSheet(wb, 'Instructions', S.instructions.map(function (l) { return [l]; }), [120]);
    addSheet(wb, '_Schema', schemaAoa(), [14, 16, 9, 9, 24, 70, 16], true);
    S.tables.forEach(function (t) {
      var tb = all[t.name];
      if (t.grid) { addSheet(wb, t.name, tb && tb.aoa ? tb.aoa : [], null); return; }
      var headers = tb && tb.headers ? tb.headers : colNames(t), rows = tb && tb.rows ? tb.rows : [], types = colTypes(t);
      var aoa = [headers].concat(rows.map(function (r) { return headers.map(function (h) { return outVal(r[h], types[h]); }); }));
      var widths = headers.map(function (h) {
        var w = String(h).length;
        for (var i = 0; i < Math.min(rows.length, 200); i++) w = Math.max(w, String(rows[i][h] == null ? '' : rows[i][h]).length);
        return Math.min(Math.max(w + 2, 8), 40);
      });
      addSheet(wb, t.name, aoa, widths, true);
    });
    Object.keys(all).forEach(function (k) { if (all[k].kind === 'extra') addSheet(wb, k, all[k].aoa || [], null); });
    return wb;
  }
  function stamp() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + '_' + pad(d.getHours()) + pad(d.getMinutes());
  }

  /* ---------- session ---------- */
  function session() {
    try { var s = JSON.parse(lsGet(LS.session) || 'null'); return s && s.user ? s : null; } catch (e) { return null; }
  }
  function ensureUser(tables, name) {
    var t = BY.users;
    var tb = tables.Users || (tables.Users = { name: 'Users', kind: 'table', headers: colNames(t), rows: [] });
    var hit = tb.rows.find(function (r) { return norm(r.Name) === norm(name); });
    if (hit) {
      if (!hit.UserID) hit.UserID = newId('USR', tb.rows, 'UserID');
      return hit.UserID;
    }
    var row = { UserID: newId('USR', tb.rows, 'UserID'), Name: name, Role: null, PickerNo: null, Active: 'YES', CreatedAt: nowStr() };
    tb.rows.push(row);
    return row.UserID;
  }
  function source(parsed) {
    return parsed && parsed.fileName
      ? { fileName: parsed.fileName, size: parsed.size || 0, loadedAt: new Date().toISOString() }
      : { fileName: null, size: 0, loadedAt: new Date().toISOString() };
  }
  function persist() {
    if (navigator.storage && navigator.storage.persist) return navigator.storage.persist().catch(function () { return false; });
    return Promise.resolve(false);
  }

  function signIn(name, parsed) {
    name = String(name || '').trim();
    var tables = parsed ? parsed.tables : {};
    var userId = ensureUser(tables, name);
    return writeAll(tables, source(parsed)).then(function () {
      var s = { v: 1, user: name, userId: userId, since: new Date().toISOString(), device: device() };
      lsSet(LS.session, JSON.stringify(s));
      return window.WSKApps ? WSKApps.hydrate(tables, s, parsed && parsed.fileName) : null;     // hand the data to WSK, Sector check, rep2, Warehouse finder, Budget
    }).then(function () { return persist(); }).then(function () { return session(); });
  }
  function replaceAll(parsed) {
    var s = session();
    var tables = parsed.tables;
    var userId = ensureUser(tables, s ? s.user : 'user');
    return writeAll(tables, source(parsed)).then(function () {
      if (s && s.userId !== userId) { s.userId = userId; lsSet(LS.session, JSON.stringify(s)); }
      return window.WSKApps ? WSKApps.hydrate(tables, session(), parsed.fileName) : null;
    });
  }
  function signOut() {
    return run('tables', 'readwrite', function (st) { st.clear(); })
      .then(function () { return run('meta', 'readwrite', function (st) { st.clear(); }); })
      .then(function () { lsSet(LS.session, null); return window.WSKApps ? WSKApps.clear() : null; });
  }

  /* ---------- [CLEAN CACHE]: everything the toolbox stored on this device ----------
     keys starting with 'wskt' (sign-in, language, the modules' copies), its two databases and
     its offline cache. The standalone apps on the same site (/wsk, /rep2, …) are not touched. */
  function close() {
    var p = dbp; dbp = null;
    return p ? p.then(function (d) { d.close(); }, function () {}) : Promise.resolve();
  }
  function dropDb(name) {
    return new Promise(function (resolve) {
      var done = false, fin = function () { if (!done) { done = true; resolve(); } };
      try { var r = indexedDB.deleteDatabase(name); r.onsuccess = r.onerror = fin; r.onblocked = function () { setTimeout(fin, 1500); }; }
      catch (e) { fin(); }
    });
  }
  function wipe() {
    [function () { return window.localStorage; }, function () { return window.sessionStorage; }].forEach(function (get) {
      try {
        var st = get(), keys = [];
        for (var i = 0; i < st.length; i++) keys.push(st.key(i));
        keys.forEach(function (k) { if (/^wskt/.test(k)) st.removeItem(k); });
      } catch (e) { /* blocked */ }
    });
    if (bc) try { bc.postMessage({ wipe: true, at: Date.now() }); } catch (e) { /* ignore */ }
    return close()
      .then(function () { return 'indexedDB' in window ? Promise.all([dropDb(DB_NAME), dropDb('wskt_wsk')]) : null; })
      .then(function () {
        if (!window.caches) return null;
        return caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return /^wsk-toolbox/.test(k); }).map(function (k) { return caches.delete(k); })); });
      })
      .catch(function () { /* best effort */ });
  }

  /* ---------- tables ---------- */
  function table(name) {
    var t = def(name);
    return run('tables', 'readonly', function (st) { return st.get(t ? t.name : name); }).then(function (tb) {
      if (tb) return tb;
      return t ? { name: t.name, kind: t.grid ? 'grid' : 'table', headers: colNames(t), rows: [], aoa: [] } : null;
    });
  }
  /* other tabs / modules hear about every change (demo: picker in one tab, reach in another) */
  var bc = null;
  try { bc = new BroadcastChannel('wsk_toolbox'); } catch (e) { /* old browser: no live updates between tabs */ }
  var listeners = [];
  if (bc) bc.onmessage = function (e) { listeners.forEach(function (f) { f(e.data || {}); }); };
  function changed(name) { if (bc) bc.postMessage({ table: name, at: Date.now() }); }
  function onChange(fn) { listeners.push(fn); }

  function putTable(tb) {
    return run('tables', 'readwrite', function (st) { st.put(tb, tb.name); }).then(function () { changed(tb.name); });
  }
  function tables(names) {
    return Promise.all(names.map(table)).then(function (list) {
      var m = {};
      names.forEach(function (n, i) { m[n] = list[i]; });
      return m;
    });
  }
  function prepare(t, tb, row) {
    var r = Object.assign({}, row), s = session();
    if (!r[t.key] && t.prefix) r[t.key] = newId(t.prefix, tb.rows, t.key);
    if (t.audit) { r.CreatedBy = r.CreatedBy || (s && s.userId) || null; r.CreatedAt = r.CreatedAt || nowStr(); }
    colNames(t).forEach(function (c) { if (tb.headers.indexOf(c) < 0) tb.headers.push(c); });
    return r;
  }
  function addRows(name, rows) {
    var t = def(name);
    if (!t || t.grid) return Promise.reject(new Error('unknown_table'));
    return table(t.name).then(function (tb) {
      var out = rows.map(function (row) { var r = prepare(t, tb, row); tb.rows.push(r); return r; });
      return putTable(tb).then(function () { return out; });
    });
  }
  function addRow(name, row) { return addRows(name, [row]).then(function (r) { return r[0]; }); }
  function updateRow(name, id, patch) {
    var t = def(name);
    return table(t.name).then(function (tb) {
      var r = tb.rows.find(function (x) { return x[t.key] === id; });
      if (!r) return null;
      Object.assign(r, typeof patch === 'function' ? patch(r) || {} : patch);
      return putTable(tb).then(function () { return r; });
    });
  }
  function deleteRow(name, id) {
    var t = def(name);
    return table(t.name).then(function (tb) {
      var n = tb.rows.length;
      tb.rows = tb.rows.filter(function (x) { return x[t.key] !== id; });
      return n === tb.rows.length ? false : putTable(tb).then(function () { return true; });
    });
  }
  function replaceRows(name, rows) {
    var t = def(name);
    return table(t.name).then(function (tb) {
      tb.rows = rows;
      colNames(t).forEach(function (c) { if (tb.headers.indexOf(c) < 0) tb.headers.push(c); });
      return putTable(tb);
    });
  }
  function putGrid(name, aoa) { return putTable({ name: name, kind: 'grid', aoa: aoa }); }
  function setting(key, fallback) {
    return table('Settings').then(function (tb) {
      var r = tb.rows.find(function (x) { return norm(x.Setting || x.Key) === norm(key); });
      return r && r.Value != null && r.Value !== '' ? r.Value : fallback;
    });
  }
  function saveExcel() {
    return Promise.all([loadXlsx(), allTables()]).then(function (res) {
      var wb = buildWorkbook(res[1]), name = 'WSK_master_' + stamp() + '.xlsx';
      XLSX.writeFile(wb, name, { compression: true });
      return name;
    });
  }
  function stats() {
    return Promise.all([allTables(), meta('source'), storage()]).then(function (res) {
      var all = res[0], list = [], extra = [], rows = 0;
      S.tables.forEach(function (t) {
        var tb = all[t.name], n = tb ? (tb.rows ? tb.rows.length : (tb.aoa || []).length) : 0;
        if (!t.grid) rows += n;
        list.push({ name: t.name, modules: t.modules, rows: n, present: !!tb, grid: !!t.grid });
      });
      Object.keys(all).forEach(function (k) { if (all[k].kind === 'extra') extra.push({ name: k, rows: (all[k].aoa || []).length }); });
      return { tables: list, extra: extra, rows: rows, source: res[1] || null, storage: res[2] };
    });
  }
  function storage() {
    var est = navigator.storage && navigator.storage.estimate ? navigator.storage.estimate() : Promise.resolve(null);
    var per = navigator.storage && navigator.storage.persisted ? navigator.storage.persisted() : Promise.resolve(false);
    return Promise.all([est.catch(function () { return null; }), per.catch(function () { return false; })])
      .then(function (r) { return { usage: r[0] ? r[0].usage : null, quota: r[0] ? r[0].quota : null, persisted: !!r[1] }; });
  }

  /* ---------- mode (laptop icon) ---------- */
  function isServerHost() {
    var h = location.hostname;
    return h === 'localhost' || h === '127.0.0.1' || /^(10|192\.168)\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h);
  }
  function mode() {
    var m = lsGet(LS.mode);
    return m === 'laptop' || m === 'server' ? m : 'offline';
  }
  function setMode(m) { lsSet(LS.mode, m === 'offline' ? null : m); }

  window.WSKStore = {
    adapter: 'excel',
    schema: S,
    def: def,
    norm: norm,
    device: device,
    hasSession: function () { return !!session(); },
    session: session,
    loadXlsx: loadXlsx,
    parseFile: parseFile,
    parseUrl: parseUrl,
    signIn: signIn,
    replaceAll: replaceAll,
    signOut: signOut,
    wipe: wipe,
    table: table,
    tables: tables,
    allTables: allTables,
    addRow: addRow,
    addRows: addRows,
    updateRow: updateRow,
    deleteRow: deleteRow,
    replaceRows: replaceRows,
    putGrid: putGrid,
    onChange: onChange,
    nowStr: nowStr,
    setting: setting,
    saveExcel: saveExcel,
    stats: stats,
    persist: persist,
    mode: mode,
    setMode: setMode,
    isServerHost: isServerHost
  };
})();
