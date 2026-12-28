/* ==========================================================================
   What each page looks like. Every function here returns HTML as text;
   planner.js puts it on screen and handles taps and typing.
   Anything a couple typed goes through esc() first.
   ========================================================================== */
(function (root) {
  'use strict';
  const G = root.GUIDE, B = G.brand, P = root.Plan, S = P.S;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const { cash, count, parse, iso, today, gap, longDate, shortDate, away } = P;

  /* what's open on screen right now (never saved) */
  const ui = { cps: null, tasks: new Set(), step: 0, line: null, guest: null, moment: null, outfit: null, side: 'a', filter: 'all', find: '', dayTab: 'main', photo: '' };

  /* ---------- headlines: the second half is set in italics ---------- */
  const split = t => `${esc(t[0])} <em>${esc(t[1])}</em>`;
  const label = t => `<p class="label">${t}</p>`;

  /* ---------- photographs ---------- */
  const SHOTS = G.photos || {};
  const online = /^https?:$/.test(location.protocol) && !P.FILE;
  const PB = SHOTS.base ? new URL(SHOTS.base, online ? location.href.split('#')[0] : root.__PLAN_HOME__ || B.home).href : '';
  const set = x => x.w.map(w => `${PB}${x.file}-${w}.webp ${w}w`).join(', ');
  function img(key, o) {
    const s = SHOTS[key]; if (!s || !PB) return ''; o = o || {};
    const at = o.at || s.at, el = `<img src="${PB}${s.file}-${s.w[0]}.webp" srcset="${set(s)}" sizes="${o.sizes || '100vw'}" alt="${o.quiet ? '' : esc(s.alt)}"${o.now ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"${at ? ` style="object-position:${at}"` : ''}>`;
    return s.tall && o.tall ? `<picture><source media="(max-width:759px)" srcset="${set(s.tall)}" sizes="100vw">${el}</picture>` : el;
  }
  const HERO = '(min-width:980px) 122vw, 100vw', COVER = '(min-width:980px) 62vw, 100vw';
  /* ask for the first picture early, before the page is drawn */
  function warm(key) {
    const s = SHOTS[key]; if (!s || !PB) return;
    const tall = s.tall && matchMedia('(max-width:759px)').matches, l = document.createElement('link');
    l.rel = 'preload'; l.as = 'image'; l.imageSrcset = set(tall ? s.tall : s); l.imageSizes = tall ? '100vw' : key === 'hero' ? HERO : COVER; l.fetchPriority = 'high'; document.head.append(l);
  }
  /* a print that develops as its checkpoint gets done */
  const print = (id, o) => { o = o || {}; const p = o.p === undefined ? P.stat(G.checkpoints.find(c => c.id === id)).p : o.p; return `<div class="print ${o.cls || ''}"${o.p === undefined ? ` data-print="${id}"` : ''} style="--p:${p.toFixed(3)}">${img(id, { sizes: o.sizes, quiet: o.quiet })}</div>`; };

  /* the couple's own photo if they've chosen one, or ours until they do */
  const coverPic = o => ui.photo ? `<img src="${ui.photo}" alt="The two of you" class="own" decoding="async">` : img('cover', Object.assign({ now: true, tall: true, quiet: true }, o));

  /* ---------- fields: data-b says where the answer is kept ---------- */
  function f(name, path, type, o) {
    o = o || {}; const v = P.get(path), money = type === 'cash';
    const t = { cash: 'number', num: 'number' }[type] || type || 'text';
    const val = (type === 'cash' || type === 'num') ? (v || '') : (v == null ? '' : v);
    const at = `data-b="${path}"${type === 'cash' || type === 'num' ? ' data-n' : ''}${/date|time/.test(t) && !val ? ' data-empty' : ''}${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}${o.id ? ` id="${o.id}"` : ''}`;
    let el;
    if (type === 'area') el = `<textarea ${at} rows="${o.rows || 4}">${esc(val)}</textarea>`;
    else if (type === 'pick') el = `<select ${at}>${o.options.map(([k, n]) => `<option value="${esc(k)}"${k === val ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
    else el = `<input type="${t}" ${at} value="${esc(val)}"${t === 'number' ? ' inputmode="decimal" min="0"' : ''}${o.list ? ` list="${o.list}"` : ''} autocomplete="off">`;
    return `<label class="field${o.full ? ' full' : ''}"><span>${name}</span>${money ? `<span class="cash">${el}</span>` : el}${o.hint ? `<small>${o.hint}</small>` : ''}</label>`;
  }
  const live = (key, tag, cls) => `<${tag} class="${cls || ''}" data-live="${key}">${L(key)}</${tag.split(' ')[0]}>`;

  /* ---------- names ---------- */
  const A = () => S.plan.a.trim(), Z = () => S.plan.b.trim();
  const names = () => A() && Z() ? `${A()} & ${Z()}` : A() || Z() || '';
  const whose = k => (k === 'a' ? A() : Z()) || (k === 'a' ? 'You' : 'Your partner');
  const sideName = k => k === 'both' ? 'Both of you' : ((k === 'a' ? A() : Z()) || '') ? (k === 'a' ? A() : Z()) + '’s side' : (k === 'a' ? 'Your side' : 'Your partner’s side');
  const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  const word = n => NUM[n] || String(n), Word = n => word(n)[0].toUpperCase() + word(n).slice(1);
  const and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  /* the couple's names as a cover line: one upright, one in italics. The widest line is
     measured, so the type can be as big as the cover allows. Long names get a second line. */
  const pen = document.createElement('canvas').getContext('2d');
  const ems = (t, it) => { pen.font = `${it ? 'italic ' : ''}500 100px 'Cormorant Garamond',Georgia,serif`; return pen.measureText(t).width / 100 - [...t].length * 0.024; };
  function nameLines() {
    const a = A().replace(/\s+/g, ' '), b = Z().replace(/\s+/g, ' '), widest = L => Math.max(...L.map(([t, it]) => ems(t, it)));
    let L = a && b ? [[a, 0], ['& ' + b, 1]] : a || b ? [[a || b, 0]] : [['The two', 0], ['of you', 1]];
    if (widest(L) > 5.2) L = L.flatMap(([t, it]) => {
      const w = t.split(' '), from = w[0] === '&' ? 2 : 1; if (ems(t, it) < 4.2 || w.length <= from) return [[t, it]];
      let best = null; for (let k = from; k < w.length; k++) { const p = [[w.slice(0, k).join(' '), it], [w.slice(k).join(' '), it]], m = widest(p); if (!best || m < best.m) best = { p, m }; }
      return best.p;
    });
    return { L, w: widest(L) };
  }
  function masthead(tag, cls) {
    const { L, w } = nameLines(), part = it => L.filter(x => x[1] === it).map(x => esc(x[0])).join(' <br>'), it = part(1);
    return `<${tag} class="names ${cls || ''}" style="--w:${(w * 1.03 + 0.04).toFixed(3)};--n:${L.length}" data-names>${part(0)}${it ? ` <em>${it}</em>` : ''}</${tag}>`;
  }

  /* ==========================================================================
     Small bits of text that keep themselves up to date while someone types
     ========================================================================== */
  const T = {
    count() {
      const n = P.daysLeft();
      if (n === null) return 'Pick a date, even a rough one.';
      if (n > 1) return `<b>${n.toLocaleString('en-SG')}</b> days to go`;
      if (n === 1) return 'Tomorrow';
      if (n === 0) return 'Today’s the day';
      return `Married for ${P.span(-n)}`;
    },
    when() {
      const d = P.weddingDay(), out = [];
      if (d) out.push(longDate(d));
      if (P.twoDays()) out.push(`${S.plan.cers.length === 1 ? esc(S.plan.cers[0].name) : 'Ceremony'} on ${longDate(parse(S.plan.cday))}`);
      if (S.plan.venue.trim()) out.push(esc(S.plan.venue.trim()));
      if (!d) out.push('Every deadline in your plan is counted back from it.');
      return out.join('<br>');
    },
    goalnow() {
      const c = P.current(); if (!c || !P.upNext(1)[0]) return '';
      const s = P.stat(c), d = P.aim(c), n = d ? gap(today(), d) : 0;
      return `${label(`Checkpoint ${P.cps().indexOf(c) + 1} of ${P.cps().length}`)}<p class="goal">${esc(c.goal)}</p><p class="goal-by">${d ? (n >= 0 ? `Aim for ${shortDate(d)}, ${away(n)}. ` : `Your aim was ${shortDate(d)}. `) : ''}${s.done} of ${s.total} done.</p>`;
    },
    next() {
      const n = P.upNext(1)[0], left = P.daysLeft();
      if (!n) return left !== null && left > 0
        ? `${label('Nothing left on your list')}<p class="next-title">Go and rest. <em>You’ve done it all.</em></p>`
        : `${label('That’s everything')}<p class="next-title">Congratulations, <em>you two.</em></p><div class="acts"><button class="btn" data-do="picture">Make a cover</button></div>`;
      return `${label('Do this next')}<p class="next-title">${esc(n.t.title)}</p><div class="acts"><button class="btn" data-do="goTask" data-id="${n.t.id}">Do it now</button><a class="link" href="#/details">Wedding details</a></div>${T.alert()}`;
    },
    alert() {
      const w = P.applyWindow(), hit = P.findTask('apply');
      if (!w || !hit || P.isDone(hit.t) || P.isSkip(hit.t)) return '';
      const t = today(), who = w.reg ? w.reg.name : 'your registry';
      if (w.day < t) return '';
      if (t > w.close) return `<p class="alert"><b>The registry needs 21 days’ notice.</b> Your ceremony is ${away(gap(t, w.day))}, so call them today about your options.</p>`;
      if (!w.open) return gap(t, w.close) <= 75 ? `<p class="alert">Apply to marry by ${shortDate(w.close)}, ${away(gap(t, w.close))}.</p>` : '';
      if (t < w.open) return gap(t, w.open) <= 45 ? `<p class="alert">You can apply to ${who} from ${shortDate(w.open)}, ${away(gap(t, w.open))}.</p>` : '';
      return `<p class="alert"><b>You can apply to ${who} now.</b> The last safe day is ${shortDate(w.close)}, ${away(gap(t, w.close))}.</p>`;
    },
    meta(id) {
      const c = G.checkpoints.find(x => x.id === id), s = P.stat(c);
      if (s.reached) { const d = parse(S.plan.reached[id]); return `<span>Reached${d ? ' on ' + shortDate(d) : ''}</span>`; }
      const d = P.aim(c); let a = '';
      if (d) { const n = gap(today(), d); a = n >= 0 ? `<span>Aim for ${shortDate(d)}<i>, ${away(n)}</i></span>` : `<span>Your aim was ${shortDate(d)}</span>`; }
      return a + `<span>${s.done ? `${s.done} of ${s.total} done` : count(s.total, 'thing') + ' to do'}</span>`;
    },
    skipped(id) {
      const c = G.checkpoints.find(x => x.id === id), n = P.tasksOf(c).filter(P.isSkip).length;
      return n ? `${count(n, 'thing')} set aside as not for you. Open one to put it back.` : '';
    },
    note(id) {
      const h = P.findTask(id); if (!h) return '';
      const t = h.t, p = S.plan, r = P.registry();
      if (P.isSkip(t)) return 'Not for us';
      if (t.vendor && P.line(t.vendor)) {
        const l = P.line(t.vendor), bits = [l.who && esc(l.who), l.agreed && cash(l.agreed)].filter(Boolean);
        if (bits.length) return bits.join(', ') + (l.status !== 'booked' ? ', not booked yet' : '');
      }
      if (t.line && P.line(t.line) && P.line(t.line).agreed) return cash(P.line(t.line).agreed);
      const own = {
        date: () => p.date ? longDate(parse(p.date)) : '',
        must: () => and(P.musts().map(k => (P.line(k) || {}).item).filter(Boolean).map(esc)),
        cers: () => and(p.cers.map(c => esc(c.name))),
        lead: () => and(p.cers.filter(c => c.lead).map(c => esc(c.lead))),
        count: () => p.heads ? count(p.heads, 'guest') : '',
        budget: () => p.budget ? cash(p.budget) : '',
        split: () => { const m = P.money(); return m.cost ? `${cash(m.cost)} planned` : ''; },
        registry: () => p.reg.kind === 'done' ? 'Already registered, or marrying abroad' : r ? r.name : '',
        people: () => and([p.reg.lead, p.reg.w1, p.reg.w2].filter(Boolean).map(esc)),
        docs: () => { if (!r) return ''; const n = r.docs.filter(d => p.reg.docs[d.id]).length; return n ? `${n} of ${r.docs.length} ready` : ''; },
        apply: () => { if (p.reg.applied) return 'Applied on ' + shortDate(parse(p.reg.applied)); const w = P.applyWindow(); return !w ? '' : w.open ? `Between ${shortDate(w.open)} and ${shortDate(w.close)}` : `By ${shortDate(w.close)}`; },
        list: () => { const g = P.heads(); return g.all ? `${count(g.all, 'person', 'people')} so far` : ''; },
        rsvp: () => { const g = P.heads(); return g.all ? `${g.yes} coming, ${g.wait} still to reply` : ''; },
        two: () => and([p.two.one, p.two.two].filter(Boolean).map(esc)),
        head: () => { const g = P.heads(); return g.yes ? `${count(g.yes, 'person', 'people')} coming` : ''; },
        jobs: () => { const n = p.jobs.filter(j => j.who).length; return n ? `${n} of ${p.jobs.length} jobs given out` : ''; },
        settle: () => { const m = P.money(); return m.owed ? `${cash(m.owed)} still owed` : ''; },
        honeymoon: () => esc(p.trip), address: () => esc(p.address)
      }[id];
      const x = own ? own() : ''; if (x) return x;
      if (P.isDone(t)) return '';
      return costText(t, true);
    },
    datehint() {
      const n = P.daysLeft(); if (n === null) return '';
      if (n < 0) return 'That date has passed. Is the year right?';
      if (n === 0) return 'That’s today!';
      const w = P.applyWindow();
      if (w && today() > w.close && w.day >= today()) return 'You need at least 21 days’ notice to marry in Singapore, so call the registry today.';
      return n < 330 ? `That’s ${count(n, 'day')} away. We’ll fit every checkpoint into it.` : `That’s ${count(n, 'day')} away. Plenty of time.`;
    },
    perhead() {
      const { budget, heads } = S.plan; if (!budget || !heads) return '';
      return `That’s about ${cash(budget / heads)} for each guest, everything included.`;
    },
    mustleft() { const n = P.musts().length; return n === 0 ? '' : n < 3 ? `${Word(3 - n)} more to go.` : n === 3 ? 'That’s your three.' : `You’ve picked ${n}. Three is easier to protect.`; },
    ofbudget() { const m = P.money(); if (!m.budget) return 'Set your total first, and we’ll suggest how to share it out.'; return m.cost ? (m.free >= 0 ? `${cash(m.cost)} of your ${cash(m.budget)} has a job.` : `That’s ${cash(-m.free)} more than your ${cash(m.budget)}.`) : `You have ${cash(m.budget)} to share out.`; },
    /* money */
    bar() {
      const m = P.money(); if (!m.cost && !m.budget) return '';
      return `<div class="weft" role="img" aria-label="${esc(`Paid ${cash(m.paid)}, agreed but not paid ${cash(m.owed)}, planned ${cash(m.planned)}, not planned ${cash(Math.max(0, m.free))}`)}">` +
        [['paid', m.paid], ['owed', m.owed], ['plan', m.planned], ['free', Math.max(0, m.free)]].map(([k, v]) => `<i class="w-${k}" style="flex-grow:${v}"></i>`).join('') + '</div>';
    },
    keys() {
      const m = P.money();
      return [['paid', 'Paid', m.paid], ['owed', 'Agreed, not paid', m.owed], ['plan', 'Planned', m.planned], ['free', 'Not planned yet', Math.max(0, m.free)]]
        .map(([k, n, v]) => `<div><dt><i class="k-${k}"></i>${n}</dt><dd>${cash(v)}</dd></div>`).join('');
    },
    verdict() {
      const m = P.money();
      if (!m.budget) return 'Set your total and the rest of this page wakes up.';
      if (m.free < 0) return `You’re ${cash(-m.free)} over your total. Trim something you marked as easy to skip, or raise the total together.`;
      if (!m.cost) return 'Nothing has a job yet. Start with a suggested split, then change what doesn’t fit.';
      return m.free ? `${cash(m.free)} still has no job.` : 'Every dollar has a job.';
    },
    net() {
      const m = P.money(); if (!m.cost && !m.income) return '<p>Give your lines a price and we’ll add them up.</p>';
      const net = m.cost - m.sure, guess = m.income - m.sure;
      return `<p class="owe">${cash(Math.max(0, net))}</p><p>is what the two of you pay yourselves${m.sure ? `, after ${cash(m.sure)} coming in` : ''}.${guess ? ` We’ve left out the ${cash(guess)} in cash gifts, because it isn’t promised.` : ''}</p>`;
    },
    group(g) { const L2 = P.linesOn().filter(l => l.group === g), c = L2.reduce((s, l) => s + P.price(l), 0); return c ? cash(c) : ''; },
    lname(id) { const l = P.line(id); return l ? (esc(l.item) || 'Untitled') + (S.plan.pri[id] === 'must' ? ' <i>must have</i>' : '') : ''; },
    lsub(id) { const l = P.line(id); return !l ? '' : l.status === 'booked' ? (l.who ? esc(l.who) + ', booked' : 'Booked') : esc(l.who); },
    lend(id) {
      const l = P.line(id); if (!l) return ''; const p = P.price(l); if (!p) return '<small>Not set</small>';
      const over = l.agreed && l.plan && l.agreed > l.plan;
      const sub = l.agreed || l.paid ? (l.paid >= p ? 'Paid' : l.paid ? `${cash(p - l.paid)} to pay` : 'Agreed') : 'Planned';
      return `${cash(p)}<small${over ? ' class="over"' : ''}>${over ? `${cash(l.agreed - l.plan)} over plan` : sub}</small>`;
    },
    /* guests */
    tally() { const g = P.heads(); return [['Invited', g.all], ['Coming', g.yes], ['Waiting', g.wait], ['Can’t come', g.no]].map(([n, v]) => `<div><dt>${n}</dt><dd>${v}</dd></div>`).join(''); },
    goal() {
      const g = P.heads(), h = S.plan.heads, exp = g.yes + g.wait; if (!g.all) return '';
      if (!h) return `You haven’t set a guest number yet. <button class="link" data-do="useHeads">Use ${exp}</button>`;
      if (exp > h) return `<span class="over">You planned for ${h}, and ${exp} could still come.</span> <button class="link" data-do="useHeads">Plan for ${exp}</button>`;
      return `You planned for ${h}. ${exp} could still come.`;
    },
    booked() { const v = P.vendorsOn(), n = v.filter(l => l.status === 'booked').length; return n === v.length ? 'Everyone’s booked.' : `${n} of ${v.length} booked.`; },
    savedlong() { const d = new Date(S.plan.saved || Date.now()), t = d.toLocaleTimeString('en-SG', { hour: 'numeric', minute: '2-digit' }).toLowerCase(); return iso(d) === iso(new Date()) ? `Last change today at ${t}.` : `Last change ${shortDate(d)} at ${t}.`; }
  };
  function L(k) { const [fn, arg] = k.split('|'); return T[fn](arg); }

  function costText(t, short) {
    const h = S.plan.heads, note = t.costNote ? ', ' + t.costNote : '';
    if (t.costEach) { const [a, b] = t.costEach; return short ? `Usually ${cash(a)} to ${cash(b)} a guest` : `Usually ${cash(a)} to ${cash(b)} a guest${note}.${h ? ` For ${h}, that’s ${cash(a * h)} to ${cash(b * h)}.` : ''}`; }
    if (t.cost) return `Usually ${cash(t.cost[0])} to ${cash(t.cost[1])}${short ? '' : note + '.'}`;
    return '';
  }

  /* ==========================================================================
     The mini-forms inside tasks
     ========================================================================== */
  const pick = (k, n, on, act) => `<button type="button" class="pick" data-do="${act}" data-id="${esc(k)}" aria-pressed="${on}">${esc(n)}</button>`;
  const priItems = () => P.linesOn().filter(l => !['buffer', 'transport', 'invites'].includes(l.id)).map(l => [l.id, l.item]);
  const musts = () => `<div class="picks">${priItems().map(([k, n]) => pick(k, n, S.plan.pri[k] === 'must', 'must')).join('')}</div>${live('mustleft', 'p', 'echo')}`;
  /* suggestions they can tap, and room for their own words */
  function cerPicker() {
    const mine = S.plan.cers, own = mine.filter(c => !G.ceremonies.includes(c.name));
    return `<div class="cers"><div class="picks">${G.ceremonies.map(n => pick(n, n, mine.some(c => c.name === n), 'cer')).join('')}${own.map(c => pick(c.name, c.name, true, 'cer')).join('')}</div>
      <form class="adder" data-submit="addCer"><input type="text" id="cer-new" aria-label="Another ceremony, in your own words" placeholder="Something else, in your words" maxlength="80" autocomplete="off"><button class="btn small quiet">Add</button></form></div>`;
  }
  const pickFirst = () => `<p class="fact">Choose your registry first.</p><div class="acts"><button class="btn small quiet" data-do="goTask" data-id="registry">Choose it now</button></div>`;
  const docs = () => { const r = P.registry(); return !r ? pickFirst() : `<div class="docs">${r.docs.map(d => `<label><input type="checkbox" data-doc="${d.id}"${S.plan.reg.docs[d.id] ? ' checked' : ''}><i></i><span>${esc(d.name)}</span></label>`).join('')}</div>`; };
  const people = () => S.plan.reg.kind === 'romm'
    ? `${f('Kadi or Naib Kadi', 'reg.lead')}${f('His number', 'reg.leadPhone', 'tel', { ph: '+65' })}${f('First witness', 'reg.w1')}${f('Second witness', 'reg.w2')}${f('Wali', 'reg.wali')}${f('Maskahwin', 'reg.mas', 'text', { ph: '$100 or a ring' })}`
    : `${f('Solemniser', 'reg.lead')}${f('Their number', 'reg.leadPhone', 'tel', { ph: '+65' })}${f('First witness', 'reg.w1')}${f('Second witness', 'reg.w2')}`;
  const regPicker = () => `<div class="cards" role="group" aria-label="Your registry">${Object.entries(G.registries).map(([k, r]) => `<button type="button" class="cardpick" data-do="registry" data-id="${k}" aria-pressed="${S.plan.reg.kind === k}"><b>${r.name}</b><span>${r.full}</span><small>${r.forWho}</small></button>`).join('')}<button type="button" class="cardpick" data-do="registry" data-id="done" aria-pressed="${S.plan.reg.kind === 'done'}"><b>Neither</b><span>Already registered, or marrying abroad</span><small>We’ll put the rest of this away</small></button></div>`;

  const FORM = {
    date: () => `<div class="fields">${f('Wedding date', 'date', 'date')}${f('Ceremony, if it’s on another day', 'cday', 'date')}${f('Venue, or your best idea', 'venue', 'text', { full: true, ph: 'Hotel, garden, still looking' })}</div>${live('datehint', 'p', 'echo')}`,
    must: () => `<p class="lead-in">You’d protect these if money got tight:</p>${musts()}`,
    families: () => `<div class="fields">${f('What each side asked for', 'notes.fam', 'area', { full: true, rows: 4 })}</div>`,
    cers: cerPicker,
    leads: () => S.plan.cers.map(c => `<div class="fields set">${f('Ceremony', `cers.#${c.id}.name`, 'text', { full: true })}${f('Who’s leading it', `cers.#${c.id}.lead`)}${f('Their number', `cers.#${c.id}.phone`, 'tel', { ph: '+65' })}</div>`).join(''),
    needs: () => `<div class="fields">${S.plan.cers.map(c => f(`For the ${esc(c.name)}`, `cers.#${c.id}.needs`, 'area', { full: true, rows: 3, ph: 'What to bring, and who’s bringing it' })).join('')}</div>`,
    count: () => `<div class="fields">${f('Guests, roughly', 'heads', 'num', { ph: '200' })}</div>${live('perhead', 'p', 'echo')}`,
    budget: () => `<div class="fields">${f('Everything included', 'budget', 'cash', { ph: '40000' })}</div>${live('perhead', 'p', 'echo')}`,
    split: () => `${live('ofbudget', 'p', 'fact')}<div class="acts"><button class="btn small" data-do="split">Suggest a split</button></div>`,
    registry: regPicker,
    people: () => S.plan.reg.kind ? `<div class="fields">${people()}</div>` : pickFirst(),
    docs,
    apply: () => `${window_()}<div class="fields">${f('Date you applied', 'reg.applied', 'date')}</div>`,
    list: () => live('goal', 'p', 'fact'),
    rsvp: () => `<dl class="tally">${T.tally()}</dl>`,
    two: () => `<div class="fields">${f('One of them', 'two.one')}${f('Their number', 'two.onePhone', 'tel', { ph: '+65' })}${f('The other', 'two.two')}${f('Their number', 'two.twoPhone', 'tel', { ph: '+65' })}</div>`,
    share: () => `<div class="acts"><button class="btn small" data-do="shareDay">Send the day plan</button><button class="btn small quiet" data-do="printDay">Print it</button></div>`,
    head: () => { const g = P.heads(); return g.all ? `<p class="fact">${count(g.yes, 'person', 'people')} said yes, and ${g.wait} haven’t replied. Count the maybes in or out before you call.</p>` : ''; },
    owed: () => { const o = P.linesOn().filter(l => l.agreed > l.paid); return o.length ? `<ul class="ruled">${o.map(l => `<li><span>${esc(l.who || l.item)}</span><b>${cash(l.agreed - l.paid)}</b></li>`).join('')}</ul>` : ''; },
    address: () => `<div class="fields">${f('New address', 'address', 'area', { full: true, rows: 2 })}</div>`,
    honeymoon: () => `<div class="fields">${f('Where to?', 'trip')}${P.line('honeymoon') ? f('Budget', 'lines.#honeymoon.plan', 'cash') : ''}</div>`
  };
  const vendorFields = l => `<div class="fields">
      ${f('Name', `lines.#${l.id}.who`)}${f('Phone', `lines.#${l.id}.phone`, 'tel', { ph: '+65' })}
      ${f('Price agreed', `lines.#${l.id}.agreed`, 'cash')}${f('Paid so far', `lines.#${l.id}.paid`, 'cash')}</div>`;
  const asks = t => t.ask ? `<details class="asks"><summary>Before you book, ask</summary><ol>${t.ask.map(q => `<li>${esc(q)}</li>`).join('')}</ol></details>` : '';

  function window_() {                                  // when they can apply, drawn as one line
    const w = P.applyWindow(); if (!w) return '<p class="fact">Set your date and we’ll work out exactly when you can apply.</p>';
    if (!w.open) return `<p class="fact">Apply by ${longDate(w.close)}. Choose your registry and we’ll show how early you can start.</p>`;
    const t = today(), from = t < w.open ? t : w.open, all = Math.max(1, gap(from, w.day)), at = d => Math.max(0, Math.min(100, gap(from, d) / all * 100));
    const o = at(w.open), c = at(w.close), n = at(t), tag = (d, b, x, cls) => `<span class="tag ${cls}" style="${x > 55 ? `right:${100 - x}%;text-align:right` : `left:${x}%`}"><b>${b}</b>${shortDate(d)}</span>`;
    return `<div class="window" role="img" aria-label="Apply between ${shortDate(w.open)} and ${shortDate(w.close)}. The ceremony is on ${shortDate(w.day)}.">
      <div class="rail"><i class="open" style="left:${o}%;width:${c - o}%"></i>
      <i class="pt" style="left:${o}%"></i><i class="pt" style="left:${c}%"></i><i class="pt end" style="left:100%"></i>${t >= from && t <= w.day ? `<i class="pt today" style="left:${n}%"></i>` : ''}
      ${tag(w.open, 'Apply from', o, 'up')}${tag(w.close, 'Last safe day', c, 'down')}<span class="tag up" style="right:0;text-align:right"><b>Ceremony</b>${shortDate(w.day)}</span></div></div>`;
  }

  /* ==========================================================================
     The plan: a cover, a contact sheet, seven checkpoints
     ========================================================================== */
  const OPENS = { money: 'Open Money', guests: 'Open Guests', day: 'Open The day', vendors: 'Open Vendors', outfits: 'Open Outfits', helpers: 'Open Helpers', registry: 'Open Registry' };
  function taskBody(t) {
    if (t.own) return `<div class="fields">${f('What needs doing', `own.#${t.id}.title`, 'text', { full: true })}</div><div class="acts">${P.isDone(t) ? '' : `<button class="btn small" data-do="done" data-id="${t.id}">Mark as done</button>`}<button class="link warn" data-do="dropOwn" data-id="${t.id}">Delete</button></div>`;
    const l = t.vendor && P.line(t.vendor), done = P.isDone(t), brief = costText(t, true), full = costText(t), c = full === brief + '.' && T.note(t.id) === brief ? '' : full, tip = `<p class="tip">${esc(P.said(t.tip))}</p>`;
    if (P.isSkip(t)) return `${tip}<div class="acts"><button class="btn small quiet" data-do="unskip" data-id="${t.id}">Put it back</button></div>`;
    const r = P.registry(), links = (t.links || []).concat(t.id === 'apply' && r ? [['Apply on marriage.gov.sg', r.source]] : []);
    return `${tip}${t.fact ? `<p class="fact">${esc(t.fact)}</p>` : ''}${c ? `<p class="fact">${c}</p>` : ''}
      ${l ? vendorFields(l) : ''}${t.line && P.line(t.line) ? `<div class="fields">${f('Cost', `lines.#${t.line}.agreed`, 'cash')}${f('Paid so far', `lines.#${t.line}.paid`, 'cash')}</div>` : ''}
      ${t.form ? FORM[t.form]() : ''}${asks(t)}
      ${t.promo && B.rates ? `<p class="promo">${esc(B.name)} made this guide, and photographs weddings of every kind in Singapore. <a class="link" href="${esc(B.rates)}" target="_blank" rel="noopener">See our packages</a></p>` : ''}
      <div class="acts">${done ? '' : `<button class="btn small" data-do="done" data-id="${t.id}">${l ? 'Mark as booked' : 'Mark as done'}</button>`}
      ${t.tool ? `<a class="btn small quiet" href="#/${t.tool}">${OPENS[t.tool]}</a>` : ''}
      ${links.map(([n, u]) => `<a class="link" href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join('')}
      <button class="link" data-do="skip" data-id="${t.id}">Not for us</button></div>`;
  }
  function item(t, i) {
    const open = ui.tasks.has(t.id), done = P.isDone(t) && !P.isSkip(t);
    return `<li class="task${done ? ' is-done' : ''}${P.isSkip(t) ? ' is-skip' : ''}${open ? ' is-open' : ''}" data-task="${t.id}">
      <div class="task-row"><label class="num"><input type="checkbox" data-tick="${t.id}"${done ? ' checked' : ''} aria-label="${esc(t.title)}"><span aria-hidden="true">${i + 1}</span></label>
      <button class="task-main" data-do="task" data-id="${t.id}" aria-expanded="${open}"><span class="task-title">${esc(t.title)}</span>${live('note|' + t.id, 'span', 'task-note')}</button></div>
      <div class="task-more"><div><div class="task-in">${open ? taskBody(t) : ''}</div></div></div></li>`;
  }
  const cpBody = c => `<ol class="tasks">${P.tasksOf(c).map(item).join('')}</ol>
      <form class="adder" data-submit="addOwn" data-cp="${c.id}"><input type="text" aria-label="Add something of your own" placeholder="Add something of your own" maxlength="160"><button class="btn small quiet">Add</button></form>
      ${live('skipped|' + c.id, 'p', 'skipped')}`;
  function checkpoint(c, i) {
    const s = P.stat(c), open = ui.cps.has(c.id);
    return `<article class="cp${open ? ' is-open' : ''}${s.reached ? ' is-reached' : ''}" id="cp-${c.id}" data-cp="${c.id}">
      <div class="wrap cp-grid"><header class="cp-head">
        <button class="cp-btn" data-do="cp" data-id="${c.id}" aria-expanded="${open}"><span class="cp-pic">${print(c.id, { quiet: true, sizes: '(min-width:980px) 520px, 92vw' })}</span>
        <span class="cp-no" aria-hidden="true">${i + 1}</span><span class="cp-words"><span class="vh">Checkpoint ${i + 1}: </span><span class="cp-title" role="heading" aria-level="2">${split(c.title)}</span>${live('meta|' + c.id, 'span', 'cp-meta')}</span><span class="cp-sign" aria-hidden="true"></span></button>
        <p class="cp-goal">${esc(c.goal)}</p></header>
      <div class="cp-body"><div>${open ? cpBody(c) : ''}</div></div></div></article>`;
  }

  /* the seven pictures side by side, the way a photographer reads a roll */
  const RING = '<svg class="ring" viewBox="0 0 120 86" preserveAspectRatio="none" aria-hidden="true"><path d="M27 9C52 0 96 1 110 21c12 18 3 45-19 54-26 10-66 8-80-9C-2 49 3 20 24 10c17-8 40-9 58-6"/></svg>';
  const TICKED = '<svg class="tickmark" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13.5c2 1.4 3.6 3 5 5.2C11.8 12.4 15.4 8 20.5 4.6"/></svg>';
  function contact() {
    const cur = P.current();
    return `<nav class="contact" aria-label="Your seven checkpoints"><ol>${P.cps().map((c, i) => { const s = P.stat(c), now = cur && cur.id === c.id; return `<li class="${s.reached ? 'is-reached' : now ? 'is-now' : ''}" data-frame="${c.id}"><button data-do="goCp" data-id="${c.id}" aria-label="${i + 1} ${esc(c.name)}: ${s.done} of ${s.total} done">${print(c.id, { quiet: true, sizes: '(min-width:980px) 180px, 15vw' })}${RING}${TICKED}<span aria-hidden="true"><b>${i + 1}</b> <i>${esc(c.name)}</i></span></button></li>`; }).join('')}</ol></nav>`;
  }

  /* where the browser is likely to forget, ask for a second copy in good time */
  function safe(o) {
    const b = (act, text, quiet) => `<button class="btn small${quiet ? ' quiet' : ''}" data-do="${act}">${text}</button>`;
    const say = o.forgets === 'app' ? `You’re in ${o.app}’s browser, and it may not keep your plan. Send yourselves the link, then open it in ${o.ios ? 'Safari' : 'Chrome'}.`
      : o.forgets === 'ios' ? `Your ${o.device} may clear this page’s saved data if you don’t open it for about a week. Put this guide on your home screen and your plan goes with it, or send yourselves the link.`
      : 'Safari clears a page’s saved data if you don’t open it for about a week. Send yourselves the link, or download a copy.';
    return `<section class="wrap safe"><div class="offer"><div><h2>Keep your plan <em>safe.</em></h2><p>${say}</p></div><div class="acts">${o.forgets === 'ios' ? b('install', 'Add to home screen') + b('sendLink', 'Send the link', 1) : b('sendLink', 'Send the link') + (o.forgets === 'mac' ? b('download', 'Download our copy', 1) : '')}</div></div></section>`;
  }
  function journey(o) {
    if (!ui.cps) { const c = P.current(); ui.cps = new Set(c ? [c.id] : []); }
    return `<section class="cover"><div class="cover-photo">${coverPic({ sizes: COVER })}<div class="cover-line">${masthead('h1')}<div class="cover-foot">${live('count', 'p', 'count')}<button class="link" data-do="picture">${ui.photo ? 'Change the photo' : 'Use our photo'}</button></div></div></div>
      <div class="cover-side"><div class="cover-when">${live('when', 'p')}</div>${live('goalnow', 'section', 'goalnow')}${live('next', 'section', 'next')}</div></section>
      ${contact()}${o.due ? safe(o) : ''}
      <section class="issue" aria-label="Your checkpoints">${P.cps().map(checkpoint).join('')}</section>${foot()}`;
  }

  /* ==========================================================================
     First visit
     ========================================================================== */
  function landing(o) {
    const L2 = G.checkpoints, W = G.front;
    return `<section class="opener"><div class="opener-photo">${img('hero', { now: true, tall: true, sizes: HERO })}</div>
      <div class="wrap opener-in">${label(esc(W.label))}<h1>${split(W.title)}</h1>
      <p class="opener-sub">${esc(W.sub)}</p>
      <div class="acts"><button class="btn" data-do="start">Start our plan</button><button class="link" data-do="openCopy">Open a saved copy</button></div>
      ${o.app ? `<p class="notice">You’re in ${o.app}’s browser, and it may not keep your plan. Open this page in ${o.ios ? 'Safari' : 'Chrome'} before you start. <button class="link" data-do="copyBlank">Copy the link</button></p>` : o.atHome ? '<p class="notice">Already have a plan? Tap “Open a saved copy” and paste its link here.</p>' : ''}</div></section>
      <section class="wrap statement"><p class="big">${split(W.statement)}</p>
      <div class="cols">${W.about.map(t => `<p>${esc(t)}</p>`).join('')}</div></section>
      <section class="darkroom"><div class="wrap"><h2 class="big">${split(W.develops)}</h2>
      <ol class="proofs">${[[0, 'Nothing done yet'], [0.45, 'Halfway there'], [1, 'Checkpoint reached']].map(([p, n]) => `<li>${print('style', { p, quiet: true, sizes: '(min-width:760px) 30vw, 80vw' })}<span>${n}</span></li>`).join('')}</ol></div></section>
      <section class="wrap contents"><h2 class="big">${split(W.contents)}</h2><ol>${L2.map((c, i) => `<li><span class="cp-no" aria-hidden="true">${i + 1}</span><div><h3>${split(c.title)}</h3><p>${esc(c.goal)}</p></div>${print(c.id, { p: 1, quiet: true, sizes: '(min-width:760px) 260px, 30vw' })}</li>`).join('')}</ol></section>
      <section class="wrap regulars"><h2 class="big">${split(W.rest)}</h2>
      <dl>${[['Money', 'What’s planned, agreed and paid, and what you still owe.'], ['Guests', 'One line per household, with who’s replied.'], ['The day', 'Hour by hour, ready to send to everyone working it.'], ['Vendors', 'Names, prices, and what to ask before you pay.'], ['Outfits', 'Every look, for both of you.'], ['Helpers', 'Who’s doing what, so nobody has to ask you.'], ['Registry', 'Your exact dates and documents, for ROM or ROMM.'], ['Notes', 'The things you’d otherwise lose in a chat.']].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></section>
      <section class="closer"><div class="opener-photo">${img('cover', { quiet: true, tall: true })}</div><div class="wrap"><h2 class="big">${split(W.end)}</h2><div class="acts"><button class="btn" data-do="start">Start our plan</button><button class="link" data-do="look">Look around first</button></div></div></section>${foot()}`;
  }

  /* ==========================================================================
     Setting up: five questions
     ========================================================================== */
  const STEPS = [
    () => `<h1>Who’s getting <em>married?</em></h1><p>Watch your names go on the cover.</p><div class="fields">${f('Your first name', 'a', 'text', { id: 'su-a' })}${f('Your partner’s first name', 'b', 'text')}</div>`,
    () => `<h1>When’s <em>the wedding?</em></h1><p>A rough date is fine. Every deadline is counted back from it, and moves if it does.</p><div class="fields">${f('Wedding date', 'date', 'date')}${f('Ceremony, if it’s on another day', 'cday', 'date')}${f('Venue, or your best idea', 'venue', 'text', { full: true, ph: 'Hotel, garden, still looking' })}</div>${live('datehint', 'p', 'echo')}`,
    () => `<h1>How will you <em>marry?</em></h1><p>Pick every ceremony you’re having. None is fine, and so is using your own words.</p>${cerPicker()}`,
    () => `<h1>How many people, <em>and how much?</em></h1><p>Rough numbers now save a lot of rework later.</p><div class="fields">${f('Guests', 'heads', 'num', { ph: '200' })}${f('Total budget', 'budget', 'cash', { ph: '40000' })}</div>${live('perhead', 'p', 'echo')}`,
    () => `<h1>If you could only spend on <em>three things?</em></h1><p>Pick the ones you’d protect. They get a bigger share when we suggest a budget.</p>${musts()}`
  ];
  const partSwitches = () => `<div class="switches">${G.parts.map(p => `<button type="button" class="switch" role="switch" data-do="part" data-id="${p.id}" aria-checked="${S.plan.parts[p.id]}"><span><b>${esc(p.name)}</b><small>${esc(p.note)}</small></span><i class="tog"></i></button>`).join('')}</div>`;
  function setup() {
    const i = ui.step, last = i === STEPS.length - 1;
    return `<div class="setup"><div class="setup-cover">${coverPic({ sizes: COVER })}${masthead('p')}</div><div class="setup-in">
      <p class="steps">${i + 1} of ${STEPS.length}</p><div class="setup-q">${STEPS[i]()}</div>
      <div class="setup-foot"><button class="btn quiet" data-do="${i ? 'back' : 'quit'}">${i ? 'Back' : 'Not now'}</button><button class="btn" data-do="${last ? 'finish' : 'forward'}">${last ? 'See our plan' : 'Continue'}</button></div></div></div>`;
  }

  /* ==========================================================================
     The other pages
     ========================================================================== */
  const page = (kind, title, lead, body, wide) => `<header class="page-head"><div class="wrap">${label(kind)}<h1>${split(title)}</h1><p>${lead}</p></div></header><div class="wrap page${wide ? '' : ' slim'}">${body}</div>${foot(true)}`;
  const block = (h, body) => `<section class="block"><h2>${h}</h2>${body}</section>`;

  /* ---------- money ---------- */
  function lineItem(l) {
    const open = ui.line === l.id, x = `lines.#${l.id}.`, groups = [...new Set(S.plan.lines.map(k => k.group))];
    return `<div class="item${l.status === 'booked' ? ' is-set' : ''}" data-row="${l.id}"><button class="item-btn" data-do="line" data-id="${l.id}" aria-expanded="${open}"><span>${live('lname|' + l.id, 'span', 'item-name')}${live('lsub|' + l.id, 'span', 'item-sub')}</span>${live('lend|' + l.id, 'span', 'item-end')}</button>
      ${open ? `<div class="item-more"><div class="fields">${f('Planned', x + 'plan', 'cash')}${f('Price agreed', x + 'agreed', 'cash')}${f('Paid so far', x + 'paid', 'cash')}${f('Next payment due', x + 'due', 'date')}
        ${f('Called', x + 'item')}${f('How much it matters', 'pri.' + l.id, 'pick', { options: [['', 'Haven’t decided'], ['must', 'Must have'], ['keep', 'Keep it simple'], ['nice', 'Only if there’s money'], ['skip', 'Easy to skip']] })}
        ${P.seedOf(l.id).id ? '' : f('Group', x + 'group', 'pick', { options: groups.map(g => [g, g]) })}</div>
        <div class="acts"><button class="btn small" data-do="line" data-id="${l.id}">Done</button>${l.vendor ? `<a class="link" href="#/vendors" data-do="toVendor" data-id="${l.id}">Contact details</a>` : ''}<button class="link warn" data-do="dropLine" data-id="${l.id}">Remove</button></div></div>` : ''}</div>`;
  }
  function moneyPage() {
    const groups = [...new Set(P.linesOn().map(l => l.group))], due = P.payments(), m = P.money();
    return page('Money', ['Give every dollar', 'a job.'], 'What’s planned, what’s agreed, and what you still owe.', `<div class="money-grid"><div>
      <section class="sum"><div class="fields">${f('Your total', 'budget', 'cash', { ph: '40000' })}</div>${live('bar', 'div')}${live('keys', 'dl', 'keys')}${live('verdict', 'p', 'verdict' + (m.free < 0 && m.budget ? ' warn' : ''))}
      <div class="acts"><button class="btn small${m.cost ? ' quiet' : ''}" data-do="split">${m.cost ? 'Suggest the split again' : 'Suggest a split'}</button></div></section>
      ${groups.map(g => `<section><h2 class="group-h">${esc(g)}${live('group|' + g, 'small')}</h2><div class="rows">${P.linesOn().filter(l => l.group === g).map(lineItem).join('')}</div></section>`).join('')}
      <div class="acts"><button class="btn small quiet" data-do="addLine">Add something else</button></div></div>
      <aside class="money-side">
      ${block('What you’ll pay', live('net', 'div'))}
      ${block('Coming in', `<div class="fields">${S.plan.income.map(i => f(esc(i.name), `income.#${i.id}.amount`, 'cash', { full: true })).join('')}</div>`)}
      ${block('Payments coming up', due.length ? `<div class="rows">${due.map(l => { const n = gap(today(), parse(l.due)); return `<div class="item"><div class="item-btn"><span><span class="item-name">${esc(l.who || l.item)}</span><span class="item-sub${n < 0 ? ' over' : ''}">${shortDate(parse(l.due))}, ${away(n)}</span></span><span class="item-end">${cash((l.agreed || l.plan) - l.paid)}</span></div></div>`; }).join('')}</div>` : '<p>Add a due date to any line and it shows up here, soonest first.</p>')}</aside></div>`, true);
  }

  /* ---------- guests ---------- */
  const MARK = { yes: '<path d="M4 12l5 5L20 6"/>', wait: '<path d="M8.5 9a3.5 3.5 0 117 0c0 2.4-3.5 2.6-3.5 5.2M12 19v.1"/>', no: '<path d="M5 5l14 14M19 5L5 19"/>' };
  const RSVP = { yes: 'Coming', wait: 'Waiting', no: 'Can’t come' };
  function guestItem(g) {
    const open = ui.guest === g.id, x = `guests.#${g.id}.`, tel = g.phone.replace(/\D/g, ''), wa = tel.length === 8 ? '65' + tel : tel;
    const sub = [g.group, g.party > 1 && `party of ${g.party}`, g.notes].filter(Boolean).map(esc).join(', ').replace(/^./, c => c.toUpperCase());
    return `<div class="item"><div class="guest"><button class="item-btn" data-do="guest" data-id="${g.id}" aria-expanded="${open}"><span><span class="item-name">${esc(g.name) || 'No name yet'}</span>${sub ? `<span class="item-sub">${sub}</span>` : ''}</span></button>
      <div class="rsvp" role="group" aria-label="Reply from ${esc(g.name)}">${Object.keys(RSVP).map(k => `<button class="${k}" data-do="rsvp" data-id="${g.id}" data-v="${k}" aria-pressed="${g.rsvp === k}" aria-label="${RSVP[k]}" title="${RSVP[k]}"><svg viewBox="0 0 24 24" aria-hidden="true">${MARK[k]}</svg></button>`).join('')}</div></div>
      ${open ? `<div class="item-more"><div class="fields">${f('Name or household', x + 'name', 'text', { full: true })}${f('How many people', x + 'party', 'num')}${f('Whose side', x + 'side', 'pick', { options: ['a', 'b', 'both'].map(k => [k, sideName(k)]) })}
        ${f('Group', x + 'group', 'text', { ph: 'Family, work, neighbours' })}${f('Phone', x + 'phone', 'tel', { ph: '+65' })}${f('Notes', x + 'notes', 'text', { full: true, ph: 'Food, table, how you know them' })}</div>
        <div class="acts"><button class="btn small" data-do="guest" data-id="${g.id}">Done</button>${wa.length >= 8 ? `<a class="link" href="https://wa.me/${wa}" target="_blank" rel="noopener">WhatsApp them</a>` : ''}<button class="link warn" data-do="dropGuest" data-id="${g.id}">Remove</button></div></div>` : ''}</div>`;
  }
  function guestRows() {
    const q = ui.find.trim().toLowerCase(), all = S.plan.guests;
    if (!all.length) return '<p class="empty">No one’s on the list yet. Start with the people you couldn’t imagine the day without.</p>';
    const seen = all.filter(g => (ui.filter === 'all' || g.rsvp === ui.filter) && (!q || (g.name + ' ' + g.group + ' ' + g.notes).toLowerCase().includes(q)));
    if (!seen.length) return '<p class="empty">Nobody matches that. Try another name, or show everyone.</p>';
    return ['a', 'b', 'both'].map(k => { const r = seen.filter(g => g.side === k); if (!r.length) return ''; const n = r.reduce((s, g) => s + g.party, 0); return `<section><h2 class="group-h">${esc(sideName(k))}<small>${count(n, 'person', 'people')}</small></h2><div class="rows">${r.map(guestItem).join('')}</div></section>`; }).join('');
  }
  const tabs = (name, act, list, cur) => `<div class="tabs" role="group" aria-label="${name}">${list.map(([k, n]) => `<button data-do="${act}" data-id="${k}" aria-pressed="${cur === k}">${esc(n)}</button>`).join('')}</div>`;
  function guestsPage() {
    return page('Guests', ['Who’s', 'coming.'], 'The venue, the food and most of the budget follow from this list.', `
      ${live('tally', 'dl', 'tally')}${live('goal', 'p', 'fact')}
      ${block('Add a household', `<p>Put a number at the end for the party: Aunty Mei + 3.</p>
      ${tabs('Whose side', 'side', ['a', 'b', 'both'].map(k => [k, sideName(k)]), ui.side)}
      <form class="adder" data-submit="addGuest"><input type="text" id="guest-new" aria-label="Name or household" placeholder="Aunty Mei + 3" autocomplete="off"><button class="btn small">Add</button></form>
      <details class="fold"><summary>Paste a whole list</summary><p>One household per line. They’ll go on ${esc(sideName(ui.side).replace(/^Both of you$/, 'both sides'))}.</p><form data-submit="addMany"><textarea id="guest-many" rows="6" aria-label="Guest list" placeholder="Aunty Mei + 3&#10;Priya and Arun, 2&#10;Uncle Rahman"></textarea><div class="acts"><button class="btn small">Add them all</button></div></form></details>`)}
      ${S.plan.guests.length ? `<section class="block">${tabs('Show', 'filter', [['all', 'All'], ['wait', 'Waiting'], ['yes', 'Coming'], ['no', 'Can’t come']], ui.filter)}
      <input type="search" id="guest-find" aria-label="Search guests" placeholder="Search by name or group" value="${esc(ui.find)}"></section>` : ''}
      <div id="guest-rows">${guestRows()}</div>`);
  }

  /* ---------- the day ---------- */
  function nowIndex(list) {
    const d = P.now(), day = list === 'ceremony' ? P.ceremonyDay() : P.weddingDay(); if (!day) return -1;
    const m = P.mins(P.toTime(d.getHours() * 60 + d.getMinutes())), t = gap(day, today());
    if (!(t === 0 || (t === 1 && d.getHours() < 5))) return -1;
    let k = -1; P.moments(list).forEach((x, i) => { if (P.mins(x.t) <= m) k = i; }); return k;
  }
  const tiny = d => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '').replace('Sept', 'Sep');
  const mins = n => n < 60 ? `${n} min` : `${Math.floor(n / 60)} hr${n % 60 ? ` ${n % 60} min` : ''}`;
  function dayRows(which) {
    const list = P.moments(which), cur = nowIndex(which); let out = '', part = null;
    if (!list.length) return '<p class="empty">Nothing here yet. Add the first moment, or bring back our typical day.</p>';
    list.forEach((d, i) => {
      if (d.part !== part) { if (part !== null) out += '</div></section>'; part = d.part; out += `<section><h2 class="group-h">${esc(G.dayParts[part])}</h2><div class="rows">`; }
      const open = ui.moment === d.id, x = `day.#${d.id}.`, nx = list[i + 1], end = P.mins(d.t) + d.dur;
      out += `<div class="item moment${i === cur ? ' is-now' : ''}"><button class="item-btn" data-do="moment" data-id="${d.id}" aria-expanded="${open}"><time>${P.isTime(d.t) ? P.clock(d.t) : 'When?'}</time><span><span class="item-name">${esc(d.what) || 'Untitled'}</span>${d.who ? `<span class="item-sub">${esc(d.who)}</span>` : ''}</span><span class="item-end"><small>${i === cur ? 'Now' : d.dur ? mins(d.dur) : ''}</small></span></button>
        ${open ? `<div class="item-more"><div class="fields">${f('Starts', x + 't', 'time')}${f('Minutes', x + 'dur', 'num')}${f('What happens', x + 'what', 'text', { full: true })}${f('Who’s needed', x + 'who', 'text', { full: true, ph: 'Photographer, emcee' })}${f('Part of the day', x + 'part', 'pick', { options: Object.entries(G.dayParts) })}</div>
        <div class="acts"><button class="btn small" data-do="moment" data-id="${d.id}">Done</button><button class="btn small quiet" data-do="shift" data-id="${d.id}" data-v="-15">15 min earlier</button><button class="btn small quiet" data-do="shift" data-id="${d.id}" data-v="15">15 min later</button><button class="link warn" data-do="dropMoment" data-id="${d.id}">Remove</button></div><p class="hint">Earlier and later move this and everything after it.</p></div>` : ''}</div>`;
      if (nx && P.isTime(d.t) && P.isTime(nx.t)) { const g = P.mins(nx.t) - end; if (g < 0) out += `<p class="gap warn">Overlaps the next one by ${mins(-g)}</p>`; else if (g >= 10) out += `<p class="gap">${mins(g)} free</p>`; }
    });
    return out + '</div></section>';
  }
  function dayPage() {
    const two = P.twoDays(), which = two ? (ui.dayTab === 'ceremony' ? 'ceremony' : 'main') : '', list = P.moments(which), t = list.filter(d => P.isTime(d.t));
    const first = t[0], end = t.length ? Math.max(...t.map(d => P.mins(d.t) + d.dur)) : 0;
    return page('The day', ['Hour', 'by hour.'], 'One page that everyone working your wedding can follow.', `
      ${two ? tabs('Which day', 'dayTab', [['ceremony', 'Ceremony, ' + tiny(P.ceremonyDay())], ['main', 'Wedding, ' + tiny(P.weddingDay())]], which) : ''}
      ${first ? `<p class="verdict">${P.clock(first.t)} to ${P.clock(P.toTime(end))}, ${mins(end - P.mins(first.t))} in all.</p>` : ''}
      <div class="acts"><button class="btn small" data-do="shareDay">Send it</button><button class="btn small quiet" data-do="printDay">Print it</button><button class="btn small quiet" data-do="addMoment">Add a moment</button></div>
      ${dayRows(which)}
      <div class="acts"><button class="btn small quiet" data-do="addMoment">Add a moment</button><button class="link" data-do="resetDay">Start again from our typical day</button></div>`);
  }

  /* ---------- vendors ---------- */
  function vendorItem(l) {
    const open = ui.line === l.id, x = `lines.#${l.id}.`, t = G.checkpoints.flatMap(c => c.tasks).find(k => k.vendor === l.id) || {};
    const tel = l.phone.replace(/\D/g, ''), wa = tel.length === 8 ? '65' + tel : tel, at = (l.handle.match(/^@([\w.]+)$/) || [])[1];
    return `<div class="item${l.status === 'booked' ? ' is-set' : ''}" data-row="${l.id}"><button class="item-btn" data-do="line" data-id="${l.id}" aria-expanded="${open}"><span><span class="item-name">${esc(l.vendor)}</span><span class="item-sub">${esc(l.who) || 'Still looking'}</span></span><span class="item-end"><small>${l.status === 'booked' ? 'Booked' : l.agreed ? cash(l.agreed) : ''}</small></span></button>
      ${open ? `<div class="item-more"><div class="fields">${f('Who', x + 'who', 'text', { ph: 'Studio or person' })}${f('Phone', x + 'phone', 'tel', { ph: '+65' })}${f('Instagram or email', x + 'handle', 'text', { ph: '@' })}${f('Role', x + 'vendor')}
        ${f('Price agreed', x + 'agreed', 'cash')}${f('Paid so far', x + 'paid', 'cash')}${f('Next payment due', x + 'due', 'date')}${f('Notes', x + 'notes', 'area', { full: true, rows: 3, ph: 'What’s included, what they promised' })}</div>
        ${asks(t)}
        <div class="acts"><button class="btn small" data-do="book" data-id="${l.id}">${l.status === 'booked' ? 'Not booked after all' : 'Mark as booked'}</button><button class="btn small quiet" data-do="line" data-id="${l.id}">Done</button>
        ${tel.length >= 8 ? `<a class="link" href="tel:${tel.length === 8 ? '+65' + tel : '+' + tel}">Call</a><a class="link" href="https://wa.me/${wa}" target="_blank" rel="noopener">WhatsApp</a>` : ''}${at ? `<a class="link" href="https://instagram.com/${esc(at)}" target="_blank" rel="noopener">Instagram</a>` : ''}
        <button class="link warn" data-do="dropLine" data-id="${l.id}">Remove</button></div></div>` : ''}</div>`;
  }
  function vendorsPage() {
    return page('Vendors', ['Who you’re', 'hiring.'], 'And how to reach every one of them on the day.', `${live('booked', 'p', 'verdict')}
      <div class="rows">${P.vendorsOn().map(vendorItem).join('')}</div><div class="acts"><button class="btn small quiet" data-do="addVendor">Add someone else</button></div>`);
  }

  /* ---------- outfits ---------- */
  function outfitItem(o) {
    const open = ui.outfit === o.id, x = `outfits.#${o.id}.`, sub = [o.how, o.source, o.notes].filter(Boolean).map(esc).join(', ');
    return `<div class="item"><button class="item-btn" data-do="outfit" data-id="${o.id}" aria-expanded="${open}"><span><span class="item-name">${esc(o.look) || 'Untitled look'}</span>${sub ? `<span class="item-sub">${sub}</span>` : ''}</span></button>
      ${open ? `<div class="item-more"><div class="fields">${f('Look', x + 'look')}${f('Who wears it', x + 'who', 'pick', { options: [['a', whose('a')], ['b', whose('b')]] })}${f('How you’re getting it', x + 'how', 'pick', { options: [['', 'Not sure yet']].concat(G.outfitHow.map(h => [h, h])) })}${f('From where', x + 'source')}${f('Notes', x + 'notes', 'text', { full: true, ph: 'Shoes, accessories, when you wear it' })}</div>
      <div class="acts"><button class="btn small" data-do="outfit" data-id="${o.id}">Done</button><button class="link warn" data-do="dropOutfit" data-id="${o.id}">Remove</button></div></div>` : ''}</div>`;
  }
  function outfitsPage() {
    const l = P.line('beauty');
    return page('Outfits', ['What you’ll', 'wear.'], 'Every look for both of you, so nobody’s guessing on the day.', `<div class="two">${['a', 'b'].map(k => `<section><h2 class="group-h">${esc(whose(k))}</h2><div class="rows">${S.plan.outfits.filter(o => o.who === k).map(outfitItem).join('')}</div><div class="acts"><button class="btn small quiet" data-do="addOutfit" data-id="${k}">Add a look</button></div></section>`).join('')}</div>
      ${l ? `<p class="fact">Hair and make-up: ${l.who ? esc(l.who) : 'nobody yet'}. <a class="link" href="#/vendors" data-do="toVendor" data-id="beauty">${l.who ? 'See details' : 'Add them'}</a></p>` : ''}`, true);
  }

  /* ---------- helpers ---------- */
  function helpersPage() {
    const p = S.plan, who = [p.two.one, p.two.two].concat(p.helpers.map(h => h.name)).filter(Boolean);
    return page('Helpers', ['Who’s', 'helping.'], 'You can’t run your own wedding. These people can.', `
      ${block('Your two right hands', FORM.two())}
      ${block('Everyone else', `${p.helpers.length ? p.helpers.map(h => `<div class="fields set">${f('Name', `helpers.#${h.id}.name`)}${f('Role', `helpers.#${h.id}.role`, 'text', { list: 'roles' })}${f('Phone', `helpers.#${h.id}.phone`, 'tel', { ph: '+65' })}<div class="end"><button class="link warn" data-do="dropHelper" data-id="${h.id}">Remove</button></div></div>`).join('') : '<p>The cousin with a van, the friend who’s good with a crowd.</p>'}
      <datalist id="roles">${G.helperRoles.map(r => `<option value="${esc(r)}">`).join('')}</datalist><div class="acts"><button class="btn small quiet" data-do="addHelper">Add a helper</button></div>`)}
      ${block('Jobs for the day', `<p>Put a name on every one. If a job has nobody, it’s yours.</p><datalist id="people">${who.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
      <div class="rows">${p.jobs.map(j => `<div class="jobrow"><b>${esc(j.job)}</b><div><input type="text" data-b="jobs.#${j.id}.who" value="${esc(j.who)}" list="people" placeholder="Who?" aria-label="Who will: ${esc(j.job)}" autocomplete="off"><button class="bin" data-do="dropJob" data-id="${j.id}" aria-label="Remove this job" title="Remove this job"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div></div>`).join('')}</div>
      <form class="adder" data-submit="addJob"><input type="text" aria-label="Add a job" placeholder="Add a job" maxlength="240"><button class="btn small quiet">Add</button></form>`)}`);
  }

  /* ---------- registry ---------- */
  function registryPage() {
    const r = P.registry(), k = S.plan.reg.kind, pickIt = block('Your registry', `<p>In Singapore, two Muslims marry through ROMM. Everyone else marries through ROM.</p>${regPicker()}`);
    const end = `<p class="hint">Checked against marriage.gov.sg on ${G.checked}. Rules change, so look there before you apply.${r ? ` <a class="link" href="${r.source}" target="_blank" rel="noopener">Read the official steps</a>` : ''}</p>`;
    const head = ['Registry', ['Making it', 'official.'], 'When to apply, what to bring, and who needs to be there.'];
    if (!r) return page(...head, pickIt + (k === 'done' ? '<p class="fact">Nothing more to do here. If you’re marrying abroad, ask that country’s registry what it needs, and how early.</p>' : block('When to apply', window_())) + end);
    return page(...head, `${pickIt}
      ${block('When to apply', `<p>The earliest you can marry is ${r.noticeDays} days after you apply, and an application lasts ${r.lasts}.</p>${window_()}
      <div class="fields">${f('Date you applied', 'reg.applied', 'date')}${k === 'romm' ? f('Session with your Kadi', 'reg.met', 'date') : ''}${f('Declaration', 'reg.declared', 'date')}</div>
      `)}
      ${block('What it costs', `<ul class="ruled"><li><span>If either of you is a citizen or PR</span><b>${cash(r.fee)}</b></li><li><span>If you’re both foreigners</span><b>${cash(r.feeForeign)}</b></li><li><span>To change the details later, up to ${r.changeBy} days before</span><b>${cash(r.feeChange)}</b></li></ul>`)}
      ${block('Who’s involved', `<div class="fields">${people()}</div>`)}
      ${block('To apply, have these ready', `${docs()}<p class="hint">${esc(r.more)}</p>`)}
      ${block('On the day, bring', `<ul class="ruled">${r.day.map(d => `<li><span>${esc(d)}</span></li>`).join('')}</ul>`)}${end}`);
  }

  /* ---------- notes ---------- */
  const notesPage = () => page('Notes', ['Things worth', 'keeping.'], 'The ones you’d otherwise lose in a chat.', `
      ${block('Agreed between you', `<div class="fields">${f('So neither of you has to remember it alone', 'notes.us', 'area', { full: true, rows: 5 })}</div>`)}
      ${block('What your families asked for', `<div class="fields">${f('From either side', 'notes.fam', 'area', { full: true, rows: 5 })}</div>`)}
      ${block('Everything else', `<div class="fields">${f('Ideas, questions, what people told you', 'notes.all', 'area', { full: true, rows: 8 })}</div>`)}`);

  /* ---------- details ---------- */
  const detailsPage = () => page('Wedding details', ['The', 'two of you.'], 'Change anything here and the whole plan follows.', `
      <section class="block"><div class="fields">${f('Your first name', 'a')}${f('Your partner’s first name', 'b')}${f('Wedding date', 'date', 'date')}${f('Ceremony, if it’s on another day', 'cday', 'date')}${f('Venue', 'venue', 'text', { full: true })}${f('Guests, roughly', 'heads', 'num')}${f('Total budget', 'budget', 'cash')}</div>${live('datehint', 'p', 'echo')}</section>
      ${block('Your ceremonies', cerPicker())}
      ${block('What else is part of it', `<p>Whatever you switch off leaves your plan. Nothing you’ve typed is deleted.</p>${partSwitches()}`)}
      <div class="acts"><a class="btn" href="#/">Back to our plan</a></div>`);

  /* ---------- your copy ---------- */
  function copyPage(o) {
    const row = (h, p, acts) => `<section class="offer"><div><h2>${h}</h2><p>${p}</p></div><div class="acts">${acts}</div></section>`;
    const home = o.canInstall ? row('On your home screen', o.ios ? 'Your plan goes with it. It opens like an app, works without a signal, and Safari won’t clear it.' : 'It opens like an app and works without a signal.', `<button class="btn small${o.ios ? '' : ' quiet'}" data-do="install">Add to home screen</button>`) : '';
    return page('Your copy', ['Keep', 'a copy.'], `This plan belongs to the two of you. It’s saved in this browser and nowhere else.${o.forgets === 'ios' || o.forgets === 'mac' ? ' Safari clears it if you don’t open this guide for about a week.' : o.forgets === 'app' ? ` You’re in ${o.app}’s browser, which may not keep it.` : ''}`, `
      <p class="verdict">${T.savedlong()}</p>
      ${o.ios ? home : ''}
      ${row('Send it to your partner', 'A link with the whole plan inside. It’s a snapshot, so send a fresh one after big changes.', '<button class="btn small" data-do="sendLink">Send the link</button>')}
      ${row('Keep a file', 'This guide and your plan together in one file. It opens on any computer, even offline, and you can bring it back here on any phone.', '<button class="btn small" data-do="download">Download our copy</button>')}
      ${row('Open a saved copy', 'Moving to a new phone, or got a link or file from your partner?', '<button class="btn small quiet" data-do="openCopy">Open a copy</button>')}
      ${row('Put it on paper', 'The full plan, or just the day for your helpers and vendors.', '<button class="btn small quiet" data-do="printAll">Print the plan</button><button class="btn small quiet" data-do="printDay">Print the day</button>')}
      ${row('Put the dates in your calendar', 'Your checkpoints, registry dates and payments, as reminders on your phone.', '<button class="btn small quiet" data-do="calendar">Add to calendar</button>')}
      ${row('Make a cover', 'Your names on the front, sized for Stories, with a photo of the two of you.', '<button class="btn small quiet" data-do="picture">Make a cover</button>')}
      ${o.ios ? '' : home}
      ${o.online ? `<section class="offer"><div><h2>Pass it on</h2><p>Friends getting married? They scan this and start a blank plan of their own. Nothing of yours goes with it.</p><div class="acts"><button class="link" data-do="copyBlank">Copy the link</button></div></div><canvas class="qr" id="qr" aria-label="QR code for a blank plan"></canvas></section>` : ''}
      ${B.repo ? row('Make your own version', 'Comfortable with GitHub? Copy the whole guide, then change any word, price or checkpoint.', `<a class="btn small quiet" href="${esc(B.repo)}" target="_blank" rel="noopener">Open it on GitHub</a>`) : ''}
      ${row('Start again', 'Clears this plan from this device. Download a copy first if you might want it back.', '<button class="link warn" data-do="wipe">Clear and start again</button>')}`);
  }

  const foot = brief => `<footer class="foot${brief ? ' brief' : ''}"><div class="wrap">${brief ? '' : `<p class="kanji" lang="ja" aria-hidden="true">${esc(B.kanji)}</p>`}<div><p class="foot-name">${esc(B.name)}</p><p class="foot-gloss">${esc(B.meaning)}</p><p>${esc(B.line)}. ${esc(B.motto)}</p>
      <nav aria-label="${esc(B.name)}">${B.website ? `<a class="link" href="${esc(B.website)}" target="_blank" rel="noopener">Our work</a>` : ''}${B.rates ? `<a class="link" href="${esc(B.rates)}" target="_blank" rel="noopener">Packages</a>` : ''}${B.instagram ? `<a class="link" href="${esc(B.instagram)}" target="_blank" rel="noopener">${esc(B.instagramName)}</a>` : ''}</nav>${SHOTS.credit && !brief ? `<p class="credit">${esc(SHOTS.credit.replace('Photograph', 'All photographs'))}.</p>` : ''}</div></div></footer>`;

  /* ==========================================================================
     On paper, and as a plain message
     ========================================================================== */
  function paperDay(which) {
    const rows = P.moments(which); if (!rows.length) return '';
    return `<table><tr><th>Time</th><th>What happens</th><th>Who</th></tr>${rows.map(d => `<tr><td>${P.isTime(d.t) ? P.clock(d.t) : ''}</td><td>${esc(d.what)}</td><td>${esc(d.who)}</td></tr>`).join('')}</table>`;
  }
  const paperDays = () => P.twoDays() ? `<h2>Ceremony, ${longDate(P.ceremonyDay())}</h2>${paperDay('ceremony')}<h2>Wedding, ${longDate(P.weddingDay())}</h2>${paperDay('main')}` : `<h2>The day</h2>${paperDay('')}`;
  const leads = () => S.plan.cers.filter(c => c.lead || c.phone).map(c => [c.name, c.lead, c.phone]);
  function paperPeople() {
    const v = leads().concat(P.vendorsOn().filter(l => l.who || l.phone).map(l => [l.vendor, l.who, l.phone])), p = S.plan, h = [[p.two.one, 'Running the day', p.two.onePhone], [p.two.two, 'Running the day', p.two.twoPhone]].concat(p.helpers.map(x => [x.name, x.role, x.phone])).filter(x => x[0]), j = p.jobs.filter(x => x.who);
    const rows = L2 => L2.map(x => `<tr>${x.map(y => `<td>${esc(y)}</td>`).join('')}</tr>`).join('');
    return (v.length ? `<h2>Who to call</h2><table><tr><th>Role</th><th>Who</th><th>Phone</th></tr>${rows(v)}</table>` : '') +
      (h.length ? `<h2>Helpers</h2><table><tr><th>Name</th><th>Role</th><th>Phone</th></tr>${rows(h)}</table>` : '') +
      (j.length ? `<h2>Jobs</h2><table><tr><th>Job</th><th>Who</th></tr>${rows(j.map(x => [x.job, x.who]))}</table>` : '');
  }
  const paperHead = () => `<h1>${A() && Z() ? `${esc(A())} <em>& ${esc(Z())}</em>` : esc(names()) || 'Our wedding'}</h1><p class="sub">${T.when()}</p>`;
  const paperFoot = () => `<footer>${esc(B.name)}, ${esc(B.motto[0].toLowerCase() + B.motto.slice(1))} Made with our wedding guide.</footer>`;
  function paper(kind) {
    if (kind === 'day') return paperHead() + paperDays() + paperPeople() + paperFoot();
    const p = S.plan, L2 = P.linesOn().filter(l => P.price(l)), m = P.money(), g = p.guests, n = p.reg, r = P.registry();
    return paperHead() + P.cps().map((c, i) => { const s = P.stat(c), d = P.aim(c); return `<h2>${i + 1}. ${split(c.title)}</h2><p>${esc(c.goal)}${d ? ` Aim for ${shortDate(d)}.` : ''} ${s.done} of ${s.total} done.</p><ul>${P.tasksOf(c).filter(t => !P.isSkip(t)).map(t => `<li class="${P.isDone(t) ? 'y' : ''}">${esc(t.title)}</li>`).join('')}</ul>`; }).join('') +
      (L2.length ? `<h2>Money</h2><p>Total ${cash(m.budget)}. Paid ${cash(m.paid)}, still owed ${cash(m.owed)}.</p><table><tr><th>What</th><th class="n">Planned</th><th class="n">Agreed</th><th class="n">Paid</th></tr>${L2.map(l => `<tr><td>${esc(l.item)}</td><td class="n">${l.plan ? cash(l.plan) : ''}</td><td class="n">${l.agreed ? cash(l.agreed) : ''}</td><td class="n">${l.paid ? cash(l.paid) : ''}</td></tr>`).join('')}</table>` : '') +
      paperDays() + paperPeople() +
      `<h2>Outfits</h2><table><tr><th>Who</th><th>Look</th><th>Details</th></tr>${p.outfits.map(o => `<tr><td>${esc(whose(o.who))}</td><td>${esc(o.look)}</td><td>${[o.how, o.source, o.notes].filter(Boolean).map(esc).join(', ')}</td></tr>`).join('')}</table>` +
      (p.cers.some(c => c.needs) ? `<h2>What each ceremony needs</h2><table class="kv">${p.cers.filter(c => c.needs).map(c => `<tr><th>${esc(c.name)}</th><td>${esc(c.needs).replace(/\n/g, '<br>')}</td></tr>`).join('')}</table>` : '') +
      (r ? `<h2>Registry</h2><table class="kv">${[['Registry', r.full], [n.kind === 'romm' ? 'Kadi' : 'Solemniser', n.lead], ['Wali', n.kind === 'romm' && n.wali], ['Witnesses', and([n.w1, n.w2].filter(Boolean))], ['Maskahwin', n.kind === 'romm' && n.mas], ['Applied', n.applied && shortDate(parse(n.applied))]].filter(x => x[1]).map(x => `<tr><th>${x[0]}</th><td>${esc(x[1])}</td></tr>`).join('')}</table>` : '') +
      (g.length ? `<h2>Guests</h2><table><tr><th>Name</th><th class="n">People</th><th>Reply</th><th>Notes</th></tr>${g.map(x => `<tr><td>${esc(x.name)}</td><td class="n">${x.party}</td><td>${RSVP[x.rsvp]}</td><td>${esc(x.notes)}</td></tr>`).join('')}</table>` : '') +
      (p.notes.us || p.notes.fam || p.notes.all ? `<h2>Notes</h2><p>${esc([p.notes.us, p.notes.fam, p.notes.all].filter(Boolean).join('\n\n')).replace(/\n/g, '<br>')}</p>` : '') + paperFoot();
  }
  function dayText() {
    const list = w => P.moments(w).map(d => `${P.isTime(d.t) ? P.clock(d.t) : '?'}  ${d.what}${d.who ? ` (${d.who})` : ''}`).join('\n');
    const two = P.twoDays(), d = P.weddingDay(), who = leads().filter(c => c[1]).concat(P.vendorsOn().filter(l => l.who).map(l => [l.vendor, l.who, l.phone])).map(x => `${x[0]}: ${x[1]}${x[2] ? ', ' + x[2] : ''}`).join('\n');
    return [names() || 'Our wedding', d && !two ? longDate(d) : '', S.plan.venue.trim(), '', two ? `Ceremony, ${longDate(P.ceremonyDay())}\n${list('ceremony')}\n\nWedding, ${longDate(d)}\n${list('main')}` : list(''), who ? '\n' + who : ''].filter((x, i) => x || i === 3).join('\n').trim();
  }

  root.Pages = { ui, T, L, esc, split, img, print, warm, names, nameLines, masthead, word, taskBody, cpBody, cerPicker, guestRows, paper, dayText, STEPS, PB, SHOTS,
    journey, landing, setup, copy: copyPage, money: moneyPage, guests: guestsPage, day: dayPage, vendors: vendorsPage, outfits: outfitsPage, helpers: helpersPage, registry: registryPage, notes: notesPage, details: detailsPage };
})(window);
