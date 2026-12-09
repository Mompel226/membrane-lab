/* ============================================================
   views/mem-views.js — each station's own left picture (Daniel, 7 Oct 2026: "a thing the pupil learns FROM").

   chamber   Diffusion: two equal boxes and a divider to lift
   places    Through the membrane: oxygen entering a root hair cell, urea leaving a liver cell
   race      The rate: one box beside another that differs in ONE factor
   solvent   Water: molecules touching, with hydrogen bonds that break and form, each solute held by its shell of water
   osmo      Osmosis: a partially permeable membrane between two solutions of equal volume
   tubing    A tied bag of dialysis tubing in a beaker, with a close-up of its wall
   twocells  A plant cell and an animal cell in the same liquid
   carrierv  A protein carrier at work, with respiration on or off
   roothair  The edge of a root hair cell: the mineral ions, then the water, and waterlogged soil (js/mem-root.js)
   compare   One membrane, three processes
   Every picture runs while it is on the screen, keeps its state when a card opens or shuts, and with Reduce motion shows
   the same state as a still (memory animations-wait-for-the-reader).
   ============================================================ */
(function (global) {
  'use strict';
  var Views = global.Views, D = global.MemDraw, Sim = global.MemSim, MV = global.MemView, MF = global.MemFilms, title = global.MemStage.title, spot = global.MemStage.spot;
  if (!Views || !D || !Sim || !MV || !MF) return;
  var C = D.C, seg = D.seg, lerp = D.lerp, clamp = D.clamp, ease = D.ease, DT = Sim.DT, TAU = D.TAU;
  var NET = '#FFF3C4', WHITE = '#FFFFFF';
  var molsBy = MF.molsBy;
  function many(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }
  function stepN(sim, dt) { var n = Math.max(1, Math.round(dt / DT)); while (n-- > 0) sim.step(); }

  /* ======================================================================= Diffusion */
  Views.add('chamber', function (spec, ctx) {
    /* H: the box. Under it, a graph of the concentration of scent across the box, so the words have pictures (Daniel,
       25 Nov 2026: "a gradient is kind of like a slope ... some of the students have never seen these terms, so you
       really need to help them understand with images"). A higher concentration is red and a lower one blue, on the box,
       the graph, the names and the counters. */
    var W = 560, H = 330, GY = H + 12, GH = 96, foc = null, lifted = false, dv = { r: 0, bal: false, since: 0 }, G = null;
    var sim = Sim.make({
      seed: 31, w: W, h: H, hit: true,
      /* the divider is the only wall: a particle that meets the opening always crosses, so the counts change a little at random
         even at equilibrium (an independent review, 25 Nov 2026: a crossing turned back where nothing is drawn is a false turn) */
      gate: { x: W / 2, hw: 3, thin: true, blocks: function (y) { return y < H - dv.r; }, pass: function (k, y) { return y < H - dv.r ? 0 : 1; } },
      kinds: { air: { n: [14, 40], speed: 116, r: 6 }, scent: { n: [26, 0], speed: 116, r: 6.5 } }
    });
    var ringI = 54;
    sim.onMove = function (s) { s.trail.push(s.X[ringI], s.Y[ringI]); if (s.trail.length > 150) s.trail.splice(0, 2); };
    /* the concentration of scent across the box: 1 is the left box at the start. It holds exactly the scent counted on each side
       (MemSim.wave): while the divider stands each box is level, and it changes only as particles cross */
    var prof = Sim.wave(sim, 'scent', { full: 26 / (W / 2), mid: W / 2, split: function () { return dv.r < H ? W / 2 : null; }, open: function () { return dv.r / H; } });
    prof.step(0);
    function reset() { sim.reset(); lifted = false; dv.r = 0; dv.bal = false; dv.since = 0; prof.reset(); prof.step(0); }
    function lift() { lifted = true; }
    /* equal: about the same number in each box, AND the scent spread evenly (a flat graph), never one without the other */
    function about() { var n = sim.count('scent'); return Math.abs(n[0] - n[1]) <= 2 && prof.flat(); }
    function run(steps) { while (steps-- > 0) { sim.step(); prof.step(DT); } }
    function jumpToEqual() {
      lifted = true; dv.r = H + 10;
      for (var q = 0; !dv.bal && q < 60 * 40; q++) { run(1); if (q > 180 && about()) dv.bal = true; }
      run(60 * 2);
      dv.since = 20;
    }
    /* the concentration is drawn on the box as a colour while a card about it is open */
    function tinted() { return foc === 'conc' || foc === 'gradient' || foc === 'net' || foc === 'equal'; }
    var scene = {
      W: W, H: GY + GH,
      tick: function (dt) {
        if (lifted) { dv.r = Math.min(H + 10, dv.r + dt * 150); dv.since += dt; if (!dv.bal && dv.since > 3 && about()) dv.bal = true; }
        run(Math.max(1, Math.round(dt / DT)));
      },
      draw: function (c) {
        D.frame(c, 0, 0, W, H, 16, function () {
          D.ground(c, 0, 0, W, H, C.air1, C.air0);
          if (tinted()) D.heatTint(c, 0, 0, W, H, prof, .3);
          c.strokeStyle = 'rgba(190,220,245,.4)'; c.lineWidth = 1; c.setLineDash([3, 5]);
          c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2, H); c.stroke(); c.setLineDash([]);
          if (foc === 'random' && sim.trail.length > 4) {
            c.strokeStyle = 'rgba(255,230,160,.8)'; c.lineWidth = 1.5; c.lineJoin = 'round';
            c.beginPath(); for (var i = 0; i < sim.trail.length; i += 2) c[i ? 'lineTo' : 'moveTo'](sim.trail[i], sim.trail[i + 1]); c.stroke();
          }
          if (foc === 'energy') {
            /* the movement of each particle, as a short streak behind it */
            c.strokeStyle = 'rgba(255,230,160,.6)'; c.lineWidth = 2; c.lineCap = 'round';
            for (var j = 0; j < sim.N; j++) { c.beginPath(); c.moveTo(sim.X[j], sim.Y[j]); c.lineTo(sim.X[j] - sim.VX[j] * 18, sim.Y[j] - sim.VY[j] * 18); c.stroke(); }
          }
          molsBy(c, sim, 34, ['air', 'scent']);
          if (foc === 'random') { c.strokeStyle = 'rgba(255,240,190,1)'; c.lineWidth = 2; c.beginPath(); c.arc(sim.X[ringI], sim.Y[ringI], 12, 0, TAU); c.stroke(); }
          var by = H - dv.r;
          if (by > -4) {
            var lg = c.createLinearGradient(W / 2 - 4, 0, W / 2 + 4, 0);
            lg.addColorStop(0, '#9FB4C8'); lg.addColorStop(.5, '#E8F1F8'); lg.addColorStop(1, '#8499AE');
            c.fillStyle = lg; c.fillRect(W / 2 - 3.5, -2, 7, by + 2);
            c.fillStyle = '#5E7387'; c.fillRect(W / 2 - 3.5, by - 1.5, 7, 2);
          }
          var n2 = sim.count('scent');
          if (lifted && !dv.bal && n2[0] > n2[1] + 2) D.arrow(c, W / 2 - 58, H / 2, W / 2 + 62, H / 2, 16, NET, { head: 22, headW: 18 });
          if (dv.bal) {
            D.arrow(c, W / 2 - 46, H / 2 - 18, W / 2 + 46, H / 2 - 18, 7, WHITE, { head: 15, headW: 11 });
            D.arrow(c, W / 2 + 46, H / 2 + 18, W / 2 - 46, H / 2 + 18, 7, WHITE, { head: 15, headW: 11 });
          }
        });
        /* the graph; on the gradient's card, the way down its slope */
        G = D.concGraph(c, prof, { x: 0, y: GY, w: W, h: GH, mid: W / 2 });
        var sl = foc === 'gradient' && !dv.bal && D.slopeOf(G, prof);
        if (sl) D.arrow(c, sl.a[0] + 6, sl.a[1] - 13, sl.b[0] - 6, sl.b[1] - 13, 7, NET, { head: 14, headW: 11 });
      },
      labels: function () {
        var it = [];
        if (!lifted) it.push({ id: 'dv', text: 'divider', x: W / 2, y: 22, side: 'T' });
        /* from the start: all the scent is on the left (the card about random movement has no concentrations yet) */
        if (lifted || foc !== 'random') {
          var eq = dv.bal;
          it.push(title('hi', eq ? '' : 'hi', eq ? 'Equal concentration' : 'Higher concentration', 'of scent', 0, W / 2 - 34));
          it.push(title('lo', eq ? '' : 'lo', eq ? 'Equal concentration' : 'Lower concentration', 'of scent', W / 2 + 34, W));
        }
        /* the graph, and what it shows now */
        if (G) {
          /* the graph's name stands clear of the slope's */
          var sl = !dv.bal && D.slopeOf(G, prof), sx = sl ? (sl.a[0] + sl.b[0]) / 2 : W / 2, gx = sl && foc === 'gradient' && sx < 300 ? W - 110 : 110;
          it.push({ id: 'graph', text: 'concentration of scent across the box', x: gx, y: G.base - 3, side: 'B' });
          if (sl && foc === 'gradient') it.push({ id: 'slope', text: 'concentration gradient', x: sx, y: (sl.a[1] + sl.b[1]) / 2, side: 'B' });
          if (dv.bal) it.push({ id: 'flat', text: 'no concentration gradient', x: W * .55, y: G.pts[Math.round(G.pts.length * .55)][1], side: 'B' });
        }
        return it;
      },
      read: function (pill) {
        var n = sim.count('scent'), x = sim.crossed('scent'), d = dv.bal ? 0 : n[0] - n[1];
        pill('l', String(n[0]), d > 2 ? 'hi' : d < -2 ? 'lo' : 'ok');
        pill('r', String(n[1]), d > 2 ? 'lo' : d < -2 ? 'hi' : 'ok');
        pill('n', !lifted ? 'none yet' : dv.bal ? 'about zero now' : '→ ' + many(Math.max(0, x.net), 'particle') + ' so far', dv.bal ? 'ok' : 'warn');
      }
    };
    var V = MV({
      scene: scene, liveNames: true, lines: [1, 2], sides: 'in',
      aria: 'Two boxes of equal volume with a divider between them, and under them a graph of the concentration of scent across the boxes. Scent particles are in the left box; when the divider is lifted they spread, the graph slopes down from left to right and then becomes flat, and the two concentrations become equal.',
      barLabel: 'The divider', buttons: [['go', 'Lift the divider', 'memv__btn--act'], ['reset', 'Start again', 'memv__btn--act']],
      read: [['l', 'Left box:', 'scent', 'scent particles'], ['r', 'Right box:', 'scent', 'scent particles'], ['n', 'Net movement:']],
      key: { all: [['scent', 'scent particle'], ['air', 'air particle'], ['net', 'net movement'], ['ways', 'crossing each way']],
             sets: [['scent particle', 'air particle', 'net movement'], ['scent particle', 'air particle', 'crossing each way']],
             now: function () {
               var a = ['scent particle', 'air particle'], n = sim.count('scent');
               return dv.bal ? a.concat('crossing each way') : lifted && (n[0] > n[1] + 2 || (foc === 'gradient' && D.slopeOf(G || { pts: [] }, prof))) ? a.concat('net movement') : a;
             } },
      onButton: function (id) { if (id === 'go') { lift(); ctx.pick('net', { stay: true }); } else { reset(); } sync(); }
    });
    /* with Reduce motion nothing moves, so the press shows at once what the moving picture reaches */
    function settle() { if (!V.isStill() || !lifted || dv.since > 0) return; dv.r = H + 10; dv.since = 6; run(60 * 6); }
    function sync() { settle(); V.button('go').disabled = lifted; V.names(); V.paint(); }
    return {
      el: V.el, start: function () { V.start(); sync(); }, stop: V.stop,
      say: 'Two boxes of the same volume: the particles move at random',
      credit: 'Particles drawn for this lab, shown many millions of times slower than in reality. With so few particles, the counts at equilibrium go up and down a little.',
      focus: function (part) {
        foc = part || null;
        /* the net movement and the gradient are seen only while the concentrations differ: from equal, start again */
        if ((part === 'net' || part === 'gradient') && dv.bal) reset();
        if ((part === 'net' || part === 'gradient') && !lifted) lift();
        if (part === 'equal' && !dv.bal) jumpToEqual();
        if (part === 'random') { sim.trail.length = 0; }
        sync();
      }
    };
  });

  /* ======================================================================= Through the cell membrane */
  Views.add('places', function (spec, ctx) {
    var W = 560, H = 330, u = 26, mode = 'oxygen', foc = null, E = { x: W + 120, y: H + 96, r: 300 }, flow = 0;
    /* urea is polar, so it crosses the lipid only slowly: in a liver cell most of it leaves through channel proteins
       (Jelen et al. 2012, Am J Physiol Gastrointest Liver Physiol, hepatocyte membranes without those channels) */
    var CHU = Sim.channels(MF.lanes(H), 18, .03, 20, 1), CHO = { pore: .3, mouth: .66, hh: 1.08 };
    function make(m) {
      if (m === 'oxygen') {
        var s = Sim.make({ seed: 6, w: W, h: H, hit: true,
          gate: { x: W / 2, hw: 2.5 * u, pass: function () { return .4; } },
          /* the respiring cell uses oxygen and makes carbon dioxide: oxygen diffuses in, carbon dioxide out (the card says both) */
          kinds: { oxygen: { n: [34, 7], speed: 62, through: 62, keep: [34, 99], r: 5 }, co2: { n: [8, 26], speed: 56, through: 56, keep: [8, 26], r: 6 } } });
        s.onMove = function (q) {
          for (var i = 0; i < q.N; i++) {
            if (q.K[i] !== 0 || q.TR[i] || q.X[i] < W / 2) continue;      /* the mitochondrion uses oxygen */
            var dx = q.X[i] - E.x, dy = q.Y[i] - E.y;
            if (dx * dx + dy * dy < E.r * E.r) { q.side[0][1]--; q.side[0][0]++; q.enter(i, 0); }
          }
        };
        return s;
      }
      /* urea is drawn with its water (9 Dec 2026), so it is as big as that: seed 1, measured by tools/shell-seeds.mjs, crosses
         both ways in the first seconds, more of it out of the cell (a middle run) */
      return Sim.make({ seed: 1, w: W, h: H, hit: true,
        gate: { x: W / 2, hw: 2.5 * u, lane: CHU.lane, pass: function (k, y, dir, q) { return CHU.pass(y, dir, q); } },
        kinds: { urea: { n: [10, 30], speed: 70, through: 70, keep: [10, 30], r: 18 } } });
    }
    var sims = { oxygen: make('oxygen'), urea: make('urea') }, shownNet = {};
    var scene = {
      W: W, H: H,
      tick: function (dt) { stepN(sims[mode], dt); flow += dt; },
      draw: function (c) {
        var s = sims[mode];
        D.frame(c, 0, 0, W, H, 16, function () {
          if (mode === 'oxygen') {
            D.ground(c, 0, 0, W / 2, H, C.dilute[0], C.dilute[1]);
            D.wallBand(c, W / 2 - 136, W / 2 - 66, 0, H);
          } else {
            /* the blood plasma on the left, flowing past */
            D.ground(c, 0, 0, W / 2, H, '#5A1F2C', '#3F1520');
            c.strokeStyle = 'rgba(255,190,190,.2)'; c.lineWidth = 2; c.setLineDash([16, 22]); c.lineDashOffset = -flow * 26;
            for (var x = 26; x < W / 2 - 74; x += 44) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
            c.setLineDash([]); c.lineDashOffset = 0;
          }
          D.ground(c, W / 2, 0, W / 2, H, C.cytoDark[0], C.cytoDark[1]);
          if (mode === 'oxygen') D.mitoEdge(c, E, foc === 'keep' ? .8 : 0);
          D.bilayer(c, W / 2, 0, H, u);
          if (mode === 'urea') CHU.lines.forEach(function (y) { D.channel(c, W / 2, y, u, CHO); });
          molsBy(c, s, u, mode === 'oxygen' ? ['oxygen', 'co2'] : ['urea']);
          /* the arrow of each net movement, once more have crossed that way: oxygen in; carbon dioxide and urea out */
          var into = mode === 'oxygen', xc = s.crossed(mode);
          if ((into ? xc.ab - xc.ba : xc.ba - xc.ab) >= 3) shownNet[mode] = true;
          if (shownNet[mode]) D.arrow(c, into ? W / 2 - 112 : W / 2 + 112, 52, into ? W / 2 + 112 : W / 2 - 112, 52, 15, NET, { head: 22, headW: 18 });
          if (into) { var xg = s.crossed('co2'); if (xg.ba - xg.ab >= 3) shownNet.co2 = true; if (shownNet.co2) D.arrow(c, W / 2 + 112, H - 58, W / 2 - 112, H - 58, 15, NET, { head: 22, headW: 18 }); }
        });
      },
      labels: function () {
        var it = [];
        it.push({ id: 'mem', text: 'cell membrane', x: W / 2, y: 14, side: 'T' });
        /* which side holds more of the molecule this picture is about: oxygen outside the cell, urea inside it */
        var out = mode === 'oxygen';
        it.push(title('l', out ? 'hi' : 'lo', (out ? 'Higher' : 'Lower') + ' concentration', 'of ' + mode, 0, W / 2 - 50));
        it.push(title('r', out ? 'lo' : 'hi', (out ? 'Lower' : 'Higher') + ' concentration', 'of ' + mode, W / 2 + 50, W));
        if (mode === 'oxygen') {
          it.push({ id: 'out', text: 'soil water', x: 62, y: H - 18, side: 'B' });
          it.push({ id: 'wall', text: 'cell wall', x: W / 2 - 100, y: H - 18, side: 'B' });
          it.push({ id: 'in', text: 'cytoplasm of a root hair cell', x: W / 2 + 96, y: H - 18, side: 'B' });
          it.push({ id: 'mi', text: 'mitochondrion', x: 486, y: 300, side: 'B' });
        } else {
          it.push({ id: 'out', text: 'blood plasma', x: 90, y: H - 18, side: 'B' });
          it.push({ id: 'in', text: 'cytoplasm of a liver cell', x: W - 120, y: H - 18, side: 'B' });
        }
        return it;
      },
      read: function (pill) {
        /* the cell is on the right in both pictures */
        var x = sims[mode].crossed(mode);
        if (mode === 'oxygen') {
          var g = sims.oxygen.crossed('co2'), on = x.ab - x.ba, gn = g.ba - g.ab;
          pill('a', x.ab + ' in · ' + x.ba + ' out', 'ok', 'Oxygen:'); pill('b', g.ab + ' in · ' + g.ba + ' out', 'ok', 'Carbon dioxide:');
          pill('n', on > 0 && gn > 0 ? 'oxygen in, carbon dioxide out' : 'counting', 'warn', 'Net movement:');
          return;
        }
        pill('a', many(x.ab, 'molecule'), 'ok', 'Into the cell:'); pill('b', many(x.ba, 'molecule'), 'ok', 'Out of the cell:');
        var nt = x.ba - x.ab;
        pill('n', nt > 0 ? nt + ' out of the cell' : 'counting', 'warn', 'Net movement:');
      }
    };
    var V = MV({
      scene: scene, lines: [1, 2], sides: 'in', aria: 'A cell membrane with molecules crossing it in both directions. Oxygen dissolved in soil water passes between the lipids into a root hair cell, and carbon dioxide passes out. Urea leaves a liver cell mostly through channel proteins, into the blood plasma. There are more on one side, so there is a net movement to the other.',
      barLabel: 'Which cell', buttons: [['oxygen', 'Oxygen into a root hair cell'], ['urea', 'Urea out of a liver cell']],
      read: [['a', 'Into the cell:'], ['b', 'Out of the cell:'], ['n', 'Net movement:']],
      key: { all: [['oxygen', 'oxygen molecule'], ['co2', 'carbon dioxide molecule'], ['urea', 'urea molecule'], ['lipid', 'lipid of the cell membrane'], ['channel', 'channel protein'], ['net', 'net movement']],
             sets: [['oxygen molecule', 'carbon dioxide molecule', 'lipid of the cell membrane', 'net movement'], ['urea molecule', 'lipid of the cell membrane', 'channel protein', 'net movement']],
             now: function () { var a = mode === 'oxygen' ? ['oxygen molecule', 'carbon dioxide molecule', 'lipid of the cell membrane'] : ['urea molecule', 'lipid of the cell membrane', 'channel protein']; return shownNet[mode] ? a.concat('net movement') : a; } },
      onButton: function (id) { ctx.pick(id, { stay: true }); }
    });
    /* each cell its own caption: a liver cell has no cell wall */
    var CREDIT = { oxygen: 'Molecules and membrane at their true sizes beside each other (5 nm thick). The cell wall and the mitochondrion are drawn much too small beside the membrane, and only some molecules are drawn.',
                   urea: 'Molecules, channel proteins and membrane at their true sizes beside each other (5 nm thick). Only some molecules are drawn.' };
    function show(m) { mode = m; if (V.isStill() && sims[m].t < 8) { var n = 60 * 10; while (n-- > 0) sims[m].step(); } api.credit = CREDIT[m]; if (ctx.caption) ctx.caption(); V.press(m); V.names(); V.paint(); }
    var api = {
      el: V.el, start: function () { V.start(); show(mode); }, stop: V.stop,
      say: 'At the cell membrane: each molecule moves at random, and more cross one way',
      credit: CREDIT.oxygen,
      focus: function (part) { foc = part; if (part === 'urea') show('urea'); else if (part === 'oxygen' || part === 'keep') show('oxygen'); else { V.names(); V.paint(); } }
    };
    return api;
  });

  /* ======================================================================= The rate of diffusion
     Two boxes, side by side, that differ in ONE factor. The same seed, the same start: the difference is the factor. */
  Views.add('race', function (spec, ctx) {
    /* H: the two boxes; under each, the graph of its concentration of scent, so a steeper gradient is seen as a steeper drop */
    var W = 560, H = 318, GY = H + 10, GH = 78, gapX = 16, foc = 'temp', t = 0, END = 10, go = 0, profs = [], fin = null;
    /* the net movements when the count ended */
    function ending() { fin = sims.map(function (q) { return q.crossed('scent').net; }); }
    /* In every race the two sides of a box are parted by a wall of metal bars with gaps, which the particles pass through
       anywhere along it (MemSim.raceWall), one row of bars thick unless the race changes it, with the same room on each side of
       it in both boxes (Daniel, 5 Dec 2026: "Go with look 1, build it", of two looks drawn for him; before, the walls were solid
       with a doorway, and the Distance race's thick wall was a tunnel that took its room from the right side: "the longer
       distance is because it's crossing a membrane ... I don't know if the opening idea here really helps").
       `cols`: how many rows of bars thick each box's wall is (the Distance race: two and one, so the box with the thicker wall
       is the longer); `reach`: the share of the wall's height that has gaps (the Surface area race: about a quarter, around its
       middle, and all of it). `seeds`: runs measured so that, at every second from the fourth on, the faster box is ahead
       (tools/race-seeds.mjs); each is a middle run of those that do, so the size of the difference is not exaggerated */
    var FACT = {
      temp: { name: 'Temperature', a: 'lower temperature', b: 'higher temperature', heat: [1, 2], n: [40, 40], cols: [1, 1], reach: [1, 1], seeds: [59, 15, 37] },
      grad: { name: 'Concentration gradient', a: 'less steep gradient', b: 'steeper gradient', t: ['Less steep', 'Steeper', 'concentration gradient'], heat: [1, 1], n: [18, 52], cols: [1, 1], reach: [1, 1], seeds: [51, 4, 83] },
      area: { name: 'Surface area', a: 'smaller surface area', b: 'larger surface area', sub: ['gaps in part of the wall', 'gaps along the whole wall'], heat: [1, 1], n: [40, 40], cols: [1, 1], reach: [.28, 1], seeds: [44, 2, 99] },
      dist: { name: 'Distance', a: 'longer distance', b: 'shorter distance', sub: ['two rows of bars', 'one row of bars'], heat: [1, 1], n: [40, 40], cols: [2, 1], reach: [1, 1], seeds: [16, 21, 4] }
    };
    /* S: the room on each side of a wall, the same left and right and in both boxes; pws: the widths of the two boxes */
    var S = 0, pws = [0, 0], walls = [null, null];
    /* the counters at the top of each side (`counters`) can be left out, for a film whose counts a slide hides until a click
       (?counters=0: IGCSE Lessons/Deck tools/examples/t3-L1/rate.mjs, the films of slide 12 of 3.1 Diffusion) */
    var COUNT = !/[?&]counters=0(&|$)/.test(location.search);
    var sims = [null, null];
    function build() {
      var f = FACT[foc], seed = f.seeds[go % f.seeds.length];
      var d = [0, 1].map(function (i) { return Sim.raceWall(f.cols[i], f.reach[i], 0, H).d; });
      S = (W - gapX - d[0] - d[1]) / 4;
      walls = [0, 1].map(function (i) { return Sim.raceWall(f.cols[i], f.reach[i], S, H); });
      pws = [0, 1].map(function (i) { return 2 * S + walls[i].d; });
      sims = [0, 1].map(function (i) {
        var wl = walls[i], free = Sim.freeShare(wl.bars, H, S, S + wl.d, 5);
        var s = Sim.make({ seed: seed, w: pws[i], h: H, margin: 6, hit: true, gate: { x: S + wl.d / 2, hw: wl.d / 2, bars: wl.bars },
          /* air particles fill the box, so a scent particle turns only where it hits one (29 Nov 2026): 52 particles on the left,
             the same crowd of air on the right, and in the gaps of the wall */
          kinds: { air: { n: [52 - f.n[i], 52, Math.round(52 * free * wl.d / S)], speed: 60, r: 5 }, scent: { n: [f.n[i], 0, 0], speed: 60, r: 5 } } });
        s.heat = f.heat[i];
        return s;
      });
      /* both graphs on one scale, the larger starting concentration as 1; each side level at its counter's number, with the slope
         through the wall between them (MemSim.profile); each coloured by its own two sides (`own`) */
      var full = Math.max(f.n[0], f.n[1]) / S;
      profs = sims.map(function (s) { var p = Sim.profile(s, 'scent', { full: full, room: S, own: true }); p.step(0); return p; });
      t = 0; fin = null;
    }
    function race(steps) { while (steps-- > 0) { sims[0].step(); sims[1].step(); profs[0].step(DT); profs[1].step(DT); } }
    build();
    function panel(c, i, f) {
      var s = sims[i], w = pws[i], wl = walls[i];
      D.frame(c, 0, 0, w, H, 12, function () {
        D.ground(c, 0, 0, w, H, C.air1, C.air0);
        if (f.heat[i] > 1) { c.fillStyle = 'rgba(255,120,60,.13)'; c.fillRect(0, 0, w, H); }
        D.barWall(c, wl.bars, H);
        molsBy(c, s, 26, ['air', 'scent']);
        if (COUNT) counters(c, s, wl);
      });
      D.concGraph(c, profs[i], { x: 0, y: GY, w: w, h: GH, band: [S, S + wl.d], max: 1.2 });
    }
    /* how many scent particles each side holds now, at the top of that side: red for the higher, blue for the lower, grey while
       they are about equal (as the graph). The two sides have the same room, so the counts compare the concentrations, and the
       right side starts empty, so its count is the net movement (Daniel, 5 Dec 2026: "a little counter of the pink balls at the
       top of each of the spaces, so you know how many are in each side"; before, the less steep Gradient box, its few particles
       spread out, looked as if it reached equilibrium first). A particle in the wall's gaps counts for the side it came from, as
       the counters under the picture do */
    function counters(c, s, wl) {
      var n = s.count('scent'), rel = (n[0] - n[1]) / Math.max(1, n[0] + n[1]);
      [0, 1].forEach(function (side) {
        var cx = side ? S + wl.d + S / 2 : S / 2, cy = 21, hi = Math.abs(rel) < .1 ? 0 : (rel > 0) === !side ? 1 : -1;
        var col = hi > 0 ? 'rgb(255,92,77)' : hi < 0 ? 'rgb(76,157,255)' : 'rgb(150,156,170)', txt = String(n[side]);
        c.font = '700 18px Inter, system-ui, sans-serif';
        var tw = c.measureText(txt).width, bw = tw + 38, bh = 28, x0 = cx - bw / 2;
        D.rr(c, x0, cy - bh / 2, bw, bh, bh / 2); c.fillStyle = 'rgba(8,16,26,.84)'; c.fill();
        c.lineWidth = 2.2; c.strokeStyle = col; c.stroke();
        D.ball(c, x0 + 15, cy, 6.5, C.scent);
        c.fillStyle = '#FFFFFF'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(txt, x0 + 27, cy + 1);
      });
    }
    var scene = {
      W: W, H: GY + GH,
      /* diffusion never stops: after the count ends the particles go on moving, and the counts stay as they were then */
      tick: function (dt) { if (t < END) t = Math.min(END, t + dt); race(Math.max(1, Math.round(dt / DT))); if (t >= END && !fin) ending(); },
      draw: function (c) {
        var f = FACT[foc], T = c.getTransform();
        panel(c, 0, f);
        c.translate(pws[0] + gapX, 0);
        panel(c, 1, f);
        c.setTransform(T);
      },
      labels: function () {
        var f = FACT[foc];
        function name(x) { return x.charAt(0).toUpperCase() + x.slice(1); }
        return [title('a', '', f.t ? f.t[0] : name(f.a), f.t ? f.t[2] : f.sub ? f.sub[0] : '', 0, pws[0]), title('b', '', f.t ? f.t[1] : name(f.b), f.t ? f.t[2] : f.sub ? f.sub[1] : '', W - pws[1], W),
                { id: 'g', text: 'concentration of scent across each box', x: 60, y: GY + GH - 16, side: 'B' }];
      },
      read: function (pill) {
        var a = fin ? fin[0] : sims[0].crossed('scent').net, b = fin ? fin[1] : sims[1].crossed('scent').net;
        var f = FACT[foc];
        pill('a', 'net ' + many(Math.max(0, a), 'particle'), 'ok', f.a + ':'); pill('b', 'net ' + many(Math.max(0, b), 'particle'), 'ok', f.b + ':');
        pill('c', t >= END ? 'count ended at ' + END + ' s' : Math.floor(t) + ' s', t >= END ? 'warn' : 'ok');
      }
    };
    var KEY = [['scent', 'scent particle'], ['air', 'air particle'], ['wallbar', 'bar of the wall']];
    var V = MV({
      scene: scene, lines: [0, 2], sides: 'in', aria: 'Two boxes side by side, and under each a graph of its concentration of scent. In each box a wall of metal bars stands between the two sides, and the particles pass through the gaps between the bars. The boxes differ in one factor; the box with the faster diffusion has more particles across its wall.',
      barLabel: 'Which factor', buttons: [['temp', 'Temperature'], ['grad', 'Gradient'], ['area', 'Surface area'], ['dist', 'Distance'], ['run', 'Run again', 'memv__btn--act']],
      read: [['a', 'Net movement:'], ['b', 'Net movement:'], ['c', 'Time:']],
      key: { all: KEY, sets: [KEY.map(function (k) { return k[1]; })], now: function () { return KEY.map(function (k) { return k[1]; }); } },
      onButton: function (id) { if (id === 'run') { go++; build(); ran(); V.names(); V.paint(); } else ctx.pick(id, { stay: true }); }
    });
    function ran() { if (V.isStill()) { race(60 * END); t = END; ending(); } }
    function show(k) { if (FACT[k]) { foc = k; go = 0; V.press(k); build(); ran(); V.names(); V.paint(); } }
    return {
      el: V.el, start: function () { V.start(); V.press(foc); if (t === 0) ran(); V.names(); V.paint(); }, stop: V.stop,
      say: 'One factor changed, the rest the same: in which box do more particles cross?',
      credit: 'Particles drawn for this lab, shown many millions of times slower than in reality. The difference in speed between the two temperatures is drawn larger than the real one. The wall is drawn as metal bars with gaps; in an organism, the particles pass through cell membranes and layers of cells.',
      focus: function (part) { if (part) show(part); }
    };
  });

  /* ======================================================================= Water, the solvent
     Liquid water as it really is: molecules touching, in no regular pattern, and sliding past each other, with hydrogen bonds (dashed) that break
     and form again (memory particle-model-in-diagrams). Each dissolved particle is held by water molecules that move with
     it. Molecules are at their true sizes beside each other; the picture is about 8 nm wide.
     Each place shows what water does there (Daniel, 28 Nov 2026, of a digestion picture that only added a glucose molecule:
     "I don't understand what that adds to the understanding of what you're explaining"): in digestion an enzyme dissolved in
     water cuts starch, which does not dissolve, into maltose, which does; in excretion and in transport the liquid flows and
     carries what is dissolved in it. */
  Views.add('solvent', function (spec, ctx) {
    var W = 560, H = 330, u = 72, D0 = 26, M = 34, t = 0, t0 = 0, mode = 'solution', rnd = Sim.rng(12), pts = [];
    var SOL = {
      solution: [{ k: 'glucose', x: 170, y: 120, r: 34 }, { k: 'glucose', x: 395, y: 215, r: 34 }],
      excretion: [{ k: 'urea', x: 150, y: 110, r: 24 }, { k: 'urea', x: 330, y: 80, r: 24 }, { k: 'urea', x: 235, y: 245, r: 24 }, { k: 'urea', x: 440, y: 225, r: 24 }],
      transport: [{ k: 'glucose', x: 140, y: 110, r: 34 }, { k: 'urea', x: 415, y: 95, r: 24 }, { k: 'mg', x: 280, y: 210, r: 16 }, { k: 'mg', x: 470, y: 250, r: 16 }]
    };
    /* where the liquid flows, and how fast (px a second): urine and blood plasma carry what is dissolved in them */
    var FLOW = { excretion: 14, transport: 20 };
    var BW = W + 2 * M, BH = H + 2 * M;
    function wrapX(x) { return ((x + M) % BW + BW) % BW - M; }
    function at(q, tt) {
      /* each solute drifts slowly, with its shell of water, and goes with the liquid where it flows */
      var i = q.x * .013 + q.y * .021;
      return [wrapX(q.x + 26 * Math.sin(tt * .32 + i) + (FLOW[mode] || 0) * tt), q.y + 18 * Math.cos(tt * .27 + i * 1.7)];
    }

    /* ---- digestion. Amylase is a protein about as wide as this picture: only its left part is drawn, with its active site,
       a cleft that holds the end of a starch chain. Starch is a chain of glucose units far longer than the picture, so it
       comes in from the left edge. Every CUT seconds the chain moves two units into the cleft, the enzyme cuts the bond
       behind them, and the two units leave as one molecule of maltose through the open lower side of the cleft. Water
       molecules gather round each maltose molecule: it dissolves. They never gather round the starch: it does not dissolve. */
    var CUT = 4.4, SP = 58, GX = 500, GY = 150, ENZ = { x: 650, y: 150, r: 236 }, KEEP = 4;
    var NOTCH = [[392, 116], [546, 116], [546, 200], [516, 262], [392, 262]];
    function inPoly(P, x, y) {
      var c = false;
      for (var i = 0, j = P.length - 1; i < P.length; j = i++) {
        if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c;
      }
      return c;
    }
    function enzR(a) { return ENZ.r + 8 * Math.sin(5 * a + .3) + 5 * Math.sin(11 * a + 1.2); }
    /* the nearest point on the cleft's edges, for water pushed into the enzyme from the cleft: [x, y, distance] */
    function toNotch(x, y) {
      var best = null, bd = 1e18;
      for (var i = 0; i < NOTCH.length; i++) {
        var a = NOTCH[i], b = NOTCH[(i + 1) % NOTCH.length], ex = b[0] - a[0], ey = b[1] - a[1];
        var s = clamp(((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey)), px = a[0] + s * ex, py = a[1] + s * ey, d = (x - px) * (x - px) + (y - py) * (y - py);
        if (d < bd) { bd = d; best = [px, py, Math.sqrt(d)]; }
      }
      return best;
    }
    function digest(tt) {
      var k = Math.floor(tt / CUT), ph = tt / CUT - k, adv = ease(clamp(ph / .32)), cutDone = ph >= .5;
      var rings = [], pairs = [], j, x;
      /* the chain: unit 0 lies at the back of the cleft once the chain has moved in */
      var x0 = GX - 2 * SP * (1 - adv);
      for (j = cutDone ? 2 : 0; j < 16; j++) {
        x = x0 - j * SP;
        if (x < -M - 30) break;
        rings.push({ k: 'glucose', x: x, y: GY + clamp((392 - x) / 200) * 14 * Math.sin(x * .021 + tt * .45), r: 30, shell: false, starch: true, j: j });
      }
      /* the maltose molecules: the newest leaves the cleft through its open lower side, the older ones drift away, dissolved */
      for (var m = 0; m < KEEP; m++) {
        var age = tt - ((k - m) * CUT + .5 * CUT);
        if (k - m < 0 || age < 0) continue;
        var e = ease(clamp(age / 1.8)), cx = GX - SP / 2, cy = GY;
        if (e < .5) cy = GY + 64 * ease(e / .5);
        else { var f = ease((e - .5) / .5); cx = lerp(GX - SP / 2, 404, f); cy = lerp(GY + 64, GY + 112, f); }
        /* out of the cleft, each one drifts away on its own path, so the newer ones never land on the older ones */
        var drift = Math.max(0, age - 1.8), K = k - m, phi = -.15 + .6 * (Math.sin(K * 2.3) + 1) / 2;
        cx -= 26 * Math.cos(phi) * drift; cy += 26 * Math.sin(phi) * drift + 6 * Math.sin(drift * .6 + K);
        if (cx < -M - 60 || cy > H + M + 40) continue;
        /* it dissolves once it is out of the enzyme: water molecules gather round it there (a shell that formed in the cleft
           would carry the cleft's water out with it) */
        var ang = lerp(0, .5, e) + .12 * Math.sin(drift * .5 + K), dx = Math.cos(ang) * SP / 2, dy = Math.sin(ang) * SP / 2, free = age > 1.65;
        var a1 = { k: 'glucose', x: cx - dx, y: cy - dy, r: 30, shell: free, ang: ang }, a2 = { k: 'glucose', x: cx + dx, y: cy + dy, r: 30, shell: free, ang: ang };
        rings.push(a1, a2);
        pairs.push({ a: a1, b: a2, x: cx, y: cy, age: age, free: free });
      }
      return { rings: rings, pairs: pairs, flash: ph >= .32 && ph < .5 ? Math.sin((ph - .32) / .18 * Math.PI) : 0, cutX: x0 - 1.5 * SP };
    }
    function solutes() {
      if (mode === 'digestion') return digest(t - t0).rings;
      return SOL[mode].map(function (q) { var p = at(q, t); return { k: q.k, x: p[0], y: p[1], r: q.r, shell: true }; });
    }
    /* the enzyme takes a quarter of the picture, so a quarter of the water molecules are out of play while it is there */
    function inEnzyme(x, y, pad) {
      var dx = x - ENZ.x, dy = y - ENZ.y;
      return dx * dx + dy * dy < Math.pow(enzR(Math.atan2(dy, dx)) + pad, 2) && !inPoly(NOTCH, x, y);
    }

    /* liquid water has no pattern (a regular pattern is ice): the molecules touch, push each other and slide past each
       other, so each molecule's neighbours change */
    var N = 322, NN = N, COLS = Math.ceil(BW / D0) + 1, ROWS = Math.ceil(BH / D0) + 1;
    var head = new Int32Array(COLS * ROWS), next = new Int32Array(N);
    for (var j = 0; j < N; j++) pts.push({ x: rnd() * BW - M, y: rnd() * BH - M, a: rnd() * TAU, s: (rnd() - .5) * 1.5, go: 0, gx: 0, gy: 0, come: 0, to: -1 });
    /* The water of a shell is not held there for good (Daniel, 9 Dec 2026: "show that random movement of water is being
       surrounding a particle, then moving out of the surrounding of that particle, so that the students don't think that water
       basically fully binds the particles"). About once a second (SWAP s), staggered from particle to particle, one molecule
       of each shell moves out into the water round it (`go` steps), and a molecule from outside, to one side of it, is drawn
       in (`come` steps) to take a place in the shell */
    var SWAP = 1.2, last = {};
    /* where each particle's drawn edge is, from its middle [px at u 72]: a dotted line starts there */
    var EDGE = { glucose: 27, urea: 23, mg: 9 };
    function swap(sol, R, si) {
      var a0 = rnd() * TAU, best = -1, bd = 9, near = -1, nd = 1e9, n, m, ex, ey, e, da;
      for (n = 0; n < NN; n++) {
        m = pts[n]; ex = m.x - sol.x; ey = m.y - sol.y; e = Math.sqrt(ex * ex + ey * ey);
        if (m.go > 0 || m.come > 0) continue;
        da = Math.abs(((Math.atan2(ey, ex) - a0) % TAU + TAU + Math.PI) % TAU - Math.PI);
        if (e < R + 7) { if (da < bd) { bd = da; best = n; } }
        else if (e > R + 15 && e < R + 70 && da > .5 && da < 1.4 && e < nd) { nd = e; near = n; }
      }
      if (best >= 0) { m = pts[best]; ex = m.x - sol.x; ey = m.y - sol.y; e = Math.sqrt(ex * ex + ey * ey) || 1; m.go = 42; m.gx = ex / e * 1.05; m.gy = ey / e * 1.05; }
      if (near >= 0) { pts[near].come = 60; pts[near].to = si; }
    }
    function jostle(jit) {
      var list = solutes(), fl = (FLOW[mode] || 0) / 60, i, p, q;
      head.fill(-1);
      for (i = 0; i < NN; i++) {
        p = pts[i];
        if (jit) { p.x += (rnd() - .5) * jit + fl; p.y += (rnd() - .5) * jit; p.a += p.s / 60; }
        if (p.go > 0) { p.go--; p.x += p.gx; p.y += p.gy; }
        if (p.come > 0) p.come--;
        if (p.x < -M) p.x += BW; else if (p.x >= W + M) p.x -= BW;
        if (p.y < -M) p.y += BH; else if (p.y >= H + M) p.y -= BH;
        var id = Math.min(COLS - 1, Math.max(0, Math.floor((p.x + M) / D0))) + Math.min(ROWS - 1, Math.max(0, Math.floor((p.y + M) / D0))) * COLS;
        next[i] = head[id]; head[id] = i;
      }
      for (i = 0; i < NN; i++) {
        p = pts[i];
        var cx = Math.min(COLS - 1, Math.max(0, Math.floor((p.x + M) / D0))), cy = Math.min(ROWS - 1, Math.max(0, Math.floor((p.y + M) / D0)));
        for (var yy = Math.max(0, cy - 1); yy <= Math.min(ROWS - 1, cy + 1); yy++) {
          for (var xx = Math.max(0, cx - 1); xx <= Math.min(COLS - 1, cx + 1); xx++) {
            for (var k = head[xx + yy * COLS]; k >= 0; k = next[k]) {
              if (k <= i) continue;
              q = pts[k];
              var dx = q.x - p.x, dy = q.y - p.y, d2 = dx * dx + dy * dy;
              if (d2 >= D0 * D0) continue;
              var d = Math.sqrt(d2) || .01, f = (D0 - d) * .4 / d;
              p.x -= dx * f; p.y -= dy * f; q.x += dx * f; q.y += dy * f;
            }
          }
        }
      }
      /* a dissolved particle pushes the water aside, and holds a shell of water molecules; starch pushes it aside only */
      list.forEach(function (sol, si) {
        var R = sol.r + 13, cyc = Math.floor((t + si * .43) / SWAP);
        if (sol.shell && jit && cyc !== last[si]) { last[si] = cyc; swap(sol, R, si); }
        for (var n = 0; n < NN; n++) {
          var m = pts[n], ex = m.x - sol.x, ey = m.y - sol.y, e = Math.sqrt(ex * ex + ey * ey) || .01;
          if (e < R) { m.x = sol.x + ex / e * R; m.y = sol.y + ey / e * R; }
          /* water is attracted to a dissolved particle, so a whole shell of molecules surrounds it; one leaving it is not held */
          else if (sol.shell && m.go <= 0 && e < R + 15) { var pull = (e - R) * .22 / e; m.x -= ex * pull; m.y -= ey * pull; }
          else if (sol.shell && m.come > 0 && m.to === si) { m.x -= ex / e * 1.1; m.y -= ey / e * 1.1; }
        }
      });
      /* the enzyme is solid: water stays outside it, and outside its cleft's walls */
      if (mode === 'digestion') for (i = 0; i < NN; i++) {
        p = pts[i];
        if (!inEnzyme(p.x, p.y, 12)) continue;
        var ax = p.x - ENZ.x, ay = p.y - ENZ.y, aa = Math.atan2(ay, ax), rr = enzR(aa) + 12, nb = toNotch(p.x, p.y);
        /* water pushed into the enzyme from its cleft goes back into the cleft, which is full of water too */
        if (nb[2] + 12 < rr - Math.sqrt(ax * ax + ay * ay)) { var vl = nb[2] || .01; p.x = nb[0] + (nb[0] - p.x) / vl * 12; p.y = nb[1] + (nb[1] - p.y) / vl * 12; }
        else { p.x = ENZ.x + Math.cos(aa) * rr; p.y = ENZ.y + Math.sin(aa) * rr; }
      }
    }
    for (var w0 = 0; w0 < 200; w0++) jostle(1.4);                       /* it starts as a liquid */

    function drawEnzyme(c) {
      /* the protein, then the water in its cleft, then the cleft's walls (the active site) */
      c.beginPath();
      for (var i = 0; i <= 120; i++) { var a = i / 120 * TAU, rr = enzR(a); c[i ? 'lineTo' : 'moveTo'](ENZ.x + rr * Math.cos(a), ENZ.y + rr * Math.sin(a)); }
      c.closePath();
      var rg = c.createRadialGradient(ENZ.x - 110, ENZ.y - 90, 20, ENZ.x, ENZ.y, ENZ.r + 20);
      rg.addColorStop(0, '#F4C9AB'); rg.addColorStop(1, '#C77650');
      c.fillStyle = rg; c.fill();
      c.strokeStyle = 'rgba(120,58,30,.8)'; c.lineWidth = 1.6; c.stroke();
      c.save(); c.beginPath(); NOTCH.forEach(function (q, n) { c[n ? 'lineTo' : 'moveTo'](q[0], q[1]); }); c.closePath(); c.clip();
      D.ground(c, 0, 0, W, H, C.water0, C.water1); c.restore();
      var top = ENZ.x - Math.sqrt(Math.pow(enzR(Math.PI), 2) - Math.pow(NOTCH[0][1] - ENZ.y, 2));
      var bot = ENZ.x - Math.sqrt(Math.pow(enzR(Math.PI), 2) - Math.pow(NOTCH[4][1] - ENZ.y, 2));
      c.strokeStyle = 'rgba(150,70,36,.95)'; c.lineWidth = 3; c.lineJoin = 'round'; c.lineCap = 'round';
      c.beginPath(); c.moveTo(top, NOTCH[0][1]); c.lineTo(NOTCH[1][0], NOTCH[1][1]); c.lineTo(NOTCH[2][0], NOTCH[2][1]); c.lineTo(NOTCH[3][0], NOTCH[3][1]); c.lineTo(bot, NOTCH[4][1]); c.stroke();
    }
    function bond(c, a, b) {
      var dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / d, uy = dy / d;
      c.moveTo(a.x + ux * 24, a.y + uy * 24); c.lineTo(b.x - ux * 24, b.y - uy * 24);
    }
    function drawDigestion(c, dg) {
      var chain = dg.rings.filter(function (q) { return q.starch; });
      c.strokeStyle = C.sugar; c.lineWidth = 3.2; c.lineCap = 'round';
      c.beginPath();
      for (var i = 1; i < chain.length; i++) bond(c, chain[i], chain[i - 1]);
      dg.pairs.forEach(function (q) { bond(c, q.a, q.b); });
      c.stroke();
      dg.pairs.forEach(function (q) {
        if (!q.free) return;
        /* a soft light on each maltose molecule that has dissolved, so a reader can find it */
        c.save(); c.globalCompositeOperation = 'lighter';
        var rg = c.createRadialGradient(q.x, q.y, 2, q.x, q.y, 62);
        rg.addColorStop(0, 'rgba(255,240,190,.34)'); rg.addColorStop(1, 'rgba(255,240,190,0)');
        c.fillStyle = rg; c.beginPath(); c.arc(q.x, q.y, 62, 0, TAU); c.fill(); c.restore();
      });
      dg.rings.forEach(function (q, n) { D.mol(c, 'glucose', q.x, q.y, (q.ang || 0) + (q.starch ? .2 * Math.sin(q.j * 1.3) : 0), u, null, null, true); });
      if (dg.flash > 0) {
        /* the enzyme cuts the bond */
        c.save(); c.globalCompositeOperation = 'lighter';
        var fg = c.createRadialGradient(dg.cutX, GY, 1, dg.cutX, GY, 26);
        fg.addColorStop(0, 'rgba(255,255,235,' + (.95 * dg.flash).toFixed(3) + ')'); fg.addColorStop(1, 'rgba(255,240,190,0)');
        c.fillStyle = fg; c.beginPath(); c.arc(dg.cutX, GY, 26, 0, TAU); c.fill(); c.restore();
      }
    }

    var scene = {
      W: W, H: H,
      tick: function (dt) { t += dt; var n = Math.max(1, Math.round(dt * 60)); while (n-- > 0) jostle(1.5); },
      draw: function (c) {
        var list = solutes(), dg = mode === 'digestion' ? digest(t - t0) : null, shells = list.filter(function (q) { return q.shell; });
        D.frame(c, 0, 0, W, H, 16, function () {
          D.ground(c, 0, 0, W, H, C.water0, C.water1);
          if (dg) drawEnzyme(c);
          var drawn = [];
          for (var n = 0; n < NN; n++) {
            var p = pts[n], a = p.a, h = 0, ha = 0, hs = -1, al;
            /* a molecule beside a dissolved particle is in its shell, and turns towards it; as it moves out of the shell it
               fades and turns free, and a molecule joining a shell brightens and turns towards the particle */
            for (var i = 0; i < shells.length; i++) {
              var dx = p.x - shells[i].x, dy = p.y - shells[i].y, R = shells[i].r + 13, hi = clamp((R + 14 - Math.sqrt(dx * dx + dy * dy)) / 9);
              if (hi > h) { h = hi; hs = i; ha = Math.atan2(dy, dx) + Math.PI / 2 + (shells[i].k === 'mg' ? Math.PI : 0); }
            }
            if (h > 0) a += (((ha - a) % TAU + TAU + Math.PI) % TAU - Math.PI) * h;
            al = .45 + .55 * h;
            /* the enzyme is dissolved too: a shell of water molecules covers its surface */
            if (dg && h === 0 && inEnzyme(p.x, p.y, 19)) { al = 1; a = Math.atan2(p.y - ENZ.y, p.x - ENZ.x) + Math.PI / 2; }
            drawn.push({ x: p.x, y: p.y, a: a, al: al, h: h, s: hs });
          }
          drawn.forEach(function (m) { D.mol(c, 'water', m.x, m.y, m.a, u, m.al); });
          /* the attraction between each water molecule of a shell and its particle, dotted as in every other picture of the lab
             (Daniel, 9 Dec 2026: "you should actually show the bonds as little lines that occur with the glucose molecule"): from
             the particle's edge to the water molecule's, fading as the molecule moves out of the shell and forming as one joins */
          c.save(); c.strokeStyle = 'rgba(214,240,255,.95)'; c.lineWidth = 1.5; c.setLineDash([2.4, 2.6]); c.lineCap = 'round';
          drawn.forEach(function (m) {
            if (!(m.h > .05)) return;
            var q = shells[m.s], dx = m.x - q.x, dy = m.y - q.y, e = Math.sqrt(dx * dx + dy * dy) || 1, from = EDGE[q.k] || q.r * .75, to = e - 11;
            if (to - from < 3) return;
            c.globalAlpha = m.h; c.beginPath(); c.moveTo(q.x + dx / e * from, q.y + dy / e * from); c.lineTo(q.x + dx / e * to, q.y + dy / e * to); c.stroke();
          });
          c.restore();
          /* the hydrogen bonds: dashed, in the gaps between the molecules, breaking and forming */
          c.strokeStyle = 'rgba(214,240,255,.95)'; c.lineWidth = 1.5; c.setLineDash([2.4, 2.6]);
          c.beginPath();
          for (var a1 = 0; a1 < drawn.length; a1++) {
            for (var b1 = a1 + 1; b1 < drawn.length; b1++) {
              var ddx = drawn[b1].x - drawn[a1].x, ddy = drawn[b1].y - drawn[a1].y, q2 = ddx * ddx + ddy * ddy;
              if (q2 < 1260 && q2 > 300 && Math.sin(t * .9 + (a1 + b1) * 1.7) > .05) {
                var dd = Math.sqrt(q2), ux = ddx / dd, uy = ddy / dd;
                c.moveTo(drawn[a1].x + ux * 11.5, drawn[a1].y + uy * 11.5); c.lineTo(drawn[b1].x - ux * 11.5, drawn[b1].y - uy * 11.5);
              }
            }
          }
          c.stroke(); c.setLineDash([]);
          /* the liquid flows: every molecule in it moves on together, and the arrow says which way */
          if (FLOW[mode]) D.arrow(c, 36, H - 28, W - 36, H - 28, 12, 'rgba(170,225,255,.62)', { head: 22, headW: 20 });
          if (dg) { drawDigestion(c, dg); return; }
          list.forEach(function (q, i) {
            /* the solute itself, and a soft light so a reader can find it */
            c.save(); c.globalCompositeOperation = 'lighter';
            var rg = c.createRadialGradient(q.x, q.y, 2, q.x, q.y, q.r + 8);
            rg.addColorStop(0, 'rgba(255,240,190,.42)'); rg.addColorStop(1, 'rgba(255,240,190,0)');
            c.fillStyle = rg; c.beginPath(); c.arc(q.x, q.y, q.r + 8, 0, TAU); c.fill(); c.restore();
            D.mol(c, q.k, q.x, q.y, t * .25 + i, u, null, null, true);
          });
        });
      },
      /* the key names each particle; the names say what each one is here (the reviewer, 25 Nov 2026: solvent, solute and
         solution, and where the water is, were never named) */
      labels: function () {
        if (mode === 'digestion') {
          var dg = digest(t - t0), it = [], best = null;
          dg.rings.forEach(function (q) { if (q.starch && q.x > 40 && (!best || Math.abs(q.x - 150) < Math.abs(best.x - 150))) best = q; });
          if (best) it.push({ id: 'starch', text: 'starch: does not dissolve', x: best.x, y: best.y, side: 'T' });
          it.push({ id: 'enz', text: 'amylase: an enzyme, dissolved in water', x: 470, y: 40, side: 'T' });
          var mal = dg.pairs.filter(function (q) { return q.free && q.x > 50 && q.y < H - 30; }).sort(function (a, b) { return a.age - b.age; })[0];
          if (mal) it.push({ id: 'malt', text: 'maltose: dissolves', x: mal.x, y: mal.y, side: 'B' });
          return it;
        }
        var list = solutes();
        if (mode === 'solution') {
          var bst = null, bd = -1;
          pts.forEach(function (p) {
            if (p.x < 40 || p.x > W - 40 || p.y < H * .55 || p.y > H - 24) return;
            var d = Math.min.apply(null, list.map(function (q) { return Math.hypot(p.x - q.x, p.y - q.y); }));
            if (d > bd) { bd = d; bst = p; }
          });
          var out = [{ id: 'sol', text: 'solute: glucose', x: list[0].x, y: list[0].y, side: 'T' }];
          if (bst) out.push({ id: 'solv', text: 'solvent: water', x: bst.x, y: bst.y, side: 'B' });
          return out;
        }
        /* where the liquid flows: the solute nearest the middle is named, and the flow */
        var mid = list.filter(function (q) { return q.x > 60 && q.x < W - 60; }).sort(function (a, b) { return Math.abs(a.x - W * .45) - Math.abs(b.x - W * .45); })[0];
        if (mode === 'excretion') {
          var ex = [{ id: 'flow', text: 'urine flows, carrying the urea', x: W * .5, y: H - 28, side: 'B' }];
          if (mid) ex.unshift({ id: 'what', text: 'urea, dissolved in the water of urine', x: mid.x, y: mid.y, side: 'T' });
          return ex;
        }
        return [{ id: 'flow', text: 'blood plasma flows, carrying what is dissolved in it', x: W * .5, y: H - 28, side: 'B' }];
      }
    };
    var NAME = { glucose: 'glucose molecule', urea: 'urea molecule', mg: 'magnesium ion' };
    var V = MV({
      scene: scene, liveNames: true, aria: 'Water molecules touching each other, with dashed hydrogen bonds. Each dissolved particle is surrounded by a shell of water molecules. In digestion, amylase cuts starch into maltose, which dissolves; in urine and in blood plasma the liquid flows and carries what is dissolved in it.',
      barLabel: 'Where', buttons: [['digestion', 'Digestion'], ['excretion', 'Excretion'], ['transport', 'Transport']],
      key: { all: [['water', 'water molecule'], ['glucose', 'glucose molecule'], ['urea', 'urea molecule'], ['mg', 'magnesium ion'], ['starch', 'starch: a chain of glucose units'], ['maltose', 'maltose molecule: two glucose units'], ['amylase', 'amylase, an enzyme'], ['flow', 'the flow of the liquid'], ['hbond', 'hydrogen bond']],
             sets: [['water molecule', 'glucose molecule', 'hydrogen bond'], ['water molecule', 'starch: a chain of glucose units', 'maltose molecule: two glucose units', 'amylase, an enzyme', 'hydrogen bond'], ['water molecule', 'urea molecule', 'the flow of the liquid', 'hydrogen bond'], ['water molecule', 'glucose molecule', 'urea molecule', 'magnesium ion', 'the flow of the liquid', 'hydrogen bond']],
             now: function () {
               if (mode === 'digestion') return ['water molecule', 'starch: a chain of glucose units', 'maltose molecule: two glucose units', 'amylase, an enzyme', 'hydrogen bond'];
               var out = ['water molecule'];
               SOL[mode].forEach(function (q) { if (out.indexOf(NAME[q.k]) < 0) out.push(NAME[q.k]); });
               if (FLOW[mode]) out.push('the flow of the liquid');
               return out.concat('hydrogen bond');
             } },
      onButton: function (id) { ctx.pick(id, { stay: true }); }
    });
    var SAY = { solution: 'A solution: glucose (the solute) dissolved in water (the solvent)', digestion: 'In the gut: amylase, an enzyme dissolved in water, breaks starch into maltose, which dissolves',
                excretion: 'In urine: urea dissolved in water, carried out of the body', transport: 'In blood plasma: glucose, urea and ions dissolved in water, carried round the body' };
    var CREDIT = { digestion: 'Water molecules, glucose units and amylase at their true sizes beside each other. Only part of the amylase molecule is drawn: the whole molecule is about as wide as this picture. A starch chain is far longer than the picture, and its glucose units are drawn a little further apart than they are.',
                   other: 'Water molecules and solutes at their true sizes. Hydrogen bonds break and form all the time.' };
    function show(m) {
      if (m !== mode) { mode = m; t0 = t; NN = m === 'digestion' ? N - 70 : N; for (var n = 0; n < 40; n++) jostle(0); }
      /* with Reduce motion, the one still is a moment after three cuts, with maltose that has dissolved */
      if (m === 'digestion' && V.isStill && V.isStill()) { t0 = t - 3.1 * CUT; for (var s = 0; s < 40; s++) jostle(0); }
      api.say = SAY[m]; api.credit = m === 'digestion' ? CREDIT.digestion : CREDIT.other;
      if (ctx.caption) ctx.caption(); V.press(m); V.names(); V.paint();
    }
    var api = {
      el: V.el, start: function () { V.start(); show(mode); }, stop: V.stop,
      say: SAY.solution, credit: CREDIT.other,
      focus: function (part) { show(part && part !== 'solution' ? part : 'solution'); }
    };
    return api;
  });

  /* ======================================================================= Osmosis */
  Views.add('osmo', function (spec, ctx) {
    /* about two water molecules a second cross, so some are seen in every channel (29 Nov 2026); since 9 Dec 2026 about one in seven
       of them between the lipids, at six tenths of their pace, as in the osmosis film (Daniel: "some also diffuse through the
       partially permeable membrane") */
    var W = 560, H = 340, u = 26, same = false, foc = null, arrowA = .35, CH = Sim.channels(MF.lanes(H), 17, .03, 16, 1);
    function make(eq) {
      var nL = eq ? 44 : 60, nR = eq ? 44 : 28, sL = eq ? 10 : 3, sR = eq ? 10 : 15;
      return Sim.make({ seed: eq ? 17 : 21, w: W, h: H, hit: true,
        gate: { x: W / 2, hw: 2.5 * u, lane: CH.lane, pass: function (k, y, dir, q) { return k === 'water' ? CH.pass(y, dir, q) : 0; } },
        kinds: { water: { n: [nL, nR], speed: 84, through: 84, lipidPace: .6, keep: [nL, nR], r: 5.4 }, sucrose: { n: [sL, sR], speed: 22, r: 22, solid: true } } });
    }
    var sims = { a: make(false), b: make(true) };
    function cur() { return same ? sims.b : sims.a; }
    var scene = {
      W: W, H: H,
      tick: function (dt) { stepN(cur(), dt); },
      draw: function (c) {
        var s = cur();
        D.frame(c, 0, 0, W, H, 16, function () {
          /* a dilute solution is blue and a concentrated one brown, here as in every picture */
          if (same) D.ground(c, 0, 0, W, H, D.mixHex(C.dilute[0], C.conc[0], .5), D.mixHex(C.dilute[1], C.conc[1], .5));
          else { D.ground(c, 0, 0, W / 2, H, C.dilute[0], C.dilute[1]); D.ground(c, W / 2, 0, W / 2, H, C.conc[0], C.conc[1]); }
          D.bilayer(c, W / 2, 0, H, u);
          CH.lines.forEach(function (y) { D.channel(c, W / 2, y, u); });
          if (foc === 'ppm') { c.strokeStyle = 'rgba(255,240,190,.95)'; c.lineWidth = 2.4; D.rr(c, W / 2 - 2.6 * u, 3, 5.2 * u, H - 6, 12); c.stroke(); }
          molsBy(c, s, u, ['sucrose', 'water']);
          if (!same) {
            /* the arrow of the net movement is full while more have crossed that way, and faint while they are about equal; it fades, never pops */
            arrowA += ((s.crossed('water').net >= 1 ? 1 : .35) - arrowA) * .08;
            c.globalAlpha = arrowA; D.arrow(c, W / 2 - 110, 54, W / 2 + 112, 54, 16, NET, { head: 24, headW: 19 }); c.globalAlpha = 1;
          }
          else {
            D.arrow(c, W / 2 - 98, 38, W / 2 + 98, 38, 7, WHITE, { head: 15, headW: 11 });
            D.arrow(c, W / 2 + 98, 70, W / 2 - 98, 70, 7, WHITE, { head: 15, headW: 11 });
          }
        });
      },
      labels: function () {
        /* the water potential of each side is on the picture from the start; in a cell the two sides are the cell's */
        var cell = foc === 'cells', it = [{ id: 'ppm', text: 'partially permeable membrane', x: W / 2, y: H - 14, side: 'B' }];
        if (same) it.push(title('l', '', 'Equal water potential', 'same solution', 0, W / 2 - 2), title('r', '', 'Equal water potential', 'same solution', W / 2 + 2, W));
        else it.push(title('l', 'hi', 'Higher water potential', cell ? 'outside the cell' : 'dilute solution', 0, W / 2 - 2), title('r', 'lo', 'Lower water potential', cell ? 'cytoplasm' : 'concentrated solution', W / 2 + 2, W));
        return it;
      },
      read: function (pill) {
        var x = cur().crossed('water');
        pill('a', String(x.ab), 'ok'); pill('b', String(x.ba), 'ok');
        pill('n', same ? 'about zero' : x.ab + x.ba < 10 ? 'counting' : x.net > 0 ? '→ ' + many(x.net, 'molecule') : 'about zero so far', same ? 'ok' : 'warn');
      }
    };
    var V = MV({
      scene: scene, lines: [0, 1], sides: 'in', aria: 'A partially permeable membrane between two solutions that start with equal volumes. Water molecules cross in both directions, mostly through channel proteins and some between the lipids, more slowly; sucrose molecules cannot cross.',
      barLabel: 'The two solutions', buttons: [['diff', 'Dilute and concentrated'], ['same', 'The same solution on both sides']],
      read: [['a', 'Water crossing →'], ['b', 'Water crossing ←'], ['n', 'Net movement:']],
      key: { all: [['water', 'water molecule'], ['sucrose', 'sucrose molecule'], ['sucrose', 'solute molecule'], ['lipid', 'lipid of the membrane'], ['channel', 'channel protein for water'], ['net', 'net movement of water'], ['ways', 'crossing each way']],
             sets: [['water molecule', 'sucrose molecule', 'lipid of the membrane', 'channel protein for water', 'net movement of water'], ['water molecule', 'sucrose molecule', 'lipid of the membrane', 'channel protein for water', 'crossing each way']],
             /* in a real cell the dissolved substance is not sucrose, so there the key says what it stands for */
             now: function () { return ['water molecule', foc === 'cells' ? 'solute molecule' : 'sucrose molecule', 'lipid of the membrane', 'channel protein for water', same ? 'crossing each way' : 'net movement of water']; } },
      onButton: function (id) { same = id === 'same'; warm(); V.press(id); V.names(); V.paint(); }
    });
    function warm() { var q = cur(); if (V.isStill() && q.t < 8) { var n = 60 * 10; while (n-- > 0) q.step(); } }
    return {
      el: V.el, start: function () { V.start(); warm(); V.press(same ? 'same' : 'diff'); V.names(); V.paint(); }, stop: V.stop,
      say: 'Two solutions that start with equal volumes, with a partially permeable membrane between them',
      credit: 'Most water molecules cross through the channel proteins for water (blue), and some between the lipids of the membrane, more slowly. Only some of the water molecules are drawn: water fills all the space. True sizes beside each other.',
      focus: function (part) { foc = part || null; if (part === 'dilute' || part === 'wp' || part === 'def' || part === 'osm') { same = false; V.press('diff'); } V.names(); V.paint(); }
    };
  });

  /* ======================================================================= Dialysis tubing
     A tied bag in a beaker, firm or soft, and a close-up of its wall: water crosses, sucrose does not. */
  Views.add('tubing', function (spec, ctx) {
    /* the close-up shows what the bag does (Daniel, 25 Nov 2026: "make sure that the animation is in line with the close-up"):
       while the bag changes, more water molecules cross one way, counted, with the arrow of the net movement; once it has
       stopped changing, as many cross each way. One number drives both: Q, the net number of water molecules that have
       crossed in the close-up. The bag grows as Q grows, so the bag is never ahead of its water (29 Nov 2026, Daniel: "the
       dialysis tubing getting enlarged, but then ... there's still too many molecules in the beaker and not as many in the
       bag of water"). The close-up is closed: no molecule leaves it or enters it from the side, so the water molecules
       that leave the beaker are the ones that arrive in the bag, and the counts of the two sides show it. Many molecules cross: about
       six a second into the bag of sucrose solution while it swells, and about two out of it (Daniel, 29 Nov 2026, of a version with one a
       second: "everything is indicating with the arrow that water is moving, but there are barely any water molecules that are crossing").
       Each model is true to its end (Daniel, 28 Nov 2026: "the dialysis tubing gets empty ... but I still see a lot of water
       molecules on the left and not to the right ... make sure that the models are correct"):
       - sucrose solution in the bag: as water enters, the bag takes a larger share of the close-up (the wall of the tubing moves:
         the same sucrose molecules in more water: more dilute), but it never becomes pure water; the net movement stops only
         when the bag is firm and the stretched tubing presses on the solution (the pressure is drawn), and then as many water
         molecules leave the bag as enter it;
       - water in the bag: the water in the bag stays pure water, so it keeps the higher water potential: water goes on
         leaving until the bag is soft and almost empty. The bag's share of the close-up becomes smaller as it empties, so the
         water in it stays as crowded as pure water is (an examiner's point, 29 Nov 2026: in two equal halves the bag's count fell
         below the beaker's, which reads as water moving towards more water). Once almost empty, no arrow is drawn;
       - the same solution in both: as many cross each way from the start;
       - a model of a cell: the same solution in both, each part named as the part of a cell it represents. */
    var W = 560, H = 356, setup = 'in', full = .4, done = false, u = 16, cnt = { ab: 0, ba: 0 }, PRESS = '#FFFFFF';
    /* the net water that has crossed into the bag since the press, and the change of the bag that this makes */
    function net() { var x = sims[setup].crossed('water'); return (x.ab - cnt.ab) - (x.ba - cnt.ba); }
    /* true only where as many molecules cross each way: the same solution in both, or a bag of sucrose solution that is firm */
    function settled() { return !SET[setup].net || (setup === 'in' && done); }
    /* the bag's share of the close-up's width, at a fullness of the bag: the bag of sucrose solution takes in water, the bag of water
       loses it; the wall of the tubing stands at that share, so each side is as crowded as it was */
    function shareOf(k, full1) { return k === 'in' ? lerp(.3, .68, clamp((full1 - .4) / .6)) : k === 'out' ? Math.max(.16, .6 * full1 / .92) : .5; }
    /* the pressure of the stretched tubing, 0 to 1, drawn from the time it begins to act (a bag of sucrose solution 75 % of the way to full) */
    function press() { return setup === 'in' ? clamp((full - .85) / .13) : 0; }
    var B = { x: 26, y: 58, w: 292, h: 262 };
    var LX = 438, LY = 118, LR = 104;
    /* the tubing in the close-up: solid bars with pores between them, wider than a water molecule and narrower than sucrose */
    var PER = 15, BAR = 6.5, PORES = [];
    for (var py = 2; py < 2 * LR; py += PER) PORES.push(py + BAR + (PER - BAR) / 2);
    var PORE = Sim.channels(PORES, 4, 0, 11);
    var SET = {
      /* net: the way the water goes (+1 into the bag); move: the net number of molecules that makes the full change of the
         bag, from `from` to `to`. A bag of sucrose solution ends firm under its own pressure; a bag of water goes on emptying */
      in: { seed: 53, label: 'bag of sucrose solution, in water', nL: 104, nR: 16, sL: 0, sR: 8, liquid: ['rgba(120,200,240,.38)', 'rgba(60,150,210,.56)'], bag: null, from: .4, to: 1, net: 1, move: 58, half: 2.4 },
      out: { seed: 28, label: 'bag of water, in sucrose solution', nL: 22, nR: 90, sL: 8, sR: 0, liquid: ['rgba(240,200,120,.42)', 'rgba(205,148,66,.62)'], bag: ['rgba(190,226,246,.72)', 'rgba(150,204,236,.72)', 'rgba(104,166,208,.82)'], from: .92, to: .08, net: -1, move: 80, half: 2.4 },
      /* `same`: seed 115 (tools/shell-seeds.mjs, 9 Dec 2026, when sucrose became as big as it is drawn with its water): as many
         cross each way through the first seconds, as in the bag */
      same: { seed: 115, label: 'the same solution in both', nL: 56, nR: 56, sL: 6, sR: 6, liquid: ['rgba(240,200,120,.42)', 'rgba(205,148,66,.62)'], bag: null, from: .62, to: .62, net: 0, move: 1, half: 3.4 },
      bag: { seed: 2, label: 'a model of a cell', nL: 56, nR: 56, sL: 6, sR: 6, liquid: ['rgba(240,200,120,.42)', 'rgba(205,148,66,.62)'], bag: null, from: .62, to: .62, net: 0, move: 1, half: 3.4, model: true }
    };
    function make(k) {
      var f = SET[k];
      return Sim.make({ seed: f.seed, w: 2 * LR, h: 2 * LR, margin: 4, hit: true,
        gate: { x: 2 * LR * (1 - shareOf(k, SET[k].from)), hw: 7, lane: PORE.lane, pass: function (nm, y, dir, q) {
          if (nm !== 'water') return 0;
          /* a pore's open mouth is wider than a water molecule, which therefore hits the tubing's edge unless it meets the pore near its
             middle: a share of the mouth, `half`, lets a molecule in, and the rest of the wall, the drawn edge of the pore, turns it back */
          var l = PORE.lane(y), from = dir > 0 ? 0 : 1, a = f.half * (1 - .6 * Math.min(1, q.count('sucrose')[from] / 8));
          /* from a sucrose solution fewer molecules get in (its water potential is lower). Leaving the bag: the stretched tubing presses on
             the solution inside, from the time the bag is 75 % of the way, so more get out, until as many leave as enter */
          if (k === 'in' && from === 1) {
            var xb = (q.count('water')[1] - f.nR) / f.move;
            a += (f.half * 1.3 - a) * clamp((xb - .75) / .33);
            if (xb > 1) a = Math.min(4, a * (1 + 6 * (xb - 1)));
          }
          return l >= 0 && Math.abs(l - y) <= a && q.laneRoom(l, dir, 11) ? 1 : 0;
        } },
        kinds: { water: { n: [f.nL, f.nR], speed: 80, through: 50, r: 3.4 }, sucrose: { n: [f.sL, f.sR], speed: 16, r: 14, solid: true } } });
    }
    var sims = {};
    function build(k) { return make(k); }
    ['in', 'out', 'same', 'bag'].forEach(function (k) { sims[k] = build(k); });
    /* THE ONE MODEL VARIABLE: the bag's size follows the net crossings. A bag of sucrose solution that has grown to full
       stops there (the tubing presses back); a bag of water never stops losing water */
    function grow(dt) {
      var f = SET[setup]; if (!f.net || done) return;
      var want = lerp(f.from, f.to, clamp(net() * f.net / f.move));
      /* the bag never goes back: a moment in which a few more molecules happen to leave than enter is too small to see on it */
      var next = full + (want - full) * (1 - Math.exp(-dt / .7));
      full = f.net > 0 ? Math.max(full, next) : Math.min(full, next);
      if (setup === 'in' ? full > .985 : full < f.to + .02) { full = f.to; done = true; }
    }
    /* the middle of the bag's side (0) or of the beaker's (1) of the close-up, for its name */
    function sideX(k) { var w = wallAt(); return k ? Math.max(LX + 24, (w + LX + LR) / 2) : Math.min(LX - 24, (w + LX - LR) / 2); }
    /* how far down that name's line ends inside the circle, whatever its place */
    function sideY(k) { var dx = sideX(k) - LX; return LY + Math.min(LR * .78, Math.sqrt(Math.max(0, Math.pow(LR - 14, 2) - dx * dx))); }
    /* where the wall of the tubing stands in the close-up now */
    function wallAt() { return LX + LR - sims[setup].gate.x; }
    /* one moment of the model: the particles, the bag, and the wall of the tubing where the bag has brought it */
    function advance(dt) {
      var sm = sims[setup], rg = sm.ring = sm.ring || new Float32Array(sm.N);
      stepN(sm, dt); grow(dt); sm.moveWall(2 * LR * (1 - shareOf(setup, full)));
      for (var i = 0; i < sm.N; i++) rg[i] = sm.TR[i] ? 1 : Math.max(0, rg[i] - dt / .6);
    }
    /* the upper edge of the bag, and the middle of its contents, at a distance dx along it */
    function nearI(Pp, dx) { var n = Pp.top.length - 1; return Math.max(0, Math.min(n, Math.round((dx + 107) / 214 * n))); }
    function edgeAt(Pp, dx) { return Pp.top[nearI(Pp, dx)]; }
    function midAt(Pp, dx) { var i = nearI(Pp, dx); return (Pp.top[i][1] + Pp.bot[i][1]) / 2; }
    var scene = {
      W: W, H: H,
      tick: function (dt) { advance(dt); },
      draw: function (c) {
        var f = SET[setup];
        D.frame(c, 0, 0, W, H, 16, function () {
          D.ground(c, 0, 0, W, H, '#1C2F40', '#142430');
          /* the bench */
          var bg = c.createLinearGradient(0, H - 24, 0, H); bg.addColorStop(0, '#3A4B5B'); bg.addColorStop(1, '#2A3845');
          c.fillStyle = bg; c.fillRect(0, H - 26, W, 26);
          var grown = f.net ? clamp((full - f.from) / (f.to - f.from)) : 0;
          /* the same water: as the bag takes water in, the level in the beaker falls a little (and rises when the bag loses it) */
          var o = { x: B.x, y: B.y, w: B.w, h: B.h, level: .76 - .04 * grown * f.net, liquid0: f.liquid[0], liquid1: f.liquid[1], surface: f.liquid[0] };
          D.beaker(c, o);
          var bx = B.x + B.w / 2, by = B.y + B.h * .62;
          var fills = f.bag ? { fill0: f.bag[0], fill1: f.bag[1], fill2: f.bag[2] } : {};
          var P = D.bag(c, Object.assign({ x: bx, y: by, L: 214, r: 42, full: full }, fills));
          D.beakerGlass(c, o);
          /* the net movement of water through the wall of the bag (a bag of water never stops losing water) */
          var moving = !settled();
          if (f.net && moving && !done) {
            var dir = f.net;
            [-30, 14, 58].forEach(function (dx) {
              /* each arrow crosses the wall of the bag where the wall is now */
              var top = by + edgeAt(P, dx)[1], y0 = dir > 0 ? top - 34 : top + 5, y1 = dir > 0 ? top + 4 : top - 31;
              D.arrow(c, bx + dx, y0, bx + dx, y1, 7, NET, { head: 12, headW: 10 });
            });
            /* and through the underside: water comes in, or leaves, on every side of the bag */
            [-64, -8].forEach(function (dx) {
              var bot = by + P.bot[nearI(P, dx)][1], y0 = dir > 0 ? bot + 34 : bot - 5, y1 = dir > 0 ? bot - 4 : bot + 31;
              D.arrow(c, bx + dx, y0, bx + dx, y1, 7, NET, { head: 12, headW: 10 });
            });
          }
          /* the pressure of the stretched tubing on the solution inside: a force, drawn as flat-ended bars and never as an arrow, so that it
             is not read as a movement of water (an examiner, 29 Nov 2026) */
          if (press() > 0) {
            c.globalAlpha = press(); c.strokeStyle = PRESS; c.lineCap = 'butt';
            [-58, 4, 64].forEach(function (dx) {
              var i = nearI(P, dx), top = by + P.top[i][1], bot = by + P.bot[i][1];
              [[top, 1], [bot, -1]].forEach(function (q) {
                var y0 = q[0] + 3 * q[1], y1 = q[0] + 20 * q[1];
                c.lineWidth = 4; c.beginPath(); c.moveTo(bx + dx, y0); c.lineTo(bx + dx, y1); c.stroke();
                c.lineWidth = 4; c.beginPath(); c.moveTo(bx + dx - 8, y1); c.lineTo(bx + dx + 8, y1); c.stroke();
              });
            });
            c.globalAlpha = 1;
          }
          /* the close-up of the tubing's wall */
          c.save();
          /* the small ring stands on the wall of the bag, wherever the wall is now */
          var ringAt = edgeAt(P, 90), rx = bx + ringAt[0], ry = by + ringAt[1];
          c.beginPath(); c.moveTo(rx, ry); c.lineTo(LX - LR * .72, LY + LR * .69); c.lineWidth = 1.4; c.strokeStyle = 'rgba(232,242,250,.7)'; c.stroke();
          c.beginPath(); c.arc(rx, ry, 7, 0, TAU); c.stroke();
          c.beginPath(); c.arc(LX, LY, LR, 0, TAU); c.save(); c.clip();
          /* the line leaves the right side of the bag, so the close-up has the bag on its left and the beaker on its right */
          var bagDil = setup === 'out', beakDil = setup === 'in', wx = wallAt();
          D.ground(c, LX - LR, LY - LR, wx - LX + LR, 2 * LR, bagDil ? C.dilute[0] : C.conc[0], bagDil ? C.dilute[1] : C.conc[1]);
          D.ground(c, wx, LY - LR, LX + LR - wx, 2 * LR, beakDil ? C.dilute[0] : C.conc[0], beakDil ? C.dilute[1] : C.conc[1]);
          c.fillStyle = 'rgba(230,222,200,.9)';
          for (var i = 2; i < 2 * LR; i += PER) { c.fillRect(wx - 7, LY - LR + i, 14, BAR); }
          var sm = sims[setup];
          ['sucrose', 'water'].forEach(function (nm) {
            var kk = sm.kindIx(nm);
            for (var q = 0; q < sm.N; q++) if (sm.K[q] === kk) D.mol(c, nm, LX + LR - sm.X[q], LY - LR + sm.Y[q], sm.A[q], u, null, null, false, null, nm === 'sucrose' ? D.clock(sm, q, false) : null);
          });
          /* each water molecule passing through a pore is ringed, so the crossings can be seen and compared; its ring fades as it goes on */
          c.strokeStyle = 'rgb(255,240,190)'; c.lineWidth = 1.5;
          for (var qq = 0; qq < sm.N; qq++) {
            var rk = sm.TR[qq] ? 1 : sm.ring ? sm.ring[qq] : 0; if (rk <= 0) continue;
            c.globalAlpha = .95 * rk; c.beginPath(); c.arc(LX + LR - sm.X[qq], LY - LR + sm.Y[qq], 6.5, 0, TAU); c.stroke();
          }
          c.globalAlpha = 1;
          /* the net movement through the tubing, the same way as on the bag; once a firm bag has stopped, equal crossings each way; the
             arrow of a bag of water that is almost empty has ended, with nothing in its place */
          var yA = LY - LR * .6, ax = Math.max(LX - 24, Math.min(LX + 24, wx));
          if (!settled() && f.net && !done) {
            if (f.net > 0) D.arrow(c, ax + 52, yA, ax - 52, yA, 6, NET, { head: 13, headW: 11 });
            else D.arrow(c, ax - 52, yA, ax + 52, yA, 6, NET, { head: 13, headW: 11 });
          } else if (settled()) {
            D.arrow(c, ax - 46, yA - 9, ax + 46, yA - 9, 5, WHITE, { head: 11, headW: 8 });
            D.arrow(c, ax + 46, yA + 9, ax - 46, yA + 9, 5, WHITE, { head: 11, headW: 8 });
          }
          c.restore();
          c.beginPath(); c.arc(LX, LY, LR, 0, TAU); c.strokeStyle = 'rgba(232,242,250,.92)'; c.lineWidth = 2.5; c.stroke();
          c.restore();
        });
      },
      labels: function () {
        var bx = B.x + B.w / 2, by = B.y + B.h * .62;
        var inside = setup === 'in' ? 'sucrose solution' : setup === 'out' ? 'water' : 'sucrose solution', around = setup === 'in' ? 'water' : 'sucrose solution';
        /* which of the two has the higher water potential, while there is a net movement of water */
        var moves = SET[setup].net && !settled() && !done, higher = setup === 'out';          /* higher: inside the bag */
        function wpOf(bag) { return moves ? ': ' + (bag === higher ? 'higher' : 'lower') + ' water potential' : ''; }
        function tone(bag) { return moves ? 'lb--chip lb--' + (bag === higher ? 'hi' : 'lo') : ''; }
        var Pn = D.bagPath({ L: 214, r: 42, full: full }), e = edgeAt(Pn, -64), m = midAt(Pn, 16);
        /* a model of a cell: each part named as the part of a cell it represents */
        if (SET[setup].model) {
          var pore = PORES.reduce(function (a, b) { return Math.abs(b - LR * 1.5) < Math.abs(a - LR * 1.5) ? b : a; }), wx0 = wallAt();
          return [{ id: 'tub', text: 'dialysis tubing: represents the cell membrane', x: bx - 64, y: by + e[1], side: 'T' },
                  { id: 'gap', text: 'close-up of the tubing', x: LX, y: LY - LR + 4, side: 'T' },
                  { id: 'knot', text: 'tied at both ends', x: bx - 110, y: by + Pn.sag(0), side: 'B' },
                  { id: 'pore', text: 'pore: water passes, sucrose does not', x: wx0, y: LY - LR + pore, side: 'B' },
                  { id: 'lb', text: 'bag', x: sideX(0), y: sideY(0), side: 'B' },
                  { id: 'lo', text: 'beaker', x: sideX(1), y: sideY(1), side: 'B' }];
        }
        return [{ id: 'tub', text: 'dialysis tubing', x: bx - 64, y: by + e[1], side: 'T' },
                { id: 'gap', text: 'close-up of the tubing', x: LX, y: LY - LR + 4, side: 'T' },
                { id: 'in', text: inside + wpOf(true), x: bx + 34, y: by + m, side: 'B', cls: tone(true) },
                { id: 'ar', text: around + wpOf(false), x: B.x + 36, y: B.y + B.h - 22, side: 'B', cls: tone(false) },
                { id: 'lb', text: 'bag', x: sideX(0), y: sideY(0), side: 'B' },
                { id: 'lo', text: 'beaker', x: sideX(1), y: sideY(1), side: 'B' }];
      },
      read: function (pill) {
        /* the sim's left side is the beaker (the close-up shows it on the right): a crossing to its right is into the bag */
        var x = sims[setup].crossed('water');
        pill('i', String(x.ab - cnt.ab), 'ok'); pill('o', String(x.ba - cnt.ba), 'ok');
        var nq = net(), nn = Math.abs(nq);
        pill('w', SET[setup].net === 0 || done ? 'about zero now' : nn === 0 ? '0 so far' : nn + (nq > 0 ? ' into' : ' out of') + ' the bag so far', SET[setup].net === 0 || done ? 'ok' : 'warn');
        var fb = !SET[setup].net ? ['not changing', 'ok'] : setup === 'in' ? (done ? ['firm, no net movement', 'ok'] : full < .8 ? ['swelling', 'warn'] : ['swelling, becoming firm', 'warn'])
          : done ? ['soft, almost empty', 'bad'] : full > .8 ? ['full, losing water', 'warn'] : full < .2 ? ['soft, still losing water', 'bad'] : ['becoming smaller', 'warn'];
        pill('b', fb[0], fb[1]);
      }
    };
    var V = MV({
      scene: scene, liveNames: true, aria: 'A tied bag of dialysis tubing in a beaker. In water a bag of sucrose solution swells and becomes firm; a bag of water in sucrose solution becomes soft.',
      barLabel: 'What is in the bag and the beaker', buttons: [['in', 'Sucrose solution in the bag'], ['out', 'Water in the bag'], ['same', 'The same solution in both']],
      read: [['i', 'Into the bag:'], ['o', 'Out of the bag:'], ['w', 'Net movement:'], ['b', 'The bag:']],
      /* in this order the key keeps to two rows in the smallest laptop window, the tubing's pressure included */
      key: { all: [['water', 'water molecule'], ['sucrose', 'sucrose molecule'], ['ways', 'crossing each way'], ['net', 'net movement of water'], ['crossing', 'water molecule crossing the tubing'], ['pressbar', 'pressure of the stretched tubing (a force)']],
             sets: [['water molecule', 'sucrose molecule', 'water molecule crossing the tubing', 'net movement of water'], ['water molecule', 'sucrose molecule', 'water molecule crossing the tubing', 'crossing each way', 'pressure of the stretched tubing (a force)']],
             now: function () {
               var a = ['water molecule', 'sucrose molecule', 'water molecule crossing the tubing'].concat(settled() ? 'crossing each way' : done ? [] : 'net movement of water');
               return press() > .1 ? a.concat('pressure of the stretched tubing (a force)') : a;
             } },
      onButton: function (id) { ctx.pick(id, { stay: true }); }
    });
    function show(k, restart) {
      setup = k; V.press(k);
      if (restart !== false) { full = SET[k].from; done = false; if (SET[k].net) sims[k] = build(k); }
      /* the counts start again at each press; a molecule already in a pore finishes its crossing: it counts for the time before
         this press */
      var sm = sims[k], x = sm.crossed('water'), wi = sm.kindIx('water'), tAB = 0, tBA = 0;
      for (var q = 0; q < sm.N; q++) if (sm.K[q] === wi && sm.TR[q]) { if (sm.TR[q] > 0) tAB++; else tBA++; }
      cnt.ab = x.ab + tAB; cnt.ba = x.ba + tBA;
      /* with Reduce motion, the end of each model: the bag of sucrose solution firm, the bag of water almost empty */
      if (V.isStill()) for (var g = 0; g < 60 * 45 && SET[k].net && !(k === 'in' ? done : full < .2); g++) advance(DT);
      V.names(); V.paint();
    }
    return {
      el: V.el, start: function () { V.start(); show(setup, false); }, stop: V.stop,
      say: 'A bag of dialysis tubing, tied at both ends, represents a cell',
      credit: 'Drawn for this lab. In the close-up, water and sucrose molecules are at their true sizes beside each other, the pores are drawn smaller than they really are, and only some of the water molecules are drawn.',
      focus: function (part) { if (SET[part]) show(part); }
    };
  });

  /* ======================================================================= A plant cell and an animal cell */
  Views.add('twocells', function (spec, ctx) {
    var W = 560, H = 330, liquid = 'water', k = 0, foc = null, lastMitos = [], cytI = -1;   /* k: 0 at rest → 1 at the end of the change */
    var P = { x: 136, y: 168, a: 112, b: 104, wall: 8, seed: 3, mitos: 3 }, A = { x: 420, y: 168, r: 84, seed: 2 };
    function plantWater() { return liquid === 'water' ? lerp(.72, 1, k) : lerp(.72, .14, k); }
    function animal() {
      if (liquid === 'water') { var sw = 1 + .32 * clamp(k / .82), br = clamp((k - .82) / .18); return { swell: sw, burst: br }; }
      return { swell: 1 - .3 * k, burst: 0 };
    }
    var scene = {
      W: W, H: H,
      tick: function (dt) { if (k < 1) k = Math.min(1, k + dt / 6); },
      draw: function (c) {
        var wet = liquid === 'water', w = plantWater();
        D.frame(c, 0, 0, W, H, 16, function () {
          D.ground(c, 0, 0, W, H, wet ? C.dilute[0] : C.conc[0], wet ? C.dilute[1] : C.conc[1]);
          var G = D.plantCell(c, Object.assign({ water: w, sap: clamp((1 - w) * 1.05) }, P)); lastMitos = G.mitos;
          if (G.pl > .001) {
            c.save(); D.polyPath(c, G.inner); c.clip();
            c.beginPath();
            G.inner.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); c.closePath();
            G.mem.slice().reverse().forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); c.closePath();
            var sg = c.createLinearGradient(0, 0, 0, H); sg.addColorStop(0, wet ? C.dilute[0] : C.conc[0]); sg.addColorStop(1, wet ? C.dilute[1] : C.conc[1]);
            c.fillStyle = sg; c.fill('evenodd'); c.restore();
            D.polyPath(c, G.mem); c.strokeStyle = C.memb; c.lineWidth = 1.5; c.stroke();
          }
          /* turgor pressure: the vacuole presses the cytoplasm and the cell membrane on the wall, which stretches a little */
          var tp = wet ? clamp((w - .9) / .08) : 0;
          if (tp > 0) {
            c.globalAlpha = tp;
            [[-1, 0], [1, 0], [0, -1], [0, 1], [-.72, -.72], [.72, -.72], [-.72, .72], [.72, .72]].forEach(function (q) {
              D.arrow(c, P.x + q[0] * P.a * .42, P.y + q[1] * P.b * .42, P.x + q[0] * (G.ao - 14), P.y + q[1] * (G.bo - 14), 6, '#B7193F', { head: 11, headW: 8, halo: 'rgba(255,255,255,.75)' });
            });
            c.globalAlpha = 1;
          }
          var a = animal();
          D.animalCell(c, Object.assign({}, A, a));
          /* arrows while the water is moving */
          if (k < 1) {
            var into = wet;
            var ar = A.r * a.swell;
            [[P.x - P.a - 20, P.y, P.x - P.a + 2, P.y], [P.x + P.a + 20, P.y, P.x + P.a - 2, P.y], [P.x, P.y - P.b - 20, P.x, P.y - P.b + 2], [P.x, P.y + P.b + 20, P.x, P.y + P.b - 2],
             [A.x - ar - 20, A.y, A.x - ar + 2, A.y], [A.x + ar + 20, A.y, A.x + ar - 2, A.y], [A.x, A.y - ar - 20, A.x, A.y - ar + 2], [A.x, A.y + ar + 20, A.x, A.y + ar - 2]].forEach(function (q) {
              if (into) D.arrow(c, q[0], q[1], q[2], q[3], 8, NET, { head: 13, headW: 11 }); else D.arrow(c, q[2], q[3], q[0], q[1], 8, NET, { head: 13, headW: 11 });
            });
          }
        });
      },
      labels: function () {
        var a = animal(), G = D.plantGeom(Object.assign({ water: plantWater() }, P));
        /* each part of the plant cell is named on the part itself, wherever it is now (Daniel, 25 Nov 2026: "the yellow bit is
           not the cytoplasm ... the pink thing is the vacuole ... that's not well labeled") */
        var near = function (pts, xw, up) { var b = null; pts.forEach(function (p) { if ((up ? p[1] < P.y : p[1] > P.y) && (!b || Math.abs(p[0] - xw) < Math.abs(b[0] - xw))) b = p; }); return b; };
        /* the two cells' titles are headings over their cells; the plant cell's membrane is named at its top right corner,
           the outside solution in the space at the top left, beside the nucleus; from below, the wall at its lower left
           corner, the vacuole left of the middle and the cytoplasm at the lower right, clear of the mitochondria (27 Nov
           2026: in a short window four names over the plant cell could not all stand over their own lines, and the
           cytoplasm's line ended on a mitochondrion) */
        var it = [{ id: 'p', text: 'plant cell', x: P.x, y: 6, side: 'T', head: true }], wet = liquid === 'water';
        /* the liquid outside, and while water moves which water potential is higher: the plant cell's vacuole has its title too.
           Once the water has stopped moving, the title only names the liquid */
        if (k < 1) it.push(title('out', wet ? 'hi' : 'lo', 'Outside the cells: ' + (wet ? 'higher' : 'lower') + ' water potential', wet ? 'pure water' : 'concentrated solution', 0, W));
        else it.push(title('out', '', 'Outside the cells: ' + (wet ? 'pure water' : 'concentrated solution'), '', 0, W));
        if (k < 1 && plantWater() < .88) {
          /* in the vacuole's widest band between three tenths and seven tenths of its height: its edge bends round the nucleus, and
             a flaccid cell's sagging wall narrows its middle (at a fixed 42 % its name shrank to 11.7 px in a laptop window: check T) */
          var ys = G.vac.map(function (p) { return p[1]; }), vy0 = Math.min.apply(null, ys), vy1 = Math.max.apply(null, ys), sy = vy0, room = [0, 0];
          for (var f = .3; f < .701; f += .05) { var yy = lerp(vy0, vy1, f), rw = D.across(G.vac, yy, 14); if (rw[1] - rw[0] > room[1] - room[0]) { room = rw; sy = yy; } }
          it.push(spot('sap', wet ? 'lo' : 'hi', (wet ? 'Lower' : 'Higher') + ' water potential', (room[0] + room[1]) / 2, sy, room[1] - room[0]));
        }
        /* the cytoplasm: of the places on its lower right, the one whose line, straight down to its name, passes furthest
           from every mitochondrion (they move as the cell changes); the line moves only when another place is clearly better */
        var n = G.mem.length, mid = function (i) { return [(G.mem[i][0] + G.vac[i][0]) / 2, (G.mem[i][1] + G.vac[i][1]) / 2]; };
        var clear = function (i) { var q = mid(i), m = 1e9; lastMitos.forEach(function (o) { m = Math.min(m, o[1] > q[1] - 12 ? Math.abs(o[0] - q[0]) : Math.hypot(o[0] - q[0], o[1] - q[1])); }); return m; };
        var ci = -1, cs = -1;
        for (var i = Math.round(n / 24); i <= Math.round(n / 4); i++) if (mid(i)[0] >= P.x + 35) { var v = clear(i); if (v > cs) { cs = v; ci = i; } }
        if (ci < 0) ci = Math.round(n / 12);
        if (cytI >= 0 && cytI < n && mid(cytI)[0] >= P.x + 35 && clear(cytI) > cs - 3) ci = cytI;
        cytI = ci;
        var pm = near(G.mem, P.x + 85, true), pc = G.mem[ci], pcv = G.vac[ci], pw = near(G.outer, P.x - 100, false);
        it.push({ id: 'pm', text: 'cell membrane', x: pm[0], y: pm[1], side: 'T' });
        it.push({ id: 'pv', text: 'vacuole', x: P.x - 20, y: P.y + 22, side: 'B' });
        it.push({ id: 'pc', text: 'cytoplasm', x: (pc[0] + pcv[0]) / 2, y: (pc[1] + pcv[1]) / 2, side: 'B' });
        it.push({ id: 'pn', text: 'nucleus', x: G.nuc.x, y: G.nuc.y - G.nuc.r * .6, side: 'T' });
        it.push({ id: 'pw', text: 'cell wall', x: pw[0], y: pw[1] - 3, side: 'B' });
        /* when the cell membrane has left the wall, the outside solution in the space between them */
        if (G.pl > .25) { var gi = near(G.inner, P.x - 90, true), gm = near(G.mem, P.x - 90, true); it.push({ id: 'ps', text: 'outside solution', x: gi[0], y: (gi[1] + gm[1]) / 2, side: 'T' }); }
        /* the caption says that only one has a cell wall: a name too long for its band is cut, and "cell wall" alone would be false */
        if (a.burst < .5) { it.push({ id: 'a', text: 'animal cell', x: A.x, y: 6, side: 'T', head: true }); it.push({ id: 'am', text: 'cell membrane', x: A.x + 20, y: A.y + A.r * a.swell * .92, side: 'B' }); }
        else it.push({ id: 'a', text: 'the animal cell has burst', x: A.x, y: 6, side: 'T', head: true });
        return it;
      },
      read: function (pill) {
        var wet = liquid === 'water', a = animal(), w = plantWater();
        pill('s', wet ? 'pure water' : 'concentrated solution', wet ? 'ok' : 'warn');
        pill('p', w >= .92 ? 'turgid' : w >= .55 ? (wet ? 'gaining water' : 'flaccid') : 'plasmolysed', w >= .92 ? 'ok' : w >= .55 ? 'warn' : 'bad');
        pill('a', a.burst > .5 ? 'burst' : wet ? 'swelling' : a.swell < .86 ? 'shrunken' : 'shrinking', a.burst > .5 ? 'bad' : 'warn');
      }
    };
    var V = MV({
      scene: scene, liveNames: true, heads: true, lines: [2, 1], sides: 'line', aria: 'A plant cell and an animal cell in the same liquid. In pure water the plant cell becomes turgid and the animal cell swells and bursts; in a concentrated solution the plant cell is plasmolysed and the animal cell shrinks.',
      barLabel: 'The liquid', buttons: [['water', 'In pure water'], ['conc', 'In a concentrated solution']],
      read: [['s', 'Liquid:'], ['p', 'Plant cell:'], ['a', 'Animal cell:']],
      key: { all: [['net', 'net movement of water'], ['press', 'turgor pressure']], sets: [['net movement of water', 'turgor pressure']],
             now: function () { var out = k < 1 ? ['net movement of water'] : []; if (liquid === 'water' && plantWater() > .9) out.push('turgor pressure'); return out; } },
      onButton: function (id) { set(id); }
    });
    function set(id) { liquid = id; k = V.isStill() ? 1 : 0; V.press(id); V.names(); V.paint(); }
    return {
      el: V.el, start: function () { V.start(); V.press(liquid); if (V.isStill()) k = 1; V.names(); }, stop: V.stop,
      say: 'The same liquid, two kinds of cell: only one has a cell wall',
      credit: 'Cells drawn for this lab.',
      focus: function (part) { foc = part; if (part === 'animal') set('water'); else if (part === 'root') set('water'); else if (part === 'blood') set('conc'); }
    };
  });

  /* ======================================================================= Active transport */
  function carrierScene(o) {
    var W = 560, H = 340, u = 26, cx = W / 2, cy = H / 2, E = { x: W + 120, y: H + 96, r: 300 }, T = 0, cycle = 6, moved = 0, on = true, ph = 0;
    var sim = Sim.make({ seed: 9, w: W, h: H, hit: true,
      gate: { x: W / 2, hw: 2.5 * u, pass: function () { return 0; } },
      kinds: { water: { n: [12, 12], speed: 46, r: 4.5 }, nitrate: { n: [4, 15], speed: 34, r: 17 } } });
    var clear = MF.keepClear(cx, cy, u, E);
    sim.onMove = function (s) { s.ghosts = []; clear(s); var q = ionAt(ph); if (q[0] > -10 && q[0] < W + 10) MF.pushAside(s, q[0], q[1], 7.5); };
    sim.onMove.shapes = clear.shapes;
    /* cause, then effect: the energy reaches the carrier, and then the carrier changes shape */
    function shape(p) { return ease(seg(p, .37, .52)) * (1 - ease(seg(p, .78, .96))); }
    function ionAt(p) {
      var ax = cx - 170, ay = cy + 8;
      if (p < .28) { var k = seg(p, .04, .28); return [lerp(ax, cx - 2, k), lerp(ay, cy, k)]; }
      if (p < .55) return [cx - 2 + 4 * ease(seg(p, .37, .52)), cy];
      /* released: it leaves in a straight line, as a particle that has hit nothing, and passes out of the picture */
      var q = seg(p, .55, .78), o = Math.max(0, p - .78) * 520;
      return [lerp(cx + 2, cx + 168, q) + o, lerp(cy, cy - 34, q) - .2 * o];
    }
    return {
      W: W, H: H,
      setOn: function (v) { on = v; },
      isOn: function () { return on; },
      tick: function (dt) {
        stepN(sim, dt);
        var was = ph;
        /* with no energy the carrier waits, with its pocket facing the low side and the ion inside it */
        if (on) { T += dt; ph = (T % cycle) / cycle; }
        else if (ph > .3) {
          /* it finishes the turn it had begun, and stops at the pocket with the next ion */
          T += dt; ph = (T % cycle) / cycle; if (ph < was) { T = Math.floor(T / cycle) * cycle; ph = 0; }
        } else if (ph < .28) { T = Math.min(Math.floor(T / cycle) * cycle + .28 * cycle, T + dt); ph = (T % cycle) / cycle; }
        /* an ion counts when the carrier has let it go on the other side */
        if (was < .62 && ph >= .62) moved++;
      },
      draw: function (c) {
        var p = ph;
        D.frame(c, 0, 0, W, H, 16, function () {
          D.ground(c, 0, 0, W / 2, H, C.water0, C.water1);
          D.ground(c, W / 2, 0, W / 2, H, C.cytoDark[0], C.cytoDark[1]);
          var active = on ? seg(p, .2, .3) * (1 - seg(p, .46, .56)) : 0;
          if (!on) { c.save(); c.globalAlpha = .38; }
          D.mitoEdge(c, E, active);
          if (!on) c.restore();
          D.bilayer(c, W / 2, 0, H, u);
          if (on) {
            var e = seg(p, .22, .36);
            if (e > 0 && e < 1) {
              var ex = lerp(430, cx + 20, ease(e)), ey = lerp(270, cy + 14, ease(e));
              c.save(); c.globalCompositeOperation = 'lighter';
              var rg = c.createRadialGradient(ex, ey, 1, ex, ey, 22); rg.addColorStop(0, 'rgba(255,240,170,1)'); rg.addColorStop(.35, 'rgba(255,226,120,.7)'); rg.addColorStop(1, 'rgba(255,226,120,0)');
              c.fillStyle = rg; c.beginPath(); c.arc(ex, ey, 22, 0, TAU); c.fill(); c.restore();
            }
          }
          D.carrier(c, cx, cy, u, shape(p), on ? seg(p, .36, .42) * (1 - seg(p, .52, .6)) : 0);
          MF.faintWater(c, sim, u); molsBy(c, sim, u, ['nitrate'], .4);
          /* the next ion comes into the picture (it appears on the left, as the one it joins), and the last one has left it */
          var q = ionAt(p), vis = seg(p, 0, .04);
          c.globalAlpha = vis;
          D.mol(c, 'nitrate', q[0], q[1], T * .6, u, null, null, true);
          c.strokeStyle = 'rgba(255,245,200,.95)'; c.lineWidth = 1.6; c.beginPath(); c.arc(q[0], q[1], 15, 0, TAU); c.stroke();
          c.globalAlpha = 1;
        });
      },
      labels: function () {
        return [title('lo', 'lo', 'Lower concentration', 'of nitrate ions, outside the cell', 0, W / 2 - 2), title('hi', 'hi', 'Higher concentration', 'of nitrate ions, inside the cell', W / 2 + 2, W),
                { id: 'mem', text: 'cell membrane', x: cx - 44, y: H - 16, side: 'B' }, { id: 'car', text: 'protein carrier', x: cx + 34, y: cy + 54, side: 'B' },
                { id: 'mi', text: 'mitochondrion', x: 470, y: 296, side: 'B' }];
      },
      read: function (pill) {
        pill('m', moved + (moved === 1 ? ' ion' : ' ions'), 'ok');
        pill('r', on ? 'on' : 'stopped', on ? 'ok' : 'bad');
        pill('c', on ? 'moving ions' : 'stopped: no energy', on ? 'ok' : 'bad');
      }
    };
  }
  Views.add('carrierv', function (spec, ctx) {
    var scene = carrierScene();
    var V = MV({
      scene: scene, lines: [0, 1], sides: 'in', aria: 'A protein carrier in a cell membrane moves nitrate ions from the side of lower concentration to the side of higher concentration, using energy from a mitochondrion.',
      barLabel: 'Respiration', buttons: [['on', 'Respiration on'], ['off', 'Stop respiration']],
      read: [['m', 'Moved against the gradient:'], ['r', 'Respiration:'], ['c', 'Carrier:']],
      key: { all: [['nitrate', 'nitrate ion'], ['water', 'water molecule'], ['energy', 'energy from respiration']], sets: [['nitrate ion', 'water molecule', 'energy from respiration']],
             now: function () { return scene.isOn() ? ['nitrate ion', 'water molecule', 'energy from respiration'] : ['nitrate ion', 'water molecule']; } },
      onButton: function (id) { scene.setOn(id === 'on'); V.press(id); V.names(); V.paint(); if (id === 'off') ctx.pick('energy', { stay: true }); }
    });
    var warmed = false;
    function warm() { if (V.isStill() && !warmed) { warmed = true; var a = 60 * 15; while (a-- > 0) scene.tick(1 / 60); } }
    return {
      el: V.el, start: function () { V.start(); warm(); V.press(scene.isOn() ? 'on' : 'off'); V.names(); V.paint(); }, stop: V.stop,
      say: 'One protein carrier in the cell membrane, moving ions against the gradient',
      credit: 'Carrier, ions, water and membrane at their true sizes beside each other. Only some of the water molecules are drawn, and the mitochondrion is drawn much too small beside the membrane.',
      focus: function (part) { if (part === 'def' || part === 'against' || part === 'carrier') { scene.setOn(true); V.press('on'); V.names(); } }
    };
  });

  /* ======================================================================= Root hairs and ions
     Two things at one membrane, one press each (Daniel, 1 Dec 2026: "it's okay to show first that mineral ions are moved into the
     cell, not just nitrate ... and then that's what is actually causing osmosis"): the mineral ions by active transport, then the
     water by osmosis. Both go on all the time; each button shows one of them clearly. The scene is js/mem-root.js. */
  Views.add('roothair', function (spec, ctx) {
    var Root = global.MemRoot, W = Root.W, H = Root.H, mode = 'ions', k = 0, t = 0, foc = null, netA = 0, base = { ab: 0, ba: 0 }, seen = 0;
    var R = Root.make({ seed: 8, inside: [6, 6], soil: 1, water: [46, 24] });
    function crossed() { var x = R.sim.crossed('water'); return [x.ab - base.ab, x.ba - base.ba]; }
    function towards(v, aim, step) { return aim > v ? Math.min(aim, v + step) : Math.max(aim, v - step); }
    var scene = {
      W: W, H: H,
      tick: function (dt) {
        t += dt;
        k = towards(k, mode === 'water' ? 1 : 0, dt / .9); R.st.wet = towards(R.st.wet, mode === 'wet' ? 1 : 0, dt / 1.4); R.st.water = k > .02 || mode === 'water';
        stepN(R.sim, dt);
        var x = crossed(); netA = towards(netA, mode === 'water' && x[0] - x[1] >= 3 ? 1 : 0, dt / .8);
        /* the ions first; once they have been watched for a while, the second button asks to be pressed, until it has been */
        if (seen >= 0 && mode === 'ions' && foc !== 'hair') { seen += dt; V.button('water').classList.toggle('is-next', seen > 8 && document.documentElement.getAttribute('data-lab-tab') !== 'do'); }
      },
      draw: function (c) {
        /* the card about the root hair shows the whole cell in the soil, as the film of station 2 does, so its shape is seen */
        if (foc === 'hair') { D.frame(c, 0, 0, W, H, 16, function () { D.ground(c, 0, 0, W, H, '#20303A', '#16222C'); MF.soil(c); MF.rootHairCell(c); }); return; }
        R.draw(c, t, { water: k, gas: 1, glow: 1, energy: 1, rings: k, arrows: [1 - k, netA], thin: R.st.wet });
      },
      labels: function () {
        if (foc === 'hair') return [{ id: 'film', text: 'soil water', x: 130, y: 156, side: 'T' }, { id: 'hair', text: 'root hair', x: 240, y: 162, side: 'T' },
          { id: 'cell', text: 'root hair cell', x: 448, y: 96, side: 'T' }, { id: 'air', text: 'air space', x: 34, y: 262, side: 'B' },
          { id: 'nuc', text: 'nucleus', x: 368, y: 214, side: 'B' }, { id: 'vac', text: 'vacuole', x: 470, y: 200, side: 'B' }];
        return Root.names({ wet: mode === 'wet', gas: true }).concat(Root.sides(mode));
      },
      read: function (pill) {
        var wet = mode === 'wet', x = crossed();
        if (mode === 'water') {
          pill('o', String(x[0]), 'ok', 'Water into the cell:'); pill('r', String(x[1]), 'ok', 'Out of the cell:');
          pill('i', x[0] + x[1] < 8 ? 'counting' : x[0] > x[1] ? (x[0] - x[1]) + ' into the cell' : 'about zero so far', 'warn', 'Net movement:');
          return;
        }
        pill('o', wet ? 'very little' : 'plenty', wet ? 'bad' : 'ok', 'Oxygen in the soil:');
        pill('r', wet ? 'much slower' : 'fast', wet ? 'bad' : 'ok', 'Respiration:');
        pill('i', wet ? 'few ions' : 'many ions', wet ? 'bad' : 'ok', 'Ions absorbed:');
      }
    };
    function words(list) { return list.map(function (q) { return q[1]; }); }
    var OX = ['oxygen', 'oxygen molecule'], MOVE = ['against', 'active transport of ions'], NETW = ['net', 'net movement of water'];
    var SETS = { ions: words(Root.KINDS.concat([Root.ENERGY, MOVE])), water: words([Root.ALL].concat(Root.WATER, [Root.ENERGY, NETW])), wet: words([Root.ALL, OX, Root.ENERGY, MOVE]) };
    var V = MV({
      scene: scene, lines: [1, 1], sides: 'over', aria: 'The edge of a root hair cell in the soil. Protein carriers move nitrate, magnesium, potassium and phosphate ions from the soil water into the cell, using energy that mitochondria release. Water crosses the cell membrane in both directions, through channel proteins and between the lipids, and more enters the cell than leaves it.',
      barLabel: 'What to show', buttons: [['ions', '1 · Mineral ions enter'], ['water', '2 · Water enters'], ['wet', 'Waterlogged soil']],
      read: [['o', 'Oxygen in the soil:'], ['r', 'Respiration:'], ['i', 'Ions absorbed:']],
      key: { all: Root.KINDS.concat([Root.ALL, OX], Root.WATER, [Root.ENERGY, MOVE, NETW]), sets: [SETS.ions, SETS.water, SETS.wet],
             now: function () { return foc === 'hair' ? [] : mode === 'water' && netA < .02 ? SETS.water.slice(0, -1) : SETS[mode]; } },
      onButton: function (id) { set(id); if (id === 'wet') ctx.pick('oxygen', { stay: true }); }
    });
    var SAY = { ions: 'Active transport: protein carriers move mineral ions into the cell', water: 'Osmosis: the ions lower the water potential in the cell, so water enters', wet: 'Waterlogged soil: water fills the air spaces', hair: 'A root hair cell in the soil: the root hair gives a large surface area' };
    var EDGE = 'Drawn for this lab. Only some of the ions, water molecules and proteins are drawn. They and the mitochondria are drawn much larger than they really are beside the cell, and the cell wall much thinner. The real difference in the number of water molecules is far smaller.';
    function set(m) {
      if (m === 'water') { var x = R.sim.crossed('water'); base = { ab: x.ab, ba: x.ba }; netA = 0; seen = -1; V.button('water').classList.remove('is-next'); }
      mode = m;
      /* with Reduce motion nothing moves, so the press shows at once what the moving picture reaches */
      if (V.isStill()) { k = m === 'water' ? 1 : 0; R.st.wet = m === 'wet' ? 1 : 0; R.st.water = m === 'water'; for (var n = 0; n < 60 * 10; n++) R.sim.step(); var y = crossed(); netA = m === 'water' && y[0] > y[1] ? 1 : 0; }
      api.say = SAY[foc === 'hair' ? 'hair' : m]; api.credit = foc === 'hair' ? 'Drawn for this lab.' : EDGE;
      if (ctx.caption) ctx.caption(); V.press(m); V.names(); V.paint();
    }
    var api = {
      el: V.el, start: function () { V.start(); set(mode); }, stop: V.stop,
      say: SAY.ions, credit: EDGE,
      focus: function (part) { foc = part || null; set(part === 'oxygen' ? 'wet' : part === 'water' ? 'water' : 'ions'); }
    };
    return api;
  });

  /* ======================================================================= The three compared */
  Views.add('compare', function (spec, ctx) {
    /* water through the channel proteins and, one crossing in seven, between the lipids at six tenths of its pace (as station 5's picture) */
    var W = 560, H = 340, u = 26, mode = 'diff', CH = Sim.channels(MF.lanes(H), 17, .03, 16, 1);
    var sims = {
      diff: Sim.make({ seed: 1, w: W, h: H, hit: true, gate: { x: W / 2, hw: 2.5 * u, pass: function () { return .4; } },
        kinds: { oxygen: { n: [34, 8], speed: 62, through: 62, keep: [34, 8], r: 5 } } }),
      osmo: Sim.make({ seed: 21, w: W, h: H, hit: true, gate: { x: W / 2, hw: 2.5 * u, lane: CH.lane, pass: function (k, y, dir, q) { return k === 'water' ? CH.pass(y, dir, q) : 0; } },
        kinds: { water: { n: [60, 28], speed: 84, through: 84, lipidPace: .6, keep: [60, 28], r: 5.4 }, sucrose: { n: [3, 15], speed: 22, r: 22, solid: true } } })
    };
    var car = carrierScene();
    var TXT = {
      diff: { n: 'Net movement of oxygen', w: 'concentration', l: 'of oxygen', r: 'of oxygen', e: 'no', m: 'oxygen' },
      osmo: { n: 'Net movement of water', w: 'water potential', l: 'dilute solution', r: 'concentrated solution', e: 'no', m: 'water' },
      actv: { n: 'Movement of nitrate ions', w: 'concentration', l: 'of nitrate ions, outside the cell', r: 'of nitrate ions, inside the cell', up: true, e: 'yes', m: 'nitrate ions' }
    };
    var scene = {
      W: W, H: H,
      tick: function (dt) { if (mode === 'actv') car.tick(dt); else stepN(sims[mode], dt); },
      draw: function (c) {
        if (mode === 'actv') { car.draw(c); D.frame(c, 0, 0, W, H, 16, function () { D.arrow(c, W / 2 - 112, 40, W / 2 + 112, 40, 15, NET, { head: 22, headW: 18 }); }); return; }
        var s = sims[mode];
        D.frame(c, 0, 0, W, H, 16, function () {
          D.ground(c, 0, 0, W / 2, H, mode === 'osmo' ? C.dilute[0] : C.water0, mode === 'osmo' ? C.dilute[1] : C.water1);
          D.ground(c, W / 2, 0, W / 2, H, mode === 'osmo' ? C.conc[0] : C.water0, mode === 'osmo' ? C.conc[1] : C.water1);
          D.bilayer(c, W / 2, 0, H, u);
          if (mode === 'osmo') CH.lines.forEach(function (y) { D.channel(c, W / 2, y, u); });
          molsBy(c, s, u, mode === 'osmo' ? ['sucrose', 'water'] : ['oxygen']);
          D.arrow(c, W / 2 - 112, 40, W / 2 + 112, 40, 15, NET, { head: 22, headW: 18 });
        });
      },
      labels: function () {
        var f = TXT[mode];
        /* active transport moves ions to the higher concentration, so there the left side is the lower one */
        var it = [title('l', f.up ? 'lo' : 'hi', (f.up ? 'Lower ' : 'Higher ') + f.w, f.l, 0, W / 2 - 2), title('r', f.up ? 'hi' : 'lo', (f.up ? 'Higher ' : 'Lower ') + f.w, f.r, W / 2 + 2, W),
                  { id: 'mem', text: mode === 'osmo' ? 'partially permeable membrane' : 'cell membrane', x: W / 2 - (f.up ? 44 : 0), y: H - 14, side: 'B' }];
        if (f.up) it.push({ id: 'car', text: 'protein carrier', x: W / 2 + 34, y: H / 2 + 54, side: 'B' }, { id: 'mi', text: 'mitochondrion', x: 470, y: 296, side: 'B' });
        return it;
      },
      read: function (pill) {
        var f = TXT[mode];
        pill('m', f.m, 'ok'); pill('d', mode === 'actv' ? 'against the gradient' : mode === 'osmo' ? 'higher to lower water potential' : 'down the gradient', mode === 'actv' ? 'warn' : 'ok');
        pill('e', f.e, f.e === 'yes' ? 'warn' : 'ok');
      }
    };
    var V = MV({
      scene: scene, lines: [0, 1], sides: 'in', aria: 'One cell membrane showing diffusion, osmosis or active transport, with the arrow showing the direction of movement.',
      barLabel: 'Which process', buttons: [['diff', 'Diffusion'], ['osmo', 'Osmosis'], ['actv', 'Active transport']],
      read: [['m', 'What moves:'], ['d', 'Direction:'], ['e', 'Energy from respiration:']],
      key: { all: [['oxygen', 'oxygen molecule'], ['water', 'water molecule'], ['sucrose', 'sucrose molecule'], ['channel', 'channel protein for water'], ['nitrate', 'nitrate ion'], ['energy', 'energy from respiration'],
                   ['net', 'net movement'], ['net', 'net movement of water'], ['net', 'movement against the concentration gradient']],
             sets: [['oxygen molecule', 'net movement'], ['water molecule', 'sucrose molecule', 'channel protein for water', 'net movement of water'], ['nitrate ion', 'water molecule', 'energy from respiration', 'movement against the concentration gradient']],
             now: function () { return this.sets[mode === 'diff' ? 0 : mode === 'osmo' ? 1 : 2]; } },
      onButton: function (id) { ctx.pick(id, { stay: true }); }
    });
    function show(m) { mode = m; if (V.isStill()) { if (m === 'actv') { var a = 60 * 8; while (a-- > 0) car.tick(1 / 60); } else if (sims[m].t < 8) { var n = 60 * 10; while (n-- > 0) sims[m].step(); } } V.press(m); V.names(); V.paint(); }
    return {
      el: V.el, start: function () { V.start(); show(mode); }, stop: V.stop,
      say: 'One membrane, three ways across it',
      credit: 'Drawn for this lab. Only some of the water molecules are drawn, and the mitochondrion is drawn much too small beside the membrane.',
      focus: function (part) { if (part) show(part); }
    };
  });
})(window);
