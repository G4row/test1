/* WSK Toolbox — Code 128 (set B, ASCII 32–126) and QR (lib/qrcode.js, loaded on demand).
   Barcodes are drawn as SVG and sized to whole screen pixels so scanners read them from the phone. */
(function () {
  'use strict';
  var T = ["212222","222122","222221","121223","121322","131222","122213","122312","132212","221213","221312","231212","112232","122132","122231","113222","123122","123221","223211","221132","221231","213212","223112","312131","311222","321122","321221","312212","322112","322211","212123","212321","232121","111323","131123","131321","112313","132113","132311","211313","231113","231311","112133","112331","132131","113123","113321","133121","313121","211331","231131","213113","213311","213131","311123","311321","331121","312113","312311","332111","314111","221411","431111","111224","111422","121124","121421","141122","141221","112214","112412","122114","122411","142112","142211","241211","221114","413111","241112","134111","111242","121142","121241","114212","124112","124211","411212","421112","421211","212141","214121","412121","111143","111341","131141","114113","114311","411113","411311","113141","114131","311141","411131","211412","211214","211232","2331112"];

  function badChars(s) {
    return Array.from(new Set(Array.from(String(s)).filter(function (ch) { var c = ch.charCodeAt(0); return ch.length > 1 || c < 32 || c > 126; })));
  }
  function widths(text) {
    var vals = [104], sum = 104;
    Array.from(text).forEach(function (ch, i) { var v = ch.charCodeAt(0) - 32; vals.push(v); sum += v * (i + 1); });
    vals.push(sum % 103, 106);
    return vals.map(function (v) { return T[v]; }).join('').split('').map(Number);
  }
  function code128(text) {
    text = String(text == null ? '' : text);
    if (!text || badChars(text).length) return '';
    var w = widths(text), modules = w.reduce(function (a, b) { return a + b; }, 0), x = 0, bars = '';
    w.forEach(function (n, i) { if (i % 2 === 0) bars += '<rect x="' + x + '" y="0" width="' + n + '" height="60"/>'; x += n; });
    return '<svg class="c128" data-m="' + modules + '" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + modules + ' 60" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true"><g fill="#000">' + bars + '</g></svg>';
  }
  /* whole SCREEN pixels per bar keep the edges sharp (phones have 2–3 per CSS pixel) */
  function fit(root) {
    (root || document).querySelectorAll('svg.c128').forEach(function (svg) {
      var box = svg.parentElement, modules = +svg.dataset.m, dpr = window.devicePixelRatio || 1;
      var cs = getComputedStyle(box), avail = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      var dev = Math.min(Math.floor(avail * dpr / modules), Math.round(4 * dpr));
      if (dev >= 1) {
        var w = modules * dev / dpr;
        svg.style.width = w + 'px';
        svg.style.height = Math.max(svg.closest('.bc.sm') ? 44 : 80, Math.min(130, w * 0.28)) + 'px';
      } else { svg.style.width = '100%'; svg.style.height = '80px'; }
    });
  }
  var qrp = null;
  function loadQr() {
    if (window.qrcode) return Promise.resolve();
    if (!qrp) qrp = new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = 'lib/qrcode.js';
      s.onload = function () { res(); };
      s.onerror = function () { qrp = null; rej(new Error('qr_missing')); };
      document.head.appendChild(s);
    });
    return qrp;
  }
  function qr(text) {
    return loadQr().then(function () {
      qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
      var q = qrcode(0, 'M');
      q.addData(String(text), 'Byte');
      q.make();
      return q.createSvgTag({ cellSize: 6, margin: 4, scalable: true });
    });
  }
  window.addEventListener('resize', function () { fit(); });
  window.WSKCode = { code128: code128, badChars: badChars, fit: fit, qr: qr };
})();
