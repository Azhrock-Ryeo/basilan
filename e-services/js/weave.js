/* =========================================================
   weave.js · generative weave, inspired by Yakan weaving
   (geometric diamonds, zigzags and stripes; not a named
   traditional design). Canvas 2D, no dependencies.
   Copied from concept 03 (Yakan). In concept 04 the scroll
   value also turns the cloth into the map: every row draws
   closed and thins into one thread, then each thread bends
   into a real contour line of the terrain (RAAYAT.contours,
   projected with the terrain camera) before the canvas hands
   over to the WebGL island underneath.
   ========================================================= */
(function () {
  'use strict';

  // palette: 0 night, 1 cream, 2 gold, 3 red, 4 blue, 5 green, 6 deep green, 7 light blue
  var PAL = ['#141A17', '#F3E9D2', '#E0A823', '#C3292E', '#1E3E9A', '#0B5D3B', '#06311F', '#3C66D6'];

  function mod(a, n) { return ((a % n) + n) % n; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 4); }
  function easeInOut(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function rgb(hex) { var n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function hash(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  /* ---- the band pattern: repeating every 26 rows ---- */
  function motif(c, r, rc) {
    var y = mod(r - rc + 13, 26);
    var k = Math.floor(c / 14);
    var swapR = mod(k, 2) === 1;
    switch (y) {
      case 0: case 25: return 0;
      case 1: return 2;
      case 2: return 3;
      case 3: return 0;
      case 8: return 1;
      case 9: return 4;
      case 17: return 4;
      case 18: return 1;
      case 22: return 0;
      case 23: return 3;
      case 24: return 2;
    }
    if (y >= 4 && y <= 7) {                    // zigzag band
      var yy = y - 4, z = Math.abs(mod(c, 6) - 3);
      if (z === yy) return 2;
      return z < yy ? 5 : 0;
    }
    if (y >= 19 && y <= 21) {                  // mirrored zigzag
      var y2 = 21 - y, z2 = Math.abs(mod(c + 3, 6) - 3);
      if (z2 === y2) return 2;
      return z2 < y2 ? 3 : 0;
    }
    // diamond band rows 10..16, centre at 13
    var u = mod(c, 14) - 7, v = y - 13;
    var d = Math.abs(u) + Math.abs(v);
    var rings = [2, 3, 1, 3, 0, 4, 4, 1, 4, 4, 0];
    var col = rings[Math.min(d, 10)];
    if (d === 7 && v === 0) col = 2;             // side hooks
    if (swapR && col === 3) col = 5;
    return col;
  }

  /* ---- tile atlas: one woven cell per colour, two over/under variants ---- */
  function buildAtlas(cs, dpr) {
    var s = Math.max(2, Math.round(cs * dpr));
    var a = document.createElement('canvas');
    a.width = s * PAL.length; a.height = s * 2;
    var g = a.getContext('2d');
    for (var i = 0; i < PAL.length; i++) {
      for (var v = 0; v < 2; v++) {
        var x = i * s, y = v * s;
        g.fillStyle = PAL[i];
        g.fillRect(x, y, s, s);
        var grad;
        if (v === 0) { // weft over: horizontal shading
          grad = g.createLinearGradient(0, y, 0, y + s);
        } else {       // warp over: vertical shading
          grad = g.createLinearGradient(x, 0, x + s, 0);
        }
        grad.addColorStop(0, 'rgba(255,255,255,0.22)');
        grad.addColorStop(0.35, 'rgba(255,255,255,0.04)');
        grad.addColorStop(0.7, 'rgba(0,0,0,0.06)');
        grad.addColorStop(1, 'rgba(0,0,0,0.38)');
        g.fillStyle = grad;
        g.fillRect(x, y, s, s);
        // thread fibres
        g.fillStyle = 'rgba(0,0,0,0.12)';
        var n = 3;
        for (var f = 1; f < n; f++) {
          if (v === 0) g.fillRect(x, y + Math.round(s * f / n), s, Math.max(1, dpr * .5));
          else g.fillRect(x + Math.round(s * f / n), y, Math.max(1, dpr * .5), s);
        }
        // gap between cells
        g.fillStyle = 'rgba(8,10,9,0.55)';
        g.fillRect(x, y, s, Math.max(1, Math.round(dpr * .6)));
        g.fillRect(x, y, Math.max(1, Math.round(dpr * .6)), s);
      }
    }
    return { canvas: a, s: s };
  }

  /* =========================================================
     Hero engine
     ========================================================= */
  function Hero(canvas, hero, content, opts) {
    opts = opts || {};
    var ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return null;
    var reduce = !!opts.reduce;
    var self = this;
    var W = 0, H = 0, dpr = 1, cs = 16, cols = 0, rows = 0, ox = 0, oy = 0, rc = 0;
    var grid = null, rowHalf = null, rowStart = null, rowDir = null, atlas = null;
    var t0 = performance.now();
    var stagger = .03, dur = .9, lagK = .0028, warpT = .35, tOpen = 2.6, openDur = 1.5;
    var pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999, s: 0, ts: 0 };
    var ripples = [];
    var scroll = 0, vel = 0;
    var opened = false;
    var lastDrawStatic = false;
    var rowYarn = null, strands = null, strandArcs = null, projected = null;

    // the colour a row reads as once it is a single thread: its most common bright yarn
    function yarnOf(r) {
      var n = [0, 0, 0, 0, 0, 0, 0, 0], best = 2, i;
      for (i = 0; i < cols; i++) n[grid[r * cols + i]]++;
      n[0] = n[6] = 0;
      for (i = 1; i < 8; i++) if (n[i] > n[best]) best = i;
      return rgb(PAL[best === 4 ? 7 : best]);    // the dark blue is too faint as a thin line
    }

    // Pair rows with contour arcs, both ordered top to bottom so threads do not cross.
    // Spare rows share an arc, spare arcs split off a row as an extra ply.
    function pairStrands(arcs) {
      strandArcs = arcs;
      strands = [];
      var n = Math.max(rows, arcs.length);
      for (var i = 0; i < n; i++) {
        strands.push({ row: Math.floor(i * rows / n), arc: arcs.length ? Math.floor(i * arcs.length / n) : -1 });
      }
      projected = arcs.map(function (a) { return new Float32Array(a.pts.length / 3 * 2); });
    }

    // contour points (world space) to canvas pixels, through the live terrain camera
    function projectArcs(arcs, T) {
      var m = T.matrix, w = T.canvas.clientWidth || W, h = T.canvas.clientHeight || H;
      for (var a = 0; a < arcs.length; a++) {
        var p = arcs[a].pts, out = projected[a];
        for (var i = 0, j = 0; i < p.length; i += 3, j += 2) {
          var x = p[i], y = p[i + 1], z = p[i + 2];
          var iw = 1 / (m[3] * x + m[7] * y + m[11] * z + m[15]);
          out[j] = ((m[0] * x + m[4] * y + m[8] * z + m[12]) * iw * .5 + .5) * w;
          out[j + 1] = (.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) * iw * .5) * h;
        }
      }
    }

    // each row's scroll timing: the summit rows lead, the edges follow
    function rowThin(r, sp) { var d = Math.abs(r - rc) / rc; return smooth(.03 + .08 * d, .36 + .08 * d, sp); }
    function rowBend(r, sp) { var d = Math.abs(r - rc) / rc; return easeInOut(clamp((sp - .28 - .1 * d) / .48, 0, 1)); }

    function drawStrands(sp, time, galpha) {
      var T = window.RAAYAT && window.RAAYAT.contours;
      var arcs = T && T.matrix ? T.arcs : [];
      if (!strands || strandArcs !== arcs && (arcs.length || strandArcs.length)) pairStrands(arcs);
      if (arcs.length && sp > .27) projectArcs(arcs, T);
      ctx.lineJoin = 'round';
      for (var i = 0; i < strands.length; i++) {
        var s = strands[i], r = s.row;
        var a = smooth(.15, .75, rowThin(r, sp));
        if (a <= 0) continue;
        var arc = s.arc >= 0 ? arcs[s.arc] : null;
        var b = arc ? rowBend(r, sp) : 0;
        var y0 = oy + r * cs + cs / 2, yarn = rowYarn[r];
        var sway = (1 - b) * a * cs * .22;
        ctx.globalAlpha = galpha * a;
        if (arc) {
          var k = smooth(.5, 1, b), to = arc.rgb;
          ctx.strokeStyle = 'rgb(' + Math.round(yarn[0] + (to[0] - yarn[0]) * k) + ',' + Math.round(yarn[1] + (to[1] - yarn[1]) * k) + ',' + Math.round(yarn[2] + (to[2] - yarn[2]) * k) + ')';
          ctx.lineWidth = 2 + (arc.width - 2) * k;
        } else {
          ctx.strokeStyle = 'rgb(' + yarn.join(',') + ')';
          ctx.lineWidth = 2;
        }
        ctx.beginPath();
        var q = arc ? projected[s.arc] : null, n = q ? q.length / 2 : 48;
        for (var j = 0; j < n; j++) {
          var u = j / (n - 1);
          var x = u * W, y = y0 + Math.sin(u * 9 + time * 1.1 + r * .55) * sway;
          if (b > 0) { x += (q[j * 2] - x) * b; y += (q[j * 2 + 1] - y) * b; }
          if (j) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = galpha;
    }

    function layout() {
      var r = hero.getBoundingClientRect();
      W = Math.max(1, Math.round(r.width));
      H = Math.max(1, Math.round(r.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      cs = Math.round(clamp(W / 66, 11, 22));
      cols = Math.ceil(W / cs) + 2;
      rows = Math.ceil(H / cs) + 1;
      ox = Math.round((W - cols * cs) / 2);
      oy = Math.round((H - rows * cs) / 2);
      rc = Math.floor(rows / 2);
      grid = new Uint8Array(cols * rows);
      for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) grid[y * cols + x] = motif(x - Math.floor(cols / 2), y, rc);
      rowYarn = [];
      for (var ry = 0; ry < rows; ry++) rowYarn.push(yarnOf(ry));
      strands = null;
      atlas = buildAtlas(cs, dpr);
      stagger = Math.min(.034, 1.25 / rows);
      rowStart = new Float32Array(rows); rowDir = new Int8Array(rows);
      for (var j = 0; j < rows; j++) {
        rowStart[j] = warpT + j * stagger + hash(j) * .08;
        rowDir[j] = j % 2 ? 1 : -1;
      }
      tOpen = warpT + rows * stagger + dur + cols * lagK * .6;
      measureGap();
    }

    function measureGap() {
      var hr = hero.getBoundingClientRect();
      var b = content.getBoundingClientRect();
      var pad = cs * 1.3;
      var x0 = b.left - hr.left, x1 = b.right - hr.left;
      var y0 = b.top - hr.top - pad, y1 = b.bottom - hr.top + pad;
      var halfMax = Math.ceil(((x1 - x0) / 2 + pad) / cs) * cs;
      halfMax = Math.min(halfMax, W / 2 + cs);
      var step = Math.max(cs * 2, Math.ceil(halfMax / 6 / cs) * cs);
      rowHalf = new Float32Array(rows);
      for (var r = 0; r < rows; r++) {
        var cy = oy + r * cs + cs / 2, h;
        if (cy >= y0 && cy <= y1) h = halfMax;
        else {
          var k = cy < y0 ? Math.ceil((y0 - cy) / cs) : Math.ceil((cy - y1) / cs);
          h = Math.max(0, halfMax - k * step);
        }
        rowHalf[r] = h;
      }
    }

    function draw(now) {
      var t = reduce ? 99 : (now - t0) / 1000;
      var time = now / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      // smooth pointer
      pointer.x += (pointer.tx - pointer.x) * .16;
      pointer.y += (pointer.ty - pointer.y) * .16;
      pointer.s += (pointer.ts - pointer.s) * .08;
      pointer.ts *= .985;
      vel *= .9;

      var o = reduce ? 1 : easeInOut(clamp((t - tOpen) / openDur, 0, 1));
      if (!opened && (o > .3 || reduce)) { opened = true; hero.classList.add('is-open'); }

      var sp = reduce ? 0 : scroll;
      var galpha = 1 - smooth(.86, .98, sp);     // the aligned WebGL contours take over
      if (galpha <= .002) return;
      ctx.globalAlpha = galpha;
      if (sp > .03) drawStrands(sp, time, galpha);

      // warp threads (loom set-up)
      var wp = reduce ? 1 : clamp(t / .6, 0, 1);
      if (wp < 1 || t < tOpen) {
        ctx.fillStyle = 'rgba(243,233,210,0.10)';
        var wh = H * easeOut(wp);
        for (var c0 = 0; c0 < cols; c0 += 2) ctx.fillRect(ox + c0 * cs + cs / 2, 0, 1, wh);
      }

      var cx = W / 2;
      var bc = Math.ceil((cx - ox - cs / 2) / cs), bx = ox + bc * cs;
      var px = pointer.x, py = pointer.y, ps = pointer.s;
      var sig = Math.max(90, W * .08), sig2 = 2 * sig * sig, R2 = 9 * sig * sig;
      var amp = Math.min(Math.abs(vel) * .35, 12);
      var img = atlas.canvas, S = atlas.s;
      var rip = ripples, nr = rip.length;

      for (var r = 0; r < rows; r++) {
        var y0 = oy + r * cs;
        var dir = rowDir[r];
        var st = rowStart[r];
        // scrolling: the row narrows to a thread and draws closed over the fading title
        var th = sp > 0 ? rowThin(r, sp) : 0;
        var cellA = 1 - smooth(.6, 1, th);
        if (cellA <= 0) continue;
        ctx.globalAlpha = galpha * cellA;
        var thin = 1 - th * .88;
        var hh = cs * thin, hy = (cs - hh) / 2;
        var half = rowHalf[r] * o * (1 - smooth(.35, 1, th));
        var rowDone = t > st + dur + cols * lagK;
        var trailX = null;
        var baseIdx = r * cols;

        for (var c = 0; c < cols; c++) {
          var lead = dir < 0 ? c : (cols - 1 - c);
          var p = rowDone ? 1 : clamp((t - st - (cols - 1 - lead) * lagK) / dur, 0, 1);
          if (p <= 0) continue;
          var e = easeOut(p);
          var x = ox + c * cs;
          var dx = (1 - e) * dir * (W + cs * 8);
          var side = (x + cs / 2) < cx ? -1 : 1;
          dx += side * half;
          var dy = 0, sc = 1;

          if (o > 0) dy += Math.sin(time * 1.3 + c * .22 + r * .55) * .9 * o;
          if (amp > .2) dy += Math.sin(c * .35 + time * 5) * amp * (r % 2 ? 1 : -1);

          var gx = x + dx + cs / 2, gy = y0 + cs / 2;
          if (ps > .01) {
            var ddx = gx - px, ddy = gy - py, d2 = ddx * ddx + ddy * ddy;
            if (d2 < R2) {
              var d = Math.sqrt(d2) + 1, f = Math.exp(-d2 / sig2) * ps;
              dy += (ddy / d) * f * 34;
              dx += (ddx / d) * f * 9;
              sc += f * .42;
            }
          }
          for (var q = 0; q < nr; q++) {
            var R = rip[q], age = time - R.t;
            var rr = age * 520, ex = gx - R.x, ey = gy - R.y;
            var dd = Math.sqrt(ex * ex + ey * ey), band = dd - rr;
            if (band > -70 && band < 70) {
              var k = (1 - age / 1.6) * (1 - Math.abs(band) / 70);
              dy += Math.sin(band * .09) * 16 * k;
              sc += .25 * k;
            }
          }

          var X = x + dx, Y = y0 + dy;
          if (X > W + cs || X + cs < -cs) continue;
          var col = grid[baseIdx + c];
          var vv = (c + r) & 1;
          if (sc !== 1) {
            var sz = cs * sc, szh = sz * thin;
            ctx.drawImage(img, col * S, vv * S, S, S, X - (sz - cs) / 2, Y + (cs - szh) / 2, sz, szh);
          } else if (thin < 1) {
            ctx.drawImage(img, col * S, vv * S, S, S, X, Y + hy, cs, hh);
          } else {
            ctx.drawImage(img, col * S, vv * S, S, S, X, Y, cs, cs);
          }
          if (p < 1) {
            var tx = dir < 0 ? X : X + cs;
            trailX = trailX === null ? tx : (dir < 0 ? Math.min(trailX, tx) : Math.max(trailX, tx));
          }
        }

        // shuttle thread trailing the incoming row
        if (trailX !== null) {
          ctx.fillStyle = PAL[2];
          var ly = y0 + cs / 2 - .75;
          if (dir < 0) { if (trailX > 0) ctx.fillRect(0, ly, Math.min(trailX, W), 1.5); }
          else if (trailX < W) ctx.fillRect(Math.max(0, trailX), ly, W - Math.max(0, trailX), 1.5);
        }

        // fringe: cut thread ends inside the opening
        if (half > cs * .5 && o > 0 && th < .5) {
          var fl = cs * .7 * o;
          var lc = grid[baseIdx + Math.max(0, bc - 1)];
          var rcI = grid[baseIdx + Math.min(cols - 1, bc)];
          var lx = bx - half, rx = bx + half;
          ctx.fillStyle = PAL[lc === 0 ? 2 : lc];
          ctx.fillRect(lx - 1, y0 + cs * .3, fl, 1);
          ctx.fillRect(lx - 1, y0 + cs * .66, fl * .6, 1);
          ctx.fillStyle = PAL[rcI === 0 ? 2 : rcI];
          ctx.fillRect(rx - fl + 1, y0 + cs * .3, fl, 1);
          ctx.fillRect(rx - fl * .6 + 1, y0 + cs * .66, fl * .6, 1);
        }
      }
      ctx.globalAlpha = 1;
      // drop old ripples
      for (var z = ripples.length - 1; z >= 0; z--) if (time - ripples[z].t > 1.6) ripples.splice(z, 1);
    }

    this.frame = function (now) {
      if (reduce) {
        if (!lastDrawStatic) { draw(now); lastDrawStatic = true; }
        return;
      }
      draw(now);
    };
    this.resize = function () { layout(); lastDrawStatic = false; if (reduce) draw(performance.now()); };
    this.remeasure = function () { measureGap(); lastDrawStatic = false; };
    this.setScroll = function (p, v) { scroll = clamp(p, 0, 1); vel += v || 0; };
    this.isIntroDone = function () { return opened; };
    // wipe the canvas (used when the hero is fully hidden and the loop pauses)
    this.clear = function () {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      lastDrawStatic = false;
    };

    if (!reduce) {
      var toLocal = function (e) {
        var r = canvas.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      };
      hero.addEventListener('pointermove', function (e) {
        var p = toLocal(e);
        if (pointer.x < -1000) { pointer.x = p.x; pointer.y = p.y; }
        pointer.tx = p.x; pointer.ty = p.y; pointer.ts = 1;
      }, { passive: true });
      hero.addEventListener('pointerleave', function () { pointer.ts = 0; });
      hero.addEventListener('pointerdown', function (e) {
        var p = toLocal(e);
        ripples.push({ x: p.x, y: p.y, t: performance.now() / 1000 });
        if (ripples.length > 4) ripples.shift();
      }, { passive: true });
    }

    layout();
    if (reduce) { draw(performance.now()); lastDrawStatic = true; }
    return self;
  }

  window.YakanWeave = { Hero: Hero, motif: motif, PAL: PAL };
})();
