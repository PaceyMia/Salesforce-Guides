/* Drifting dots behind the page that scatter away from the mouse or a finger.
   Add to any page with: <script src="assets/drift.js" defer></script>
   Switches itself off for visitors who have "reduce motion" turned on. */
(function () {
  // ---- Things you might want to tweak ----
  var DOTS_PER_SCREEN = 110;   // on a laptop-sized window; phones get fewer
  var REACH = 140;             // how close (px) the pointer gets before dots move
  var PUSH = 0.9;              // how hard dots are pushed away
  var FALL_SPEED = 0.45;       // how fast dots drift down
  var COLOURS = ['#00A1E0', '#00A1E0', '#00A1E0', '#7DD3FC', '#CBD5E1', '#F26522'];
  // ----------------------------------------

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none';
  document.body.prepend(canvas);
  document.body.classList.add('has-drift');

  var ctx = canvas.getContext('2d');
  var w = 0, h = 0, dots = [], frame = 0, last = 0;
  var pointer = { x: 0, y: 0, vx: 0, vy: 0, on: false };

  function makeDot(anywhere) {
    var depth = Math.random();             // 0 = far away, 1 = close
    return {
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : -10,
      vx: 0, vy: 0,
      size: 1 + depth * 2.6,
      fall: FALL_SPEED * (0.4 + depth),
      alpha: 0.25 + depth * 0.5,
      sway: Math.random() * 6.28,
      colour: COLOURS[Math.floor(Math.random() * COLOURS.length)]
    };
  }

  function resize() {
    var newW = innerWidth, newH = innerHeight;
    // Phones change height as the address bar hides, so keep the dots we have.
    var fresh = newW !== w;
    w = newW; h = newH;
    var ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (fresh) {
      var count = Math.round(DOTS_PER_SCREEN * Math.min(1.4, Math.max(0.5, (w * h) / 1100000)));
      dots = [];
      for (var i = 0; i < count; i++) dots.push(makeDot(true));
    }
  }

  function draw(now) {
    var step = Math.min((now - last) / 16.7, 3) || 1;   // same speed on 60Hz and 120Hz screens
    last = now;
    ctx.clearRect(0, 0, w, h);
    var slow = Math.pow(0.94, step);

    for (var i = 0; i < dots.length; i++) {
      var d = dots[i], glow = 0;
      if (pointer.on) {
        var dx = d.x - pointer.x, dy = d.y - pointer.y;
        var dist = Math.sqrt(dx * dx + dy * dy) || 1;
        if (dist < REACH) {
          glow = 1 - dist / REACH;
          d.vx += ((dx / dist) * PUSH + pointer.vx * 0.03) * glow * step;
          d.vy += ((dy / dist) * PUSH + pointer.vy * 0.03) * glow * step;
        }
      }
      d.vx *= slow; d.vy *= slow;
      d.sway += 0.012 * step;
      d.x += (d.vx + Math.sin(d.sway) * 0.25) * step;
      d.y += (d.vy + d.fall) * step;

      if (d.y > h + 10 || d.y < -40) { d.y = d.y < 0 ? h + 8 : -8; d.x = Math.random() * w; d.vx = d.vy = 0; }
      if (d.x > w + 10) d.x = -8; else if (d.x < -10) d.x = w + 8;

      ctx.globalAlpha = Math.min(1, d.alpha + glow * 0.5);
      ctx.fillStyle = d.colour;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.size * (1 + glow * 0.5), 0, 6.2832);
      ctx.fill();
    }
    pointer.vx *= slow; pointer.vy *= slow;
    frame = requestAnimationFrame(draw);
  }

  function move(x, y) {
    if (pointer.on) {
      pointer.vx = Math.max(-40, Math.min(40, x - pointer.x));
      pointer.vy = Math.max(-40, Math.min(40, y - pointer.y));
    }
    pointer.x = x; pointer.y = y; pointer.on = true;
  }

  // A tap or click sends nearby dots flying.
  function burst(x, y) {
    dots.forEach(function (d) {
      var dx = d.x - x, dy = d.y - y, dist = Math.sqrt(dx * dx + dy * dy) || 1;
      if (dist < REACH * 1.5) {
        var kick = 9 * (1 - dist / (REACH * 1.5));
        d.vx += (dx / dist) * kick;
        d.vy += (dy / dist) * kick;
      }
    });
  }

  function release() { pointer.on = false; }

  addEventListener('pointermove', function (e) { if (e.pointerType !== 'touch') move(e.clientX, e.clientY); }, { passive: true });
  addEventListener('pointerdown', function (e) { burst(e.clientX, e.clientY); }, { passive: true });
  document.documentElement.addEventListener('pointerleave', release);
  // Touch events keep firing while the page scrolls; pointer events don't.
  ['touchstart', 'touchmove'].forEach(function (type) {
    addEventListener(type, function (e) { move(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
  });
  addEventListener('touchend', release);
  addEventListener('touchcancel', release);
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', function () {
    cancelAnimationFrame(frame);
    if (!document.hidden) { last = performance.now(); frame = requestAnimationFrame(draw); }
  });

  resize();
  frame = requestAnimationFrame(draw);
})();
