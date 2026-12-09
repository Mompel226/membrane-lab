/* ============================================================
   mem-stage.js — how this lab puts a moving picture on the page.

   A picture is a canvas (the particles, the membranes and the cells: hundreds of moving things) under an svg (the names,
   on ruled level lines that end ON their parts: CircLearn.labels). Two users:

   MemFilm(cfg)   a step animation in its own card (WKit: shell, timeline, stepper, mount). While a step waits for the
                  reader the particles go on moving: particles never stop, at equilibrium either (0610 3.1.1). With Reduce
                  motion nothing moves and each step shows one still with every name. cfg.lines and cfg.sides: as MemView's.
   MemView(o)     a station's left picture, with its own buttons and read-outs, running while it is on the screen.

   A scene is { W, H, seek(t), to(t), idle(dt), draw(c, t, lay), labels(t), read?(t, pill) }: every frame is worked out from
   the scene's own time, so any moment can be drawn on demand (window.__memFreeze stops the idle motion for the tools).
   ============================================================ */
(function (global) {
  'use strict';
  var L = global.CircLearn, K = global.WKit;
  if (!L || !K) return;
  var h = L.h;

  /* The picture takes the whole width of its column, and its names stand in a band above it and a band below it, each
     joined to its part by one upright line that ends ON the part (Daniel, 5 Nov 2026: "put it at the top if you need it").
     Upright lines at different places cannot cross. On a phone each name is a numbered pin, with the words in a key. */
  /* o.lines: how many lines a name may take above and below the drawing (2 and 2; 0: no names there). o.sides: the titles
     of its sides stand in the band above ('in'), or over it in a row of their own ('over'), or in one line across ('line') */
  /* EDGE: how far every name stands inside its picture's edge, as a share of the names' font (10 px at 14 px). The names of a
     band had stood 3 px from the picture's top edge and 6 px from its foot, and a third line ran past it, cut (Daniel, 9 Dec 2026,
     of the Excretion Lab: "make sure that no labels are close to the edges ... in many, many diagrams"; tools/edge-names.mjs). A band
     holds its lines of names: from where their lines end to the top of their words, .38 fonts and 1.18 a line; a phone's pin, 1.44;
     the titles over the picture stand E below its top edge */
  var EDGE = 10 / 14;
  function frame(svg, bg, W, H, D, narrow, px, aspect, o) {
    var u = (W + 4) / D, f = px * u, ln = o.lines || [2, 2], E = f * EDGE;
    /* edge: the band is the picture's top ('T') or foot ('B'), and keeps E from it; under a row of titles or heads it does not.
       Below its line a name reaches 1.33 fonts and 1.18 a line more, so the foot's band is .23 of a font less than the top's */
    function band(n, edge) { return !n ? 2 : narrow ? f * (1.44 + EDGE) + 3 : f * ((edge === 'B' ? .152 : .38) + 1.18 * n + (edge ? EDGE : 0)) + 3; }
    /* the titles grow with the picture on a large screen */
    var k = narrow ? 1 : Math.max(1, Math.min(1.25, D / 760)), sd = !o.sides ? 0 : (narrow ? 62 : o.sides === 'line' ? 35 : 52) * k * u;
    var hd = o.heads && !narrow ? f * (1.3 + (sd ? 0 : EDGE)) : 0, top = band(ln[0], o.sides === 'in' || (!sd && !hd) ? 'T' : ''), bot = band(ln[1], 'B');
    var up = o.sides === 'in' ? Math.max(sd ? sd + E : 0, top) : sd + top + (sd ? E : 0);
    var vb = { x: -2, y: -up - hd, w: W + 4, h: H + up + bot + hd, bw: W, bh: H, ex: 0, hd: hd };
    /* aspect: the figure's shape (width over height). A picture made smaller by the height of its column stands in the
       middle of the figure, and the width beside it is its names' (25 Nov 2026: at 1101 to 1366 px in a short window the
       long names, "higher concentration of nitrate ions", were cut or ran over each other in bands as narrow as the drawing) */
    if (aspect && aspect * vb.h > vb.w) { vb.ex = (aspect * vb.h - vb.w) / 2; vb.x -= vb.ex; vb.w += 2 * vb.ex; }
    svg.setAttribute('viewBox', K.n1(vb.x) + ' ' + K.n1(vb.y) + ' ' + K.n1(vb.w) + ' ' + K.n1(vb.h));
    bg.setAttribute('x', vb.x); bg.setAttribute('y', vb.y); bg.setAttribute('width', vb.w); bg.setAttribute('height', vb.h);
    return { f: f, u: u, k: k, vb: vb, ln: ln, sd: sd, sides: o.sides, narrow: narrow, to: function (x, y) { return [x, y]; } };
  }
  /* a long name in a band breaks at its meaning ("partially permeable" over "membrane"), never in the middle of either part.
     Only the drawing is tied: the scene's words stay plain, so the reading time still counts every word */
  var FIRST_LINES = ['partially permeable', 'water fills', 'cytoplasm of a'];
  function tied(text) {
    var t = String(text).replace(/water potential/g, 'water\u00A0potential'), keep = function (x) { return x.replace(/ /g, '\u00A0'); };
    for (var i = 0; i < FIRST_LINES.length; i++) {
      var a = FIRST_LINES[i];
      if (t.indexOf(a + ' ') === 0) return keep(a) + ' ' + keep(t.slice(a.length + 1));
    }
    return t;
  }
  /* a name's real width, in the font its own class gives it (a higher or lower concentration is bolder), read from a
     name drawn for a moment off the page, and measured once at 100 px. A width is kept only once the page's own font has
     loaded, and every picture places its names again when it has (27 Nov 2026: measured in the stand-in font, a name a
     tenth narrower than its drawing stood past the picture's edge, "ir space, with oxygen") */
  var MC = null, MW = {}, MF = {}, AGAIN = [];
  function whenFonts(fn) { AGAIN.push(fn); }
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', function () {
    MW = {};
    AGAIN = AGAIN.filter(function (fn) { return fn() !== false; });
  });
  function fontOf(hl) {
    var k = hl === 'head' ? 'head' : hl ? 'hl' : 'n';
    if (MF[k]) return MF[k];
    var NS = 'http://www.w3.org/2000/svg', sv = document.createElementNS(NS, 'svg'), g = document.createElementNS(NS, 'g'), t = document.createElementNS(NS, 'text');
    sv.setAttribute('aria-hidden', 'true'); sv.style.cssText = 'position:absolute;left:-9999px;width:10px;height:10px';
    g.setAttribute('class', 'lb' + (hl === true ? ' lb--hi' : '')); t.setAttribute('class', hl === 'head' ? 'cellv__head' : 'lb__txt'); t.textContent = 'x';
    g.appendChild(t); sv.appendChild(g); document.body.appendChild(sv);
    var cs = global.getComputedStyle(t), f = (cs.fontWeight || 500) + ' 100px ' + (cs.fontFamily || 'sans-serif');
    document.body.removeChild(sv);
    return (MF[k] = f);
  }
  function measure(t, font, cls) {
    var hl = cls === 'head' ? 'head' : /lb--(hi|lo)/.test(cls || ''), k = (hl === 'head' ? 'H|' : hl ? 'h|' : 'n|') + t, v = MW[k];
    if (v == null) {
      if (!MC) MC = document.createElement('canvas').getContext('2d');
      var fnt = fontOf(hl);
      MC.font = fnt;
      v = MC.measureText(String(t)).width / 100;
      if (!document.fonts || !document.fonts.check || document.fonts.check(fnt.replace('100px', '16px'))) MW[k] = v;
    }
    return v * font + (/lb--chip/.test(cls || '') ? font * .9 : 0);          /* a name on its own colour: the colour stands a little past the words */
  }
  /* heads: the title of a whole thing in the picture ("plant cell", "animal cell"), in a row of its own above the names,
     over the middle of its thing and with no line, as a photograph's headings (27 Nov 2026: in a short window the plant
     cell's title, the nucleus, the outside solution and the cell membrane could not all stand over their own lines) */
  function headsSvg(lay, heads) {
    var vb = lay.vb, f = lay.f, lo = vb.x + 4, hi = vb.x + vb.w - 4;
    return heads.map(function (q) {
      var w = measure(q.text, f, 'head') * 1.06, x = Math.max(lo + w / 2, Math.min(hi - w / 2, q.x));
      return '<text class="cellv__head" x="' + K.n1(x) + '" y="' + K.n1(vb.y + lay.sd + f * (1.02 + EDGE)) + '" text-anchor="middle" style="font-size:' + K.n1(f) + 'px">' + L.esc(q.text) + '</text>';
    }).join('');
  }
  /* ---------- the titles of a picture's sides ----------
     Where a picture compares two sides (a higher and a lower concentration, a higher and a lower water potential), each side
     has its title over the whole of it, in a bar, its key words large: red is the higher, blue the lower, grey neither
     (Daniel, 30 Nov 2026: "you're showing these with labels that are very easy to miss ... make them more visible so the
     students immediately sees where is the lower water potential, where is the higher water potential"). A title is a label:
     tone 'hi', 'lo' or '', big (the key words), small (of what, and where), and the two ends of its side. Its `text` says it
     all, for the reading time and the tools. A `spot` is the same on a part inside the drawing, with the part's width. */
  function say(big, small) { return big.charAt(0).toLowerCase() + big.slice(1) + (small ? (/^(of|in|than) /.test(small) ? ' ' : ', ') + small : ''); }
  function title(id, tone, big, small, x0, x1) {
    return { id: id, text: say(big, small), big: big, small: small, span: [x0, x1], x: (x0 + x1) / 2, y: 0, side: 'T', cls: 'lb--title' + (tone ? ' lb--' + tone : '') };
  }
  function spot(id, tone, big, x, y, room) { return { id: id, text: say(big), big: big, spot: room, x: x, y: y, side: 'T', cls: 'lb--title' + (tone ? ' lb--' + tone : '') }; }
  function box(q, x, y, w, h, u, rows) {
    var H = rows.reduce(function (n, r) { return n + r.px * 1.2; }, 0), k = Math.min(1, (h / u - 7) / H), y0 = y + h / 2 - H * k * u / 2, least = 1e9, out = '';
    rows.forEach(function (r) {
      var p = r.px * k * u; y0 += p * 1.2; least = Math.min(least, p);
      out += r.parts.map(function (d, i) {
        return '<tspan class="' + (d.small ? 'lb__small' : 'lb__big') + '" ' + (i ? 'dx="' + K.n1(9 * u) + '"' : 'x="' + K.n1(x + w / 2) + '" y="' + K.n1(y0 - p * .31) + '"') + ' style="font-size:' + K.n1(d.px * k * u) + 'px">' + L.esc(d.t) + '</tspan>';
      }).join('');
    });
    return '<g class="lb ' + q.cls + '" data-lab="' + L.esc(q.id) + '" opacity="' + (q.op == null ? 1 : q.op) + '"><rect class="lb__bar" x="' + K.n1(x) + '" y="' + K.n1(y) + '" width="' + K.n1(w) + '" height="' + K.n1(h) + '" rx="' + K.n1(8 * u) + '"/>' +
      '<text class="lb__txt" text-anchor="middle" style="font-size:' + K.n1(least) + 'px">' + out + '</text></g>';
  }
  function titleSvg(lay, q, taken) {
    var u = lay.u, k = lay.k, vb = lay.vb, nar = lay.narrow, big = q.big, small = q.small || '', said = String(q.text).split(', then ');
    /* the still of a step in which a title changed says both, in order */
    if (said.length > 1) { big = said[0].charAt(0).toUpperCase() + said[0].slice(1) + ','; small = 'then ' + said[said.length - 1]; }
    if (q.spot) {
      /* one line where its part has the room (q.spot, its width), else two */
      var space = q.spot / u - 8, want = nar ? 12 : 15 * k, ls = measure(big, want, 'head') + 18 <= space ? [big] : big.replace(' ', '|').split('|');
      var wide = function (px) { return Math.max.apply(null, ls.map(function (t) { return measure(t, px, 'head'); })) + 16; };
      /* a part too small for its words (a phone's plasmolysed cell) keeps its title in the bar over the picture only */
      if (wide(11.5) > space + 8) return '';
      var ps = Math.max(11.5, Math.min(want, 15 * (space - 16) / (wide(15) - 16))), ws = wide(ps), hs = ls.length * ps * 1.2 + 10;
      return box(q, q.x - ws * u / 2, q.y - hs * u / 2, ws * u, hs * u, u, ls.map(function (t) { return { px: ps, parts: [{ t: t, px: ps }] }; }));
    }
    /* its side, less the room a name of the band above needs (the divider's, the membrane's) */
    var x0 = q.span[0], x1 = q.span[1], mid = (x0 + x1) / 2;
    taken.forEach(function (n) { if (n[1] > x0 && n[0] < x1) { if ((n[0] + n[1]) / 2 > mid) x1 = Math.min(x1, n[0] - 7 * u); else x0 = Math.max(x0, n[1] + 7 * u); } });
    var w = x1 - x0, h = lay.sd - 5 * u, y = lay.sides === 'in' ? -h - 4 * u : vb.y + u + lay.f * EDGE, room = w / u - 18, rows;
    function fit(t, want, least, kind) { return Math.max(least, Math.min(want, room / measure(t, 1, kind))); }
    if (lay.sides === 'line' && !nar) {
      var kl = Math.min(k, room / (measure(big, 18, 'head') + measure(small, 14, 'lb--hi') + 9));
      rows = [{ px: 18 * kl, parts: [{ t: big, px: 18 * kl }, { t: small, px: 14 * kl, small: true }] }];
    } else {
      var pp = nar ? (/, /.test(small) ? 12 : fit(small, 12, 11, 'lb--hi')) : fit(small, 14 * k, 12.2, 'lb--hi'), sm = !small ? [] : measure(small, pp, 'lb--hi') <= room + 1 ? [small] : small.replace(', ', ',|').split('|');
      /* on a phone a line too long for its bar is made smaller to fit it, down to 9.6 px, so that its words stay inside the bar
         and away from the picture's edge ("concentrated solution" had stood 5 px from it, at 11 px; tools/edge-names.mjs, 10 Dec 2026) */
      if (nar && sm.length) pp = Math.max(9.6, Math.min(pp, Math.min.apply(null, sm.map(function (t) { return (room + 1) / measure(t, 1, 'lb--hi'); }))));
      /* on a phone a long title breaks after its place ("Outside the cell:"), or after its first word ("Higher" over "water
         potential"), where its words would not fit their bar even at their smallest (1 Dec 2026: cut at both ends in a film) */
      var bigs = nar && measure(big, 13, 'head') > room ? big.replace(': ', ':|').split('|') : [big];
      if (nar && bigs.length === 1 && measure(big, 11.5, 'head') > room + 6) bigs = big.replace(' ', '|').split('|');
      rows = bigs.map(function (t) { var pb = fit(t, nar ? 16 : 19 * k, nar ? 11.5 : 13, 'head'); return { px: pb, parts: [{ t: t, px: pb }] }; }).concat(sm.map(function (t) { return { px: pp, parts: [{ t: t, px: pp, small: true }] }; }));
    }
    return box(q, x0, y, w, h, u, rows);
  }
  function putNames(lay, items, narrow, key) {
    var heads = narrow || !lay.vb.hd ? [] : items.filter(function (q) { return q.head; });
    if (heads.length) items = items.filter(function (q) { return !q.head; });
    var titles = items.filter(function (q) { return q.span || q.spot; });
    if (titles.length) items = items.filter(function (q) { return !q.span && !q.spot; });
    /* every name at least E inside the picture: a side name's words reach .13 of a font above its row and to its row's foot */
    var vb = lay.vb, ex = vb.ex || 0, E = lay.f * EDGE, o = { items: items, left: -2, right: vb.bw + 2, font: lay.f, top: vb.y + E + lay.f * .13, bottom: vb.y + vb.h - E, bandT: -3, bandB: vb.bh + 3, bandL: vb.x + E, bandR: vb.x + vb.w - E };
    function titlesSvg(taken) { return titles.map(function (q) { return titleSvg(lay, q, taken); }).join(''); }
    if (narrow) {
      /* on a phone a side name is a numbered pin inside the picture's edge, E from it (a pin stands 1.44 fonts and 8 units out from its margin) */
      var pr = lay.f * .72; o.left = Math.max(o.left, 2 * pr + 10 + E); o.right = Math.min(o.right, vb.bw - 2 * pr - 10 - E);
      var P = L.pinLabels(Object.assign({}, o, { gap: 4 }));
      if (key) { key.hidden = !P.order.length; key.innerHTML = P.order.map(function (q) { return '<li><b>' + q.n + '</b> ' + L.esc(q.text) + '</li>'; }).join(''); }
      return titlesSvg([]) + P.svg;
    }
    if (key) key.hidden = true;
    o.items = items.map(function (q) { return Object.assign({}, q, { text: tied(q.text) }); });
    /* a band whose names cannot all stand clear of each other at this size has them a little smaller, down to .875 of
       their size (12.25 px on the screen or more), before any would run over another */
    var f0 = lay.f, f = f0;
    function bandOf(sd, ff) {
      var it = o.items.filter(function (q) { return q.side === sd && !q.hidden; });
      return L.labelBand(it, { font: ff, bandL: o.bandL, bandR: o.bandR, left: o.left, right: o.right, lines: lay.ln[sd === 'T' ? 0 : 1], measure: measure });
    }
    function fits(ff) { return bandOf('T', ff).fits && bandOf('B', ff).fits; }
    if (!fits(f0)) { f = f0; for (var k = 1; k <= 5; k++) if (fits(f0 * (1 - .025 * k))) { f = f0 * (1 - .025 * k); break; } }
    var taken = lay.sides === 'in' ? bandOf('T', f).at.map(function (a) { return [a.c - a.w / 2, a.c + a.w / 2]; }) : [];
    /* each band with its own number of lines */
    var names = ['T', 'B'].map(function (sd, i) {
      return L.labels(Object.assign({}, o, { items: o.items.filter(function (q) { return q.side === sd; }), font: f, gap: 6, width: 150, lines: lay.ln[i], measure: measure }));
    }).join('');
    return titlesSvg(taken) + names + headsSvg(lay, heads);
  }

  /* the canvas under an svg: both show the same model units */
  function attach(svg) {
    var screen = h('div', 'mm__screen');
    svg.parentNode.insertBefore(screen, svg);
    var cv = document.createElement('canvas'); cv.className = 'mm__cv'; cv.setAttribute('aria-hidden', 'true');
    screen.appendChild(cv); screen.appendChild(svg);
    var g = cv.getContext('2d');
    function begin() {
      var m = svg.getScreenCTM(); if (!m) return null;
      var r = cv.getBoundingClientRect(); if (!r.width || !r.height) return null;
      var dpr = Math.min(2, global.devicePixelRatio || 1), w = Math.round(r.width * dpr), hh = Math.round(r.height * dpr);
      if (cv.width !== w || cv.height !== hh) { cv.width = w; cv.height = hh; }
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, hh);
      g.setTransform(m.a * dpr, 0, 0, m.d * dpr, (m.e - r.left) * dpr, (m.f - r.top) * dpr);
      return g;
    }
    return { screen: screen, canvas: cv, begin: begin };
  }

  /* ---------- a step animation in a card ---------- */
  function MemFilm(cfg) {
    return function (spec) {
      var title = spec.title || cfg.title;
      var S = K.shell(spec, 'mf', title, cfg.aria, cfg.pills || []);
      var svg = S.svg, NSV = K.NS;
      var bg = document.createElementNS(NSV, 'rect'); bg.setAttribute('class', 'mf__bg'); svg.appendChild(bg);
      var model = document.createElementNS(NSV, 'g'); svg.appendChild(model);
      var gLab = document.createElementNS(NSV, 'g'); svg.appendChild(gLab);
      var lay = null, narrow = false, key = K.pinKey(S);
      var stage = attach(svg), scene = cfg.make();
      /* a sentence card that only repeated a step is merged into it (Daniel, 27 and 28 Nov 2026: "you're not removing
         information necessarily, you're just kind of merging everything within the animation button"; app.js `inFilm`).
         spec.cards[i] = { html: [its sentences, marked], head? }: they stand where the step's own line marked 'card' (the
         words the card said) stood, or first; the step's other lines stay, because they add to the card; with `head` the
         step takes the card's heading. Without cards the film keeps every line of its own */
      var steps = !spec.cards ? cfg.steps : cfg.steps.map(function (st, i) {
        var c = spec.cards[i]; if (!c) return st;
        var o = {}, k, mine = c.html.map(function (x) { return ['ig', x, 'html']; }), out = [], put = false;
        for (k in st) o[k] = st[k];
        (st.p || []).forEach(function (q) { if (q[2] === 'card') { if (!put) { out = out.concat(mine); put = true; } } else out.push(q); });
        o.p = put ? out : mine.concat(out);
        if (c.head) o.h = c.head;
        return o;
      });
      /* the film runs in real seconds: the step bar's bands are the seconds each step lasts, then the reading time of its names, and
         of its IGCSE lines, at 120 words a minute (memory animations-wait-for-the-reader: about 120 for pupils who read English as a
         second language): Play all stays on a step until both can be read (Daniel, 2 Dec 2026). A single step still stops where its
         motion stops and waits for Next step */
      function words(x) { return String(x).replace(/<[^>]*>/g, ' ').replace(/\*\*/g, '').split(/\s+/).filter(Boolean).length; }
      /* an IB, IB HL or beyond line counts too while the IB-and-beyond switch shows it (js/extras.js: html.no-extras hides them), at
         240 words a minute: it is read by fewer pupils, and they read faster (an independent reader, 2 Dec 2026: with the switch on,
         "the IB and BEYOND lines add no time") */
      function readOf(st) {
        if (!st) return 0;
        if (!Array.isArray(st.p)) return .5 * words(st.p || '');
        var extra = !document.documentElement.classList.contains('no-extras');
        return st.p.reduce(function (a, q) { return a + (q[0] === 'ig' ? .5 * words(q[1]) : extra ? .25 * words(q[1]) : 0); }, 0);
      }
      var TL = K.timeline(cfg.M, 1, null, title, function (m) { return scene.labels(m).map(function (q) { return q.text; }); }, function (i) { return readOf(steps[i]); }), clock = TL.clock;
      var itemsAt = K.itemsOf(function () { return lay; }, function (tt) { return scene.labels(clock(tt)); }, true), memo = {};
      var exact = false, raf = null, tsLast = null, sp, clockWas = -1;

      function canvasOnly(t) { var c = stage.begin(); if (c && lay) scene.draw(c, t, lay); }
      function draw(tt, still) {
        var t = clock(tt);
        if (still || exact) { scene.seek(t); exact = false; } else scene.to(t);
        canvasOnly(t);
        var items = L.stillItems(still, itemsAt, itemsAt(tt), tt, memo, narrow + '|' + lay.f);
        gLab.innerHTML = putNames(lay, items, narrow, key);
        if (scene.read) scene.read(t, S.pill);
        if (!raf && !still && !L.still() && !global.__memFreeze) raf = requestAnimationFrame(amble);
      }
      /* the particles go on moving while the step waits for the reader */
      function amble(ts) {
        raf = null;
        if (!S.box.isConnected || global.__memFreeze || L.still()) { tsLast = null; return; }
        var card = S.box.closest ? S.box.closest('.xcard') : null;
        if ((card && !card.classList.contains('is-open')) || S.box.hidden) { tsLast = null; return; }
        /* a step that waits for the reader, or Play all's reading time at the end of a step: the story stands still */
        var now = sp ? clock(sp.time()) : 0, waiting = sp && sp.time() > 0 && (!sp.playing() || Math.abs(now - clockWas) < 1e-6);
        clockWas = now;
        if (waiting) {
          var dt = tsLast == null ? 0 : Math.min(.05, (ts - tsLast) / 1000);
          if (dt > 0) { scene.idle(dt); canvasOnly(now); if (scene.read) scene.read(now, S.pill); }
        }
        tsLast = ts;
        raf = requestAnimationFrame(amble);
      }
      sp = L.stepper({ steps: K.readerSteps(steps, TL.R), end: TL.end, render: draw, flow: TL.flow, stills: K.stillsOf(steps, TL) });
      var box = K.mount(S, sp, 'mf', cfg.key ? [{ key: cfg.key }].concat(cfg.notes || []) : (cfg.notes || []), function (Dw, nar, room) {
        narrow = nar;
        lay = frame(svg, bg, scene.W, scene.H, Dw, nar, 14.5, 0, cfg);
        /* room: the height the picture's column leaves it (WKit.mount). A taller drawing is made smaller to fit, in the
           middle of the width, and its names keep their size and may stand in the width beside it (as MemView's) */
        var want = Dw * lay.vb.h / lay.vb.w;
        if (room >= 120 && room < want - 1) lay = frame(svg, bg, scene.W, scene.H, room * lay.vb.w / lay.vb.h, nar, 14.5, Dw / room, cfg);
      });
      var seek0 = box.__seek, wasIn = false;
      box.__seek = function (t) { exact = true; return seek0(t); };
      whenFonts(function () { if (box.isConnected) { wasIn = true; sp.paint(sp.time()); return true; } return !wasIn; });
      return box;
    };
  }

  /* ---------- a station's left picture ----------
     o = { scene, cls?, buttons?: [[id, label]], say(state)?, read?: [[key, label, icon?, words behind the icon?]], cL, cR,
         lines? (how many lines a name may take, [above, below]), sides? (where the titles of its sides stand: see frame),
         heads? (a row of headings above the names: the scene's labels marked head: true),
         key?: { all: [[kind, name], …], sets: [[name, …], …] (what each state shows), now() (the names shown now) } }
     returns { el, setButtons(id), repaint(), labels(), stage: ... } for a view to wrap in Views.add */
  function MemView(o) {
    var root = h('div', 'memv ' + (o.cls || ''));
    var bar = h('div', 'vbar memv__bar');
    bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', o.barLabel || 'What to show');
    var btn = {};
    (o.buttons || []).forEach(function (b) {
      var x = h('button', 'memv__btn' + (b[2] ? ' ' + b[2] : ''), b[1]); x.type = 'button'; x.setAttribute('data-b', b[0]);
      x.addEventListener('click', function () { if (o.onButton) o.onButton(b[0]); });
      btn[b[0]] = x; bar.appendChild(x);
    });
    /* the words that say what the buttons do, before a row of two or more choices of picture (Daniel, 28 Nov 2026: "make it
       more obvious that the students can change between images"; his choice B) */
    if ((o.buttons || []).length && global.PicButtons) global.PicButtons.mark(bar);
    if (!(o.buttons || []).length) bar.hidden = true;
    var fig = h('figure', 'memv__fig');
    var svg = document.createElementNS(K.NS, 'svg');
    svg.setAttribute('class', 'memv__svg'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', o.aria || '');
    var bg = document.createElementNS(K.NS, 'rect'); bg.setAttribute('class', 'mf__bg'); svg.appendChild(bg);
    var model = document.createElementNS(K.NS, 'g'); svg.appendChild(model);
    var gLab = document.createElementNS(K.NS, 'g'); svg.appendChild(gLab);
    fig.appendChild(svg);
    var read = h('div', 'memv__read' + ((o.read || []).length < 3 ? ' memv__read--short' : ''));   /* two counters need one row on a laptop: the picture keeps that height */
    /* the key: a drawn sample of each thing in the picture beside its name, only what the picture shows now
       (Daniel, 22 Nov 2026: "add a key, okay, with the icons. It's more clear, and avoid repetition") */
    var keyEl = o.key ? K.keyOf(o.key.all) : null, keyWas = null, keyW = 0;
    if (keyEl) keyEl.classList.add('memv__key');
    root.appendChild(bar); root.appendChild(fig);
    if (keyEl) root.appendChild(keyEl);
    if (o.read) root.appendChild(read);
    var pillEl = {};
    (o.read || []).forEach(function (p) {
      var el = h('span', 'memv__pill', '<b>' + p[1] + '</b> ' + (p[2] ? K.swatch(p[2]) + ' ' : '') + '<i></i>' + (p[3] ? '<span class="memv__vh"> ' + p[3] + '</span>' : '')); el.setAttribute('data-k', p[0]); pillEl[p[0]] = el; read.appendChild(el);
    });
    function pill(k, text, tone, label) {
      var el = pillEl[k]; if (!el) return;
      var i = el.querySelector('i'); if (i.textContent !== text) i.textContent = text;
      if (label) { var bb = el.querySelector('b'); if (bb.textContent !== label) bb.textContent = label; }
      el.className = 'memv__pill' + (tone ? ' is-' + tone : '');
    }
    var pk = h('ol', 'pinkey'); pk.hidden = true; root.appendChild(pk);
    var stage = attach(svg), lay = null, narrow = false, lastKey = '', running = false, raf = null, tsLast = null, scene = o.scene;
    var namesT = 0, pinW = 0, pinMax = 0;

    function showKey(names) {
      if (!keyEl) return;
      var id = names.join('|'); if (id === keyWas) return; keyWas = id;
      Array.prototype.forEach.call(keyEl.children, function (li) { li.hidden = names.indexOf(li.textContent) < 0; });
    }
    /* the key keeps the height of its fullest state, so the picture never jumps when an arrow appears */
    function sizeKey() {
      keyEl.style.minHeight = '';
      var mx = 0;
      o.key.sets.forEach(function (s) { showKey(s); mx = Math.max(mx, keyEl.offsetHeight); });
      keyEl.style.minHeight = mx + 'px';
      showKey(o.key.now());
    }
    function layout() {
      var rw = fig.getBoundingClientRect().width, H0 = root.clientHeight; if (!rw || !H0) return false;
      if (keyEl && Math.round(rw) !== keyW) { keyW = Math.round(rw); sizeKey(); }
      /* the counters and the key can take another row when the words change: the picture then makes room for them */
      var key = Math.round(rw) + 'x' + Math.round(H0) + 'x' + (o.read ? read.offsetHeight : 0) + 'x' + (pk.hidden ? 0 : pk.offsetHeight) + 'x' + (keyEl ? keyEl.offsetHeight : 0);
      if (key === lastKey && lay) return true;
      lastKey = key; narrow = rw < 440;
      var cs = global.getComputedStyle(root), pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom), gap = parseFloat(cs.rowGap) || 6;
      var room = H0 - pad - (bar.hidden ? 0 : bar.offsetHeight + gap) - (keyEl ? keyEl.offsetHeight + gap : 0) - (o.read ? read.offsetHeight + gap : 0) - (pk.hidden ? 0 : pk.offsetHeight + gap);
      lay = frame(svg, bg, scene.W, scene.H, rw, narrow, 14, 0, o);
      var want = rw * lay.vb.h / lay.vb.w;
      /* on a phone the picture scrolls with the page, whatever its height; in a column it fits the room there is */
      var fits = (global.matchMedia && global.matchMedia('(max-width: 1000px)').matches) || room < 120 ? want : Math.min(room, want);
      fig.style.height = Math.round(fits) + 'px';
      /* a picture limited by the height of its column: the names keep their size on the screen all the same, and may stand
         in the width beside the drawing */
      if (fits < want - 1) lay = frame(svg, bg, scene.W, scene.H, fits * lay.vb.w / lay.vb.h, narrow, 14, rw / fits, o);
      return true;
    }
    function names() {
      if (!lay) return;
      var items = scene.labels().map(function (q) {
        var p = lay.to(q.x, q.y), it = { id: q.id, text: q.text, x: p[0], y: p[1], side: q.side, pri: q.pri, cls: q.cls, head: q.head, span: q.span, spot: q.spot, big: q.big, small: q.small };
        if (q.alts) it.alts = q.alts.map(function (a) { return lay.to(a[0], a[1]); });
        return it;
      });
      gLab.innerHTML = putNames(lay, items, narrow, pk);
      /* the numbered names keep the height of their fullest state at this width, so the picture does not jump between buttons */
      if (!pk.hidden) {
        var w = Math.round(fig.getBoundingClientRect().width);
        if (w !== pinW) { pinW = w; pinMax = 0; pk.style.minHeight = ''; }
        pinMax = Math.max(pinMax, pk.offsetHeight); pk.style.minHeight = pinMax + 'px';
      }
    }
    function paint() {
      var was = lastKey;
      if (keyEl) showKey(o.key.now());
      if (!layout()) return;
      var c = stage.begin(); if (c) scene.draw(c, lay);
      if (scene.read) scene.read(pill);
      if (was && lastKey !== was) names();   /* the picture changed size: its names follow it */
    }
    function full() { lastKey = ''; if (layout()) { paint(); names(); } }
    function loop(ts) {
      raf = null;
      if (!running) return;
      if (!root.isConnected || root.closest('[hidden]')) { tsLast = null; raf = requestAnimationFrame(loop); return; }
      var dt = tsLast == null ? 1 / 60 : Math.min(.05, (ts - tsLast) / 1000); tsLast = ts;
      if (!L.still() && !global.__memFreeze) {
        scene.tick(dt); paint();
        if (o.liveNames && (namesT += dt) > .22) { namesT = 0; names(); }   /* a name on a moving part moves with it */
      }
      raf = requestAnimationFrame(loop);
    }
    var ro = global.ResizeObserver ? new ResizeObserver(function () { if (root.isConnected) full(); }) : null, wasIn = false;
    /* the button row too: it settles to one row after the first drawing (labs-shared/picbuttons fits its words), and the
       picture must then take the room it gives back (29 Nov 2026: the anaerobic picture stayed 35 px short) */
    if (ro) { ro.observe(root); ro.observe(bar); }
    whenFonts(function () { if (root.isConnected) { wasIn = true; full(); return true; } return !wasIn; });
    return {
      el: root, pill: pill, names: names, paint: paint, full: full,
      press: function (id) { Object.keys(btn).forEach(function (k) { if (!/memv__btn--act/.test(btn[k].className)) btn[k].setAttribute('aria-pressed', k === id ? 'true' : 'false'); }); },
      button: function (id) { return btn[id]; },
      start: function () { running = true; tsLast = null; if (!raf) raf = requestAnimationFrame(loop); full(); },
      stop: function () { running = false; if (raf) cancelAnimationFrame(raf); raf = null; },
      isStill: function () { return L.still(); }
    };
  }

  global.MemStage = { attach: attach, title: title, spot: spot };
  global.MemFilm = MemFilm;
  global.MemView = MemView;
})(window);
