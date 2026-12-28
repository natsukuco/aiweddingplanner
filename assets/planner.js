/* ==========================================================================
   Putting it together: pages on screen, taps and typing, the photographs
   developing, and everything that lets a couple keep their own copy.
   ========================================================================== */
(function () {
  'use strict';
  const G = window.GUIDE, B = G.brand, P = window.Plan, V = window.Pages, S = P.S, ui = V.ui, esc = V.esc;
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const html = document.documentElement, body = document.body, main = $('#main'), over = $('#over');
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), wide = matchMedia('(min-width:980px)');
  const online = /^https?:$/.test(location.protocol) && !P.FILE;
  const PRISTINE = P.FILE ? '<!DOCTYPE html>\n' + html.outerHTML : null;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const here = () => location.pathname + location.search;

  /* a photo that can't load leaves a plain plate behind, and nothing breaks */
  document.addEventListener('error', e => { const i = e.target; if (i.tagName !== 'IMG') return; const box = i.closest('.print,.cover-photo,.opener-photo,.setup-cover'); if (box) box.classList.add('no-photo'); else i.remove(); }, true);
  document.addEventListener('load', e => { if (e.target.tagName === 'IMG') e.target.classList.add('in'); }, true);

  /* ==========================================================================
     Pages
     ========================================================================== */
  const TOOLS = [['money', 'Money', 'Planned, agreed, paid'], ['guests', 'Guests', 'Who’s coming'], ['day', 'The day', 'Hour by hour'], ['vendors', 'Vendors', 'Who you’re hiring'], ['outfits', 'Outfits', 'Every look'], ['helpers', 'Helpers', 'Who does what'], ['registry', 'Registry', 'Dates and documents'], ['notes', 'Notes', 'Anything worth keeping']];
  const PAGES = ['journey', 'copy', 'details', 'start'].concat(TOOLS.map(t => t[0]));
  function route() {
    const r = (location.hash.replace(/^#\/?/, '').split('?')[0]) || 'journey';
    if (r === 'start') return 'start';
    if (!S.plan.setup) return 'landing';
    return PAGES.includes(r) ? r : r === 'nikah' ? 'registry' : 'journey';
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
  /* their own cover photo: kept on this device, beside the plan it belongs to */
  const PIC = 'natsuku_photo', isPic = s => /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s || '');
  const inFile = () => { const e = $('#plan-photo'); return e ? e.textContent.trim() : ''; };
  function findPhoto() { let d = null; try { d = JSON.parse(peek(PIC)); } catch (e) { } const s = d && d.id === S.plan.id ? d.src : P.FILE && P.FILE.id === S.plan.id ? inFile() : ''; ui.photo = isPic(s) ? s : ''; }
  function keepPhoto(src) { ui.photo = isPic(src) ? src : ''; try { localStorage.setItem(PIC, JSON.stringify({ id: S.plan.id, src: ui.photo })); return true; } catch (e) { return false; } }
  const persist = () => { if (online && S.plan.setup && !/Firefox/.test(UA) && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { }); };
  const env = () => ({ online, ios, app: inApp, device: /iPhone|iPod/.test(UA) ? 'iPhone' : 'iPad', canInstall: canInstall(), forgets: forgets(), due: due(), atHome: ios && standalone() });

  /* the names in the top bar, or their initials when there isn’t room */
  const barName = () => `<span class="full">${esc(V.names()) || 'Our wedding'}</span><span class="mono" aria-hidden="true">${esc([S.plan.a, S.plan.b].map(t => [...t.trim()][0]).filter(Boolean).join(' & ')) || 'Us'}</span>`;
  function fitName() { const n = $('.bar-name'), f = n && $('.full', n); if (!f) return; n.classList.remove('short'); n.classList.toggle('short', f.offsetWidth > n.clientWidth + 1); }

  function frame(r) {
    const off = r === 'landing' || r === 'start', cur = k => r === k ? ' aria-current="page"' : '';
    body.className = (off ? 'no-dock ' : '') + (r === 'landing' ? 'is-landing' : r === 'start' ? 'is-setup' : '');
    $('#bar').innerHTML = `<div class="bar-in"><a class="bar-name" href="#/">${off ? `<img src="icons/badge.png" alt="" width="32" height="32"><span>${esc(B.name)}</span>` : barName()}</a>` +
      (off ? '' : `<nav class="bar-links" aria-label="Pages"><a href="#/"${cur('journey')}>Plan</a>${TOOLS.map(([k, n]) => `<a href="#/${k}"${cur(k)}>${n}</a>`).join('')}</nav><div class="bar-end"><span class="saved" id="saved">Saved</span><a class="bar-copy" href="#/copy"${cur('copy')}>Your copy</a></div>`) +
      `</div>${off ? '' : '<div class="run-all" role="progressbar" aria-label="Whole plan" aria-valuemin="0" aria-valuemax="100"><i></i></div>'}`;
    $('#dock').innerHTML = off ? '' : [['', 'Plan', 'journey'], ['money', 'Money', 'money'], ['guests', 'Guests', 'guests'], ['day', 'The day', 'day']].map(([h, n, k]) => `<a href="#/${h}"${cur(k)}>${n}</a>`).join('') + `<button data-do="more" aria-haspopup="dialog"${['journey', 'money', 'guests', 'day'].includes(r) ? '' : ' aria-current="page"'}>More</button>`;
    $('meta[name=theme-color]').content = r === 'landing' ? '#17110c' : '#3f4f46';
    progress(); fitName();
    const t = { landing: G.front.title.join(' ').replace(/\.$/, ''), start: 'Start your plan', journey: V.names() ? V.names() + '’s wedding' : 'Our wedding' }[r] || (TOOLS.find(x => x[0] === r) || [0, { copy: 'Your copy', details: 'Wedding details' }[r]])[1];
    document.title = t + ' | ' + B.name + ' wedding guide';
  }
  function progress() { const p = P.overall(), e = $('.run-all'); if (!e) return; e.style.setProperty('--p', p); e.setAttribute('aria-valuenow', Math.round(p * 100)); }

  function draw(opt) {
    opt = opt || {};
    const r = route(), key = document.activeElement && document.activeElement !== body ? mark(document.activeElement) : null, y = scrollY;
    frame(r);
    main.innerHTML = (r === 'start' ? V.setup : V[r])(env());
    shown = r;
    if (r === 'copy') qr();
    if (opt.keep) { scrollTo(0, y); if (key) { const el = find(key); if (el) el.focus({ preventScroll: true }); } }
  }
  const mark = el => el.id ? ['id', el.id] : el.dataset && el.dataset.do ? ['do', el.dataset.do, el.dataset.id || ''] : el.dataset && el.dataset.b ? ['b', el.dataset.b] : null;
  const find = k => k[0] === 'id' ? document.getElementById(k[1]) : k[0] === 'b' ? $(`[data-b="${k[1]}"]`) : $$(`[data-do="${k[1]}"]`).find(e => (e.dataset.id || '') === k[2]);
  const keep = () => draw({ keep: true });

  /* cross-fade between pages. If the phone is too busy to start one, just change the page. */
  function show(fn) { if (document.startViewTransition && !calm.matches && document.visibilityState === 'visible') { let ran = false; const t = document.startViewTransition(() => { ran = true; fn(); }); setTimeout(() => { if (!ran) t.skipTransition(); }, 220); t.ready.catch(() => { }); t.finished.catch(() => { }); show.now = t.finished; return t.updateCallbackDone.catch(() => { }); } fn(); show.now = Promise.resolve(); return Promise.resolve(); }
  function navigate() {
    if (/^#plan=/.test(location.hash)) return openShared();
    const to = route();
    if (shown === 'journey' && to !== 'journey') spot = scrollY;
    const from = shown;
    show(() => {
      ui.find = ''; if (to !== from) { ui.guest = ui.moment = ui.outfit = null; if (!ui.stay) ui.line = null; ui.stay = false; }
      draw(); scrollTo(0, to === 'journey' && from !== 'start' && from !== 'landing' ? spot : 0);
      const h = $('h1', main); if (h && from) { main.focus({ preventScroll: true }); }
      if (ui.jump) { const j = ui.jump; ui.jump = null; openTask(j, true); }
      if (to === 'vendors' && ui.line) { const e = $(`[data-row="${ui.line}"]`); if (e) e.scrollIntoView({ block: 'center' }); }
    });
  }
  const go = h => { if (location.hash === h || (h === '#/' && !location.hash)) navigate(); else location.hash = h; };

  /* ==========================================================================
     After any change: save, refresh the small texts, develop the pictures
     ========================================================================== */
  let timer, warned = false, was = {};
  const cp = id => G.checkpoints.find(c => c.id === id);
  const snapshot = () => { was = {}; G.checkpoints.forEach(c => { was[c.id] = P.stat(c).p; }); };
  function store() {
    const ok = P.save(), e = $('#saved');
    if (e) { e.textContent = ok ? 'Saved' : 'Not saved'; e.classList.add('now'); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('now'), 1400); }
    if (!ok && !warned) { warned = true; toast('This browser won’t let us save. Download a copy before you close the page.'); }
  }
  function refresh() {
    $$('[data-live]', main).forEach(e => { const h = V.L(e.dataset.live); if (e._h !== h) { e._h = h; e.innerHTML = h; } });
    const v = $('.verdict[data-live=verdict]'); if (v) { const m = P.money(); v.classList.toggle('warn', m.free < 0 && !!m.budget); }
    $$('.task', main).forEach(li => {
      const h = P.findTask(li.dataset.task); if (!h) return;
      const skip = P.isSkip(h.t), done = !skip && P.isDone(h.t);
      li.classList.toggle('is-done', done); li.classList.toggle('is-skip', skip);
      const box = $('[data-tick]', li); if (box && box.checked !== done) box.checked = done;
    });
    $$('.cp', main).forEach(a => a.classList.toggle('is-reached', P.stat(cp(a.dataset.cp)).reached));
    const now = P.current();
    $$('[data-frame]', main).forEach((li, i) => { const c = cp(li.dataset.frame), s = P.stat(c); li.className = s.reached ? 'is-reached' : now && now.id === c.id ? 'is-now' : ''; $('button', li).setAttribute('aria-label', `${i + 1} ${c.name}: ${s.done} of ${s.total} done`); });
    $$('[data-print]', main).forEach(e => e.style.setProperty('--p', P.stat(cp(e.dataset.print)).p.toFixed(3)));
    progress();
  }
  function changed(o) {
    o = o || {};
    clearTimeout(timer); if (o.typing) timer = setTimeout(store, 500); else store();
    refresh();
    let won = null;
    P.cps().forEach(c => {
      const s = P.stat(c), before = was[c.id];
      was[c.id] = s.p;
      if (!s.reached) delete S.plan.reached[c.id];
      else if (!S.plan.reached[c.id] && !o.typing) { S.plan.reached[c.id] = P.iso(P.today()); won = { c, from: before === undefined || before === 1 ? 0.1 : before }; }
    });
    if (won) { store(); refresh(); setTimeout(() => celebrate(won.c, won.from), o.quick ? 0 : 650); }
  }

  /* ==========================================================================
     Turning to a checkpoint. The small picture grows into the big one.
     ========================================================================== */
  const say = t => { $('#say').textContent = t; };
  const under = () => ($('#bar').offsetHeight || 0);
  const smooth = () => calm.matches ? 'auto' : 'smooth';
  function setCp(id, open) {
    const a = $('#cp-' + id); if (!a) return;
    if (open) ui.cps.add(id); else ui.cps.delete(id);
    $('.cp-body>div', a).innerHTML = open ? V.cpBody(cp(id)) : '';
    a.classList.toggle('is-open', open); $('.cp-btn', a).setAttribute('aria-expanded', open);
  }
  function turn(id, open, o) {
    o = o || {};
    const a = $('#cp-' + id); if (!a) return Promise.resolve();
    const pic = $('.cp-pic', a), from = o.from || pic, name = (e, n) => { if (e) e.style.viewTransitionName = n; };
    if (!o.still) name(from, 'print');
    return (o.still ? f => { f(); return Promise.resolve(); } : show)(() => {
      name(from, ''); if (!o.still) name(pic, 'print');
      if (open) [...ui.cps].forEach(k => { if (k !== id) setCp(k, false); });
      if (a.classList.contains('is-open') !== open) setCp(id, open);
      if (o.task) { toggleTask(o.task, true, true); toRow(o.task, 'auto'); }
      else { const t = a.getBoundingClientRect().top; if (open || t < under()) scrollTo(0, t + scrollY - under()); }
      if (show.now && !o.still) show.now.then(() => name(pic, ''), () => name(pic, ''));
    }).then(() => { if (!o.still) (show.now || Promise.resolve()).then(() => name(pic, ''), () => name(pic, '')); });
  }
  const toRow = (id, how) => { const li = $(`.task[data-task="${id}"]`); if (li) scrollTo({ top: li.getBoundingClientRect().top + scrollY - under() - (wide.matches ? 30 : 8), behavior: how }); };
  function openTask(id, still) {
    const h = P.findTask(id); if (!h) return;
    const focus = () => { const b = $(`.task[data-task="${id}"] .task-main`); if (b) b.focus({ preventScroll: true }); };
    if (still || !ui.cps.has(h.c.id)) return turn(h.c.id, true, { task: id, still }).then(focus);
    toggleTask(id, true); toRow(id, smooth()); focus();
  }
  function toggleTask(id, force, now) {
    const li = $(`.task[data-task="${id}"]`), h = P.findTask(id); if (!li || !h) return;
    const open = force === undefined ? !ui.tasks.has(id) : force, box = $('.task-in', li);
    if (open) { ui.tasks.add(id); box.innerHTML = V.taskBody(h.t); if (!now) void li.offsetHeight; } else { ui.tasks.delete(id); setTimeout(() => { if (!ui.tasks.has(id)) box.replaceChildren(); }, 450); }
    li.classList.toggle('is-open', open); $('.task-main', li).setAttribute('aria-expanded', open);
  }
  const redoTask = id => { const li = $(`.task[data-task="${id}"]`), h = P.findTask(id); if (li && h && ui.tasks.has(id)) $('.task-in', li).innerHTML = V.taskBody(h.t); };
  /* re-draw the open checkpoint, when what's in it has changed */
  function redoCp() {
    if (shown !== 'journey') return keep();
    const key = mark(document.activeElement || body);
    ui.cps.forEach(id => { const a = $('#cp-' + id); if (a) $('.cp-body>div', a).innerHTML = V.cpBody(cp(id)); });
    if (key) { const el = find(key); if (el) el.focus({ preventScroll: true }); }
    refresh();
  }
  function tick(id, v) {
    const h = P.findTask(id); if (!h) return;
    P.setDone(h.t, v); if (v && navigator.vibrate) navigator.vibrate(12);
    const s = P.stat(h.c); say(`${h.t.title}: ${v ? 'done' : 'not done'}. ${s.done} of ${s.total} in ${h.c.name}.`);
    changed(); redoTask(id);
  }
  /* remove something, with a way back */
  function drop(list, id, name) {
    const L = S.plan[list], i = L.findIndex(x => x.id === id); if (i < 0) return;
    const gone = L.splice(i, 1)[0]; changed(); redoCp();
    toast(`${name || 'That'} is gone.`, 'Undo', () => { S.plan[list].splice(i, 0, gone); changed(); redoCp(); });
  }
  const toggle = (k, id) => { const open = ui[k] !== id; ui[k] = open ? id : null; keep(); if (!open) return; const b = $$(`[data-id="${id}"][aria-expanded=true]`)[0]; if (b) { const t = b.getBoundingClientRect().top; if (t < under() || t > innerHeight * 0.6) scrollTo({ top: scrollY + t - under() - 16, behavior: smooth() }); } };
  const blank = o => P.blankLine(o);
  const which = () => P.twoDays() ? (ui.dayTab === 'ceremony' ? 'ceremony' : 'main') : '';
  const jumpTo = sel => { const i = $(sel); if (i) { i.focus(); if (i.select) i.select(); } };

  /* ceremonies: tap a suggestion on or off, or add your own */
  function cers(fn) {
    const old = JSON.stringify([S.plan.cers, S.plan.day]);
    fn(); changed();
    if (shown === 'start') { const y = scrollY, key = mark(document.activeElement || body); $('.cers', main).outerHTML = V.cerPicker(); scrollTo(0, y); const el = key && find(key); if (el) el.focus({ preventScroll: true }); } else redoCp();
    return () => { [S.plan.cers, S.plan.day] = JSON.parse(old); changed(); if (shown === 'start') draw({ keep: true }); else redoCp(); };
  }

  /* ==========================================================================
     Taps
     ========================================================================== */
  const top = opt => { draw(opt); scrollTo(0, 0); };
  const DO = {
    /* first steps */
    start() { ui.step = 0; go('#/start'); },
    look() { S.plan.setup = true; S.isNew = false; store(); snapshot(); show(() => top()); },
    forward() { ui.step++; show(() => { top(); const h = $('.setup-q h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }); },
    back() { ui.step--; show(() => top()); },
    quit() { if (S.plan.setup) go('#/details'); else { history.replaceState(null, '', here()); show(() => top()); } },
    finish() {
      S.plan.setup = true; S.isNew = false; ui.cps = null; ui.step = 0;
      snapshot(); P.cps().forEach(c => { if (P.stat(c).reached) S.plan.reached[c.id] = P.iso(P.today()); }); store();
      spot = 0; history.replaceState(null, '', here() + '#/');
      html.classList.add('opening'); show(() => top()); const off = () => html.classList.remove('opening'); show.now.then(off, off); persist();
    },
    part(el) { const k = el.dataset.id; S.plan.parts[k] = !S.plan.parts[k]; el.setAttribute('aria-checked', S.plan.parts[k]); changed(); },
    must(el) { const k = el.dataset.id; if (S.plan.pri[k] === 'must') delete S.plan.pri[k]; else S.plan.pri[k] = 'must'; el.setAttribute('aria-pressed', S.plan.pri[k] === 'must'); changed(); },
    cer(el) {
      const n = el.dataset.id, c = S.plan.cers.find(x => x.name === n), had = c && (c.lead || c.phone || c.needs);
      const undo = cers(() => c ? P.dropCer(c.id) : P.addCer(n));
      if (had) toast(`${esc(n)} is off your plan.`, 'Undo', undo);
    },
    registry(el) { const k = el.dataset.id; S.plan.reg.kind = S.plan.reg.kind === k ? '' : k; changed(); redoCp(); },

    /* the plan */
    cp(el) { const id = el.dataset.id; turn(id, !ui.cps.has(id)); },
    goCp(el) { const id = el.dataset.id; if (ui.cps.has(id)) { const a = $('#cp-' + id); scrollTo({ top: a.getBoundingClientRect().top + scrollY - under(), behavior: smooth() }); $('.cp-btn', a).focus({ preventScroll: true }); } else turn(id, true, { from: $('.print', el) }).then(() => $('#cp-' + id + ' .cp-btn').focus({ preventScroll: true })); },
    task(el) { toggleTask(el.dataset.id); },
    goTask(el) { if (shown === 'journey') openTask(el.dataset.id); else { ui.jump = el.dataset.id; go('#/'); } },
    done(el) { tick(el.dataset.id, true); toggleTask(el.dataset.id, false); },
    skip(el) { const h = P.findTask(el.dataset.id); P.setSkip(h.t, true); toggleTask(h.t.id, false); changed(); toast('Set aside. It no longer counts.', 'Undo', () => { P.setSkip(h.t, false); changed(); }); },
    unskip(el) { const h = P.findTask(el.dataset.id); P.setSkip(h.t, false); changed(); redoTask(h.t.id); },
    dropOwn(el) { const id = el.dataset.id, h = P.findTask(id); drop('own', id, `“${esc(h.t.title)}”`); },
    split() { if (!S.plan.budget) { toast('Set your total first.'); return; } P.suggestSplit(); changed(); if (shown === 'money') keep(); toast('Shared out. Change any line that doesn’t fit.'); },

    /* money and vendors */
    line(el) { toggle('line', el.dataset.id); },
    toVendor(el) { ui.line = el.dataset.id; ui.stay = true; },
    book(el) { const l = P.line(el.dataset.id); l.status = l.status === 'booked' ? '' : 'booked'; if (l.status) ui.line = null; changed(); keep(); },
    addLine() { const l = blank(); S.plan.lines.push(l); ui.line = l.id; changed(); keep(); jumpTo(`[data-b="lines.#${l.id}.item"]`); },
    addVendor() { const l = blank({ vendor: 'Someone else', item: 'Someone else' }); S.plan.lines.push(l); ui.line = l.id; changed(); keep(); jumpTo(`[data-b="lines.#${l.id}.vendor"]`); },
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
    addMoment() { const w = which(), L = P.moments(w), z = L[L.length - 1], d = { id: P.uid(), t: z && P.isTime(z.t) ? P.toTime(P.mins(z.t) + z.dur) : '', dur: 15, what: '', part: w === 'ceremony' ? 'ceremony' : z ? z.part : 'ready', who: '', needs: '' }; S.plan.day.push(d); ui.moment = d.id; changed(); keep(); jumpTo(`[data-b="day.#${d.id}.what"]`); },
    shift(el) { const by = +el.dataset.v, L = P.moments(which()), i = L.findIndex(d => d.id === el.dataset.id); L.slice(i).forEach(d => { if (P.isTime(d.t)) d.t = P.toTime(P.mins(d.t) + by); }); changed(); keep(); },
    dropMoment(el) { const d = S.plan.day.find(x => x.id === el.dataset.id); ui.moment = null; drop('day', d.id, `“${esc(d.what || 'That moment')}”`); },
    resetDay() { const old = S.plan.day; S.plan.day = P.fresh().day; P.syncCers(null, true); ui.moment = null; changed(); keep(); toast('Back to our typical day.', 'Undo', () => { S.plan.day = old; changed(); keep(); }); },

    /* outfits and helpers */
    outfit(el) { toggle('outfit', el.dataset.id); },
    addOutfit(el) { const o = { id: P.uid(), who: el.dataset.id, look: '', how: '', source: '', notes: '' }; S.plan.outfits.push(o); ui.outfit = o.id; changed(); keep(); jumpTo(`[data-b="outfits.#${o.id}.look"]`); },
    dropOutfit(el) { const o = S.plan.outfits.find(x => x.id === el.dataset.id); ui.outfit = null; drop('outfits', o.id, esc(o.look || 'That look')); },
    addHelper() { const h = { id: P.uid(), name: '', role: '', phone: '' }; S.plan.helpers.push(h); changed(); keep(); jumpTo(`[data-b="helpers.#${h.id}.name"]`); },
    dropHelper(el) { const h = S.plan.helpers.find(x => x.id === el.dataset.id); drop('helpers', h.id, esc(h.name || 'That helper')); },
    dropJob(el) { const j = S.plan.jobs.find(x => x.id === el.dataset.id); drop('jobs', j.id, 'That job'); },

    /* their copy */
    async sendLink() {
      const url = await shareURL();
      if (navigator.share) { try { await navigator.share({ title: 'Our wedding plan', text: (V.names() ? V.names() + '’s' : 'Our') + ' wedding plan', url }); kept(); return; } catch (e) { if (e.name === 'AbortError') return; } }
      await copy(url, url.length > 6000 ? 'Copied. It’s a long link, so if a chat app cuts it, send the file instead.' : 'Link copied. Paste it into your chat together.'); kept();
    },
    copyBlank() { copy(homeURL(), 'Link copied.'); },
    async download() {
      try { save(new Blob([await wholeFile()], { type: 'text/html' }), fileName('wedding-plan', 'html')); kept(); toast('Downloaded. Keep it somewhere safe.'); }
      catch (e) { console.error(e); toast('Couldn’t build the file. Check your connection and try again.'); }
    },
    openCopy() {
      sheet(`<h2>Open a <em>saved copy.</em></h2><p>Paste the link you sent yourselves, or choose the file you downloaded.</p><div class="fields"><label class="field full"><span>Your link</span><input type="text" id="pasted" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://"><small id="pasted-say" role="status"></small></label></div><div class="acts"><button class="btn small" data-do="openLink">Open the link</button><button class="btn small quiet" data-do="pickFile">Choose a file</button></div>`);
    },
    async openLink() {
      const m = $('#pasted').value.match(/plan=([^\s&]+)/), say = t => { $('#pasted-say').textContent = t; $('#pasted').focus(); };
      if (!m) return say('That doesn’t look like a plan link. It has #plan= in the middle.');
      let p = null; try { p = await P.decode(m[1]); } catch (e) { }
      if (!p) return say('Part of that link is missing. Copy the whole message and paste it again.');
      closeSheet(); offer(p, 'link');
    },
    pickFile() { const i = document.createElement('input'); i.type = 'file'; i.accept = '.html,.htm,.json,text/html,application/json'; i.onchange = async () => { const f = i.files[0]; if (!f) return; const text = await f.text(), p = P.fromFile(text); if (!p) { toast('That file doesn’t have a plan in it. Look for one ending in wedding-plan.html.'); return; } const m = /<script id="plan-photo" type="text\/plain">([^<]*)<\/script>/.exec(text); closeSheet(); offer(p, 'saved copy', m ? m[1].trim() : ''); }; i.click(); },
    installed() { closeSheet(); if (S.plan.setup) kept(); },
    printAll() { print('all'); }, printDay() { print('day'); },
    async shareDay() { const text = V.dayText(); if (navigator.share) { try { await navigator.share({ title: 'The day', text }); return; } catch (e) { if (e.name === 'AbortError') return; } } copy(text, 'Day plan copied. Paste it into any chat.'); },
    calendar() { const c = ics(); if (!c) { toast('Set your wedding date first.'); return; } save(new Blob([c], { type: 'text/calendar' }), fileName('wedding-dates', 'ics')); toast('Open the file to add the dates.'); },
    picture() { const w = $('.won'); if (w) w.remove(); makeCover(); },
    ownPhoto() { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = () => { const f = i.files[0]; if (f) usePhoto(f); }; i.click(); },
    noPhoto() { keepPhoto(''); recover(); makeCover(); },
    async saveCover() {
      const c = $('.cover-maker canvas'); if (!c) return;
      let blob = null; try { blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.92)); } catch (e) { }
      if (!blob) return toast('This browser wouldn’t let us save it. Take a screenshot instead.');
      const name = fileName('cover', 'jpg'), file = new File([blob], name, { type: 'image/jpeg' });
      if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
      save(blob, name); toast('Cover saved.');
    },
    install,
    wipe() {
      sheet(`<h2>Clear <em>this plan?</em></h2><p>${esc(V.names() || 'Your plan')}: every name, price and note will be removed from this device. This can’t be undone.</p><div class="acts"><button class="btn small" data-do="close">Keep it</button><button class="btn small quiet" data-do="download">Download a copy first</button><button class="link warn" data-do="wipeNow">Clear it</button></div>`);
    },
    wipeNow() { P.wipe(); try { localStorage.removeItem(PIC); } catch (e) { } ui.photo = ''; ui.cps = null; ui.tasks.clear(); closeSheet(); snapshot(); history.replaceState(null, '', here()); show(() => top()); },

    /* overlays */
    more() {
      const row = (k, n, d) => `<a href="#/${k}" data-do="close"${shown === k ? ' aria-current="page"' : ''}>${n}<small>${d}</small></a>`;
      sheet(`<nav class="menu" aria-label="More pages">${TOOLS.slice(3).map(t => row(...t)).join('')}${row('details', 'Wedding details', 'Names, date, venue, ceremonies')}${row('copy', 'Your copy', 'Send, save, print or start again')}</nav>`);
    },
    close() { closeSheet(); },
    closeWon() {
      const o = $('.won'), id = o.dataset.cp; body.style.overflow = '';
      if (shown !== 'journey') { o.remove(); return go('#/'); }
      const n = P.current();
      if (n && n.id !== id) { const c = document.activeElement; if (c) c.blur(); o.remove(); return turn(n.id, true).then(() => $('#cp-' + n.id + ' .cp-btn').focus({ preventScroll: true })); }
      show(() => { o.remove(); setCp(id, false); scrollTo(0, 0); });
    }
  };
  document.addEventListener('click', e => { const el = e.target.closest('[data-do]'); if (el && DO[el.dataset.do]) { if (el.tagName === 'BUTTON') e.preventDefault(); DO[el.dataset.do](el, e); } else if (e.target.classList && e.target.classList.contains('veil')) closeSheet(); });

  const guest = g => ({ id: P.uid(), name: g.name, party: g.party, side: ui.side, rsvp: 'wait', group: '', phone: '', notes: '' });
  const FORMS = {
    addCer() { const i = $('#cer-new'), t = i.value.trim().replace(/\s+/g, ' '); if (!t) return i.focus(); const twin = S.plan.cers.some(c => c.name.toLowerCase() === t.toLowerCase()); i.value = ''; if (!twin) cers(() => P.addCer(t)); $('#cer-new').value = ''; $('#cer-new').focus({ preventScroll: true }); say(`${t} added`); },
    addOwn(form) { const i = $('input', form), t = i.value.trim(); if (!t) return i.focus(); S.plan.own.push({ id: P.uid(), cp: form.dataset.cp, title: t.slice(0, 160) }); changed(); redoCp(); const n = $(`#cp-${form.dataset.cp} [data-submit=addOwn] input`); if (n) n.focus({ preventScroll: true }); },
    addGuest() { const i = $('#guest-new'), g = P.guestLine(i.value); if (!g) return i.focus(); S.plan.guests.push(guest(g)); changed(); keep(); const n = $('#guest-new'); n.value = ''; n.focus({ preventScroll: true }); say(`${g.name} added`); },
    addMany() { const L = $('#guest-many').value.split('\n').map(P.guestLine).filter(Boolean); if (!L.length) return; L.forEach(g => S.plan.guests.push(guest(g))); changed(); keep(); toast(`${P.count(L.length, 'household')} added.`); },
    addJob(form) { const i = $('input', form), t = i.value.trim(); if (!t) return i.focus(); S.plan.jobs.push({ id: P.uid(), job: t, who: '' }); changed(); keep(); $('[data-submit=addJob] input').focus({ preventScroll: true }); }
  };
  document.addEventListener('submit', e => { const f = e.target.closest('[data-submit]'); if (f) { e.preventDefault(); FORMS[f.dataset.submit](f); } });

  document.addEventListener('input', e => {
    const el = e.target;
    if (el.type === 'date' || el.type === 'time') el.toggleAttribute('data-empty', !el.value);
    if (el.dataset.b) {
      const v = 'n' in el.dataset ? P.num(el.value) : el.value, k = el.dataset.b, cer = /^cers\.#([^.]+)\.(name|lead)$/.exec(k);
      if (k.startsWith('pri.')) { if (v) S.plan.pri[k.slice(4)] = v; else delete S.plan.pri[k.slice(4)]; }
      else {
        if (cer) { const c = S.plan.cers.find(x => x.id === cer[1]); if (c) c[cer[2] === 'name' ? '_was' : '_led'] = c[cer[2]]; }
        P.set(k, k.endsWith('.party') ? Math.min(200, Math.max(1, Math.round(v) || 1)) : v);
        if (cer) P.syncCers();
      }
      changed({ typing: true });
      if (k === 'a' || k === 'b') { $$('[data-names]', main).forEach(n => { n.outerHTML = V.masthead(n.tagName.toLowerCase()); }); const n = $('.bar-name .full'); if (n) { n.parentElement.innerHTML = barName(); fitName(); } }
    }
    if (el.id === 'guest-find') { ui.find = el.value; $('#guest-rows').innerHTML = V.guestRows(); }
  });
  document.addEventListener('change', e => {
    const el = e.target;
    if (el.dataset.tick) return tick(el.dataset.tick, el.checked);
    if (el.dataset.doc) { const d = S.plan.reg.docs; if (el.checked) d[el.dataset.doc] = true; else delete d[el.dataset.doc]; return changed(); }
    if (el.dataset.b) { changed(); if (/^(date|cday|reg\.applied)$/.test(el.dataset.b) && $('.window') && shown === 'registry') setTimeout(keep, 120); }
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { if ($('.won')) DO.closeWon(); else closeSheet(); }
    if (e.key === 'Tab') { const box = $('.won') || $('.sheet'); if (!box) return; const L = $$('a[href],button,input,textarea', box); if (!L.length) return; const a = L[0], z = L[L.length - 1]; if (e.shiftKey && (document.activeElement === a || document.activeElement === box)) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  });

  /* ==========================================================================
     Overlays
     ========================================================================== */
  let backTo = null, tidy = null;
  function sheet(inside, after) { const t = tidy; tidy = after || null; if (t) t(); backTo = document.activeElement; over.innerHTML = `<div class="veil"><div class="sheet" role="dialog" aria-modal="true" tabindex="-1">${inside}</div></div>`; body.style.overflow = 'hidden'; const box = $('.sheet'), h = $('h2', box); if (h) { h.id = 'sheet-h'; box.setAttribute('aria-labelledby', 'sheet-h'); } else box.setAttribute('aria-label', 'More pages'); box.focus(); }
  function closeSheet() { if (!$('.veil')) return; const t = tidy; tidy = null; if (t) t(); over.replaceChildren(); body.style.overflow = ''; if (backTo && backTo.isConnected) backTo.focus({ preventScroll: true }); }
  let toastT;
  function toast(text, act, fn) {
    const old = $('.toast'); if (old) old.remove(); clearTimeout(toastT);
    const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.innerHTML = `<span>${text}</span>`;
    if (act) { const b = document.createElement('button'); b.textContent = act; b.onclick = () => { t.remove(); fn(); }; t.append(b); }
    body.append(t); toastT = setTimeout(() => t.remove(), act ? 7000 : 4200);
  }
  /* the picture comes up while they watch */
  function celebrate(c, from) {
    if ($('.won')) return; closeSheet();
    const L = P.cps(), i = L.indexOf(c), all = L.every(x => P.stat(x).reached), [a, b] = c.reached;
    const o = document.createElement('div'); o.className = 'won'; o.dataset.cp = c.id; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-labelledby', 'won-h');
    o.innerHTML = `<figure class="won-pic">${V.print(c.id, { p: from, quiet: true, sizes: '(min-width:980px) 50vw, 92vw' })}<figcaption>${esc(c.name)}, ${P.shortDate(P.today())}</figcaption></figure>
      <div class="won-text"><p class="label">Checkpoint ${i + 1} of ${L.length}</p><h2 id="won-h">${esc(a)} <em>${esc(b)}</em></h2><div class="acts"><button class="btn" data-do="closeWon">${all ? 'Back to our plan' : 'Keep going'}</button>${all || c.id === 'agree' || c.id === 'register' ? '<button class="btn quiet" data-do="picture">Make a cover</button>' : ''}</div></div>`;
    body.append(o); body.style.overflow = 'hidden';
    const pic = $('.print', o), im = $('img', pic), up = () => requestAnimationFrame(() => requestAnimationFrame(() => pic.style.setProperty('--p', 1)));
    if (im && !im.complete) { im.addEventListener('load', up, { once: true }); setTimeout(up, 2500); } else up();
    $('.btn', o).focus({ preventScroll: true }); say(`Checkpoint reached. ${a} ${b}`);
    if (navigator.vibrate) navigator.vibrate([14, 60, 14, 60, 26]);
  }

  /* ==========================================================================
     Their own copy
     ========================================================================== */
  const homeURL = () => online ? location.origin + location.pathname : (window.__PLAN_HOME__ || B.home);
  const shareURL = async () => homeURL() + '#plan=' + await P.encode(S.plan);
  const fileName = (what, ext) => [S.plan.a, S.plan.b].map(x => x.trim().replace(/[^\p{L}\p{N}]+/gu, '')).filter(Boolean).concat(what).join('-') + '.' + ext;
  function save(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  async function copy(text, done) {
    try { await navigator.clipboard.writeText(text); toast(done); }
    catch (e) { sheet(`<h2>Copy <em>this.</em></h2><div class="fields"><label class="field full"><span>Press and hold, then copy</span><textarea rows="6" readonly>${esc(text)}</textarea></label></div><div class="acts"><button class="btn small" data-do="close">Done</button></div>`); $('.sheet textarea').select(); }
  }

  /* everything in one file: page, styles, fonts, code and the plan */
  async function wholeFile() {
    const data = JSON.stringify(Object.assign({}, S.plan, { saved: Date.now() })).replace(/</g, '\\u003c');
    const swap = (h, re, v) => h.replace(re, () => v);
    const paper = `<main id="main" tabindex="-1"><div class="wrap plain">${V.paper('all')}</div></main>`;
    const plan = `<script id="plan-data" type="application/json">${data}</script>`, photo = `<script id="plan-photo" type="text/plain">${ui.photo}</script>`;
    if (PRISTINE) return swap(swap(swap(PRISTINE, /<script id="plan-data" type="application\/json">[\s\S]*?<\/script>/, plan), /<script id="plan-photo" type="text\/plain">[^<]*<\/script>/, photo), /<main[\s\S]*?<\/main>/, paper);
    const ok = r => { if (!r.ok) throw new Error(r.url + ' ' + r.status); return r; }, text = u => fetch(u).then(ok).then(r => r.text());
    const inline = async (u, type) => { const buf = new Uint8Array(await fetch(u).then(ok).then(r => r.arrayBuffer())); let b = ''; for (let i = 0; i < buf.length; i++) b += String.fromCharCode(buf[i]); return `data:${type};base64,${btoa(b)}`; };
    let [page, css] = await Promise.all([text('index.html'), text('assets/planner.css')]);
    for (const m of [...css.matchAll(/url\('((?:fonts\/[^']+)|grain\.png)'\)/g)]) css = swap(css, m[0], `url(${await inline('assets/' + m[1], /png$/.test(m[1]) ? 'image/png' : 'font/woff2')})`);
    page = page.replace(/<link rel="(?:manifest|preload|icon|apple-touch-icon)"[^>]*>\n?/g, '').replace(/<meta (?:property="og|name="twitter)[^>]*>\n?/g, '');
    page = swap(page, /<link rel="stylesheet"[^>]*>/, `<style>${css}</style>`).replace('<body class="boot">', '<body>');
    page = swap(page, /<main[\s\S]*?<\/main>/, paper);
    const files = [...page.matchAll(/<script src="([^"]+)"><\/script>/g)];
    for (const [i, m] of files.entries()) {
      const code = (await text(m[1])).replace(/<\/script/gi, '<\\/script');
      page = swap(page, m[0], (i ? '' : `${plan}\n${photo}\n<script>window.__PLAN_FILE__=JSON.parse(document.getElementById('plan-data').textContent);window.__PLAN_HOME__=${JSON.stringify(homeURL())};</script>\n`) + `<script>${code}</script>`);
    }
    return page;
  }

  /* opening someone else's copy, or an older one of your own */
  function offer(p, kind, photo) {
    const who = esc(p.a && p.b ? `${p.a} & ${p.b}` : p.a || p.b || 'this');
    const use = () => { P.replace(p); if (isPic(photo)) keepPhoto(photo); findPhoto(); ui.cps = null; ui.tasks.clear(); snapshot(); closeSheet(); spot = 0; history.replaceState(null, '', here() + '#/'); show(() => top()); };
    p.setup = true;
    if (S.isNew || !S.plan.setup) { use(); toast(`This is ${who === 'this' ? 'the' : who + '’s'} plan. It’s saved on this device now.`); return; }
    const same = p.id === S.plan.id, d = p.saved ? new Date(p.saved) : null, stamp = d ? `${P.shortDate(d)}, ${d.toLocaleTimeString('en-SG', { hour: 'numeric', minute: '2-digit' }).toLowerCase()}` : '';
    sheet(`<h2>Open <em>${same ? 'this version?' : who === 'this' ? 'this plan?' : who + '’s plan?'}</em></h2><p>${same ? `It’s your own plan, saved ${stamp}. ${p.saved < S.plan.saved ? 'The one on this device is newer.' : 'It’s newer than the one on this device.'}` : 'You already have a plan on this device.'} Opening this ${kind} replaces what’s here.</p><div class="acts"><button class="btn small" id="use">Open it</button><button class="btn small quiet" data-do="close">Keep mine</button><button class="link" data-do="download">Download mine first</button></div>`);
    $('#use').onclick = use;
  }
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return String(h >>> 0); };
  async function openShared() {
    const code = location.hash.slice(6), sig = hash(code); history.replaceState(null, '', here());
    if (standalone() && peek('natsuku_opened') === sig) { if (shown === null) draw(); return; }
    if (shown === null) draw();
    try { const p = await P.decode(code); if (!p) throw 0; if (standalone()) poke('natsuku_opened', sig); offer(p, 'link'); }
    catch (e) { sheet('<h2>This link is <em>incomplete.</em></h2><p>Some chat apps cut long links short. Ask them to send it again, or to send the file from “Your copy” instead.</p><div class="acts"><button class="btn small" data-do="close">OK</button></div>'); }
  }

  /* on paper */
  function print(kind) { const box = $('#print'); box.innerHTML = V.paper(kind); fonts.then(() => { window.print(); setTimeout(() => box.replaceChildren(), 1500); }); }

  /* ---------- a cover with their names on it, sized for Stories ---------- */
  function makeCover() {
    sheet(`<h2>Your <em>cover.</em></h2><p>${ui.photo ? 'This is the front of your plan now. Save it as a picture to share.' : 'Put the two of you on the front. Your photo stays on this device, and in any copy you download.'}</p><div class="cover-maker"><canvas width="1080" height="1920" role="img" aria-label="Your cover, with your names and date"></canvas></div><div class="acts"><button class="btn small${ui.photo ? ' quiet' : ''}" data-do="ownPhoto">${ui.photo ? 'Change the photo' : 'Choose a photo'}</button><button class="btn small${ui.photo ? '' : ' quiet'}" data-do="saveCover">Save as a picture</button>${ui.photo ? '<button class="link" data-do="noPhoto">Take our photo off</button>' : ''}<button class="link" data-do="close">Close</button></div>`);
    paintCover();
  }
  /* shrink it first: a phone photo is far bigger than a cover needs */
  async function usePhoto(file) {
    const url = URL.createObjectURL(file), pic = await picture(url); URL.revokeObjectURL(url);
    if (!pic) return toast('That photo wouldn’t open. Try a JPG or PNG.');
    const at = (max, q) => { const k = Math.min(1, max / Math.max(pic.naturalWidth, pic.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(pic.naturalWidth * k); c.height = Math.round(pic.naturalHeight * k); c.getContext('2d').drawImage(pic, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q); };
    if (!keepPhoto(at(1600, 0.8)) && !keepPhoto(at(1000, 0.72))) toast('There’s no room to keep this photo here, so it’ll be gone when you close the page. Save the picture first.');
    recover(); makeCover();
  }
  const recover = () => { const box = $('.cover-photo', main); if (!box) return; const y = scrollY; draw({ keep: true }); scrollTo(0, y); };
  const picture = src => new Promise(r => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  async function paintCover() {
    const c = $('.cover-maker canvas'); if (!c) return;
    const ours = V.SHOTS.cover && (V.SHOTS.cover.tall || V.SHOTS.cover), url = ui.photo || (ours && V.PB ? `${V.PB}${ours.file}-${ours.w[ours.w.length - 1]}.webp` : '');
    const [pic, grain] = await Promise.all([url ? picture(url) : null, online ? picture('assets/grain.png') : null, fonts]);
    const x = c.getContext('2d'), W = 1080, H = 1920, M = 84, serif = "'Cormorant Garamond',Georgia,serif", sans = "'Avenir Next',Figtree,sans-serif";
    x.fillStyle = '#2e3b34'; x.fillRect(0, 0, W, H);
    if (pic) { const k = Math.max(W / pic.naturalWidth, H / pic.naturalHeight), w = pic.naturalWidth * k, h = pic.naturalHeight * k; x.drawImage(pic, (W - w) / 2, (H - h) * (ui.photo ? 0.4 : 0.5), w, h); }
    const shade = (y0, y1, a0, a1) => { const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, `rgba(23,17,12,${a0})`); g.addColorStop(1, `rgba(23,17,12,${a1})`); x.fillStyle = g; x.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0)); };
    if (pic) { shade(0, 900, .66, 0); shade(1100, H, 0, .82); }
    if (grain) { x.globalAlpha = .9; x.fillStyle = x.createPattern(grain, 'repeat'); x.fillRect(0, 0, W, H); x.globalAlpha = 1; }
    /* the names, as large as the longest one allows */
    const { L } = V.nameLines(), font = (i, s) => `${i ? 'italic ' : ''}500 ${s}px ${serif}`;
    const fit = L.map(([t, i]) => { x.font = font(i, 100); return 100 * (W - 2 * M) / x.measureText(t).width; }), size = Math.min(330, ...fit);
    x.textBaseline = 'alphabetic'; x.letterSpacing = '-6px';
    let y = 70 + size * .8;
    L.forEach(([t, i]) => { x.font = font(i, size); x.fillStyle = i ? '#dec58e' : '#f4eedc'; x.fillText(t, M - size * .04, y); y += size * .84; });
    x.letterSpacing = '0px';
    /* the date, the place and how long there is to go */
    const D = P.weddingDay(), n = P.daysLeft(), foot = [];
    if (D) foot.push(['italic', P.longDate(D).replace(/^\w+ /, ''), 84, '#f4eedc']);
    if (S.plan.venue.trim()) foot.push(['', S.plan.venue.trim(), 40, '#e8e0c9']);
    if (n !== null && n > 0) foot.push(['', `${n.toLocaleString('en-SG')} ${n === 1 ? 'day' : 'days'} to go`, 40, '#dec58e']);
    y = H - 170; foot.reverse().forEach(([it, t, s, col]) => {
      let z = s; const f = () => it ? `italic 500 ${z}px ${serif}` : `500 ${z}px ${sans}`; x.font = f(); while (x.measureText(t).width > W - 2 * M && z > 24) { z -= 2; x.font = f(); }
      x.fillStyle = col; x.fillText(t, M, y); y -= it ? 120 : 66;
    });
    x.font = `italic 600 42px ${serif}`; x.fillStyle = '#e8e0c9'; x.fillText(B.name, M, H - 78);
    x.font = `500 27px ${sans}`; x.textAlign = 'right'; x.fillText('wedding guide', W - M, H - 79); x.textAlign = 'left';
  }

  /* dates as calendar events */
  function ics() {
    const D = P.weddingDay(); if (!D) return '';
    const ev = [], day = d => P.iso(d).replace(/-/g, ''), t = s => s.replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n');
    const add = (d, sum, note) => ev.push(`BEGIN:VEVENT\r\nUID:${day(d)}-${ev.length}-${S.plan.id}@wedding-planner\r\nDTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}\r\nDTSTART;VALUE=DATE:${day(d)}\r\nDTEND;VALUE=DATE:${day(P.plus(d, 1))}\r\nSUMMARY:${t(sum)}\r\n${note ? `DESCRIPTION:${t(note)}\r\n` : ''}BEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:${t(sum)}\r\nTRIGGER:-PT15H\r\nEND:VALARM\r\nEND:VEVENT`);
    P.cps().forEach(c => { if (!P.stat(c).reached) add(P.aim(c), `${c.name}: aim to finish this checkpoint`, c.goal); });
    const w = P.applyWindow(); if (w && !S.plan.reg.applied) { const at = w.reg ? w.reg.name : 'the registry', src = w.reg ? w.reg.source : 'https://www.marriage.gov.sg'; if (w.open) add(w.open, `You can apply to ${at} from today`, src); add(w.close, `Last safe day to apply to ${at}`, src); }
    if (P.twoDays()) add(P.ceremonyDay(), S.plan.cers.length === 1 ? S.plan.cers[0].name : 'Our ceremony', S.plan.venue);
    add(D, `${V.names() ? V.names() + '’s' : 'Our'} wedding`, S.plan.venue);
    P.payments().forEach(l => add(P.parse(l.due), `Pay ${l.who || l.item}: ${P.cash((l.agreed || l.plan) - l.paid)}`));
    return `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//${B.name}//Wedding Planner//EN\r\nCALSCALE:GREGORIAN\r\n${ev.join('\r\n')}\r\nEND:VCALENDAR\r\n`;
  }

  function qr() {
    const c = $('#qr'); if (!c || !window.QRGEN) return;
    try { const q = QRGEN(homeURL()), k = 6, z = 3, n = (q.size + z * 2) * k; c.width = c.height = n; const x = c.getContext('2d'); x.fillStyle = '#fbf7ea'; x.fillRect(0, 0, n, n); x.fillStyle = '#241b14'; for (let i = 0; i < q.size; i++) for (let j = 0; j < q.size; j++) if (q.mod[i][j]) x.fillRect((j + z) * k, (i + z) * k, k, k); } catch (e) { c.closest('.offer').remove(); }
  }

  /* home screen */
  let prompt = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; });
  async function install() {
    if (prompt) { prompt.prompt(); prompt = null; return; }
    if (!ios) { sheet('<h2>Add to your <em>home screen.</em></h2><p>Open your browser’s menu, then choose “Install app” or “Add to Home screen”.</p><div class="acts"><button class="btn small" data-do="close">Got it</button></div>'); return; }
    /* An iPhone gives a home screen app its own empty storage. With no manifest it opens
       the address it was added from, so for as long as this sheet is up, that's the plan. */
    const tag = $('link[rel=manifest]'), was = location.hash, code = S.plan.setup ? await P.encode(S.plan) : '';
    if (code) { if (tag) tag.remove(); history.replaceState(null, '', here() + '#plan=' + code); }
    sheet(`<h2>Add to your <em>home screen.</em></h2><p>Leave this open, then:</p><ol class="how"><li>Tap your browser’s Share button. On newer iPhones it’s behind the three dots.</li><li>Choose “Add to Home Screen”.</li><li>Tap “Add”.</li></ol><p>${code ? 'Your plan goes with it. From then on, open it from there, because changes you make here won’t follow.' : 'Start your plan from there, so it’s all in one place.'}</p><div class="acts"><button class="btn small" data-do="installed">Done</button><button class="link" data-do="close">Not now</button></div>`,
      () => { if (!code) return; if (tag) document.head.append(tag); history.replaceState(null, '', here() + (was || '#/')); });
  }

  /* ==========================================================================
     Go
     ========================================================================== */
  const fonts = Promise.race([Promise.all(["500 40px 'Cormorant Garamond'", "italic 500 40px 'Cormorant Garamond'"].map(f => document.fonts.load(f))).catch(() => { }), wait(1500)]);
  P.load(); findPhoto(); snapshot(); persist();
  if (!/^#plan=/.test(location.hash)) { const r = route(); if (r === 'landing') V.warm('hero'); else if ((r === 'journey' || r === 'start') && !ui.photo) V.warm('cover'); }
  P.cps().forEach(c => { if (P.stat(c).reached && !S.plan.reached[c.id]) S.plan.reached[c.id] = P.iso(P.today()); });
  addEventListener('hashchange', navigate);
  addEventListener('storage', e => { if (e.key && e.key.startsWith('natsuku_plan_v2') && e.newValue && shown !== 'start') { P.load(); snapshot(); keep(); } });
  let sized = innerWidth, rz;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (innerWidth === sized) return; sized = innerWidth; fitName(); }, 160); });
  addEventListener('pagehide', () => { if (timer && S.plan.setup) P.save(); });
  fonts.then(() => {
    if (/^#plan=/.test(location.hash)) openShared();
    else { draw(); if (S.carried) toast('Your plan from the old planner is here, safe and sound.'); }
    fitName();
    document.fonts.ready.then(() => { $$('[data-names]', main).forEach(n => { n.outerHTML = V.masthead(n.tagName.toLowerCase()); }); fitName(); });
  });
  if (online && 'serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));
})();
