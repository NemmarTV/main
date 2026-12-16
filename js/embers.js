/* Prime Forge — hero embers (decorative, pauses off-screen / hidden tab, off for reduced motion) */
(function () {
  "use strict";
  var c = document.getElementById("embers");
  if (!c || !c.getContext) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) { c.style.display = "none"; return; }
  var ctx = c.getContext("2d");
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var w = 0, h = 0, parts = [], raf = 0, last = 0, visible = true;
  var COUNT = window.innerWidth < 700 ? 22 : 48;

  function size() {
    var r = c.getBoundingClientRect();
    w = Math.max(1, r.width); h = Math.max(1, r.height);
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function spawn(p, initial) {
    p.x = Math.random() * w;
    p.y = initial ? Math.random() * h : h + 8;
    p.r = Math.random() * 1.7 + 0.6;
    p.vy = -(Math.random() * 22 + 12);
    p.vx = (Math.random() - 0.5) * 12;
    p.ph = Math.random() * 6.283;
    p.hue = 16 + Math.random() * 30; // ember orange -> gold
    return p;
  }
  function frame(t) {
    raf = 0;
    if (!visible || document.hidden) return;
    var dt = Math.min((t - last) / 1000 || 0.016, 0.05); last = t;
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      p.ph += dt * 2;
      p.x += (p.vx + Math.sin(p.ph) * 8) * dt;
      p.y += p.vy * dt;
      if (p.y < -10) spawn(p, false);
      var a = Math.max(0, Math.min(1, p.y / h)) * 0.85;
      ctx.fillStyle = "hsla(" + p.hue + ",100%,58%," + (a * 0.16).toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 4, 0, 6.283); ctx.fill();
      ctx.fillStyle = "hsla(" + p.hue + ",100%,70%," + a.toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
    }
    raf = requestAnimationFrame(frame);
  }
  function start() { if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  size();
  for (var i = 0; i < COUNT; i++) parts.push(spawn({}, true));
  if ("ResizeObserver" in window) new ResizeObserver(size).observe(c); else window.addEventListener("resize", size);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) start(); }, { threshold: 0 }).observe(c);
  }
  document.addEventListener("visibilitychange", start);
  start();
})();
