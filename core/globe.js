/* WSK Toolbox — matrix globe (Coffeeshop finder). A sphere of glyphs that keeps turning (infinite loop).
   With reduced motion it is drawn once and stays still. */
(function () {
  'use strict';
  var GLYPHS = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function g() { return GLYPHS[(Math.random() * GLYPHS.length) | 0]; }

  function start(cv) {
    var ctx = cv.getContext('2d'), W = 0, H = 0, R = 0, ang = 0, raf = 0, last = 0, running = true, pts = [];
    for (var lat = -80; lat <= 80; lat += 10) {
      var step = 10 / Math.max(Math.cos(lat * Math.PI / 180), .25);
      for (var lon = 0; lon < 360; lon += step) pts.push({ la: lat * Math.PI / 180, lo: lon * Math.PI / 180, ch: g() });
    }
    function size() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2), r = cv.getBoundingClientRect();
      W = r.width; H = r.height; R = Math.min(W, H) * .42;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      var cx = W / 2, cy = H / 2, tilt = .38, ct = Math.cos(tilt), st = Math.sin(tilt), fs = Math.max(8, R / 13);
      ctx.strokeStyle = 'rgba(0,255,65,.35)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
      ctx.font = fs + 'px "JetBrains Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      pts.forEach(function (p) {
        var x = Math.cos(p.la) * Math.cos(p.lo + ang), y = Math.sin(p.la), z = Math.cos(p.la) * Math.sin(p.lo + ang);
        var y2 = y * ct - z * st, z2 = y * st + z * ct;
        if (!reduce && Math.random() < .004) p.ch = g();
        if (z2 > 0) { ctx.fillStyle = z2 > .93 ? 'rgba(200,255,212,' + (.6 + .4 * z2) + ')' : 'rgba(0,255,65,' + (.25 + .75 * z2) + ')'; }
        else { ctx.fillStyle = 'rgba(0,255,65,' + (.06 + .06 * (1 + z2)) + ')'; }
        ctx.fillText(p.ch, cx + x * R, cy - y2 * R);
      });
    }
    function frame(ts) {
      if (!running) return;
      raf = requestAnimationFrame(frame);
      if (ts - last < 33) return;
      last = ts; ang += .012; draw();
    }
    size(); draw();
    window.addEventListener('resize', function () { size(); draw(); });
    if (!reduce) raf = requestAnimationFrame(frame);
    return { stop: function () { running = false; cancelAnimationFrame(raf); } };
  }
  window.WSKGlobe = { start: start };
})();
