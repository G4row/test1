/* Warehouse finder — skladišta i distribucijski centri u krugu oko 6 gradova, s praćenjem prijava za posao.
   Stanje (grad, krug, filteri, statusi, ocjene, bilješke, vlastita skladišta) je u localStorage 'wskt_whf_v1';
   WSK Toolbox ga sprema u master Excel (listovi Warehouses i WhTracker). Google lokacije su u 'wskt_whf_geo'. */
(function () {
  'use strict';

  /* ---------- osnovno ---------- */
  var CFG = window.WHF_CONFIG || {};
  var I18N = window.WHF_I18N || {};
  var HUBS = window.WHF_HUBS || [];
  var TOWNS = window.WHF_TOWNS || {};
  var KEY = 'wskt_whf_v1', GEO = 'wskt_whf_geo', GEO_TTL = 30 * 864e5;
  var LANGS = ['hr', 'en', 'nl', 'pl'];
  var CATS = ['food', 'retail', 'ecom', '3pl', 'tech'];
  var CAT_COL = { food: '#00ff41', retail: '#e6ffec', ecom: '#b9a6ff', '3pl': '#ffd23f', tech: '#5fd0ff' };
  var STATUS = ['', 'want', 'applied', 'interview', 'offer', 'rejected'];
  var TRACKED = { want: 1, applied: 1, interview: 1, offer: 1, rejected: 1 };
  var RADII = [15, 25, 35, 50];
  var MODES = {
    transit: { gm: 'transit', kmh: 0, icon: 'M7 3h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z M5 10h14 M8 21l2-4 M16 21l-2-4' },
    bike: { gm: 'bicycling', kmh: 15, icon: 'M2 16a4 4 0 1 0 8 0a4 4 0 1 0-8 0 M14 16a4 4 0 1 0 8 0a4 4 0 1 0-8 0 M6 16l4-7h5l3 7 M10 9l2 7 M13 5h3' },
    walk: { gm: 'walking', kmh: 4.8, icon: 'M11.2 4.5a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0-3.6 0 M11 21l1.5-6 3 3v4 M8 12.5l3-4.5 3 2 3 1.2 M11.2 8.5l-1 6.5' },
    drive: { gm: 'driving', kmh: 55, icon: 'M5 16h14v-4l-2-5H7l-2 5z M5 12h14 M7.5 19a1.5 1.5 0 1 0 0-3 M16.5 19a1.5 1.5 0 1 0 0-3' }
  };
  var DETOUR = 1.25;
  var NL_BOUNDS = { west: 3.2, north: 53.6, east: 7.3, south: 50.7 };
  var LOGO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 20.5V9.5L11 4l8.5 5.5V11"/><path d="M6 20.5v-7h6M6 16.5h4"/><circle cx="16" cy="16" r="3.6"/><path d="M18.6 18.6l2.9 2.9"/></svg>';

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function km(a, b) {
    var R = 6371, toR = Math.PI / 180;
    var dLat = (b.lat - a.lat) * toR, dLng = (b.lng - a.lng) * toR;
    var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * toR) * Math.cos(b.lat * toR) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  }
  function fmtKm(d) { return d < 10 ? d.toFixed(1).replace('.', lang === 'en' ? '.' : ',') : String(Math.round(d)); }
  function svg(d, w) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (w || 1.6) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>'; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function dmy(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? m[3] + '-' + m[2] + '-' + m[1] : ''; }
  function catKey(c) { return CATS.indexOf(c) > -1 ? c : '3pl'; }
  function catCls(c) { return c === '3pl' ? 'c3pl' : c; }

  /* ---------- stanje ---------- */
  function readJson(k, fb) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? fb : v; } catch (e) { return fb; } }
  var S = readJson(KEY, {});
  if (!S || typeof S !== 'object') S = {};
  S.hub = HUBS.some(function (h) { return h.id === S.hub; }) ? S.hub : '';
  S.radius = RADII.indexOf(+S.radius) > -1 ? +S.radius : 35;
  S.cats = Array.isArray(S.cats) ? S.cats.filter(function (c) { return CATS.indexOf(c) > -1; }) : [];
  S.show = ['all', 'fav', 'track'].indexOf(S.show) > -1 ? S.show : 'all';
  S.track = S.track && typeof S.track === 'object' ? S.track : {};
  S.userWh = Array.isArray(S.userWh) ? S.userWh : [];
  var lang = LANGS.indexOf(S.lang) > -1 ? S.lang : (function () {
    var l = null; try { l = localStorage.getItem('wskt_lang'); } catch (e) { /* ignore */ }
    return LANGS.indexOf(l) > -1 ? l : 'en';
  })();
  document.documentElement.lang = lang;
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* full or blocked */ } }
  var geo = readJson(GEO, {});
  function saveGeo() { try { localStorage.setItem(GEO, JSON.stringify(geo)); } catch (e) { /* ignore */ } }
  function geoOf(bucket, id) {
    var c = geo[bucket] && geo[bucket][id];
    if (!c) return null;
    return { placeId: c.placeId || null, lat: c.lat != null && c.t && Date.now() - c.t < GEO_TTL ? c.lat : null, lng: c.lng, name: c.name || '' };
  }
  function putGeo(bucket, id, data) {
    geo[bucket] = geo[bucket] || {};
    var c = geo[bucket][id] || {};
    if (data.placeId) c.placeId = data.placeId;
    if (data.name) c.name = data.name;
    if (data.lat != null) { c.lat = data.lat; c.lng = data.lng; c.t = Date.now(); }
    geo[bucket][id] = c;
    saveGeo();
  }
  function tr(id) { return S.track[id] || {}; }
  function setTrack(w, patch) {
    var x = Object.assign({}, S.track[w.id] || {}, patch, { name: w.name, place: w.place, t: Date.now() });
    if (!x.status && !x.fav && !x.rating && !x.note) delete S.track[w.id];
    else S.track[w.id] = x;
    save();
  }

  function t(key, vars) {
    var s = (I18N[lang] && I18N[lang][key] != null) ? I18N[lang][key] : (I18N.en && I18N.en[key] != null ? I18N.en[key] : key);
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split('{' + k + '}').join(vars[k]); });
    return s;
  }
  function applyI18n() {
    document.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    document.querySelectorAll('[data-i18n-ph]').forEach(function (el) { el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph'))); });
    $('brandSub').textContent = t('brand_sub');
  }

  /* ---------- podaci ---------- */
  var ALL = [], byId = {};
  function loadAll() {
    ALL = (window.WHF_DATA || []).map(function (w) { return Object.assign({}, w); });
    S.userWh.forEach(function (w) { ALL.push(Object.assign({ own: true }, w)); });
    byId = {};
    ALL.forEach(function (w) {
      w.cat = catKey(w.cat);
      var g = geoOf('places', w.id);
      if (g && g.placeId) w.placeId = g.placeId;
      if (g && g.lat != null) { w.loc = { lat: g.lat, lng: g.lng }; w.exact = true; }
      else if (w.lat != null && w.lng != null && !isNaN(+w.lat)) { w.loc = { lat: +w.lat, lng: +w.lng }; w.exact = !!w.own && !!w.placeId; }
      else { var tw = TOWNS[w.place]; w.loc = tw ? { lat: tw[0], lng: tw[1] } : null; w.exact = false; }
      byId[w.id] = w;
    });
  }
  function hubOf(id) { return HUBS.filter(function (h) { return h.id === id; })[0] || null; }
  function distTo(w, h) { return w.loc && h ? km(w.loc, h) : null; }
  function nearest(w) {
    var best = null;
    HUBS.forEach(function (h) { var d = distTo(w, h); if (d != null && (!best || d < best.d)) best = { h: h, d: d }; });
    return best;
  }
  var state = { q: '', openId: null, mode: 'transit' };
  function textOk(w) {
    var q = state.q.trim().toLowerCase();
    return !q || (w.name + ' ' + (w.co || '') + ' ' + (w.place || '') + ' ' + (w.addr || '')).toLowerCase().indexOf(q) > -1;
  }
  function showOk(w) {
    if (S.show === 'fav') return !!tr(w.id).fav;
    if (S.show === 'track') return !!TRACKED[tr(w.id).status];
    return true;
  }
  function inHub(w, hubId) {
    if (!hubId) return true;
    var d = distTo(w, hubOf(hubId));
    return d != null && d <= S.radius;
  }
  function catOk(w) { return !S.cats.length || S.cats.indexOf(w.cat) > -1; }
  function filtered() {
    var h = hubOf(S.hub);
    var list = ALL.filter(function (w) { return textOk(w) && showOk(w) && catOk(w) && inHub(w, S.hub); });
    list.forEach(function (w) { w._d = h ? distTo(w, h) : null; });
    return list.sort(function (a, b) {
      if (h) return (a._d == null ? 1e9 : a._d) - (b._d == null ? 1e9 : b._d);
      return (a.place || '').localeCompare(b.place || '') || a.name.localeCompare(b.name);
    });
  }

  /* ---------- bočna traka ---------- */
  function renderSide() {
    var base = ALL.filter(function (w) { return textOk(w) && showOk(w) && catOk(w); });
    $('fHub').innerHTML = '<button type="button" class="all" data-hub="" aria-pressed="' + (!S.hub) + '">' + esc(t('all')) + '<span class="cnt">' + base.length + '</span></button>' +
      HUBS.map(function (h) {
        var n = base.filter(function (w) { return inHub(w, h.id); }).length;
        return '<button type="button" data-hub="' + h.id + '" aria-pressed="' + (S.hub === h.id) + '">' + esc(h.name) + '<span class="cnt">' + n + '</span></button>';
      }).join('');
    $('fRad').innerHTML = RADII.map(function (r) {
      return '<button type="button" data-rad="' + r + '" aria-pressed="' + (S.radius === r && !!S.hub) + '"' + (S.hub ? '' : ' disabled') + '>' + r + ' km</button>';
    }).join('');
    $('radHint').textContent = S.hub ? '' : t('radius_off');
    $('radHint').hidden = !!S.hub;
    var forCats = ALL.filter(function (w) { return textOk(w) && showOk(w) && inHub(w, S.hub); });
    $('fCat').innerHTML = CATS.map(function (c) {
      var n = forCats.filter(function (w) { return w.cat === c; }).length;
      return '<button type="button" data-cat="' + c + '" aria-pressed="' + (S.cats.indexOf(c) > -1) + '"><span class="cdot ' + catCls(c) + '"></span>' + esc(t('cat_' + c)) + '<span class="cnt">' + n + '</span></button>';
    }).join('');
    var nf = Object.keys(S.track).filter(function (id) { return byId[id] && S.track[id].fav; }).length;
    var nt = Object.keys(S.track).filter(function (id) { return byId[id] && TRACKED[S.track[id].status]; }).length;
    $('fShow').innerHTML = [['all', t('show_all')], ['fav', t('show_fav') + ' (' + nf + ')'], ['track', t('show_track') + ' (' + nt + ')']].map(function (o) {
      return '<button type="button" data-show="' + o[0] + '" aria-pressed="' + (S.show === o[0]) + '">' + esc(o[1]) + '</button>';
    }).join('');
  }
  function pillHTML(w) {
    var x = tr(w.id), out = '';
    if (x.fav) out += '<span class="fav-star" aria-hidden="true">★</span>';
    if (x.status) out += '<span class="pill st-' + x.status + '">' + esc(t('st_' + x.status)) + '</span>';
    if (w.own) out += '<span class="pill own">' + esc(t('own')) + '</span>';
    if (w.park) out += '<span class="pill park">' + esc(t('park')) + '</span>';
    return out;
  }
  function renderResults() {
    var list = filtered();
    $('resCount').textContent = '> ' + t('results', { n: list.length }) + (S.hub ? ' · ' + hubOf(S.hub).name + ' ' + S.radius + ' km' : '');
    if (!list.length) { $('results').innerHTML = '<li class="hint" style="padding:12px 0">' + esc(t('no_results')) + '</li>'; return; }
    $('results').innerHTML = list.map(function (w) {
      var sub = (w.place || '') + (w.co && !w.park && w.name.indexOf(w.co) < 0 ? ' · ' + w.co : '') + ' · ' + t('cat_' + w.cat);
      return '<li><button type="button" data-id="' + esc(w.id) + '" class="' + (w.id === state.openId ? 'on' : '') + '">' +
        '<span class="r-top"><span class="r-name"><span class="cdot ' + catCls(w.cat) + '"></span> ' + esc(w.name) + ' ' + pillHTML(w) + '</span>' +
        (w._d != null ? '<span class="r-dist">' + fmtKm(w._d) + ' km</span>' : '') + '</span>' +
        '<span class="r-sub">' + esc(sub) + '</span></button></li>';
    }).join('');
  }
  function renderAll() {
    renderSide();
    renderResults();
    renderMap();
    if (state.openId) renderPanel();
  }
  function setHub(id) {
    S.hub = id || '';
    save();
    renderAll();
    fitHub();
  }

  /* ---------- Google Maps ---------- */
  var map = null, Place = null, RankPref = null, AutoSug = null, AutoTok = null, HtmlMarker = null;
  var markers = [], hubCircle = null, routeLine = null, stationMarker = null, mapsPromise = null;
  var googleFails = 0, googlePaused = false;
  var MATRIX_STYLE = [
    { elementType: 'geometry', stylers: [{ color: '#041508' }] },
    { elementType: 'labels.text.fill', stylers: [{ color: '#5fd47f' }] },
    { elementType: 'labels.text.stroke', stylers: [{ color: '#020602' }] },
    { featureType: 'administrative', elementType: 'geometry.stroke', stylers: [{ color: '#1f7a3a' }] },
    { featureType: 'poi', stylers: [{ visibility: 'off' }] },
    { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#0f4d22' }] },
    { featureType: 'road', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
    { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#1f7a3a' }] },
    { featureType: 'transit.line', elementType: 'geometry', stylers: [{ color: '#1f7a3a' }] },
    { featureType: 'transit.station.rail', elementType: 'labels.text.fill', stylers: [{ color: '#e6ffec' }] },
    { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#010401' }] },
    { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#1f7a3a' }] }
  ];
  window.gm_authFailure = function () { showMapMsg(t('maps_err')); };
  function showMapMsg(text) {
    $('mapMsgText').textContent = text;
    $('mapMsg').hidden = false;
    $('legend').hidden = true;
  }
  function setStatus(text) { $('mapStatus').textContent = text || ''; $('mapStatus').hidden = !text; }
  function loadGoogle() {
    if (mapsPromise) return mapsPromise;
    var key = (CFG.googleMapsApiKey || '').trim();
    if (!key) { mapsPromise = Promise.resolve(false); return mapsPromise; }
    mapsPromise = new Promise(function (resolve) {
      window.__whfMapsReady = function () { resolve(true); };
      var s = document.createElement('script');
      s.src = 'https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(key) +
        '&v=weekly&loading=async&callback=__whfMapsReady&region=NL&language=' + encodeURIComponent(lang);
      s.async = true;
      s.onerror = function () { resolve(false); };
      document.head.appendChild(s);
      setTimeout(function () { resolve(false); }, 15000);
    }).then(function (ok) {
      if (!ok || !window.google || !google.maps || !google.maps.importLibrary) return false;
      return Promise.all([google.maps.importLibrary('maps'), google.maps.importLibrary('places')]).then(function (libs) {
        var places = libs[1];
        Place = places.Place;
        RankPref = places.SearchNearbyRankPreference;
        AutoSug = places.AutocompleteSuggestion;
        AutoTok = places.AutocompleteSessionToken;
        HtmlMarker = makeHtmlMarkerClass();
        map = new libs[0].Map($('map'), {
          center: { lat: 51.8, lng: 5.2 }, zoom: 8,
          styles: MATRIX_STYLE, backgroundColor: '#020602',
          disableDefaultUI: true, zoomControl: true, clickableIcons: false, gestureHandling: 'greedy'
        });
        return true;
      }).catch(function (e) { console.error(e); return false; });
    });
    return mapsPromise;
  }
  function makeHtmlMarkerClass() {
    function M(pos, el, onClick) {
      this.pos = pos; this.el = el;
      if (onClick) el.addEventListener('click', function (e) { e.stopPropagation(); onClick(); });
      this.setMap(map);
    }
    M.prototype = new google.maps.OverlayView();
    M.prototype.onAdd = function () { this.getPanes().overlayMouseTarget.appendChild(this.el); };
    M.prototype.draw = function () {
      var p = this.getProjection().fromLatLngToDivPixel(new google.maps.LatLng(this.pos.lat, this.pos.lng));
      if (p) { this.el.style.left = p.x + 'px'; this.el.style.top = p.y + 'px'; }
    };
    M.prototype.onRemove = function () { if (this.el.parentNode) this.el.parentNode.removeChild(this.el); };
    return M;
  }
  function clearMarkers() { markers.forEach(function (m) { m.setMap(null); }); markers = []; }
  function renderLegend() {
    var item = function (color, text, sq) { return '<span><i class="' + (sq ? 'sq' : '') + '" style="background:' + color + '"></i>' + esc(text) + '</span>'; };
    $('legend').innerHTML = CATS.map(function (c) { return item(CAT_COL[c], t('cat_' + c), true); }).join('') +
      '<span><i style="border:1px dashed #5fd47f;background:transparent"></i>' + esc(t('legend_approx')) + '</span>' +
      (S.hub ? '<span><i style="border:1px solid #00ff41;background:rgba(0,255,65,.08)"></i>' + esc(t('legend_circle', { r: S.radius })) + '</span>' : '');
  }
  function renderMap() {
    if (!map) return;
    $('legend').hidden = false;
    renderLegend();
    clearMarkers();
    if (hubCircle) { hubCircle.setMap(null); hubCircle = null; }
    var h = hubOf(S.hub);
    if (h) {
      hubCircle = new google.maps.Circle({ map: map, center: { lat: h.lat, lng: h.lng }, radius: S.radius * 1000, strokeColor: '#00ff41', strokeOpacity: .8, strokeWeight: 1, fillColor: '#00ff41', fillOpacity: .05, clickable: false });
    }
    HUBS.forEach(function (hb) {
      var el = document.createElement('button');
      el.type = 'button';
      el.className = 'mk-hub';
      el.textContent = hb.name;
      markers.push(new HtmlMarker({ lat: hb.lat, lng: hb.lng }, el, function () { setHub(hb.id); }));
    });
    filtered().forEach(function (w) { if (w.loc) addMarker(w); });
  }
  function addMarker(w) {
    var el = document.createElement('button');
    el.type = 'button';
    el.className = 'mk-wh' + (w.exact ? '' : ' approx') + (w.id === state.openId ? ' sel' : '');
    el.style.setProperty('--c', CAT_COL[w.cat]);
    el.setAttribute('aria-label', w.name);
    el.title = w.name;
    el.dataset.id = w.id;
    markers.push(new HtmlMarker(w.loc, el, function () { openWh(w.id); }));
  }
  function highlightMarker() {
    document.querySelectorAll('.mk-wh').forEach(function (el) { el.classList.toggle('sel', el.dataset.id === state.openId); });
  }
  function fitHub() {
    if (!map) return;
    var h = hubOf(S.hub);
    if (h && hubCircle && hubCircle.getBounds()) { map.fitBounds(hubCircle.getBounds(), 10); return; }
    var b = new google.maps.LatLngBounds();
    HUBS.forEach(function (hb) { b.extend({ lat: hb.lat, lng: hb.lng }); });
    map.fitBounds(b, 30);
  }

  // Točna lokacija s Google Mapsa: place ID trajno, koordinate 30 dana (pravila Google Maps Platform)
  function resolveWh(w) {
    if (w.exact || !Place || googlePaused) return Promise.resolve(w);
    var job;
    if (w.placeId) {
      var p = new Place({ id: w.placeId });
      job = p.fetchFields({ fields: ['location'] }).then(function () { return p; });
    } else {
      var req = { textQuery: [w.name, w.addr, w.place, 'Nederland'].filter(Boolean).join(', '), fields: ['id', 'location'], maxResultCount: 1, region: 'nl' };
      if (w.loc) req.locationBias = { center: w.loc, radius: 15000 };
      job = Place.searchByText(req).then(function (res) { return res && res.places && res.places[0]; });
    }
    return job.then(function (p) {
      googleFails = 0;
      if (p && p.location) {
        var loc = { lat: p.location.lat(), lng: p.location.lng() };
        if (!w.loc || km(w.loc, loc) < 25) {                // a hit far from the place is probably another branch
          w.placeId = p.id || w.placeId; w.loc = loc; w.exact = true;
          putGeo('places', w.id, { placeId: w.placeId, lat: loc.lat, lng: loc.lng });
        }
      }
      return w;
    }).catch(function (e) {
      console.warn('Google lookup failed:', w.name, e);
      if (++googleFails >= 3) { googlePaused = true; setStatus(t('g_paused')); }
      return w;
    });
  }
  function nearestStation(w) {
    if (!Place || !w.loc) return Promise.resolve(null);
    var c = geoOf('stations', w.id), job;
    if (c && c.placeId && c.lat != null) return Promise.resolve({ placeId: c.placeId, name: c.name, lat: c.lat, lng: c.lng });
    job = Place.searchNearby({
      fields: ['id', 'displayName', 'location'],
      locationRestriction: { center: w.loc, radius: 15000 },
      includedPrimaryTypes: ['train_station'],
      maxResultCount: 1,
      rankPreference: RankPref.DISTANCE
    }).then(function (res) { return res && res.places && res.places[0]; });
    return job.then(function (p) {
      if (!p || !p.location) return null;
      var st = { placeId: p.id, name: p.displayName || '', lat: p.location.lat(), lng: p.location.lng() };
      putGeo('stations', w.id, st);
      return st;
    }).catch(function (e) { console.warn('station lookup failed', e); return null; });
  }

  /* ---------- panel skladišta ---------- */
  var current = { station: null, stationLoaded: false };
  function openWh(id) {
    var w = byId[id];
    if (!w) return;
    state.openId = id;
    current = { station: null, stationLoaded: false };
    renderResults();
    renderPanel();
    highlightMarker();
    if (!map) return;
    resolveWh(w).then(function () {
      if (state.openId !== id) return;
      renderMap();
      highlightMarker();
      renderPanel();
      loadGooglePlace(w);
      return nearestStation(w).then(function (st) {
        if (state.openId !== id) return;
        current.station = st;
        current.stationLoaded = true;
        updateRoute(w);
      });
    });
  }
  function closePanel() {
    state.openId = null;
    $('panel').hidden = true;
    clearRoute();
    highlightMarker();
    renderResults();
  }
  function rateBtns(cur) {
    var out = '<button type="button" class="none" data-rate="0" aria-pressed="' + (!cur) + '">' + esc(t('no_rating')) + '</button>';
    for (var n = 1; n <= 5; n++) out += '<button type="button" data-rate="' + n + '" aria-pressed="' + (cur === n) + '" aria-label="' + esc(t('my_rating')) + ' ' + n + '/5">' + n + '</button>';
    return out;
  }
  function gmapsUrl(w) {
    var p = new URLSearchParams({ api: '1', query: [w.name, w.addr, w.place].filter(Boolean).join(', ') });
    if (w.placeId) p.set('query_place_id', w.placeId);
    return 'https://www.google.com/maps/search/?' + p.toString();
  }
  function dirUrl(w, st, mode) {
    var p = new URLSearchParams({ api: '1', destination: [w.name, w.addr, w.place, 'Nederland'].filter(Boolean).join(', '), travelmode: MODES[mode || state.mode].gm });
    if (w.placeId) p.set('destination_place_id', w.placeId);
    if (st) { p.set('origin', st.name || (st.lat + ',' + st.lng)); if (st.placeId) p.set('origin_place_id', st.placeId); }
    return 'https://www.google.com/maps/dir/?' + p.toString();
  }
  function jobsUrl(w) {
    var co = w.park ? w.name : (w.co || w.name);
    return 'https://nl.indeed.com/jobs?' + new URLSearchParams({ q: co, l: w.place || '' }).toString();
  }
  function workUrl(w) {
    var co = w.park ? w.name : (w.co || w.name);
    return 'https://www.google.com/search?' + new URLSearchParams({ q: 'werken bij ' + co + ' ' + (w.place || '') + ' vacatures magazijn' }).toString();
  }
  function renderPanel() {
    var w = byId[state.openId], P = $('panel');
    if (!w) { P.hidden = true; return; }
    P.hidden = false;
    var x = tr(w.id), h = hubOf(S.hub), d = h ? distTo(w, h) : null, nb = nearest(w);
    var distLine = d != null ? t('km_from', { d: fmtKm(d), c: h.name })
      : nb ? (nb.d <= 35 ? t('nearest_hub', { c: nb.h.name, d: fmtKm(nb.d) }) : t('outside') + ' · ' + t('nearest_hub', { c: nb.h.name, d: fmtKm(nb.d) })) : t('no_loc');
    var modes = Object.keys(MODES).map(function (m) {
      return '<button type="button" data-mode="' + m + '" aria-pressed="' + (state.mode === m) + '">' + svg(MODES[m].icon) + esc(t(m)) + '</button>';
    }).join('');
    P.innerHTML =
      '<div class="panel-head"><span class="kicker">' + esc(t('k_wh')) + '</span>' +
      '<button type="button" class="btn btn-sm" id="pClose" aria-label="' + esc(t('close')) + '">✕</button></div>' +
      '<section style="display:flex;flex-direction:column;gap:10px">' +
        '<h2 class="display wh-name" id="pName">' + esc(w.name) + '</h2>' +
        '<div class="row"><span class="badge"><span class="cdot ' + catCls(w.cat) + '" style="margin-right:8px"></span>' + esc(t('cat_' + w.cat)) + '</span>' +
          (w.park ? '<span class="badge">' + esc(t('park')) + '</span>' : '') + (w.own ? '<span class="badge warn">' + esc(t('own')) + '</span>' : '') + '</div>' +
        '<div class="addr">' + esc([w.co && !w.park ? w.co : '', w.addr, w.place].filter(Boolean).join(' · ')) + '</div>' +
        '<div class="small muted">' + esc(!w.loc ? t('no_loc') : w.exact ? t('exact') : t('approx')) + (w.src ? ' · ' + esc(t('src')) + ': ' + esc(w.src) : '') + '</div>' +
        '<div class="dist" id="pDist">' + esc(distLine) + '</div>' +
        '<div><button type="button" class="btn btn-sm' + (x.fav ? ' btn-accent' : '') + '" id="pFav" aria-pressed="' + !!x.fav + '">' + esc(x.fav ? t('fav_on') : t('fav_add')) + '</button></div>' +
      '</section>' +
      '<section class="card">' +
        '<h3 class="kicker">./' + esc(t('status').toLowerCase().replace(/\s+/g, '_')) + '</h3>' +
        '<div class="stat-grid" id="pStatus">' + STATUS.map(function (s) {
          return '<button type="button" class="st-' + (s || 'none') + '" data-st="' + s + '" aria-pressed="' + ((x.status || '') === s) + '">' + esc(t('st_' + s)) + '</button>';
        }).join('') + '</div>' +
        (x.applied ? '<div class="small">' + esc(t('applied_on', { d: dmy(x.applied) })) + '</div>' : '') +
        '<span class="tag">' + esc(t('my_rating')) + '</span><div class="rate6" id="pRate">' + rateBtns(x.rating || 0) + '</div>' +
        '<label class="tag" for="pNote">' + esc(t('note')) + '</label>' +
        '<textarea id="pNote" maxlength="1000" placeholder="' + esc(t('note_ph')) + '">' + esc(x.note || '') + '</textarea>' +
        '<div class="row"><button type="button" class="btn btn-primary btn-sm" id="pSave">' + esc(t('save')) + '</button><span class="ok-line" id="pSaved" hidden>' + esc(t('saved')) + '</span></div>' +
      '</section>' +
      '<section style="display:flex;flex-direction:column;gap:10px">' +
        '<h3 class="kicker">' + esc(t('links')) + '</h3>' +
        '<div class="links">' +
          '<a id="lMaps" href="' + esc(gmapsUrl(w)) + '" target="_blank" rel="noopener">' + esc(t('l_gmaps')) + '</a>' +
          '<a id="lMe" href="' + esc(dirUrl(w, null, state.mode)) + '" target="_blank" rel="noopener">' + esc(t('l_myroute')) + '</a>' +
          '<a href="' + esc(jobsUrl(w)) + '" target="_blank" rel="noopener">' + esc(t('l_indeed')) + '</a>' +
          '<a href="' + esc(workUrl(w)) + '" target="_blank" rel="noopener">' + esc(t('l_work')) + '</a>' +
        '</div>' +
      '</section>' +
      '<section class="card">' +
        '<h3 class="kicker">' + esc(t('route')) + '</h3>' +
        '<div class="segm" role="group" aria-label="' + esc(t('route')) + '" id="pModes">' + modes + '</div>' +
        '<div class="kv"><span class="muted">' + esc(t('from')) + ':</span> <span class="v" id="rFrom">' + esc(Place ? t('stn_search') : '—') + '</span></div>' +
        '<div class="kv"><span class="muted">' + esc(t('to')) + ':</span> <span class="v">' + esc(w.name) + '</span></div>' +
        '<div><div class="big" id="rDist">—</div><div class="small muted" id="rEst"></div></div>' +
        '<a class="btn btn-primary btn-block" id="rGmaps" target="_blank" rel="noopener" href="' + esc(dirUrl(w, null)) + '">' + esc(t('open_gmaps')) + '</a>' +
        '<div class="hint center">' + esc(t('app_hint')) + '</div>' +
      '</section>' +
      '<section style="display:flex;flex-direction:column;gap:10px">' +
        '<div class="row"><h3 class="kicker">' + esc(t('g_reviews')) + '</h3><a class="btn btn-sm ml-auto" id="gRate" target="_blank" rel="noopener" href="' + esc(gmapsUrl(w)) + '">' + esc(t('rate_google')) + '</a></div>' +
        '<div class="rating-row" id="gRating"><span class="star" aria-hidden="true">★</span><span class="muted">' + esc(Place ? t('g_loading') : t('g_off')) + '</span><span class="small muted ml-auto">Google Maps</span></div>' +
        '<div id="gReviews" style="display:flex;flex-direction:column;gap:8px"><p class="hint">' + esc(!Place ? t('g_off') : CFG.demoKey ? t('g_demo') : t('g_loading')) + '</p></div>' +
      '</section>' +
      (w.own ? '<div><button type="button" class="btn btn-sm btn-danger" id="pDel">' + esc(t('delete')) + '</button></div>' : '');

    $('pClose').addEventListener('click', closePanel);
    $('pFav').addEventListener('click', function () { setTrack(w, { fav: !tr(w.id).fav }); renderSide(); renderResults(); renderPanel(); });
    $('pStatus').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-st]');
      if (!b) return;
      var s = b.getAttribute('data-st'), patch = { status: s };
      if (s === 'applied' && !tr(w.id).applied) patch.applied = today();
      setTrack(w, patch);
      renderSide(); renderResults(); renderPanel();
    });
    $('pRate').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-rate]');
      if (!b) return;
      setTrack(w, { rating: +b.getAttribute('data-rate') || null });
      this.querySelectorAll('button').forEach(function (q) { q.setAttribute('aria-pressed', String(q === b)); });
    });
    $('pSave').addEventListener('click', function () {
      setTrack(w, { note: $('pNote').value.trim() });
      $('pSaved').hidden = false;
      setTimeout(function () { if ($('pSaved')) $('pSaved').hidden = true; }, 1800);
    });
    $('pModes').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-mode]');
      if (!b) return;
      state.mode = b.getAttribute('data-mode');
      this.querySelectorAll('button').forEach(function (q) { q.setAttribute('aria-pressed', String(q === b)); });
      $('lMe').href = dirUrl(w, null, state.mode);
      updateRoute(w);
    });
    if ($('pDel')) $('pDel').addEventListener('click', function () {
      if (!window.confirm(t('del_q', { n: w.name }))) return;
      S.userWh = S.userWh.filter(function (u) { return u.id !== w.id; });
      delete S.track[w.id];
      save();
      closePanel();
      loadAll();
      renderAll();
    });
    updateRoute(w);
    if (w.gPlace) showGoogle(w, w.gPlace);
  }
  function updateRoute(w) {
    if (state.openId !== w.id || $('panel').hidden) return;
    var st = current.station;
    if ($('rGmaps')) $('rGmaps').href = dirUrl(w, st);
    if (!$('rFrom')) return;
    if (!Place) $('rFrom').textContent = '—';
    else if (!current.stationLoaded) $('rFrom').textContent = t('stn_search');
    else if (!st) $('rFrom').textContent = t('stn_none');
    else $('rFrom').textContent = st.name;
    if (st && w.loc) {
      var d = km(st, w.loc), m = MODES[state.mode];
      $('rDist').textContent = fmtKm(d) + ' km';
      $('rEst').textContent = m.kmh ? t('estimate') + ': ~' + Math.max(1, Math.round(d * DETOUR / m.kmh * 60)) + ' min' : t('air_dist') + ' · ' + t('transit_hint');
    } else { $('rDist').textContent = '—'; $('rEst').textContent = ''; }
    drawRoute(w, st);
  }
  var ROUTE_STYLE = {
    walk: { strokeOpacity: 0, icons: [{ icon: { path: 'M 0,-1 0,1', strokeOpacity: 1, strokeColor: '#00ff41', scale: 3 }, offset: '0', repeat: '12px' }] },
    transit: { strokeColor: '#e6ffec', strokeOpacity: 0.9, strokeWeight: 4 },
    bike: { strokeOpacity: 0, icons: [{ icon: { path: 'M 0,-1 0,1', strokeOpacity: 1, strokeColor: '#ffd23f', scale: 4 }, offset: '0', repeat: '22px' }] },
    drive: { strokeColor: '#5fd0ff', strokeOpacity: 0.9, strokeWeight: 4 }
  };
  function clearRoute() {
    if (routeLine) { routeLine.setMap(null); routeLine = null; }
    if (stationMarker) { stationMarker.setMap(null); stationMarker = null; }
  }
  var lastFit = '';
  function drawRoute(w, st) {
    clearRoute();
    if (!map || !w.loc) return;
    if (!st) { if (lastFit !== w.id) { map.setCenter(w.loc); map.setZoom(13); lastFit = w.id; } return; }
    var path = [{ lat: st.lat, lng: st.lng }, w.loc];
    routeLine = new google.maps.Polyline(Object.assign({ path: path, geodesic: true, map: map, zIndex: 5 }, ROUTE_STYLE[state.mode]));
    var el = document.createElement('div');
    el.className = 'mk-station';
    el.textContent = 'NS';
    el.title = st.name;
    stationMarker = new HtmlMarker(path[0], el, null);
    var key = w.id + '|' + st.placeId;
    if (lastFit !== key) {
      var b = new google.maps.LatLngBounds();
      b.extend(path[0]); b.extend(path[1]);
      map.fitBounds(b, 90);
      lastFit = key;
    }
  }
  function loadGooglePlace(w) {
    if (!Place || !w.placeId) {
      if ($('gReviews')) $('gReviews').innerHTML = '<p class="hint">' + esc(t('g_none')) + '</p>';
      if ($('gRating')) $('gRating').innerHTML = '<span class="star" aria-hidden="true">★</span><span class="muted">—</span><span class="small muted ml-auto">Google Maps</span>';
      return;
    }
    var fields = CFG.demoKey ? ['rating', 'userRatingCount', 'googleMapsURI'] : ['rating', 'userRatingCount', 'reviews', 'googleMapsURI'];
    var p = new Place({ id: w.placeId });
    p.fetchFields({ fields: fields }).catch(function () { return p.fetchFields({ fields: ['googleMapsURI'] }); }).then(function () {
      w.gPlace = p;
      if (state.openId === w.id) showGoogle(w, p);
    }).catch(function (e) {
      console.warn('place details failed', e);
      if ($('gReviews')) $('gReviews').innerHTML = '<p class="hint">' + esc(CFG.demoKey ? t('g_demo') : t('g_none')) + '</p>';
    });
  }
  function showGoogle(w, p) {
    if ($('gRating')) {
      $('gRating').innerHTML = '<span class="star" aria-hidden="true">★</span><span><strong>' + (p.rating ? Number(p.rating).toFixed(1) : '—') +
        '</strong> <span class="muted">· ' + esc(t('g_rating')) + ' · ' + (p.userRatingCount || 0) + '</span></span><span class="small muted ml-auto">Google Maps</span>';
    }
    if ($('gRate') && p.googleMapsURI) $('gRate').href = p.googleMapsURI;
    var box = $('gReviews');
    if (!box) return;
    var revs = p.reviews || [];
    if (!revs.length) { box.innerHTML = '<p class="hint">' + esc(CFG.demoKey ? t('g_demo') : t('g_none')) + '</p>'; return; }
    box.innerHTML = revs.map(function (r) {
      var a = r.authorAttribution || {};
      var name = a.uri ? '<a href="' + esc(a.uri) + '" target="_blank" rel="noopener">' + esc(a.displayName) + '</a>' : '<strong>' + esc(a.displayName) + '</strong>';
      return '<article class="rev"><div class="rev-head">' + name + '<span class="muted ml-auto">★ ' + esc(r.rating) + ' · ' + esc(r.relativePublishTimeDescription || '') + '</span></div>' +
        (r.text ? '<p>' + esc(r.text) + '</p>' : '') + '</article>';
    }).join('') + '<div class="small muted">Google Maps</div>';
  }

  /* ---------- dijalog: dodaj skladište ---------- */
  function openAddDialog() {
    var d = $('dlgAdd'), st = { cat: '', picked: null, token: null, timer: 0 };
    d.innerHTML =
      '<form class="dlg-in" id="addForm" novalidate>' +
        '<div class="dlg-head"><div><div class="kicker">' + esc(t('k_new')) + '</div><h2 class="display">' + esc(t('add_title')) + '</h2>' +
        '<div class="hint">' + esc(t('req_hint')) + '</div></div>' +
        '<button type="button" class="btn btn-sm" data-close aria-label="' + esc(t('close')) + '">✕</button></div>' +
        '<div class="field"><label class="tag" for="addName">' + esc(t('name')) + ' *</label><input type="text" id="addName" autocomplete="off" maxlength="80" placeholder="' + esc(t('name_ph')) + '"></div>' +
        '<div class="grid2" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px">' +
          '<div class="field"><label class="tag" for="addCo">' + esc(t('company')) + '</label><input type="text" id="addCo" autocomplete="off" maxlength="60" placeholder="' + esc(t('company_ph')) + '"></div>' +
          '<div class="field"><label class="tag" for="addPlace">' + esc(t('place')) + ' *</label><input type="text" id="addPlace" autocomplete="off" maxlength="60" placeholder="' + esc(t('place_ph')) + '"></div>' +
        '</div>' +
        '<div class="field"><label class="tag" for="addLoc">' + esc(t('location')) + '</label>' +
          '<div class="hint" style="margin-bottom:6px">' + esc(AutoSug ? t('loc_hint') : t('g_off')) + '</div>' +
          '<input type="text" id="addLoc" autocomplete="off" maxlength="120" placeholder="' + esc(AutoSug ? t('loc_ph') : t('loc_manual')) + '">' +
          '<ul class="sug" id="addSug" role="listbox" hidden></ul><div class="picked" id="addPicked" hidden></div></div>' +
        '<div class="field"><span class="tag">' + esc(t('category')) + ' *</span><div class="cat-pick" id="addCat" role="group">' +
          CATS.map(function (c) { return '<button type="button" data-cat="' + c + '" aria-pressed="false"><span class="cdot ' + catCls(c) + '"></span>' + esc(t('cat_' + c)) + '</button>'; }).join('') +
        '</div></div>' +
        '<div class="field"><label class="tag" for="addNote">' + esc(t('note')) + '</label><textarea id="addNote" maxlength="1000" placeholder="' + esc(t('note_ph')) + '"></textarea></div>' +
        '<div class="actions"><button type="button" class="btn" data-close>' + esc(t('cancel')) + '</button>' +
        '<button type="submit" class="btn btn-primary" id="addSubmit"></button></div>' +
      '</form>';
    function valid() { return $('addName').value.trim() && $('addPlace').value.trim() && st.cat; }
    function paint() {
      var ok = valid();
      $('addSubmit').disabled = !ok;
      $('addSubmit').textContent = ok ? t('add_btn') : t('fill_req');
    }
    ['addName', 'addPlace'].forEach(function (id) { $(id).addEventListener('input', paint); });
    $('addCat').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-cat]');
      if (!b) return;
      st.cat = b.getAttribute('data-cat');
      this.querySelectorAll('button').forEach(function (q) { q.setAttribute('aria-pressed', String(q === b)); });
      paint();
    });
    $('addLoc').addEventListener('input', function () {
      st.picked = null;
      $('addPicked').hidden = true;
      if (!AutoSug || st.acOff) return;
      clearTimeout(st.timer);
      var v = this.value.trim();
      if (v.length < 3) { $('addSug').hidden = true; return; }
      st.timer = setTimeout(function () {
        if (!st.token) st.token = new AutoTok();
        AutoSug.fetchAutocompleteSuggestions({ input: v, sessionToken: st.token, region: 'nl', language: lang, locationRestriction: NL_BOUNDS }).then(function (res) {
          var sugs = (res.suggestions || []).filter(function (x) { return x.placePrediction; }).slice(0, 6);
          st.sugs = sugs;
          $('addSug').innerHTML = sugs.map(function (x, i) { return '<li><button type="button" role="option" data-i="' + i + '">' + esc(x.placePrediction.text.toString()) + '</button></li>'; }).join('');
          $('addSug').hidden = !sugs.length;
        }).catch(function (e) { console.warn('autocomplete failed', e); st.acOff = true; $('addSug').hidden = true; });
      }, 250);
    });
    $('addSug').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-i]');
      if (!b) return;
      var pred = st.sugs[Number(b.getAttribute('data-i'))].placePrediction, place = pred.toPlace();
      $('addSug').hidden = true;
      place.fetchFields({ fields: ['displayName', 'formattedAddress', 'location'] }).then(function () {
        st.token = null;
        st.picked = { placeId: place.id, lat: place.location ? place.location.lat() : null, lng: place.location ? place.location.lng() : null };
        var addr = (place.formattedAddress || pred.text.toString()).replace(/,\s*(Nederland|Netherlands|Holandia|Nizozemska)$/i, '');
        var m = addr.match(/\d{4}\s?[A-Z]{2}\s+([^,]+)/);
        $('addLoc').value = addr.replace(/,\s*\d{4}\s?[A-Z]{2}\s+[^,]+$/, '');
        if (!$('addName').value.trim() && place.displayName) $('addName').value = place.displayName;
        if (!$('addPlace').value.trim() && m) $('addPlace').value = m[1].trim();
        $('addPicked').textContent = '> Google Maps ... OK';
        $('addPicked').hidden = false;
        paint();
      }).catch(function (e) { console.warn('place fetch failed', e); });
    });
    d.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', function () { d.close(); }); });
    $('addForm').addEventListener('submit', function (e) {
      e.preventDefault();
      if (!valid()) return;
      var place = $('addPlace').value.trim(), tk = TOWNS[place] ? place : Object.keys(TOWNS).filter(function (k) { return k.toLowerCase() === place.toLowerCase(); })[0];
      if (tk) place = tk;                                                   // the usual spelling of the town
      var tw = tk ? TOWNS[tk] : null;
      var w = {
        id: 'u' + Date.now(), name: $('addName').value.trim(), co: $('addCo').value.trim(), place: place, addr: $('addLoc').value.trim(), cat: st.cat,
        lat: st.picked && st.picked.lat != null ? st.picked.lat : tw ? tw[0] : null,
        lng: st.picked && st.picked.lng != null ? st.picked.lng : tw ? tw[1] : null,
        placeId: st.picked ? st.picked.placeId : null, by: window.WSKT_EMBED ? WSKT_EMBED.user : ''
      };
      S.userWh.push(w);
      var note = $('addNote').value.trim();
      if (note) S.track[w.id] = { note: note, name: w.name, place: w.place, t: Date.now() };
      save();
      if (st.picked && st.picked.lat != null) putGeo('places', w.id, st.picked);
      d.close();
      loadAll();
      state.q = ''; $('q').value = '';
      var wf = byId[w.id];
      if (S.hub && !inHub(wf, S.hub)) S.hub = '';
      if (S.cats.length && S.cats.indexOf(wf.cat) < 0) S.cats = [];
      S.show = 'all';
      save();
      renderAll();
      if (!wf.loc) setStatus(t('no_place'));
      openWh(w.id);
    });
    paint();
    d.showModal();
  }

  /* ---------- start ---------- */
  function init() {
    loadAll();
    applyI18n();
    $('brandLogo').innerHTML = LOGO;
    $('q').addEventListener('input', function () { state.q = this.value; renderAll(); });
    $('btnAdd').addEventListener('click', openAddDialog);
    $('fHub').addEventListener('click', function (e) { var b = e.target.closest('button[data-hub]'); if (b) setHub(b.getAttribute('data-hub')); });
    $('fRad').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-rad]');
      if (!b || b.disabled) return;
      S.radius = +b.getAttribute('data-rad'); save(); renderAll(); fitHub();
    });
    $('fCat').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-cat]');
      if (!b) return;
      var c = b.getAttribute('data-cat'), i = S.cats.indexOf(c);
      if (i > -1) S.cats.splice(i, 1); else S.cats.push(c);
      if (S.cats.length === CATS.length) S.cats = [];
      save(); renderAll();
    });
    $('fShow').addEventListener('click', function (e) { var b = e.target.closest('button[data-show]'); if (b) { S.show = b.getAttribute('data-show'); save(); renderAll(); } });
    $('results').addEventListener('click', function (e) { var b = e.target.closest('button[data-id]'); if (b) openWh(b.getAttribute('data-id')); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && state.openId && !$('dlgAdd').open) closePanel(); });
    renderAll();
    loadGoogle().then(function (ok) {
      if (!ok) { showMapMsg(CFG.googleMapsApiKey ? t('maps_err') : t('no_key')); return; }
      $('mapMsg').hidden = true;
      renderMap();
      fitHub();
      if (state.openId) openWh(state.openId);
    });
  }
  init();
})();
