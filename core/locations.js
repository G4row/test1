/* WSK Toolbox — location engine. Reads LocationFormat, Zones and Settings from the master Excel,
   so every warehouse can name its locations its own way.

     WSKLoc.load()          -> Promise (reads the sheets; defaults: D14-001-11 / D14-001-A1)
     WSKLoc.parse(text)     -> {code, barcode, rack, values, zone:{id,name}} | null
                               accepts D14-001-11, d14 001 11, D1400111 (scanned barcode)
     WSKLoc.expand('D09-D21, D60') -> ['D09', …, 'D21', 'D60']
     WSKLoc.fill(pattern, values)
*/
(function () {
  'use strict';
  var DEF = {
    segs: [{ seg: 'RACK', mask: 'D99' }, { seg: 'POSITION', mask: '999' }, { seg: 'HIGH', mask: '9|A' }, { seg: 'LOCATION', mask: '9' }],
    display: '{RACK}-{POSITION}-{HIGH}{LOCATION}',
    barcode: '{RACK}{POSITION}{HIGH}{LOCATION}',
    zones: [{ id: 'ZON-PICK', name: 'Picking', seg: 'HIGH', mask: '9' }, { id: 'ZON-BULK', name: 'Bulk', seg: 'HIGH', mask: 'A' }]
  };
  var cfg = null;

  function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function maskRe(mask) {
    return String(mask).split('|').map(function (m) {
      return m.trim().split('').map(function (ch) { return ch === '9' ? '\\d' : ch === 'A' ? '[A-Z]' : escRe(ch); }).join('');
    }).join('|');
  }
  function pattern(p, segs) {
    var names = [];
    var src = p.split(/(\{[A-Z_]+\})/).map(function (part) {
      var m = /^\{([A-Z_]+)\}$/.exec(part);
      if (!m) return escRe(part);
      var s = segs.find(function (x) { return x.seg === m[1]; });
      if (!s) return '';
      names.push(s.seg);
      return '(' + maskRe(s.mask) + ')';
    }).join('');
    return { re: new RegExp('^' + src + '$'), names: names };
  }
  function build(segs, display, barcode, zones) {
    var compact = segs.map(function (s) { return '{' + s.seg + '}'; }).join('');
    return {
      segs: segs, display: display, barcode: barcode, zones: zones,
      rackSeg: (segs.find(function (s) { return s.seg === 'RACK'; }) || segs[0]).seg,
      res: [pattern(display, segs), pattern(barcode, segs), pattern(compact, segs)]
    };
  }
  cfg = build(DEF.segs, DEF.display, DEF.barcode, DEF.zones);

  function fill(p, v) { return String(p).replace(/\{([A-Z_]+)\}/g, function (m, n) { return v[n] == null ? '' : v[n]; }); }
  function zoneOf(values) {
    for (var i = 0; i < cfg.zones.length; i++) {
      var z = cfg.zones[i], v = values[z.seg];
      if (v != null && new RegExp('^(?:' + maskRe(z.mask) + ')$').test(v)) return { id: z.id, name: z.name };
    }
    return null;
  }
  function parse(text) {
    var s = String(text == null ? '' : text).toUpperCase().replace(/\s+/g, '-').replace(/-+/g, '-').trim();
    var tries = [s, s.replace(/[^A-Z0-9]/g, '')];
    for (var t = 0; t < tries.length; t++) {
      for (var i = 0; i < cfg.res.length; i++) {
        var m = cfg.res[i].re.exec(tries[t]);
        if (!m) continue;
        var values = {};
        cfg.res[i].names.forEach(function (n, k) { values[n] = m[k + 1]; });
        return { code: fill(cfg.display, values), barcode: fill(cfg.barcode, values), rack: values[cfg.rackSeg], values: values, zone: zoneOf(values) };
      }
    }
    return null;
  }

  /* 'D09-D21, D51-D54, D60' / '1-4' / 'A-D' / '000-040' -> list */
  function expand(spec) {
    var out = [];
    String(spec == null ? '' : spec).split(/[,;]/).forEach(function (tok) {
      tok = tok.trim().toUpperCase();
      if (!tok) return;
      var m = /^([A-Z]*)(\d+)\s*-\s*([A-Z]*)(\d+)$/.exec(tok);
      if (m) {
        var w = m[2].length, a = +m[2], b = +m[4];
        for (var n = a; n <= b && out.length < 5000; n++) out.push(m[1] + String(n).padStart(w, '0'));
        return;
      }
      m = /^([A-Z])\s*-\s*([A-Z])$/.exec(tok);
      if (m) { for (var c = m[1].charCodeAt(0); c <= m[2].charCodeAt(0); c++) out.push(String.fromCharCode(c)); return; }
      out.push(tok);
    });
    return out;
  }

  function load() {
    return WSKStore.tables(['Settings', 'LocationFormat', 'Zones']).then(function (t) {
      var set = {};
      t.Settings.rows.forEach(function (r) { var k = r.Setting || r.Key; if (k) set[WSKStore.norm(k)] = r.Value; });
      var segs = t.LocationFormat.rows.filter(function (r) { return r.Segment && r.Mask; })
        .sort(function (a, b) { return (+a.Order || 0) - (+b.Order || 0); })
        .map(function (r) { return { seg: String(r.Segment).trim().toUpperCase(), mask: String(r.Mask).trim().toUpperCase() }; });
      var zones = t.Zones.rows.map(function (r) {
        var m = /^\s*([A-Z_]+)\s*:\s*(.+)$/i.exec(r.Rule || '');
        return m ? { id: r.ZoneID, name: r.Name, seg: m[1].toUpperCase(), mask: m[2].trim().toUpperCase() } : null;
      }).filter(Boolean);
      if (!segs.length) segs = DEF.segs;
      cfg = build(segs, set.locationdisplay || DEF.display, set.locationbarcode || DEF.barcode, zones.length ? zones : DEF.zones);
      return cfg;
    }).catch(function () { return cfg; });
  }

  window.WSKLoc = {
    load: load, parse: parse, expand: expand, fill: fill,
    cfg: function () { return cfg; },
    isBulk: function (p) { return !!(p && p.zone && /BULK/i.test(p.zone.id + ' ' + p.zone.name)); }
  };
})();
