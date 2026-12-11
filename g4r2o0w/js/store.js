/* g4r2o0w — lokalna pohrana (localStorage).
 * Dok stranica nema bazu, recenzije, glasovi i novi shopovi spremaju se samo na uređaju korisnika.
 * Kasnije se ove funkcije mogu zamijeniti pozivima prema bazi, a ostatak koda ostaje isti.
 *
 * Google podaci: trajno se sprema samo place ID; koordinate najviše 30 dana (Google Maps Platform pravila).
 */
(function () {
  'use strict';
  var PREFIX = 'wskt_g4_';   // WSK Toolbox copy: own storage, mirrored to the master Excel
  var GEO_TTL = 30 * 24 * 60 * 60 * 1000;

  function get(key, fallback) {
    try {
      var v = localStorage.getItem(PREFIX + key);
      return v == null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  }
  function set(key, value) {
    try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch (e) { /* pun ili blokiran storage */ }
  }
  function remove(key) {
    try { localStorage.removeItem(PREFIX + key); } catch (e) { /* ignore */ }
  }

  function cached(bucket, id) {
    var all = get(bucket, {});
    var c = all[id];
    if (!c) return null;
    var out = { placeId: c.placeId || null, lat: null, lng: null };
    if (c.lat != null && c.t && Date.now() - c.t < GEO_TTL) { out.lat = c.lat; out.lng = c.lng; }
    return out;
  }
  function saveCached(bucket, id, data) {
    var all = get(bucket, {});
    var c = all[id] || {};
    if (data.placeId) c.placeId = data.placeId;
    if (data.lat != null) { c.lat = data.lat; c.lng = data.lng; c.t = Date.now(); }
    all[id] = c;
    set(bucket, all);
  }

  window.G4Store = {
    session: function () { return get('session', null); },
    login: function (user) { set('session', { user: user, adult: true, t: Date.now() }); },
    logout: function () { remove('session'); },

    /* favourite coffeeshops (saved in the master Excel: sheet Favorites) */
    favorites: function () { return get('favorites', {}); },
    isFav: function (id) { return !!get('favorites', {})[id]; },
    toggleFav: function (shop) {
      var all = get('favorites', {});
      if (all[shop.id]) delete all[shop.id];
      else all[shop.id] = { t: Date.now(), name: shop.name, city: shop.city, address: shop.address || '' };
      set('favorites', all);
      return !!all[shop.id];
    },

    lang: function () { return get('lang', null); },
    setLang: function (l) { set('lang', l); },

    reviews: function (shopId) { return get('reviews', {})[shopId] || []; },
    addReview: function (shopId, review) {
      var all = get('reviews', {});
      (all[shopId] = all[shopId] || []).unshift(review);
      set('reviews', all);
    },

    votes: function (shopId) { return get('votes', {})[shopId] || { yes: 0, no: 0, mine: null }; },
    vote: function (shopId, value) {
      var all = get('votes', {});
      var v = all[shopId] || { yes: 0, no: 0, mine: null };
      if (v.mine === value) return v;
      if (v.mine) v[v.mine] = Math.max(0, v[v.mine] - 1);
      v[value] += 1;
      v.mine = value;
      all[shopId] = v;
      set('votes', all);
      return v;
    },

    userShops: function () { return get('userShops', []); },
    addUserShop: function (shop) {
      var list = get('userShops', []);
      list.push(shop);
      set('userShops', list);
    },

    place: function (shopId) { return cached('places', shopId); },
    savePlace: function (shopId, data) { saveCached('places', shopId, data); },
    station: function (shopId) { return cached('stations', shopId); },
    saveStation: function (shopId, data) { saveCached('stations', shopId, data); }
  };
})();
