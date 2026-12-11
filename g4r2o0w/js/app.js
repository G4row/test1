/* g4r2o0w — glavna logika stranice */
(function () {
  'use strict';

  /* ---------- osnovno ---------- */
  var CFG = window.G4_CONFIG || {};
  var I18N = window.G4_I18N || {};
  var Store = window.G4Store;
  var CITIES = window.G4_CITIES || {};
  var LANGS = [
    // [kod, izvorni naziv, oznaka, jezik za Google Maps]
    ['nl', 'Nederlands', 'NL', 'nl'],
    ['es', 'Español', 'ES', 'es'],
    ['hr', 'Hrvatski', 'HR', 'hr'],
    ['en', 'English', 'EN', 'en'],
    ['pl', 'Polski', 'PL', 'pl'],
    ['fr', 'Français', 'FR', 'fr'],
    ['zh', '简体中文', 'ZH', 'zh-CN'],
    ['ja', '日本語', 'JA', 'ja']
  ];
  var MODES = {
    walk: { gm: 'walking', kmh: 4.8, icon: 'M11.2 4.5a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0-3.6 0 M11 21l1.5-6 3 3v4 M8 12.5l3-4.5 3 2 3 1.2 M11.2 8.5l-1 6.5' },
    transit: { gm: 'transit', kmh: 0, icon: 'M7 3h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z M5 10h14 M8 21l2-4 M16 21l-2-4' },
    bike: { gm: 'bicycling', kmh: 15, icon: 'M2 16a4 4 0 1 0 8 0a4 4 0 1 0-8 0 M14 16a4 4 0 1 0 8 0a4 4 0 1 0-8 0 M6 16l4-7h5l3 7 M10 9l2 7 M13 5h3' }
  };
  var DETOUR = 1.25; // ulice nisu ravne: zračna linija × 1,25 za procjenu vremena
  var NL_BOUNDS = { west: 3.2, north: 53.6, east: 7.3, south: 50.7 };
  var LEAF = '<ellipse cx="12" cy="11" rx="2.2" ry="9"/>' +
    '<ellipse cx="12" cy="12" rx="2" ry="8" transform="rotate(-32 12 20)"/>' +
    '<ellipse cx="12" cy="12" rx="2" ry="8" transform="rotate(32 12 20)"/>' +
    '<ellipse cx="12" cy="13.5" rx="1.7" ry="6.5" transform="rotate(-62 12 20)"/>' +
    '<ellipse cx="12" cy="13.5" rx="1.7" ry="6.5" transform="rotate(62 12 20)"/>' +
    '<ellipse cx="12" cy="16" rx="1.3" ry="4" transform="rotate(-95 12 20)"/>' +
    '<ellipse cx="12" cy="16" rx="1.3" ry="4" transform="rotate(95 12 20)"/>';

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function leafSVG(size, fill, uid, empty) {
    var p = Math.max(0, Math.min(1, fill || 0));
    return '<svg class="leaf" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" aria-hidden="true">' +
      '<defs><clipPath id="lc-' + uid + '"><rect x="0" y="' + (24 - 24 * p) + '" width="24" height="' + (24 * p) + '"/></clipPath></defs>' +
      '<g clip-path="url(#lc-' + uid + ')" fill="#00ff41">' + LEAF + '</g>' +
      '<g fill="none" stroke="' + (empty ? '#1f7a3a' : '#00ff41') + '" stroke-width="0.8">' + LEAF +
      '<line x1="12" y1="20" x2="12" y2="23.5"/></g></svg>';
  }
  function iconSVG(d) {
    return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
  }
  function ratingFill(r) { return r ? (r - 1) / 4 : 0; } // 1 = 0 %, 5 = 100 %
  function km(a, b) {
    var R = 6371, toR = Math.PI / 180;
    var dLat = (b.lat - a.lat) * toR, dLng = (b.lng - a.lng) * toR;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * toR) * Math.cos(b.lat * toR) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  /* ---------- jezik ---------- */
  var lang = Store.lang() || pickLang();
  function pickLang() {
    var nav = (navigator.language || 'en').toLowerCase();
    for (var i = 0; i < LANGS.length; i++) if (nav.indexOf(LANGS[i][0]) === 0) return LANGS[i][0];
    return 'en';
  }
  function t(key, vars) {
    var s = (I18N[lang] && I18N[lang][key]) || (I18N.en && I18N.en[key]) || key;
    if (vars) Object.keys(vars).forEach(function (k) { s = s.replace('{' + k + '}', vars[k]); });
    return s;
  }
  function langInfo() { return LANGS.find(function (l) { return l[0] === lang; }) || LANGS[3]; }
  function applyI18n() {
    document.documentElement.lang = langInfo()[3];
    document.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    document.querySelectorAll('[data-i18n-ph]').forEach(function (el) { el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph'))); });
  }
  function setLang(l) {
    lang = l;
    Store.setLang(l);
    applyI18n();
    renderLoginLangs();
    updateEnterBtn();
    if (!$('scrApp').hidden) renderAll();
  }

  /* ---------- podaci i filteri ---------- */
  var SHOPS = [];
  var byId = {};
  function loadShops() {
    SHOPS = (window.G4_SHOPS || []).map(function (s) { return Object.assign({}, s); });
    Store.userShops().forEach(function (s) { SHOPS.push(Object.assign({ isNew: true }, s)); });
    byId = {};
    SHOPS.forEach(function (s) { byId[s.id] = s; });
  }
  var state = { city: '', name: '', q: '', smoke: 'all', fav: false, openId: null, mode: 'walk' };

  function smokeKey(s) { return s.smoke === true ? 'yes' : s.smoke === false ? 'no' : 'unknown'; }
  function matchesText(s) {
    var n = state.name.trim().toLowerCase();
    var q = state.q.trim().toLowerCase();
    if (state.city && s.city !== state.city) return false;
    if (n && s.name.toLowerCase().indexOf(n) < 0) return false;
    if (q && (s.name + ' ' + s.city + ' ' + s.address).toLowerCase().indexOf(q) < 0) return false;
    return true;
  }
  function filtered() {
    return SHOPS.filter(function (s) { return matchesText(s) && (state.smoke === 'all' || smokeKey(s) === state.smoke) && (!state.fav || Store.isFav(s.id)); });
  }

  /* ---------- prijava ---------- */
  function renderLoginLangs() {
    var row = $('loginLangs');
    row.innerHTML = LANGS.map(function (l) {
      return '<button type="button" data-lang="' + l[0] + '" aria-pressed="' + (l[0] === lang) + '" aria-label="' + esc(l[1]) + '" title="' + esc(l[1]) + '">' + l[2] + '</button>';
    }).join('');
    $('loginLangName').textContent = '> ' + langInfo()[1];
  }
  function updateEnterBtn() {
    var ok = $('inUser').value.trim().length > 0 && $('inAdult').checked;
    var b = $('btnEnter');
    b.disabled = !ok;
    b.textContent = ok ? t('enter') : t('enter_dis');
  }
  function showLogin() {
    $('scrApp').hidden = true;
    $('scrLogin').hidden = false;
    renderLoginLangs();
    updateEnterBtn();
    window.G4Rain.start($('rain'));
  }
  function initLogin() {
    $('loginLogo').innerHTML = leafSVG(56, 1, 'logo', false);
    $('loginLangs').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-lang]');
      if (b) setLang(b.getAttribute('data-lang'));
    });
    $('inUser').addEventListener('input', updateEnterBtn);
    $('inAdult').addEventListener('change', updateEnterBtn);
    $('loginForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var user = $('inUser').value.trim().slice(0, 32);
      if (!user || !$('inAdult').checked) return;
      Store.login(user);
      showApp();
    });
  }

  /* ---------- aplikacija ---------- */
  function showApp() {
    window.G4Rain.stop();
    $('scrLogin').hidden = true;
    $('scrApp').hidden = false;
    var s = Store.session();
    $('userChip').textContent = '@' + (s ? s.user : '');
    renderAll();
    loadGoogle().then(function (ok) {
      if (!ok) {
        showMapMsg(CFG.googleMapsApiKey ? t('maps_err') : t('no_key'));
        return;
      }
      renderMap();
      if (state.openId) openShop(state.openId);
    });
  }
  function initApp() {
    $('brandLogo').innerHTML = leafSVG(26, 1, 'brand', false);
    $('langSel').innerHTML = LANGS.map(function (l) { return '<option value="' + l[0] + '">' + esc(l[1]) + '</option>'; }).join('');
    $('langSel').addEventListener('change', function () { setLang(this.value); });
    $('btnLogout').addEventListener('click', function () { if (window.WSKT_EMBED) { location.href = WSKT_EMBED.root + 'hub.html'; return; } Store.logout(); closePanel(); showLogin(); });
    $('q').addEventListener('input', function () { state.q = this.value; renderAll(); });
    $('fName').addEventListener('input', function () { state.name = this.value; renderAll(); });
    $('fCity').addEventListener('change', function () { selectCity(this.value); });
    $('fSmoke').addEventListener('change', function (e) {
      if (e.target.name === 'smoke') { state.smoke = e.target.value; renderAll(); }
    });
    $('results').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-id]');
      if (b) openShop(b.getAttribute('data-id'));
    });
    $('btnAddShop').addEventListener('click', openAddDialog);
    $('fFav').addEventListener('click', function () { state.fav = !state.fav; renderAll(); });
  }

  function renderAll() {
    $('langSel').value = lang;
    renderCitySelect();
    renderSmokeFilter();
    var nf = Object.keys(Store.favorites()).length;
    $('fFav').textContent = (state.fav ? '★ ' : '☆ ') + t('fav_only') + ' (' + nf + ')';
    $('fFav').setAttribute('aria-pressed', String(state.fav));
    renderResults();
    renderMap();
    if (state.openId) renderPanel();
  }
  function renderCitySelect() {
    var counts = {};
    SHOPS.forEach(function (s) { counts[s.city] = (counts[s.city] || 0) + 1; });
    var cities = Object.keys(counts).sort(function (a, b) { return a.replace(/^'/, '').localeCompare(b.replace(/^'/, '')); });
    $('fCity').innerHTML = '<option value="">' + esc(t('all_cities')) + ' (' + cities.length + ')</option>' +
      cities.map(function (c) {
        return '<option value="' + esc(c) + '"' + (c === state.city ? ' selected' : '') + '>' + esc(c) + ' (' + counts[c] + ')</option>';
      }).join('');
  }
  function renderSmokeFilter() {
    var base = SHOPS.filter(matchesText);
    var c = { all: base.length, yes: 0, no: 0, unknown: 0 };
    base.forEach(function (s) { c[smokeKey(s)]++; });
    var opts = [['all', 'all'], ['yes', 'yes'], ['no', 'takeaway'], ['unknown', 'unknown']];
    $('fSmoke').innerHTML = opts.map(function (o) {
      var on = state.smoke === o[0];
      return '<label class="' + (on ? 'on' : '') + '"><input type="radio" name="smoke" value="' + o[0] + '"' + (on ? ' checked' : '') + '> ' +
        esc(t(o[1])) + '<span class="cnt">' + c[o[0]] + '</span></label>';
    }).join('');
  }
  function renderResults() {
    var list = filtered();
    $('resCount').textContent = '[02] ' + t('results', { n: list.length });
    if (!list.length) { $('results').innerHTML = '<li class="hint" style="padding:12px 0">' + esc(t('no_results')) + '</li>'; return; }
    $('results').innerHTML = list.map(function (s) {
      return '<li><button type="button" data-id="' + esc(s.id) + '" class="' + (s.id === state.openId ? 'on' : '') + '">' +
        '<span class="r-name"><span class="dot ' + smokeKey(s) + '"></span>' + (Store.isFav(s.id) ? '<span class="fav-star">★</span>' : '') + esc(s.name) +
        (s.isNew ? '<span class="new-tag">[' + esc(t('new_badge')) + ']</span>' : '') + '</span>' +
        '<span class="r-sub">' + esc(s.address) + ' · ' + esc(s.city) + '</span></button></li>';
    }).join('');
  }

  function selectCity(city) {
    state.city = city || '';
    $('fCity').value = state.city;
    renderAll();
    if (map) {
      var c = CITIES[state.city];
      if (state.city && c) { map.setCenter({ lat: c[0], lng: c[1] }); map.setZoom(13); }
      if (!state.city) { map.setCenter({ lat: 52.2, lng: 5.4 }); map.setZoom(7); }
    }
  }

  /* ---------- Google Maps ---------- */
  var map = null, Place = null, RankPref = null, AutoSug = null, AutoTok = null, HtmlMarker = null;
  var markers = [], routeLine = null, stationMarker = null, mapsPromise = null;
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
  function setStatus(text, moreFn) {
    var el = $('mapStatus');
    el.textContent = text || '';
    if (text && moreFn) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'more';
      b.textContent = t('load_more');
      b.addEventListener('click', moreFn);
      el.appendChild(b);
    }
    el.hidden = !text;
  }

  function loadGoogle() {
    if (mapsPromise) return mapsPromise;
    var key = (CFG.googleMapsApiKey || '').trim();
    if (!key) { mapsPromise = Promise.resolve(false); return mapsPromise; }
    mapsPromise = new Promise(function (resolve) {
      window.__g4MapsReady = function () { resolve(true); };
      var s = document.createElement('script');
      s.src = 'https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(key) +
        '&v=weekly&loading=async&callback=__g4MapsReady&region=NL&language=' + encodeURIComponent(langInfo()[3]);
      s.async = true;
      s.onerror = function () { resolve(false); };
      document.head.appendChild(s);
    }).then(function (ok) {
      if (!ok) return false;
      return Promise.all([google.maps.importLibrary('maps'), google.maps.importLibrary('places')]).then(function (libs) {
        var places = libs[1];
        Place = places.Place;
        RankPref = places.SearchNearbyRankPreference;
        AutoSug = places.AutocompleteSuggestion;
        AutoTok = places.AutocompleteSessionToken;
        HtmlMarker = makeHtmlMarkerClass();
        map = new libs[0].Map($('map'), {
          center: { lat: 52.2, lng: 5.4 }, zoom: 7,
          styles: MATRIX_STYLE, backgroundColor: '#020602',
          disableDefaultUI: true, zoomControl: true, clickableIcons: false, gestureHandling: 'greedy'
        });
        return true;
      }).catch(function (e) { console.error(e); return false; });
    });
    return mapsPromise;
  }

  // HTML marker preko OverlayView (radi s prilagođenim stilom karte, bez Map ID-a)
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
    var item = function (color, text) { return '<span><i style="background:' + color + '"></i>' + esc(text) + '</span>'; };
    $('legend').innerHTML = state.city
      ? item('#00ff41', t('yes')) + item('#e6ffec', t('takeaway')) + item('#1f7a3a', t('unknown')) + item('#ffd23f', t('legend_sel'))
      : item('#00ff41', t('legend_count')) + '<span>' + esc(t('zoom_hint')) + '</span>';
  }

  function renderMap() {
    if (!map) return;
    renderLegend();
    clearMarkers();
    var list = filtered();
    if (state.city) {
      var inCity = list.filter(function (s) { return s.city === state.city; });
      inCity.forEach(function (s) { fromCache(s); if (s.loc) addShopMarker(s); });
      locateShops(inCity);
      return;
    }
    locateToken++;
    setStatus('');
    var groups = {};
    list.forEach(function (s) { (groups[s.city] = groups[s.city] || []).push(s); });
    Object.keys(groups).forEach(function (city) {
      var arr = groups[city];
      var c = CITIES[city];
      var pos = c ? { lat: c[0], lng: c[1] } : (arr[0].loc || null);
      if (!pos) return;
      var r = Math.round(13 + Math.sqrt(arr.length) * 3);
      var el = document.createElement('button');
      el.type = 'button';
      el.className = 'mk-city';
      el.style.width = el.style.height = (r * 2) + 'px';
      el.setAttribute('aria-label', city + ': ' + arr.length + ' ' + t('shops'));
      el.innerHTML = '<span>' + arr.length + '</span>' + (arr.length >= 8 ? '<span class="lbl">' + esc(city) + '</span>' : '');
      markers.push(new HtmlMarker(pos, el, function () { selectCity(city); }));
    });
  }

  function addShopMarker(s) {
    var el = document.createElement('button');
    el.type = 'button';
    el.className = 'mk-shop ' + smokeKey(s) + (s.id === state.openId ? ' sel' : '');
    el.setAttribute('aria-label', s.name);
    el.title = s.name;
    el.dataset.id = s.id;
    markers.push(new HtmlMarker(s.loc, el, function () { openShop(s.id); }));
  }
  function highlightMarker() {
    document.querySelectorAll('.mk-shop').forEach(function (el) { el.classList.toggle('sel', el.dataset.id === state.openId); });
  }

  // Traži lokacije shopova u gradu u serijama (štedi dnevnu kvotu Demo ključa)
  var locateToken = 0;
  function locateShops(arr) {
    var tok = ++locateToken;
    var limit = Number(CFG.cityLookupLimit) > 0 ? Number(CFG.cityLookupLimit) : Infinity;
    var batch = googlePaused ? [] : arr.filter(needsLookup).slice(0, limit);
    function finish() {
      if (tok !== locateToken) return;
      var shown = arr.filter(function (s) { return s.loc; }).length;
      var rest = arr.filter(needsLookup).length;
      if (rest && googlePaused) setStatus(t('g_paused'));
      else if (rest) setStatus(t('map_partial', { a: shown, b: arr.length }), function () { locateShops(arr); });
      else setStatus('');
      if (!state.openId) fitTo(arr);
    }
    if (!batch.length) { finish(); return; }
    var left = batch.length;
    setStatus(t('locating', { n: left }));
    function worker() {
      if (tok !== locateToken || !batch.length || googlePaused) return Promise.resolve();
      var s = batch.shift();
      return resolveShop(s).then(function () {
        left--;
        if (tok !== locateToken) return;
        if (s.loc) addShopMarker(s);
        if (left && !googlePaused) setStatus(t('locating', { n: left }));
        return worker();
      });
    }
    Promise.all([worker(), worker(), worker()]).then(finish);
  }
  function needsLookup(s) { return !s.loc && !s.lookedUp; }
  function fitTo(arr) {
    if (!map) return;
    var pts = arr.filter(function (s) { return s.loc; });
    if (!pts.length) return;
    if (pts.length === 1) { map.setCenter(pts[0].loc); map.setZoom(15); return; }
    var b = new google.maps.LatLngBounds();
    pts.forEach(function (s) { b.extend(s.loc); });
    map.fitBounds(b, 60);
  }

  // Lokacija shopa: place ID (trajno) + koordinate (najviše 30 dana) u lokalnoj memoriji
  var googleFails = 0, googlePaused = false;
  function fromCache(s) {
    if (s.loc) return;
    var c = Store.place(s.id);
    if (c && c.placeId) s.placeId = c.placeId;
    if (c && c.lat != null) s.loc = { lat: c.lat, lng: c.lng };
  }
  function resolveShop(s) {
    fromCache(s);
    if (s.loc || !Place || googlePaused) return Promise.resolve(s);
    var job;
    if (s.placeId) {
      var p = new Place({ id: s.placeId });
      job = p.fetchFields({ fields: ['location'] }).then(function () {
        if (p.location) s.loc = { lat: p.location.lat(), lng: p.location.lng() };
      });
    } else {
      var req = {
        textQuery: s.name + ', ' + s.address + ', ' + s.city.replace(/[()]/g, ' ') + ', Nederland',
        fields: ['id', 'location'],
        maxResultCount: 1,
        region: 'nl'
      };
      var cc = CITIES[s.city];
      if (cc) req.locationBias = { center: { lat: cc[0], lng: cc[1] }, radius: 20000 };
      job = Place.searchByText(req).then(function (res) {
        var hit = res && res.places && res.places[0];
        if (hit) {
          s.placeId = hit.id;
          if (hit.location) s.loc = { lat: hit.location.lat(), lng: hit.location.lng() };
        }
      });
    }
    return job.then(function () {
      googleFails = 0;
      s.lookedUp = true;
      if (s.placeId || s.loc) Store.savePlace(s.id, { placeId: s.placeId, lat: s.loc ? s.loc.lat : null, lng: s.loc ? s.loc.lng : null });
      return s;
    }).catch(function (e) {
      // 3 greške zaredom (npr. potrošena dnevna kvota) → stani do ponovnog učitavanja stranice
      console.warn('Google lookup failed:', s.name, e);
      if (++googleFails >= 3) googlePaused = true;
      return s;
    });
  }

  // Najbliža željeznička stanica (Google Places: train_station, rangirano po udaljenosti)
  function nearestStation(s) {
    if (!Place || !s.loc) return Promise.resolve(null);
    var c = Store.station(s.id);
    var job;
    if (c && c.placeId) {
      var p = new Place({ id: c.placeId });
      job = p.fetchFields({ fields: ['displayName', 'location'] }).then(function () { return p; });
    } else {
      job = Place.searchNearby({
        fields: ['id', 'displayName', 'location'],
        locationRestriction: { center: s.loc, radius: 15000 },
        includedPrimaryTypes: ['train_station'],
        maxResultCount: 1,
        rankPreference: RankPref.DISTANCE
      }).then(function (res) { return res && res.places && res.places[0]; });
    }
    return job.then(function (p) {
      if (!p || !p.location) return null;
      var st = { placeId: p.id, name: p.displayName || '', lat: p.location.lat(), lng: p.location.lng() };
      Store.saveStation(s.id, { placeId: st.placeId, lat: st.lat, lng: st.lng });
      return st;
    }).catch(function (e) { console.warn('station lookup failed', e); return null; });
  }

  /* ---------- panel shopa ---------- */
  var current = { station: null, stationLoaded: false };

  function openShop(id) {
    var s = byId[id];
    if (!s) return;
    state.openId = id;
    current = { station: null, stationLoaded: false };
    if (state.city !== s.city) {
      state.city = s.city;
      $('fCity').value = s.city;
      renderCitySelect();
      renderSmokeFilter();
      renderMap();
    }
    renderResults();
    renderPanel();
    highlightMarker();
    if (!map) return;
    resolveShop(s).then(function () {
      if (state.openId !== id) return;
      if (s.loc && !document.querySelector('.mk-shop[data-id="' + s.id + '"]')) addShopMarker(s);
      highlightMarker();
      loadGooglePlace(s);
      return nearestStation(s).then(function (st) {
        if (state.openId !== id) return;
        current.station = st;
        current.stationLoaded = true;
        updateRoute(s);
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

  function ownStats(id) {
    var list = Store.reviews(id);
    var rated = list.filter(function (r) { return r.rating; });
    var avg = rated.length ? rated.reduce(function (a, r) { return a + r.rating; }, 0) / rated.length : null;
    return { list: list, avg: avg };
  }

  function renderPanel() {
    var s = byId[state.openId];
    var P = $('panel');
    if (!s) { P.hidden = true; return; }
    P.hidden = false;
    var sk = smokeKey(s);
    var own = ownStats(s.id);
    var votes = Store.votes(s.id);
    var fav = Store.isFav(s.id);
    var modes = Object.keys(MODES).map(function (m) {
      return '<button type="button" data-mode="' + m + '" aria-pressed="' + (state.mode === m) + '">' + iconSVG(MODES[m].icon) + esc(t(m)) + '</button>';
    }).join('');
    var ownList = own.list.length ? own.list.map(function (r, i) {
      return '<article class="rev"><div class="rev-head">' + (r.rating ? leafSVG(22, ratingFill(r.rating), 'r' + i, false) : '') +
        '<strong>@' + esc(r.user) + '</strong><span class="muted ml-auto">' + esc(new Date(r.t).toLocaleDateString(langInfo()[3])) +
        (r.rating ? ' · ' + r.rating + '/5' : '') + '</span></div>' + (r.text ? '<p>' + esc(r.text) + '</p>' : '') + '</article>';
    }).join('') : '<p class="hint">' + esc(t('no_reviews')) + '</p>';

    P.innerHTML =
      '<div class="panel-head"><span class="kicker">[03] ./shop</span>' +
      '<button type="button" class="btn btn-sm" id="pClose" aria-label="' + esc(t('close')) + '">✕</button></div>' +
      '<section style="display:flex;flex-direction:column;gap:10px">' +
        '<h2 class="display shop-name" id="pName">' + esc(s.name) + '</h2>' +
        '<div><button type="button" class="btn btn-sm' + (fav ? ' btn-accent' : '') + '" id="pFav" aria-pressed="' + fav + '">' + (fav ? '★ ' + esc(t('fav_on')) : '☆ ' + esc(t('fav_add'))) + '</button></div>' +
        '<div class="addr">' + esc(s.address) + ', ' + esc(s.city) + '</div>' +
        (s.isNew ? '<div><span class="badge warn">' + esc(t('new_badge')) + '</span></div>' : '') +
        '<div class="row"><span class="badge smoke-' + sk + '">' + esc(t('smoke_' + sk)) + '</span>' +
          (s.src ? '<span class="small muted">' + esc(t('source')) + ': ' + esc(s.src) + '</span>' : '') + '</div>' +
        '<div class="rating-row">' + leafSVG(34, ratingFill(own.avg), 'avg', !own.avg) +
          '<span><strong>' + (own.avg ? own.avg.toFixed(1) + '/5' : '—') + '</strong> <span class="muted">· ' + esc(t('own_rating')) + ' · ' + own.list.length + '</span></span></div>' +
        '<div class="rating-row" id="gRating"><span class="star" aria-hidden="true">★</span><span class="muted">' +
          esc(Place ? t('g_loading') : t('g_off')) + '</span><span class="small muted ml-auto">Google Maps</span></div>' +
      '</section>' +
      '<section class="card">' +
        '<h3 class="kicker">[04] ' + esc(t('route')) + '</h3>' +
        '<div class="seg3" role="group" aria-label="' + esc(t('route')) + '" id="pModes">' + modes + '</div>' +
        '<div class="kv"><span class="muted">' + esc(t('from')) + ':</span> <span class="v" id="rFrom">' + esc(Place ? t('st_search') : '—') + '</span></div>' +
        '<div class="kv"><span class="muted">' + esc(t('to')) + ':</span> <span class="v">' + esc(s.name) + ', ' + esc(s.address) + '</span></div>' +
        '<div><div class="big" id="rDist">—</div><div class="small muted" id="rEst"></div></div>' +
        '<a class="btn btn-primary btn-block" id="rGmaps" target="_blank" rel="noopener">' + esc(t('open_gmaps')) + '</a>' +
        '<div class="hint center">' + esc(t('app_hint')) + '</div>' +
      '</section>' +
      '<section style="display:flex;flex-direction:column;gap:10px">' +
        '<h3 class="kicker">[05] ' + esc(t('vote_title')) + '</h3>' +
        '<p class="hint">' + esc(t('vote_hint')) + '</p>' +
        '<div class="grid2"><button type="button" class="btn" data-vote="yes" aria-pressed="' + (votes.mine === 'yes') + '">' + esc(t('vote_yes')) + '</button>' +
        '<button type="button" class="btn" data-vote="no" aria-pressed="' + (votes.mine === 'no') + '">' + esc(t('vote_no')) + '</button></div>' +
        '<div class="small muted">' + esc(t('votes', { y: votes.yes, n: votes.no })) + '</div>' +
        (votes.mine ? '<div class="ok-line">' + esc(t('vote_saved')) + '</div>' : '') +
      '</section>' +
      '<section style="display:flex;flex-direction:column;gap:10px">' +
        '<div class="row"><h3 class="kicker">[06] ' + esc(t('g_reviews')) + '</h3>' +
        '<a class="btn btn-sm ml-auto" id="gRate" target="_blank" rel="noopener">' + esc(t('rate_google')) + '</a></div>' +
        '<div id="gReviews" style="display:flex;flex-direction:column;gap:8px"><p class="hint">' + esc(!Place ? t('g_off') : CFG.demoKey ? t('g_demo') : t('g_loading')) + '</p></div>' +
      '</section>' +
      '<section style="display:flex;flex-direction:column;gap:10px">' +
        '<div class="row"><h3 class="kicker">[07] ' + esc(t('own_reviews')) + '</h3>' +
        '<button type="button" class="btn btn-sm btn-accent ml-auto" id="pAddReview">' + esc(t('add_review')) + '</button></div>' +
        ownList +
        '<p class="hint">' + esc(t('local_note')) + '</p>' +
      '</section>';

    $('pClose').addEventListener('click', closePanel);
    $('pModes').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-mode]');
      if (!b) return;
      state.mode = b.getAttribute('data-mode');
      this.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      updateRoute(s);
    });
    P.querySelectorAll('[data-vote]').forEach(function (b) {
      b.addEventListener('click', function () { Store.vote(s.id, b.getAttribute('data-vote')); renderPanel(); updateRoute(s); if (s.gPlace) showGoogle(s, s.gPlace); });
    });
    $('pAddReview').addEventListener('click', function () { openReviewDialog(s); });
    $('pFav').addEventListener('click', function () {
      var on = Store.toggleFav(s), me = (Store.session() || {}).user;
      renderPanel(); renderAll();
      if (on && !Store.reviews(s.id).some(function (r) { return r.user === me; })) openReviewDialog(s);   // a favourite comes with a review
    });
    $('gRate').href = googleSearchUrl(s);
    updateRoute(s);
    if (s.gPlace) showGoogle(s, s.gPlace);
  }

  function googleSearchUrl(s) {
    var p = new URLSearchParams({ api: '1', query: s.name + ', ' + s.address + ', ' + s.city });
    if (s.placeId) p.set('query_place_id', s.placeId);
    return 'https://www.google.com/maps/search/?' + p.toString();
  }
  function gmapsDirUrl(s, st) {
    var p = new URLSearchParams({ api: '1', destination: s.name + ', ' + s.address + ', ' + s.city + ', Nederland', travelmode: MODES[state.mode].gm });
    if (s.placeId) p.set('destination_place_id', s.placeId);
    if (st) {
      p.set('origin', st.name || (st.lat + ',' + st.lng));
      if (st.placeId) p.set('origin_place_id', st.placeId);
    }
    return 'https://www.google.com/maps/dir/?' + p.toString();
  }

  function updateRoute(s) {
    if (state.openId !== s.id || $('panel').hidden) return;
    var st = current.station;
    var a = $('rGmaps');
    if (a) a.href = gmapsDirUrl(s, st);
    if (!$('rFrom')) return;
    if (!Place) { $('rFrom').textContent = '—'; }
    else if (!current.stationLoaded) { $('rFrom').textContent = t('st_search'); }
    else if (!st) { $('rFrom').textContent = t('st_none'); }
    else { $('rFrom').textContent = st.name; }
    if (st && s.loc) {
      var d = km(st, s.loc);
      $('rDist').textContent = (d < 10 ? d.toFixed(1) : Math.round(d)) + ' km';
      var m = MODES[state.mode];
      $('rEst').textContent = m.kmh
        ? t('estimate') + ': ~' + Math.max(1, Math.round(d * DETOUR / m.kmh * 60)) + ' min'
        : t('air_dist') + ' · ' + t('transit_hint');
    } else {
      $('rDist').textContent = '—';
      $('rEst').textContent = '';
    }
    drawRoute(s, st);
  }

  var ROUTE_STYLE = {
    walk: { strokeOpacity: 0, icons: [{ icon: { path: 'M 0,-1 0,1', strokeOpacity: 1, strokeColor: '#00ff41', scale: 3 }, offset: '0', repeat: '12px' }] },
    transit: { strokeColor: '#e6ffec', strokeOpacity: 0.9, strokeWeight: 4 },
    bike: { strokeOpacity: 0, icons: [{ icon: { path: 'M 0,-1 0,1', strokeOpacity: 1, strokeColor: '#ffd23f', scale: 4 }, offset: '0', repeat: '22px' }] }
  };
  function clearRoute() {
    if (routeLine) { routeLine.setMap(null); routeLine = null; }
    if (stationMarker) { stationMarker.setMap(null); stationMarker = null; }
  }
  var lastFitKey = '';
  function drawRoute(s, st) {
    clearRoute();
    if (!map || !s.loc) return;
    if (!st) {
      if (lastFitKey !== s.id) { map.setCenter(s.loc); map.setZoom(16); lastFitKey = s.id; }
      return;
    }
    var path = [{ lat: st.lat, lng: st.lng }, s.loc];
    routeLine = new google.maps.Polyline(Object.assign({ path: path, geodesic: true, map: map, zIndex: 5 }, ROUTE_STYLE[state.mode]));
    var el = document.createElement('div');
    el.className = 'mk-station';
    el.textContent = 'NS';
    el.title = st.name;
    stationMarker = new HtmlMarker(path[0], el, null);
    var key = s.id + '|' + st.placeId;
    if (lastFitKey !== key) {
      var b = new google.maps.LatLngBounds();
      b.extend(path[0]); b.extend(path[1]);
      map.fitBounds(b, 90);
      lastFitKey = key;
    }
  }

  // Google ocjena i recenzije (uživo, ne spremaju se)
  function loadGooglePlace(s) {
    if (!Place || !s.placeId) {
      if ($('gReviews')) $('gReviews').innerHTML = '<p class="hint">' + esc(t('g_none')) + '</p>';
      if ($('gRating')) $('gRating').innerHTML = '<span class="star" aria-hidden="true">★</span><span class="muted">—</span><span class="small muted ml-auto">Google Maps</span>';
      return;
    }
    // Demo Key ne daje recenzije, pa ih s njim ni ne tražimo
    var fields = CFG.demoKey ? ['rating', 'userRatingCount', 'googleMapsURI'] : ['rating', 'userRatingCount', 'reviews', 'googleMapsURI'];
    var p = new Place({ id: s.placeId });
    p.fetchFields({ fields: fields }).catch(function (e) {
      console.warn('place details failed, retrying with fewer fields', e);
      return p.fetchFields({ fields: ['googleMapsURI'] });
    }).then(function () {
      s.gPlace = p;
      if (state.openId === s.id) showGoogle(s, p);
    }).catch(function (e) {
      console.warn('place details failed', e);
      if ($('gReviews')) $('gReviews').innerHTML = '<p class="hint">' + esc(CFG.demoKey ? t('g_demo') : t('g_none')) + '</p>';
    });
  }
  function showGoogle(s, p) {
    if ($('gRating')) {
      $('gRating').innerHTML = '<span class="star" aria-hidden="true">★</span><span><strong>' +
        (p.rating ? Number(p.rating).toFixed(1) : '—') + '</strong> <span class="muted">· ' + esc(t('g_rating')) + ' · ' +
        (p.userRatingCount || 0) + '</span></span><span class="small muted ml-auto">Google Maps</span>';
    }
    if ($('gRate') && p.googleMapsURI) $('gRate').href = p.googleMapsURI;
    var box = $('gReviews');
    if (!box) return;
    var revs = p.reviews || [];
    if (!revs.length) { box.innerHTML = '<p class="hint">' + esc(CFG.demoKey ? t('g_demo') : t('g_none')) + '</p>'; return; }
    box.innerHTML = revs.map(function (r) {
      var a = r.authorAttribution || {};
      var photo = a.photoURI ? '<img src="' + esc(a.photoURI) + '" alt="" width="28" height="28" referrerpolicy="no-referrer">' : '<span class="av"></span>';
      var name = a.uri ? '<a href="' + esc(a.uri) + '" target="_blank" rel="noopener">' + esc(a.displayName) + '</a>' : '<strong>' + esc(a.displayName) + '</strong>';
      return '<article class="rev"><div class="rev-head">' + photo + name +
        '<span class="muted ml-auto">★ ' + esc(r.rating) + ' · ' + esc(r.relativePublishTimeDescription || '') + '</span></div>' +
        (r.text ? '<p>' + esc(r.text) + '</p>' : '') + '</article>';
    }).join('') + '<div class="small muted">Google Maps</div>';
  }

  /* ---------- dijalog: recenzija ---------- */
  function rateButtons(current, withNone) {
    var out = withNone ? '<button type="button" class="none" data-rate="0" aria-pressed="' + (!current) + '">' + esc(t('no_rating')) + '</button>' : '';
    for (var n = 1; n <= 5; n++) out += '<button type="button" data-rate="' + n + '" aria-pressed="' + (current === n) + '" aria-label="' + esc(t('rating')) + ' ' + n + '/5">' + n + '</button>';
    return out;
  }
  function rateLabel(r) { return r ? r + '/5 · ' + t('fill', { p: Math.round(ratingFill(r) * 100) }) : t('no_rating'); }

  function openReviewDialog(s) {
    var d = $('dlgReview');
    var st = { rating: 0, smoke: '' };
    d.innerHTML =
      '<form class="dlg-in" method="dialog" id="revForm">' +
        '<div class="dlg-head"><div><div class="kicker">[04] ./nova_recenzija</div><h2 class="display">' + esc(t('review_title')) + ' · ' + esc(s.name) + '</h2>' +
        '<div class="hint">' + esc(s.address) + ', ' + esc(s.city) + '</div></div>' +
        '<button type="button" class="btn btn-sm" data-close aria-label="' + esc(t('close')) + '">✕</button></div>' +
        '<fieldset class="field"><legend class="tag">' + esc(t('rating')) + '</legend>' +
          '<div class="rate-row"><span id="revLeaf"></span><div class="rate-btns" id="revRate"></div></div>' +
          '<div class="small" id="revRateLbl" style="margin-top:8px"></div></fieldset>' +
        '<div class="field"><label class="tag" for="revText">' + esc(t('your_review')) + '</label>' +
          '<textarea id="revText" maxlength="500" placeholder="' + esc(t('review_ph')) + '"></textarea></div>' +
        '<fieldset class="field"><legend class="tag">' + esc(t('smoke_q')) + ' · ' + esc(t('optional')) + '</legend>' +
          '<div class="choice" id="revSmoke">' +
            ['yes', 'no', ''].map(function (v) {
              var lbl = v === 'yes' ? t('yes') : v === 'no' ? t('takeaway') : t('dont_know');
              return '<label class="' + (v === '' ? 'on' : '') + '"><input type="radio" name="revSmoke" value="' + v + '"' + (v === '' ? ' checked' : '') + '> ' + esc(lbl) + '</label>';
            }).join('') +
          '</div></fieldset>' +
        '<p class="hint">' + esc(t('local_note')) + '</p>' +
        '<div class="actions"><button type="button" class="btn" data-close>' + esc(t('cancel')) + '</button>' +
        '<button type="submit" class="btn btn-primary" id="revSubmit">' + esc(t('publish')) + '</button></div>' +
      '</form>';
    function paint() {
      $('revLeaf').innerHTML = leafSVG(96, ratingFill(st.rating), 'rev', !st.rating);
      $('revRate').innerHTML = rateButtons(st.rating, true);
      $('revRateLbl').textContent = '> ' + rateLabel(st.rating);
      $('revSubmit').disabled = !st.rating && !$('revText').value.trim();
    }
    $('revRate').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-rate]');
      if (b) { st.rating = Number(b.getAttribute('data-rate')); paint(); }
    });
    $('revText').addEventListener('input', paint);
    $('revSmoke').addEventListener('change', function (e) {
      st.smoke = e.target.value;
      this.querySelectorAll('label').forEach(function (l) { l.classList.toggle('on', l.querySelector('input').checked); });
    });
    d.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', function () { d.close(); }); });
    $('revForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var text = $('revText').value.trim();
      if (!st.rating && !text) return;
      var sess = Store.session();
      Store.addReview(s.id, { user: sess ? sess.user : 'anon', rating: st.rating || null, text: text, smoke: st.smoke || null, t: Date.now() });
      if (st.smoke) Store.vote(s.id, st.smoke);
      d.close();
      renderPanel();
    });
    paint();
    d.showModal();
  }

  /* ---------- dijalog: dodaj coffeeshop ---------- */
  function openAddDialog() {
    var d = $('dlgAdd');
    var st = { smoke: '', rating: 0, picked: null, token: null, timer: 0 };
    var cityOptions = Object.keys(CITIES).map(function (c) { return '<option value="' + esc(c) + '"></option>'; }).join('');
    d.innerHTML =
      '<form class="dlg-in" id="addForm" novalidate>' +
        '<div class="dlg-head"><div><div class="kicker">[05] ./novi_coffeeshop</div><h2 class="display">' + esc(t('add_title')) + '</h2>' +
        '<div class="hint">' + esc(t('req_hint')) + '</div></div>' +
        '<button type="button" class="btn btn-sm" data-close aria-label="' + esc(t('close')) + '">✕</button></div>' +
        '<div class="grid2" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px">' +
          '<div class="field"><label class="tag" for="addCity">' + esc(t('city')) + ' *</label><input type="text" id="addCity" list="addCityList" autocomplete="off"><datalist id="addCityList">' + cityOptions + '</datalist></div>' +
          '<div class="field"><label class="tag" for="addName">' + esc(t('name')) + ' *</label><input type="text" id="addName" autocomplete="off" placeholder="' + esc(t('name_ph')) + '"></div>' +
        '</div>' +
        '<div class="field"><label class="tag" for="addLoc">' + esc(t('location')) + ' *</label>' +
          '<div class="hint" style="margin-bottom:6px">' + esc(Place ? t('loc_hint') : t('g_off')) + '</div>' +
          '<input type="text" id="addLoc" autocomplete="off" placeholder="' + esc(Place ? t('loc_ph') : t('loc_manual')) + '">' +
          '<ul class="sug" id="addSug" role="listbox" hidden></ul>' +
          '<div class="picked" id="addPicked" hidden></div></div>' +
        '<fieldset class="field"><legend class="tag">' + esc(t('smoke_req')) + ' *</legend>' +
          '<div class="choice" id="addSmoke">' +
            '<label><input type="radio" name="addSmoke" value="yes"> ' + esc(t('yes_inside')) + '</label>' +
            '<label><input type="radio" name="addSmoke" value="no"> ' + esc(t('no_takeaway')) + '</label>' +
          '</div></fieldset>' +
        '<fieldset class="field"><legend class="tag">' + esc(t('rating')) + ' · ' + esc(t('optional')) + '</legend>' +
          '<div class="rate-row"><span id="addLeaf"></span><div class="rate-btns" id="addRate"></div></div>' +
          '<div class="small" id="addRateLbl" style="margin-top:8px"></div></fieldset>' +
        '<div class="field"><label class="tag" for="addText">' + esc(t('your_review')) + ' · ' + esc(t('optional')) + '</label>' +
          '<textarea id="addText" maxlength="500" placeholder="' + esc(t('review_ph')) + '"></textarea></div>' +
        '<div class="note">&gt; ' + esc(t('new_badge')) + '<br>&gt; ' + esc(t('local_note')) + '</div>' +
        '<div class="actions"><button type="button" class="btn" data-close>' + esc(t('cancel')) + '</button>' +
        '<button type="submit" class="btn btn-primary" id="addSubmit"></button></div>' +
      '</form>';

    function valid() {
      return $('addCity').value.trim() && $('addName').value.trim() && $('addLoc').value.trim() && st.smoke;
    }
    function paint() {
      $('addLeaf').innerHTML = leafSVG(64, ratingFill(st.rating), 'add', !st.rating);
      $('addRate').innerHTML = rateButtons(st.rating, true);
      $('addRateLbl').textContent = '> ' + rateLabel(st.rating);
      var ok = valid();
      $('addSubmit').disabled = !ok;
      $('addSubmit').textContent = ok ? t('add_btn') : t('fill_req');
    }
    ['addCity', 'addName'].forEach(function (id) { $(id).addEventListener('input', paint); });
    $('addRate').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-rate]');
      if (b) { st.rating = Number(b.getAttribute('data-rate')); paint(); }
    });
    $('addSmoke').addEventListener('change', function (e) {
      st.smoke = e.target.value;
      this.querySelectorAll('label').forEach(function (l) { l.classList.toggle('on', l.querySelector('input').checked); });
      paint();
    });

    // Google prijedlozi mjesta (Places API New: AutocompleteSuggestion)
    $('addLoc').addEventListener('input', function () {
      st.picked = null;
      $('addPicked').hidden = true;
      paint();
      if (!AutoSug || st.acOff) return;
      clearTimeout(st.timer);
      var v = this.value.trim();
      if (v.length < 3) { $('addSug').hidden = true; return; }
      st.timer = setTimeout(function () {
        if (!st.token) st.token = new AutoTok();
        AutoSug.fetchAutocompleteSuggestions({
          input: v, sessionToken: st.token, region: 'nl', language: langInfo()[3], locationRestriction: NL_BOUNDS
        }).then(function (res) {
          var sugs = (res.suggestions || []).filter(function (x) { return x.placePrediction; }).slice(0, 6);
          st.sugs = sugs;
          $('addSug').innerHTML = sugs.map(function (x, i) {
            return '<li><button type="button" role="option" data-i="' + i + '">' + esc(x.placePrediction.text.toString()) + '</button></li>';
          }).join('');
          $('addSug').hidden = !sugs.length;
        }).catch(function (e) { console.warn('autocomplete failed', e); st.acOff = true; $('addSug').hidden = true; });
      }, 250);
    });
    $('addSug').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-i]');
      if (!b) return;
      var pred = st.sugs[Number(b.getAttribute('data-i'))].placePrediction;
      var place = pred.toPlace();
      $('addSug').hidden = true;
      place.fetchFields({ fields: ['displayName', 'formattedAddress', 'location'] }).then(function () {
        st.token = null; // nova sesija za sljedeću pretragu
        st.picked = { placeId: place.id, lat: place.location ? place.location.lat() : null, lng: place.location ? place.location.lng() : null };
        var addr = place.formattedAddress || pred.text.toString();
        $('addLoc').value = addr.replace(/,\s*(Nederland|Netherlands|Niederlande|Pays-Bas|Países Bajos|Holandia|Nizozemska|荷兰|オランダ)$/i, '');
        if (!$('addName').value.trim() && place.displayName) $('addName').value = place.displayName;
        var m = addr.match(/\d{4}\s?[A-Z]{2}\s+([^,]+)/);
        if (!$('addCity').value.trim() && m) $('addCity').value = m[1].trim();
        $('addPicked').textContent = '> Google Maps ... OK';
        $('addPicked').hidden = false;
        paint();
      }).catch(function (e) { console.warn('place fetch failed', e); });
    });

    d.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', function () { d.close(); }); });
    $('addForm').addEventListener('submit', function (e) {
      e.preventDefault();
      if (!valid()) return;
      var sess = Store.session();
      var shop = {
        id: 'u' + Date.now(),
        city: $('addCity').value.trim(),
        name: $('addName').value.trim(),
        address: $('addLoc').value.trim(),
        smoke: st.smoke === 'yes',
        src: '@' + (sess ? sess.user : 'anon'),
        placeId: st.picked ? st.picked.placeId : null
      };
      Store.addUserShop(shop);
      if (st.picked) Store.savePlace(shop.id, st.picked);
      var text = $('addText').value.trim();
      if (st.rating || text) Store.addReview(shop.id, { user: sess ? sess.user : 'anon', rating: st.rating || null, text: text, smoke: st.smoke, t: Date.now() });
      d.close();
      loadShops();
      state.name = ''; state.q = ''; state.smoke = 'all';
      $('fName').value = ''; $('q').value = '';
      selectCity(shop.city);
      openShop(shop.id);
    });
    paint();
    d.showModal();
  }

  /* ---------- start ---------- */
  function init() {
    loadShops();
    applyI18n();
    initLogin();
    initApp();
    if (Store.session()) showApp(); else showLogin();
  }
  init();
})();
