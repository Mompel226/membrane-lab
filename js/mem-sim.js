/* ============================================================
   mem-sim.js — the particles of the Membrane Lab (Topic 3).

   One rule runs through the whole lab: a net movement is never drawn as particles marching one way. Every particle
   moves AT RANDOM, in both directions, for ever; a net movement is what is left when the crossings each way are
   counted and one is taken from the other (0610 3.1.1). So this file holds a box of particles on random paths, a wall
   (a divider, a wall of bars or a membrane) that a particle may or may not cross, and the two counters.

   What is true here, and what is simplified (memory biology-before-pedagogy):
   - with `hit` the particles are solid: two never lie over each other, and each moves in a straight line until it hits
     another particle or a wall: the only changes of direction (Daniel's standard, 23 Nov 2026: show the mechanism). Until
     29 Nov 2026 a particle in a liquid also turned by itself, at random, for the hits of water that is not drawn; on the
     screen it looked as if it had bounced off nothing (Daniel: "suddenly they bounce in the air ... there's no other
     particle and there is no wall"). So a turn needs a thing that is drawn; where a liquid needs more hits than its few
     molecules give, water molecules are drawn too. The proof is tools/motion-truth.mjs;
   - a `lane` of a gate is a channel: a particle that enters it stays on the channel's line until it leaves, in single file;
   - the two sides of the wall are always the SAME volume (memory concentration-pictures-equal-volumes), so the number
     of particles on a side IS its concentration;
   - with `keep` the far edge of each side is open: the rest of the room, the soil or the cytoplasm. A particle that
     meets the far edge of a side holding more than its share leaves there, straight on out of the picture, and one enters
     at the far edge of the other side, from out of the picture, so a gradient can last (a tissue keeps its gradients in the same way);
   - the motion is slowed down many millions of times (real gas particles move at about 500 m/s).

   Everything is decided by a seeded random number generator, so the same seed gives the same particles every time, and
   Track can replay any moment (memory headless-raf-animations).
   ============================================================ */
(function (global) {
  'use strict';
  var DT = 1 / 60, TAU = Math.PI * 2;

  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* o = { seed, w, h,
           gate: { x, hw, pass(kindName, y, dir, sim) → chance of crossing at each meeting with the wall (0: it bounces off
                   the wall), lane?(y) → the line of the channel at y, or -1,
                   bars? } | null,   (bars: a wall 2 × hw thick of metal bars, { x0, y0, x1, y1 } each, with gaps between
                                      them: a particle turns off each bar as off the side of the box, and in the gaps the
                                      particles move and hit each other as anywhere, so they may come back, and a thicker
                                      wall is a longer way through)
           kinds: { name: { n: [left, right, in the gaps of a wall of bars?], speed, through?, r?, keep? } }, margin?, hit?,
           clear?(x, y, r) → may a particle start here? (solid shapes of a scene's own, whose hits its onMove works out) }
     Without a gate there is one region, and n[0] particles of each kind. */
  function Sim(o) {
    this.o = o; this.w = o.w; this.h = o.h;
    /* thin: a divider with an opening, not a membrane: a particle that may pass goes straight on through, and where the divider
       does not stand (`blocks(y)` false) particles on the two sides meet and hit each other as anywhere else */
    this.gate = o.gate ? { x: o.gate.x, hw: o.gate.hw || 2, pass: o.gate.pass || null, bars: o.gate.bars || null, lane: o.gate.lane || null,
                           thin: !!o.gate.thin, blocks: o.gate.blocks || null } : null;
    this.names = Object.keys(o.kinds);
    this.kinds = this.names.map(function (k) { return o.kinds[k]; });
    var n = 0, self = this;
    this.kinds.forEach(function (k) { n += k.n[0] + (self.gate ? k.n[1] + (self.gate.bars && k.n[2] || 0) : 0); });
    this.N = n;
    this.X = new Float32Array(n); this.Y = new Float32Array(n);
    this.VX = new Float32Array(n); this.VY = new Float32Array(n);
    this.A = new Float32Array(n); this.SP = new Float32Array(n);   /* each particle's turn on itself, and how fast */
    this.K = new Uint8Array(n); this.TR = new Int8Array(n);         /* TR: crossing the wall (+1 to the right, -1 to the left) */
    this.LN = new Float32Array(n);                                  /* the channel a crossing particle is in, or -1 */
    this.PK = new Uint8Array(n);                                    /* parked: the scene moves this one itself (an ion that a protein carrier holds), so it is not stepped and hits nothing */
    this.ED = new Uint8Array(n);                                    /* passing through the open far edge of a side: 1, 2 coming in at the left, the right; 3, 4 going out there (`keep`) */
    this.hit = !!o.hit;
    if (this.hit) {
      /* a grid of cells, so each particle is compared only with those near it */
      this.RK = this.kinds.map(function (k) { return k.r || 0; });
      this.cs = Math.max(10, 2 * Math.max.apply(null, this.RK) + 1);
      this.cols = Math.ceil(o.w / this.cs) + 1; this.rows = Math.ceil(o.h / this.cs) + 1;
      this.head = new Int32Array(this.cols * this.rows); this.next = new Int32Array(n);
    }
    this.heat = 1;                                                  /* how fast all particles move (temperature) */
    this.onMove = null;                                             /* a hook for a scene's own rules */
    this.reset();
  }
  Sim.DT = DT;

  /* the kind's index by name */
  Sim.prototype.kindIx = function (name) { return this.names.indexOf(name); };

  Sim.prototype.reset = function () {
    var r = this.r = rng(this.o.seed), self = this, g = this.gate, m = this.o.margin == null ? 8 : this.o.margin, i = 0;
    this.t = 0;
    if (g) g.x = this.o.gate.x;                                     /* the wall where it began (moveWall) */
    this.ab = this.kinds.map(function () { return 0; });            /* crossed left → right */
    this.ba = this.kinds.map(function () { return 0; });            /* crossed right → left */
    this.side = this.kinds.map(function (k) { return [k.n[0], g ? k.n[1] : 0]; });
    this.trail = [];
    this.ED.fill(0); this.PK.fill(0); this.DS = null;
    this.kinds.forEach(function (k, ki) {
      (g && g.bars ? [0, 1, 2] : [0, 1]).forEach(function (s) {
        if (s && !g) return;
        var x0 = g ? (s ? g.x + g.hw + m : m) : m, x1 = g ? (s ? self.w - m : g.x - g.hw - m) : self.w - m, y0 = m, y1 = self.h - m;
        /* in the gaps of a wall of bars (s 2): there from the start, as anywhere else */
        if (s === 2) { x0 = g.x - g.hw; x1 = g.x + g.hw; }
        for (var c = 0; c < (k.n[s] || 0); c++, i++) {
          /* best-candidate sampling: the point farthest from those already placed, so the first frame is evenly spread */
          var bx = 0, by = 0, bd = -1;
          for (var t = 0; t < 10; t++) {
            var x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), d = 1e9;
            /* `clear(x, y, r)`: where a solid shape of the scene stands, no particle starts */
            for (var c0 = 0; c0 < 400 && ((self.o.clear && !self.o.clear(x, y, k.r || 0)) || (g && g.bars && self.barAt(x, y, k.r || 0))); c0++) { x = x0 + r() * (x1 - x0); y = y0 + r() * (y1 - y0); }
            for (var j = 0; j < i; j++) { var dx = self.X[j] - x, dy = self.Y[j] - y, q = dx * dx + dy * dy; if (q < d) d = q; }
            if (d > bd) { bd = d; bx = x; by = y; }
          }
          self.X[i] = bx; self.Y[i] = by;
          var a = r() * TAU;
          self.VX[i] = Math.cos(a); self.VY[i] = Math.sin(a);
          self.A[i] = r() * TAU; self.SP[i] = (r() - .5) * 3;
          self.K[i] = ki; self.TR[i] = 0; self.LN[i] = -1;
          if (s === 2) self.side[ki][bx < g.x ? 0 : 1]++;
        }
      });
    });
    if (this.onMove && this.onMove.shapes) this.onMove(this);          /* none starts inside a solid shape */
    if (this.hit) for (var q = 0; q < 16; q++) this.collide();       /* the first frame has no particle over another */
  };

  /* two solid particles that touch push apart, and each turns away. Each keeps its own speed. */
  Sim.prototype.collide = function () {
    var n = this.N, X = this.X, Y = this.Y, VX = this.VX, VY = this.VY, TR = this.TR, K = this.K, RK = this.RK, g = this.gate;
    var cs = this.cs, cols = this.cols, rows = this.rows, head = this.head, next = this.next, w = this.w, h = this.h, m = 3, ED = this.ED, PK = this.PK, i;
    head.fill(-1);
    for (i = 0; i < n; i++) {
      if (TR[i] || PK[i] || !RK[K[i]] || ED[i] > 2) continue;
      var id = Math.max(0, Math.min(cols - 1, Math.floor(X[i] / cs))) + Math.max(0, Math.min(rows - 1, Math.floor(Y[i] / cs))) * cols;
      next[i] = head[id]; head[id] = i;
    }
    for (i = 0; i < n; i++) {
      if (TR[i] || PK[i] || !RK[K[i]] || ED[i] > 2) continue;
      var ci = Math.max(0, Math.min(cols - 1, Math.floor(X[i] / cs))), cj = Math.max(0, Math.min(rows - 1, Math.floor(Y[i] / cs)));
      for (var b = Math.max(0, cj - 1); b <= Math.min(rows - 1, cj + 1); b++) {
        for (var a = Math.max(0, ci - 1); a <= Math.min(cols - 1, ci + 1); a++) {
          for (var j = head[a + b * cols]; j >= 0; j = next[j]) {
            if (j <= i) continue;
            if (g && !g.bars && (X[i] < g.x) !== (X[j] < g.x) && !(g.thin && g.blocks && !g.blocks((Y[i] + Y[j]) / 2))) continue;   /* the wall stands between them (a bar stands between two particles only where it is) */
            var dx = X[j] - X[i], dy = Y[j] - Y[i], R = RK[K[i]] + RK[K[j]], d2 = dx * dx + dy * dy;
            if (d2 >= R * R) continue;
            var d = Math.sqrt(d2) || .01, ux = d2 ? dx / d : 1, uy = d2 ? dy / d : 0, ov = (R - d) / 2;
            X[i] -= ux * ov; Y[i] -= uy * ov; X[j] += ux * ov; Y[j] += uy * ov;
            var vi = VX[i] * ux + VY[i] * uy, vj = VX[j] * ux + VY[j] * uy;
            if (vi > 0) { VX[i] -= 2 * vi * ux; VY[i] -= 2 * vi * uy; }
            if (vj < 0) { VX[j] -= 2 * vj * ux; VY[j] -= 2 * vj * uy; }
          }
        }
      }
    }
    /* a push never carries a particle out of the box or through the wall */
    for (i = 0; i < n; i++) {
      if (TR[i] || ED[i] || PK[i]) continue;
      var rq = RK[K[i]] || 0, e = Math.max(m, rq);
      if (Y[i] < e) Y[i] = e; else if (Y[i] > h - e) Y[i] = h - e;
      if (X[i] < e) X[i] = e; else if (X[i] > w - e) X[i] = w - e;
      if (g && g.bars) {
        /* pushed into a bar: back out at the nearest place */
        for (var bq = 0; bq < g.bars.length; bq++) { var hq = barHit(g.bars[bq], X[i], Y[i], rq); if (hq) { X[i] = hq.x; Y[i] = hq.y; } }
      } else if (g && !(g.thin && g.blocks && !g.blocks(Y[i]))) { var so = g.thin ? rq : this.kinds[K[i]].solid && rq || 0, gL = g.x - g.hw - so, gR = g.x + g.hw + so; if (X[i] < g.x) { if (X[i] > gL) X[i] = gL; } else if (X[i] < gR) X[i] = gR; }
    }
  };

  /* a bar { x0, y0, x1, y1 } that a particle of radius rr at (x, y) overlaps: where it turns (ux, uy: the way out, square to the
     bar's surface, or from its corner) and the place where it touches the bar from outside (x, y); else null */
  function barHit(b, x, y, rr) {
    var cx = Math.max(b.x0, Math.min(b.x1, x)), cy = Math.max(b.y0, Math.min(b.y1, y)), dx = x - cx, dy = y - cy, d2 = dx * dx + dy * dy;
    if (d2 >= rr * rr) return null;
    if (d2 > 1e-6) { var d = Math.sqrt(d2); return { ux: dx / d, uy: dy / d, x: cx + dx / d * rr, y: cy + dy / d * rr }; }
    /* its middle inside the bar: out at the nearest face */
    var l = x - b.x0, rt = b.x1 - x, tp = y - b.y0, bt = b.y1 - y, mn = Math.min(l, rt, tp, bt);
    return mn === l ? { ux: -1, uy: 0, x: b.x0 - rr, y: y } : mn === rt ? { ux: 1, uy: 0, x: b.x1 + rr, y: y } : mn === tp ? { ux: 0, uy: -1, x: x, y: b.y0 - rr } : { ux: 0, uy: 1, x: x, y: b.y1 + rr };
  }
  /* the share of a band of a box h high, x0–x1, where the middle of a particle of radius rr can be, clear of the bars */
  function freeShare(bars, h, x0, x1, rr) {
    var e = Math.max(3, rr), n = 0, f = 0;
    for (var x = x0 + .25; x < x1; x += .5) for (var y = e + .25; y < h - e; y += .5) { n++; for (var b = 0; b < bars.length && !barHit(bars[b], x, y, rr); b++); if (b === bars.length) f++; }
    return n ? f / n : 1;
  }
  Sim.prototype.barAt = function (x, y, rr) { var g = this.gate; for (var b = 0; g && g.bars && b < g.bars.length; b++) if (barHit(g.bars[b], x, y, rr)) return true; return false; };

  /* is there room in this channel for one more particle going this way? It holds one direction at a time, in single file */
  Sim.prototype.laneRoom = function (line, dir, gap) {
    var g = this.gate, ex = dir > 0 ? g.x - g.hw : g.x + g.hw;
    for (var i = 0; i < this.N; i++) if (this.TR[i] && Math.abs(this.LN[i] - line) < .01 && (this.TR[i] !== dir || Math.abs(this.X[i] - ex) < gap)) return false;   /* LN is kept in fewer digits than `line` */
    return true;
  };

  /* The wall of a membrane moves (a bag of dialysis tubing that stretches): everything on each side moves with it, so no particle
     crosses, and each side keeps its particles evenly spread over its new width. */
  Sim.prototype.moveWall = function (x2) {
    var g = this.gate, x1 = g.x, w = this.w;
    if (Math.abs(x2 - x1) < .01) return;
    for (var i = 0; i < this.N; i++) {
      if (this.TR[i]) this.X[i] += x2 - x1;
      else if (this.X[i] < x1) this.X[i] *= (x2 - g.hw) / (x1 - g.hw);
      else this.X[i] = w - (w - this.X[i]) * (w - x2 - g.hw) / (w - x1 - g.hw);
    }
    g.x = x2;
  };
  /* a particle that comes in at the far edge of a side (0 the left, 1 the right), from out of the picture, moving inwards.
     The side's count is the caller's */
  Sim.prototype.enter = function (i, s) {
    var m = 3, R = this.RK ? this.RK[this.K[i]] || 6 : 6;
    this.X[i] = s ? this.w + R : -R; this.Y[i] = m + R + this.r() * (this.h - 2 * (m + R));
    this.VX[i] = (s ? -1 : 1) * Math.abs(this.VX[i]) || (s ? -1 : 1);
    this.ED[i] = s ? 2 : 1;
  };

  /* is there room at (x, its own y) for this particle, clear of every other one outside the wall? */
  Sim.prototype.free = function (i, x) {
    var X = this.X, Y = this.Y, RK = this.RK, K = this.K;
    for (var j = 0; j < this.N; j++) {
      if (j === i || this.TR[j] || this.ED[j] || this.PK[j]) continue;
      var dx = X[j] - x, dy = Y[j] - Y[i], R = (RK[K[i]] || 0) + (RK[K[j]] || 0) - 1;
      if (dx * dx + dy * dy < R * R) return false;
    }
    return true;
  };

  /* how many of this kind are on each side now: [left, right] (one crossing the wall counts for the side it left) */
  Sim.prototype.count = function (name) { var s = this.side[this.kindIx(name)]; return [s[0], s[1]]; };
  Sim.prototype.crossed = function (name) { var i = this.kindIx(name); return { ab: this.ab[i], ba: this.ba[i], net: this.ab[i] - this.ba[i] }; };

  /* No crossing is ever turned back where nothing is drawn to hold a count (an independent review, 25 Nov 2026): a scene
     keeps its wall down while a step waits, or lets the process go on, as it would. */

  Sim.prototype.step = function () {
    var r = this.r, g = this.gate, w = this.w, h = this.h, heat = this.heat, m = 3;
    if (g && g.thin) { this.S0 = this.S0 || new Uint8Array(this.N); for (var q0 = 0; q0 < this.N; q0++) this.S0[q0] = this.X[q0] < g.x ? 0 : 1; }
    if (g && g.bars && !this.DS) { this.DS = new Uint8Array(this.N); for (var q3 = 0; q3 < this.N; q3++) this.DS[q3] = this.X[q3] < g.x ? 0 : 1; }
    for (var i = 0; i < this.N; i++) {
      /* e: a particle turns where its own edge meets the edge of the box or a wall, never where its middle does */
      var ki = this.K[i], k = this.kinds[ki], sp = k.speed * heat, rr = k.r || 0, e = Math.max(m, rr);
      this.A[i] += this.SP[i] * DT * Math.max(.6, heat);
      if (this.PK[i]) continue;
      if (this.TR[i]) {
        var dir = this.TR[i];
        /* inside the wall: it goes on to the other side, at its own pace; in a channel, in single file behind the one ahead */
        var go = true;
        if (this.hit && this.LN[i] >= 0) for (var ah = 0; ah < this.N; ah++) if (ah !== i && this.TR[ah] === dir && this.LN[ah] === this.LN[i]) {
          var aw = (this.X[ah] - this.X[i]) * dir;
          if (aw > 0 && aw < 2 * rr + .5) go = false;
        }
        if (go) this.X[i] += dir * (k.through || sp * .8) * DT;
        if (this.LN[i] >= 0) this.Y[i] += (this.LN[i] - this.Y[i]) * .22;   /* in a channel: on its line; between the lipids: straight on */
        if (this.Y[i] < m) this.Y[i] = m; if (this.Y[i] > h - m) this.Y[i] = h - m;
        /* the far mouth is blocked while another particle is in front of it: it waits there */
        if (this.hit && (dir > 0 ? this.X[i] >= g.x + g.hw : this.X[i] <= g.x - g.hw) && !this.free(i, dir > 0 ? g.x + g.hw + .5 : g.x - g.hw - .5)) {
          this.X[i] = dir > 0 ? g.x + g.hw - .1 : g.x - g.hw + .1; continue;
        }
        if (dir > 0 && this.X[i] >= g.x + g.hw) { this.TR[i] = 0; this.X[i] = g.x + g.hw + .5; this.VX[i] = Math.abs(this.VX[i]); this.ab[ki]++; this.side[ki][0]--; this.side[ki][1]++; }
        else if (dir < 0 && this.X[i] <= g.x - g.hw) { this.TR[i] = 0; this.X[i] = g.x - g.hw - .5; this.VX[i] = -Math.abs(this.VX[i]); this.ba[ki]++; this.side[ki][1]--; this.side[ki][0]++; }
        continue;
      }
      var nx = this.X[i] + this.VX[i] * sp * DT, ny = this.Y[i] + this.VY[i] * sp * DT;
      if (ny < e) { ny = 2 * e - ny; this.VY[i] = Math.abs(this.VY[i]); }
      if (ny > h - e) { ny = 2 * (h - e) - ny; this.VY[i] = -Math.abs(this.VY[i]); }
      if (this.ED[i]) {
        /* through an open far edge: straight on, out of the picture or into it */
        var ed = this.ED[i];
        this.X[i] = nx; this.Y[i] = ny;
        if (ed < 3) {
          if (nx > e && nx < w - e) this.ED[i] = 0;
          else if (nx < -20 || nx > w + 20) this.enter(i, ed - 1);        /* knocked back out of the picture as it came in: it comes in again */
        }
        else {
          var far = this.RK ? this.RK[ki] || 6 : 6;
          if (nx < -far || nx > w + far) this.enter(i, ed === 3 ? 1 : 0);
        }
        continue;
      }
      if (g && g.bars) {
        /* a wall of bars: off each bar, as off the side of the box */
        if (nx > g.x - g.hw - rr - 1 && nx < g.x + g.hw + rr + 1) for (var bo = 0; bo < g.bars.length; bo++) {
          var ho = barHit(g.bars[bo], nx, ny, rr);
          if (!ho) continue;
          var vn = this.VX[i] * ho.ux + this.VY[i] * ho.uy;
          if (vn < 0) { this.VX[i] -= 2 * vn * ho.ux; this.VY[i] -= 2 * vn * ho.uy; }
          nx = ho.x; ny = ho.y;
        }
      } else if (g && g.thin) {
        /* a divider with an opening: where it stands, a particle bounces off it; elsewhere it goes straight on (counted below) */
        var gL2 = g.x - g.hw - rr, gR2 = g.x + g.hw + rr;
        if (g.blocks && g.blocks(ny)) {
          if (this.X[i] <= gL2 && nx > gL2) { nx = 2 * gL2 - nx; this.VX[i] = -Math.abs(this.VX[i]); }        /* off its left face */
          else if (this.X[i] >= gR2 && nx < gR2) { nx = 2 * gR2 - nx; this.VX[i] = Math.abs(this.VX[i]); }  /* off its right face */
        }
      } else if (g) {
        /* a `solid` kind (never crosses) touches the wall with its own edge; one that may cross is turned at its middle, at the mouth */
        var sol = k.solid && k.r || 0, L = g.x - g.hw - sol, R = g.x + g.hw + sol;
        if (this.X[i] <= L && nx > L) {
          var p = g.pass ? g.pass(this.names[ki], ny, 1, this) : 0;
          if (p > 0 && (p >= 1 || r() < p)) { this.TR[i] = 1; nx = L + .5; this.LN[i] = g.lane ? g.lane(ny) : -1; }
          else { nx = 2 * L - nx; this.VX[i] = -Math.abs(this.VX[i]); }
        } else if (this.X[i] >= R && nx < R) {
          var p2 = g.pass ? g.pass(this.names[ki], ny, -1, this) : 0;
          if (p2 > 0 && (p2 >= 1 || r() < p2)) { this.TR[i] = -1; nx = R - .5; this.LN[i] = g.lane ? g.lane(ny) : -1; }
          else { nx = 2 * R - nx; this.VX[i] = Math.abs(this.VX[i]); }
        }
      }
      if (nx < e || nx > w - e) {
        var s = nx < e ? 0 : 1;
        /* `keep`: the open far edge of a side (see the head of this file) */
        if (g && k.keep && this.side[ki][s] > k.keep[s]) {
          this.side[ki][s]--; this.side[ki][1 - s]++;
          this.ED[i] = s ? 4 : 3;
        } else if (nx < e) { nx = 2 * e - nx; this.VX[i] = Math.abs(this.VX[i]); }
        else { nx = 2 * (w - e) - nx; this.VX[i] = -Math.abs(this.VX[i]); }
      }
      this.X[i] = nx; this.Y[i] = ny;
    }
    if (this.hit) this.collide();
    /* a thin divider: each crossing is counted from where the particle is now, whether it moved or was pushed across */
    if (g && g.thin) for (var q1 = 0; q1 < this.N; q1++) {
      var s1 = this.X[q1] < g.x ? 0 : 1, k1 = this.K[q1];
      if (s1 !== this.S0[q1]) { if (s1) { this.ab[k1]++; this.side[k1][0]--; this.side[k1][1]++; } else { this.ba[k1]++; this.side[k1][1]--; this.side[k1][0]++; } }
    }
    /* a wall of bars: a particle has crossed when it comes out of the far face; in the wall, it counts for the side it came from */
    if (g && g.bars) for (var q4 = 0; q4 < this.N; q4++) {
      var was = this.DS[q4], now = this.X[q4] < g.x - g.hw ? 0 : this.X[q4] > g.x + g.hw ? 1 : was;
      if (now !== was) { var k4 = this.K[q4]; if (now) { this.ab[k4]++; this.side[k4][0]--; this.side[k4][1]++; } else { this.ba[k4]++; this.side[k4][1]--; this.side[k4][0]++; } this.DS[q4] = now; }
    }
    if (this.onMove) this.onMove(this);
    this.t += DT;
  };

  /* A scene's clock over a simulation. `rules(story, sim)` sets what the story decides at each moment (a divider rising,
     the heat). The story's time is the film's own; while a step waits for the reader the particles go on moving (idle:
     the story stands still, the particles do not), and a jump back replays the story from its start, so any moment can be
     drawn on demand and is the same each time. */
  function Track(sim, rules) {
    var off = 0, last = 0;
    function run(to) {
      var guard = 0;
      while (sim.t - off + 1e-9 < to && guard++ < 9000) { if (rules) rules(sim.t - off, sim); sim.step(); }
    }
    return {
      sim: sim,
      seek: function (t) { sim.reset(); off = 0; last = 0; run(t); last = t; },
      to: function (t) {
        if (t < last - 1e-6 || t - last > 5) this.seek(t);
        else { run(t); last = t; }
      },
      idle: function (dt) {
        var n = Math.max(1, Math.round(dt / DT));
        while (n-- > 0) { if (rules) rules(last, sim); sim.step(); off += DT; }
      },
      time: function () { return last; }
    };
  }

  /* a membrane with channels. lines: the y of each channel. A particle that meets a channel's mouth enters it if the channel
     has room (`enter`: the share of the mouth's width that lets a molecule in);
     anywhere else it crosses between the lipids only rarely (`lipid`: the chance at each meeting, because the lipids are there). */
  function channels(lines, mouth, lipid, gap, enter) {
    function near(y) { var b = -1, d = mouth; lines.forEach(function (l) { var q = Math.abs(l - y); if (q <= d) { d = q; b = l; } }); return b; }
    /* `enter` is a share of the mouth's width, not a chance: a molecule that meets the mouth within that share of its middle goes in (if
       there is room), and one that meets the rest of it hits the protein's rim, which is drawn there. No crossing is turned back at an open pore */
    return { lines: lines, lane: near, pass: function (y, dir, sim) { var l = near(y); return l < 0 ? lipid : Math.abs(l - y) <= mouth * (enter || 1) && sim.laneRoom(l, dir, gap || 16) ? 1 : 0; } };
  }

  /* The concentration of one kind of particle across the box, for a graph under the picture (Daniel, 25 Nov 2026: "a
     gradient is kind of like a slope"). Each particle counts as a small spread-out piece (a gaussian, folded back at
     the walls, so nothing is lost outside the box): a few dozen particles still give a smooth curve, and the curve is
     steadied over time as an eye would read it. While a wall stands (`split()` gives its x, or null) the two sides are
     worked out apart, and the curve has a point on each face of the wall, so it drops AT the wall (Daniel, 2 Dec 2026, of
     the diffusion film's divider: "a very big steep drop in the concentration … that divider then is not doing a good
     job": the drop began 20 px before the divider, between two of the evenly spaced points, and after the lift the
     steadied curve kept the divider's step for a second).
     A divider that lifts (`open()`: 0 closed, 1 gone): while it is closed, each box's concentration is its particles
     over its volume, as its counter says, so each side is level (before, the first random places of 26 particles drew a
     hump, and its low end near the wall turned blue); the curve of the one box is kept as well, starting from the one that
     those two levels give, and as the divider opens the curve drawn passes from the two boxes to the one box, so the step
     melts into the slope while the divider lifts, with no jump when it leaves the box.
     A wall of bars (the gate's `bars`: station 3's races, where the wall's thickness is the distance): the curve is the
     concentration per area, so a particle in the wall's gaps counts for the share of the box's height that a particle's
     middle can reach there, not the whole height (Daniel, 4 Dec 2026, "Yes, mend it", of the doorway those races had then:
     each slice of the box had been counted, so the curve fell inside the long doorway of the Distance race). Each box is
     worked out apart, folded back where its particles' middles turn (folded at the walls themselves, each box's curve fell
     by up to 30 % near its wall); the wall's own curve bends, near each end, to meet the face of the box there, so the
     concentration falls through the wall with no step: across a thin wall the drop is as wide as the wall, through a thick
     one it is the gentler gradient of the longer distance. `own`: each box's graph is coloured by its own two sides
     (MemDraw.heatKs; Daniel, 5 Dec 2026, of the races of that morning: "the less steep seems to reach equilibrium faster").
     o = { full: particles per px that count as 1, n?, sigma?, tau?, split?, open?, own? }; values[i] at xs[i]; wall: the
     share of the curve drawn that is still the two boxes apart (1 while the wall is closed, 0 without a wall); faces: the
     two faces of a wall of bars, or null. */
  function profile(sim, kind, o) {
    var n = o.n || 29, w = sim.w, sg = o.sigma || 34, tau = o.tau || .7, ki = sim.kindIx(kind), base = [], i;
    for (i = 0; i < n; i++) base.push(w * i / (n - 1));
    var norm = 1 / (sg * Math.sqrt(2 * Math.PI) * o.full), fresh = true, made = '';
    /* the one box's curve is folded back where a particle's middle turns at the end walls, its radius in from them (folded at the
       walls themselves, the curve fell 12 % at each end of a box where the particles were evenly spread) */
    var e0 = Math.max(3, (sim.RK && sim.RK[ki]) || 0), e1 = w - e0;
    /* vW, fW: the two sides apart (fW: at each face of the wall); vF, fF: the one box (fF: where the wall stands) */
    var vW = new Float32Array(n), vF = new Float32Array(n), rW = new Float32Array(n), rF = new Float32Array(n), fW = [0, 0], rWF = [0, 0], fF = 0;
    function g(d) { d /= sg; return Math.exp(-d * d / 2); }
    /* a gaussian folded back at lo and at hi as often as it reaches them, so none of it is lost outside lo–hi, however narrow */
    function fold(x, p, lo, hi) {
      var l2 = 2 * (hi - lo), K = Math.min(6, Math.ceil(4 * sg / Math.max(1, l2))), s = 0;
      for (var k = -K; k <= K; k++) s += g(x - p - k * l2) + g(x - (2 * lo - p) - k * l2);
      return s;
    }
    /* a wall of bars (see the head of this function): its faces a and b; dL, dR: where a particle's middle turns at them */
    var gd = sim.gate && sim.gate.bars ? sim.gate : null, dw = null, fsh = null;
    function barsWall(dt) {
      var rd = (sim.RK && sim.RK[ki]) || 0, a = gd.x - gd.hw, b = gd.x + gd.hw, dL = a - rd, dR = b + rd, j;
      /* a particle in the wall stands for the share of the box's height where a particle's middle can be there, not the whole */
      if (fsh === null) fsh = freeShare(gd.bars, sim.h, dL, dR, rd);
      var wt = 1 / Math.max(.05, fsh);
      if (!dw || dw.a !== a || dw.b !== b) {
        /* the points: each box's (zones 0 and 2), its face (3, 4), and those in the wall (1) */
        var px0 = [], z0 = [];
        /* bend: how far in from each end the wall's curve bends to meet the box; a thick wall has a point there too */
        var bend = Math.min(b - a, sg * .6), ins = [];
        for (i = 0; i < n; i++) if (base[i] > a + .5 && base[i] < b - .5) ins.push(base[i]);
        if (b - a > 3 * bend) ins.push(a + bend, b - bend);
        ins.sort(function (u, v) { return u - v; });
        for (i = 0; i < n; i++) if (base[i] < a - .5) { px0.push(base[i]); z0.push(0); }
        px0.push(a); z0.push(3);
        ins.forEach(function (x, k) { if (!k || x - ins[k - 1] > 2) { px0.push(x); z0.push(1); } });
        px0.push(b); z0.push(4);
        for (i = 0; i < n; i++) if (base[i] > b + .5) { px0.push(base[i]); z0.push(2); }
        var M0 = px0.length;
        dw = { a: a, b: b, bend: bend, xs: px0, z: z0, faces: [a, b], box: new Float32Array(M0), tun: new Float32Array(M0), rb: new Float32Array(M0), rt: new Float32Array(M0), vs: new Array(M0) };
        fresh = true;
      }
      var xs = dw.xs, zs = dw.z, M = xs.length;
      for (j = 0; j < M; j++) dw.rb[j] = dw.rt[j] = 0;
      for (var q = 0; q < sim.N; q++) {
        if (sim.K[q] !== ki) continue;
        var px = sim.X[q], at = px <= dL + .25 ? 0 : px >= dR - .25 ? 2 : 1;
        for (j = 0; j < M; j++) {
          var zj = zs[j];
          if (at === 0) { if (zj === 0 || zj === 3) dw.rb[j] += fold(xs[j], px, e0, dL); }
          else if (at === 2) { if (zj === 2 || zj === 4) dw.rb[j] += fold(xs[j], px, dR, e1); }
          else if (zj !== 0 && zj !== 2) dw.rt[j] += wt * fold(xs[j], px, dL, dR);
        }
      }
      var k = fresh ? 1 : 1 - Math.exp(-dt / tau);
      for (j = 0; j < M; j++) { dw.box[j] += (dw.rb[j] * norm - dw.box[j]) * k; dw.tun[j] += (dw.rt[j] * norm - dw.tun[j]) * k; }
      fresh = false;
      /* the wall's curve, bent near each end to meet the face of the box there */
      var jA = zs.indexOf(3), jB = zs.indexOf(4), dA = dw.box[jA] - dw.tun[jA], dB = dw.box[jB] - dw.tun[jB];
      for (j = 0; j < M; j++) {
        var uA = Math.max(0, 1 - (xs[j] - a) / dw.bend), uB = Math.max(0, 1 - (b - xs[j]) / dw.bend);
        dw.vs[j] = zs[j] === 1 ? dw.tun[j] + dA * uA + dB * uB : dw.box[j];
      }
      P.xs = xs; P.values = dw.vs; P.wall = 1; P.faces = dw.faces; P.own = !!o.own;
    }
    /* the one box's curve that two levels give: at each place, the share of a gaussian over each side */
    function fromLevels(split, mean) {
      var at = function (x) { for (var p = e0 + 1, sum = 0; p < e1; p += 2) sum += mean[p >= split ? 1 : 0] * o.full * 2 * (g(x - p) + g(x - (2 * e0 - p)) + g(x - (2 * e1 - p))); return sum * norm; };
      for (i = 0; i < n; i++) vF[i] = at(base[i]);
      fF = at(split);
    }
    var P = {
      xs: base, values: vF, w: w, split: null, wall: 0, faces: null,
      /* flat: the ups and downs of a few particles, not a slope (MemDraw.slopeOf uses the same .45) */
      flat: function () { var v = P.values, mx = -1e9, mn = 1e9; for (var j = 0; j < v.length; j++) { mx = Math.max(mx, v[j]); mn = Math.min(mn, v[j]); } return mx - mn < .45; },
      reset: function () { fresh = true; },
      step: function (dt) {
        var split = o.split ? o.split() : null, walled = split != null, lifts = walled && !!o.open;
        if (walled && !lifts && gd) { P.split = split; barsWall(dt); return; }
        var op = !walled ? 1 : lifts ? Math.max(0, Math.min(1, o.open())) : 0, closed = lifts && op <= 0, one = !walled || (lifts && !closed);
        var rFF = 0, cnt = [0, 0];
        for (i = 0; i < n; i++) rW[i] = rF[i] = 0;
        rWF[0] = rWF[1] = 0;
        for (var q = 0; q < sim.N; q++) {
          if (sim.K[q] !== ki) continue;
          var px = sim.X[q];
          if (one) {
            for (i = 0; i < n; i++) rF[i] += g(base[i] - px) + g(base[i] - (2 * e0 - px)) + g(base[i] - (2 * e1 - px));
            if (walled) rFF += g(split - px) + g(split - (2 * e0 - px)) + g(split - (2 * e1 - px));
          }
          if (walled) {
            var right = px >= split, lo = right ? split : 0, hi = right ? w : split;
            cnt[right ? 1 : 0]++;
            if (lifts) continue;
            for (i = 0; i < n; i++) if ((base[i] >= split) === right) rW[i] += g(base[i] - px) + g(base[i] - (2 * lo - px)) + g(base[i] - (2 * hi - px));
            rWF[right ? 1 : 0] += g(split - px) + g(split - (2 * lo - px)) + g(split - (2 * hi - px));
          }
        }
        var a = fresh ? 1 : 1 - Math.exp(-dt / tau);
        if (lifts) {
          /* each side level at its particles over its volume; while it is closed, the one box's curve that those levels give */
          var mean = [cnt[0] / Math.max(1, split) / o.full, cnt[1] / Math.max(1, w - split) / o.full], k = fresh ? 1 : 1 - Math.exp(-dt / .3);
          for (i = 0; i < n; i++) vW[i] += (mean[base[i] >= split ? 1 : 0] - vW[i]) * k;
          fW[0] += (mean[0] - fW[0]) * k; fW[1] += (mean[1] - fW[1]) * k;
          if (closed && (fresh || made !== cnt.join())) { fromLevels(split, mean); made = cnt.join(); }
        } else if (walled) {
          for (i = 0; i < n; i++) vW[i] += (rW[i] * norm - vW[i]) * a;
          fW[0] += (rWF[0] * norm - fW[0]) * a; fW[1] += (rWF[1] * norm - fW[1]) * a;
        }
        if (one) { for (i = 0; i < n; i++) vF[i] += (rF[i] * norm - vF[i]) * a; if (walled) fF += (rFF * norm - fF) * a; }
        fresh = false;
        var m = walled ? 1 - op : 0;
        P.split = split; P.wall = m;
        if (!walled) { P.xs = base; P.values = vF; return; }
        var xs = [], vs = [];
        for (i = 0; i < n; i++) if (base[i] < split - .5) { xs.push(base[i]); vs.push(m * vW[i] + (1 - m) * vF[i]); }
        xs.push(split - .01, split + .01); vs.push(m * fW[0] + (1 - m) * fF, m * fW[1] + (1 - m) * fF);
        for (i = 0; i < n; i++) if (base[i] > split + .5) { xs.push(base[i]); vs.push(m * vW[i] + (1 - m) * vF[i]); }
        P.xs = xs; P.values = vs;
      }
    };
    return P;
  }

  /* The wall of station 3's races (Daniel, 5 Dec 2026: "Go with look 1, build it", of two looks drawn for him): metal bars with
     gaps, in the metal of the races' walls since 22 Nov, that the particles pass through anywhere along it; the same room on
     each side of it in both boxes. cols: how many rows of bars thick (the Distance race: two and one, the second row's gaps
     half a step from the first's, so no gap runs straight through); reach: the share of the wall's height that has gaps,
     around its middle (the Surface area race; the rest is solid metal); x: its left face; H: its height.
     → { d: its thickness, bars: [{ x0, y0, x1, y1 }], for the gate's `bars` }.
     The gaps are narrow (a particle 10 px across passes a gap of 14 px), so that no box of any race is much more than half way
     to even when the count ends at 10 s (measured, 100 runs a race: the higher temperature, the fastest box, 54 to 55 %; every
     other box under 35 %; the two Gradient boxes alike, about 30 %). Four rows let almost nothing through in the count (net
     0.4 particles on average), so the Distance race has two against one. Until 5 Dec each wall was solid metal with a doorway
     through it, and the Distance race's thick wall was a tunnel that took its room from the right side (Daniel, 4 Dec: "the
     longer distance is because it's crossing a membrane ... I don't know if the opening idea here really helps") */
  var BAR = { w: 10, h: 16, p: 30, gap: 14 };
  function raceWall(cols, reach, x, H) {
    var bars = [], j, k, y, ng = reach < 1 ? Math.max(1, Math.round(reach * H / BAR.p)) : 0;
    var top = H / 2 - ng * BAR.p / 2, bot = H / 2 + ng * BAR.p / 2;
    for (j = 0; j < cols; j++) {
      var x0 = x + j * (BAR.w + BAR.gap), x1 = x0 + BAR.w;
      if (ng) {
        /* the solid parts run into the bars at the ends of the stretch: one piece of metal each, with no join */
        for (k = 1; k < ng; k++) bars.push({ x0: x0, x1: x1, y0: top + k * BAR.p - BAR.h / 2, y1: top + k * BAR.p + BAR.h / 2 });
        bars.push({ x0: x0, x1: x1, y0: -BAR.h, y1: top + BAR.h / 2 }, { x0: x0, x1: x1, y0: bot - BAR.h / 2, y1: H + BAR.h });
      } else for (y = H / 2 + (j % 2 ? BAR.p / 2 : 0) - Math.ceil(H / BAR.p + 1) * BAR.p; y < H + BAR.h; y += BAR.p) if (y + BAR.h / 2 > 0) bars.push({ x0: x0, x1: x1, y0: y - BAR.h / 2, y1: y + BAR.h / 2 });
    }
    return { d: cols * BAR.w + (cols - 1) * BAR.gap, bars: bars };
  }

  global.MemSim = { make: function (o) { return new Sim(o); }, Track: Track, rng: rng, DT: DT, channels: channels, profile: profile, raceWall: raceWall, freeShare: freeShare };
})(window);
