/* WSK Toolbox — matrix rain (sign-in screen only). Static picture when the user prefers reduced motion. */
(function () {
  'use strict';
  var GLYPHS = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789WSK';
  var FS = 16, reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cv, ctx, cols = 0, drops = [], W = 0, H = 0, raf = 0, last = 0, running = false, active = false, bound = false;
  function g() { return GLYPHS[(Math.random() * GLYPHS.length) | 0]; }

  function size() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(W / FS);
    drops = Array.from({ length: cols }, function () { return Math.random() * -H / FS; });
    ctx.fillStyle = '#020602'; ctx.fillRect(0, 0, W, H);
    if (reduce) {
      ctx.font = FS + 'px "JetBrains Mono", monospace';
      for (var c = 0; c < cols; c++) {
        if (Math.random() < .5) continue;
        var len = (4 + Math.random() * 14) | 0, y0 = (Math.random() * H / FS) | 0;
        for (var k = 0; k < len; k++) { ctx.fillStyle = 'rgba(0,255,65,' + ((k + 1) / len * .7) + ')'; ctx.fillText(g(), c * FS, (y0 + k) * FS); }
      }
    }
  }
  function frame(ts) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    if (ts - last < 50) return;
    last = ts;
    ctx.fillStyle = 'rgba(2,6,2,.09)'; ctx.fillRect(0, 0, W, H);
    ctx.font = FS + 'px "JetBrains Mono", monospace';
    for (var c = 0; c < cols; c++) {
      var y = drops[c] * FS;
      if (y > 0) { ctx.fillStyle = '#c8ffd4'; ctx.fillText(g(), c * FS, y); ctx.fillStyle = '#00ff41'; ctx.fillText(g(), c * FS, y - FS); }
      drops[c] += 1;
      if (y > H && Math.random() > .975) drops[c] = Math.random() * -20;
    }
  }
  function start(canvas) {
    cv = canvas; ctx = cv.getContext('2d'); active = true;
    size();
    if (!bound) {
      bound = true;
      window.addEventListener('resize', function () { if (active) size(); });
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) pause(); else if (active && !reduce && !running) { running = true; raf = requestAnimationFrame(frame); }
      });
    }
    if (!reduce && !running) { running = true; raf = requestAnimationFrame(frame); }
  }
  function pause() { running = false; cancelAnimationFrame(raf); }
  function stop() { active = false; pause(); }
  window.WSKRain = { start: start, stop: stop };
})();
