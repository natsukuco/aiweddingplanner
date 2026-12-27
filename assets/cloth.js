/* ==========================================================================
   The loom.

   A cloth is a grid of cells: columns are warp threads, rows are weft threads.
   0 = plain ground, 1 = gold thread, 2 = the couple's accent thread.
   Every motif below is written for one quarter and mirrored, the way a
   weaver's pattern is, so any width comes out symmetrical.

   Nothing here needs editing to reuse the planner.
   ========================================================================== */
(function (root) {
  'use strict';

  /* ---------- seeded choices, so each couple's cloth is their own ---------- */
  function hash(str) {
    let h = 2166136261;
    for (const ch of String(str)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    let s = seed | 0;
    return function () {
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* distance from the nearest repeat centre */
  function fold(x, w) {
    const m = ((x % w) + w) % w;
    return Math.min(m, w - m);
  }
  const mod = (x, w) => ((x % w) + w) % w;

  /* ---------- small parts shared by several motifs ---------- */
  function star8(dx, dy, a) {            // square and diamond laid over each other
    return Math.max(dx, dy) <= a * 0.7 || dx + dy <= a;
  }
  function floret(dx, dy) {              // the little scattered flower
    if (dx === 0 && dy === 0) return 2;
    if (dx + dy === 1) return 0;
    if (dx + dy === 2) return 1;
    if ((dx === 3 && dy === 0) || (dy === 3 && dx === 0)) return 1;
    return 0;
  }

  /* ---------- the seven motifs ----------
     Each takes (x, y, h, v): x from the centre line, y from the top of the
     field, h the field height, v the couple's variant 0–2.                  */
  const MOTIFS = {

    /* tampuk manggis: the calyx under a mangosteen */
    manggis(x, y, h, v) {
      const my = (h - 1) / 2, r = Math.min(13, Math.floor(my)), w = 2 * r + [6, 8, 4][v];
      const dx = fold(x, w), dy = Math.abs(y - my);
      // four round lobes, each with a seed inside
      const k = r * 0.5, lx = dx - k, ly = dy - k, d = Math.sqrt(lx * lx + ly * ly), R = r * 0.52;
      if (dx + dy <= 1) return 2;
      if (d <= R && d > R - 1.35) return 1;
      if (d <= R - 2.6) return v === 1 ? 2 : 1;
      // a small diamond between two flowers, and quarter-suns in the corners
      const ex = w / 2 - dx, ey = my - dy;
      if (ex + dy <= 1) return 2;
      if (ex + dy === 3) return 1;
      if (ey === 0 && ex <= 3) return 1;
      if (ey === 1 && ex <= 1) return 1;
      return 0;
    },

    /* teluk berantai: bays linked like a chain */
    berantai(x, y, h, v) {
      const small = h < 21, my = (h - 1) / 2, w = small ? [20, 24, 18][v] : [24, 28, 20][v];
      const dx = fold(x, w), dy = Math.abs(y - my), ex = w / 2 - dx, ey = my - dy;
      const k = dx / (w / 2) + dy / (my + 0.5);
      if (k > (small ? 0.80 : 0.86) && k <= 1.0) return 1;
      if (!small && k > 0.70 && k <= 0.78) return 1;
      if (!small && 2 - k > 0.84 && 2 - k <= 0.93) return 1;
      if (small) {
        if (dx + dy <= 1) return 2;
        if (dx + dy === 3) return 1;
        if (ex + ey <= 1) return 2;
        if (ex + ey === 3) return 1;
        return 0;
      }
      const f = floret(dx, dy); if (f) return f;
      if (dx + dy === 5 && Math.min(dx, dy) > 0) return 1;
      const g = floret(Math.round(ex), Math.round(ey));
      return g && ex + ey < 4 ? g : 0;
    },

    /* bunga pecah lapan: the eight-petalled flower */
    lapan(x, y, h, v) {
      const my = (h - 1) / 2, R = Math.min(11, Math.floor(my)), w = 2 * R + [8, 6, 12][v];
      const dx = fold(x, w), dy = Math.abs(y - my);
      if (dx + dy <= 1) return 2;
      const petal = (t, fat) => t <= 0.1 || t > 1.02 ? -1 : fat * Math.pow(Math.sin(Math.PI * Math.min(1, (t - 0.06) / 0.98)), 0.8);
      const fat = R * 0.21, vein = v !== 2 && R > 9;
      if (dx >= 2 && dy <= Math.max(petal(dx / R, fat), dx <= R ? 0 : -1)) return vein && dy === 0 && dx > 3 && dx < 9 ? 2 : 1;
      if (dy >= 2 && dx <= Math.max(petal(dy / R, fat), dy <= R ? 0 : -1)) return vein && dx === 0 && dy > 3 && dy < 9 ? 2 : 1;
      const u = (dx + dy) / 2, q = Math.abs(dx - dy) / 2;
      if (u > R * 0.2 && q <= petal(u / (R * 0.74), R * 0.12)) return 1;
      const ex = w / 2 - dx, tall = R * 0.85;     // a slender diamond between flowers
      const e = ex / (R * 0.4) + dy / tall;
      if (e <= 1 && e > 0.72) return 1;
      if (e <= 0.34) return 2;
      return 0;
    },

    /* bunga bintang: the star flower */
    bintang(x, y, h, v) {
      const w = [26, 24, 30][v], my = (h - 1) / 2;
      const dx = fold(x, w), dy = Math.abs(y - my), a = Math.floor(my);
      if (star8(dx, dy, a) && !star8(dx, dy, a - 2)) return 1;
      if (star8(dx, dy, a - 4) && !star8(dx, dy, a - 6)) return v === 1 ? 2 : 1;
      if (dx + dy <= 1) return 2;
      if (dx + dy === 3) return 1;
      const ex = w / 2 - dx, ey = my - dy;
      if (ex + ey <= 1) return 2;
      if (ex + ey === 3) return 1;
      return 0;
    },

    /* bunga tabur: flowers scattered over an open ground */
    tabur(x, y, h, v) {
      const w = [18, 16, 20][v], my = (h - 1) / 2;
      let r, cy;
      if (h < 21) {                          // two rows, half a step apart
        r = y < my ? 0 : 1; cy = Math.round(y - (my + (r ? 1 : -1) * h * 0.24));
      } else {                               // three rows
        const row = Math.round((h + 1) / 3);
        r = Math.round((y - my) / row); cy = y - my - r * row;
      }
      const dx = fold(x + ((r & 1) ? w / 2 : 0), w), dy = Math.abs(cy);
      const f = floret(dx, dy); if (f) return f;
      return dx === w / 2 && dy === 0 ? 1 : 0;
    },

    /* siku keluang: the flying fox's elbow, a running zigzag */
    keluang(x, y, h, v) {
      const w = [20, 24, 16][v], dx = fold(x, w);
      const p = [9, 11, 8][v], k = mod(y + dx, p);
      if (k === 0 || k === 1) return 1;
      if (k === 4 && dx % 2 === 0) return v === 2 ? 1 : 2;
      return 0;
    },

    /* pucuk rebung: bamboo shoots, two rows reaching for each other */
    rebung(x, y, h, v) {
      const w = [22, 26, 20][v];
      return spear(fold(x, w), h - 1 - y, h, w, v) || spear(fold(x + w / 2, w), y, h, w, v);
    }
  };
  function spear(dx, rise, h, w, v) {     // rise: 0 at the base of the shoot
    const len = Math.round(h * 0.74), full = w / 2 - 1;
    if (rise >= len) return 0;
    const half = Math.round((1 - rise / len) * full);
    if (dx > half) return 0;
    if (rise === 0) return 1;
    if (dx === half) return 1;                       // the sheath
    if (dx === half - 1) return 0;
    if (dx === 0 && rise % 4 === 2) return 2;        // the heart
    if (dx <= 1 && rise % 4 === 2) return 0;
    return rise % 4 === 0 ? 0 : (rise % 2 || v === 1 ? 1 : (dx % 2 ? 0 : 1));
  }

  /* the narrow border above and below every band */
  const EDGE = 6;
  function edge(x, r, v) {
    if (r === 0) return 1;
    if (r === 5) return 1;
    if (r === 1 || r === 4) return 0;
    if (v === 1) return mod(x, 6) < 3 ? (r === 2 ? 1 : 0) : (r === 3 ? 1 : 0);
    if (v === 2) return mod(x, 4) === 0 ? 1 : 0;
    const d = fold(x, 6);
    return r === 2 ? (d <= 1 ? 1 : 0) : (d === 3 ? 2 : 0);
  }

  /* ---------- a grid ---------- */
  function Grid(cols, rows) {
    return { cols, rows, d: new Uint8Array(cols * rows) };
  }
  function paintField(g, name, y0, h, v) {
    const f = MOTIFS[name] || MOTIFS.tabur, cx = (g.cols - 1) / 2 | 0;
    for (let y = 0; y < h; y++) for (let c = 0; c < g.cols; c++)
      g.d[(y0 + y) * g.cols + c] = f(c - cx, y, h, v);
  }
  function paintEdge(g, y0, v, flip) {
    const cx = (g.cols - 1) / 2 | 0;
    for (let r = 0; r < EDGE; r++) for (let c = 0; c < g.cols; c++)
      g.d[(y0 + (flip ? EDGE - 1 - r : r)) * g.cols + c] = edge(c - cx, r, v);
  }

  /* One checkpoint's band: border, motif, border */
  function band(cols, rows, motif, look) {
    const g = Grid(cols, rows);
    paintEdge(g, 0, look.edge, false);
    paintField(g, motif, EDGE + 1, rows - 2 * EDGE - 2, look.v[motif] || 0);
    paintEdge(g, rows - EDGE, look.edge, true);
    return g;
  }

  /* ---------- lettering ----------
     The names are set in the display face, then read back thread by thread,
     the way a jacquard label is woven.                                       */
  function letters(lines, cols, rows, opts) {
    const o = Object.assign({ font: "'Bodoni Moda', Didot, 'Bodoni 72', serif", weight: 500, pad: 6, lead: 0.98, stroke: 0.5 }, opts);
    lines = [].concat(lines).filter(Boolean);
    const S = 4, c = document.createElement('canvas');
    c.width = cols * S; c.height = rows * S;
    const x = c.getContext('2d', { willReadFrequently: true });
    const room = (cols - o.pad * 2) * S;
    let size = Math.min(o.max ? o.max * S : 1e9, (rows * S) / (lines.length * o.lead + 0.02));
    const set = () => { x.font = `${o.weight} ${size}px ${o.font}`; };
    set();
    const widest = Math.max(1, ...lines.map(t => x.measureText(t).width));
    if (widest > room) { size = size * room / widest; set(); }
    x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = x.strokeStyle = '#fff';
    x.lineJoin = 'round'; x.lineWidth = S * o.stroke * 2;
    const first = x.measureText(lines[0]), last = x.measureText(lines[lines.length - 1]);
    const asc = first.actualBoundingBoxAscent, desc = last.actualBoundingBoxDescent;
    const step = size * o.lead, tall = asc + step * (lines.length - 1) + desc;
    let y = (c.height - tall) / 2 + asc;
    lines.forEach(t => { x.fillText(t, c.width / 2, y); x.strokeText(t, c.width / 2, y); y += step; });
    const px = x.getImageData(0, 0, c.width, c.height).data, g = Grid(cols, rows);
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      let a = 0;
      for (let i = 0; i < S; i++) for (let j = 0; j < S; j++) a += px[((r * S + i) * c.width + q * S + j) * 4 + 3];
      g.d[r * cols + q] = a / (S * S * 255) > 0.46 ? 1 : 0;
    }
    return g;
  }
  /* of several ways to break the same words into lines, the one whose letters come out clearly largest */
  function bestLines(options, cols, rowsFor) {
    const x = document.createElement('canvas').getContext('2d'), room = cols - 2 * Math.max(5, Math.round(cols * 0.06));
    x.font = "500 100px 'Bodoni Moda', Didot, 'Bodoni 72', serif";
    let best = options[0], top = 0;
    options.forEach(l => {
      const size = Math.min(rowsFor(l.length) / (l.length * (l.length > 1 ? 1.1 : 0.98) + 0.02), room * 100 / Math.max(1, ...l.map(t => x.measureText(t).width)));
      if (size > top * 1.18) { best = l; top = size; }
    });
    return best;
  }
  function stamp(dst, src, y0, x0) {
    for (let r = 0; r < src.rows; r++) for (let c = 0; c < src.cols; c++) {
      const v = src.d[r * src.cols + c], y = y0 + r, x = (x0 || 0) + c;
      if (v && y >= 0 && y < dst.rows && x >= 0 && x < dst.cols) dst.d[y * dst.cols + x] = v;
    }
  }

  /* ---------- the couple's look ---------- */
  const ACCENTS = [
    { name: 'inai',  hi: '#f0a27e', mid: '#c4633f', lo: '#7c3820' },   // henna
    { name: 'nila',  hi: '#a9d3d3', mid: '#5f9ea2', lo: '#2f5f66' },   // teal
    { name: 'kapas', hi: '#fffaf0', mid: '#e6dcc4', lo: '#a09880' }    // raw cotton
  ];
  function lookFor(seedText) {
    const r = rng(hash(seedText || 'kita berdua'));
    const pick = n => Math.floor(r() * n);
    const v = {}; Object.keys(MOTIFS).forEach(k => { v[k] = pick(3); });
    return { v, edge: pick(3), accent: ACCENTS[pick(3)], seed: hash(seedText || 'kita berdua') };
  }

  /* ---------- rendering ----------
     Everything is drawn in whole device pixels, so threads stay sharp.
     s = device pixels per cell.                                              */
  const GOLD = { hi: '#f8e5b4', mid: '#d3a956', lo: '#86622a' };
  function tint(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    const f = sh => Math.max(0, Math.min(255, Math.round(((n >> sh) & 255) * k)));
    return `rgb(${f(16)},${f(8)},${f(0)})`;
  }
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; }

  /* how one thread's height is shared between light, body and shadow */
  function profile(s) {
    if (s <= 2) return { hi: 0, mid: s, lo: 0, gap: 0 };
    if (s === 3) return { hi: 1, mid: 1, lo: 1, gap: 0 };
    if (s === 4) return { hi: 1, mid: 2, lo: 1, gap: 0 };
    const gap = Math.max(1, Math.round(s * 0.12)), hi = Math.max(1, Math.round(s * 0.18)), lo = Math.max(1, Math.round(s * 0.2));
    return { hi, lo, gap, mid: s - gap - hi - lo };
  }

  /* kind: 'woven' the finished cloth, 'bare' warp threads with the pattern
     waiting on them, 'sheen' only the bright faces of the gold               */
  function render(g, s, look, kind) {
    const W = g.cols * s, c = canvas(W, g.rows * s), x = c.getContext('2d');
    const jit = rng(look.seed ^ 77), colJ = [], rowJ = [];
    for (let i = 0; i < g.cols; i++) colJ.push(0.92 + jit() * 0.16);
    for (let i = 0; i < g.rows; i++) rowJ.push(0.94 + jit() * 0.12);
    const pr = profile(s);

    if (kind !== 'sheen') {
      const strip = canvas(W, s), q = strip.getContext('2d');
      const woven = kind === 'woven';
      q.fillStyle = woven ? '#22322b' : '#1c2923'; q.fillRect(0, 0, W, s);
      const cap = Math.max(1, Math.round(s * 0.5)), th = Math.max(1, Math.round(s * 0.26));
      for (let i = 0; i < g.cols; i++) {
        const j = colJ[i];
        if (woven) { q.fillStyle = `rgb(${Math.round(41 * j)},${Math.round(59 * j)},${Math.round(50 * j)})`; q.fillRect(i * s, 0, s > 2 ? s - 1 : s, cap); }
        else { q.fillStyle = `rgba(${Math.round(134 * j)},${Math.round(160 * j)},${Math.round(143 * j)},.17)`; q.fillRect(i * s + ((s - th) >> 1), 0, th, s); }
      }
      for (let y = 0; y < g.rows; y++) x.drawImage(strip, 0, y * s);
    }

    const T = [null,
      rowJ.map(k => [tint(GOLD.hi, k), tint(GOLD.mid, k), tint(GOLD.lo, k)]),
      rowJ.map(k => [tint(look.accent.hi, k), tint(look.accent.mid, k), tint(look.accent.lo, k)])];
    for (let y = 0; y < g.rows; y++) {
      const Y = y * s, o = y * g.cols;
      let i = 0;
      while (i < g.cols) {
        const v = g.d[o + i];
        if (!v) { i++; continue; }
        let e = i + 1; while (e < g.cols && g.d[o + e] === v) e++;
        const end = s >= 4 ? 1 : 0, X = i * s, L = (e - i) * s - end;
        if (kind === 'woven') {
          const t = T[v][y];
          x.fillStyle = t[1]; x.fillRect(X, Y, L, pr.hi + pr.mid);
          if (pr.lo) { x.fillStyle = t[2]; x.fillRect(X, Y + pr.hi + pr.mid, L, pr.lo); }
          if (pr.hi) { x.fillStyle = t[0]; x.fillRect(X + (L > 3 ? 1 : 0), Y, L > 3 ? L - 2 : L, pr.hi); }
        } else if (kind === 'bare') {
          x.fillStyle = 'rgba(160,186,168,.16)'; x.fillRect(X, Y, L, s - Math.max(pr.gap, s > 3 ? 1 : 0));
        } else {
          x.fillStyle = v === 2 ? look.accent.hi : '#fff4d2'; x.fillRect(X, Y, L, pr.hi + Math.ceil(pr.mid * 0.7));
        }
        i = e;
      }
    }
    return c;
  }

  /* ---------- the whole cloth ----------
     Seven bands with the names across the middle, one gold line between each.
     progress: array of 0–1, one per band.                                    */
  function compose(cols, o) {
    const n = o.bands.length, look = o.look, F = o.field, N = o.nameRows, top = Math.floor(n / 2);
    const rows = EDGE * 2 + n * (F + 2) + (n - 2) + N + 2;
    const g = Grid(cols, rows), part = new Uint8Array(rows), at = [];
    const line = (y, on) => { for (let c = 0; c < cols; c++) g.d[y * cols + c] = 1; part[y] = on ? 1 : 0; };
    const P = i => Math.max(0, Math.min(1, o.progress[i] || 0));
    let y = 0;
    paintEdge(g, 0, look.edge, false);
    for (let r = 0; r < EDGE; r++) part[r] = P(0) > 0 ? 1 : 0;
    y = EDGE;
    const lay = i => {
      at.push(y);
      paintField(g, o.bands[i], y + 1, F, look.v[o.bands[i]] || 0);
      const m = Math.round(P(i) * (F + 2));
      for (let r = 0; r < F + 2; r++) part[y + r] = r < m ? 1 : 0;
      y += F + 2;
    };
    for (let i = 0; i < top; i++) { if (i) { line(y, P(i) > 0); y++; } lay(i); }
    line(y, o.named); y++;
    const nameY = y;
    if (o.names) stamp(g, letters(o.names, cols, N - 6, { pad: Math.max(5, Math.round(cols * 0.06)), max: o.nameMax, lead: [].concat(o.names).length > 1 ? 1.1 : 0.98 }), y + 3, 0);
    for (let r = 0; r < N; r++) part[y + r] = o.named ? 1 : 0;
    y += N;
    line(y, o.named); y++;
    for (let i = top; i < n; i++) { if (i > top) { line(y, P(i) > 0); y++; } lay(i); }
    paintEdge(g, y, look.edge, true);
    for (let r = 0; r < EDGE; r++) part[y + r] = P(n - 1) >= 1 ? 1 : 0;
    return { grid: g, woven: r => part[r] === 1, part, nameY, nameRows: N, rows, at };
  }

  root.Cloth = { MOTIFS, EDGE, band, letters, bestLines, compose, render, lookFor, Grid, stamp, paintEdge, hash, rng, ACCENTS };
})(window);
