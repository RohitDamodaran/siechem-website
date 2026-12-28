/* Animated export map: a plane leaves India for each destination in turn,
   leaves a route behind it and pings the destination on arrival, then the
   cycle repeats. Skipped when the visitor prefers reduced motion. */
(function () {
  var svg = document.querySelector('.map-svg');
  if (!svg || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var NS = 'http://www.w3.org/2000/svg';
  var bases = Array.prototype.slice.call(svg.querySelectorAll('.route-base'));
  var dots = Array.prototype.slice.call(svg.querySelectorAll('circle[data-dest]'));
  // Sweep west to east of India's neighbours first, then the far markets.
  var order = [3, 2, 1, 0, 7, 6, 5, 4];
  var FLIGHT = 2300, PAUSE = 350, RESET = 1800;

  var routes = bases.map(function (base) {
    var trail = document.createElementNS(NS, 'path');
    trail.setAttribute('d', base.getAttribute('d'));
    trail.setAttribute('class', 'route-trail');
    var len = base.getTotalLength();
    trail.style.strokeDasharray = len;
    trail.style.strokeDashoffset = len;
    base.parentNode.appendChild(trail);
    var end = base.getPointAtLength(len), dot = null;
    dots.forEach(function (d) {
      if (Math.abs(d.getAttribute('cx') - end.x) < 1.5 && Math.abs(d.getAttribute('cy') - end.y) < 1.5) dot = d;
    });
    return { base: base, trail: trail, len: len, end: end, dot: dot };
  });

  var plane = document.createElementNS(NS, 'path');
  plane.setAttribute('class', 'plane');
  plane.setAttribute('d', 'M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z');
  svg.appendChild(plane);

  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function tween(ms, fn) {
    return new Promise(function (resolve) {
      var t0 = null;
      (function step(now) {
        if (t0 === null) t0 = now;
        var p = Math.min(1, (now - t0) / ms);
        fn(p);
        if (p < 1) requestAnimationFrame(step); else resolve();
      })(performance.now());
    });
  }
  function ease(p) { return 0.5 - Math.cos(Math.PI * p) / 2; }

  function place(route, p) {
    var l = route.len * p, a = route.base.getPointAtLength(Math.max(0, l - 1)), b = route.base.getPointAtLength(Math.min(route.len, l + 1));
    var ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI + 90;
    plane.setAttribute('transform', 'translate(' + b.x + ' ' + b.y + ') rotate(' + ang + ') scale(.55) translate(-12 -12)');
    route.trail.style.strokeDashoffset = route.len * (1 - p);
  }

  function ping(route) {
    var ring = document.createElementNS(NS, 'circle');
    ring.setAttribute('class', 'ripple');
    ring.setAttribute('cx', route.end.x);
    ring.setAttribute('cy', route.end.y);
    svg.appendChild(ring);
    tween(1100, function (p) {
      ring.setAttribute('r', 3.5 + 15 * p);
      ring.style.opacity = 0.7 * (1 - p);
    }).then(function () { svg.removeChild(ring); });
    if (route.dot) {
      var base = 3.5;
      tween(500, function (p) { route.dot.setAttribute('r', base + 2.5 * Math.sin(Math.PI * p)); });
    }
  }

  var running = false, visible = false;
  function loop() {
    if (running) return;
    running = true;
    (async function () {
      while (visible) {
        routes.forEach(function (r) { r.trail.style.opacity = 0; r.trail.style.strokeDashoffset = r.len; });
        for (var i = 0; i < order.length && visible; i++) {
          var route = routes[order[i]];
          route.trail.style.opacity = 0.55;
          plane.style.opacity = 1;
          await tween(FLIGHT, function (p) { place(route, ease(p)); });
          plane.style.opacity = 0;
          ping(route);
          await wait(PAUSE);
        }
        await wait(RESET);
        await tween(600, function (p) { routes.forEach(function (r) { r.trail.style.opacity = 0.55 * (1 - p); }); });
      }
      running = false;
    })();
  }

  new IntersectionObserver(function (entries) {
    visible = entries[0].isIntersecting;
    if (visible) loop();
  }, { threshold: 0.25 }).observe(svg);
})();
