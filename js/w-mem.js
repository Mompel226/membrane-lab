/* ============================================================
   w-mem.js — five of the Membrane Lab's six step animations (the sixth, the root hair cell, is in mem-root.js), and the plant that wilts.

   Each step's words are in parts with their level (the Inheritance Lab's rule): IGCSE lines first; IB lines name their
   statement of the IB Biology guide (2025) in a comment; Beyond lines are in neither syllabus.
   Every process here is true at every frame:
   - particles keep moving at equilibrium, and a net movement is only ever the difference of two counted movements;
   - the two regions compared are always equal volumes;
   - sizes at the membrane are true relative to each other (js/mem-draw.js);
   - only some of the water molecules are drawn at the membrane (liquid water fills the whole space), and the keys say so.
   ============================================================ */
(function (global) {
  'use strict';
  var L = global.CircLearn, K = global.WKit, D = global.MemDraw, Sim = global.MemSim, Film = global.MemFilm;
  if (!L || !K || !D || !Sim || !Film) return;
  var seg = D.seg, ease = D.ease, lerp = D.lerp, clamp = D.clamp, C = D.C;

  /* every particle of a simulation, kind by kind, so a small one is never hidden under a large one */
  /* shellA: the water of each shell as faint as the picture's own water (shellA), the particle itself whole on top. Each
     dissolved particle has its own clock, so the water of its shell keeps changing (js/mem-draw.js, `clock`) */
  function molsBy(c, s, u, order, shellA) {
    order.forEach(function (nm) { var k = s.kindIx(nm), wet = D.wet(nm); for (var i = 0; i < s.N; i++) if (s.K[i] === k) {
      var bare = !!(s.TR[i] || s.PK[i]);
      D.mol(c, nm, s.X[i], s.Y[i], s.A[i], u, null, null, bare, shellA, wet ? D.clock(s, i, bare) : null);
    } });
  }
  /* the water round the ions, faint, so that an ion is never lost among the water it moves in */
  function faintWater(c, s, u) { var k = s.kindIx('water'); for (var i = 0; i < s.N; i++) if (s.K[i] === k) D.mol(c, 'water', s.X[i], s.Y[i], s.A[i], u, .4); }
  function scene(sim, rules, o) {
    var tr = Sim.Track(sim, rules);
    return Object.assign({ W: sim.w, H: sim.h, seek: function (t) { tr.seek(t); }, to: function (t) { tr.to(t); }, idle: function (d) { tr.idle(d); } }, o);
  }
  var WHITE = '#FFFFFF', NET = '#FFF3C4', title = global.MemStage.title, spot = global.MemStage.spot;
  /* where the channel proteins stand in a membrane, below the arrow of the net movement */
  function lanes(H) { return [H * .36, H * .61, H * .86]; }
  /* free ions move round the protein carrier and the mitochondrion, never over them, so a pupil can see which ion the
     carrier holds: a particle that enters either shape is put back on its edge */
  function keepClear(cx, cy, u, E) {
    var ax = 3.45 * u, ay = 2.9 * u;
    /* a particle that meets either shape bounces off its surface, as off any solid: its speed keeps, its direction is mirrored
       at the surface's own normal */
    function off(s, i, nx, ny) { var l = Math.sqrt(nx * nx + ny * ny) || 1; nx /= l; ny /= l; var v = s.VX[i] * nx + s.VY[i] * ny; if (v < 0) { s.VX[i] -= 2 * v * nx; s.VY[i] -= 2 * v * ny; } }
    var fn = function (s) {
      for (var i = 0; i < s.N; i++) {
        var dx = s.X[i] - cx, dy = s.Y[i] - cy, q = dx * dx / (ax * ax) + dy * dy / (ay * ay);
        if (q < 1 && q > 0) { var f = 1 / Math.sqrt(q); s.X[i] = cx + dx * f; s.Y[i] = cy + dy * f; off(s, i, dx / (ax * ax), dy / (ay * ay)); }
        if (E) {
          var ex = s.X[i] - E.x, ey = s.Y[i] - E.y, d2 = ex * ex + ey * ey;
          if (d2 < E.r * E.r && d2 > 0) { var g = (E.r + 1) / Math.sqrt(d2); s.X[i] = E.x + ex * g; s.Y[i] = E.y + ey * g; off(s, i, ex, ey); }
        }
      }
    };
    /* for tools/motion-truth.mjs: the shapes a turn can be off */
    fn.shapes = [{ cx: cx, cy: cy, ax: ax, ay: ay }].concat(E ? [{ cx: E.x, cy: E.y, ax: E.r, ay: E.r }] : []);
    return fn;
  }

  /* a molecule that is drawn by the scene itself (the ion in the carrier) is solid too: the particles of the simulation that meet it
     bounce off it, as off any particle. (x, y): where it is now, r: its radius. `s.ghosts` is for tools/motion-truth.mjs */
  function pushAside(s, x, y, r) {
    (s.ghosts = s.ghosts || []).push({ cx: x, cy: y, r: r });
    for (var i = 0; i < s.N; i++) {
      if (s.TR[i] || s.ED[i]) continue;
      var R = r + (s.RK ? s.RK[s.K[i]] : 0), dx = s.X[i] - x, dy = s.Y[i] - y, d2 = dx * dx + dy * dy;
      if (d2 >= R * R || !d2) continue;
      var d = Math.sqrt(d2), ux = dx / d, uy = dy / d, v = s.VX[i] * ux + s.VY[i] * uy;
      s.X[i] = Math.max(3, Math.min(s.w - 3, x + ux * R)); s.Y[i] = Math.max(3, Math.min(s.h - 3, y + uy * R));
      if (v < 0) { s.VX[i] -= 2 * v * ux; s.VY[i] -= 2 * v * uy; }
    }
  }

  /* ==================================================================================== 1. Diffusion, step by step */
  L.add('diffusionfilm', Film({
    title: 'Diffusion, step by step',
    aria: 'Scent particles and air particles move at random in two boxes of equal volume, with a graph of the concentration of scent across the boxes under them. A divider is lifted, the scent spreads, the graph slopes down from left to right and then becomes flat, and the two concentrations become equal.',
    pills: [['l', 'Left box:', 'scent', 'scent particles'], ['r', 'Right box:', 'scent', 'scent particles'], ['n', 'Net movement:']],
    key: [['scent', 'scent particle'], ['air', 'air particle'], ['net', 'net movement', [2, 3]], ['ways', 'crossing each way', [3]]],
    lines: [1, 2], sides: 'in',
    /* the divider stays down until step 3, so waiting in steps 1 and 2 changes nothing; step 3 waits while the slope is
       clear, and if a reader waits longer the scent goes on spreading, as it would; equilibrium comes during step 4 */
    M: [0, 6, 11, 19, 31],
    steps: [
      { t: 0, h: 'Particles move at random', p: [['ig', 'Every particle moves in a straight line until it hits something, then moves in a new direction. This is **random movement**.', 'card'], ['ig', 'Follow the ringed particle.']] },
      { t: 6, h: 'Two concentrations', p: [['ig', 'The two boxes have **equal volumes**. All the scent particles are in the left box, so the left box has the higher **concentration** of scent. The graph shows the concentration of scent across the boxes.']] },
      { t: 11, h: 'Down the gradient', p: [['ig', 'Particles cross **in both directions**. More scent particles cross from left to right, because more are on the left.', 'card'], ['ig', 'This net movement **down the concentration gradient** is **diffusion**. While you read, the scent continues to spread.']] },
      { t: 19, h: 'Equilibrium', p: [['ig', 'The concentrations become **equal**. The particles do not stop: equal numbers cross each way, so the **net movement is zero**.', 'card'], ['ig', 'The graph becomes flat: there is no concentration gradient.'], ['bey', 'The **air particles** diffused too, **the opposite way**.']] }
    ],
    make: function () {
      /* H: the box. Under it, the graph of the concentration of scent across the box (as the station's picture) */
      var W = 560, H = 330, GY = H + 12, GH = 96, dv = { r: 0, eq: 1e9 }, G = null;
      var sim = Sim.make({
        /* a run that is still clearly unequal when step 3 ends (19 s) and equal at 24 s, in the step about equilibrium (30 Nov
           2026: the run before became equal only after the film had ended) */
        seed: 36, w: W, h: H, hit: true,
        /* the divider is the only wall: a particle that meets the opening always crosses */
        gate: { x: W / 2, hw: 3, thin: true, blocks: function (y) { return y < H - dv.r; }, pass: function (k, y) { return y < H - dv.r ? 0 : 1; } },
        kinds: { air: { n: [14, 40], speed: 116, r: 6 }, scent: { n: [26, 0], speed: 116, r: 6.5 } }
      });
      var ringI = sim.kinds[0].n[0] + sim.kinds[0].n[1];   /* the first scent particle */
      /* the graph holds exactly the scent counted on each side of the middle (MemSim.wave): the step until a particle crosses */
      var prof = Sim.wave(sim, 'scent', { full: 26 / (W / 2), mid: W / 2, split: function () { return dv.r < H ? W / 2 : null; }, open: function () { return dv.r / H; } });
      /* the ringed particle's path, and the moment it last changed direction: the ring pulses as it hits something */
      var vx0 = 0, vy0 = 0, hitAt = -9;
      sim.onMove = function (s) {
        s.trail.push(s.X[ringI], s.Y[ringI]); if (s.trail.length > 150) s.trail.splice(0, 2);
        if (s.VX[ringI] !== vx0 || s.VY[ringI] !== vy0) { vx0 = s.VX[ringI]; vy0 = s.VY[ringI]; hitAt = s.t; }
        prof.step(Sim.DT);
      };
      var reset0 = sim.reset; sim.reset = function () { reset0.call(sim); vx0 = vy0 = 0; hitAt = -9; dv.r = 0; dv.eq = 1e9; prof.reset(); prof.step(0); };
      prof.step(0);
      function rules(t, s) {
        dv.r = (H + 10) * ease(seg(t, 11.2, 13.6));
        /* the first moment the counts are within 2 of each other AND the graph is flat: from then on the picture says "equal" */
        if (t >= 14 && dv.eq > t) { var m = s.count('scent'); if (Math.abs(m[0] - m[1]) <= 2 && prof.flat()) dv.eq = t; }
      }
      return scene(sim, rules, {
        H: GY + GH,
        draw: function (c, t) {
          D.frame(c, 0, 0, W, H, 16, function () {
            D.ground(c, 0, 0, W, H, C.air1, C.air0);
            /* once concentration is the subject, the box shows it: red higher, blue lower */
            if (t >= 6.2) D.heatTint(c, 0, 0, W, H, prof, .3 * clamp((t - 6.2) / .6));
            /* the two equal volumes, marked on the ground */
            c.strokeStyle = 'rgba(190,220,245,.4)'; c.lineWidth = 1; c.setLineDash([3, 5]);
            c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2, H); c.stroke(); c.setLineDash([]);
            /* the ringed particle's path */
            var ring = clamp(1 - seg(t, 6, 6.7));
            if (ring > 0 && sim.trail.length > 4) {
              c.strokeStyle = 'rgba(255,230,160,' + (.75 * ring).toFixed(3) + ')'; c.lineWidth = 1.5; c.lineJoin = 'round';
              c.beginPath(); for (var i = 0; i < sim.trail.length; i += 2) c[i ? 'lineTo' : 'moveTo'](sim.trail[i], sim.trail[i + 1]); c.stroke();
            }
            molsBy(c, sim, 34, ['air', 'scent']);
            if (ring > 0) {
              var pulse = clamp(1 - (sim.t - hitAt) / .3);
              c.strokeStyle = 'rgba(255,240,190,' + ring.toFixed(3) + ')'; c.lineWidth = 2 + 1.4 * pulse;
              c.beginPath(); c.arc(sim.X[ringI], sim.Y[ringI], 12 + 6 * pulse, 0, D.TAU); c.stroke();
            }
            /* the divider: a plate that lifts straight up, out of the box */
            var by = H - dv.r;
            if (by > -4) {
              var lg = c.createLinearGradient(W / 2 - 4, 0, W / 2 + 4, 0);
              lg.addColorStop(0, '#9FB4C8'); lg.addColorStop(.5, '#E8F1F8'); lg.addColorStop(1, '#8499AE');
              c.fillStyle = lg; c.fillRect(W / 2 - 3.5, -2, 7, by + 2);
              c.fillStyle = '#5E7387'; c.fillRect(W / 2 - 3.5, by - 1.5, 7, 2);
            }
            /* the net movement */
            var a = t < dv.eq ? seg(t, 14.2, 15.2) : 0;
            if (a > 0) { c.globalAlpha = a; D.arrow(c, W / 2 - 58, H / 2, W / 2 + 62, H / 2, 16, NET, { head: 22, headW: 18 }); c.globalAlpha = 1; }
            var b = t >= dv.eq ? 1 : 0;
            if (b > 0) {
              c.globalAlpha = b;
              D.arrow(c, W / 2 - 46, H / 2 - 18, W / 2 + 46, H / 2 - 18, 7, WHITE, { head: 15, headW: 11 });
              D.arrow(c, W / 2 + 46, H / 2 + 18, W / 2 - 46, H / 2 + 18, 7, WHITE, { head: 15, headW: 11 });
              c.globalAlpha = 1;
            }
          });
          /* the graph; while the net movement is the subject, the way down its slope */
          G = D.concGraph(c, prof, { x: 0, y: GY, w: W, h: GH, mid: W / 2 });
          var aS = t < dv.eq ? seg(t, 14.2, 15.2) : 0, sl = aS > 0 && D.slopeOf(G, prof);
          if (sl) { c.globalAlpha = aS; D.arrow(c, sl.a[0] + 6, sl.a[1] - 13, sl.b[0] - 6, sl.b[1] - 13, 7, NET, { head: 14, headW: 11 }); c.globalAlpha = 1; }
        },
        labels: function (t) {
          var it = [];
          if (t < 13.6) it.push({ id: 'dv', text: 'divider', x: W / 2, y: 22, side: 'T' });
          if (t >= 6.2) {
            var eq = t >= dv.eq;
            it.push(title('hi', eq ? '' : 'hi', eq ? 'Equal concentration' : 'Higher concentration', 'of scent', 0, W / 2 - 34));
            it.push(title('lo', eq ? '' : 'lo', eq ? 'Equal concentration' : 'Lower concentration', 'of scent', W / 2 + 34, W));
          }
          if (G) {
            /* the graph's name stands clear of the slope's */
            var sl = t < dv.eq && D.slopeOf(G, prof), on = sl && t >= 14.2, sx = sl ? (sl.a[0] + sl.b[0]) / 2 : W / 2;
            it.push({ id: 'graph', text: 'concentration of scent across the box', x: on && sx < 300 ? W - 110 : 110, y: G.base - 3, side: 'B' });
            if (on) it.push({ id: 'slope', text: 'concentration gradient', x: sx, y: (sl.a[1] + sl.b[1]) / 2, side: 'B' });
            if (t >= dv.eq) it.push({ id: 'flat', text: 'no concentration gradient', x: W * .55, y: G.pts[Math.round(G.pts.length * .55)][1], side: 'B' });
          }
          return it;
        },
        read: function (t, pill) {
          var n = sim.count('scent'), x = sim.crossed('scent'), d = t >= dv.eq ? 0 : n[0] - n[1];
          pill('l', String(n[0]), d > 2 ? 'hi' : d < -2 ? 'lo' : 'ok');
          pill('r', String(n[1]), d > 2 ? 'lo' : d < -2 ? 'hi' : 'ok');
          pill('n', t < 13 ? 'none yet' : t >= dv.eq ? 'about zero now' : '→ ' + Math.max(0, x.net) + (x.net === 1 ? ' particle' : ' particles') + ' so far', t >= dv.eq ? 'ok' : 'warn');
        }
      });
    }
  }));

  /* ==================================================================================== 2. From a cell to its membrane
     The camera goes from the whole root hair cell to its tip, and a close-up of the cell membrane grows out of that spot
     (memory: a close-up is a window in the wider picture). The tip's membrane is upright there, as it is in the close-up:
     the soil is on the left and the cytoplasm on the right. */
  var GRAIN = { x: 0, y: 0 }, AIR = { x: 34, y: 262 };
  var SOIL = (function () {
    var r = Sim.rng(19), g = [];
    for (var i = 0; i < 46; i++) g.push({ x: r() * 620 - 30, y: r() * 400 - 30, a: 18 + r() * 30, b: 15 + r() * 22, rot: r() * 3, s: r() });
    g = g.filter(function (q) {                                                /* no grain lies across the root hair */
      return !(q.y > 118 && q.y < 222 && q.x > 40) && !(q.x > 320 && q.y > 70 && q.y < 270);
    });
    /* a whole grain in the lower half, to name */
    var nm = g.filter(function (q) { return q.y > 245 && q.y < 310 && q.x > 150 && q.x < 330; })[0] || g[0];
    GRAIN.x = nm.x; GRAIN.y = nm.y;
    return g;
  })();
  function soil(c) { SOIL.forEach(function (q) { grain(c, q.x, q.y, q.a, q.b, q.rot, q.s); }); }
  /* a soil grain: a smooth rounded stone, lit from the upper left, with the thin film of soil water round it */
  function grain(c, x, y, a, b, rot, s) {
    var pts = [], n = 14;
    for (var i = 0; i < n; i++) {
      var th = i / n * D.TAU, f = 1 + .1 * Math.sin(i * 2.3 + s * 9) + .07 * Math.sin(i * 4.1 + s * 5);
      pts.push([a * f * Math.cos(th), b * f * Math.sin(th)]);
    }
    c.save(); c.translate(x, y); c.rotate(rot);
    D.polyPath(c, pts.map(function (p) { return [p[0] * 1.09, p[1] * 1.12]; }));
    c.fillStyle = 'rgba(120,200,240,.34)'; c.fill();
    c.rotate(-rot);
    var lg = c.createRadialGradient(-a * .38, -b * .42, 2, 0, 0, Math.max(a, b) * 1.25);
    lg.addColorStop(0, s > .5 ? '#C4A684' : '#AE9070'); lg.addColorStop(.55, s > .5 ? '#8E7053' : '#7E6248'); lg.addColorStop(1, '#4D3A2A');
    c.rotate(rot);
    D.polyPath(c, pts); c.fillStyle = lg; c.fill();
    c.strokeStyle = 'rgba(40,28,18,.55)'; c.lineWidth = .8; c.stroke();
    c.restore();
  }
  /* a root hair cell: the body at the right, the hair running left, its tip at the left. o: { glowM } */
  function rootHairCell(c, o) {
    o = o || {};
    var x0 = 346, y0 = 92, w = 200, h = 150, hy = 170, tip = 92, hr = 11;
    function outline(k) {
      /* the hair and the body as one outline; k insets it (the wall, then the membrane) */
      var r = Math.max(2, hr - k);
      c.beginPath();
      c.moveTo(tip + r + k, hy - r);
      c.lineTo(x0 + k - 26, hy - r);
      c.quadraticCurveTo(x0 + k, hy - r - 2, x0 + k, hy - r - 26);
      c.lineTo(x0 + k, y0 + k + 16);
      c.quadraticCurveTo(x0 + k, y0 + k, x0 + k + 16, y0 + k);
      c.lineTo(x0 + w - k - 16, y0 + k);
      c.quadraticCurveTo(x0 + w - k, y0 + k, x0 + w - k, y0 + k + 16);
      c.lineTo(x0 + w - k, y0 + h - k - 16);
      c.quadraticCurveTo(x0 + w - k, y0 + h - k, x0 + w - k - 16, y0 + h - k);
      c.lineTo(x0 + k + 16, y0 + h - k);
      c.quadraticCurveTo(x0 + k, y0 + h - k, x0 + k, y0 + h - k - 16);
      c.lineTo(x0 + k, hy + r + 26);
      c.quadraticCurveTo(x0 + k, hy + r + 2, x0 + k - 26, hy + r);
      c.lineTo(tip + r + k, hy + r);
      c.arc(tip + r + k, hy, r, Math.PI / 2, Math.PI * 1.5);
      c.closePath();
    }
    /* the thin layer of soil water on the cell */
    outline(-3.5); c.fillStyle = 'rgba(120,200,240,.42)'; c.fill();
    outline(0);
    var lg = c.createLinearGradient(tip, y0, x0 + w, y0 + h); lg.addColorStop(0, C.wall0); lg.addColorStop(1, C.wall1);
    c.fillStyle = lg; c.fill(); c.strokeStyle = C.wallLo; c.lineWidth = 1; c.stroke();
    outline(4);
    var cg = c.createLinearGradient(0, y0, 0, y0 + h); cg.addColorStop(0, C.cyto0); cg.addColorStop(1, C.cyto1);
    c.fillStyle = cg; c.fill(); c.strokeStyle = C.memb; c.lineWidth = 1.3; c.stroke();
    /* the vacuole, the nucleus, the mitochondria */
    D.rr(c, x0 + 34, y0 + 26, w - 62, h - 56, 26);
    var vg = c.createLinearGradient(0, y0 + 26, 0, y0 + h - 30); vg.addColorStop(0, C.sap0); vg.addColorStop(1, C.sap1);
    c.fillStyle = vg; c.fill(); c.strokeStyle = 'rgba(120,48,92,.75)'; c.lineWidth = 1; c.stroke();
    var nx = x0 + 22, ny = y0 + h - 30, nr = 15;
    var ng = c.createRadialGradient(nx - 4, ny - 5, 1, nx, ny, nr); ng.addColorStop(0, C.nuc0); ng.addColorStop(1, C.nuc1);
    c.fillStyle = ng; c.beginPath(); c.arc(nx, ny, nr, 0, D.TAU); c.fill(); c.strokeStyle = C.nucLo; c.lineWidth = 1; c.stroke();
    [[x0 + 62, y0 + 15, 0], [x0 + 120, y0 + 14, .2], [x0 + w - 16, y0 + 56, 1.5], [x0 + w - 44, y0 + h - 13, .1], [x0 + 92, y0 + h - 13, -.1], [210, hy, 0]].forEach(function (m) { D.mito(c, m[0], m[1], 10, m[2], o.glowM || 0); });
  }
  L.add('zoomfilm', Film({
    title: 'From a cell to its membrane',
    aria: 'A root hair cell in the soil, with a thin layer of soil water on it. The view zooms to the tip of the root hair and then to its cell membrane, where oxygen molecules dissolved in the soil water cross in both directions.',
    pills: [['w', 'Width of this view:'], ['i', 'Oxygen into the cell:'], ['o', 'Oxygen out of the cell:']],
    key: [['oxygen', 'oxygen molecule', [1, 2, 3]], ['lipid', 'lipid of the cell membrane', [1, 2, 3]], ['ways', 'crossing each way', [2, 3]], ['net', 'net movement', [2, 3]]],
    notes: [['Mitochondria are not drawn to scale, and the real cell wall is much thicker.']],
    sides: 'in',
    M: [0, 6, 13, 24, 34],
    steps: [
      { t: 0, h: 'A root hair cell in the soil', p: [['ig', 'This **root hair cell** is alive and **respiring**, so it needs **oxygen**. Oxygen from the air spaces dissolves in the **soil water** on the cell.']] },
      { t: 6, h: 'Closer: the cell membrane', p: [['ig', 'This is the tip of the **root hair**. Oxygen passes through the **cell wall**. Inside the wall is the **cell membrane**, two layers of lipid molecules.'], ['ib', '**Amphipathic** phospholipids, with **hydrophilic** heads and **hydrophobic** tails, form a **phospholipid bilayer** in water (B2.1.1). The bilayer’s hydrophobic core has **low permeability** to large molecules, ions and polar molecules: a **barrier** between two solutions (B2.1.2).']] },
      { t: 13, h: 'Oxygen crosses both ways', p: [['ig', 'Oxygen molecules pass between the lipids **in both directions**. More oxygen molecules are outside, so more cross **into the cell** than leave the cell.'], ['ib', 'Oxygen and carbon dioxide cross by **simple diffusion**, between the phospholipids (B2.1.3). Simple diffusion is not **selective**: only a particle’s size, and whether the particle is **hydrophilic** or **hydrophobic**, decide (B2.1.8).']] },
      { t: 24, h: 'Respiration keeps the gradient', p: [['ig', 'A **mitochondrion** uses oxygen in **respiration**, so the oxygen concentration inside the cell remains **lower** than outside. The **concentration gradient** remains, so the **net movement** of oxygen into the cell, by **diffusion**, continues.']] }
    ],
    make: function () {
      var W = 560, H = 330, u = 26, FX = 96, FY = 170, E = { x: W + 120, y: H + 96, r: 300 }, base = { ab: 0, ba: 0, on: false };
      var sim = Sim.make({
        seed: 6, w: W, h: H, hit: true,
        gate: { x: W / 2, hw: 2.5 * u, pass: function () { return .4; } },
        kinds: { oxygen: { n: [34, 7], speed: 62, through: 62, keep: [34, 99], r: 5 } }
      });
      /* the mitochondrion uses oxygen: a molecule that reaches it is gone, and another enters at the far edge of the soil air */
      sim.onMove = function (s) {
        for (var i = 0; i < s.N; i++) {
          if (s.TR[i] || s.X[i] < W / 2) continue;
          var dx = s.X[i] - E.x, dy = s.Y[i] - E.y;
          if (dx * dx + dy * dy < E.r * E.r) {
            s.side[0][1]--; s.side[0][0]++;
            s.enter(i, 0);
          }
        }
      };
      /* the counters start at zero when the step about crossing starts */
      function rules(t, s) {
        if (t < 13) base.on = false;
        else if (!base.on) { var x = s.crossed('oxygen'); base.ab = x.ab; base.ba = x.ba; base.on = true; }
      }
      function cam(t) { return ease(seg(t, 6.2, 9.4)); }
      function lens(t) { return ease(seg(t, 10.8, 12.8)); }
      return scene(sim, rules, {
        draw: function (c, t) {
          D.frame(c, 0, 0, W, H, 16, function () {
            /* the camera moves so that the tip of the hair travels steadily to the middle of the picture */
            var k = cam(t), l = lens(t), z = Math.pow(5.2, k), ox = lerp(FX, W / 2, k) - FX * z, oy = lerp(FY, H / 2, k) - FY * z;
            /* the whole cell in the soil, as the camera moves in */
            if (l < 1) {
              c.save();
              D.ground(c, 0, 0, W, H, '#20303A', '#16222C');
              c.translate(ox, oy); c.scale(z, z);
              soil(c); rootHairCell(c);
              c.restore();
            }
            /* the close-up grows out of the spot on the membrane */
            if (l > 0) {
              c.save();
              c.beginPath(); c.arc(W / 2, H / 2, lerp(4, Math.sqrt(W * W + H * H) / 2 + 4, l), 0, D.TAU); c.clip();
              /* the soil water, the cell wall, then the membrane and the cytoplasm */
              D.ground(c, 0, 0, W / 2, H, C.dilute[0], C.dilute[1]);
              D.wallBand(c, W / 2 - 136, W / 2 - 66, 0, H);
              D.ground(c, W / 2, 0, W / 2, H, C.cytoDark[0], C.cytoDark[1]);
              D.mitoEdge(c, E, seg(t, 24.6, 26));
              D.bilayer(c, W / 2, 0, H, u);
              molsBy(c, sim, u, ['oxygen']);
              if (l < 1) { c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2; c.beginPath(); c.arc(W / 2, H / 2, lerp(4, Math.sqrt(W * W + H * H) / 2 + 4, l), 0, D.TAU); c.stroke(); }
              c.restore();
            }
            /* first the crossings each way, then what is left of them: the net movement */
            var w = seg(t, 13.4, 14.2);
            if (w > 0) {
              c.globalAlpha = w;
              D.arrow(c, W / 2 - 112, 32, W / 2 + 112, 32, 9, WHITE, { head: 14, headW: 11 });
              D.arrow(c, W / 2 + 112, 60, W / 2 - 112, 60, 4, WHITE, { head: 10, headW: 7 });
              c.globalAlpha = 1;
            }
            var a = seg(t, 15, 16.4);
            if (a > 0) {
              c.globalAlpha = a;
              D.arrow(c, W / 2 - 112, 96, W / 2 + 112, 96, 15, NET, { head: 22, headW: 18 });
              c.globalAlpha = 1;
            }
          });
        },
        labels: function (t) {
          var it = [];
          if (t < 6.2) {
            it.push({ id: 'hair', text: 'root hair', x: 240, y: 162, side: 'T' });
            it.push({ id: 'cell', text: 'root hair cell', x: 448, y: 96, side: 'T' });
            it.push({ id: 'soil', text: 'soil grain', x: GRAIN.x, y: GRAIN.y, side: 'B' });
            it.push({ id: 'air', text: 'air space, with oxygen', x: AIR.x, y: AIR.y, side: 'B' });
            it.push({ id: 'film', text: 'soil water', x: 130, y: 156, side: 'T' });
            it.push({ id: 'nuc', text: 'nucleus', x: 368, y: 214, side: 'B' });
            it.push({ id: 'vac', text: 'vacuole', x: 470, y: 200, side: 'B' });
          }
          /* the camera has stopped: the two layers at the tip of the hair are named before the close-up opens */
          if (t >= 9.4 && t < 10.9) {
            var zz = 5.2, xx = W / 2 - FX * zz, yy = H / 2 - FY * zz;
            it.push({ id: 'wall', text: 'cell wall', x: xx + 96.6 * zz, y: yy + 164 * zz, side: 'T' });
            it.push({ id: 'mem', text: 'cell membrane', x: xx + 99.4 * zz, y: yy + 176 * zz, side: 'B' });
          }
          if (t >= 12.1) {
            it.push({ id: 'out', text: 'soil water', x: 62, y: H - 18, side: 'B' });
            it.push({ id: 'wall', text: 'cell wall', x: W / 2 - 100, y: H - 18, side: 'B' });
            it.push({ id: 'mem', text: 'cell membrane', x: W / 2, y: 14, side: 'T' });
            it.push({ id: 'in', text: 'cytoplasm', x: W / 2 + 96, y: H - 18, side: 'B' });
          }
          /* the two sides, once their molecules are the subject */
          if (t >= 13) { it.push(title('hi', 'hi', 'Higher concentration', 'of oxygen', 0, W / 2 - 50)); it.push(title('lo', 'lo', 'Lower concentration', 'of oxygen', W / 2 + 50, W)); }
          if (t >= 24.4) it.push({ id: 'mito', text: 'mitochondrion', x: 486, y: 300, side: 'B' });
          return it;
        },
        read: function (t, pill) {
          var k = cam(t), l = lens(t), w = l > .5 ? 21 : 240 / Math.pow(5.2, k);
          pill('w', l > .5 ? w + ' nm' : Math.round(w) + ' µm', 'ok');
          var x = sim.crossed('oxygen'), on = t >= 13;
          pill('i', on ? String(x.ab - base.ab) : '–', 'ok');
          pill('o', on ? String(x.ba - base.ba) : '–', 'ok');
        }
      });
    }
  }));

  /* ==================================================================================== 3. Osmosis, step by step */
  L.add('osmosisfilm', Film({
    title: 'Osmosis, step by step',
    aria: 'A partially permeable membrane between a dilute and a concentrated sucrose solution that start with equal volumes. Water molecules cross both ways, mostly through channel proteins and some between the lipids of the membrane, more slowly, and more cross from the dilute side. Sucrose molecules cannot cross.',
    pills: [['a', 'Water crossing →'], ['b', 'Water crossing ←'], ['n', 'Net movement:']],
    key: [['water', 'water molecule'], ['sucrose', 'sucrose molecule'], ['lipid', 'lipid of the membrane'], ['channel', 'channel protein for water'], ['net', 'net movement of water', [2, 3]]],
    notes: [['Only some of the water molecules are drawn: water fills all the space.']],
    lines: [0, 1], sides: 'in',
    M: [0, 7, 14, 24, 32],
    steps: [
      { t: 0, h: 'Two solutions, one membrane', p: [['ig', 'Here a membrane separates two **sucrose** solutions of **equal volume**: the left solution is dilute, the right solution concentrated.'], ['ig', 'The water around each particle is how it dissolves. Those water molecules swap places all the time; they are not used up.'], ['ib', 'The dilute solution is **hypotonic** to the concentrated solution, which is **hypertonic**. Solutions with equal solute concentrations are **isotonic** (D2.3.2).']] },
      { t: 7, h: 'Water passes, sucrose does not', p: [['ig', 'Small **water molecules** pass through the membrane. **Sucrose** molecules are too large.', 'card'], ['ig', 'Follow the ringed molecules. One water molecule crosses through a **channel protein**, the blue protein; another crosses between the **lipids** of the membrane, more slowly. The sucrose molecule cannot cross.'], ['ig', 'Water molecules cross **in both directions**: most through the channel proteins, some between the lipids.'], ['ib', 'The membrane is **impermeable** to sucrose. In cells, water molecules cross mostly through **aquaporins**, channel proteins for water, by **facilitated diffusion** (B2.1.5). Water is **polar**, so the hydrophobic core of the **phospholipid bilayer** lets it through only slowly, but it is small enough to pass (B2.1.2).']] },
      { t: 14, h: 'More water crosses one way', p: [['ig', 'Look at the counts: more water molecules cross from the **dilute** solution to the **concentrated** solution than the other way.'], ['ig', 'Water molecules cross the membrane at **random** in both directions, but the solute cannot cross. So more water moves into the side with more dissolved particles.'], ['ig', 'This **net movement of water** is **osmosis**.', 'card'], ['ib', 'The net movement of water is into the higher **solute concentration** (B2.1.5).']] },
      { t: 24, h: 'The words for the exam', p: [['ig', 'The dilute solution has a **higher water potential**. The concentrated solution has a **lower water potential**.', 'card'], ['ig', 'Dissolved particles lower the water potential. The more particles, the lower it is, whatever they are.'], ['ig', 'Water moves **from higher to lower** water potential.'], ['ib', 'Give the direction with **solute concentration**, never "water concentration": water moves from **hypotonic** to **hypertonic** (D2.3.2). In the 0610 exam, write water potential.'], ['ibhl', '**Water potential** is the **potential energy** of water per unit volume, in kilopascals (**kPa**). Pure water at atmospheric pressure and 20 °C has the value 0, so a solution at atmospheric pressure has a negative value (D2.3.8). Water moves to where its potential energy is lower (D2.3.9).']] }
    ],
    make: function () {
      /* water crosses mostly through the channel proteins and some between the lipids, more slowly (Daniel, 9 Dec 2026: "it is true
         that most will diffuse through aquaporins, but some also diffuse through the partially permeable membrane"): a meeting with
         the lipids lets one in 3 times in 100, and it crosses at six tenths of its pace, so about one crossing in seven is between
         the lipids and about a fifth of the water seen inside the membrane is there (2 % before, one in 20 s; at 6 in 100 and half
         its pace a third of it was there, as if as many crossed that way as through the channels: check D1) */
      var W = 560, H = 340, u = 26, base = { ab: 0, ba: 0, on: false }, CH = Sim.channels(lanes(H), 17, .03, 16, 1), ghosts = [];
      var sim = Sim.make({
        seed: 21, w: W, h: H, hit: true,
        gate: { x: W / 2, hw: 2.5 * u, lane: CH.lane, /* the first channel is kept for the ringed water molecule while it crosses: one at a time, in single file */
                pass: function (k, y, dir, s) { return k !== 'water' || ghosts.length && CH.lane(y) === CH.lines[0] ? 0 : CH.pass(y, dir, s); } },
        kinds: { water: { n: [60, 28], speed: 84, through: 84, lipidPace: .6, keep: [60, 28], r: 5.4 }, sucrose: { n: [3, 15], speed: 22, r: 22, solid: true } }
      });
      /* the counters start at zero when the step about crossing starts */
      function rules(t, s) {
        if (t < 7) base.on = false;
        else if (!base.on) { var x = s.crossed('water'); base.ab = x.ab; base.ba = x.ba; base.on = true; }
        ghosts = t >= 7.2 && t < 14.6 ? [[followW(t), 5.4], [followL(t), 5.4], [followS(t), 14]] : [];
      }
      /* the ringed molecules are solid too: the others move aside for them, and stay on their own side of the membrane */
      sim.onMove = function (s) {
        s.ghosts = ghosts.map(function (g) { return { cx: g[0][0], cy: g[0][1], r: g[1] }; });
        ghosts.forEach(function (g) {
          for (var i = 0; i < s.N; i++) {
            if (s.TR[i]) continue;
            var R = g[1] + s.RK[s.K[i]], dx = s.X[i] - g[0][0], dy = s.Y[i] - g[0][1], d2 = dx * dx + dy * dy;
            if (d2 >= R * R || !d2) continue;
            var d = Math.sqrt(d2), ux = dx / d, uy = dy / d, left = s.X[i] < W / 2, vn = s.VX[i] * ux + s.VY[i] * uy;
            s.X[i] = g[0][0] + ux * R; s.Y[i] = Math.max(3, Math.min(H - 3, g[0][1] + uy * R));
            s.X[i] = left ? Math.min(s.X[i], W / 2 - 2.5 * u) : Math.max(s.X[i], W / 2 + 2.5 * u);
            if (vn < 0) { s.VX[i] -= 2 * vn * ux; s.VY[i] -= 2 * vn * uy; }
          }
        });
      };
      /* the molecules to follow in step 2: one water molecule crosses through a channel protein, another between the lipids, at
         six tenths of its pace (the simulation's `lipidPace`), and one sucrose molecule hits the membrane and moves away */
      function followW(t) {
        var k = seg(t, 7.8, 12), x = lerp(W / 2 - 150, W / 2 + 122, k);
        return [x, CH.lines[0]];   /* straight along the line of a channel, at one speed, as a molecule that has hit nothing */
      }
      function followL(t) {
        /* the same pace as the one in the channel up to the membrane and after it (65 px a second), six tenths of it between the
           lipids: it reaches the membrane at 9.1 s, leaves it at 12.5 s and stops at 13.3 s, near the top, clear of the channels */
        var x0 = W / 2 - 150, a = W / 2 - 2.5 * u, b = W / 2 + 2.5 * u, x1 = W / 2 + 122, v = (x1 - x0) / 4.2, t1 = 7.8 + (a - x0) / v, t2 = t1 + (b - a) / (v * .6), x;
        if (t < t1) x = lerp(x0, a, seg(t, 7.8, t1)); else if (t < t2) x = lerp(a, b, seg(t, t1, t2)); else x = lerp(b, x1, seg(t, t2, t2 + (x1 - b) / v));
        return [x, 70];
      }
      function followS(t) {
        /* straight to the membrane at one speed, off it (mirrored), and straight away */
        var a = seg(t, 7.8, 10), b = seg(t, 10, 12.6);
        return [lerp(lerp(W / 2 + 156, W / 2 + 2.5 * u + 16, a), W / 2 + 150, b), lerp(lerp(262, 250, a), 238, b)];
      }
      return scene(sim, rules, {
        draw: function (c, t) {
          D.frame(c, 0, 0, W, H, 16, function () {
            D.ground(c, 0, 0, W / 2, H, C.dilute[0], C.dilute[1]);
            D.ground(c, W / 2, 0, W / 2, H, C.conc[0], C.conc[1]);
            D.bilayer(c, W / 2, 0, H, u);
            CH.lines.forEach(function (y) { D.channel(c, W / 2, y, u); });
            molsBy(c, sim, u, ['sucrose', 'water']);
            var f = seg(t, 7.2, 7.8) * (1 - seg(t, 14, 14.6));
            if (f > 0) {
              var pw = followW(t), pl = followL(t), ps = followS(t);
              c.globalAlpha = f;
              D.mol(c, 'water', pw[0], pw[1], t * .8, u);
              D.mol(c, 'water', pl[0], pl[1], t * .6 + 1, u);
              D.mol(c, 'sucrose', ps[0], ps[1], t * .3, u, null, null, false, null, D.clockAt(t, 3));
              c.strokeStyle = 'rgba(255,245,200,.95)'; c.lineWidth = 2;
              c.beginPath(); c.arc(pw[0], pw[1], 15, 0, D.TAU); c.stroke();
              c.beginPath(); c.arc(pl[0], pl[1], 15, 0, D.TAU); c.stroke();
              c.beginPath(); c.arc(ps[0], ps[1], 24, 0, D.TAU); c.stroke();
              c.globalAlpha = 1;
            }
            var a = seg(t, 15.2, 16.6);
            if (a > 0) { c.globalAlpha = a; D.arrow(c, W / 2 - 110, 54, W / 2 + 112, 54, 16, NET, { head: 24, headW: 19 }); c.globalAlpha = 1; }
          });
        },
        labels: function (t) {
          var wp = t >= 24, it = [{ id: 'ppm', text: 'partially permeable membrane', x: W / 2, y: H - 14, side: 'B' }];
          it.push(title('l', wp ? 'hi' : '', wp ? 'Higher water potential' : 'Dilute solution', wp ? 'dilute solution' : '', 0, W / 2 - 2));
          it.push(title('r', wp ? 'lo' : '', wp ? 'Lower water potential' : 'Concentrated solution', wp ? 'concentrated solution' : '', W / 2 + 2, W));
          return it;
        },
        read: function (t, pill) {
          var x = sim.crossed('water'), on = t >= 7, ab = x.ab - base.ab, ba = x.ba - base.ba, net = ab - ba;
          pill('a', on ? String(ab) : '–', 'ok'); pill('b', on ? String(ba) : '–', 'ok');
          pill('n', on ? (t >= 14 ? '→ ' + Math.max(0, net) + (net === 1 ? ' molecule' : ' molecules') + ' so far' : 'counting') : '–', 'warn');
        }
      });
    }
  }));

  /* ==================================================================================== 4. A plant cell gains and loses water
     One plant cell, seen cut through: turgid in a dilute solution, then flaccid and plasmolysed in a concentrated one, then
     back in a dilute solution. At this scale water molecules are far too small to draw, so the net movement of water is the
     arrows. The cell is a general plant cell (never drawn as an onion cell: memory never-do-the-assessment). */
  function waterIn(t) {
    /* the water in the cell, 1 turgid … 0 fully plasmolysed */
    if (t < 8) return lerp(.72, 1, ease(seg(t, .4, 7.9)));
    if (t < 13) return 1;
    if (t < 21) return lerp(1, .55, ease(seg(t, 13.1, 20.9)));
    if (t < 29) return lerp(.55, .08, ease(seg(t, 21.1, 28.9)));
    return lerp(.08, 1, ease(seg(t, 29.2, 36.9)));
  }
  L.add('plantfilm', Film({
    title: 'A plant cell gains and loses water',
    aria: 'One plant cell in a dilute solution becomes turgid; in a concentrated solution it becomes flaccid and then plasmolysed, with its cell membrane separated from the cell wall; in a dilute solution again it recovers.',
    pills: [['s', 'Solution:'], ['w', 'Net movement of water:'], ['c', 'The cell is:']],
    key: [['net', 'net movement of water', [0, 2, 3, 4]], ['press', 'turgor pressure', [1]]],
    lines: [2, 1], sides: 'line',
    M: [0, 8, 13, 21, 29, 37],
    steps: [
      { t: 0, h: 'In a dilute solution', p: [['ig', 'Water enters the cell by **osmosis**, and the **vacuole** swells.', 'card'], ['ig', 'The outside solution has the **higher water potential**, so water enters through the **cell membrane**.'], ['ib', 'The outside solution is **hypotonic** to the cell sap, and a cell with a wall develops **turgor pressure** (D2.3.3, D2.3.6).']] },
      { t: 8, h: 'Turgid', p: [['ig', 'The cell contents press on the **cell wall**. This **turgor pressure** makes the cell **turgid**. The strong wall resists it, so the cell does not burst.', 'card'], ['ibhl', 'In a cell with a wall, **ψw = ψs + ψp**, and the **solute potential** (ψs) of the cell sap is negative. As water enters, the **pressure potential** (ψp) rises until the water potentials inside and outside are equal: no net movement (D2.3.10).']] },
      { t: 13, h: 'In a concentrated solution: flaccid', p: [['ig', 'Water **leaves by osmosis**. The vacuole shrinks, the pressure on the wall is lost, and the cell is **flaccid**.', 'card'], ['ig', 'The outside solution now has the **lower water potential**.'], ['ib', 'Now the outside solution is **hypertonic** to the cell sap; a cell with a wall becomes **plasmolysed**, as the next step shows (D2.3.3, D2.3.6).']] },
      { t: 21, h: 'Plasmolysed', p: [['ig', 'More water leaves. The cytoplasm shrinks and the **cell membrane separates from the cell wall**: this is **plasmolysis**. The cell wall lets the **outside solution** through, and the outside solution fills the space.', 'card'], ['ibhl', 'The cell contents no longer press on the wall, so the **pressure potential** is zero and the water potential of the cell equals its **solute potential** (D2.3.10).']] },
      { t: 29, h: 'Back in a dilute solution', p: [['ig', 'Water enters by **osmosis** again. The vacuole swells, the cell membrane returns to the wall, and the cell is **turgid** again.']] }
    ],
    make: function () {
      var W = 560, H = 356, cell = { x: W / 2, y: H / 2 + 2, a: 186, b: 128, wall: 9, seed: 3, mitos: 4 }, T = 0, lastMitos = [];
      function geom(t) { return D.plantGeom(Object.assign({ water: waterIn(t) }, cell)); }
      function conc(t) { return t < 13 ? 0 : t < 13.8 ? seg(t, 13, 13.8) : t < 29 ? 1 : 1 - seg(t, 29, 29.8); }
      /* how wide the space between the cell wall and the cell membrane is, at the place it is named */
      function gapAt(t) {
        var G = geom(t), near = function (pts) { var b = null; pts.forEach(function (p) { if (p[1] > cell.y && (!b || Math.abs(p[0] - cell.x + 120) < Math.abs(b[0] - cell.x + 120))) b = p; }); return b; };
        return near(G.inner)[1] - near(G.mem)[1];
      }
      return {
        W: W, H: H,
        seek: function (t) { T = t; }, to: function (t) { T = t; }, idle: function () {},
        draw: function (c, t) {
          var w = waterIn(t), k = conc(t), top = D.mixHex(C.dilute[0], C.conc[0], k), low = D.mixHex(C.dilute[1], C.conc[1], k);
          D.frame(c, 0, 0, W, H, 16, function () {
            D.ground(c, 0, 0, W, H, top, low);
            var G = D.plantCell(c, Object.assign({ water: w, sap: clamp((1 - w) * 1.05) }, cell)); lastMitos = G.mitos;
            /* the solution in the space: it has the colour of the solution outside */
            if (G.pl > .001) {
              c.save();
              D.polyPath(c, G.inner); c.clip();
              c.beginPath();
              /* everything inside the wall that is not the cell: fill with the solution */
              G.inner.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); c.closePath();
              G.mem.slice().reverse().forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); c.closePath();
              var sg = c.createLinearGradient(0, 0, 0, H); sg.addColorStop(0, top); sg.addColorStop(1, low);
              c.fillStyle = sg; c.fill('evenodd');
              c.restore();
              D.polyPath(c, G.mem); c.strokeStyle = C.memb; c.lineWidth = 1.6; c.stroke();
            }
            /* the net movement of water: filled arrows across the wall */
            var inA = t < 13 ? seg(t, .3, 1) * (1 - seg(t, 8, 8.5)) : seg(t, 29.2, 29.9), outA = seg(t, 13.1, 13.8) * (1 - seg(t, 29, 29.3));
            [[inA, false], [outA, true]].forEach(function (way) {
              if (way[0] <= 0) return;
              c.globalAlpha = way[0];
              [[-1, -.55], [-1, .55], [1, -.55], [1, .55], [-.45, -1], [.45, -1], [-.45, 1], [.45, 1]].forEach(function (q) {
                var ex = cell.x + q[0] * (cell.a + (Math.abs(q[0]) === 1 ? 2 : 0)), ey = cell.y + q[1] * (cell.b + (Math.abs(q[1]) === 1 ? 2 : 0));
                var nx = Math.abs(q[0]) === 1 ? q[0] : 0, ny = Math.abs(q[1]) === 1 ? q[1] : 0;
                var ox = ex + nx * 42, oy = ey + ny * 34, ix = ex - nx * 4, iy = ey - ny * 4;
                if (way[1]) D.arrow(c, ix, iy, ox, oy, 9, NET, { head: 15, headW: 12 });
                else D.arrow(c, ox, oy, ix, iy, 9, NET, { head: 15, headW: 12 });
              });
              c.globalAlpha = 1;
            });
            /* turgor pressure: pushing outwards from the vacuole to the wall */
            var P = seg(t, 8.4, 9.4) * (1 - seg(t, 13, 13.7));
            if (P > 0) {
              c.globalAlpha = P;
              [[-1, 0], [1, 0], [0, -1], [0, 1], [-.72, -.72], [.72, -.72], [-.72, .72], [.72, .72]].forEach(function (q) {
                var ix = cell.x + q[0] * cell.a * .46, iy = cell.y + q[1] * cell.b * .46, ox = cell.x + q[0] * (cell.a - 13), oy = cell.y + q[1] * (cell.b - 13);
                D.arrow(c, ix, iy, ox, oy, 6, '#B7193F', { head: 12, headW: 9, halo: 'rgba(255,255,255,.75)' });
              });
              c.globalAlpha = 1;
            }
          });
        },
        labels: function (t) {
          var G = geom(t), it = [], o = G.outer, m = G.mem, v = G.vac;
          /* each name on its own part, at a place that leaves each band's names room to stand over their own lines in every
             step (27 Nov 2026: plasmolysed, the wall's line ran beside the nucleus's, and the outside solution's stood under
             "mitochondrion"): from above the nucleus, the wall right of the middle, the membrane, and the outside solution
             in the space at the top left; from below the mitochondrion, the vacuole, the cytoplasm and the solution round
             the cell */
          var top = function (ptsL, xWant) { var b = null; ptsL.forEach(function (p) { if (p[1] < cell.y && (!b || Math.abs(p[0] - xWant) < Math.abs(b[0] - xWant))) b = p; }); return b; };
          var bot = function (ptsL, xWant) { var b = null; ptsL.forEach(function (p) { if (p[1] > cell.y && (!b || Math.abs(p[0] - xWant) < Math.abs(b[0] - xWant))) b = p; }); return b; };
          /* the wall's top edge at x itself (its points stand far apart there, and the nearest one was beside an arrow) */
          var edge = function (ptsL, x) {
            for (var i = 0; i < ptsL.length; i++) {
              var a = ptsL[i], b = ptsL[(i + 1) % ptsL.length];
              if (a[1] < cell.y && b[1] < cell.y && (a[0] - x) * (b[0] - x) <= 0 && a[0] !== b[0]) return [x, lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0]))];
            }
            return top(ptsL, x);
          };
          var pw = edge(o, cell.x + 40), pm = top(m, cell.x + 118);
          /* the vacuole is the membrane drawn smaller from the middle, point by point, so the same point of each bounds the
             cytoplasm; this one, a little left of the lower right mitochondrion, stays clear of every mitochondrion */
          var ci = Math.round(m.length * 14 / 72), pc = m[ci], pcv = v[ci];
          var vx = v.map(function (p) { return p[0]; }), vy = v.map(function (p) { return p[1]; });
          var vx0 = Math.min.apply(null, vx), vx1 = Math.max.apply(null, vx), vy0 = Math.min.apply(null, vy), vy1 = Math.max.apply(null, vy);
          it.push({ id: 'wall', text: 'cell wall', x: pw[0], y: pw[1] + 4, side: 'T' });
          it.push({ id: 'mem', text: 'cell membrane', x: pm[0], y: pm[1], side: 'T' });
          it.push({ id: 'vac', text: 'vacuole', x: lerp(vx0, vx1, .62), y: lerp(vy0, vy1, .84), side: 'B' });
          it.push({ id: 'cyt', text: 'cytoplasm', x: lerp(pc[0], pcv[0], .5), y: lerp(pc[1], pcv[1], .5), side: 'B' });
          it.push({ id: 'nuc', text: 'nucleus', x: G.nuc.x, y: G.nuc.y - G.nuc.r * .6, side: 'T' });
          if (lastMitos.length) { var mb = lastMitos.reduce(function (a, b) { return b[1] > a[1] ? b : a; }); it.push({ id: 'mit', text: 'mitochondrion', x: mb[0], y: mb[1], side: 'B' }); }
          /* the space between the wall and the membrane is named as soon as it can be seen, and until it closes */
          if (gapAt(t) >= 6) { var qi = top(G.inner, cell.x - 120), qm = top(m, cell.x - 120); it.push({ id: 'sol', text: 'outside solution', x: qi[0], y: (qi[1] + qm[1]) / 2, side: 'T' }); }
          /* the solution round the cell */
          var conc = t >= 13 && t < 29, firm = t >= 8 && t < 13;
          if (firm) it.push(title('out', '', 'Outside the cell: dilute solution', '', 0, W));
          else it.push(title('out', conc ? 'lo' : 'hi', 'Outside the cell: ' + (conc ? 'lower' : 'higher') + ' water potential', (conc ? 'concentrated' : 'dilute') + ' solution', 0, W));
          /* and the vacuole's, in the vacuole, where it is wide beside the nucleus */
          if (!firm) {
            var sy = lerp(vy0, vy1, .57), room = D.across(v, sy, 14);
            it.push(spot('sap', conc ? 'hi' : 'lo', (conc ? 'Higher' : 'Lower') + ' water potential', (room[0] + room[1]) / 2, sy, room[1] - room[0]));
          }
          return it;
        },
        read: function (t, pill) {
          pill('s', t < 13 ? 'dilute' : t < 29 ? 'concentrated' : 'dilute', t >= 13 && t < 29 ? 'warn' : 'ok');
          pill('w', t < 8 ? 'into the cell' : t < 13 ? 'none' : t < 29 ? 'out of the cell' : 'into the cell', 'ok');
          var w = waterIn(t);
          var pl = gapAt(t) >= 6;
          pill('c', pl ? 'plasmolysed' : w > .97 ? 'turgid' : t < 8 || t >= 29 ? 'gaining water' : w > .6 ? 'losing water' : 'flaccid', pl ? 'bad' : w > .97 ? 'ok' : 'warn');
        }
      };
    }
  }));

  /* ==================================================================================== 5. How a protein carrier works
     One ion, from the side of lower concentration to the side of higher concentration. Each change of the carrier's shape
     uses energy, drawn as light from a mitochondrion. A nitrate ion is the example (0610 names ion uptake by root hairs). */
  L.add('carrierfilm', Film({
    title: 'How a protein carrier works',
    aria: 'A nitrate ion enters a protein carrier from the side of lower concentration. Energy from a mitochondrion changes the shape of the carrier, the ion is released on the side of higher concentration, and the carrier returns to its first shape.',
    pills: [['l', 'Lower concentration side:'], ['r', 'Higher concentration side:']],
    key: [['nitrate', 'nitrate ion'], ['water', 'water molecule'], ['carrier', 'protein carrier'], ['energy', 'energy from respiration', [1]], ['net', 'movement against the concentration gradient', [2]]],
    notes: [['The mitochondrion is drawn much too small beside the membrane.']],
    lines: [0, 1], sides: 'in',
    M: [0, 6, 12, 18, 24],
    steps: [
      { t: 0, h: 'The ion attaches', p: [['ig', 'A **protein carrier** crosses the cell membrane, with its pocket open to the **lower concentration**. Follow the ringed **nitrate ion** into the pocket.'], ['ib', 'The carrier is an **integral protein**, through both lipid layers; a **peripheral protein** is on one surface only (B2.1.4). Only particles that fit its binding site cross: the carrier is **specific**, so the membrane is **selectively permeable** (B2.1.8).']] },
      { t: 6, h: 'Energy changes its shape', p: [['ig', 'A **mitochondrion** releases **energy from respiration**. This energy changes the **shape** of the carrier.', 'card'], ['ig', 'The pocket now faces the **higher concentration**.'], ['ib', 'A **pump** uses energy from **ATP**, made in respiration, to move specific particles **against a concentration gradient** (B2.1.7).']] },
      { t: 12, h: 'The ion is released', p: [['ig', 'The ion leaves on the side of **higher concentration**: the ion has moved **against the concentration gradient**.'], ['ig', 'This is **active transport**.', 'card']] },
      { t: 18, h: 'The carrier resets', p: [['ig', 'The carrier returns to its first shape, ready for the next ion.'], ['ig', 'If **respiration stops**, no energy is released, and active transport stops.', 'card'], ['ibhl', 'In **indirect active transport**, a carrier uses the gradient of another ion, made by a pump, to move a particle against its own gradient: the **sodium-dependent glucose cotransporter** absorbs glucose in the small intestine and reabsorbs glucose in the nephron (B2.1.16).'], ['bey', 'A root hair’s **nitrate carrier** works in this way: each nitrate ion enters **together with** hydrogen ions.']] }
    ],
    make: function () {
      var W = 560, H = 340, u = 26, cx = W / 2, cy = H / 2, E = { x: W + 120, y: H + 96, r: 300 };
      var sim = Sim.make({
        seed: 9, w: W, h: H, hit: true,
        gate: { x: W / 2, hw: 2.5 * u, pass: function () { return 0; } },
        kinds: { water: { n: [12, 12], speed: 46, r: 4.5 }, nitrate: { n: [4, 15], speed: 34, r: 17 } }
      });
      var clear = keepClear(cx, cy, u, E), now = 0;
      sim.onMove = function (s) { s.ghosts = []; clear(s); var p = ionPos(now); pushAside(s, p[0], p[1], 7.5); };
      sim.onMove.shapes = clear.shapes;
      function rules(t) { now = t; }
      /* cause, then effect: the energy reaches the carrier, and then the carrier changes shape */
      function shape(t) { return ease(seg(t, 8, 10.2)) * (1 - ease(seg(t, 18.6, 21))); }
      function ionPos(t) {
        var ax = cx - 170, ay = cy + 8;
        if (t < 3.6) { var k = seg(t, .5, 3.6); return [lerp(ax, cx - 2, k), lerp(ay, cy, k)]; }
        if (t < 12.4) return [cx - 2 + 4 * ease(seg(t, 8, 10.2)), cy];
        /* released: it leaves in a straight line, as a particle that has hit nothing, and passes out of the picture */
        var q = seg(t, 12.4, 16), d = Math.max(0, t - 16);
        return [lerp(cx + 2, cx + 168, q) + 46.1 * d, lerp(cy, cy - 34, q) - 9.4 * d];
      }
      return scene(sim, rules, {
        draw: function (c, t) {
          D.frame(c, 0, 0, W, H, 16, function () {
            D.ground(c, 0, 0, W / 2, H, C.water0, C.water1);
            D.ground(c, W / 2, 0, W / 2, H, C.cytoDark[0], C.cytoDark[1]);
            D.mitoEdge(c, E, seg(t, 6.4, 7.4) * (1 - seg(t, 12, 12.8)));
            D.bilayer(c, W / 2, 0, H, u);
            /* the energy travels from the mitochondrion to the carrier */
            var e = seg(t, 6.6, 7.9);
            if (e > 0 && e < 1) {
              var ex = lerp(430, cx + 20, ease(e)), ey = lerp(270, cy + 14, ease(e));
              c.save(); c.globalCompositeOperation = 'lighter';
              var rg = c.createRadialGradient(ex, ey, 1, ex, ey, 22); rg.addColorStop(0, 'rgba(255,240,170,1)'); rg.addColorStop(.35, 'rgba(255,226,120,.7)'); rg.addColorStop(1, 'rgba(255,226,120,0)');
              c.fillStyle = rg; c.beginPath(); c.arc(ex, ey, 22, 0, D.TAU); c.fill(); c.restore();
            }
            D.carrier(c, cx, cy, u, shape(t), seg(t, 7.9, 8.5) * (1 - seg(t, 12, 12.8)));
            faintWater(c, sim, u); molsBy(c, sim, u, ['nitrate'], .4);
            var p = ionPos(t), ra = 1 - seg(t, 18, 19);
            D.mol(c, 'nitrate', p[0], p[1], t * .6, u, null, null, true);
            if (ra > 0) { c.strokeStyle = 'rgba(255,245,200,' + (.95 * ra).toFixed(3) + ')'; c.lineWidth = 1.6; c.beginPath(); c.arc(p[0], p[1], 15, 0, D.TAU); c.stroke(); }
            /* against the gradient */
            var a = seg(t, 13, 14.2) * (1 - seg(t, 18, 18.6));
            if (a > 0) { c.globalAlpha = a; D.arrow(c, 64, 42, W - 64, 42, 13, NET, { head: 20, headW: 16 }); c.globalAlpha = 1; }
          });
        },
        labels: function (t) {
          return [title('lo', 'lo', 'Lower concentration', 'of nitrate ions, outside the cell', 0, W / 2 - 2), title('hi', 'hi', 'Higher concentration', 'of nitrate ions, inside the cell', W / 2 + 2, W),
                  { id: 'mem', text: 'cell membrane', x: cx - 44, y: H - 16, side: 'B' }, { id: 'car', text: 'protein carrier', x: cx + 34, y: cy + 54, side: 'B' },
                  { id: 'mi', text: 'mitochondrion', x: 470, y: 296, side: 'B' }];
        },
        read: function (t, pill) {
          pill('l', (t < 3 ? 5 : 4) + ' ions', 'lo');
          pill('r', (t < 14 ? 15 : 16) + ' ions', 'hi');
        }
      });
    }
  }));

  /* ==================================================================================== the plant that wilts (3.2.6) */
  L.add('seedling', function (spec) {
    var box = L.h('div', 'widget mf-plant');
    box.appendChild(L.head(spec.title || 'Water and a plant’s support', 'Press a button to see the whole plant.', null));
    var row = L.h('div', 'memv__bar');
    var bt1 = L.h('button', 'memv__btn', 'Cells turgid'), bt2 = L.h('button', 'memv__btn', 'Cells flaccid');
    bt1.type = bt2.type = 'button';
    row.appendChild(bt1); row.appendChild(bt2); box.appendChild(row);
    var wrap = L.h('div', 'mf-plant__wrap');
    var cv = document.createElement('canvas'); cv.className = 'mf-plant__cv'; cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', 'A young plant in a pot. With turgid cells it stands upright; with flaccid cells its stem and leaves droop.');
    wrap.appendChild(cv);
    var note = L.h('p', 'widget__note mf-plant__note');
    wrap.appendChild(note); box.appendChild(wrap);
    var d = 0, target = 0, raf = null;
    function paint() {
      var w = cv.clientWidth || 320, h = cv.clientHeight || 240, dpr = Math.min(2, global.devicePixelRatio || 1);
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      var c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
      var s = Math.min(w / 340, h / 240);
      D.frame(c, 0, 0, w, h, 12, function () { D.ground(c, 0, 0, w, h, '#1E3347', '#142533'); D.seedling(c, w / 2 - 12 * s, h - 58 * s, s, d); });
    }
    function say() {
      note.textContent = target ? 'With flaccid cells, nothing presses on the cell walls, so the stem and the leaves wilt.'
        : 'With turgid cells, the pressure of the water inside the cells presses outwards on the cell walls, so the plant is supported.';
      bt1.setAttribute('aria-pressed', target ? 'false' : 'true'); bt2.setAttribute('aria-pressed', target ? 'true' : 'false');
    }
    function go(v) {
      target = v; say();
      if (L.still()) { d = v; paint(); return; }
      if (raf) return;
      var last = null;
      (function step(ts) {
        if (last == null) last = ts;
        var dt = Math.min(.05, (ts - last) / 1000); last = ts;
        var dir = target > d ? 1 : -1; d = clamp(d + dir * dt / 1.6);
        paint();
        if ((dir > 0 && d < target) || (dir < 0 && d > target)) raf = requestAnimationFrame(step); else { d = target; paint(); raf = null; }
      })(performance.now());
    }
    bt1.addEventListener('click', function () { go(0); });
    bt2.addEventListener('click', function () { go(1); });
    say();
    if (global.ResizeObserver) new ResizeObserver(function () { if (box.isConnected) paint(); }).observe(cv);
    requestAnimationFrame(paint);
    return box;
  });

  global.MemFilms = { lanes: lanes, faintWater: faintWater, pushAside: pushAside, molsBy: molsBy, keepClear: keepClear, rootHairCell: rootHairCell, soil: soil, grain: grain };
})(window);
