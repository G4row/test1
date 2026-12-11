/* =====================================================================
   WSK Toolbox — hand-over between the master Excel and the original apps
   ---------------------------------------------------------------------
   The modules are the original apps (WSK, Sector check, rep2, g4r2o0w,
   Budget), each with its own storage key. This file
     hydrate(tables, session) master Excel  -> the apps (at sign-in / new Excel)
     mirror(app)              the app's data -> master Excel (on every save)
     clear()                  sign-out: the apps forget everything
   ===================================================================== */
(function () {
  'use strict';
  var K = {
    sector: 'wskt_sector_v1', rep2: 'wskt_rep2_data_v1', rep2Lang: 'wskt_rep2_lang_v1', g4: 'wskt_g4_',
    budget: 'wskt_budget_v1', route: 'wskt_route_v1', route2: 'wskt_route2_v1', routePlan: 'wskt_route_plan', heat: 'wskt_heat_v1', wskDb: 'wskt_wsk', wskUser: 'wsktUser', wskLang: 'wskt_wsk_lang', flag: 'wskt_hydrated'
  };
  var WSK_SHEETS = ['Settings', 'Clients', 'Racks', 'MasterData', 'Stock', 'Inbound', 'Orders', 'Outbound'];
  var FIN = { DONE: 1, PARTIAL: 1, NOTDONE: 1, FULL: 1 };
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var LANGS = { wsk: ['en', 'nl', 'hr'], sector: ['en', 'nl', 'hr'], budget: ['en', 'nl', 'hr'], rep2: ['nl', 'en', 'pt', 'pl', 'hr'], g4: ['hr', 'en', 'nl', 'es', 'pl', 'fr', 'zh', 'ja'], route: ['hr', 'en', 'nl', 'pl', 'pt', 'et', 'es', 'it'], heat: ['en', 'nl', 'hr'] };

  /* ---------- small helpers ---------- */
  function pad(n) { return String(n).padStart(2, '0'); }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function str(ms, secs) {
    if (ms == null || isNaN(ms)) return null;
    var d = new Date(ms);
    return ymd(d) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + (secs ? ':' + pad(d.getSeconds()) : '');
  }
  function ms(s) {
    if (typeof s === 'number') return s;
    var m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(s || '');
    return m ? new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)).getTime() : null;
  }
  function shiftDay(d) { return ymd(new Date(d.getTime() - 16 * 3600000)); }     // the 16:00 shift keeps its date after midnight
  function isoWeek(d) {
    var x = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())), day = x.getUTCDay() || 7;
    x.setUTCDate(x.getUTCDate() + 4 - day);
    var y0 = new Date(Date.UTC(x.getUTCFullYear(), 0, 1));
    return x.getUTCFullYear() + '-W' + pad(Math.ceil(((x - y0) / 864e5 + 1) / 7));
  }
  function norm(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, ''); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsJson(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function lsSet(k, v) {
    try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch (e) { /* full or blocked */ }
  }
  function rows(t, name) { return t[name] && t[name].rows ? t[name].rows : []; }
  function lang(app) { var l = lsGet('wskt_lang') || 'en'; return LANGS[app].indexOf(l) > -1 ? l : 'en'; }   // the sign-in language, or English where the app does not have it
  function copy(o) { return Object.assign({}, o); }

  /* ---------- users: names in the apps <-> UserID in the Excel ---------- */
  function users(t) {
    var list = rows(t, 'Users').slice(), byId = {}, byName = {}, dev = window.WSKStore ? WSKStore.device() : 'X', n = 0;
    list.forEach(function (u) { byId[u.UserID] = u.Name; byName[norm(u.Name)] = u.UserID; });
    return {
      list: list, name: function (id) { return byId[id] || id || ''; },
      id: function (name) {
        if (!name) return null;
        var k = norm(name);
        if (byName[k]) return byName[k];
        var id;
        do { id = 'USR-' + dev + '-A' + pad(++n); } while (byId[id]);
        list.push({ UserID: id, Name: name, Role: null, PickerNo: null, Active: 'YES', CreatedAt: str(Date.now()) });
        byId[id] = name; byName[k] = id;
        return id;
      }
    };
  }

  /* ---------- AppData: long text split into parts ---------- */
  var PART = 30000;   // an Excel cell holds 32 767 characters
  function appGet(t, app, key) {
    var parts = rows(t, 'AppData').filter(function (r) { return r.App === app && r.Key === key; })
      .sort(function (a, b) { return (+a.Part || 0) - (+b.Part || 0); });
    return parts.length ? parts.map(function (r) { return r.Value || ''; }).join('') : null;
  }
  function appSet(list, app, key, text) {
    var out = list.filter(function (r) { return !(r.App === app && r.Key === key); });
    if (text) for (var i = 0, p = 1; i < text.length; i += PART, p++) out.push({ App: app, Key: key, Part: p, Value: text.slice(i, i + PART) });
    return out;
  }

  /* ---------- WSK: its session lives in IndexedDB ---------- */
  function wskPut(value) {
    return new Promise(function (res) {
      if (!('indexedDB' in window)) { res(); return; }
      var r = indexedDB.open(K.wskDb, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('kv'); };
      r.onsuccess = function () {
        var db = r.result, tx = db.transaction('kv', 'readwrite'), st = tx.objectStore('kv');
        if (value) st.put(value, 'session'); else st.clear();
        tx.oncomplete = function () { db.close(); res(); };
        tx.onerror = function () { db.close(); res(); };
      };
      r.onerror = function () { res(); };
    });
  }
  function wskSession(t, user, fileName) {
    var sheets = {};
    WSK_SHEETS.forEach(function (n) {
      var tb = t[n];
      if (!tb || !tb.headers || !tb.rows) return;
      var h = tb.headers;
      sheets[n] = [h.slice()].concat(tb.rows.map(function (r) { return h.map(function (c) { return r[c] == null ? null : r[c]; }); }));
    });
    return { user: user, fileName: fileName || 'WSK master', loadedAt: new Date().toISOString(), sheets: sheets };
  }

  /* ---------- Sector check (Training) ----------
     app row { id, loc, day, date, st, by, start, end, bulk, pick, colli, fit, safe, full }  <->  Tasks (Origin SECTOR / LOG)
     bulk / pick = 'D14', 'D14-2' (sector + block of the floor plan) or '' (Tasks Bulk / Picking), colli = number or null (Colli), fit / safe = 'yes' / 'no' / null (SysFit / Safety),
     full = true when the whole pallet went to picking (Full = 'yes'), note = free text from the task's [EDIT] (Note)
     date = shift date (a shift starts at 16:00), start/end = ms or null (old rows without times)
     Target and Time (125 tasks in 7 h) live in Settings: TrainingTarget, TrainingHours; Colli target (10 per location): TrainingColliTarget */
  function sectorOwned(r) { return (r.Origin === 'SECTOR' || r.Origin === 'LOG') && FIN[r.Status]; }
  function isoDate(v) { var m = /^(\d{4}-\d{2}-\d{2})/.exec(v == null ? '' : String(v)); return m ? m[1] : ''; }
  function toSector(r) {
    var by = r.PickerNo ? String(r.PickerNo) : (r.Source === 'Picker' ? 'Picker' : 'System');
    var date = isoDate(r.ShiftDay);
    var day = r.Day || (date ? DAYS[new Date(ms(date)).getDay()] : '');
    return { id: r.TaskID, loc: r.LocationID || ((r.RackID || 'D00') + '-000-00'), day: day, date: date,
      st: r.Status === 'PARTIAL' ? 'part' : r.Status === 'NOTDONE' ? 'no' : 'done', by: by, start: ms(r.Start), end: ms(r.End),
      bulk: secCode(r.Bulk), pick: secCode(r.Picking), colli: colliNum(r.Colli), fit: yesNo(r.SysFit), safe: yesNo(r.Safety), full: yesNo(r.Full) === 'yes',
      note: r.Note != null ? String(r.Note).slice(0, 500) : '' };
  }
  function secCode(v) { var m = /^D?(\d{1,2})(?:-(\d{1,2}))?$/.exec(String(v == null ? '' : v).toUpperCase().replace(/\s+/g, '')); return m ? 'D' + (m[1].length < 2 ? '0' : '') + m[1] + (m[2] != null ? '-' + (+m[2]) : '') : ''; }
  function colliNum(v) { if (v == null || v === '') return null; var n = Math.round(Number(v)); return isFinite(n) && n >= 0 ? n : null; }
  function yesNo(v) {
    if (v === true || v === 1) return 'yes';
    if (v === false || v === 0) return 'no';
    var k = norm(v);
    return ['yes', 'y', 'ja', 'da', 'ok', 'true'].indexOf(k) > -1 ? 'yes' : ['no', 'n', 'nee', 'ne', 'false', 'x'].indexOf(k) > -1 ? 'no' : null;
  }
  function fromSector(state, t, sess) {
    var all = rows(t, 'Tasks'), old = {}, now = new Date();
    all.forEach(function (r) { old[r.TaskID] = r; });
    var mapped = (state && state.rows || []).map(function (x) {
      var o = old[x.id] ? copy(old[x.id]) : { TaskID: x.id, Origin: 'SECTOR', Type: 'REPL', UserID: sess && sess.userId };
      var place = /-000-00$/.test(x.loc), when = x.start != null ? new Date(x.start) : now;
      if (x.date) { o.ShiftDay = x.date; o.Week = isoWeek(new Date(ms(x.date))); }
      else if (!old[x.id]) { o.ShiftDay = shiftDay(when); o.Week = isoWeek(when); }
      o.RackID = String(x.loc).slice(0, 3);
      o.LocationID = place ? null : x.loc;
      o.Day = x.day || o.Day || null;
      o.Status = x.st === 'part' ? 'PARTIAL' : x.st === 'no' ? 'NOTDONE' : (o.Status === 'FULL' ? 'FULL' : 'DONE');
      if (x.by === 'System') { o.Source = 'System'; o.PickerNo = null; }
      else if (x.by === 'Picker') { o.Source = 'Picker'; o.PickerNo = null; }
      else { o.Source = 'Picker'; o.PickerNo = x.by; }
      o.Start = x.start != null ? str(x.start, true) : (old[x.id] ? o.Start : null);
      o.End = x.end != null ? str(x.end, true) : (old[x.id] ? o.End : null);
      o.Bulk = x.bulk || null;
      o.Picking = x.pick || null;
      o.Colli = x.colli != null ? x.colli : null;
      o.SysFit = x.fit === 'yes' || x.fit === 'no' ? x.fit : null;
      o.Safety = x.safe === 'yes' || x.safe === 'no' ? x.safe : null;
      o.Full = x.full ? 'yes' : null;
      o.Note = x.note ? String(x.note) : null;
      return o;
    });
    var out = { Tasks: all.filter(function (r) { return !sectorOwned(r); }).concat(mapped) };
    var cfg = state && state.cfg, set = rows(t, 'Settings');
    if (cfg && cfg.tgt > 0 && cfg.hrs > 0) {
      var colli = cfg.colli > 0 ? cfg.colli : 10;
      if (setting(t, 'TrainingTarget') !== String(cfg.tgt) || setting(t, 'TrainingHours') !== String(cfg.hrs) || setting(t, 'TrainingColliTarget') !== String(colli)) {
        out.Settings = putSetting(putSetting(putSetting(set, 'TrainingTarget', cfg.tgt, 'Training (Sector check): target tasks per shift'),
          'TrainingHours', cfg.hrs, 'Training (Sector check): hours of work on these tasks per shift'),
          'TrainingColliTarget', colli, 'Training (Sector check): target colli (boxes) per location');
      }
    }
    return out;
  }
  function setting(t, key) {
    var r = rows(t, 'Settings').find(function (x) { return norm(x.Setting || x.Key) === norm(key); });
    return r && r.Value != null && r.Value !== '' ? String(r.Value) : null;
  }
  function putSetting(list, key, value, desc) {
    var hit = false, out = list.map(function (r) {
      if (norm(r.Setting || r.Key) !== norm(key)) return r;
      hit = true; var c = copy(r); c.Value = value; return c;
    });
    if (!hit) out.push({ Setting: key, Value: value, Description: desc });
    return out;
  }
  /* Forklift routes: measures in metres ↔ Settings.
     [1] WSK model A–S (route/index.html): RouteSectionM, RouteAislePitchM, RouteCorridorM
     [2] halls 1–3 (route/plan2.html):     Route2BlockM, Route2AislePitchM, Route2CorridorM
     AppData: route/state ([1]), route/state2 ([2]), route/plan (the last one chosen: 1 or 2) */
  var ROUTE_GEO = [['bay', 'RouteSectionM', 2.7, 'Forklift routes: length of one section along the aisle, in metres'],
    ['pitch', 'RouteAislePitchM', 5.4, 'Forklift routes: distance between the middles of two neighbouring aisles, in metres'],
    ['corr', 'RouteCorridorM', 2.0, 'Forklift routes: from the last section to the middle of the front / middle / back corridor, in metres']];
  var ROUTE2_GEO = [['block', 'Route2BlockM', 3, 'Forklift routes [2] (halls 1–3): one block of 10 positions (-0x-) along the aisle, in metres'],
    ['pitch', 'Route2AislePitchM', 5.4, 'Forklift routes [2] (halls 1–3): distance between the middles of two neighbouring aisles, in metres'],
    ['corr', 'Route2CorridorM', 2.0, 'Forklift routes [2] (halls 1–3): from the last block to the middle of a corridor or the passage, in metres']];
  function geoNum(v) { var n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return n > 0 && n < 100 ? n : null; }
  function routeGeo(t, prev, spec) {
    var g = {};
    (spec || ROUTE_GEO).forEach(function (d) { g[d[0]] = geoNum(setting(t, d[1])) || (prev && geoNum(prev[d[0]])) || d[2]; });
    return g;
  }
  function fromRoute(t) {
    var ad = rows(t, 'AppData'), st = rows(t, 'Settings'), changed = false, plan = lsGet(K.routePlan);
    ad = appSet(ad, 'route', 'state', lsGet(K.route));
    ad = appSet(ad, 'route', 'state2', lsGet(K.route2));
    ad = appSet(ad, 'route', 'plan', plan === '1' || plan === '2' ? plan : null);
    [[lsJson(K.route), ROUTE_GEO], [lsJson(K.route2), ROUTE2_GEO]].forEach(function (x) {
      var g = x[0] && x[0].geo, spec = x[1];
      if (g && spec.every(function (d) { return geoNum(g[d[0]]); }) &&
          spec.some(function (d) { return geoNum(setting(t, d[1])) !== geoNum(g[d[0]]); })) {
        st = spec.reduce(function (list, d) { return putSetting(list, d[1], geoNum(g[d[0]]), d[3]); }, st);
        changed = true;
      }
    });
    return changed ? { AppData: ad, Settings: st } : { AppData: ad };
  }
  /* Heat map: AppData heat/state. With the Training as source only the view goes in (the tasks are in Tasks already) */
  function fromHeat(t) {
    var s = lsJson(K.heat);
    if (s && s.data && s.data.src === 'browser') { s = copy(s); s.data = { src: 'browser', at: s.data.at, recs: [] }; }
    return { AppData: appSet(rows(t, 'AppData'), 'heat', 'state', s ? JSON.stringify(s) : null) };
  }
  function sectorCfg(t, prev) {
    var a = parseFloat(setting(t, 'TrainingTarget')), b = parseFloat(setting(t, 'TrainingHours')), c = parseFloat(setting(t, 'TrainingColliTarget'));
    var colli = c > 0 ? Math.round(c) : (prev && prev.colli > 0 ? prev.colli : 10);
    if (a > 0 && b > 0) return { tgt: Math.round(a), hrs: b, colli: colli };
    return prev && prev.tgt > 0 && prev.hrs > 0 ? { tgt: prev.tgt, hrs: prev.hrs, colli: colli } : { tgt: 125, hrs: 7, colli: colli };
  }

  /* ---------- rep2 (Communication) ---------- */
  function noteText(n) {
    if (n.text) return n.text;
    var I = window.WSK_I18N, l = lsJson(K.rep2Lang) || 'en';
    return n.key && I ? ((I[l] && I[l][n.key]) || (I.en && I.en[n.key]) || n.key) : (n.key || '');
  }
  function toRep2(t) {
    var u = users(t);
    var tasks = rows(t, 'Tasks').filter(function (r) { return r.Origin === 'COMMS'; }).map(function (r) {
      var posted = ms(r.Posted) || ms(r.CreatedAt) || Date.now();
      return { id: r.TaskID, loc: r.LocationID || ((r.RackID || 'D00') + '-000-00'), picker: r.PickerNo || u.name(r.RequestedBy), posted: posted,
        status: r.Status === 'WAITING' ? 'waiting' : r.Status === 'PROGRESS' ? 'progress' : 'done',
        changed: ms(r.End) || ms(r.Start) || posted, replenisher: r.UserID ? u.name(r.UserID) : null,
        accepted: ms(r.Start), done: ms(r.End), resets: +r.Resets || 0 };
    });
    var notes = rows(t, 'Notes').map(function (n) { return { id: n.NoteID, loc: n.LocationID, text: n.Text || '', user: u.name(n.UserID), t: ms(n.CreatedAt) || Date.now() }; });
    var resets = rows(t, 'TaskLog').filter(function (l) { return l.Event === 'RESET'; }).map(function (l) {
      var task = tasks.find(function (x) { return x.id === l.TaskID; }) || {}, ex = {};
      String(l.Note || '').split(';').forEach(function (kv) { var p = kv.split('='); if (p[1] != null) ex[p[0]] = p[1]; });
      return { id: l.LogID, taskId: l.TaskID, loc: task.loc || '', by: u.name(l.UserID), from: ex.from || '', t: ms(l.At) || Date.now(), waited: +ex.waited || 0 };
    });
    if (!tasks.length && !notes.length) return null;           // nothing in the Excel: rep2 starts with its demo
    var meta = {};
    try { meta = JSON.parse(appGet(t, 'rep2', 'meta') || '{}'); } catch (e) { /* ignore */ }
    return { v: 1, server: meta.server !== false, claimed: true, tasks: tasks, notes: notes, resets: resets };
  }
  function fromRep2(data, t) {
    if (!data || !data.tasks) return {};
    var u = users(t), all = rows(t, 'Tasks'), old = {};
    all.forEach(function (r) { old[r.TaskID] = r; });
    var mapped = data.tasks.map(function (x) {
      var o = old[x.id] ? copy(old[x.id]) : { TaskID: x.id, Origin: 'COMMS', Type: 'REPL', Source: 'Picker' }, d = new Date(x.posted);
      o.ShiftDay = shiftDay(d); o.Week = isoWeek(d); o.Day = DAYS[d.getDay()];
      o.LocationID = x.loc; o.RackID = String(x.loc || '').slice(0, 3);
      o.PickerNo = x.picker || null; o.RequestedBy = u.id(x.picker); o.UserID = x.replenisher ? u.id(x.replenisher) : null;
      o.Status = x.status === 'waiting' ? 'WAITING' : x.status === 'progress' ? 'PROGRESS' : (FIN[o.Status] ? o.Status : 'DONE');
      o.Posted = str(x.posted, true); o.Start = x.accepted ? str(x.accepted, true) : null; o.End = x.done ? str(x.done, true) : null;
      o.Resets = x.resets || 0;
      return o;
    });
    var notes = (data.notes || []).map(function (n) { return { NoteID: n.id, LocationID: n.loc, UserID: u.id(n.user), Text: noteText(n), CreatedAt: str(n.t, true) }; });
    var resets = (data.resets || []).map(function (r) {
      return { LogID: r.id, TaskID: r.taskId, Event: 'RESET', UserID: u.id(r.by), At: str(r.t, true), Note: 'from=' + (r.from || '') + ';waited=' + (r.waited || 0) };
    });
    return {
      Tasks: all.filter(function (r) { return r.Origin !== 'COMMS'; }).concat(mapped),
      Notes: notes,
      TaskLog: rows(t, 'TaskLog').filter(function (l) { return l.Event !== 'RESET'; }).concat(resets),
      Users: u.list,
      AppData: appSet(rows(t, 'AppData'), 'rep2', 'meta', JSON.stringify({ server: data.server !== false }))
    };
  }

  /* ---------- g4r2o0w (Coffeeshop finder) ---------- */
  function smoke(v) { v = String(v == null ? '' : v).toLowerCase(); return v === 'yes' || v === 'true' ? true : v === 'no' || v === 'false' ? false : null; }
  function smokeTxt(v) { return v === true || v === 'yes' ? 'yes' : v === false || v === 'no' ? 'no' : null; }
  function toG4(t) {
    var reviews = {}, favs = {}, shops = [];
    rows(t, 'Reviews').forEach(function (r) {
      if (!r.ShopID) return;
      (reviews[r.ShopID] = reviews[r.ShopID] || []).push({ user: r.User || '', rating: r.Rating ? +r.Rating : null, text: r.Text || '', smoke: r.SmokeInside || null, t: ms(r.CreatedAt) || Date.now() });
    });
    Object.keys(reviews).forEach(function (k) { reviews[k].sort(function (a, b) { return b.t - a.t; }); });
    rows(t, 'Favorites').forEach(function (f) { if (f.ShopID) favs[f.ShopID] = { t: ms(f.CreatedAt) || Date.now(), name: f.Name || '', city: f.City || '', address: f.Address || '' }; });
    rows(t, 'Places').forEach(function (p) {
      if (p.ShopID) shops.push({ id: p.ShopID, city: p.City || '', name: p.Name || '', address: p.Address || '', smoke: smoke(p.SmokeInside), src: p.AddedBy ? '@' + p.AddedBy : '', placeId: p.GooglePlaceID || null });
    });
    var votes = null;
    try { votes = JSON.parse(appGet(t, 'g4', 'votes') || 'null'); } catch (e) { /* ignore */ }
    return { reviews: reviews, favorites: favs, userShops: shops, votes: votes };
  }
  function fromG4(t, sess) {
    var g = function (k) { return lsJson(K.g4 + k); }, u = users(t);
    var reviews = [], favs = [], places = [];
    var rv = g('reviews') || {};
    Object.keys(rv).forEach(function (shop) {
      (rv[shop] || []).forEach(function (r) {
        reviews.push({ ReviewID: shop + '-' + r.t, ShopID: shop, User: r.user || '', Rating: r.rating || null, Text: r.text || null, SmokeInside: smokeTxt(r.smoke), CreatedAt: str(r.t) });
      });
    });
    var fv = g('favorites') || {};
    Object.keys(fv).forEach(function (id) {
      var f = fv[id] || {};
      favs.push({ ShopID: id, Name: f.name || null, City: f.city || null, Address: f.address || null, UserID: sess && sess.userId, CreatedAt: str(f.t) });
    });
    (g('userShops') || []).forEach(function (s) {
      places.push({ ShopID: s.id, City: s.city, Name: s.name, Address: s.address || null, SmokeInside: smokeTxt(s.smoke), GooglePlaceID: s.placeId || null,
        AddedBy: String(s.src || '').replace(/^@/, '') || null, CreatedAt: str(+String(s.id).replace(/^\D+/, '') || null) });
    });
    var votes = g('votes');
    return { Reviews: reviews, Favorites: favs, Places: places, Users: u.list, AppData: appSet(rows(t, 'AppData'), 'g4', 'votes', votes ? JSON.stringify(votes) : null) };
  }

  /* ---------- public ---------- */
  function hydrate(t, sess, fileName) {
    if (!sess) return Promise.resolve();
    var user = sess.user, l;
    // WSK (Warehouse architecture): no own sign-in, the master Excel is its workbook
    lsSet(K.wskUser, user);
    if ((l = lang('wsk'))) lsSet(K.wskLang, l);
    if (fileName) lsSet('wskt_source', fileName);
    var p = wskPut(wskSession(t, user, fileName || lsGet('wskt_source') || 'master Excel'));
    // Sector check (Training)
    var prev = lsJson(K.sector) || {};
    lsSet(K.sector, { lang: lang('sector'), name: user, rows: rows(t, 'Tasks').filter(sectorOwned).map(toSector), cfg: sectorCfg(t, prev.cfg), open: prev.open || null, ui: prev.ui || {} });
    // rep2 (Communication)
    var r2 = toRep2(t);
    lsSet(K.rep2, r2);
    if ((l = lang('rep2'))) lsSet(K.rep2Lang, JSON.stringify(l));
    // g4r2o0w (Coffeeshop finder): signed in, +18 is asked by the toolbox globe
    var g4 = toG4(t);
    lsSet(K.g4 + 'session', { user: user, adult: true, t: Date.now() });
    if ((l = lang('g4'))) lsSet(K.g4 + 'lang', JSON.stringify(l));
    lsSet(K.g4 + 'reviews', g4.reviews); lsSet(K.g4 + 'favorites', g4.favorites); lsSet(K.g4 + 'userShops', g4.userShops); lsSet(K.g4 + 'votes', g4.votes);
    // Budget
    var b = appGet(t, 'budget', 'state'), bs = null;
    try { bs = b ? JSON.parse(b) : null; } catch (e) { bs = null; }
    if (bs) { if ((l = lang('budget'))) bs.lang = l; if (!bs.name) bs.name = user; }
    lsSet(K.budget, bs);
    // Forklift routes: the last list of locations
    var ro = appGet(t, 'route', 'state'), rs = null;
    try { rs = ro ? JSON.parse(ro) : null; } catch (e) { rs = null; }
    if (!rs || typeof rs !== 'object') rs = {};
    rs.geo = routeGeo(t, rs.geo);                                   // the measures from Settings win
    if ((l = lang('route'))) rs.lang = l;
    lsSet(K.route, rs);
    var ro2 = appGet(t, 'route', 'state2'), rs2 = null;               // [2] halls 1–3
    try { rs2 = ro2 ? JSON.parse(ro2) : null; } catch (e) { rs2 = null; }
    if (!rs2 || typeof rs2 !== 'object') rs2 = {};
    rs2.geo = routeGeo(t, rs2.geo, ROUTE2_GEO);
    if (l) rs2.lang = l;
    lsSet(K.route2, rs2);
    lsSet(K.routePlan, appGet(t, 'route', 'plan') === '2' ? '2' : '1');
    // Heat map: the view (and an imported Excel); with the Training as source it reads Training again
    var ho = appGet(t, 'heat', 'state'), hs = null;
    try { hs = ho ? JSON.parse(ho) : null; } catch (e) { hs = null; }
    if (!hs || typeof hs !== 'object') hs = {};
    if ((l = lang('heat'))) hs.lang = l;
    lsSet(K.heat, hs);
    lsSet(K.flag, '1');
    return p;
  }
  function hydrateFromStore() {
    return WSKStore.allTables().then(function (t) { return hydrate(t, WSKStore.session()); });
  }
  function clear() {
    [K.sector, K.rep2, K.budget, K.route, K.route2, K.routePlan, K.heat, K.flag, K.wskUser, 'wskt_source'].forEach(function (k) { lsSet(k, null); });
    ['session', 'reviews', 'favorites', 'userShops', 'votes', 'places', 'stations'].forEach(function (k) { lsSet(K.g4 + k, null); });
    try { sessionStorage.removeItem('wskt_rep2_session_v1'); } catch (e) { /* ignore */ }
    return wskPut(null);
  }

  var chain = Promise.resolve();
  function mirror(app) {
    chain = chain.then(function () {
      return WSKStore.allTables().then(function (t) {
        var sess = WSKStore.session(), out = {};
        if (app === 'sector') out = fromSector(lsJson(K.sector), t, sess);
        else if (app === 'rep2') out = fromRep2(lsJson(K.rep2), t);
        else if (app === 'g4') out = fromG4(t, sess);
        else if (app === 'budget') out = { AppData: appSet(rows(t, 'AppData'), 'budget', 'state', lsGet(K.budget)) };
        else if (app === 'route') out = fromRoute(t);
        else if (app === 'heat') out = fromHeat(t);
        return Object.keys(out).reduce(function (pr, name) {
          return pr.then(function () { return WSKStore.replaceRows(name, out[name]); });
        }, Promise.resolve());
      });
    }).catch(function (e) { console.warn('WSK Toolbox: could not save to the master Excel', e); });
    return chain;
  }

  window.WSKApps = { K: K, LANGS: LANGS, hydrate: hydrate, hydrateFromStore: hydrateFromStore, clear: clear, mirror: mirror, idle: function () { return chain; } };
})();
