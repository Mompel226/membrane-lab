/* ============================================================
   mem-draw.js — one drawing vocabulary for the whole Membrane Lab (memory: "do not confuse students with different
   animations"). Every picture of a molecule, a membrane or a cell in this lab comes from here, on a canvas, so a water
   molecule, a lipid or a plant cell looks the same in every station.

   TRUE SIZES (memory true-relative-sizes). The molecular pictures are drawn in nanometres, `u` model units to the
   nanometre, so all their parts keep their true sizes beside each other:
     water 0.28 nm · oxygen 0.35 · carbon dioxide 0.5 · urea 0.5 · nitrate ion 0.45 · phosphate ion 0.5 · potassium ion 0.28 ·
     magnesium ion 0.17 (with its water shell about 0.8) · glucose 0.9 · sucrose 1.2 × 0.7 · the cell membrane 5 nm thick · a protein carrier 6 nm long.
   The atoms keep the colours of the Y7 cell game (oxygen coral, hydrogen white, carbon slate, nitrogen blue); phosphorus is
   orange and potassium lilac.
   These pictures are a dark "screen" in the bright and the dark version alike, so their colours are the same in both.
   ============================================================ */
(function (global) {
  'use strict';
  var TAU = Math.PI * 2;
  function lerp(a, b, k) { return a + (b - a) * k; }
  function clamp(k) { return k < 0 ? 0 : k > 1 ? 1 : k; }
  function ease(k) { k = clamp(k); return k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; }
  function seg(t, a, b) { return t <= a ? 0 : t >= b ? 1 : (t - a) / (b - a); }
  function mixHex(a, b, k) {
    var p = function (h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; };
    var A = p(a), B = p(b);
    return 'rgb(' + Math.round(lerp(A[0], B[0], k)) + ',' + Math.round(lerp(A[1], B[1], k)) + ',' + Math.round(lerp(A[2], B[2], k)) + ')';
  }

  var C = {
    /* the screens */
    air0: '#0E1D2E', air1: '#142A40', water0: '#134463', water1: '#0D3350', edge: 'rgba(176,212,240,.28)',
    /* one colour for each liquid, in every picture: a dilute solution is blue, a concentrated solution is brown, the cytoplasm of a close-up is dark cream */
    dilute: ['#1B5476', '#123E5A'], conc: ['#6A4E28', '#4B3519'], cytoDark: ['#3C3524', '#2A2519'],
    /* atoms */
    o: ['#FFD9D2', '#FF7468', '#B83A34'], h: ['#FFFFFF', '#E6EEF5', '#94A6B6'], c: ['#C7D0DF', '#76839C', '#3E4A61'],
    n: ['#D7E7FF', '#6FA5FF', '#2D5FB8'], mg: ['#E9FFE2', '#7EDB6B', '#2F8C3A'], p: ['#FFE6C2', '#FFA63D', '#B5600C'], k: ['#F1E3FF', '#B98AF2', '#6D3DB5'], scent: ['#FFE3F1', '#FF7FBF', '#B3307E'],
    air: ['#DCE6F0', '#8FA4B8', '#51667A'],
    sugar: '#FFC95C', sugarLo: '#B9831C', sugarHi: '#FFE9B3',
    /* the membrane */
    head: ['#FFE9C4', '#E9B66D', '#A87533'], tail: 'rgba(247,231,196,.62)', core: 'rgba(120,92,54,.28)',
    /* the protein carrier */
    car: ['#BDF7E9', '#37D3B0', '#0D7A65'],
    /* a channel protein: blue, so it is never taken for a carrier */
    chan: ['#BFE6FB', '#4FA8DE', '#1B5F8E'],
    energy: '#FFE680',
    /* the cell */
    wall0: '#B9D88F', wall1: '#7FA858', wallLo: '#54773A', fibre: 'rgba(240,250,214,.5)',
    cyto0: '#F4EBD3', cyto1: '#E4D5B0', cytoLo: '#A8956D', memb: '#3A5A72',
    sap0: '#F2A6C8', sap1: '#D65E97', sapHi: '#FFD7E8', sapLo: '#963E6B',
    nuc0: '#D6C4EE', nuc1: '#9A7CC7', nucLo: '#5F4689', mito0: '#F2A468', mito1: '#DB8445', mitoLo: '#8C4519', matrix0: '#FFEAD2', matrix1: '#FBD3A6',
    gap: '#E3F0F7', soil: ['#8A6A4C', '#6E5239', '#4C3827'], glass: 'rgba(214,236,250,.55)'
  };

  /* ---------- a shaded ball: the atoms ---------- */
  function ball(g, x, y, r, c3) {
    var rg = g.createRadialGradient(x - r * .35, y - r * .4, r * .08, x, y, r);
    rg.addColorStop(0, c3[0]); rg.addColorStop(.48, c3[1]); rg.addColorStop(1, c3[2]);
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }

  /* each molecule, in nanometres: [colour, x, y, radius], drawn from the back */
  var MOL = {
    water: [['h', .083, .058, .082], ['h', -.083, .058, .082], ['o', 0, -.012, .138]],
    oxygen: [['o', -.062, 0, .138], ['o', .062, 0, .138]],
    co2: [['o', -.118, 0, .132], ['o', .118, 0, .132], ['c', 0, 0, .128]],
    urea: [['h', -.205, .108, .07], ['h', -.13, .205, .07], ['h', .205, .108, .07], ['h', .13, .205, .07], ['n', -.122, .07, .118], ['n', .122, .07, .118], ['o', 0, -.142, .13], ['c', 0, 0, .115]],
    nitrate: [['o', 0, -.135, .132], ['o', .117, .068, .132], ['o', -.117, .068, .132], ['n', 0, 0, .105]],
    phosphate: [['o', 0, -.158, .13], ['o', .158, 0, .13], ['o', 0, .158, .13], ['o', -.158, 0, .13], ['p', 0, 0, .15]],
    potassium: [['k', 0, 0, .138]],
    mg: [['mg', 0, 0, .092]],
    scent: [['scent', 0, 0, .19]],
    air: [['air', -.058, 0, .125], ['air', .058, 0, .125]]
  };
  /* A dissolved particle is drawn with its shell of water molecules (Daniel, 9 Dec 2026: "everything that is ionic should have
     water around it, glucose too ... urea is also supposed to be dissolved in water"): a few water molecules round it, each
     joined to it by a dotted line, the attraction. A positive ion turns each water molecule's oxygen towards it; a negative
     ion, and a molecule that forms hydrogen bonds with water (urea, glucose, sucrose), its hydrogens. Gases (oxygen, carbon
     dioxide, the races' scent and air) have none. Inside a channel or a carrier a particle is drawn bare (`bare`): it leaves
     its shell to pass. [the side that faces it, how many water molecules, its own half-width and half-height in nm] */
  var HYD = { mg: ['o', 5, .092, .092], potassium: ['o', 6, .138, .138], nitrate: ['h', 6, .27, .27], phosphate: ['h', 7, .29, .29],
              urea: ['h', 6, .3, .28], glucose: ['h', 8, .42, .42], sucrose: ['h', 10, .6, .33] }, GAP = .12, DOT = 'rgba(214,240,255,.95)';
  /* the solute's edge along a line from its centre at angle phi (an ellipse) [nm] */
  function edgeAt(Hd, phi) { return 1 / Math.sqrt(Math.pow(Math.cos(phi) / Hd[2], 2) + Math.pow(Math.sin(phi) / Hd[3], 2)); }
  /* where each water molecule of a shell sits [nm], how it is turned, and the two ends of its dotted line: from the solute's
     edge to the water molecule's inner edge */
  var SLOTS = {};
  function slots(name) {
    if (SLOTS[name]) return SLOTS[name];
    var Hd = HYD[name], n = Hd[1], ax = Hd[2] + .138 + GAP + .02, ay = Hd[3] + .138 + GAP + .02, at = [];
    for (var i = 0; i < n; i++) {
      var f = i / n * TAU + .3, wx = ax * Math.cos(f), wy = ay * Math.sin(f), phi = Math.atan2(wy, wx), r0 = Math.sqrt(wx * wx + wy * wy);
      at.push({ x: wx, y: wy, phi: phi, a: Hd[0] === 'o' ? phi - Math.PI / 2 : phi + Math.PI / 2, c: Math.cos(phi), s: Math.sin(phi), from: edgeAt(Hd, phi) + .01, to: r0 - .135 });
    }
    return (SLOTS[name] = at);
  }
  function dotted(g, cx, cy, from, to, k) { g.beginPath(); g.moveTo(cx * from * k, cy * from * k); g.lineTo(cx * to * k, cy * to * k); g.stroke(); }
  /* the shell as it stands now: the water molecules whose bit is set in `mask` (all of them when mask < 0); `left`: the water
     a particle leaves at a channel or a carrier, with no dotted lines (no particle is there to hold it) */
  function shellOf(g, name, edge, alpha, mask, left) {
    var at = slots(name), on = function (i) { return mask < 0 || (mask >> i) & 1; };
    if (!left) {
      g.save(); g.globalAlpha = alpha == null ? 1 : alpha; g.strokeStyle = DOT; g.lineWidth = .026; g.setLineDash([.034, .03]); g.lineCap = 'round';
      at.forEach(function (w, i) { if (on(i)) dotted(g, w.c, w.s, w.from, w.to, 1); });
      g.restore();
    }
    at.forEach(function (w, i) {
      if (!on(i)) return;
      g.save(); g.globalAlpha = alpha == null ? 1 : alpha; g.translate(w.x, w.y); g.rotate(w.a);
      if (edge) { g.fillStyle = 'rgba(52,38,24,.82)'; MOL.water.forEach(function (q) { g.beginPath(); g.arc(q[1], q[2], q[3] + .034, 0, TAU); g.fill(); }); }
      MOL.water.forEach(function (q) { ball(g, q[1], q[2], q[3], C[q[0]]); });
      g.restore();
    });
  }
  /* The water of a shell is not held there for good (Daniel, 9 Dec 2026: "show that random movement of water is being
     surrounding a particle, then moving out of the surrounding of that particle, so that the students don't think that water
     basically fully binds the particles ... they understand that water is constantly moving"). About once a second (SW.P),
     staggered from particle to particle, one water molecule leaves a shell, its dotted line fading as it moves away, while
     another arrives from the water round it, its line appearing as it takes the place (each move SW.D long, from or to SW.L nm
     away). A particle that passes through a channel or a carrier leaves its water at the membrane, where it fades (SW.SHED),
     and on the far side water molecules gather round it again one after another (SW.G apart, each SW.A long).
     A moving picture gives each particle a clock: `clock` for a particle of a simulation, `clockAt` for one a film moves itself.
     With no clock (a key, a still), or with Reduce motion, the shell stands whole. */
  var SW = { P: 1.25, D: .85, L: .46, G: .2, A: .55, SHED: .45 };
  var RM = global.matchMedia ? global.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function rnd(k) { var x = Math.sin(k * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); }
  function clock(s, i, bare) {
    var K = s.__sw || (s.__sw = []), w = K[i] || (K[i] = { t: 0, d: 1e9, now: 0, at: -1e9, st: -1e9, bare: false, fresh: false, posed: false, sx: 0, sy: 0, sa: 0 });
    /* a film that went back in time starts its particles with whole shells; a particle not drawn when it went bare (a carrier
       that draws it itself) leaves no water behind */
    if (s.t < w.now) { w.at = -1e9; w.st = -1e9; w.posed = false; }
    if (w.fresh && s.t > w.st) w.fresh = false;
    if (bare) { if (!w.bare) { w.st = s.t; w.fresh = true; w.posed = false; } w.at = s.t; }
    w.bare = !!bare; w.now = s.t; w.t = s.t + i * 2.37; w.d = s.t - w.at;
    return w;
  }
  function clockAt(t, id) { return { t: t + (id || 0) * 2.37, d: 1e9, now: t, at: -1e9, st: -1e9, bare: false }; }
  function wet(name) { return !!HYD[name]; }
  /* the order in which water gathers round a particle again: from one side and the other in turn */
  var ORDER = {};
  function order(n) {
    if (ORDER[n]) return ORDER[n];
    for (var o = [], h = Math.ceil(n / 2), q = 0; q < n; q++) o.push(q % 2 ? h + (q - 1) / 2 : q / 2);
    return (ORDER[n] = o);
  }
  /* a shell of n water molecules now: which stand in it (`mask`), and which are on the move, four numbers each: the slot, how
     far through its move (0 to 1), what it does (1 leaves in a swap, 2 arrives in a swap, 0 arrives as the water gathers again),
     and a number that gives it its own path */
  var MOVE = { mask: 0, list: [] };
  function moving(n, w) {
    var full = (1 << n) - 1, gather = (n - 1) * SW.G + SW.A, L = MOVE.list, q, j;
    L.length = 0; MOVE.mask = full;
    if (w.d < gather) {
      var o = order(n); MOVE.mask = 0;
      for (q = 0; q < n; q++) {
        var t0 = q * SW.G;
        if (w.d >= t0 + SW.A) MOVE.mask |= 1 << o[q];
        else if (w.d >= t0) L.push(o[q], (w.d - t0) / SW.A, 0, q + 101);
      }
    } else {
      var cyc = Math.floor(w.t / SW.P), ph = w.t - cyc * SW.P;
      /* a swap begins only once the shell is whole again */
      if (ph < SW.D && w.d - ph >= gather) {
        j = Math.floor(rnd(cyc) * n);
        MOVE.mask = full & ~(1 << j);
        L.push(j, ph / SW.D, 1, cyc, j, ph / SW.D, 2, cyc);
      }
    }
    return L.length || MOVE.mask !== full ? MOVE : null;
  }
  /* the water molecules on the move, in the particle's own frame: one leaves along a path of its own, its line fading, and
     turns as it goes free; then one arrives from the water on the other side, turning towards the particle, its line appearing.
     The two are never in the same place: the first has gone most of its way before the second comes near */
  function movers(c, name, mv, u, k, edge, sa) {
    var at = slots(name), Hd = HYD[name], ws = sprite('water', k * u, edge), Hw = ws.half * u, L = mv.list;
    c.save();
    c.strokeStyle = DOT; c.lineWidth = .026 * u; c.setLineDash([.034 * u, .03 * u]); c.lineCap = 'round';
    for (var m = 0; m < L.length; m += 4) {
      var sl = at[L[m]], kind = L[m + 2], out = kind === 1, z = L[m + 3], side = rnd(z * 1.7) < .5 ? -1 : 1;
      var p = kind === 1 ? clamp(L[m + 1] / .55) : kind === 2 ? clamp((L[m + 1] - .45) / .55) : L[m + 1];
      var go = out ? Math.pow(p, 1.5) : Math.pow(1 - p, 1.5), dev = out ? -side * (.15 + .35 * rnd(z * 2.3)) : side * (.8 + .35 * rnd(z * 2.9));
      var X = sl.x + SW.L * go * Math.cos(sl.phi + dev), Y = sl.y + SW.L * go * Math.sin(sl.phi + dev), r = Math.sqrt(X * X + Y * Y);
      var seen = out ? (p < .75 ? 1 : 1 - (p - .75) / .25) : Math.min(1, p / .25), line = out ? Math.max(0, 1 - p / .45) : Math.max(0, (p - .55) / .45);
      var from = edgeAt(Hd, Math.atan2(Y, X)) + .01, to = r - .135;
      if (line > 0 && to > from + .02) { c.globalAlpha = sa * line; dotted(c, X / r, Y / r, from, to, u); }
      if (seen > 0) {
        c.globalAlpha = sa * seen;
        c.save(); c.translate(X * u, Y * u); c.rotate(sl.a + (rnd(z * 3.7) - .5) * 3 * go); c.drawImage(ws.cv, -Hw, -Hw, 2 * Hw, 2 * Hw); c.restore();
      }
    }
    c.restore();
  }
  var CACHE = {};
  /* a molecule as a small picture, made once for each size on the screen, so hundreds can move at 60 frames a second */
  /* shellA: the shell as faint as a picture's faint water (active transport, the root hair cell), the particle itself whole */
  /* mask: the shell's water molecules that stand (all of them when it is missing or below 0); left: only the water a particle
     leaves at a channel or a carrier */
  function sprite(name, px, edge, bare, shellA, mask, left) {
    var hyd = HYD[name] && !bare, part = mask != null && mask >= 0;
    var key = name + (edge ? '+' : '') + (hyd ? '~' + (left ? '%' : shellA == null ? '' : shellA) + (part ? '#' + mask : '') : '') + '@' + Math.round(px);
    if (CACHE[key]) return CACHE[key];
    var R = name === 'sucrose' ? .66 : name === 'glucose' ? .5 : .33;
    if (hyd) R = Math.max(HYD[name][2], HYD[name][3]) + .48;
    var size = Math.ceil(2 * R * px) + 4;
    var cv = document.createElement('canvas'); cv.width = cv.height = size;
    var g = cv.getContext('2d'); g.translate(size / 2, size / 2); g.scale(px, px);
    if (hyd) shellOf(g, name, edge, left ? 1 : shellA, part ? mask : -1, left);
    if (left) return (CACHE[key] = { cv: cv, half: (size / 2) / px });
    if (name === 'sucrose' || name === 'glucose') sugarRing(g, name === 'sucrose');
    else {
      /* `edge`: a thin dark edge round the whole molecule, so that its pale atoms are seen on a pale ground (the cytoplasm of a whole cell) too */
      if (edge) { g.fillStyle = 'rgba(52,38,24,.82)'; MOL[name].forEach(function (a) { g.beginPath(); g.arc(a[1], a[2], a[3] + .034, 0, TAU); g.fill(); }); }
      MOL[name].forEach(function (a) { ball(g, a[1], a[2], a[3], C[a[0]]); });
    }
    return (CACHE[key] = { cv: cv, half: (size / 2) / px });
  }
  /* a sugar as its ring(s): six carbon-oxygen corners, in the amber the Y7 cell game gives sugars */
  function ring(g, cx, cy, r, n, rot) {
    g.beginPath();
    for (var i = 0; i < n; i++) { var a = rot + i * TAU / n; g[i ? 'lineTo' : 'moveTo'](cx + r * Math.cos(a), cy + r * Math.sin(a)); }
    g.closePath();
  }
  function sugarRing(g, two) {
    function one(cx, cy, r, n, rot) {
      ring(g, cx, cy, r, n, rot);
      var rg = g.createRadialGradient(cx - r * .3, cy - r * .3, r * .1, cx, cy, r * 1.15);
      rg.addColorStop(0, 'rgba(255,233,179,.46)'); rg.addColorStop(1, 'rgba(255,201,92,.14)');
      g.fillStyle = rg; g.fill();
      g.lineJoin = 'round'; g.strokeStyle = C.sugarLo; g.lineWidth = .15; g.stroke();
      g.strokeStyle = C.sugar; g.lineWidth = .095; g.stroke();
      /* the ring's oxygen */
      var a = rot + TAU / n * 1; ball(g, cx + r * Math.cos(a), cy + r * Math.sin(a), .072, C.o);
    }
    if (two) {
      g.strokeStyle = C.sugar; g.lineWidth = .085; g.beginPath(); g.moveTo(-.1, .03); g.lineTo(.13, -.03); g.stroke();
      one(-.33, .05, .27, 6, .3); one(.36, -.05, .23, 5, -.4);
    } else one(0, 0, .35, 6, .2);
  }
  /* draw molecule `name` at (x, y), turned by a, at u model units to the nanometre; w: its clock, for the water of its shell */
  function mol(c, name, x, y, a, u, alpha, edge, bare, shellA, w) {
    var T = c.getTransform(), k = T.a, mv = null;
    if (alpha != null) c.globalAlpha = alpha;
    var g0 = c.globalAlpha, sa = g0 * (shellA == null ? 1 : shellA);
    if (w && HYD[name] && !(RM && RM.matches)) {
      if (!bare) mv = moving(HYD[name][1], w);
      else {
        if (w.fresh) { w.sx = x; w.sy = y; w.sa = a; w.posed = true; w.fresh = false; }
        var f = (w.now - w.st) / SW.SHED;
        if (w.posed && f >= 0 && f < 1) {
          /* the water it has left at the membrane, fading there into the water round it */
          var lf = sprite(name, k * u, edge, false, null, -1, true), Hl = lf.half * u, cl = Math.cos(w.sa), sl = Math.sin(w.sa);
          c.globalAlpha = sa * (1 - f);
          c.transform(cl, sl, -sl, cl, w.sx, w.sy); c.drawImage(lf.cv, -Hl, -Hl, 2 * Hl, 2 * Hl); c.setTransform(T);
          c.globalAlpha = g0;
        }
      }
    }
    var sp = sprite(name, k * u, edge, bare, shellA, mv ? mv.mask : -1), H = sp.half * u;
    var cs = Math.cos(a), sn = Math.sin(a);
    c.transform(cs, sn, -sn, cs, x, y);
    if (mv && mv.list.length) movers(c, name, mv, u, k, edge, sa);
    c.drawImage(sp.cv, -H, -H, 2 * H, 2 * H);
    c.setTransform(T);
    if (alpha != null) c.globalAlpha = 1;
  }

  /* ---------- a window: its rounded edge, its ground ---------- */
  function rr(c, x, y, w, h, r) {
    c.beginPath();
    if (c.roundRect) c.roundRect(x, y, w, h, r);
    else { c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  }
  function ground(c, x, y, w, h, top, bottom) {
    var lg = c.createLinearGradient(0, y, 0, y + h);
    lg.addColorStop(0, top); lg.addColorStop(1, bottom);
    c.fillStyle = lg; c.fillRect(x, y, w, h);
  }
  function frame(c, x, y, w, h, r, paint) {
    c.save(); rr(c, x, y, w, h, r); c.clip(); paint(); c.restore();
    c.save(); rr(c, x, y, w, h, r); c.strokeStyle = C.edge; c.lineWidth = 1.2; c.stroke(); c.restore();
  }

  /* ---------- a concentration as a colour: blue for a lower concentration, grey half way, red for a higher one
     (Daniel, 25 Nov 2026: "It should be color-coded, higher and lower. Higher maybe being red and lower being blue") ---------- */
  var HEAT = [[76, 157, 255], [150, 156, 170], [255, 92, 77]];
  function heat(k, a) {
    /* the grey of "equal" is worked out with the profile (heatKs): a few particles more here or there are not a gradient */
    k = clamp(k);
    var j = k < .5 ? 0 : 1, f = k < .5 ? k * 2 : k * 2 - 1, p = HEAT[j], q = HEAT[j + 1];
    return 'rgba(' + Math.round(lerp(p[0], q[0], f)) + ',' + Math.round(lerp(p[1], q[1], f)) + ',' + Math.round(lerp(p[2], q[2], f)) + ',' + (a == null ? 1 : a) + ')';
  }
  /* each place of a profile as a colour, against the mean of the whole profile: a place that holds more than the mean is red
     for as long as it does, one that holds less is blue (the titles say the same), and the largest difference is the full colour.
     The colour comes in as the curve stops being flat (a difference from top to bottom of .35, then fully at .55), so the ups and
     downs of a few particles at equilibrium stay the grey of "equal". While a wall stands, each side is one colour: a closed
     box is well mixed, so it has one concentration, which its title names; as a lifting wall opens, the colours pass from the
     two sides to the one box with the curve (P.wall). Before 2 Dec 2026 the colour was the value itself, so the left box of the
     diffusion film, still the higher, was grey-pink at two thirds of its first concentration, and blue-grey near its wall.
     A wall the particles pass through (P.faces, its two faces: station 3's races) belongs to neither side: its places pass from
     the colour of one side to the other's as the concentration passes from one face's to the other's (4 Dec 2026: before, the
     colour changed at once in the middle of the Distance race's long doorway). With P.own (those races, 5 Dec 2026) each box is
     judged against its own two sides, as a share of the two together: full red and blue at a difference of 30 % (2 to 1), grey
     under 10 %, so a box with few particles is coloured as surely as one with many while its sides differ (Daniel, of a build
     withdrawn that day, where the 18-particle box was drawn level and grey at 13 particles against 5: "the less steep seems to
     reach equilibrium faster than the steeper") */
  function heatKs(P) {
    var v = P.values, n = v.length, m = 0, s = 0, mx = -1e9, mn = 1e9, i, out = [], wl = P.split != null ? (P.wall == null ? 1 : P.wall) : 0;
    var D = P.faces, sideOf = function (x) { return D ? (x <= D[0] ? 0 : x >= D[1] ? 1 : -1) : x < P.split ? 0 : 1; };
    for (i = 0; i < n; i++) { m += v[i] / n; mx = Math.max(mx, v[i]); mn = Math.min(mn, v[i]); }
    for (i = 0; i < n; i++) s = Math.max(s, Math.abs(v[i] - m));
    var on = clamp((mx - mn - .35) / .2), sum = [0, 0], cnt = [0, 0], dLR = 0, onW = 0, fA = 0, fB = 0;
    if (wl > 0) {
      for (i = 0; i < n; i++) { var r = sideOf(P.xs[i]); if (r >= 0) { sum[r] += v[i]; cnt[r]++; } if (D && P.xs[i] === D[0]) fA = v[i]; if (D && P.xs[i] === D[1]) fB = v[i]; }
      var mL = cnt[0] ? sum[0] / cnt[0] : 0, mR = cnt[1] ? sum[1] / cnt[1] : 0;
      dLR = mL - mR; onW = P.own ? clamp((Math.abs(dLR) / Math.max(1e-6, mL + mR) - .1) / .2) : clamp((Math.abs(dLR) - .15) / .2);
    }
    var kL = .5 + .5 * onW * (dLR < 0 ? -1 : 1);
    for (i = 0; i < n; i++) {
      /* a place 40 % as far from the mean as the furthest, or further, has the full colour, so the side that is still the
         higher reads red even where a few particles fewer are at that moment (2 Dec 2026: just after the lift, the station's
         left wall was grey-pink); only the middle of the slope, near the mean, passes through grey */
      var d = s > 0 ? (v[i] - m) / s : 0, kM = .5 + on * .5 * (d < 0 ? -1 : 1) * Math.pow(Math.min(1, Math.abs(d) / .4), .6);
      var sd = wl > 0 ? sideOf(P.xs[i]) : 0, kB = .5;
      if (wl > 0) kB = sd === 0 ? kL : sd === 1 ? 1 - kL
        : kL + (1 - 2 * kL) * (Math.abs(fA - fB) > .05 ? clamp((fA - v[i]) / (fA - fB)) : (P.xs[i] - D[0]) / (D[1] - D[0]));
      out.push(wl * kB + (1 - wl) * kM);
    }
    return out;
  }
  /* the ground of a picture, coloured by the concentration under each place, so a gradient is seen as red fading to blue */
  function heatTint(c, x0, y0, w, h, P, a) {
    var lg = c.createLinearGradient(x0, 0, x0 + w, 0), k = heatKs(P);
    P.xs.forEach(function (x, i) { lg.addColorStop(clamp(x / P.w), heat(k[i], a)); });
    c.fillStyle = lg; c.fillRect(x0, y0, w, h);
  }
  /* a graph of that concentration, under the picture: concentration up, the place across, the curve filled in the colours
     of its values. P: a profile (MemSim.profile); g = { x, y, w, h, mid?: the x of the dashed middle, band?: the two faces of
     a wall, drawn faintly between two dashed lines, max? }.
     It returns the curve's points and its base line, so that an arrow or a name can find the slope. */
  function concGraph(c, P, g) {
    var base = g.y + g.h - 10, top = g.y + 14, mx = g.max || 1.15, sc = (base - top) / mx, L = g.x + 7, R = g.x + g.w - 7;
    var pts = P.xs.map(function (x, i) { return [lerp(L, R, x / P.w), base - Math.min(mx, Math.max(0, P.values[i])) * sc]; });
    frame(c, g.x, g.y, g.w, g.h, 10, function () {
      ground(c, g.x, g.y, g.w, g.h, '#152330', '#0F1A24');
      if (g.mid != null) {
        var xm = lerp(L, R, g.mid / P.w);
        c.strokeStyle = 'rgba(190,220,245,.35)'; c.lineWidth = 1; c.setLineDash([3, 5]);
        c.beginPath(); c.moveTo(xm, g.y); c.lineTo(xm, g.y + g.h); c.stroke(); c.setLineDash([]);
      }
      if (g.band) {
        var b0 = lerp(L, R, g.band[0] / P.w), b1 = lerp(L, R, g.band[1] / P.w);
        c.fillStyle = 'rgba(190,210,230,.1)'; c.fillRect(b0, g.y, b1 - b0, g.h);
        c.strokeStyle = 'rgba(190,210,230,.42)'; c.lineWidth = 1; c.setLineDash([3, 5]);
        c.beginPath(); c.moveTo(b0, g.y); c.lineTo(b0, g.y + g.h); c.moveTo(b1, g.y); c.lineTo(b1, g.y + g.h); c.stroke(); c.setLineDash([]);
      }
      var lg = c.createLinearGradient(L, 0, R, 0), k = heatKs(P);
      P.xs.forEach(function (x, i) { lg.addColorStop(clamp(x / P.w), heat(k[i], .85)); });
      c.beginPath(); c.moveTo(L, base); pts.forEach(function (p) { c.lineTo(p[0], p[1]); }); c.lineTo(R, base); c.closePath();
      c.fillStyle = lg; c.fill();
      c.strokeStyle = '#FFFFFF'; c.lineWidth = 2; c.lineJoin = 'round';
      c.beginPath(); pts.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); c.stroke();
      c.strokeStyle = 'rgba(224,236,246,.75)'; c.lineWidth = 1.3;
      c.beginPath(); c.moveTo(L, top - 8); c.lineTo(L, base); c.lineTo(R, base); c.stroke();
    });
    return { pts: pts, base: base, top: top, L: L, R: R };
  }
  /* the slope of that graph, from the higher concentration down to the lower: { a: [x, y], b: [x, y] }, or null if it is flat */
  function slopeOf(G, P) {
    var v = P.values, mx = -1e9, mn = 1e9, i, a = -1, b = -1;
    for (i = 0; i < v.length; i++) { mx = Math.max(mx, v[i]); mn = Math.min(mn, v[i]); }
    if (mx - mn < .45) return null;          /* the ups and downs of a few particles are not a slope */
    for (i = 0; i < v.length; i++) if (v[i] >= mn + .8 * (mx - mn)) a = i;
    for (i = a + 1; i < v.length; i++) if (v[i] <= mn + .2 * (mx - mn)) { b = i; break; }
    if (a < 0 || b < 0 || b - a < 1) return null;
    /* a drop at a wall is a step (its two points 0.02 px apart): the arrow still spans 40 px, from the higher level down to the lower */
    while (G.pts[b][0] - G.pts[a][0] < 40 && (a > 0 || b < G.pts.length - 1)) { if (a > 0) a--; if (b < G.pts.length - 1 && G.pts[b][0] - G.pts[a][0] < 40) b++; }
    return { a: G.pts[a], b: G.pts[b] };
  }

  /* ---------- a movement arrow: one filled shape, a fixed head, the shaft as wide as the rate
     (memory concentration-pictures-equal-volumes: "never line arrows, whose heads scale with the line width") ---------- */
  function arrow(c, x0, y0, x1, y1, w, fill, o) {
    o = o || {};
    var dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy); if (L < 1) return;
    var ux = dx / L, uy = dy / L, nx = -uy, ny = ux, hL = o.head || Math.max(13, w * 1.5), hW = o.headW || Math.max(10, w * 1.25);
    if (hL > L * .7) { var q = L * .7 / hL; hL *= q; hW *= q; }
    var bx = x1 - ux * hL, by = y1 - uy * hL, s = w / 2;
    c.beginPath();
    c.moveTo(x0 + nx * s, y0 + ny * s); c.lineTo(bx + nx * s, by + ny * s); c.lineTo(bx + nx * hW, by + ny * hW);
    c.lineTo(x1, y1); c.lineTo(bx - nx * hW, by - ny * hW); c.lineTo(bx - nx * s, by - ny * s); c.lineTo(x0 - nx * s, y0 - ny * s);
    c.closePath();
    if (o.halo !== false) { c.strokeStyle = o.halo || 'rgba(9,18,28,.75)'; c.lineWidth = 3; c.lineJoin = 'round'; c.stroke(); }
    c.fillStyle = fill; c.fill();
  }

  /* ---------- the cell membrane: a phospholipid bilayer, 5 nm thick, on its side or upright ----------
     Every lipid is a head and two tails; the heads face the water on each side, the tails meet in the middle. It is drawn
     once for each size and kept, because it does not change. */
  var LAYER = {};
  function lipidLayer(len, u, px) {
    var key = Math.round(len) + '|' + u + '|' + Math.round(px);
    if (LAYER[key]) return LAYER[key];
    var T = 5 * u, pad = 2, cv = document.createElement('canvas');
    cv.width = Math.ceil((T + 2 * pad) * px); cv.height = Math.ceil(len * px);
    var g = cv.getContext('2d'); g.scale(px, px); g.translate(pad + T / 2, 0);
    var r = MemR(11), sp = .76 * u, hR = .36 * u;
    /* the fatty middle: a soft band */
    var lg = g.createLinearGradient(-T / 2, 0, T / 2, 0);
    lg.addColorStop(0, 'rgba(90,68,40,.0)'); lg.addColorStop(.2, 'rgba(120,92,54,.34)'); lg.addColorStop(.5, 'rgba(120,92,54,.5)'); lg.addColorStop(.8, 'rgba(120,92,54,.34)'); lg.addColorStop(1, 'rgba(90,68,40,0)');
    g.fillStyle = lg; g.fillRect(-T / 2, 0, T, len);
    [-1, 1].forEach(function (side) {
      g.lineCap = 'round'; g.lineWidth = .13 * u; g.strokeStyle = C.tail;
      for (var y = -sp + r() * sp * .4; y < len + sp; y += sp) {
        var hx = side * (T / 2 - hR), yy = y + (r() - .5) * .14 * u;
        [-.15, .15].forEach(function (o) {
          var y0 = yy + o * u, w = (r() - .5) * .22 * u;
          g.beginPath(); g.moveTo(hx, y0);
          g.bezierCurveTo(hx - side * .7 * u, y0 + w, hx - side * 1.15 * u, y0 - w, hx - side * (1.9 + r() * .22) * u, y0 + w * .6);
          g.stroke();
        });
        ball(g, hx, yy, hR, C.head);
      }
    });
    return (LAYER[key] = { cv: cv, w: T + 2 * pad });
  }
  function MemR(seed) { return global.MemSim ? global.MemSim.rng(seed) : Math.random; }
  /* an upright membrane centred on x, from y0 to y1 */
  function bilayer(c, x, y0, y1, u) {
    var k = c.getTransform().a, L = lipidLayer(y1 - y0, u, k);
    c.drawImage(L.cv, x - L.w / 2, y0, L.w, y1 - y0);
  }

  /* ---------- a protein carrier, seen cut through, across a membrane ----------
     Two halves round a pocket. `open` 0: the pocket faces the left; 1: it faces the right; the halves swing, the protein
     does not move. A carrier is never an open tube (that is a channel): the side the pocket does not face is SHUT, and
     halfway through the change both sides are shut, with the ion held inside. `glow` is the energy from respiration,
     shown as light at the moment the shape changes. o: { mid, gap }: half the pocket's height at its middle and at its open
     end, in nanometres, where the ions are drawn larger than the membrane; site: the colour of the place in the pocket that holds its
     one kind of ion, where several kinds of carrier stand in one picture. */
  function carrier(c, x, y, u, open, glow, o) {
    var hw = 3.05 * u, hh = 2.5 * u, gap = (o && o.gap || .86) * u, pm = (o && o.mid || .56) * u, pn = pm * .893, k = ease(open), gL = gap * clamp(1 - 2 * k), gR = gap * clamp(2 * k - 1);
    function half(sgn) {
      c.beginPath();
      c.moveTo(x - hw, y + sgn * gL);
      c.bezierCurveTo(x - hw * .6, y + sgn * gL, x - hw * .22, y + sgn * pn, x, y + sgn * pm);
      c.bezierCurveTo(x + hw * .22, y + sgn * pn, x + hw * .6, y + sgn * gR, x + hw, y + sgn * gR);
      c.bezierCurveTo(x + hw * 1.08, y + sgn * (hh * .6), x + hw * .78, y + sgn * hh, x + hw * .38, y + sgn * hh);
      c.bezierCurveTo(x + hw * .12, y + sgn * (hh * 1.09), x - hw * .12, y + sgn * (hh * 1.09), x - hw * .38, y + sgn * hh);
      c.bezierCurveTo(x - hw * .78, y + sgn * hh, x - hw * 1.08, y + sgn * (hh * .6), x - hw, y + sgn * gL);
      c.closePath();
    }
    /* the pocket holds solution, from the outside on the left to the cytoplasm on the right: without it the lipids of the membrane showed
       through, as if the ion crossed between them (29 Nov 2026) */
    c.beginPath(); c.moveTo(x - hw, y - gL);
    c.bezierCurveTo(x - hw * .6, y - gL, x - hw * .22, y - pn, x, y - pm);
    c.bezierCurveTo(x + hw * .22, y - pn, x + hw * .6, y - gR, x + hw, y - gR);
    c.lineTo(x + hw, y + gR);
    c.bezierCurveTo(x + hw * .6, y + gR, x + hw * .22, y + pn, x, y + pm);
    c.bezierCurveTo(x - hw * .22, y + pn, x - hw * .6, y + gL, x - hw, y + gL); c.closePath();
    var pg = c.createLinearGradient(x - hw, 0, x + hw, 0); pg.addColorStop(0, C.water0); pg.addColorStop(.5, C.water1); pg.addColorStop(1, C.cytoDark[0]);
    c.fillStyle = pg; c.fill();
    [-1, 1].forEach(function (s) {
      half(s);
      var lg = c.createLinearGradient(x, y + s * hh, x, y + s * .3 * u);
      lg.addColorStop(0, C.car[1]); lg.addColorStop(.55, C.car[1]); lg.addColorStop(1, C.car[2]);
      c.fillStyle = lg; c.fill();
      c.strokeStyle = C.car[0]; c.lineWidth = .1 * u; c.stroke();
      /* the protein's folds, a few soft curves on its surface */
      c.save(); half(s); c.clip(); c.strokeStyle = 'rgba(214,255,245,.3)'; c.lineWidth = .13 * u; c.lineCap = 'round';
      for (var i = -2; i <= 2; i++) {
        c.beginPath(); var bx = x + i * .92 * u;
        c.moveTo(bx - .6 * u, y + s * 2.2 * u); c.bezierCurveTo(bx + .5 * u, y + s * 1.9 * u, bx - .5 * u, y + s * 1.3 * u, bx + .5 * u, y + s * .9 * u); c.stroke();
      }
      c.restore();
      if (o && o.site) {
        c.save(); half(s); c.clip(); c.fillStyle = o.site; c.beginPath(); c.ellipse(x, y + s * (pm + .16 * u), 1.35 * u, .62 * u, 0, 0, TAU); c.fill(); c.restore();
        half(s); c.strokeStyle = C.car[0]; c.lineWidth = .1 * u; c.stroke();
      }
      /* the energy from respiration: light in the protein itself, never over the lipids beside it */
      if (glow > .01) {
        c.save(); half(s); c.clip(); c.globalCompositeOperation = 'lighter';
        var rg = c.createRadialGradient(x, y, u * .4, x, y, u * 3.6);
        rg.addColorStop(0, 'rgba(255,226,120,' + (.55 * glow).toFixed(3) + ')'); rg.addColorStop(1, 'rgba(255,226,120,' + (.08 * glow).toFixed(3) + ')');
        c.fillStyle = rg; c.fillRect(x - hw * 1.2, y - hh * 1.2, hw * 2.4, hh * 2.4); c.restore();
      }
    });
  }

  /* ---------- a channel protein, seen cut through, across a membrane ----------
     Two halves round a narrow pore that is open at BOTH ends: a particle passes through in single file, by diffusion, with
     no energy. o: { hh: half its height, mouth: half the width of the pore at its ends, pore: at its waist }, in nanometres. */
  function channel(c, x, y, u, o) {
    o = o || {};
    var hw = 2.72 * u, hh = (o.hh || .98) * u, m = (o.mouth || .52) * u, p = (o.pore || .17) * u, r = Math.min(hh - m, .34 * u);
    /* one barrel across the membrane, cut through: its two walls, and the pore between them, narrow at the waist */
    function half(sgn) {
      c.beginPath();
      c.moveTo(x - hw, y + sgn * m);
      c.bezierCurveTo(x - hw * .6, y + sgn * m, x - hw * .32, y + sgn * p, x, y + sgn * p);
      c.bezierCurveTo(x + hw * .32, y + sgn * p, x + hw * .6, y + sgn * m, x + hw, y + sgn * m);
      c.lineTo(x + hw, y + sgn * (hh - r));
      c.quadraticCurveTo(x + hw, y + sgn * hh, x + hw - r, y + sgn * hh);
      c.lineTo(x - hw + r, y + sgn * hh);
      c.quadraticCurveTo(x - hw, y + sgn * hh, x - hw, y + sgn * (hh - r));
      c.closePath();
    }
    /* the pore is full of water, so no lipid shows through it */
    c.fillStyle = C.water1; c.fillRect(x - hw, y - m - 1, 2 * hw, 2 * m + 2);
    [-1, 1].forEach(function (s) {
      half(s);
      var lg = c.createLinearGradient(x, y + s * hh, x, y + s * p);
      lg.addColorStop(0, C.chan[1]); lg.addColorStop(.55, C.chan[1]); lg.addColorStop(1, C.chan[2]);
      c.fillStyle = lg; c.fill();
      c.strokeStyle = C.chan[0]; c.lineWidth = Math.max(.7, .07 * u); c.stroke();
    });
  }

  /* ---------- the cell wall in a close-up: a band with a hard edge, its cellulose fibres along it. It lets particles through. ---------- */
  function wallBand(c, x0, x1, y0, y1) {
    var lg = c.createLinearGradient(x0, 0, x1, 0);
    lg.addColorStop(0, '#5C8444'); lg.addColorStop(.5, '#79A154'); lg.addColorStop(1, '#5C8444');
    c.fillStyle = lg; c.fillRect(x0, y0, x1 - x0, y1 - y0);
    c.strokeStyle = C.fibre; c.lineWidth = 1.1; c.lineCap = 'round';
    for (var x = x0 + 5, n = 0; x < x1 - 2; x += 6.4, n++) {
      c.beginPath();
      for (var y = y0; y <= y1; y += 12) { var xx = x + 1.5 * Math.sin(y * .05 + n * 1.7); if (y === y0) c.moveTo(xx, y); else c.lineTo(xx, y); }
      c.stroke();
    }
    c.strokeStyle = C.wallLo; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0, y1); c.moveTo(x1, y0); c.lineTo(x1, y1); c.stroke();
  }

  /* ---------- the wall of station 3's races (MemSim.raceWall): metal bars with gaps, in the metal of the races' walls since
     22 Nov 2026; a solid stretch is one long bar. bars: [{ x0, y0, x1, y1 }]; H: the height of the box ---------- */
  function barWall(c, bars, H) {
    bars.forEach(function (b) {
      var y0 = Math.max(0, b.y0), y1 = Math.min(H, b.y1), lg = c.createLinearGradient(b.x0, 0, b.x1, 0);
      lg.addColorStop(0, '#7E93A8'); lg.addColorStop(.5, '#C9D7E3'); lg.addColorStop(1, '#6E8499');
      c.fillStyle = lg; c.fillRect(b.x0, y0, b.x1 - b.x0, y1 - y0);
      c.strokeStyle = 'rgba(40,58,76,.55)'; c.lineWidth = 1; c.strokeRect(b.x0 + .5, y0 + .5, b.x1 - b.x0 - 1, y1 - y0 - 1);
    });
  }

  /* ---------- a mitochondrion ----------
     Every mitochondrion of this lab, whole (mito) or only its side (mitoEdge), has the same two membranes, drawn from the same
     parts (Daniel, 30 Nov 2026: "they tend to not be standardized ... improve the membranes, particularly inside"; before, the
     inner membrane was a smooth oval with separate teeth in it). The outer membrane is smooth. The inner membrane is ONE line:
     it keeps a narrow space from the outer one, and it folds inwards from each side in turn; these folds are the cristae. Each
     is open, at a narrow neck, to the space between the membranes, so the inside of a fold has the colour of that space;
     none is straight, and its end is round (electron tomography: Frey and Mannella 2000, Trends Biochem Sci 25:319).
     A real mitochondrion has many more cristae, and they are thinner. MT holds the proportions, in shares of the width: its
     length, the space between the membranes, a fold, its neck and how far the membrane curves in to it. In a whole cell, where a
     mitochondrion is only about 15 px wide on the screen, it is the same drawing with fewer, wider folds (MS), so that its two
     membranes and the space between them can still be seen. */
  var MT = { long: 2.3, gap: .066, fold: .094, neck: .05, lip: .078 }, MS = { gap: .095, fold: .125, neck: .07, lip: .085 };
  /* one crista, as the points of its line: from one side of its neck, round its end, to the other side. (x, y) is the middle of
     its neck, (ax, ay) the way it goes, d how deep, W the width of the mitochondrion, lean and bend how far its end and its
     middle stand to the side (shares of the width), T the proportions */
  function crista(pts, x, y, ax, ay, d, W, lean, bend, T) {
    var w = W * T.fold, nk = W * T.neck, lip = W * T.lip, tx = ay, ty = -ax, m = d - w * .52, i, s;
    function at(s, h) { var q = Math.max(0, s / d), o = W * (lean * q * q + bend * Math.sin(Math.PI * q)) + h; pts.push([x + ax * s + tx * o, y + ay * s + ty * o]); }
    function half(s) { return lerp(nk, w, ease(seg(s, lip, lip + d * .5))) / 2 + lip * .55 * Math.pow(1 - seg(s, 0, lip), 2); }
    for (i = 0; i <= 8; i++) { s = lerp(lip * .28, m, i / 8); at(s, -half(s)); }
    for (i = 1; i < 8; i++) { s = Math.PI * i / 8; at(m + w * .54 * Math.sin(s), -w * .54 * Math.cos(s)); }
    for (i = 8; i >= 0; i--) { s = lerp(lip * .28, m, i / 8); at(s, half(s)); }
  }
  /* the cristae of a whole mitochondrion, from its left end to its right end: [where along it, from -1 to 1; from which side, -1
     above and 1 below; how deep, a share of the width inside; lean and bend, shares of the width] */
  var FOLDS = [[-1, -1, .56, -.07, .02], [-.79, 1, .67, .02, .02], [-.57, -1, .8, -.02, .03], [-.35, 1, .72, .03, -.02], [-.13, -1, .6, .02, .02],
               [.09, 1, .8, -.03, -.03], [.31, -1, .73, .02, -.025], [.54, 1, .61, .02, .03], [.77, -1, .76, -.02, .02], [1, 1, .56, -.07, -.02]],
      FEWER = [[-.84, 1, .58, -.02, .02], [-.5, -1, .74, .02, .02], [-.17, 1, .66, -.02, .02], [.17, -1, .74, .02, -.02], [.5, 1, .72, -.02, .02], [.84, -1, .58, -.02, -.02]];
  /* the inner membrane of a whole mitochondrion 1 wide, its middle at (0, 0) */
  function inner(T, folds) {
    var r = .5 - T.gap, xc = MT.long / 2 - .5, X = xc + r * .6, pts = [], e = T.neck / 2 + T.lip;
    function past(x) { return x < -xc ? x + xc : x > xc ? x - xc : 0; }          /* how far a place is into a round end */
    function yb(x) { var o = past(x); return Math.sqrt(Math.max(0, r * r - o * o)); }
    /* one side of it, from end to end: s runs along the line, the top from left to right and the bottom back */
    [-1, 1].forEach(function (sg) {
      var list = folds.filter(function (f) { return f[1] === sg; }).map(function (f) { return { s: -sg * f[0] * X, f: f }; }).sort(function (a, b) { return a.s - b.s; });
      var along = [], k, c = 0;
      function put(s) { pts.push([-sg * s, sg * yb(s)]); }
      for (k = 0; k <= 10; k++) along.push(-xc - r * Math.cos(Math.PI / 2 * k / 10));
      for (k = 1; k < 24; k++) along.push(lerp(-xc, xc, k / 24));
      for (k = 0; k <= 10; k++) along.push(xc + r * Math.sin(Math.PI / 2 * k / 10));
      along.forEach(function (s) {
        while (c < list.length && s > list[c].s - e) {
          var q = list[c++], h = yb(q.s), f = q.f, nx = past(q.s) / r * .3;
          put(q.s - e);
          /* at a round end a fold turns a little towards the middle of the end */
          crista(pts, -sg * q.s, sg * h, sg * nx, -sg * Math.sqrt(1 - nx * nx), f[2] * 2 * h, 1, f[3], f[4], T);
          put(q.s + e);
        }
        if (!list.some(function (q) { return Math.abs(s - q.s) <= e; })) put(s);
      });
    });
    return pts;
  }
  var INNER = inner(MT, FOLDS), INNER_S = inner(MS, FEWER);
  /* the colours: the space between the membranes and the inside of the cristae; the matrix */
  function mitoFill(c, k0, k1, g) { var l = c.createLinearGradient(g[0], g[1], g[2], g[3]); l.addColorStop(0, k0); l.addColorStop(1, k1); return l; }

  /* a whole mitochondrion, W wide and MT.long times as long */
  function mito(c, x, y, W, rot, glow) {
    var l = MT.long, g = [0, -.5, 0, .5];
    c.save(); c.translate(x, y); c.rotate(rot || 0); c.scale(W, W);
    if (glow > .01) {
      c.save(); c.globalCompositeOperation = 'lighter';
      var gl = c.createRadialGradient(0, 0, .2, 0, 0, l * .9);
      gl.addColorStop(0, 'rgba(255,230,128,' + (.55 * glow).toFixed(3) + ')'); gl.addColorStop(1, 'rgba(255,230,128,0)');
      c.fillStyle = gl; c.beginPath(); c.arc(0, 0, l * .9, 0, TAU); c.fill(); c.restore();
    }
    c.lineJoin = 'round'; c.strokeStyle = C.mitoLo;
    rr(c, -l / 2, -.5, l, 1, .5); c.fillStyle = mitoFill(c, C.mito0, C.mito1, g); c.fill(); c.lineWidth = Math.max(.7 / W, .04); c.stroke();
    polyPath(c, W < 20 ? INNER_S : INNER); c.fillStyle = mitoFill(c, C.matrix0, C.matrix1, g); c.fill(); c.lineWidth = Math.max(.42 / W, .026); c.stroke();
    c.restore();
  }

  /* only the side of a mitochondrion, in a picture of molecules. It is about 1000 nm long, so at the scale of a membrane only a
     part of its side fits. E = { x, y, r }: the circle of that side, with its centre outside the picture. It is the same
     mitochondrion, larger; only the cristae of this side are drawn, each to its round end, so a reader sees the membrane fold
     (an independent read, 30 Nov 2026: folds that left the picture looked like walls between closed rooms):
     [how far to the side of the line to the middle of the part that is seen, how deep, lean, bend] */
  var EDGE = { w: 138, phi: Math.PI * 1.215, far: 100,
    near: [[-146, 44, .02, .03], [-106, 62, .02, -.03], [-65, 50, -.02, .03], [-24, 88, .03, -.03], [17, 64, -.02, .03], [58, 92, .02, .03], [98, 56, .02, -.03], [138, 50, -.02, .03]] }, SIDES = {};
  function mitoSide(E) {
    var key = [E.x, E.y, E.r].join(' '); if (SIDES[key]) return SIDES[key];
    var W = EDGE.w, R = E.r - W * MT.gap, ux = Math.cos(EDGE.phi), uy = Math.sin(EDGE.phi), pts = [], e = W * (MT.neck / 2 + MT.lip), i = 0;
    function P(q, k) { return [E.x + ux * k - uy * q, E.y + uy * k + ux * q]; }          /* q to the side of that line, k along it from the circle's centre */
    function kb(q) { return Math.sqrt(R * R - q * q); }
    for (var q = -190; q <= 190; q += 6) {
      while (i < EDGE.near.length && q > EDGE.near[i][0] - e) {
        var f = EDGE.near[i++];
        var b = P(f[0], kb(f[0]));
        pts.push(P(f[0] - e, kb(f[0] - e))); crista(pts, b[0], b[1], -ux, -uy, f[1], W, f[2], f[3], MT); pts.push(P(f[0] + e, kb(f[0] + e)));
      }
      if (!EDGE.near.some(function (g) { return Math.abs(q - g[0]) <= e; })) pts.push(P(q, kb(q)));
    }
    pts.push(P(190, EDGE.far), P(-190, EDGE.far));          /* the rest of the matrix, outside the picture */
    return (SIDES[key] = pts);
  }
  function mitoEdge(c, E, glow) {
    var x = E.x, y = E.y, R = E.r, g = [x - R * .9, y - R * .75, x - R * .35, y - R * .25];
    c.save();
    c.lineJoin = 'round'; c.strokeStyle = C.mitoLo;
    c.beginPath(); c.arc(x, y, R, 0, TAU); c.fillStyle = mitoFill(c, C.mito0, C.mito1, g); c.fill(); c.lineWidth = 3.2; c.stroke();
    c.beginPath(); c.arc(x, y, R - 1.6, 0, TAU); c.clip();
    polyPath(c, mitoSide(E)); c.fillStyle = mitoFill(c, C.matrix0, C.matrix1, g); c.fill(); c.lineWidth = 2.6; c.stroke();
    if (glow > .01) {
      c.globalCompositeOperation = 'lighter';
      var gl = c.createRadialGradient(x, y, R * .7, x, y, R);
      gl.addColorStop(0, 'rgba(255,214,110,' + (.08 * glow).toFixed(3) + ')'); gl.addColorStop(1, 'rgba(255,226,130,' + (.36 * glow).toFixed(3) + ')');
      c.fillStyle = gl; c.fillRect(x - R, y - R, 2 * R, 2 * R);
    }
    c.restore();
  }

  /* ---------- the outline of a plant cell ----------
     A rounded box, as a list of points, so the wall and the shrinking contents can be worked out point by point. */
  /* a box's sides bowed by k of its half-widths at their middles (k > 0 out, k < 0 in), and not at all at its corners */
  function bend(pts, cx, cy, k) {
    return pts.map(function (p) { var f = 1 + k * Math.pow(Math.cos(2 * p[2]), 2); return [cx + (p[0] - cx) * f, cy + (p[1] - cy) * f, p[2]]; });
  }
  function boxPts(cx, cy, a, b, e, n) {
    var pts = [];
    for (var i = 0; i < n; i++) {
      var th = i / n * TAU, cs = Math.cos(th), sn = Math.sin(th);
      pts.push([cx + a * Math.sign(cs) * Math.pow(Math.abs(cs), 2 / e), cy + b * Math.sign(sn) * Math.pow(Math.abs(sn), 2 / e), th]);
    }
    return pts;
  }
  function polyPath(c, pts) {
    c.beginPath();
    /* a smooth line through the points */
    var n = pts.length;
    c.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
    for (var i = 0; i < n; i++) { var p = pts[i], q = pts[(i + 1) % n]; c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
    c.closePath();
  }

  function polyArea(pts) { var a = 0; for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) a += (pts[j][0] + pts[i][0]) * (pts[j][1] - pts[i][1]); return Math.abs(a / 2); }
  /* where a shape is widest, in one piece, between the heights y - h and y + h: [left, right] */
  function across(pts, y, h) {
    function at(yy) {
      var xs = [], best = [0, 0], i, j, k;
      for (i = 0, j = pts.length - 1; i < pts.length; j = i++) if ((pts[i][1] > yy) !== (pts[j][1] > yy)) xs.push(pts[i][0] + (yy - pts[i][1]) / (pts[j][1] - pts[i][1]) * (pts[j][0] - pts[i][0]));
      xs.sort(function (a, b) { return a - b; });
      for (k = 0; k + 1 < xs.length; k += 2) if (xs[k + 1] - xs[k] > best[1] - best[0]) best = [xs[k], xs[k + 1]];
      return best;
    }
    var a = at(y - h), b = at(y + h);
    return [Math.max(a[0], b[0]), Math.min(a[1], b[1])];
  }
  /* a point inside the cell membrane, at least `gap` from it: moved towards the middle of the cell until it is, so that
     nothing inside the cell ever lies across its membrane, however far the cell has plasmolysed */
  function inMem(mem, cx, cy, x, y, gap) {
    for (var k = 1; k > .2; k -= .03) {
      var px = cx + (x - cx) * k, py = cy + (y - cy) * k, ok = true;
      for (var i = 0; i < mem.length; i++) { var dx = mem[i][0] - px, dy = mem[i][1] - py; if (dx * dx + dy * dy < gap * gap) { ok = false; break; } }
      if (ok) return [px, py];
    }
    return [cx, cy];
  }

  /* the shortest way from a point to a line of points, between two of its places */
  function lineDist(pts, i0, i1, x, y) {
    var b = 1e9, n = pts.length;
    for (var i = i0; i < i1; i++) {
      var p = pts[((i % n) + n) % n], q = pts[(((i + 1) % n) + n) % n], dx = q[0] - p[0], dy = q[1] - p[1];
      var k = clamp(((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1)), ex = p[0] + dx * k - x, ey = p[1] + dy * k - y;
      b = Math.min(b, ex * ex + ey * ey);
    }
    return Math.sqrt(b);
  }
  /* where the mitochondria lie round a plant cell: shares of the way round it, clear of the nucleus (.535) and of each other */
  var MITO_AT = [.1, .37, .775, .95];

  /* A plant cell, whatever its water content.
     o = { x, y, a, b (half width, half height of the outside of the wall), wall (its thickness),
           water: 1 turgid … 0 plasmolysed, see below; sap (how dark the cell sap is, 0–1), seed, nucleus (true), mitos (n) }
     water from 1 to .55: the vacuole shrinks a little and the pressure on the wall falls, and the contents still touch the
     wall (flaccid at .55). Below .55 the cell membrane separates from the wall, the corners first, and the vacuole shrinks
     much more (plasmolysis). The space between the wall and the membrane holds the outside solution, because the cell
     wall lets it through. The nucleus and the mitochondria lie in the cytoplasm: the vacuole's edge bends round them (30 Nov
     2026: it went round the far side of the nucleus, and the mitochondria stood in the vacuole). */
  function plantGeom(o) {
    var water = o.water == null ? 1 : o.water, a = o.a, b = o.b, W = o.wall || 7, S = o.seed || 1;
    var pl = water >= .55 ? 0 : (.55 - water) / .55;               /* how far the cell has plasmolysed */
    /* the wall: rounder and stretched a little while the turgor pressure is on it (a few per cent: Daniel, 25 Nov 2026, "when it
       touches the cell wall ... it does adapt a little bit to the increase in pressure"); flaccid and plasmolysed alike, it relaxes */
    var bow = clamp((water - .55) / .45), e = lerp(5.4, 3.9, bow), ao = a * lerp(.962, 1.04, bow), bo = b * lerp(.962, 1.042, bow);
    /* and its sides show it (Daniel, 9 Dec 2026, of the T3 worksheet's cells: "turgid means that ... there is like cell membrane
       pushing against the cell wall, and so it should look a little bit different ... right now there's no difference apart from
       the size of the vacuole, and I don't think that's enough"): turgid, the contents press each side a little outwards and it
       curves out, the cell plump; flaccid, nothing presses, and the relaxed wall's sides sag a little inwards, the cell membrane
       still against them; plasmolysed, the wall as relaxed as a flaccid one */
    var side = lerp(-.09, .035, bow);
    var outer = bend(boxPts(o.x, o.y, ao, bo, e, 144), o.x, o.y, side), inner = bend(boxPts(o.x, o.y, ao - W, bo - W, e, 144), o.x, o.y, side);
    var wob = function (th) { return Math.sin(th * 2 + S) * .5 + Math.sin(th * 5 + S * 2.3) * .32 + Math.sin(th * 3 - S) * .28; };
    var shrink = ease(pl);
    var mem = inner.map(function (p) {
      var th = p[2], dx = p[0] - o.x, dy = p[1] - o.y;
      /* plasmolysis: the corners leave the wall first, then the sides */
      var cn = Math.pow(Math.abs(Math.cos(th) * Math.sin(th)) * 2, 1.2);
      var fx = 1 - shrink * (.34 + .18 * cn + .05 * wob(th)), fy = 1 - shrink * (.3 + .2 * cn + .05 * wob(th + 1));
      return [o.x + dx * fx, o.y + dy * fy, th];
    });
    /* the cytoplasm keeps nearly the same area whatever the cell's water (an independent review, 25 Nov 2026: it grew as the cell
       lost water, as if the water went from the vacuole into it): the vacuole is what shrinks (0610_s25_ms_41, "decreased volume
       of cytoplasm / vacuole"; the station's own photograph of plasmolysed onion cells) */
    var aIn = polyArea(inner), aMem = polyArea(mem), aCyt = .15 * aIn * lerp(1, .85, clamp(1 - water));
    var vk = Math.sqrt(Math.max(.25, 1 - aCyt / Math.max(1, aMem)));
    var vac = mem.map(function (p) { return [o.x + (p[0] - o.x) * vk * (1 - .02 * Math.sin(p[2] * 3 + S)), o.y + (p[1] - o.y) * vk * (1 + .02 * Math.sin(p[2] * 2 + S)), p[2]]; });
    /* the nucleus, in the cytoplasm at a corner of the cell */
    var nP = mem[Math.round(mem.length * .535)], nk = lerp(.8, .74, pl), nr = Math.min(a - W, b - W) * lerp(.2, .17, pl);
    var nIn = inMem(mem, o.x, o.y, o.x + (nP[0] - o.x) * nk, o.y + (nP[1] - o.y) * nk, nr + 3), nuc = { x: nIn[0], y: nIn[1], r: nr };
    /* the mitochondria, each along the cell membrane and whole inside it */
    var N = mem.length, mW = Math.min(a - W, b - W) * .125, mh = mW * (MT.long - 1) / 2, keep = mW / 2 + 1.8;
    var mitos = MITO_AT.slice(0, o.mitos || 0).map(function (f) {
      var i = Math.round(N * f), p = mem[i % N], q = mem[(i + 3) % N], r = mem[(i - 3 + N) % N], tx = q[0] - r[0], ty = q[1] - r[1], l = Math.sqrt(tx * tx + ty * ty), d = keep;
      tx /= l; ty /= l;
      function tight() {
        for (var k = -1; k <= 1; k++) if (lineDist(mem, i - 16, i + 16, p[0] - ty * d + tx * mh * k, p[1] + tx * d + ty * mh * k) < keep) return true;
        return false;
      }
      while (d < mW * 3 && tight()) d += 1;
      if (d > keep) { d -= 1; for (var h = .5; h > .02; h /= 2) { d += h; if (!tight()) d -= h; } d += .02; }
      return { x: p[0] - ty * d, y: p[1] + tx * d, w: mW, rot: Math.atan2(ty, tx), tx: tx, ty: ty };
    });
    /* the vacuole's edge bends round each of them, on the side of the vacuole, with a little cytoplasm between. Worked out as how
       far the vacuole reaches from the middle of the cell, at each of its points */
    var spots = o.nucleus === false ? [] : [[nuc.x, nuc.y, nr + 3]];
    mitos.forEach(function (m) { for (var k = -1; k <= 1; k += .5) spots.push([m.x + m.tx * mh * k, m.y + m.ty * mh * k, mW / 2 + 1.6]); });
    if (spots.length) {
      var full = vac.map(function (p) { return Math.sqrt((p[0] - o.x) * (p[0] - o.x) + (p[1] - o.y) * (p[1] - o.y)); }), way = [0], turn, j;
      var reach = function (more) {
        return vac.map(function (p, i) {
          var ux = (p[0] - o.x) / full[i], uy = (p[1] - o.y) / full[i], m = full[i];
          spots.forEach(function (q) {
            var qx = q[0] - o.x, qy = q[1] - o.y, r = q[2] + more, f = qx * ux + qy * uy, h = qx * qx + qy * qy - f * f;
            if (f > 0 && h < r * r) m = Math.min(m, f - Math.sqrt(r * r - h));
          });
          return m;
        });
      };
      /* how far apart two neighbouring points are, across the line from the middle (they are not evenly spaced) */
      var apart = function (i, j) {
        var ax = vac[i][0] - o.x, ay = vac[i][1] - o.y, bx = vac[j][0] - o.x, by = vac[j][1] - o.y;
        return Math.abs(ax * by - ay * bx) / (full[i] * full[j]) * (full[i] + full[j]) / 2;
      };
      for (j = 1; j <= N; j++) way.push(way[j - 1] + apart(j % N, j - 1));
      /* it leaves them gently: no step from one point to the next is steep, and no corner is sharp */
      var most = reach(0), far = reach(2);
      for (turn = 0; turn < 4; turn++) for (j = 0; j < N; j++) {
        var i0 = turn % 2 ? N - 1 - j : j, i1 = (i0 + (turn % 2 ? 1 : N - 1)) % N;
        far[i0] = Math.min(far[i0], far[i1] + apart(i0, i1) * 1.7);
      }
      for (turn = 0; turn < 4; turn++) far = far.map(function (v, i) {
        var sum = 0, all = 0;
        for (var k = i - 9; k <= i + 9; k++) {
          var jj = (k + N) % N, d = Math.abs(way[jj] - way[i]), w = 1 - Math.min(d, way[N] - d) / 10;
          if (w > 0) { sum += far[jj] * w; all += w; }
        }
        return Math.min(most[i], sum / all);
      });
      vac = vac.map(function (p, i) { var k = far[i] / full[i]; return [o.x + (p[0] - o.x) * k, o.y + (p[1] - o.y) * k, p[2]]; });
    }
    return { water: water, pl: pl, e: e, ao: ao, bo: bo, side: side, outer: outer, inner: inner, mem: mem, vac: vac, nuc: nuc, mitos: mitos };
  }
  function plantCell(c, o) {
    var G = plantGeom(o), water = G.water, a = o.a, b = o.b, W = o.wall || 7, S = o.seed || 1, pl = G.pl, e = G.e, ao = G.ao, bo = G.bo;
    var outer = G.outer, inner = G.inner;
    /* the wall, a layered ring: fibres of cellulose along it */
    polyPath(c, outer);
    var lg = c.createLinearGradient(o.x - a, o.y - b, o.x + a, o.y + b);
    lg.addColorStop(0, C.wall0); lg.addColorStop(1, C.wall1);
    c.fillStyle = lg; c.fill(); c.strokeStyle = C.wallLo; c.lineWidth = 1; c.stroke();
    polyPath(c, bend(boxPts(o.x, o.y, ao - W * .5, bo - W * .5, e, 72), o.x, o.y, G.side)); c.strokeStyle = C.fibre; c.lineWidth = Math.max(.7, W * .14); c.stroke();
    /* inside the wall: the solution that has entered, once the membrane has separated */
    polyPath(c, inner); c.fillStyle = C.gap; c.fill();
    /* the contents: the cell membrane is the edge of the cytoplasm */
    var pa = a - W, pb = b - W, mem = G.mem;
    polyPath(c, mem);
    var cy = c.createRadialGradient(o.x - a * .2, o.y - b * .3, 2, o.x, o.y, Math.max(a, b) * 1.1);
    cy.addColorStop(0, C.cyto0); cy.addColorStop(1, C.cyto1);
    c.fillStyle = cy; c.fill();
    /* the vacuole, with its own membrane: it holds the cell sap; the less water, the smaller and the darker */
    var vac = G.vac;
    var dark = o.sap == null ? clamp(1 - water) : o.sap;
    polyPath(c, vac);
    var vg = c.createRadialGradient(o.x - pa * .25, o.y - pb * .3, 2, o.x, o.y, Math.max(pa, pb));
    vg.addColorStop(0, mixHex(C.sapHi, C.sap0, dark)); vg.addColorStop(.7, mixHex(C.sap0, C.sap1, dark)); vg.addColorStop(1, mixHex(C.sap1, C.sapLo, dark));
    c.fillStyle = vg; c.fill();
    c.strokeStyle = 'rgba(120,48,92,.75)'; c.lineWidth = 1; c.stroke();
    /* the nucleus and the mitochondria, in the cytoplasm */
    if (o.nucleus !== false) {
      var nx = G.nuc.x, ny = G.nuc.y, nr = G.nuc.r;
      var ng = c.createRadialGradient(nx - nr * .3, ny - nr * .35, nr * .1, nx, ny, nr);
      ng.addColorStop(0, C.nuc0); ng.addColorStop(1, C.nuc1);
      c.fillStyle = ng; c.beginPath(); c.arc(nx, ny, nr, 0, TAU); c.fill(); c.strokeStyle = C.nucLo; c.lineWidth = 1; c.stroke();
      c.fillStyle = C.nucLo; c.beginPath(); c.arc(nx + nr * .22, ny - nr * .1, nr * .3, 0, TAU); c.fill();
    }
    G.mitos.forEach(function (m) { mito(c, m.x, m.y, m.w, m.rot, 0); });
    /* the cell membrane: a clear line, on top of everything inside */
    polyPath(c, mem); c.strokeStyle = C.memb; c.lineWidth = 1.5; c.stroke();
    return { mem: mem, vac: vac, inner: inner, outer: outer, pl: pl, nuc: G.nuc, ao: ao, bo: bo, mitos: G.mitos.map(function (m) { return [m.x, m.y]; }) };
  }

  /* An animal cell: a cell membrane, cytoplasm and nucleus, and no wall.
     o = { x, y, r, swell (1 = at rest; larger as water enters, smaller as it leaves), burst (0–1: the membrane has broken) } */
  function animalCell(c, o) {
    var S = o.seed || 2, R = o.r * (o.swell || 1), br = o.burst || 0, shr = clamp(1 - (o.swell || 1)), pts = [];
    for (var i = 0; i < 72; i++) {
      var th = i / 72 * TAU, wob = 1 + .045 * Math.sin(th * 3 + S) + .03 * Math.sin(th * 5 - S) + shr * .14 * Math.sin(th * 7 + S * 2) + shr * .1 * Math.sin(th * 11);
      pts.push([o.x + R * wob * Math.cos(th), o.y + R * wob * .93 * Math.sin(th), th]);
    }
    if (br < 1) {
      c.save(); c.globalAlpha = 1 - br;
      polyPath(c, pts);
      var cg = c.createRadialGradient(o.x - R * .3, o.y - R * .35, 2, o.x, o.y, R * 1.05);
      cg.addColorStop(0, C.cyto0); cg.addColorStop(1, C.cyto1);
      c.fillStyle = cg; c.fill();
      c.strokeStyle = C.memb; c.lineWidth = 1.6; c.stroke();
      var nr = o.r * .34, nx = o.x + R * .1, ny = o.y - R * .06;
      var ng = c.createRadialGradient(nx - nr * .3, ny - nr * .35, nr * .1, nx, ny, nr);
      ng.addColorStop(0, C.nuc0); ng.addColorStop(1, C.nuc1);
      c.fillStyle = ng; c.beginPath(); c.arc(nx, ny, nr, 0, TAU); c.fill(); c.strokeStyle = C.nucLo; c.lineWidth = 1; c.stroke();
      c.fillStyle = C.nucLo; c.beginPath(); c.arc(nx + nr * .22, ny - nr * .1, nr * .3, 0, TAU); c.fill();
      /* the mitochondria, each half way between the nucleus and the cell membrane, also when the cell has shrunk */
      for (var m = 0; m < 4; m++) {
        var mth = m * 1.7 + S, ca = Math.cos(mth), sa = Math.sin(mth), bb = (nx - o.x) * ca + (ny - o.y) * sa, mo = 1e9;
        var mi = bb + Math.sqrt(Math.max(0, nr * nr - (nx - o.x) * (nx - o.x) - (ny - o.y) * (ny - o.y) + bb * bb));
        pts.forEach(function (p) { var px = p[0] - o.x, py = p[1] - o.y, q = px * ca + py * sa; if (q > 0 && Math.abs(py * ca - px * sa) < o.r * .13) mo = Math.min(mo, q); });
        mito(c, o.x + ca * (mi + mo) / 2, o.y + sa * (mi + mo) / 2, o.r * .135, mth + Math.PI / 2 + .12 * Math.sin(m * 2.3), 0);
      }
      c.restore();
    }
    if (br > 0) {
      /* the burst cell: broken pieces of membrane drift apart, and its contents spread into the water */
      var rnd = MemR(S * 7 + 3);
      for (var f = 0; f < 22; f++) {
        var fa = f / 22 * TAU + rnd() * .2, len = .16 + rnd() * .2, drift = R * (1 + br * (.1 + rnd() * .26));
        c.strokeStyle = 'rgba(196,222,240,' + (.95 - br * .2).toFixed(3) + ')'; c.lineWidth = 2; c.lineCap = 'round';
        c.beginPath(); c.arc(o.x, o.y, drift, fa, fa + len); c.stroke();
      }
      for (var d = 0; d < 34; d++) {
        var da = rnd() * TAU, dr = R * rnd() * (.5 + br * 1.1), ds = 1 + rnd() * 2.6;
        c.fillStyle = 'rgba(240,226,190,' + (.95 - br * .2).toFixed(3) + ')'; c.beginPath(); c.arc(o.x + dr * Math.cos(da), o.y + dr * Math.sin(da), ds, 0, TAU); c.fill();
      }
    }
    return { pts: pts };
  }

  /* ---------- a glass beaker: thickness, a lip, the light on it ---------- */
  function beaker(c, o) {
    var x = o.x, y = o.y, w = o.w, h = o.h, lvl = o.level == null ? .72 : o.level, th = 4.5;
    /* the liquid */
    var ly = y + h * (1 - lvl);
    c.save();
    c.beginPath(); c.moveTo(x + th, ly); c.lineTo(x + w - th, ly); c.lineTo(x + w - th, y + h - 14); c.quadraticCurveTo(x + w - th, y + h - th, x + w - 16, y + h - th);
    c.lineTo(x + 16, y + h - th); c.quadraticCurveTo(x + th, y + h - th, x + th, y + h - 14); c.closePath();
    var lg = c.createLinearGradient(0, ly, 0, y + h);
    lg.addColorStop(0, o.liquid0 || 'rgba(120,200,240,.42)'); lg.addColorStop(1, o.liquid1 || 'rgba(60,150,210,.62)');
    c.fillStyle = lg; c.fill();
    c.restore();
    /* the surface */
    c.beginPath(); c.ellipse(x + w / 2, ly, w / 2 - th, 5, 0, 0, TAU);
    c.fillStyle = o.surface || 'rgba(190,232,250,.55)'; c.fill(); c.strokeStyle = 'rgba(225,245,255,.7)'; c.lineWidth = 1; c.stroke();
    return ly;
  }
  /* the beaker's glass goes over what stands in it */
  function beakerGlass(c, o) {
    var x = o.x, y = o.y, w = o.w, h = o.h;
    c.lineCap = 'round'; c.lineJoin = 'round';
    /* the wall of the glass: a band with a bright inner edge */
    c.strokeStyle = 'rgba(205,232,250,.42)'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + h - 16); c.quadraticCurveTo(x, y + h, x + 16, y + h); c.lineTo(x + w - 16, y + h); c.quadraticCurveTo(x + w, y + h, x + w, y + h - 16); c.lineTo(x + w, y); c.stroke();
    c.strokeStyle = 'rgba(240,250,255,.9)'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(x - 2.3, y); c.lineTo(x - 2.3, y + h - 15); c.quadraticCurveTo(x - 2.3, y + h + 2.3, x + 16, y + h + 2.3); c.lineTo(x + w - 16, y + h + 2.3); c.quadraticCurveTo(x + w + 2.3, y + h + 2.3, x + w + 2.3, y + h - 15); c.lineTo(x + w + 2.3, y); c.stroke();
    /* the lip */
    c.strokeStyle = 'rgba(240,250,255,.95)'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x - 7, y - 1); c.lineTo(x + 3, y + 1); c.moveTo(x + w + 7, y - 1); c.lineTo(x + w - 3, y + 1); c.stroke();
    /* a window's reflection, down the left side */
    var lg = c.createLinearGradient(x + 8, 0, x + 26, 0);
    lg.addColorStop(0, 'rgba(255,255,255,.24)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = lg; c.fillRect(x + 8, y + 8, 18, h - 30);
    c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x + w - 16, y + 12, 5, h - 42);
  }

  /* ---------- a tied bag of dialysis tubing ----------
     o = { x, y, L (its length), r (the half width when full), full: 1 firm and swollen … 0 limp, seed }.
     A firm bag is a smooth, round-ended tube; a limp one is thin, creased and bent. */
  function bagPath(o) {
    var f = o.full, n = 44, top = [], bot = [], L = o.L, r = o.r;
    function cx(k) { return lerp(-L / 2, L / 2, k); }
    function sag(k) { return (1 - f) * r * 1.1 * Math.sin(Math.PI * k); }                   /* a limp bag sags in the middle */
    function half(k) {                                                                    /* the bag's half width along it */
      var end = Math.pow(Math.sin(Math.PI * clamp(k)), lerp(.62, .36, f));
      var crease = (1 - f) * (.13 * Math.sin(k * 21 + 1) + .08 * Math.sin(k * 37));
      return r * lerp(.42, 1, f) * end * (1 + crease);
    }
    for (var i = 0; i <= n; i++) { var k = i / n, hw = half(k); top.push([cx(k), sag(k) - hw]); bot.push([cx(k), sag(k) + hw]); }
    return { top: top, bot: bot, cx: cx, sag: sag, half: half };
  }
  function bag(c, o) {
    var P = bagPath(o), L = o.L;
    c.save(); c.translate(o.x, o.y); c.rotate(o.rot || 0);
    c.beginPath();
    P.top.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); });
    P.bot.slice().reverse().forEach(function (p) { c.lineTo(p[0], p[1]); });
    c.closePath();
    var lg = c.createLinearGradient(0, -o.r * 1.1, 0, o.r * 1.5);
    lg.addColorStop(0, o.fill0 || 'rgba(255,214,128,.72)'); lg.addColorStop(.55, o.fill1 || 'rgba(245,178,84,.72)'); lg.addColorStop(1, o.fill2 || 'rgba(198,132,54,.82)');
    c.fillStyle = lg; c.fill();
    c.strokeStyle = 'rgba(244,232,206,.95)'; c.lineWidth = 2; c.lineJoin = 'round'; c.stroke();
    /* the shine of a tight, smooth tube, or the creases of a limp one */
    if (o.full > .5) {
      c.strokeStyle = 'rgba(255,255,255,' + (.72 * (o.full - .5) * 2).toFixed(3) + ')'; c.lineWidth = 3.4; c.lineCap = 'round';
      c.beginPath();
      for (var i = 7; i <= 37; i++) { var q = P.top[i]; c[i === 7 ? 'moveTo' : 'lineTo'](q[0], q[1] + o.r * .34 * o.full + 2); }
      c.stroke();
    }
    if (o.full < .92) {
      c.strokeStyle = 'rgba(120,76,28,' + (.62 * (1 - o.full)).toFixed(3) + ')'; c.lineWidth = 1.3;
      for (var j = 5; j < 42; j += 4) {
        var pt = P.top[j], pb = P.bot[j]; c.beginPath(); c.moveTo(pt[0] + 1, pt[1] + 2); c.quadraticCurveTo((pt[0] + pb[0]) / 2 + 5, (pt[1] + pb[1]) / 2, pb[0] - 1, pb[1] - 2); c.stroke();
      }
    }
    /* the knots: the tubing is tied at both ends */
    [[-L / 2, P.sag(0)], [L / 2, P.sag(1)]].forEach(function (e, n) {
      var d = n ? 1 : -1;
      c.fillStyle = 'rgba(232,222,198,.98)'; c.strokeStyle = 'rgba(120,102,72,.9)'; c.lineWidth = 1;
      c.beginPath(); c.ellipse(e[0] + d * 3, e[1], 5, 4.4, 0, 0, TAU); c.fill(); c.stroke();
      c.strokeStyle = 'rgba(232,222,198,.95)'; c.lineWidth = 3; c.lineCap = 'round';
      c.beginPath(); c.moveTo(e[0] + d * 7, e[1] - 1); c.quadraticCurveTo(e[0] + d * 13, e[1] - 4, e[0] + d * 17, e[1] - 2); c.moveTo(e[0] + d * 7, e[1] + 1); c.quadraticCurveTo(e[0] + d * 13, e[1] + 4, e[0] + d * 16, e[1] + 5); c.stroke();
    });
    c.restore();
    return P;
  }

  /* ---------- a young plant in a pot: firm while its cells are turgid, drooping while they are flaccid ----------
     droop 0 upright … 1 wilted. The stem bends from its base, more towards the top; each leaf hangs further. */
  function seedling(c, x, y, s, droop) {
    var d = clamp(droop), H = 150 * s;
    /* the pot */
    var pw = 62 * s, ph = 46 * s;
    var pg = c.createLinearGradient(x - pw, 0, x + pw, 0);
    pg.addColorStop(0, '#8F4E2F'); pg.addColorStop(.42, '#C87A4B'); pg.addColorStop(1, '#7A3F25');
    c.fillStyle = pg; c.beginPath(); c.moveTo(x - pw, y); c.lineTo(x + pw, y); c.lineTo(x + pw * .78, y + ph); c.quadraticCurveTo(x, y + ph + 5 * s, x - pw * .78, y + ph); c.closePath(); c.fill();
    c.fillStyle = '#D18A5C'; D_rr(c, x - pw - 5 * s, y - 8 * s, 2 * pw + 10 * s, 11 * s, 3 * s); c.fill();
    c.fillStyle = '#3A2A1E'; c.beginPath(); c.ellipse(x, y - 7 * s, pw * .96, 5 * s, 0, 0, TAU); c.fill();
    /* the stem, as a curve whose top moves with the droop */
    var tipX = x + d * 98 * s, tipY = y - H + d * 112 * s, c1x = x + d * 6 * s, c1y = y - H * .62, c2x = x + d * 62 * s, c2y = y - H * .98 + d * 8 * s;
    function st(k) {
      var m = 1 - k;
      return [m * m * m * x + 3 * m * m * k * c1x + 3 * m * k * k * c2x + k * k * k * tipX, m * m * m * (y - 7 * s) + 3 * m * m * k * c1y + 3 * m * k * k * c2y + k * k * k * tipY];
    }
    function leaf(k, side, len) {
      var p = st(k), q = st(Math.min(1, k + .03)), base = Math.atan2(q[1] - p[1], q[0] - p[0]);
      var a = base + side * lerp(1.05, 1.35, d) + (side > 0 ? 1 : -1) * 0 + d * (Math.PI / 2 - base) * .86;
      var L = len * s, W2 = L * .34;
      c.save(); c.translate(p[0], p[1]); c.rotate(a);
      var lg = c.createLinearGradient(0, -W2, 0, W2);
      lg.addColorStop(0, lerp(0, 1, d) > .6 ? '#7FA74E' : '#5FB85A'); lg.addColorStop(1, lerp(0, 1, d) > .6 ? '#54793A' : '#2F8540');
      c.fillStyle = lg; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(L * .28, -W2 * 1.15, L * .72, -W2 * .9, L, 0); c.bezierCurveTo(L * .72, W2 * .9, L * .28, W2 * 1.15, 0, 0); c.fill();
      c.strokeStyle = 'rgba(232,248,206,.72)'; c.lineWidth = Math.max(.8, s); c.beginPath(); c.moveTo(0, 0); c.lineTo(L * .94, 0); c.stroke();
      c.restore();
    }
    leaf(.46, -1, 62); leaf(.6, 1, 58); leaf(.76, -1, 50); leaf(.88, 1, 44);
    c.strokeStyle = '#5B9A47'; c.lineWidth = 5 * s; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, y - 7 * s); c.bezierCurveTo(c1x, c1y, c2x, c2y, tipX, tipY); c.stroke();
    c.strokeStyle = 'rgba(214,240,180,.55)'; c.lineWidth = 1.6 * s;
    c.beginPath(); c.moveTo(x - 1.2 * s, y - 7 * s); c.bezierCurveTo(c1x - 1.2 * s, c1y, c2x - 1.2 * s, c2y, tipX - 1 * s, tipY); c.stroke();
    leaf(1, 1, 36);
  }
  function D_rr(c, x, y, w, h, r) { rr(c, x, y, w, h, r); }

  global.MemDraw = { C: C, across: across, mol: mol, clock: clock, clockAt: clockAt, wet: wet, ball: ball, rr: rr, ground: ground, frame: frame, arrow: arrow, heat: heat, heatTint: heatTint, concGraph: concGraph, barWall: barWall, slopeOf: slopeOf, bilayer: bilayer, carrier: carrier, channel: channel, mito: mito, mitoEdge: mitoEdge, wallBand: wallBand,
                     plantCell: plantCell, plantGeom: plantGeom, animalCell: animalCell, beaker: beaker, beakerGlass: beakerGlass, bag: bag, seedling: seedling, bagPath: bagPath, polyPath: polyPath, boxPts: boxPts,
                     lerp: lerp, clamp: clamp, ease: ease, seg: seg, mixHex: mixHex, TAU: TAU };
})(window);
