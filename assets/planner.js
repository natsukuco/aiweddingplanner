/* ==========================================================================
   Putting it together: pages on screen, taps and typing, the weaving,
   and everything that lets a couple keep their own copy.
   ========================================================================== */
(function () {
  'use strict';
  const G = window.GUIDE, B = G.brand, C = window.Cloth, P = window.Plan, V = window.Pages, S = P.S, ui = V.ui, esc = V.esc;
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const html = document.documentElement, main = $('#main'), over = $('#over');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const online = /^https?:$/.test(location.protocol) && !P.FILE;
  const PRISTINE = P.FILE ? '<!DOCTYPE html>\n' + html.outerHTML : null;
  const wait = ms => new Promise(r => setTimeout(r, ms));

  /* ==========================================================================
     The loom on screen
     ========================================================================== */
  let dpr = 1, cell = 2, looms = [];
  function measure() {
    dpr = Math.min(3, window.devicePixelRatio || 1);
    cell = Math.max(2, Math.round((innerWidth >= 760 ? 3 : 2) * dpr));
    const c = document.createElement('canvas'); c.width = cell; c.height = 1;
    const x = c.getContext('2d'), th = Math.max(1, Math.round(cell * 0.26));
    x.fillStyle = 'rgba(134,160,143,.10)'; x.fillRect((cell - th) >> 1, 0, th, 1);
    html.style.setProperty('--warp', `url(${c.toDataURL()})`);
    html.style.setProperty('--cell', cell / dpr + 'px');
  }
  const wide = () => innerWidth >= 760;
  const look = () => C.lookFor(S.plan.id);
  const bandRows = () => wide() ? 39 : 35;
  /* the big cloth leaves room for the first thing to do, whatever the screen */
  const fit = () => {
    const h = innerHeight, thread = k => Math.max(2, Math.round(k * dpr));
    if (!wide()) return h < 600 ? { size: thread(1.6), field: 11, one: 44, two: 66 } : h < 700 ? { size: thread(1.6), field: 11, one: 46, two: 72 } : h < 780 ? { size: thread(1.6), field: 13, one: 48, two: 80 } : { size: null, field: 13, one: 50, two: 88 };
    return h < 840 ? { size: thread(2), field: 15, one: 62 } : h < 1000 ? { size: null, field: 13, one: 50 } : { size: null, field: 15, one: 60 };
  };
  /* the two names, broken into lines wherever the woven letters come out largest */
  const breaks = t => {
    const w = t.split(' '); let best = null;
    for (let i = 1; i < w.length; i++) { const p = [w.slice(0, i).join(' '), w.slice(i).join(' ')], n = Math.max(p[0].length, p[1].length); if (!best || n < best.n) best = { p, n }; }
    return best ? [[t], best.p] : [[t]];
  };
  function nameLines(cols, rowsFor, tall) {
    const [a, b] = [S.plan.a, S.plan.b].map(t => t.trim().replace(/\s+/g, ' ')), both = a && b;
    if (!a && !b) return tall ? ['kita', 'berdua'] : ['kita berdua'];
    const ways = both ? (tall ? [] : [[`${a} & ${b}`]]) : breaks(a || b);
    if (both) breaks(a).forEach(x => breaks('&\u00a0' + b).forEach(y => ways.push([...x, ...y])));
    return C.bestLines(ways, cols, rowsFor);
  }

  const MAKE = {
    kain: () => cols => {
      const L = P.cps(), z = fit(), rows = k => k > 1 && z.two || z.one, n = nameLines(cols, k => rows(k) - 6, !wide());
      return Object.assign(C.compose(cols, { bands: L.map(c => c.motif), field: z.field, nameRows: rows(n.length), look: look(), progress: L.map(c => P.stat(c).p), names: n, named: true }), { look: look() });
    },
    demo: () => cols => {
      const lk = C.lookFor('natsuku'), z = fit();
      return Object.assign(C.compose(cols, { bands: G.checkpoints.map(c => c.motif), field: z.field, nameRows: wide() ? z.one : z.two, look: lk, progress: G.checkpoints.map(() => 1), names: wide() ? ['kita berdua'] : ['kita', 'berdua'], named: true }), { look: lk });
    },
    names: () => cols => {
      const rows = k => wide() ? 62 : k > 1 ? 82 : 52, n = nameLines(cols, k => rows(k) - 8, !wide()), N = rows(n.length), g = C.Grid(cols, N + 2 * C.EDGE), lk = look();
      C.paintEdge(g, 0, lk.edge, false); C.paintEdge(g, N + C.EDGE, lk.edge, true);
      C.stamp(g, C.letters(n, cols, N - 8, { pad: Math.max(5, Math.round(cols * 0.06)), lead: 1.1 }), C.EDGE + 4, 0);
      return { grid: g, woven: () => true, look: lk };
    },
    band: (c, full) => cols => {
      const n = bandRows(), k = full ? n : Math.round(P.stat(c).p * n), lk = full === 'demo' ? C.lookFor('natsuku') : look();
      return { grid: C.band(cols, n, c.motif, lk), woven: y => y < k, look: lk };
    },
    hem: () => cols => { const g = C.Grid(cols, C.EDGE), lk = look(); C.paintEdge(g, 0, lk.edge, false); return { grid: g, woven: () => true, look: lk }; }
  };

  function loom(host, make, rows, size) {
    const o = { host, make, size: size || null, on: null, run: 0 };
    const cs = () => o.size || cell;
    host.replaceChildren();
    o.cv = host.appendChild(document.createElement('canvas'));
    o.sh = host.appendChild(document.createElement('canvas')); o.sh.className = 'sheen';
    if (rows) host.style.height = rows * cs() / dpr + 'px';
    o.paint = animate => {
      const s = cs(), cols = Math.ceil((host.clientWidth || innerWidth) * dpr / s) | 1, m = make(cols), g = m.grid, W = g.cols * s, H = g.rows * s;
      const same = o.on && o.on.length === g.rows && o.cv.width === W;
      if (!same) {
        [o.cv, o.sh].forEach(c => { c.width = W; c.height = H; c.style.width = W / dpr + 'px'; c.style.height = H / dpr + 'px'; });
        if (!o.fixed) host.style.height = H / dpr + 'px';
        o.on = null;
      }
      const full = C.render(g, s, m.look, 'woven'), bare = C.render(g, s, m.look, 'bare'), shine = C.render(g, s, m.look, 'sheen');
      const x = o.cv.getContext('2d'), z = o.sh.getContext('2d'), run = ++o.run;
      const put = (r, on) => { x.drawImage(on ? full : bare, 0, r * s, W, s, 0, r * s, W, s); z.clearRect(0, r * s, W, s); if (on) z.drawImage(shine, 0, r * s, W, s, 0, r * s, W, s); };
      const next = new Uint8Array(g.rows); for (let r = 0; r < g.rows; r++) next[r] = m.woven(r) ? 1 : 0;
      const prev = o.on || (animate === 'first' ? new Uint8Array(g.rows) : next); o.on = next;
      const change = [];
      for (let r = 0; r < g.rows; r++) { if (prev[r] !== next[r]) change.push(r); put(r, animate ? prev[r] : next[r]); }
      if (!animate || !change.length || calm.matches) { change.forEach(r => put(r, next[r])); return Promise.resolve(); }
      const total = Math.min(animate === 'first' ? 2100 : 1500, 320 + change.length * 30), per = 300, step = change.length > 1 ? (total - per) / (change.length - 1) : 0, done = new Uint8Array(change.length);
      return new Promise(end => {
        let t0 = null, left = change.length;
        requestAnimationFrame(function tick(t) {
          if (run !== o.run || !host.isConnected) return end();
          if (t0 === null) t0 = t;
          change.forEach((r, i) => {
            if (done[i]) return;
            const k = Math.max(0, Math.min(1, (t - t0 - i * step) / per)); if (!k) return;
            if (k === 1 || !next[r]) { put(r, next[r]); done[i] = 1; left--; return; }
            const w = Math.round(W * k), sx = i % 2 ? W - w : 0;                       // the shuttle turns back each row
            x.drawImage(full, sx, r * s, w, s, sx, r * s, w, s);
            x.fillStyle = '#fff4d2'; x.fillRect(i % 2 ? sx : w - s * 5, r * s, s * 5, s);
          });
          left ? requestAnimationFrame(tick) : end();
        });
      });
    };
    return o;
  }

  const eye = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { const o = e.target._loom; if (e.isIntersecting && o && !o.on) { eye.unobserve(e.target); o.paint(o.first ? 'first' : false); } }), { rootMargin: '500px 0px' }) : null;
  function mountAll(first) {
    looms = [];
    const add = (host, make, rows, now, intro, size) => { const o = loom(host, make, rows, size); host._loom = o; o.first = intro; looms.push(o); if (now || !eye) o.paint(intro ? 'first' : false); else eye.observe(host); return o; };
    $$('[data-kain]', main).forEach(h => add(h, MAKE[h.dataset.kain || 'kain'](), 0, true, first, h.dataset.kain === 'names' ? null : fit().size));
    $$('[data-band]', main).forEach(h => { const c = G.checkpoints.find(x => x.id === h.dataset.band); add(h, MAKE.band(c, 'full' in h.dataset ? 'demo' : false), bandRows()); });
    $$('[data-hem]', main).forEach(h => add(h, MAKE.hem(), C.EDGE, true));
  }
  const reweave = sel => $$(sel, main).forEach(h => { const o = h._loom; if (o && (o.on || !eye)) o.paint(true); });

  /* light moving over the gold as you scroll or move the mouse */
  let mouse = 0, sweep = 0, lit = false;
  function light() {
    lit = false;
    const ph = (((scrollY / (innerHeight * 0.95)) + 0.44 + mouse + sweep) % 1 + 1) % 1;
    html.style.setProperty('--sheen', (100 - ph * 100).toFixed(1) + '%');
  }
  const relight = () => { if (!lit) { lit = true; requestAnimationFrame(light); } };
  addEventListener('scroll', relight, { passive: true });
  if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => { mouse = (e.clientX / innerWidth - 0.5) * 0.36; relight(); }, { passive: true });

  /* ==========================================================================
     Pages
     ========================================================================== */
  const TOOLS = [['money', 'Money', 'Planned, agreed, paid'], ['guests', 'Guests', 'Who’s coming'], ['day', 'The day', 'Hour by hour'], ['vendors', 'Vendors', 'Who you’re hiring'], ['outfits', 'Outfits', 'Every look'], ['helpers', 'Helpers', 'Who does what'], ['nikah', 'Nikah', 'ROMM dates and documents'], ['notes', 'Notes', 'Anything worth keeping']];
  const PAGES = ['journey', 'copy', 'details', 'start'].concat(TOOLS.map(t => t[0]));
  function route() {
    const r = (location.hash.replace(/^#\/?/, '').split('?')[0]) || 'journey';
    if (r === 'start') return 'start';
    if (!S.plan.setup) return 'landing';
    return PAGES.includes(r) ? r : 'journey';
  }
  let shown = null, spot = 0;

  /* Will this browser remember the plan? Safari clears what a page has saved after about
     a week without a visit, unless the page was opened from the home screen, and the
     browsers inside Instagram and friends can lose it too. So we ask for a second copy. */
  const UA = navigator.userAgent, ios = /iP(hone|ad|od)/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const inApp = (/Instagram/.test(UA) && 'Instagram') || (/FBA[NV]|FB_IAB/.test(UA) && 'Facebook') || (/Barcelona/.test(UA) && 'Threads') || (/musical_ly|TikTok|Bytedance/i.test(UA) && 'TikTok') || (/\bLine\//.test(UA) && 'LINE') || '';
  const standalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const canInstall = () => online && !inApp && !standalone();
  const forgets = () => !online || standalone() ? '' : inApp ? 'app' : ios ? 'ios' : /Safari\//.test(UA) && !/Chrom|Android|Edg/.test(UA) ? 'mac' : '';
  const peek = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const poke = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
  const due = () => { const k = Number(peek('natsuku_kept')) || 0; return !!forgets() && S.plan.setup && Date.now() - k > 14 * 864e5 && (S.plan.saved || 0) > k; };
  const kept = () => { poke('natsuku_kept', Date.now()); const n = $('.safe', main); if (n) n.remove(); };
  const persist = () => { if (online && S.plan.setup && !/Firefox/.test(UA) && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { }); };
  const env = () => ({ online, ios, app: inApp, device: /iPhone|iPod/.test(UA) ? 'iPhone' : 'iPad', canInstall: canInstall(), forgets: forgets(), due: due(), atHome: ios && standalone() });

  /* the names in the top bar, or their initials when there isn’t room */
  const barName = () => `<span class="full">${esc(V.names()) || 'Our wedding'}</span><span class="mono" aria-hidden="true">${esc([S.plan.a, S.plan.b].map(t => [...t.trim()][0]).filter(Boolean).join(' & ')) || 'Us'}</span>`;
  function fitName() { const n = $('.bar-name'), f = n && $('.full', n); if (!f) return; n.classList.remove('short'); n.classList.toggle('short', f.offsetWidth > n.clientWidth + 1); }

  function frame(r) {
    const off = r === 'landing' || r === 'start', cur = k => r === k ? ' aria-current="page"' : '';
    document.body.className = 'warp' + (off ? ' no-dock' : '');
    $('#bar').innerHTML = `<div class="bar-in"><a class="bar-name" href="#/">${off ? esc(B.name) : barName()}</a>` +
      (off ? '' : `<nav class="bar-links" aria-label="Pages"><a href="#/"${cur('journey')}>Journey</a>${TOOLS.map(([k, n]) => `<a href="#/${k}"${cur(k)}>${n}</a>`).join('')}</nav><div class="bar-end"><span class="saved" id="saved">Saved</span><a class="bar-copy" href="#/copy"${cur('copy')}>Your copy</a></div>`) +
      `</div>${off ? '' : `<div class="run-all" role="progressbar" aria-label="Whole plan" aria-valuemin="0" aria-valuemax="100"><i></i></div>`}`;
    $('#dock').innerHTML = off ? '' : [['', 'Journey', 'journey'], ['money', 'Money', 'money'], ['guests', 'Guests', 'guests'], ['day', 'The day', 'day']].map(([h, n, k]) => `<a href="#/${h}"${cur(k)}>${V.icon(k)}<span>${n}</span></a>`).join('') + `<button data-do="more" aria-haspopup="dialog"${['journey', 'money', 'guests', 'day'].includes(r) ? '' : ' aria-current="page"'}>${V.icon('more')}<span>More</span></button>`;
    progress(); fitName();
    const t = { landing: 'Plan your wedding one thread at a time', start: 'Start your plan', journey: V.names() ? V.names() + '’s wedding' : 'Our wedding' }[r] || (TOOLS.find(x => x[0] === r) || [0, { copy: 'Your copy', details: 'Wedding details' }[r]])[1];
    document.title = t + ' | ' + B.name + ' Wedding Planner';
  }
  function progress() { const p = P.overall(), e = $('.run-all'); if (!e) return; e.style.setProperty('--p', p); e.setAttribute('aria-valuenow', Math.round(p * 100)); }

  function draw(opt) {
    opt = opt || {};
    const r = route(), key = document.activeElement && document.activeElement !== document.body ? mark(document.activeElement) : null, y = scrollY;
    frame(r);
    main.innerHTML = (r === 'start' ? V.setup : V[r])(env());
    shown = r;
    mountAll(opt.first);
    if (r === 'copy') qr();
    if (opt.keep) { scrollTo(0, y); if (key) { const el = find(key); if (el) el.focus({ preventScroll: true }); } }
    relight();
  }
  const mark = el => el.id ? ['id', el.id] : el.dataset && el.dataset.do ? ['do', el.dataset.do, el.dataset.id || ''] : el.dataset && el.dataset.b ? ['b', el.dataset.b] : null;
  const find = k => k[0] === 'id' ? document.getElementById(k[1]) : k[0] === 'b' ? $(`[data-b="${k[1]}"]`) : $$(`[data-do="${k[1]}"]`).find(e => (e.dataset.id || '') === k[2]);
  const keep = () => draw({ keep: true });

  function show(fn) { if (document.startViewTransition && !calm.matches && document.visibilityState === 'visible') { const t = document.startViewTransition(fn); t.finished.catch(() => { }); t.ready.catch(() => { }); return t.updateCallbackDone.catch(() => { }); } fn(); return Promise.resolve(); }
  function navigate() {
    if (/^#plan=/.test(location.hash)) return openShared();
    const to = route();
    if (shown === 'journey' && to !== 'journey') spot = scrollY;
    const from = shown;
    show(() => {
      ui.find = ''; if (to !== from) { ui.guest = ui.moment = ui.outfit = null; if (!ui.stay) ui.line = null; ui.stay = false; }
      draw(); scrollTo(0, to === 'journey' && from !== 'start' && from !== 'landing' ? spot : 0);
      const h = $('h1', main); if (h && from) { main.focus({ preventScroll: true }); }
      if (ui.jump) { const j = ui.jump; ui.jump = null; openTask(j); }
      if (to === 'vendors' && ui.line) { const e = $(`[data-row="${ui.line}"]`); if (e) e.scrollIntoView({ block: 'center' }); }
    });
  }
  const go = h => { if (location.hash === h || (h === '#/' && !location.hash)) navigate(); else location.hash = h; };

  /* ==========================================================================
     After any change: save, refresh the small texts, weave what's new
     ========================================================================== */
  let timer, warned = false, was = {};
  const snapshot = () => { was = {}; G.checkpoints.forEach(c => { was[c.id] = P.stat(c).p; }); };
  function store() {
    const ok = P.save(), e = $('#saved');
    if (e) { e.textContent = ok ? 'Saved' : 'Not saved'; e.classList.add('now'); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('now'), 1400); }
    if (!ok && !warned) { warned = true; toast('This browser won’t let us save. Download a copy before you close the page.'); }
  }
  function refresh() {
    $$('[data-live]', main).forEach(e => { const h = V.L(e.dataset.live); if (e._h !== h) { e._h = h; e.innerHTML = h; } });
    const v = $('.verdict[data-live=verdict]'); if (v) { const m = P.money(); v.classList.toggle('warn', m.free < 0 && !!m.budget); }
    $$('.thread[data-task]', main).forEach(li => {
      const h = P.findTask(li.dataset.task); if (!h) return;
      const skip = P.isSkip(h.t), done = !skip && P.isDone(h.t);
      li.classList.toggle('is-done', done); li.classList.toggle('is-skip', skip);
      const box = $('[data-tick]', li); if (box && box.checked !== done) box.checked = done;
    });
    $$('.cp', main).forEach(a => a.classList.toggle('is-reached', P.stat(G.checkpoints.find(c => c.id === a.dataset.cp)).reached));
    progress();
  }
  function changed(o) {
    o = o || {};
    clearTimeout(timer); if (o.typing) timer = setTimeout(store, 500); else store();
    refresh();
    let moved = false, won = null;
    P.cps().forEach(c => {
      const s = P.stat(c);
      if (s.p !== was[c.id]) { was[c.id] = s.p; moved = true; reweave(`[data-band="${c.id}"]`); }
      if (!s.reached) delete S.plan.reached[c.id];
      else if (!S.plan.reached[c.id] && !o.typing) { S.plan.reached[c.id] = P.iso(P.today()); won = c; }
    });
    if (moved || o.cloth) reweave('[data-kain]');
    if (won) { store(); refresh(); setTimeout(() => celebrate(won), o.quick ? 0 : 700); }
  }

  /* ==========================================================================
     Taps
     ========================================================================== */
  const say = t => { $('#say').textContent = t; };
  function openTask(id) {
    const h = P.findTask(id); if (!h) return;
    openCp(h.c.id, true);
    const li = $(`.thread[data-task="${id}"]`); if (!li) return;
    toggleTask(id, true);
    const top = li.getBoundingClientRect().top + scrollY - (innerWidth < 980 ? 90 : 120);
    scrollTo({ top, behavior: calm.matches ? 'auto' : 'smooth' });
    $('.thread-main', li).focus({ preventScroll: true });
  }
  function toggleTask(id, force) {
    const li = $(`.thread[data-task="${id}"]`), h = P.findTask(id); if (!li || !h) return;
    const open = force === undefined ? !ui.tasks.has(id) : force, box = $('.thread-in', li);
    if (open) { ui.tasks.add(id); box.innerHTML = V.taskBody(h.t); void li.offsetHeight; } else { ui.tasks.delete(id); setTimeout(() => { if (!ui.tasks.has(id)) box.replaceChildren(); }, 450); }
    li.classList.toggle('is-open', open); $('.thread-main', li).setAttribute('aria-expanded', open);
  }
  function openCp(id, force) {
    const a = $('#cp-' + id), c = G.checkpoints.find(x => x.id === id); if (!a) return;
    const open = force === undefined ? !ui.cps.has(id) : force; if (open === a.classList.contains('is-open')) return;
    const box = $('.cp-body>div', a);
    if (open) { ui.cps.add(id); box.innerHTML = V.cpBody(c); void a.offsetHeight; } else { ui.cps.delete(id); setTimeout(() => { if (!ui.cps.has(id)) box.replaceChildren(); }, 520); }
    a.classList.toggle('is-open', open); $('.cp-btn', a).setAttribute('aria-expanded', open);
  }
  const redoTask = id => { const li = $(`.thread[data-task="${id}"]`); if (li && ui.tasks.has(id)) $('.thread-in', li).innerHTML = V.taskBody(P.findTask(id).t); };
  const redoCp = id => { const a = $('#cp-' + id); if (a && ui.cps.has(id)) $('.cp-body>div', a).innerHTML = V.cpBody(G.checkpoints.find(c => c.id === id)); };
  function tick(id, v) {
    const h = P.findTask(id); if (!h) return;
    P.setDone(h.t, v); if (v && navigator.vibrate) navigator.vibrate(12);
    const s = P.stat(h.c); say(`${h.t.title}: ${v ? 'done' : 'not done'}. ${s.done} of ${s.total} in ${h.c.name}.`);
    changed(); redoTask(id);
  }
  /* remove something, with a way back */
  function drop(list, id, name) {
    const L = S.plan[list], i = L.findIndex(x => x.id === id); if (i < 0) return;
    const gone = L.splice(i, 1)[0]; changed(); keep();
    toast(`${name || 'That'} is gone.`, 'Undo', () => { S.plan[list].splice(i, 0, gone); changed(); keep(); });
  }
  const toggle = (k, id) => { const open = ui[k] !== id; ui[k] = open ? id : null; keep(); if (!open) return; const b = $$(`[data-id="${id}"][aria-expanded=true]`)[0]; if (b) { const t = b.getBoundingClientRect().top; if (t < 70 || t > innerHeight * 0.6) scrollTo({ top: scrollY + t - 90, behavior: calm.matches ? 'auto' : 'smooth' }); } };
  const blank = () => ({ id: P.uid(), item: '', group: 'Everything else', vendor: '', plan: 0, agreed: 0, paid: 0, due: '', status: '', who: '', phone: '', handle: '', notes: '' });

  const DO = {
    /* first steps */
    start() { ui.step = 0; go('#/start'); },
    look() { S.plan.setup = true; S.isNew = false; store(); snapshot(); show(() => { draw({ first: true }); scrollTo(0, 0); }); },
    forward() { ui.step++; show(() => { draw(); scrollTo(0, 0); }); },
    back() { ui.step--; show(() => { draw(); scrollTo(0, 0); }); },
    quit() { if (S.plan.setup) go('#/details'); else { history.replaceState(null, '', location.pathname + location.search); show(() => { draw(); scrollTo(0, 0); }); } },
    finish() {
      S.plan.setup = true; S.isNew = false; ui.cps = null; ui.step = 0;
      snapshot(); P.cps().forEach(c => { if (P.stat(c).reached) S.plan.reached[c.id] = P.iso(P.today()); }); store();
      spot = 0; history.replaceState(null, '', location.pathname + location.search + '#/');
      show(() => { draw({ first: true }); scrollTo(0, 0); }); persist();
    },
    part(el) { const k = el.dataset.id; S.plan.parts[k] = !S.plan.parts[k]; el.setAttribute('aria-checked', S.plan.parts[k]); if (shown === 'nikah') { changed(); return keep(); } changed({ typing: true }); if (shown === 'details' || shown === 'start') store(); },
    must(el) { const k = el.dataset.id; if (S.plan.pri[k] === 'must') delete S.plan.pri[k]; else S.plan.pri[k] = 'must'; el.setAttribute('aria-pressed', S.plan.pri[k] === 'must'); changed(); },

    /* journey */
    cp(el) { openCp(el.dataset.id); },
    task(el) { toggleTask(el.dataset.id); },
    goTask(el) { if (shown === 'journey') openTask(el.dataset.id); else { ui.jump = el.dataset.id; go('#/'); } },
    done(el) { tick(el.dataset.id, true); toggleTask(el.dataset.id, false); },
    skip(el) { const h = P.findTask(el.dataset.id); P.setSkip(h.t, true); toggleTask(h.t.id, false); changed(); toast('Set aside. It no longer counts.', 'Undo', () => { P.setSkip(h.t, false); changed(); }); },
    unskip(el) { const h = P.findTask(el.dataset.id); P.setSkip(h.t, false); changed(); redoTask(h.t.id); },
    dropOwn(el) { const id = el.dataset.id, h = P.findTask(id); drop('own', id, `“${h.t.title}”`); },
    split() { if (!S.plan.budget) { toast('Set your total first.'); return; } P.suggestSplit(); changed(); if (shown === 'money') keep(); toast('Shared out. Change any line that doesn’t fit.'); },

    /* money and vendors */
    line(el) { toggle('line', el.dataset.id); },
    toVendor(el) { ui.line = el.dataset.id; ui.stay = true; },
    book(el) { const l = P.line(el.dataset.id); l.status = l.status === 'booked' ? '' : 'booked'; if (l.status) ui.line = null; changed(); keep(); },
    addLine() { const l = blank(); S.plan.lines.push(l); ui.line = l.id; changed(); keep(); const i = $(`[data-b="lines.#${l.id}.item"]`); if (i) i.focus(); },
    addVendor() { const l = blank(); l.vendor = l.item = 'Someone else'; S.plan.lines.push(l); ui.line = l.id; changed(); keep(); const i = $(`[data-b="lines.#${l.id}.vendor"]`); if (i) { i.focus(); i.select(); } },
    dropLine(el) { const l = P.line(el.dataset.id); ui.line = null; drop('lines', l.id, esc(l.item || l.vendor)); },

    /* guests */
    side(el) { ui.side = el.dataset.id; keep(); $('#guest-new').focus({ preventScroll: true }); },
    filter(el) { ui.filter = el.dataset.id; keep(); },
    guest(el) { toggle('guest', el.dataset.id); },
    rsvp(el) { const g = S.plan.guests.find(x => x.id === el.dataset.id); g.rsvp = el.dataset.v; changed(); keep(); say(`${g.name}: ${el.getAttribute('aria-label')}`); },
    dropGuest(el) { const g = S.plan.guests.find(x => x.id === el.dataset.id); ui.guest = null; drop('guests', g.id, esc(g.name)); },
    useHeads() { const h = P.heads(); S.plan.heads = h.yes + h.wait; changed(); keep(); toast(`Your plan now says ${S.plan.heads} guests.`); },

    /* the day */
    moment(el) { toggle('moment', el.dataset.id); },
    dayTab(el) { ui.dayTab = el.dataset.id; keep(); },
    addMoment() { const L = P.moments(P.twoDays() ? (ui.dayTab === 'nikah' ? 'nikah' : 'main') : ''), z = L[L.length - 1]; const d = { id: P.uid(), t: z && P.isTime(z.t) ? P.toTime(P.mins(z.t) + z.dur) : '', dur: 15, what: '', part: P.twoDays() && ui.dayTab === 'nikah' ? 'nikah' : z ? z.part : 'prep', who: '', needs: '' }; S.plan.day.push(d); ui.moment = d.id; changed(); keep(); const i = $(`[data-b="day.#${d.id}.what"]`); if (i) i.focus(); },
    shift(el) { const by = +el.dataset.v, w = P.twoDays() ? (ui.dayTab === 'nikah' ? 'nikah' : 'main') : '', L = P.moments(w), i = L.findIndex(d => d.id === el.dataset.id); L.slice(i).forEach(d => { if (P.isTime(d.t)) d.t = P.toTime(P.mins(d.t) + by); }); changed(); keep(); },
    dropMoment(el) { const d = S.plan.day.find(x => x.id === el.dataset.id); ui.moment = null; drop('day', d.id, `“${esc(d.what || 'That moment')}”`); },
    resetDay() { const old = S.plan.day; S.plan.day = P.fresh().day; ui.moment = null; changed(); keep(); toast('Back to our typical day.', 'Undo', () => { S.plan.day = old; changed(); keep(); }); },

    /* outfits and helpers */
    outfit(el) { toggle('outfit', el.dataset.id); },
    addOutfit(el) { const o = { id: P.uid(), who: el.dataset.id, look: '', how: '', source: '', notes: '' }; S.plan.outfits.push(o); ui.outfit = o.id; changed(); keep(); const i = $(`[data-b="outfits.#${o.id}.look"]`); if (i) i.focus(); },
    dropOutfit(el) { const o = S.plan.outfits.find(x => x.id === el.dataset.id); ui.outfit = null; drop('outfits', o.id, esc(o.look || 'That look')); },
    addHelper() { const h = { id: P.uid(), name: '', role: '', phone: '' }; S.plan.helpers.push(h); changed(); keep(); const i = $(`[data-b="helpers.#${h.id}.name"]`); if (i) i.focus(); },
    dropHelper(el) { const h = S.plan.helpers.find(x => x.id === el.dataset.id); drop('helpers', h.id, esc(h.name || 'That helper')); },
    dropJob(el) { const j = S.plan.jobs.find(x => x.id === el.dataset.id); drop('jobs', j.id, 'That job'); },

    /* their copy */
    async sendLink() {
      const url = await shareURL();
      if (navigator.share) { try { await navigator.share({ title: 'Our wedding plan', text: (V.names() || 'Our') + (V.names() ? '’s' : '') + ' wedding plan', url }); kept(); return; } catch (e) { if (e.name === 'AbortError') return; } }
      await copy(url, url.length > 6000 ? 'Copied. It’s a long link, so if a chat app cuts it, send the file instead.' : 'Link copied. Paste it into your chat together.'); kept();
    },
    copyBlank() { copy(homeURL(), 'Link copied.'); },
    async download(el) {
      try { save(new Blob([await wholeFile()], { type: 'text/html' }), fileName('wedding-plan', 'html')); kept(); toast('Downloaded. Keep it somewhere safe.'); }
      catch (e) { console.error(e); toast('Couldn’t build the file. Check your connection and try again.'); }
    },
    openCopy() {
      sheet(`<h2>Open a saved copy</h2><p>Paste the link you sent yourselves, or choose the file you downloaded.</p><label class="field" style="margin-top:18px"><span>Your link</span><input type="text" id="pasted" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://"><small id="pasted-say" role="status"></small></label><div class="acts"><button class="btn" data-do="openLink">Open the link</button><button class="btn quiet" data-do="pickFile">Choose a file</button></div>`);
    },
    async openLink() {
      const m = $('#pasted').value.match(/plan=([^\s&]+)/), say = t => { $('#pasted-say').textContent = t; $('#pasted').focus(); };
      if (!m) return say('That doesn’t look like a plan link. It has #plan= in the middle.');
      let p = null; try { p = await P.decode(m[1]); } catch (e) { }
      if (!p) return say('Part of that link is missing. Copy the whole message and paste it again.');
      closeSheet(); offer(p, 'link');
    },
    pickFile() { const i = document.createElement('input'); i.type = 'file'; i.accept = '.html,.htm,.json,text/html,application/json'; i.onchange = async () => { const f = i.files[0]; if (!f) return; const p = P.fromFile(await f.text()); if (!p) { toast('That file doesn’t have a plan in it. Look for one ending in wedding-plan.html.'); return; } closeSheet(); offer(p, 'saved copy'); }; i.click(); },
    installed() { closeSheet(); if (S.plan.setup) kept(); },
    printAll() { print('all'); }, printDay() { print('day'); },
    async shareDay() { const text = V.dayText(); if (navigator.share) { try { await navigator.share({ title: 'The day', text }); return; } catch (e) { if (e.name === 'AbortError') return; } } copy(text, 'Day plan copied. Paste it into any chat.'); },
    calendar() { const c = ics(); if (!c) { toast('Set your wedding date first.'); return; } save(new Blob([c], { type: 'text/calendar' }), fileName('wedding-dates', 'ics')); toast('Open the file to add the dates.'); },
    async picture() {
      const blob = await picture(), name = fileName('songket', 'png'), file = new File([blob], name, { type: 'image/png' });
      if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
      save(blob, name); toast('Picture saved.');
    },
    install,
    wipe() {
      sheet(`<h2>Clear this plan?</h2><p>${esc(V.names() || 'Your plan')}: every name, price and note will be removed from this device. This can’t be undone.</p><div class="acts"><button class="btn quiet" data-do="download">Download a copy first</button><button class="btn" data-do="close">Keep it</button><button class="link warn" data-do="wipeNow">Clear it</button></div>`);
    },
    wipeNow() { P.wipe(); ui.cps = null; ui.tasks.clear(); closeSheet(); snapshot(); history.replaceState(null, '', location.pathname + location.search); show(() => { draw(); scrollTo(0, 0); }); },

    /* overlays */
    more() {
      const r = shown, row = (k, n, d) => `<a href="#/${k}" data-do="close"${r === k ? ' aria-current="page"' : ''}>${V.icon(k === 'details' ? 'journey' : k)}<span>${n}<small>${d}</small></span></a>`;
      sheet(`<nav class="menu" aria-label="More pages">${TOOLS.slice(3).map(t => row(...t)).join('')}${row('details', 'Wedding details', 'Names, date, venue, what’s included')}${row('copy', 'Your copy', 'Send, save, print or start again')}</nav>`);
    },
    close() { closeSheet(); },
    async closeWon() {
      const o = $('.won'), id = o.dataset.cp; o.remove(); document.body.style.overflow = '';
      if (shown !== 'journey') return go('#/');
      openCp(id, false); const n = P.current(); if (n && P.stat(n).total) openCp(n.id, true);
      await wait(calm.matches ? 0 : 540); const t = n ? $('#cp-' + n.id) : main; t.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' });
    }
  };
  document.addEventListener('click', e => { const el = e.target.closest('[data-do]'); if (el && DO[el.dataset.do]) { if (el.tagName === 'BUTTON') e.preventDefault(); DO[el.dataset.do](el, e); } else if (e.target.classList && e.target.classList.contains('veil')) closeSheet(); });

  const FORMS = {
    addOwn(form) { const i = $('input', form), t = i.value.trim(); if (!t) return i.focus(); S.plan.own.push({ id: P.uid(), cp: form.dataset.cp, title: t.slice(0, 160) }); changed(); redoCp(form.dataset.cp); const n = $(`#cp-${form.dataset.cp} .add-own input`); if (n) n.focus({ preventScroll: true }); },
    addGuest() { const i = $('#guest-new'), g = P.guestLine(i.value); if (!g) return i.focus(); S.plan.guests.push({ id: P.uid(), name: g.name, party: g.party, side: ui.side, rsvp: 'wait', group: '', phone: '', notes: '' }); changed(); keep(); const n = $('#guest-new'); n.value = ''; n.focus({ preventScroll: true }); say(`${g.name} added`); },
    addMany() { const L = $('#guest-many').value.split('\n').map(P.guestLine).filter(Boolean); if (!L.length) return; L.forEach(g => S.plan.guests.push({ id: P.uid(), name: g.name, party: g.party, side: ui.side, rsvp: 'wait', group: '', phone: '', notes: '' })); changed(); keep(); toast(`${P.count(L.length, 'household')} added.`); },
    addJob(form) { const i = $('input', form), t = i.value.trim(); if (!t) return i.focus(); S.plan.jobs.push({ id: P.uid(), job: t, who: '' }); changed(); keep(); }
  };
  document.addEventListener('submit', e => { const f = e.target.closest('[data-submit]'); if (f) { e.preventDefault(); FORMS[f.dataset.submit](f); } });

  document.addEventListener('input', e => {
    const el = e.target;
    if (el.dataset.b) {
      const v = 'n' in el.dataset ? P.num(el.value) : el.value, k = el.dataset.b;
      if (k.startsWith('pri.')) { if (v) S.plan.pri[k.slice(4)] = v; else delete S.plan.pri[k.slice(4)]; }
      else P.set(k, k.endsWith('.party') ? Math.min(200, Math.max(1, Math.round(v) || 1)) : v);
      changed({ typing: true });
      if (k === 'a' || k === 'b') { reknit(); const n = $('.bar-name'); if (n && shown !== 'start') { n.innerHTML = barName(); fitName(); } }
    }
    if (el.id === 'guest-find') { ui.find = el.value; $('#guest-rows').innerHTML = V.guestRows(); }
  });
  let knit; const reknit = () => { clearTimeout(knit); knit = setTimeout(() => $$('[data-kain]', main).forEach(h => h._loom && h._loom.paint(false)), 40); };
  document.addEventListener('change', e => {
    const el = e.target;
    if (el.dataset.tick) return tick(el.dataset.tick, el.checked);
    if (el.dataset.doc) { if (el.checked) S.plan.nik.docs[el.dataset.doc] = true; else delete S.plan.nik.docs[el.dataset.doc]; return changed(); }
    if (el.dataset.b) { changed(); if (/^(date|nikah|nik\.applied)$/.test(el.dataset.b)) { const w = $('.window'); if (w && shown === 'nikah') setTimeout(keep, 120); } }
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { if ($('.won')) DO.closeWon(); else closeSheet(); }
    if (e.key === 'Tab') { const box = $('.won') || $('.sheet'); if (!box) return; const L = $$('a[href],button,input', box); if (!L.length) return; const a = L[0], z = L[L.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  });

  /* ==========================================================================
     Overlays
     ========================================================================== */
  let backTo = null;
  let tidy = null;
  function sheet(body, after) { const t = tidy; tidy = after || null; if (t) t(); backTo = document.activeElement; over.innerHTML = `<div class="veil"><div class="sheet" role="dialog" aria-modal="true" tabindex="-1">${body}</div></div>`; document.body.style.overflow = 'hidden'; const box = $('.sheet'), h = $('h2', box); if (h) { h.id = 'sheet-h'; box.setAttribute('aria-labelledby', 'sheet-h'); } else box.setAttribute('aria-label', 'More pages'); box.focus(); }
  function closeSheet() { if (!$('.veil')) return; const t = tidy; tidy = null; if (t) t(); over.replaceChildren(); document.body.style.overflow = ''; if (backTo && backTo.isConnected) backTo.focus({ preventScroll: true }); }
  let toastT;
  function toast(text, act, fn) {
    const old = $('.toast'); if (old) old.remove(); clearTimeout(toastT);
    const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.innerHTML = `<span>${text}</span>`;
    if (act) { const b = document.createElement('button'); b.textContent = act; b.onclick = () => { t.remove(); fn(); }; t.append(b); }
    document.body.append(t); toastT = setTimeout(() => t.remove(), act ? 7000 : 4200);
  }
  function celebrate(c) {
    if ($('.won')) return; closeSheet();
    const L = P.cps(), i = L.indexOf(c), n = L.filter(x => P.stat(x).reached).length, all = n === L.length;
    const o = document.createElement('div'); o.className = 'won'; o.dataset.cp = c.id; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-labelledby', 'won-h');
    o.innerHTML = `<div class="band"></div><div class="won-text"><div class="wrap in"><div><p class="where">Checkpoint ${i + 1} reached</p><h2 id="won-h">${esc(c.name)}</h2></div><div><p>${esc(c.reached)}</p><div class="acts"><button class="btn" data-do="closeWon">${all ? 'See our cloth' : 'Keep going'}</button><button class="btn quiet" data-do="picture">Save a picture</button></div></div></div></div>`;
    document.body.append(o); document.body.style.overflow = 'hidden';
    const host = $('.band', o), big = Math.round((wide() ? 6 : 4) * dpr), rows = Math.ceil(host.clientHeight * dpr / big), lk = look();
    const w = loom(host, cols => {                                    // the whole screen in this checkpoint's motif
      const g = C.Grid(cols, rows), R = 35, y0 = Math.round((rows - R) / 2); let y = y0; while (y > 0) y -= R - 1;
      for (; y < rows; y += R - 1) C.stamp(g, C.band(cols, R, c.motif, lk), y, 0);
      return { grid: g, woven: () => true, look: lk };
    }, 0, big); w.fixed = true; w.paint('first');
    $('.btn', o).focus({ preventScroll: true }); say(`Checkpoint reached: ${c.name}. ${c.reached}`);
    if (navigator.vibrate) navigator.vibrate([14, 60, 14, 60, 26]);
  }

  /* ==========================================================================
     Their own copy
     ========================================================================== */
  const homeURL = () => online ? location.origin + location.pathname : (window.__PLAN_HOME__ || B.home);
  const shareURL = async () => homeURL() + '#plan=' + await P.encode(S.plan);
  const fileName = (what, ext) => [S.plan.a, S.plan.b].map(x => x.trim().replace(/[^\p{L}\p{N}]+/gu, '')).filter(Boolean).concat(what).join('-') + '.' + ext;
  function save(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  async function copy(text, done) {
    try { await navigator.clipboard.writeText(text); toast(done); }
    catch (e) { sheet(`<h2>Copy this</h2><div class="field" style="margin-top:16px"><textarea rows="6" readonly>${esc(text)}</textarea></div><div class="acts"><button class="btn" data-do="close">Done</button></div>`); $('.sheet textarea').select(); }
  }

  /* everything in one file: page, styles, fonts, code and the plan */
  async function wholeFile() {
    const data = JSON.stringify(Object.assign({}, S.plan, { saved: Date.now() })).replace(/</g, '\\u003c');
    const swap = (h, re, v) => h.replace(re, () => v);
    const paper = `<main id="main" tabindex="-1"><div class="wrap plain">${V.paper('all')}</div></main>`;
    if (PRISTINE) return swap(swap(PRISTINE, /<script id="plan-data" type="application\/json">[\s\S]*?<\/script>/, `<script id="plan-data" type="application/json">${data}</script>`), /<main[\s\S]*?<\/main>/, paper);
    const text = u => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.text(); });
    let [page, css] = await Promise.all([text('index.html'), text('assets/planner.css')]);
    for (const m of [...css.matchAll(/url\('(fonts\/[^']+)'\)/g)]) {
      const buf = new Uint8Array(await (await fetch('assets/' + m[1])).arrayBuffer()); let b = ''; for (let i = 0; i < buf.length; i++) b += String.fromCharCode(buf[i]);
      css = swap(css, m[0], `url(data:font/woff2;base64,${btoa(b)})`);
    }
    page = page.replace(/<link rel="(?:manifest|preload|icon|apple-touch-icon)"[^>]*>\n?/g, '').replace(/<meta (?:property="og|name="twitter)[^>]*>\n?/g, '');
    page = swap(page, /<link rel="stylesheet"[^>]*>/, `<style>${css}</style>`);
    page = swap(page, /<main[\s\S]*?<\/main>/, paper);
    const files = [...page.matchAll(/<script src="([^"]+)"><\/script>/g)];
    for (const [i, m] of files.entries()) {
      const code = (await text(m[1])).replace(/<\/script/gi, '<\\/script');
      page = swap(page, m[0], (i ? '' : `<script id="plan-data" type="application/json">${data}</script>\n<script>window.__PLAN_FILE__=JSON.parse(document.getElementById('plan-data').textContent);window.__PLAN_HOME__=${JSON.stringify(homeURL())};</script>\n`) + `<script>${code}</script>`);
    }
    return page;
  }

  /* opening someone else's copy, or an older one of your own */
  function offer(p, kind) {
    const who = esc(p.a && p.b ? `${p.a} & ${p.b}` : p.a || p.b || 'this');
    const use = () => { P.replace(p); ui.cps = null; ui.tasks.clear(); snapshot(); closeSheet(); spot = 0; history.replaceState(null, '', location.pathname + location.search + '#/'); show(() => { draw({ first: true }); scrollTo(0, 0); }); };
    p.setup = true;
    if (S.isNew || !S.plan.setup) { use(); toast(`This is ${who}’s plan. It’s saved on this device now.`); return; }
    const same = p.id === S.plan.id, d = p.saved ? new Date(p.saved) : null, stamp = d ? `${P.shortDate(d)}, ${d.toLocaleTimeString('en-SG', { hour: 'numeric', minute: '2-digit' }).toLowerCase()}` : '';
    sheet(`<h2>Open ${same ? 'this version' : who + '’s plan'}?</h2><p>${same ? `It’s your own plan, saved ${stamp}. ${p.saved < S.plan.saved ? 'The one on this device is newer.' : 'It’s newer than the one on this device.'}` : `You already have a plan on this device.`} Opening this ${kind} replaces what’s here.</p><div class="acts"><button class="btn" id="use">Open it</button><button class="btn quiet" data-do="close">Keep mine</button><button class="link" data-do="download">Download mine first</button></div>`);
    $('#use').onclick = use;
  }
  async function openShared() {
    const code = location.hash.slice(6), sig = String(C.hash(code)); history.replaceState(null, '', location.pathname + location.search);
    if (standalone() && peek('natsuku_opened') === sig) { if (shown === null) draw({ first: true }); return; }
    if (shown === null) draw();
    try { const p = await P.decode(code); if (!p) throw 0; if (standalone()) poke('natsuku_opened', sig); offer(p, 'link'); }
    catch (e) { sheet('<h2>This link is incomplete</h2><p>Some chat apps cut long links short. Ask them to send it again, or to send the file from “Your copy” instead.</p><div class="acts"><button class="btn" data-do="close">OK</button></div>'); }
  }

  /* paper */
  function strip() {
    const s = 4, cols = 451, N = 52, g = C.Grid(cols, N + 12), lk = look(), n = nameLines(cols, () => N - 8);
    C.paintEdge(g, 0, lk.edge, false); C.paintEdge(g, N + 6, lk.edge, true);
    C.stamp(g, C.letters(n, cols, N - 8, { pad: 20, lead: n.length > 1 ? 1.1 : 0.98 }), 10, 0);
    return C.render(g, s, lk, 'woven').toDataURL('image/jpeg', 0.9);
  }
  async function print(kind) {
    const box = $('#print'); box.innerHTML = V.paper(kind, strip());
    const i = $('img', box); if (i && i.decode) await i.decode().catch(() => { });
    window.print(); setTimeout(() => box.replaceChildren(), 1500);
  }

  /* a Story-sized picture of the cloth so far */
  async function picture() {
    await fonts;
    const W = 1080, H = 1920, s = 6, cols = 181, L = P.cps(), lk = look();
    const m = C.compose(cols, { bands: L.map(c => c.motif), field: 21, nameRows: 100, look: lk, progress: L.map(c => P.stat(c).p), names: nameLines(cols, () => 94, true), named: true });
    const full = C.render(m.grid, s, lk, 'woven'), bare = C.render(m.grid, s, lk, 'bare');
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    x.fillStyle = '#1c2923'; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(134,160,143,.17)'; for (let i = 0; i < W; i += s) x.fillRect(i + 2, 0, 2, H);
    for (let r = 0; r < m.rows; r++) x.drawImage(m.woven(r) ? full : bare, 0, r * s, W, s, 0, r * s, W, s);
    const y = m.rows * s, d = P.weddingDay(), n = L.filter(q => P.stat(q).reached).length; x.textAlign = 'center';
    x.fillStyle = '#f4eddc'; x.font = "400 58px 'Bodoni Moda',Didot,serif"; x.fillText(d ? P.longDate(d).replace(/^\w+ /, '') : 'Soon', W / 2, y + 108);
    x.fillStyle = '#c6cfc1'; x.font = "500 33px 'Avenir Next','Figtree',sans-serif"; x.fillText(n === L.length ? 'Every checkpoint reached' : `${n} of ${L.length} checkpoints reached`, W / 2, y + 166);
    x.fillStyle = '#9dab9f'; x.font = "400 26px 'Avenir Next','Figtree',sans-serif"; x.fillText(`${B.name} Wedding Planner`, W / 2, H - 42);
    return new Promise(r => c.toBlob(r, 'image/png'));
  }

  /* dates as calendar events */
  function ics() {
    const D = P.weddingDay(); if (!D) return '';
    const ev = [], day = d => P.iso(d).replace(/-/g, ''), t = s => s.replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n');
    const add = (d, sum, note) => ev.push(`BEGIN:VEVENT\r\nUID:${day(d)}-${ev.length}-${S.plan.id}@wedding-planner\r\nDTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}\r\nDTSTART;VALUE=DATE:${day(d)}\r\nDTEND;VALUE=DATE:${day(P.plus(d, 1))}\r\nSUMMARY:${t(sum)}\r\n${note ? `DESCRIPTION:${t(note)}\r\n` : ''}BEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:${t(sum)}\r\nTRIGGER:-PT15H\r\nEND:VALARM\r\nEND:VEVENT`);
    P.cps().forEach(c => { if (!P.stat(c).reached) add(P.aim(c), `${c.name}: aim to finish this checkpoint`, c.goal); });
    const r = P.romm(); if (r && !S.plan.nik.applied) { add(r.open, 'You can apply to ROMM from today', G.nikah.source); add(r.close, 'Last safe day to apply to ROMM', G.nikah.source); }
    if (P.twoDays()) add(P.nikahDay(), 'Our nikah', S.plan.venue);
    add(D, `${V.names() ? V.names() + '’s' : 'Our'} wedding`, S.plan.venue);
    P.payments().forEach(l => add(P.parse(l.due), `Pay ${l.who || l.item}: ${P.cash((l.agreed || l.plan) - l.paid)}`));
    return `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//${B.name}//Wedding Planner//EN\r\nCALSCALE:GREGORIAN\r\n${ev.join('\r\n')}\r\nEND:VCALENDAR\r\n`;
  }

  function qr() {
    const c = $('#qr'); if (!c || !window.QRGEN) return;
    try { const q = QRGEN(homeURL()), k = 6, z = 3, n = (q.size + z * 2) * k; c.width = c.height = n; const x = c.getContext('2d'); x.fillStyle = '#f4eddc'; x.fillRect(0, 0, n, n); x.fillStyle = '#1c2923'; for (let i = 0; i < q.size; i++) for (let j = 0; j < q.size; j++) if (q.mod[i][j]) x.fillRect((j + z) * k, (i + z) * k, k, k); } catch (e) { c.closest('.offer').remove(); }
  }

  /* home screen */
  let prompt = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; });
  async function install() {
    if (prompt) { prompt.prompt(); prompt = null; return; }
    if (!ios) { sheet('<h2>Add to your home screen</h2><p>Open your browser’s menu, then choose “Install app” or “Add to Home screen”.</p><div class="acts"><button class="btn" data-do="close">Got it</button></div>'); return; }
    /* An iPhone gives a home screen app its own empty storage. With no manifest it opens
       the address it was added from, so for as long as this sheet is up, that's the plan. */
    const tag = $('link[rel=manifest]'), was = location.hash, code = S.plan.setup ? await P.encode(S.plan) : '';
    if (code) { if (tag) tag.remove(); history.replaceState(null, '', location.pathname + location.search + '#plan=' + code); }
    sheet(`<h2>Add to your home screen</h2><p>Leave this open, then:</p><ol class="how"><li>Tap your browser’s Share button. On newer iPhones it’s behind the three dots.</li><li>Choose “Add to Home Screen”.</li><li>Tap “Add”.</li></ol><p>${code ? 'Your plan goes with it. From then on, open it from there, because changes you make here won’t follow.' : 'Start your plan from there, so it’s all in one place.'}</p><div class="acts"><button class="btn" data-do="installed">Done</button><button class="link" data-do="close">Not now</button></div>`,
      () => { if (!code) return; if (tag) document.head.append(tag); history.replaceState(null, '', location.pathname + location.search + (was || '#/')); });
  }

  /* ==========================================================================
     Go
     ========================================================================== */
  const fonts = Promise.race([Promise.all([document.fonts.load("500 40px 'Bodoni Moda'"), document.fonts.load("400 40px 'Bodoni Moda'")]).catch(() => { }), wait(1500)]);
  P.load(); snapshot(); persist();
  P.cps().forEach(c => { if (P.stat(c).reached && !S.plan.reached[c.id]) S.plan.reached[c.id] = P.iso(P.today()); });
  measure();
  addEventListener('hashchange', navigate);
  addEventListener('storage', e => { if (e.key && e.key.startsWith('natsuku_plan_v2') && e.newValue && shown !== 'start') { P.load(); snapshot(); keep(); } });
  let sized = innerWidth, rz;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (innerWidth === sized && dpr === Math.min(3, devicePixelRatio || 1)) return; sized = innerWidth; measure(); keep(); fitName(); }, 180); });
  addEventListener('pagehide', () => { if (timer && S.plan.setup) P.save(); });
  fonts.then(() => {
    if (/^#plan=/.test(location.hash)) openShared();
    else { draw({ first: route() === 'journey' || route() === 'landing' }); if (S.carried) toast('Your plan from the old planner is here, safe and sound.'); }
    if (!calm.matches) { const t0 = performance.now(); (function pass(t) { const k = Math.min(1, (t - t0) / 2600); sweep = -(1 - k) * 0.55; light(); if (k < 1) requestAnimationFrame(pass); })(t0); }
  });
  if (online && 'serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));
})();
