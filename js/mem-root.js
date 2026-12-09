/* ============================================================
   mem-root.js — the edge of a root hair cell in the soil: one scene, for the station's picture (js/views/mem-views.js, roothair)
   and for its step animation (rootfilm, below).

   Daniel, 1 Dec 2026, of the picture of nitrate ions entering the root hair cell: "that's beautifully done, but I thought that at
   some point you were going to see water moving through the membrane too by osmosis ... it's okay to show first that mineral ions
   are moved into the cell, not just nitrate, but you mention all of the ions that move into the cell, and then that's what is
   actually causing osmosis". So four kinds of mineral ions enter, each through its own protein carrier, and water enters through
   channel proteins because the cell then holds the more concentrated solution (0610/41 Nov 2018 Q3(b): "active transport of ions
   to create a water potential gradient"; 0610/43 Nov 2021 Q2(a)(iii): the ions lower the water potential in the roots).

   What is true here, and what is simplified:
   - every free particle moves in a straight line and turns only where it hits something that is drawn: another particle, a soil
     grain, an air space, the membrane, a mitochondrion, the vacuole, the edge of the picture (tools/motion-truth.mjs);
   - an ion of the soil that has just hit something, with nothing between it and a waiting carrier of its own kind, goes to that
     carrier; when none is near, one comes in from the soil above or below the picture. It enters the pocket, energy from a
     mitochondrion changes the carrier's shape, and the ion leaves on the other side. No ion crosses anywhere else, and a carrier is
     never open at both ends;
   - water crosses both ways, through channel proteins and, more slowly, between the lipids of the membrane's free end; the net
     movement is what is left when the two are counted. The water molecules
     and their channels are drawn, and are in the model, only while the water is the subject: with all the molecules at once nothing is
     clear (his own words), and an ion must never turn off a molecule that is not drawn;
   - the far edge of the cell is open (MemSim `keep`): what is not needed there goes on to the rest of the plant, and the soil
     keeps its few ions and its water. So the ions in the cell rise to their most and stay there;
   - magnesium and potassium ions are positive and the cell is negative inside, so their electrochemical gradients are smaller or
     turned round (Higinbotham, Etherton and Foster 1967, Plant Physiol 42:37); 0610 counts the uptake of each as active transport,
     against the concentration gradient (0610 Nov 2021 Paper 2 Q8, magnesium; June 2016 Q6, potassium; Nov 2013 32 Q4(e), phosphate),
     and the film's Beyond line says the rest;
   - the counts are true to their areas: the soil water that holds particles is about two thirds of the cytoplasm's, and an ion of each
     kind there stands against three in the cell at the start and six at the most;
   - ions and water molecules are drawn 2.7 times as large as they are beside the membrane, so that they can be seen. Each carrier's
     pocket has the colour of its own ion.
   ============================================================ */
(function (global) {
  'use strict';
  var D = global.MemDraw, Sim = global.MemSim, MF = global.MemFilms, L = global.CircLearn, Film = global.MemFilm;
  if (!D || !Sim || !MF || !L || !Film) return;
  var C = D.C, seg = D.seg, lerp = D.lerp, clamp = D.clamp, ease = D.ease, TAU = D.TAU, DT = Sim.DT, title = global.MemStage.title;
  var W = 560, H = 330, W0 = 274, W1 = 286, MX = 313, HW = 27, IN = 340, UM = 8.8, U = 24;   /* the wall 274–286, then the membrane, 286–340 */
  /* the proteins of the membrane, from the top: a carrier, a channel, a carrier … Its lower end is free, for the arrows */
  var CARY = [28, 98, 168, 238], CHNY = [63, 133, 203, 273], KIND = ['nitrate', 'mg', 'phosphate', 'potassium'], ARROWS = [297, 316];
  var CH = Sim.channels(CHNY, 10, .3, 9, 1), SITE = { nitrate: '#5E95F5', mg: '#8BE37A', phosphate: '#FFA63D', potassium: '#B98AF2' };
  /* water crosses through the channel proteins and, more slowly, between the lipids (Daniel, 9 Dec 2026: "some also diffuse
     through the partially permeable membrane"; until then only through the channels): here the lipids are the stretches clear of
     the proteins, the membrane's free lower end, and as it is short a meeting there lets one in 3 times in 10 (at 6 in 100, 3 %
     of the crossings were there, too few to see); a carrier (2.5 units each side of its middle, and
     the water's own radius) lets no water through */
  function waterPass(y, dir, q) {
    if (CH.lane(y) < 0) for (var i = 0; i < CARY.length; i++) if (Math.abs(y - CARY[i]) < 2.5 * UM + 4) return 0;
    return CH.pass(y, dir, q);
  }
  /* WAIT: how long the energy takes to reach a carrier that holds an ion; TURN, BACK: how long its change of shape takes, and the change back;
     REST: how long a carrier waits, empty, for energy in waterlogged soil */
  var WAIT = .75, TURN = .6, BACK = .5, REST = [8, 14, 11, 17];
  /* the soil: [x, y, half width, half height, turn], and the air spaces: [x, y, r, shape] */
  var GRAINS = [[160, 14, 38, 30, 1.2], [54, 34, 46, 36, .4], [146, 120, 38, 33, .6], [30, 112, 40, 34, 1.7], [92, 180, 38, 32, .3], [168, 188, 31, 28, 2.8], [36, 252, 42, 35, 1.1], [150, 306, 42, 32, .8], [78, 322, 40, 30, 2.3], [4, 326, 34, 32, .9]];
  var AIR = [[112, 44, 24, 1], [176, 70, 21, 2.2], [28, 182, 28, 2.2], [100, 243, 27, 4.6], [160, 246, 25, 1.7], [90, 118, 19, 3.4]];
  var MITO = [[470, 57, 38, .22], [486, 270, 38, -.14]];          /* [x, y, width, turn] */
  var VAC = { x: 424, y: 108, w: 220, h: 112, r: 36 };

  /* ---------- the solid shapes, as outlines ---------- */
  function shape(pts) {
    var cx = 0, cy = 0, R = 0, n = pts.length;
    pts.forEach(function (p) { cx += p[0] / n; cy += p[1] / n; });
    pts.forEach(function (p) { R = Math.max(R, Math.hypot(p[0] - cx, p[1] - cy)); });
    /* how far a point is from the outline, positive outside it; hit: the nearest place on it */
    function d(x, y, hit) {
      var best = 1e9, inside = false, bx = 0, by = 0;
      for (var i = 0, j = n - 1; i < n; j = i++) {
        var a = pts[j], b = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], k = ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1);
        k = k < 0 ? 0 : k > 1 ? 1 : k;
        var ex = a[0] + dx * k - x, ey = a[1] + dy * k - y, q = ex * ex + ey * ey;
        if (q < best) { best = q; bx = a[0] + dx * k; by = a[1] + dy * k; }
        if ((b[1] > y) !== (a[1] > y) && x < (a[0] - b[0]) * (y - b[1]) / (a[1] - b[1]) + b[0]) inside = !inside;
      }
      if (hit) { hit[0] = bx; hit[1] = by; }
      return (inside ? -1 : 1) * Math.sqrt(best);
    }
    return { cx: cx, cy: cy, R: R, d: d };
  }
  /* the smooth line that MemDraw.polyPath draws through some points, as points */
  function smooth(pts) {
    var out = [], n = pts.length;
    for (var i = 0; i < n; i++) {
      var o = pts[(i + n - 1) % n], p = pts[i], q = pts[(i + 1) % n], m0 = [(o[0] + p[0]) / 2, (o[1] + p[1]) / 2], m1 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      out.push(m0, [(m0[0] + 2 * p[0] + m1[0]) / 4, (m0[1] + 2 * p[1] + m1[1]) / 4]);
    }
    return out;
  }
  function seedOf(i) { return (i * .37) % 1; }
  /* a soil grain's outline, as MemFilms.grain draws it */
  function grainShape(g, s) {
    var pts = [], n = 14, cs = Math.cos(g[4]), sn = Math.sin(g[4]);
    for (var i = 0; i < n; i++) {
      var th = i / n * TAU, f = 1 + .1 * Math.sin(i * 2.3 + s * 9) + .07 * Math.sin(i * 4.1 + s * 5), x = g[2] * f * Math.cos(th), y = g[3] * f * Math.sin(th);
      pts.push([g[0] + x * cs - y * sn, g[1] + x * sn + y * cs]);
    }
    return shape(smooth(pts));
  }
  function airPts(b, k) {
    var pts = [];
    for (var i = 0; i < 18; i++) {
      var th = i / 18 * TAU, f = 1 + .13 * Math.sin(th * 3 + b[3]) + .08 * Math.sin(th * 5 + b[3] * 2);
      pts.push([b[0] + b[2] * k * f * Math.cos(th), b[1] + b[2] * k * .88 * f * Math.sin(th)]);
    }
    return pts;
  }
  function capsule(m) {
    var pts = [], l = m[2] * 2.3, r = m[2] / 2, a = l / 2 - r, cs = Math.cos(m[3]), sn = Math.sin(m[3]), i, th;
    for (i = 0; i <= 10; i++) { th = -Math.PI / 2 + Math.PI * i / 10; pts.push([a + r * Math.cos(th), r * Math.sin(th)]); }
    for (i = 0; i <= 10; i++) { th = Math.PI / 2 + Math.PI * i / 10; pts.push([-a + r * Math.cos(th), r * Math.sin(th)]); }
    return shape(pts.map(function (p) { return [m[0] + p[0] * cs - p[1] * sn, m[1] + p[0] * sn + p[1] * cs]; }));
  }
  function roundBox(v) {
    var pts = [], i, th;
    [[v.x + v.r, v.y + v.r, Math.PI], [v.x + v.w - v.r, v.y + v.r, -Math.PI / 2], [v.x + v.w - v.r, v.y + v.h - v.r, 0], [v.x + v.r, v.y + v.h - v.r, Math.PI / 2]].forEach(function (q) {
      for (i = 0; i <= 6; i++) { th = q[2] + Math.PI / 2 * i / 6; pts.push([q[0] + v.r * Math.cos(th), q[1] + v.r * Math.sin(th)]); }
    });
    return shape(pts);
  }
  var SOLID = GRAINS.map(function (g, i) { return grainShape(g, seedOf(i)); }), AIRS = AIR.map(function (b) { return shape(smooth(airPts(b, 1))); }),
      ORG = MITO.map(capsule).concat([roundBox(VAC)]);
  function close(q, x, y, far) { var dx = x - q.cx, dy = y - q.cy; return dx * dx + dy * dy < (q.R + far) * (q.R + far); }
  /* how far inside its air space a place is: from its edge, and from a grain that covers part of it */
  function within(n, x, y) {
    var m = -AIRS[n].d(x, y);
    SOLID.forEach(function (q) { if (close(q, x, y, 8)) m = Math.min(m, q.d(x, y)); });
    return m;
  }

  /* ---------- the scene ----------
     o = { seed, inside: [first, most] (ions of each kind in the cell at the start, and at the most), soil (of each kind), water: [soil, cell] }
     st, what its user tells it: act (the carriers work), water (the water molecules are in it), wet (0 the soil holds air … 1 waterlogged:
     little oxygen, so little energy: the carriers wait, empty, and the ions in the cell become half as many). */
  function make(o) {
    var car = [], st = { act: true, water: true, wet: 0 }, RES = o.inside[1] - o.inside[0] + 3, EXTRA = 8, hit = [0, 0], ready = false, shown = true;
    /* an air space is filled while the soil becomes waterlogged */
    function airD(n, x, y, at) {
      var k = 1 - st.wet, b = AIR[n]; if (k < .04) return 1e9;
      var q = AIRS[n].d(b[0] + (x - b[0]) / k, b[1] + (y - b[1]) / k, at) * k;
      if (at) { at[0] = b[0] + (at[0] - b[0]) * k; at[1] = b[1] + (at[1] - b[1]) * k; }
      return q;
    }
    /* every solid shape near (x, y) */
    function near(x, y, r, fn) {
      var n;
      if (x < W0 + 20) {
        for (n = 0; n < SOLID.length; n++) if (close(SOLID[n], x, y, r + 3)) fn(SOLID[n].d);
        for (n = 0; n < AIRS.length; n++) if (close(AIRS[n], x, y, r + 3)) fn(airD.bind(null, n));
      } else for (n = 0; n < ORG.length; n++) if (close(ORG[n], x, y, r + 3)) fn(ORG[n].d);
    }
    function clear(x, y, r) { var ok = true; near(x, y, r + 2, function (d) { if (ok && d(x, y) < r + 1.5) ok = false; }); return ok; }
    /* the soil water that is joined to the water beside the root: no particle starts in a closed pocket between the grains */
    var G = 4, gw = Math.ceil(W / G);
    function joined(r) {
      var ok = {}, q = [[Math.round(250 / G), Math.round(H / 2 / G)]], p, k;
      while (q.length) {
        p = q.pop(); k = p[0] + p[1] * gw;
        if (p[0] < 0 || p[1] < 0 || p[1] * G > H || ok[k] || p[0] * G > W1 || !clear(p[0] * G, p[1] * G, r)) continue;
        ok[k] = 1; q.push([p[0] + 1, p[1]], [p[0] - 1, p[1]], [p[0], p[1] + 1], [p[0], p[1] - 1]);
      }
      return ok;
    }
    var REACH = [joined(4), joined(6.6)];
    function start(x, y, r) { return clear(x, y, r) && (x > IN || !!REACH[r > 5.2 ? 1 : 0][Math.round(x / G) + Math.round(y / G) * gw]); }
    var kinds = { water: { n: [o.water[0] + EXTRA, o.water[1]], speed: 96, through: 130, lipidPace: .6, keep: [999, o.water[1]], r: 4 } };
    KIND.forEach(function (k) { kinds[k] = { n: [o.soil + RES, o.inside[0]], speed: 62, keep: [999, o.inside[1]], r: k === 'mg' ? 4 : k === 'potassium' ? 4.6 : 6.6, solid: true }; });
    kinds.oxygen = { n: [3, 0], speed: 62, r: 5, solid: true };          /* dissolved in the water of a waterlogged soil */
    var sim = Sim.make({
      seed: o.seed, w: W, h: H, margin: 12, hit: true, clear: start,
      gate: { x: MX, hw: HW, lane: CH.lane, pass: function (k, y, dir, q) { return k === 'water' ? waterPass(y, dir, q) : 0; } },
      kinds: kinds
    });
    var kW = sim.kindIx('water'), kO = sim.kindIx('oxygen'), IX = KIND.map(function (k) { return sim.kindIx(k); });
    var pvx = new Float32Array(sim.N), pvy = new Float32Array(sim.N), ring = new Float32Array(sim.N), gas = [];
    function rad(n) { return sim.RK[sim.K[n]]; }
    /* PK, what the scene does with a particle itself: 1 a carrier has it, 2 it waits out of the picture, 3 it is coming in, 4 going out, 5 not
       in the picture now (the water, while the ions are the subject) */
    function park(n) { sim.side[sim.K[n]][0]--; sim.ED[n] = 0; sim.PK[n] = 2; sim.X[n] = -60; }          /* (the engine has counted it on the soil's side) */

    function solids(s) {
      for (var n = 0; n < s.N; n++) {
        if (s.TR[n] || s.ED[n] || s.PK[n]) continue;
        bounce(s, n, rad(n));
      }
    }
    function bounce(s, n, r) {
      near(s.X[n], s.Y[n], r, function (d) {
        var q = d(s.X[n], s.Y[n], hit);
        if (q >= r) return;
        var nx = s.X[n] - hit[0], ny = s.Y[n] - hit[1], l = Math.sqrt(nx * nx + ny * ny) || 1, g = q < 0 ? -1 : 1;
        nx = nx / l * g; ny = ny / l * g;
        s.X[n] = hit[0] + nx * (r + .02); s.Y[n] = hit[1] + ny * (r + .02);
        var v = s.VX[n] * nx + s.VY[n] * ny; if (v < 0) { s.VX[n] -= 2 * v * nx; s.VY[n] -= 2 * v * ny; }
      });
    }
    /* nothing solid between (x, y) and (x1, y1) for a particle of radius r */
    function open(x, y, x1, y1, r) {
      for (var n = Math.ceil(Math.hypot(x1 - x, y1 - y) / 5), q = 1; q <= n; q++) if (!clear(lerp(x, x1, q / n), lerp(y, y1, q / n), r - 1.5)) return false;
      return true;
    }
    /* the particles that meet one which the scene moves bounce off it */
    function push(s, j, r) {
      for (var n = 0; n < s.N; n++) {
        if (n === j || s.TR[n] || s.ED[n] || s.PK[n]) continue;
        var R = r + s.RK[s.K[n]], dx = s.X[n] - s.X[j], dy = s.Y[n] - s.Y[j], d2 = dx * dx + dy * dy;
        if (d2 >= R * R || !d2 || (s.X[n] < MX) !== (s.X[j] < MX)) continue;
        var d = Math.sqrt(d2), ux = dx / d, uy = dy / d, v = s.VX[n] * ux + s.VY[n] * uy, x = s.X[j] + ux * R, e = s.RK[s.K[n]] + .5;
        s.X[n] = s.X[n] < MX ? Math.min(x, MX - HW) : Math.max(x, MX + HW); s.Y[n] = Math.max(e, Math.min(H - e, s.Y[j] + uy * R));
        if (v < 0) { s.VX[n] -= 2 * v * ux; s.VY[n] -= 2 * v * uy; }
      }
      s.ghosts.push({ cx: s.X[j], cy: s.Y[j], r: r });
    }
    /* what leaves the cell at its far edge, for the rest of the plant, waits out of the picture until the soil has room for one of its kind */
    sim.enter = function (n) { park(n); };
    function busy(x, y, r) { for (var n = 0; n < sim.N; n++) if (sim.PK[n] !== 2 && sim.PK[n] !== 5 && Math.abs(sim.X[n] - x) < r + 9 && Math.abs(sim.Y[n] - y) < 26) return true; return false; }
    /* then one comes in from the soil above or below, beside the root hair cell; with `c`, straight to that carrier */
    function bring(ki, c) {
      var n, q, up, x, y, r = sim.RK[ki];
      for (n = 0; n < sim.N; n++) if (sim.K[n] === ki && sim.PK[n] === 2) break;
      if (n === sim.N) return false;
      for (q = 0; q < 14; q++) {
        up = c ? (c.y < H / 2) === (q < 9) : sim.r() < .5; x = 212 + sim.r() * 54; y = up ? -r - 2 : H + r + 2;
        if ((!c || open(x, up ? r + 1 : H - r - 1, MX - HW - r - 1, c.y, r)) && !busy(x, y, r)) break;
      }
      if (q === 14) return false;          /* no room there now: at another moment */
      sim.side[ki][0]++; sim.X[n] = x; sim.Y[n] = y;
      if (c) { sim.PK[n] = 1; c.i = n; c.st = 'go'; c.x = MX - HW - r - 1; return true; }
      sim.VX[n] = (sim.r() - .4) * .9; sim.VY[n] = (up ? 1 : -1) * Math.sqrt(1 - sim.VX[n] * sim.VX[n]); sim.PK[n] = 3;
      return true;
    }
    /* the water molecules come into the model, or leave it. One that would lie on an ion takes another place on its own side, unseen:
       the water fades in */
    function showWater(on) {
      for (var n = 0; n < sim.N; n++) if (sim.K[n] === kW) {
        if (!on) { if (!sim.PK[n]) sim.PK[n] = 5; else if (sim.PK[n] === 3) park(n); else if (sim.PK[n] === 4) { sim.PK[n] = 2; sim.X[n] = -60; } }
        else if (sim.PK[n] === 5) {
          sim.PK[n] = 0;
          if (sim.TR[n] || sim.ED[n]) continue;
          for (var q = 0, left = sim.X[n] < MX; q < 90 && !(start(sim.X[n], sim.Y[n], 4) && lone(n)); q++) { sim.X[n] = left ? 8 + sim.r() * (W1 - 14) : IN + 6 + sim.r() * (W - IN - 14); sim.Y[n] = 8 + sim.r() * (H - 16); }
        }
      }
    }
    function lone(n) {
      for (var j = 0; j < sim.N; j++) if (j !== n && sim.PK[j] < 2 && !(sim.K[j] === kW && j > n)) { var dx = sim.X[j] - sim.X[n], dy = sim.Y[j] - sim.Y[n], R = rad(j) + rad(n); if (dx * dx + dy * dy < R * R) return false; }
      return true;
    }
    function comeIn(s) {
      var n, q;
      for (n = 0; n < s.N; n++) if (s.PK[n] === 3) {
        var r = rad(n), sp = s.kinds[s.K[n]].speed * DT;
        s.X[n] += s.VX[n] * sp; s.Y[n] += s.VY[n] * sp;
        if (s.VY[n] > 0 ? s.Y[n] > r + 4 : s.Y[n] < H - r - 4) s.PK[n] = 0; else push(s, n, r);
      } else if (s.PK[n] === 4) {
        /* straight on out of the picture, but never over the membrane: an ion that leaves near it slides along its face (one
           leaving up and to the left was drawn over the membrane's top end: check AC, 9 Dec 2026) */
        s.Y[n] += s.VY[n] * s.kinds[s.K[n]].speed * DT; s.X[n] = Math.max(IN + rad(n), s.X[n] + s.VX[n] * s.kinds[s.K[n]].speed * DT);
        if (s.Y[n] < -rad(n) - 2 || s.Y[n] > H + rad(n) + 2) { s.PK[n] = 2; s.X[n] = -60; }
      } else if (!s.PK[n] && !s.TR[n] && !s.ED[n] && s.X[n] > IN + 14 && s.side[s.K[n]][1] > s.kinds[s.K[n]].keep[1]) {
        /* the cell goes on above and below the picture: one too many at its edge leaves there, straight on */
        var y = s.Y[n] + s.VY[n] * s.kinds[s.K[n]].speed * DT, e = Math.max(3, rad(n));
        if (y < e || y > H - e) { s.side[s.K[n]][1]--; s.PK[n] = 4; }
      }
      /* the soil keeps its water, and its few ions of each kind */
      if (st.water && s.side[kW][0] < o.water[0]) bring(kW);
      IX.forEach(function (ki) { s.kinds[ki].keep[1] = st.wet > .5 ? Math.ceil(o.inside[1] / 2) : o.inside[1]; });
      if (st.act) IX.forEach(function (ki) {
        for (n = 0, q = 0; n < s.N; n++) if (s.K[n] === ki && s.X[n] < W1 && !(s.PK[n] === 1 || s.PK[n] === 2)) q++;
        if (q < o.soil) bring(ki);
      });
    }
    function carriers(s) {
      car.forEach(function (c, m) {
        var r = s.RK[c.ki], sp = s.kinds[c.ki].speed, rest = st.wet > .5 ? REST[m] : 0, n, l;
        c.T += DT;
        if (c.st === 'open') {
          c.turn = Math.max(0, c.turn - DT / BACK);
          if (!st.act) { c.T = 0; return; }
          if (c.T < rest) return;
          /* the nearest ion that has just hit something, with a clear way to this carrier; it never arrives before the pocket is open again */
          var best = -1, bd = 130, mx = MX - HW - r - 1;
          for (n = 0; n < s.N; n++) {
            if (s.K[n] !== c.ki || s.PK[n] || s.ED[n] || s.X[n] > W1 || Math.abs(s.VX[n] - pvx[n]) + Math.abs(s.VY[n] - pvy[n]) < 1e-4) continue;
            var dx = mx - s.X[n], dy = c.y - s.Y[n]; l = Math.hypot(dx, dy);
            if (dx < -1 || Math.abs(dy) > dx * 1.5 + 3 || l > bd || l / sp < c.turn * BACK + .1 || !open(s.X[n], s.Y[n], mx, c.y, r)) continue;
            best = n; bd = l;
          }
          if (best >= 0) { c.i = best; s.PK[best] = 1; c.st = 'go'; c.x = mx; s.ghosts.push({ cx: s.X[best], cy: s.Y[best], r: r }); }
          else if (c.T > rest + .4) { c.T = rest; bring(c.ki, c); }
          return;
        }
        var j = c.i;
        if (c.st === 'go') {          /* straight to the mouth of the pocket, then along it to its middle */
          c.turn = Math.max(0, c.turn - DT / BACK);
          var dx2 = c.x - s.X[j], dy2 = c.y - s.Y[j]; l = Math.hypot(dx2, dy2);
          if (l > sp * DT) { s.VX[j] = dx2 / l; s.VY[j] = dy2 / l; s.X[j] += s.VX[j] * sp * DT; s.Y[j] += s.VY[j] * sp * DT; }
          else { s.X[j] = c.x; s.Y[j] = c.y; if (c.x < MX - 3) c.x = MX - 2; else { c.st = 'bound'; c.T = 0; } }
          if (s.Y[j] > -r && s.Y[j] < H + r) push(s, j, r);
        } else if (c.st === 'bound') {          /* the energy comes from the mitochondrion */
          if (c.T > WAIT) { c.st = 'turn'; c.T = 0; }
        } else if (c.st === 'turn') {
          c.turn = clamp(c.T / TURN); s.X[j] = MX - 2 + 4 * ease(c.turn);
          if (c.turn >= 1) { c.st = 'out'; c.T = 0; }
        } else {
          s.X[j] += sp * DT; s.VX[j] = 1; s.VY[j] = 0; push(s, j, r);
          if (s.X[j] >= MX + HW + r + 1) { s.PK[j] = 0; s.side[c.ki][0]--; s.side[c.ki][1]++; s.ab[c.ki]++; c.st = 'open'; c.i = -1; c.T = 0; }
        }
      });
    }
    /* oxygen, a gas in the air spaces: straight lines, turning at the side of the space, at a grain and off each other. When water
       fills the spaces a little of it stays, dissolved in the water */
    function off(q, nx, ny) { var d = q.vx * nx + q.vy * ny; if (d < 0) { q.vx -= 2 * d * nx; q.vy -= 2 * d * ny; } }
    function gases() {
      gas.forEach(function (list, n) {
        var b = AIR[n];
        list.forEach(function (q, a) {
          q.x += q.vx * DT; q.y += q.vy * DT;
          if (within(n, b[0] + q.x, b[1] + q.y) < 6) {
            var gx = within(n, b[0] + q.x + .5, b[1] + q.y) - within(n, b[0] + q.x - .5, b[1] + q.y), gy = within(n, b[0] + q.x, b[1] + q.y + .5) - within(n, b[0] + q.x, b[1] + q.y - .5), g = Math.sqrt(gx * gx + gy * gy) || 1;
            off(q, gx / g, gy / g);
          }
          for (var j = 0; j < a; j++) { var p = list[j], dx = q.x - p.x, dy = q.y - p.y, d = Math.sqrt(dx * dx + dy * dy); if (d < 11 && d > 0) { off(q, dx / d, dy / d); off(p, -dx / d, -dy / d); } }
        });
      });
      for (var n = 0, at = [1, 4, 3], k = 0; n < sim.N; n++) if (sim.K[n] === kO) {
        if (st.wet > .9 && sim.PK[n] === 2) { sim.PK[n] = 0; sim.side[kO][0]++; sim.X[n] = AIR[at[k]][0]; sim.Y[n] = AIR[at[k]][1]; }
        else if (st.wet < .3 && !sim.PK[n]) park(n);
        k++;
      }
    }
    sim.onMove = function (s) {
      s.ghosts = [];
      if (!ready) { solids(s); return; }          /* the first places: nothing starts inside a solid shape */
      if (st.water !== shown) { shown = st.water; showWater(shown); }
      comeIn(s); solids(s); carriers(s); solids(s); gases();
      for (var n = 0; n < s.N; n++) { pvx[n] = s.VX[n]; pvy[n] = s.VY[n]; ring[n] = s.TR[n] && !s.PK[n] ? 1 : Math.max(0, ring[n] - DT / .25); }
    };
    sim.onMove.shapes = SOLID.concat(ORG).map(function (q) { return { d: q.d }; }).concat(AIR.map(function (b, n) { return { d: function (x, y) { return airD(n, x, y); } }; }));
    var reset0 = sim.reset;
    sim.reset = function () {
      car = CARY.map(function (y, n) { return { y: y, ki: IX[n], kind: KIND[n], st: 'open', i: -1, T: 0, x: 0, turn: 0 }; });
      st.water = shown = true; ring.fill(0); ready = false;
      gas = AIR.map(function (b) { return (b[2] > 23 ? [0, 1, 2] : [0, 1]).map(function (k) { var a = k * 2.1 + b[3]; return { x: b[2] * .36 * Math.cos(a), y: b[2] * .3 * Math.sin(a), vx: 24 * Math.cos(a * 1.7 + 1), vy: 24 * Math.sin(a * 1.7 + 1) }; }); });
      reset0.call(sim);
      /* those that will come in from the rest of the soil wait out of the picture */
      ['water'].concat(KIND, 'oxygen').forEach(function (k) {
        var ki = sim.kindIx(k), left = ki === kW ? EXTRA : ki === kO ? 3 : RES;
        for (var n = sim.N - 1; n >= 0 && left > 0; n--) if (sim.K[n] === ki && sim.X[n] < MX && !sim.PK[n]) { park(n); left--; }
      });
      for (var m = 0; m < sim.N; m++) { pvx[m] = sim.VX[m]; pvy[m] = sim.VY[m]; }
      ready = true;
    };
    sim.reset();

    /* ---------- the drawing. v, each 0 to 1: water (the water molecules and their channels), glow (the mitochondria), energy (its light),
       rings (round the water molecules that are crossing), arrows [of the ions, of the water], thin (a thinner arrow of the ions: fewer of
       them enter), gas (the oxygen of the air), and ring: [a kind, or 'all', how clear] (a ring round each ion of that kind) ---------- */
    function draw(c, t, v) {
      var wet = st.wet, n;
      D.frame(c, 0, 0, W, H, 16, function () {
        D.ground(c, 0, 0, W, H, C.dilute[0], C.dilute[1]);
        c.save(); c.beginPath(); c.rect(0, 0, W0, H); c.clip();
        if (wet < 1) AIR.forEach(function (b) { D.polyPath(c, airPts(b, 1 - wet)); c.fillStyle = '#12222F'; c.fill(); c.strokeStyle = 'rgba(205,232,250,.8)'; c.lineWidth = 1.3; c.stroke(); });
        /* the oxygen of the air, under the grains that cover part of an air space */
        if (v.gas > .01 && wet < .9) gas.forEach(function (list, k) { list.forEach(function (q, a) { D.mol(c, 'oxygen', AIR[k][0] + q.x * (1 - wet), AIR[k][1] + q.y * (1 - wet), t * .4 + a + k, 20, v.gas); }); });
        GRAINS.forEach(function (g, k) { MF.grain(c, g[0], g[1], g[2], g[3], g[4], seedOf(k)); });
        c.restore();
        /* the cell: wall, membrane, cytoplasm, mitochondria, vacuole */
        D.wallBand(c, W0, W1, 0, H);
        var cg = c.createLinearGradient(W1, 0, W, 0); cg.addColorStop(0, C.cyto0); cg.addColorStop(1, C.cyto1);
        c.fillStyle = cg; c.fillRect(W1, 0, W - W1, H);
        c.fillStyle = '#6E6450'; c.fillRect(W1, 0, IN - W1, H);
        D.bilayer(c, MX, 0, H, UM);
        c.save(); if (wet > .5) c.globalAlpha = .55;
        MITO.forEach(function (m, k) { D.mito(c, m[0], m[1], m[2], m[3], wet > .5 ? 0 : v.glow * (.42 + .3 * Math.sin(t * 2 + k))); });
        c.restore();
        c.fillStyle = C.sap0; D.rr(c, VAC.x, VAC.y, VAC.w, VAC.h, VAC.r); c.fill(); c.strokeStyle = 'rgba(120,48,92,.75)'; c.lineWidth = 1; c.stroke();
        if (v.water > .01) { c.globalAlpha = v.water; CHNY.forEach(function (y) { D.channel(c, MX, y, UM, { hh: 1.3, mouth: .92, pore: .5 }); }); c.globalAlpha = 1; }
        /* the carriers; the energy is light in the carrier while it changes shape, and before that light on its way from a mitochondrion */
        car.forEach(function (q) {
          var lit = q.st === 'turn' ? 1 - seg(q.T, TURN * .6, TURN) : q.st === 'bound' ? seg(q.T, WAIT - .15, WAIT) : 0;
          D.carrier(c, MX, q.y, UM, q.st === 'out' ? 1 : q.turn, lit * v.energy, { mid: .72, gap: 1.02, site: SITE[q.kind] });
        });
        if (v.energy > .01) car.forEach(function (q, k) {
          var e = q.st === 'bound' ? seg(q.T, WAIT - .72, WAIT - .06) : 0;
          if (e <= 0 || e >= 1) return;
          var m = MITO[k < 2 ? 0 : 1], a = Math.atan2(q.y - m[1], MX + 24 - m[0]), z = ease(e), ex = lerp(m[0] + Math.cos(a) * m[2], MX + 18, z), ey = lerp(m[1] + Math.sin(a) * m[2] * .5, q.y, z);
          c.save(); c.globalAlpha = v.energy;
          var rg = c.createRadialGradient(ex, ey, 1, ex, ey, 13); rg.addColorStop(0, 'rgba(255,246,190,1)'); rg.addColorStop(.4, 'rgba(255,214,70,.95)'); rg.addColorStop(1, 'rgba(255,200,40,0)');
          c.fillStyle = rg; c.beginPath(); c.arc(ex, ey, 13, 0, TAU); c.fill(); c.restore();
        });
        /* the arrows, in the free end of the membrane, under the particles: the movement of the ions, then the net movement of water */
        ['#7BE7CF', '#FFF3C4'].forEach(function (col, k) {
          if (v.arrows[k] < .01) return;
          var th = k ? 0 : v.thin || 0;
          c.globalAlpha = v.arrows[k]; D.arrow(c, MX - 84, ARROWS[k], MX + 92, ARROWS[k], lerp(8, 3, th), col, { head: lerp(16, 12, th), headW: lerp(8.8, 6.6, th) }); c.globalAlpha = 1;
        });
        /* the particles: the water, then the ions; a dark edge lets a pale molecule be seen on the pale cytoplasm */
        if (v.water > .01) for (n = 0; n < sim.N; n++) if (sim.K[n] === kW && sim.PK[n] !== 2) D.mol(c, 'water', sim.X[n], sim.Y[n], sim.A[n], U, v.water, true);
        if (v.rings > .01) for (n = 0; n < sim.N; n++) if (sim.K[n] === kW && ring[n] > .02) circle(c, sim.X[n], sim.Y[n], 8, ring[n] * v.rings);
        if (wet > .5) for (n = 0; n < sim.N; n++) if (sim.K[n] === kO && !sim.PK[n]) D.mol(c, 'oxygen', sim.X[n], sim.Y[n], sim.A[n], 20, seg(wet, .5, 1));
        KIND.forEach(function (k, m) {
          for (n = 0; n < sim.N; n++) if (sim.K[n] === IX[m]) {
            /* each ion with its shell of water, faint, so that the many ions of the cytoplasm are never lost among their water (as in
               active transport); bare inside a carrier, where the carrier itself may draw it (PK 2). Its clock runs there too, so
               its water gathers round it again when it leaves the carrier (js/mem-draw.js, `clock`) */
            var bare = !!(sim.TR[n] || sim.PK[n]), w = D.clock(sim, n, bare);
            if (sim.PK[n] === 2) continue;
            D.mol(c, k, sim.X[n], sim.Y[n], sim.A[n], U, 1, true, bare, .45, w);
            if (v.ring && (v.ring[0] === k || v.ring[0] === 'all') && v.ring[1] > .01) circle(c, sim.X[n], sim.Y[n], 10.5, v.ring[1]);
          }
        });
      });
    }
    function circle(c, x, y, r, a) { c.strokeStyle = 'rgba(10,20,30,' + (.45 * a).toFixed(3) + ')'; c.lineWidth = 2.8; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.strokeStyle = 'rgba(255,240,190,' + a.toFixed(3) + ')'; c.lineWidth = 1.5; c.stroke(); }
    /* how many ions are in the soil water and in the cell now: one inside a carrier is in neither */
    function ions() { var a = [0, 0]; for (var n = 0; n < sim.N; n++) if (sim.K[n] !== kW && sim.K[n] !== kO && sim.PK[n] !== 2) { if (sim.X[n] < MX - HW) a[0]++; else if (sim.X[n] > MX + HW - 1) a[1]++; } return a; }
    return { sim: sim, st: st, draw: draw, ions: ions, car: function () { return car; } };
  }

  /* ---------- the names, and the titles of the two sides ----------
     The vacuole is named from x 530, not near the picture's right edge, where its name could not stand both over its own line
     and 10 px inside the edge (tools/edge-names.mjs; the mitochondrion's name was then pushed off its line, picture-truth U,
     10 Dec 2026). The soil water's title says "in soil water", not "in the soil water": with that room the picture is smaller in a
     short window, and its words fitted their side's bar only at 11.8 px (picture-truth T, 1366 x 650) */
  function names(o) {
    return [{ id: 'air', text: o && o.wet ? 'water fills the air spaces' : o && o.gas ? 'air space, with oxygen' : 'air space', x: 116, y: 40, side: 'T' },
      { id: 'car', text: 'protein carrier', x: MX, y: 11, side: 'T' }, { id: 'mi', text: 'mitochondrion', x: 462, y: 50, side: 'T' }, { id: 'vac', text: 'vacuole', x: 530, y: 156, side: 'T' },
      { id: 'grain', text: 'soil grain', x: 80, y: 316, side: 'B' }, { id: 'sw', text: 'soil water', x: 199, y: 322, side: 'B' }, { id: 'wall', text: 'cell wall', x: 277, y: 326, side: 'B' },
      { id: 'mem', text: 'cell membrane', x: MX + 21, y: 326, side: 'B' }, { id: 'cyt', text: 'cytoplasm', x: 505, y: 316, side: 'B' }];
  }
  function sides(what) {
    return what === 'water'
      ? [title('l', 'hi', 'Higher water potential', 'soil water: few ions', 0, 272), title('r', 'lo', 'Lower water potential', 'cell: many ions', 288, W)]
      : [title('l', 'lo', 'Lower concentration', 'of mineral ions, in soil water', 0, 272), title('r', 'hi', 'Higher concentration', 'of mineral ions, in the cell', 288, W)];
  }
  /* where the kinds of ion are not the subject, the key has one line for all four, so that it stays short in a small window */
  var KINDS = [['nitrate', 'nitrate ion'], ['mg', 'magnesium ion'], ['potassium', 'potassium ion'], ['phosphate', 'phosphate ion']], ALL = ['ions4', 'mineral ions'], WATER = [['water', 'water molecule'], ['channel', 'channel protein for water'], ['crossing', 'molecule that crosses']], ENERGY = ['energy', 'energy from respiration'];

  /* ==================================================================================== How mineral ions and water enter a root hair cell
     The ions first, then what they cause: the cell holds the more concentrated solution, its water potential is lower, and water
     enters by osmosis. All the processes go on all the time; each step shows the next one clearly. */
  L.add('rootfilm', Film({
    title: 'How mineral ions and water enter a root hair cell',
    aria: 'The edge of a root hair cell in the soil. Protein carriers move nitrate, magnesium, potassium and phosphate ions from the soil water into the cell, using energy from mitochondria. The cell then holds many more ions than the soil water, so its water potential is lower, and water molecules cross the cell membrane in both directions, through channel proteins and between the lipids, with more entering the cell than leaving it.',
    pills: [['s', 'Ions in the soil water:'], ['c', 'Ions in the cell:'], ['i', 'Water into the cell:'], ['o', 'Water out of the cell:']],
    key: KINDS.map(function (q) { return q.concat([[0, 1, 2]]); }).concat([ALL.concat([[3, 4]])], WATER.map(function (q) { return q.concat([[3, 4]]); }), [ENERGY.concat([[1, 2, 3, 4]]), ['against', 'active transport of ions', [1, 4]], ['net', 'osmosis: net movement of water', [3, 4]]]),
    notes: [['Only some ions and molecules are drawn, and much too large; the cell wall is much too thin.']],
    lines: [1, 1], sides: 'over',
    M: [0, 8, 22, 29, 41, 48],
    steps: [
      { t: 0, h: 'Why roots need active transport', p: [['ig', 'The **soil water** holds few **mineral ions**, and the root hair cell holds many.', 'card'], ['ig', 'The rings show each kind, one after another: **nitrate**, **magnesium**, **potassium** and **phosphate** ions.']] },
      { t: 8, h: 'Mineral ions enter', p: [['ig', '**Protein carriers** move the ions into the cell, **against the concentration gradient**, each kind through its own carrier. **Respiration** in the **mitochondria** releases the energy.'], ['ig', 'This is **active transport**.'], ['bey', 'Pumps make the inside of the cell **negative**, so positive magnesium ions can even enter with no active transport. In the exam, write active transport.']] },
      { t: 22, h: 'The cell has the lower water potential', p: [['ig', 'The ringed ions are **solutes**: the solution in the cell is now more **concentrated** than the soil water.'], ['ig', 'Dissolved particles lower the water potential. The more particles, the lower it is, whatever they are.'], ['ig', 'So the absorbed ions **lower the water potential** in the cell.'], ['ib', 'The soil water is **hypotonic** to the cytoplasm, so the net movement of water is into the cell (D2.3.3).']] },
      { t: 29, h: 'Water enters', p: [['ig', 'Now the picture shows the water molecules, and a ring marks each one that crosses. Water molecules cross the **partially permeable** membrane in **both directions**, most through the channel proteins and some between the lipids; the ions do not.'], ['ig', 'More water molecules enter than leave. This **net movement of water**, from a **higher** to a **lower water potential**, is **osmosis**. Osmosis needs no energy from respiration.'], ['ib', 'Water crosses mostly through **aquaporins**, and some between the phospholipids; the membrane is **impermeable** to the ions, so the **solute concentrations** remain different (B2.1.5).']] },
      { t: 41, h: 'Two processes at one membrane', p: [['ig', 'Water enters by **osmosis**, and mineral ions enter by **active transport**.', 'card'], ['ig', 'The cell continues to absorb ions, so the water potential in the cell remains **lower** than in the soil water, and water continues to enter.'], ['ig', 'The water and the ions then move through the root cortex cells to the **xylem**.']] }
    ],
    make: function () {
      var R = make({ seed: 5, inside: [3, 6], soil: 1, water: [46, 24] }), base = { ab: 0, ba: 0, on: false };
      function rules(t, s) {
        R.st.act = t >= 8.2; R.st.water = t >= 29;
        /* the counters of the water start at zero when the step about its crossing starts */
        if (t < 29) base.on = false;
        else if (!base.on) { var x = s.crossed('water'); base.ab = x.ab; base.ba = x.ba; base.on = true; }
      }
      var tr = Sim.Track(R.sim, rules), ORDER = ['nitrate', 'mg', 'potassium', 'phosphate'];
      function crossed() { var x = R.sim.crossed('water'); return base.on ? [x.ab - base.ab, x.ba - base.ba] : [0, 0]; }
      return {
        W: W, H: H, seek: function (t) { tr.seek(t); }, to: function (t) { tr.to(t); }, idle: function (d) { tr.idle(d); },
        draw: function (c, t) {
          /* step 1: each kind of ion is ringed for a moment, one after another, and again while the step waits for the reader (the
             particles' own time); step 3: every ion, few in the soil water and many in the cell; then the water, and its crossings */
          var q = Math.max(0, R.sim.t - .8) / 1.6, n = Math.floor(q) % 4, f = q % 1, x = crossed(), late = seg(t, 22, 23), both = seg(t, 41, 42.2), all = seg(t, 22.4, 23) * (1 - seg(t, 29, 29.6));
          R.draw(c, t, {
            water: seg(t, 29, 30.4), gas: 0, glow: seg(t, 8, 9.2), energy: 1, rings: seg(t, 30, 31),
            ring: all > 0 ? ['all', .8 * all] : t < 8.3 && R.sim.t > .8 ? [ORDER[n], Math.min(seg(f, 0, .16), 1 - seg(f, .84, 1)) * (1 - seg(t, 7.9, 8.3))] : null,
            arrows: [seg(t, 9.6, 10.8) * (1 - late) + both, t > 29 && x[0] - x[1] >= 3 ? seg(t, 31, 32) : 0]
          });
        },
        labels: function (t) { return names().concat(sides(t >= 25.4 ? 'water' : 'ions')); },
        read: function (t, pill) {
          var n = R.ions(), x = crossed(), on = t >= 29;
          pill('s', String(n[0]), 'lo'); pill('c', String(n[1]), 'hi');
          pill('i', on ? String(x[0]) : '–', 'ok'); pill('o', on ? String(x[1]) : '–', 'ok');
        }
      };
    }
  }));

  global.MemRoot = { make: make, W: W, H: H, KINDS: KINDS, ALL: ALL, WATER: WATER, ENERGY: ENERGY, names: names, sides: sides };
})(window);
