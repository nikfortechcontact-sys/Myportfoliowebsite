/* NIKFORTECH footer wordmark: press-and-hold morphs the word into the N4T badge. */
(function () {
  'use strict';
  var G = {"N":{"d":"M-285.5 331V-331H-198.5L210.5 226V-331H285.5V331H198.5L-210.5 -228V331Z","w":571,"cx":366.5,"cy":-331.0},"I":{"d":"M-37.5 331V-331H37.5V331Z","w":75,"cx":118.5,"cy":-331.0},"K":{"d":"M-282.5 331V-331H-207.5V14L160.5 -331H266.5L-15.5 -65L282.5 331H188.5L-70.5 -14L-207.5 114V331Z","w":565,"cx":363.5,"cy":-331.0},"F":{"d":"M-239 331V-331H239V-259H-164V-29H195V44H-164V331Z","w":478,"cx":320.0,"cy":-331.0},"O":{"d":"M0 339Q-75 339 -137 313Q-199 287 -243.5 240Q-288 193 -312 131.5Q-336 70 -336 0Q-336 -71 -312 -132Q-288 -193 -243.5 -240Q-199 -287 -137 -313Q-75 -339 0 -339Q75 -339 137 -313Q199 -287 243.5 -240Q288 -193 312 -132Q336 -71 336 0Q336 70 312 131.5Q288 193 243.5 240Q199 287 137 313Q75 339 0 339ZM0 266Q81 266 139.5 230.5Q198 195 229.5 134.5Q261 74 261 0Q261 -75 229.5 -135Q198 -195 139.5 -230.5Q81 -266 0 -266Q-80 -266 -139 -230.5Q-198 -195 -229.5 -135Q-261 -75 -261 0Q-261 74 -229.5 134.5Q-198 195 -139 230.5Q-80 266 0 266Z","w":672,"cx":375.0,"cy":-331.0},"R":{"d":"M-277 331V-331H40Q142 -331 202.5 -275Q263 -219 263 -124Q263 -60 238.5 -22Q214 16 177 35.5Q140 55 103 64L277 331H188L28 77H-202V331ZM-202 6H27Q63 6 100 -5Q137 -16 162.5 -44.5Q188 -73 188 -124Q188 -187 145 -223.5Q102 -260 31 -260H-202Z","w":554,"cx":358.0,"cy":-331.0},"T":{"d":"M-37.5 331V-260H-268.5V-331H268.5V-260H37.5V331Z","w":537,"cx":282.5,"cy":-331.0},"E":{"d":"M-243.5 331V-331H243.5V-259H-168.5V-37H199.5V36H-168.5V259H243.5V331Z","w":487,"cx":324.5,"cy":-331.0},"C":{"d":"M10 339Q-89 339 -161 293.5Q-233 248 -271.5 171Q-310 94 -310 0Q-310 -94 -271.5 -171Q-233 -248 -161 -293.5Q-89 -339 10 -339Q85 -339 145 -312.5Q205 -286 247 -240Q289 -194 310 -133H231Q206 -194 152 -230Q98 -266 16 -266Q-64 -266 -120.5 -230.5Q-177 -195 -206 -135Q-235 -75 -235 0Q-235 74 -206 134.5Q-177 195 -120.5 230.5Q-64 266 16 266Q98 266 152 230Q206 194 231 133H310Q289 193 247 239.5Q205 286 145 312.5Q85 339 10 339Z","w":620,"cx":349.0,"cy":-331.0},"H":{"d":"M-267.5 331V-331H-192.5V-37H192.5V-331H267.5V331H192.5V36H-192.5V331Z","w":535,"cx":348.5,"cy":-331.0},"4":{"d":"M76 331V162H-240V89L38 -331H151V95H240V162H151V331ZM-170 95H76V-267Z","w":480,"cx":271.0,"cy":-331.0}};
  var WORD = 'NIKFORTECH', NS = 'http://www.w3.org/2000/svg', FILL = '#dbd8d0';
  var KEEP = { 0: 1, 6: 1 }; // N and T travel into the badge
  var STAG = 0.32, TRAVEL = 1150, HOLD_MIN = 650;
  var ctx = document.createElement('canvas').getContext('2d');
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  function cl(v) { return Math.max(0, Math.min(1, v)); }
  function sm(v) { v = cl(v); return v * v * (3 - 2 * v); }
  function ease(x) { x = cl(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function el(n, a) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); return e; }
  function f(v) { return +v.toFixed(2); }

  function Footer(D) {
    var self = this;
    this.D = D; this.mask = D.closest('.footer-word-mask');
    this.svg = null; this.pieces = []; this.u = 0; this.target = 0; this.raf = 0; this.last = 0;
    this.holdUntil = 0; this.pressed = false; this.sig = '';
    if (!this.mask) return;
    this.mask.dataset.grabbable = 'true';
    this.mask.setAttribute('aria-pressed', 'false');
    var down = function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      if (e.target.closest && e.target.closest('a,button,input,textarea,select,nav')) return;
      self.press(true);
      try { self.mask.setPointerCapture(e.pointerId); } catch (_) {}
    };
    var up = function () { self.press(false); };
    this.mask.addEventListener('pointerdown', down);
    this.mask.addEventListener('pointerup', up);
    this.mask.addEventListener('pointercancel', up);
    this.mask.addEventListener('lostpointercapture', up);
    this.mask.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) self.press(true); }
      else if (e.key === 'Escape') { self.pressed = false; self.holdUntil = 0; self.setTarget(0); }
    });
    this.mask.addEventListener('keyup', function (e) { if (e.key === 'Enter' || e.key === ' ') self.press(false); });
    this.mask.addEventListener('blur', up);
    var rebuild = function () { self.build(); };
    if (window.ResizeObserver) { this.ro = new ResizeObserver(rebuild); this.ro.observe(D); }
    this.mo = new MutationObserver(function (list) {
      var need = false;
      for (var i = 0; i < list.length; i++) {
        if (list[i].type === 'childList') { if (!self.svg || self.svg.parentNode !== D) need = true; }
        else need = true;
      }
      if (need) rebuild();
    });
    this.mo.observe(D, { childList: true, attributes: true, attributeFilter: ['style'] });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(rebuild);
    this.build();
  }
  Footer.prototype.press = function (on) {
    this.pressed = on; this.mask.dataset.held = String(on);
    this.mask.setAttribute('aria-pressed', String(on));
    if (on) { this.holdUntil = performance.now() + HOLD_MIN; this.setTarget(1); }
    else {
      var wait = Math.max(0, this.holdUntil - performance.now()), self = this;
      clearTimeout(this.rel);
      this.rel = setTimeout(function () { if (!self.pressed) self.setTarget(0); }, wait);
    }
  };
  Footer.prototype.setTarget = function (t) {
    this.target = t; this.last = performance.now();
    if (reduce && reduce.matches) { this.u = t; this.draw(); return; }
    if (!this.raf) this.raf = requestAnimationFrame(this.tick.bind(this));
  };
  Footer.prototype.tick = function (now) {
    this.raf = 0;
    var dt = Math.min(64, now - this.last); this.last = now;
    var step = dt / TRAVEL;
    this.u = this.target > this.u ? Math.min(this.target, this.u + step) : Math.max(this.target, this.u - step);
    this.draw();
    if (this.u !== this.target) this.raf = requestAnimationFrame(this.tick.bind(this));
  };
  Footer.prototype.build = function () {
    var D = this.D, cs = getComputedStyle(D), c = parseFloat(cs.fontSize), H = D.offsetHeight, W = D.offsetWidth;
    if (!c || !H || !W) return;
    var ls = parseFloat(cs.letterSpacing); if (isNaN(ls)) ls = 0;
    var sig = [c, H, W, ls, cs.fontFamily, cs.fontWeight, document.fonts && document.fonts.status].join('|');
    if (this.svg && this.svg.parentNode === D && sig === this.sig) return;
    this.sig = sig;
    ctx.font = cs.fontWeight + ' ' + c + 'px ' + cs.fontFamily; ctx.letterSpacing = ls + 'px'; ctx.fontKerning = 'normal';
    var m = ctx.measureText(WORD), asc = m.fontBoundingBoxAscent != null ? m.fontBoundingBoxAscent : .95 * c,
        desc = m.fontBoundingBoxDescent != null ? m.fontBoundingBoxDescent : .25 * c,
        base = (H - asc - desc) / 2 + asc, sc = c / 1000, capMid = base - 331 * sc;
    var RO = Math.min(capMid, H - capMid) * .97, RI = RO * 50 / 58, bsc = .0452 / 50 * RI;
    var bx = W / 2, by = capMid, K = bsc / sc;
    var gap = 90 * bsc, wN = G.N.w * bsc, w4 = G['4'].w * bsc, wT = G.T.w * bsc, tot = wN + w4 + wT + 2 * gap, x0 = bx - tot / 2;
    var slotN = x0 + wN / 2, slot4 = x0 + wN + gap + w4 / 2, slotT = x0 + wN + gap + w4 + gap + wT / 2;
    if (this.svg && this.svg.parentNode) this.svg.parentNode.removeChild(this.svg);
    var svg = el('svg', { 'aria-hidden': 'true', width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, fill: FILL });
    svg.style.cssText = 'position:absolute;left:0;top:0;overflow:visible;pointer-events:none;display:block';
    var P = [];
    for (var i = 0; i < WORD.length; i++) {
      var ch = WORD[i], g = G[ch];
      var ox = ctx.measureText(WORD.slice(0, i + 1)).width - ctx.measureText(ch).width;
      var cx = ox + g.cx * sc, cy = base + g.cy * sc;
      var grp = el('g', {}); grp.appendChild(el('path', { d: g.d, transform: 'scale(' + sc + ')' }));
      svg.appendChild(grp);
      var asm = i === 0 ? [slotN, by] : i === 6 ? [slotT, by] : [bx, by];
      P.push({ g: grp, kind: KEEP[i] ? 0 : 1, a: [cx, cy], b: asm, rot: (i % 2 ? 1 : -1) * (50 + (i * 13) % 40) });
    }
    var g4 = el('g', {}); g4.appendChild(el('path', { d: G['4'].d, transform: 'scale(' + sc + ')' })); svg.appendChild(g4);
    P.push({ g: g4, kind: 2, a: [slot4, by], b: [slot4, by], rot: 0 });
    var gr = el('g', {});
    var circ = function (r, sw) { return 'M ' + r + ' 0 A ' + r + ' ' + r + ' 0 1 ' + sw + ' ' + (-r) + ' 0 A ' + r + ' ' + r + ' 0 1 ' + sw + ' ' + r + ' 0 Z'; };
    gr.appendChild(el('path', { d: circ(RO, 1) + ' ' + circ(RI, 0), 'fill-rule': 'evenodd' })); svg.appendChild(gr);
    P.push({ g: gr, kind: 3, a: [bx, by], b: [bx, by], rot: -90 });
    this.pieces = P; this.K = K; this.svg = svg;
    D.appendChild(svg); D.dataset.nik = 'ready';
    this.draw();
  };
  Footer.prototype.draw = function () {
    var P = this.pieces, n = P.length, u = this.u, K = this.K;
    for (var i = 0; i < n; i++) {
      var p = P[i], local = ease((u * (1 + STAG) - i * STAG / (n - 1)));
      var x, y, r = 0, s = 1;
      if (p.kind === 0) { var q = sm(local); x = p.a[0] + (p.b[0] - p.a[0]) * q; y = p.a[1] + (p.b[1] - p.a[1]) * q; s = 1 + (K - 1) * q; }
      else if (p.kind === 1) { var q1 = sm(local), z = sm(local / .7); x = p.a[0] + (p.b[0] - p.a[0]) * q1 * .9; y = p.a[1] + (p.b[1] - p.a[1]) * q1 * .9; r = p.rot * q1; s = Math.max(1e-4, 1 - z); }
      else if (p.kind === 2) { x = p.b[0]; y = p.b[1]; s = Math.max(1e-4, K * sm((local - .35) / .65)); }
      else { x = p.b[0]; y = p.b[1]; s = Math.max(1e-4, sm((local - .05) / .95)); r = p.rot * (1 - sm(local)); }
      p.g.setAttribute('transform', 'translate(' + f(x) + ' ' + f(y) + ') rotate(' + f(r) + ') scale(' + f(s) + ')');
    }
  };

  function scan() {
    var list = document.querySelectorAll('.footer-word-text');
    for (var i = 0; i < list.length; i++) if (!list[i].__nik) list[i].__nik = new Footer(list[i]);
  }
  scan();
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });

  // Prevent stale Service Workers or CacheStorage from serving old site versions
  try {
    if (typeof window !== 'undefined') {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.getRegistrations().then(function (registrations) {
          for (var i = 0; i < registrations.length; i++) {
            registrations[i].unregister();
          }
        });
      }
      if ('caches' in window) {
        caches.keys().then(function (names) {
          for (var i = 0; i < names.length; i++) {
            caches.delete(names[i]);
          }
        });
      }
    }
  } catch (_) {}
})();

