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
  const ui = { cps: null, tasks: new Set(), step: 0, line: null, guest: null, moment: null, outfit: null, side: 'a', filter: 'all', find: '', dayTab: 'main', fold: {} };

  /* ---------- woven icons: little bitmaps drawn as threads ---------- */
  const BITS = {
    off: ['....#....', '...#.#...', '..#...#..', '.#.....#.', '#.......#', '.#.....#.', '..#...#..', '...#.#...', '....#....'],
    on: ['....#....', '.#.###.#.', '..#####..', '.###.###.', '###...###', '.###.###.', '..#####..', '.#.###.#.', '....#....'],
    journey: ['#############', '.............', '..#...#...#..', '.###.###.###.', '..#...#...#..', '.............', '#############', '.............', '#.#.#.#.#.#.#', '#.#.#.#.#.#.#', '#.#.#.#.#.#.#', '#.#.#.#.#.#.#'],
    money: ['....#####....', '..##.....##..', '.#....#....#.', '.#..#####..#.', '#..#..#.....#', '#...#####...#', '#.....#..#..#', '.#..#####..#.', '.#....#....#.', '..##.....##..', '....#####....'],
    guests: ['#############', '##.........##', '#.##.....##.#', '#...##.##...#', '#.....#.....#', '#...........#', '#...........#', '#...........#', '#############'],
    day: ['....#####....', '..##.....##..', '.#....#....#.', '.#....#....#.', '#.....#.....#', '#.....#.....#', '#.....####..#', '.#.........#.', '.#.........#.', '..##.....##..', '....#####....'],
    more: ['..#.......#..', '.###.....###.', '#####...#####', '.###.....###.', '..#.......#..', '.............', '..#.......#..', '.###.....###.', '#####...#####', '.###.....###.', '..#.......#..'],
    vendors: ['.###########.', '#..#..#..#..#', '#..#..#..#..#', '##.##.##.##.#', '.#.........#.', '.#.........#.', '.#..#####..#.', '.#..#...#..#.', '.#..#...#..#.', '.###########.'],
    outfits: ['....#...#....', '..##.###.##..', '.#....#....#.', '#..#.....#..#', '###.#...#.###', '....#...#....', '...#.....#...', '...#.....#...', '..#.......#..', '..#.......#..', '.###########.'],
    helpers: ['...##........', '..#..#...##..', '..#..#..#..#.', '...##...#..#.', '.........##..', '.######......', '#......#.###.', '#......##...#', '#......#....#', '########.####'],
    nikah: ['.....#.#.....', '....#####....', '.....###.....', '......#......', '....#####....', '...#.....#...', '..#.......#..', '..#.......#..', '..#.......#..', '...#.....#...', '....#####....'],
    notes: ['.########....', '.#......##...', '.#......#.#..', '.#......####.', '.#.........#.', '.#.#######.#.', '.#.........#.', '.#.#######.#.', '.#.........#.', '.#.####....#.', '.#.........#.', '.###########.'],
    copy: ['......#......', '......#......', '......#......', '...#..#..#...', '....#.#.#....', '.....###.....', '......#......', '.#.........#.', '.#.........#.', '.###########.']
  };
  const memo = {};
  function icon(name, cls) {
    if (!memo[name]) {
      const rows = BITS[name], w = rows[0].length, h = rows.length; let r = '';
      rows.forEach((row, y) => { for (const m of row.matchAll(/#+/g)) r += `<rect x="${m.index}" y="${y + 0.09}" width="${m[0].length - 0.06}" height=".82"/>`; });
      const side = Math.max(w, h);
      memo[name] = [`viewBox="${(w - side) / 2} ${(h - side) / 2} ${side} ${side}"`, r];
    }
    return `<svg class="ico ${cls || ''}" ${memo[name][0]} aria-hidden="true">${memo[name][1]}</svg>`;
  }

  /* ---------- fields: data-b says where the answer is kept ---------- */
  function f(label, path, type, o) {
    o = o || {}; const v = P.get(path), money = type === 'cash';
    const t = { cash: 'number', num: 'number' }[type] || type || 'text';
    const val = (type === 'cash' || type === 'num') ? (v || '') : (v == null ? '' : v);
    const at = `data-b="${path}"${type === 'cash' || type === 'num' ? ' data-n' : ''}${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}${o.id ? ` id="${o.id}"` : ''}`;
    let el;
    if (type === 'area') el = `<textarea ${at} rows="${o.rows || 4}">${esc(val)}</textarea>`;
    else if (type === 'pick') el = `<select ${at}>${o.options.map(([k, n]) => `<option value="${esc(k)}"${k === val ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
    else el = `<input type="${t}" ${at} value="${esc(val)}"${t === 'number' ? ' inputmode="decimal" min="0"' : ''}${o.list ? ` list="${o.list}"` : ''} autocomplete="off">`;
    return `<label class="field${o.full ? ' full' : ''}"><span>${label}</span>${money ? `<span class="cash">${el}</span>` : el}${o.hint ? `<small>${o.hint}</small>` : ''}</label>`;
  }
  const live = (key, tag, cls) => `<${tag} class="${cls || ''}" data-live="${key}">${L(key)}</${tag.split(' ')[0]}>`;

  /* ---------- names ---------- */
  const A = () => S.plan.a.trim(), Z = () => S.plan.b.trim();
  const names = () => A() && Z() ? `${A()} & ${Z()}` : A() || Z() || '';
  const sideName = k => k === 'both' ? 'Both of you' : ((k === 'a' ? A() : Z()) || (k === 'a' ? 'Bride' : 'Groom')) + '’s side';
  const whose = k => (k === 'a' ? A() : Z()) || (k === 'a' ? 'Bride' : 'Groom');
  const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  const word = n => NUM[n] || String(n);

  /* ==========================================================================
     Small bits of text that keep themselves up to date while someone types
     ========================================================================== */
  const T = {
    h1() {
      const n = P.daysLeft();
      if (n === null) return 'Pick a date, even a rough one.';
      if (n > 1) return `${n.toLocaleString('en-SG')} days to go.`;
      if (n === 1) return 'Tomorrow.';
      if (n === 0) return 'Today’s the day.';
      return `Married for ${P.span(-n)}.`;
    },
    when() {
      const d = P.weddingDay(), out = [];
      if (d) out.push(longDate(d));
      if (P.twoDays()) out.push('Nikah on ' + longDate(parse(S.plan.nikah)));
      if (S.plan.venue.trim()) out.push(esc(S.plan.venue.trim()));
      if (!d) out.push('Every deadline in your plan is counted back from it.');
      return out.join('<br>');
    },
    next() {
      const n = P.upNext(1)[0], left = P.daysLeft();
      if (!n) return left !== null && left > 0
        ? `<h2>Nothing left on your list</h2><p class="next-title">Go and rest. You’ve done it all.</p>`
        : `<h2>That’s everything</h2><p class="next-title">Selamat pengantin baru.</p><div class="acts"><button class="btn" data-do="picture">Save a picture of our cloth</button></div>`;
      return `<h2>Do this next</h2><p class="next-title">${esc(n.t.title)}</p><div class="acts"><button class="btn" data-do="goTask" data-id="${n.t.id}">Do it now</button><a class="link" href="#/details">Edit wedding details</a></div>${T.alert()}`;
    },
    alert() {
      const r = P.romm(), hit = P.findTask('apply');
      if (!r || !hit || P.isDone(hit.t) || P.isSkip(hit.t)) return '';
      const t = today();
      if (r.nikah < t) return '';
      if (t < r.open) return gap(t, r.open) <= 45 ? `<p class="alert">You can apply to ROMM from ${shortDate(r.open)}, ${away(gap(t, r.open))}.</p>` : '';
      if (t <= r.close) return `<p class="alert"><b>You can apply to ROMM now.</b> The last safe day is ${shortDate(r.close)}, ${away(gap(t, r.close))}.</p>`;
      return `<p class="alert"><b>ROMM needs 21 days’ notice.</b> Your nikah is ${away(gap(t, r.nikah))}, so call them today about your options.</p>`;
    },
    meta(id) {
      const c = G.checkpoints.find(x => x.id === id), s = P.stat(c);
      if (s.reached) { const d = parse(S.plan.reached[id]); return `<span>Reached${d ? ' on ' + shortDate(d) : ''}</span>`; }
      const d = P.aim(c); let a = '';
      if (d) { const n = gap(today(), d); a = n >= 0 ? `<span>Aim for ${shortDate(d)}, ${away(n)}</span>` : `<span>Your aim was ${shortDate(d)}</span>`; }
      return a + `<span>${s.done ? `${s.done} of ${s.total} done` : count(s.total, 'thing') + ' to do'}</span>`;
    },
    closed(id) {
      const c = G.checkpoints.find(x => x.id === id), left = P.tasksOf(c).filter(t => !P.isDone(t) && !P.isSkip(t));
      if (!left.length) return esc(c.reached);
      const s = left.slice(0, 3).map(t => esc(t.title)).join('<br>');
      return s + (left.length > 3 ? `<br>and ${word(left.length - 3)} more` : '');
    },
    skipped(id) {
      const c = G.checkpoints.find(x => x.id === id), n = P.tasksOf(c).filter(P.isSkip).length;
      return n ? `${count(n, 'thing')} set aside as not for you. Open one to put it back.` : '';
    },
    note(id) {
      const h = P.findTask(id); if (!h) return '';
      const t = h.t, p = S.plan;
      if (P.isSkip(t)) return 'Not for us';
      if (t.vendor && P.line(t.vendor)) {
        const l = P.line(t.vendor), bits = [l.who && esc(l.who), l.agreed && cash(l.agreed)].filter(Boolean);
        if (bits.length) return bits.join(', ') + (l.status !== 'booked' ? ', not booked yet' : '');
      }
      if (t.line && P.line(t.line) && P.line(t.line).agreed) return cash(P.line(t.line).agreed);
      const own = {
        date: () => p.date ? longDate(parse(p.date)) : '',
        must: () => P.musts().map(k => (P.line(k) || {}).item).filter(Boolean).map(esc).join(', '),
        count: () => p.heads ? count(p.heads, 'guest') : '',
        hantaran: () => { const i = p.income.find(x => x.id === 'hantaran'); return i && i.amount ? cash(i.amount) : ''; },
        budget: () => p.budget ? cash(p.budget) : '',
        split: () => { const m = P.money(); return m.cost ? `${cash(m.cost)} planned` : ''; },
        people: () => [p.nik.kadi && 'Kadi ' + p.nik.kadi, [p.nik.w1, p.nik.w2].filter(Boolean).join(' and ')].filter(Boolean).map(esc).join('; '),
        docs: () => { const n = G.nikah.docs.filter(d => p.nik.docs[d.id]).length; return n ? `${n} of ${G.nikah.docs.length} ready` : ''; },
        apply: () => { if (p.nik.applied) return 'Applied on ' + shortDate(parse(p.nik.applied)); const r = P.romm(); return r ? `Between ${shortDate(r.open)} and ${shortDate(r.close)}` : '$39, from marriage.gov.sg'; },
        list: () => { const g = P.heads(); return g.all ? `${count(g.all, 'person', 'people')} so far` : ''; },
        rsvp: () => { const g = P.heads(); return g.all ? `${g.yes} coming, ${g.wait} still to reply` : ''; },
        two: () => [p.two.moh, p.two.best].filter(Boolean).map(esc).join(' and '),
        head: () => { const g = P.heads(); return g.yes ? `${count(g.yes, 'person', 'people')} coming` : ''; },
        jobs: () => { const n = p.jobs.filter(j => j.who).length; return n ? `${n} of ${p.jobs.length} jobs given out` : ''; },
        settle: () => { const m = P.money(); return m.owed ? `${cash(m.owed)} still owed` : ''; },
        honeymoon: () => esc(p.trip), address: () => esc(p.address)
      }[id];
      const r = own ? own() : ''; if (r) return r;
      if (P.isDone(t)) return '';
      return costText(t, true);
    },
    datehint() {
      const n = P.daysLeft(); if (n === null) return '';
      if (n < 0) return 'That date has passed. Is the year right?';
      if (n === 0) return 'That’s today!';
      const r = P.romm(), late = r && today() > r.close && r.nikah >= today();
      if (late) return 'ROMM needs at least 21 days’ notice for a nikah, so call them today.';
      return n < 330 ? `That’s ${count(n, 'day')} away. We’ll fit every checkpoint into it.` : `That’s ${count(n, 'day')} away. Plenty of time.`;
    },
    perhead() {
      const { budget, heads } = S.plan; if (!budget || !heads) return '';
      return `That’s about ${cash(budget / heads)} for each guest, everything included.`;
    },
    mustleft() { const n = P.musts().length; return n === 0 ? '' : n < 3 ? `${word(3 - n)[0].toUpperCase() + word(3 - n).slice(1)} more to go.` : n === 3 ? 'That’s your three.' : `You’ve picked ${n}. Three is easier to protect.`; },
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
      const m = P.money(); if (!m.cost && !m.income) return '';
      const net = m.cost - m.sure, guess = m.income - m.sure;
      return `<p class="owe">${cash(Math.max(0, net))}</p><p>is what the two of you pay yourselves${m.sure ? `, after ${cash(m.sure)} coming in` : ''}.${guess ? ` We’ve left out the ${cash(guess)} duit salam guess, because it isn’t promised.` : ''}</p>`;
    },
    group(g) { const L2 = P.linesOn().filter(l => l.group === g), c = L2.reduce((s, l) => s + P.price(l), 0); return c ? cash(c) : ''; },
    lname(id) { const l = P.line(id); return l ? esc(l.item) || 'Untitled' : ''; },
    lsub(id) { const l = P.line(id); if (!l) return ''; return [l.who && esc(l.who), l.status === 'booked' && 'Booked', S.plan.pri[id] === 'must' && 'Must have'].filter(Boolean).join(', '); },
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
    saved() { return S.plan.saved ? 'Saved' : ''; },
    savedlong() { const d = new Date(S.plan.saved || Date.now()), t = d.toLocaleTimeString('en-SG', { hour: 'numeric', minute: '2-digit' }).toLowerCase(); return iso(d) === iso(new Date()) ? `Last change today at ${t}.` : `Last change ${shortDate(d)} at ${t}.`; }
  };
  function L(k) { const [fn, arg] = k.split('|'); return T[fn](arg); }

  function costText(t, short) {
    const h = S.plan.heads;
    if (t.costEach) { const [a, b] = t.costEach; return short ? `Usually ${cash(a)} to ${cash(b)} a guest` : `Usually ${cash(a)} to ${cash(b)} a guest.${h ? ` For ${h}, that’s ${cash(a * h)} to ${cash(b * h)}.` : ''}`; }
    if (t.cost) return `Usually ${cash(t.cost[0])} to ${cash(t.cost[1])}${t.costNote ? ' ' + t.costNote : ''}${short ? '' : '.'}`;
    return '';
  }

  /* ==========================================================================
     The mini-forms inside tasks
     ========================================================================== */
  const picks = (items, on, act, cls) => `<div class="picks">${items.map(([k, n]) => `<button type="button" class="pick ${cls || ''}" data-do="${act}" data-id="${esc(k)}" aria-pressed="${on(k)}">${cls === 'no' ? '' : icon('on')}${esc(n)}</button>`).join('')}</div>`;
  const priItems = () => P.linesOn().filter(l => !['kadi', 'buffer', 'mua2', 'transport'].includes(l.id)).map(l => [l.id, l.item]);

  const FORM = {
    date: () => `<div class="fields">${f('Wedding date', 'date', 'date')}${S.plan.parts.nikah ? f('Nikah, if it’s on another day', 'nikah', 'date') : ''}${f('Venue, or your best idea', 'venue', 'text', { full: true, ph: 'Community club, hotel, still looking' })}</div>${live('datehint', 'p', 'echo')}`,
    must: () => `<p class="hint" style="margin-top:18px">You’d protect these if money got tight:</p>${picks(priItems(), k => S.plan.pri[k] === 'must', 'must')}${live('mustleft', 'p', 'echo')}`,
    count: () => `<div class="fields">${f('Guests, roughly', 'heads', 'num', { ph: '200' })}</div>${live('perhead', 'p', 'echo')}`,
    hantaran: () => `<div class="fields">${f('Amount agreed', 'income.#hantaran.amount', 'cash')}</div>`,
    budget: () => `<div class="fields">${f('Everything included', 'budget', 'cash', { ph: '25000' })}</div>${live('perhead', 'p', 'echo')}`,
    split: () => `${live('ofbudget', 'p', 'costs')}<div class="acts"><button class="btn small" data-do="split">Suggest a split</button></div>`,
    people: () => `<div class="fields">${f('Kadi or Naib Kadi', 'nik.kadi')}${f('Maskahwin', 'nik.mas', 'text', { ph: '$100 or a ring' })}${f('First witness', 'nik.w1')}${f('Second witness', 'nik.w2')}</div>`,
    docs: () => docs(),
    apply: () => `${window_()}<div class="fields">${f('Date you applied', 'nik.applied', 'date')}</div>`,
    list: () => `${live('goal', 'p', 'costs')}`,
    rsvp: () => `<dl class="tally">${T.tally()}</dl>`,
    two: () => `<div class="fields">${f('Maid of honour', 'two.moh')}${f('Her number', 'two.mohPhone', 'tel', { ph: '+65' })}${f('Best man', 'two.best')}${f('His number', 'two.bestPhone', 'tel', { ph: '+65' })}</div>`,
    share: () => `<div class="acts"><button class="btn small" data-do="shareDay">Send the day plan</button><button class="btn small quiet" data-do="printDay">Print it</button></div>`,
    head: () => { const g = P.heads(); return g.all ? `<p class="costs">${count(g.yes, 'person', 'people')} said yes, and ${g.wait} haven’t replied. Count the maybes in or out before you call.</p>` : ''; },
    owed: () => { const o = P.linesOn().filter(l => l.agreed > l.paid); return o.length ? `<ul class="costs">${o.map(l => `<li>${esc(l.who || l.item)}: ${cash(l.agreed - l.paid)}</li>`).join('')}</ul>` : ''; },
    address: () => `<div class="fields">${f('New address', 'address', 'area', { full: true, rows: 2 })}</div>`,
    honeymoon: () => `<div class="fields">${f('Where to?', 'trip')}${P.line('honeymoon') ? f('Budget', 'lines.#honeymoon.plan', 'cash') : ''}</div>`
  };
  const vendorFields = l => `<div class="fields">
      ${f('Name', `lines.#${l.id}.who`, 'text', { ph: l.vendor })}${f('Phone', `lines.#${l.id}.phone`, 'tel', { ph: '+65' })}
      ${f('Price agreed', `lines.#${l.id}.agreed`, 'cash')}${f('Paid so far', `lines.#${l.id}.paid`, 'cash')}</div>`;
  const docs = () => `<div class="docs">${G.nikah.docs.map(d => `<label><input type="checkbox" data-doc="${d.id}"${S.plan.nik.docs[d.id] ? ' checked' : ''}>${icon('off', 'off')}${icon('on', 'on')}<span>${esc(d.name)}</span></label>`).join('')}</div>`;

  function window_() {                                  // the ROMM window, drawn as one thread
    const r = P.romm(); if (!r) return '<p class="costs">Set your date and we’ll work out exactly when you can apply.</p>';
    const t = today(), from = t < r.open ? t : r.open, all = Math.max(1, gap(from, r.nikah)), at = d => Math.max(0, Math.min(100, gap(from, d) / all * 100));
    const o = at(r.open), c = at(r.close), n = at(t), tag = (d, b, x, cls) => `<span class="tag ${cls}" style="${x > 55 ? `right:${100 - x}%;text-align:right` : `left:${x}%`}"><b>${b}</b>${shortDate(d)}</span>`;
    return `<div class="window" role="img" aria-label="Apply between ${shortDate(r.open)} and ${shortDate(r.close)}. The nikah is on ${shortDate(r.nikah)}.">
      <div class="rail"><i class="open" style="left:${o}%;width:${c - o}%"></i>
      <i class="pt" style="left:${o}%"></i><i class="pt" style="left:${c}%"></i><i class="pt" style="left:100%"></i>${t >= from && t <= r.nikah ? `<i class="pt today" style="left:${n}%"></i>` : ''}
      ${tag(r.open, 'Apply from', o, 'up')}${tag(r.close, 'Last safe day', c, 'down')}<span class="tag up" style="right:0;text-align:right"><b>Nikah</b>${shortDate(r.nikah)}</span></div></div>`;
  }

  /* ==========================================================================
     The journey
     ========================================================================== */
  function taskBody(t) {
    if (t.own) return `<div class="fields">${f('What needs doing', `own.#${t.id}.title`, 'text', { full: true })}</div><div class="acts">${P.isDone(t) ? '' : `<button class="btn small" data-do="done" data-id="${t.id}">Mark as done</button>`}<button class="link warn" data-do="dropOwn" data-id="${t.id}">Delete</button></div>`;
    const l = t.vendor && P.line(t.vendor), skip = P.isSkip(t), done = P.isDone(t), c = costText(t);
    const tools = { money: 'Open Money', guests: 'Open Guests', day: 'Open The day', vendors: 'Open Vendors', outfits: 'Open Outfits', helpers: 'Open Helpers', nikah: 'Open Nikah' };
    if (skip) return `<p class="tip">${esc(t.tip)}</p><div class="acts"><button class="btn small quiet" data-do="unskip" data-id="${t.id}">Put it back</button></div>`;
    return `<p class="tip">${esc(t.tip)}</p>${c ? `<p class="costs">${c}</p>` : ''}
      ${l ? vendorFields(l) : ''}${t.line && P.line(t.line) ? `<div class="fields">${f('Cost', `lines.#${t.line}.agreed`, 'cash')}${f('Paid so far', `lines.#${t.line}.paid`, 'cash')}</div>` : ''}
      ${t.form ? FORM[t.form]() : ''}
      ${t.ask ? `<details class="asks"><summary>Ask before you pay a deposit</summary><ul>${t.ask.map(q => `<li>${esc(q)}</li>`).join('')}</ul></details>` : ''}
      ${t.promo && B.rates ? `<p class="promo">${esc(B.name)} made this guide, and photographs weddings like yours. <a class="link" href="${esc(B.rates)}" target="_blank" rel="noopener">See our packages</a></p>` : ''}
      <div class="acts">${done ? '' : `<button class="btn small" data-do="done" data-id="${t.id}">${l ? 'Mark as booked' : 'Mark as done'}</button>`}
      ${t.tool ? `<a class="btn small quiet" href="#/${t.tool}">${tools[t.tool]}</a>` : ''}
      ${(t.links || []).map(([n, u]) => `<a class="link" href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join('')}
      <button class="link" data-do="skip" data-id="${t.id}">Not for us</button></div>`;
  }
  function thread(t) {
    const open = ui.tasks.has(t.id);
    return `<li class="thread${P.isDone(t) && !P.isSkip(t) ? ' is-done' : ''}${P.isSkip(t) ? ' is-skip' : ''}${open ? ' is-open' : ''}" data-task="${t.id}">
      <div class="thread-row"><label class="knot"><input type="checkbox" data-tick="${t.id}"${P.isDone(t) && !P.isSkip(t) ? ' checked' : ''} aria-label="${esc(t.title)}">${icon('off', 'off')}${icon('on', 'on')}</label>
      <button class="thread-main" data-do="task" data-id="${t.id}" aria-expanded="${open}"><span class="thread-title">${esc(t.title)}</span>${live('note|' + t.id, 'span', 'thread-note')}</button></div>
      <div class="thread-more"><div><div class="thread-in">${open ? taskBody(t) : ''}</div></div></div><i class="run"></i></li>`;
  }
  function checkpoint(c, i) {
    const s = P.stat(c), open = ui.cps.has(c.id);
    return `<article class="cp${open ? ' is-open' : ''}${s.reached ? ' is-reached' : ''}" id="cp-${c.id}" data-cp="${c.id}">
      <div class="band" data-band="${c.id}" aria-hidden="true"></div>
      <div class="wrap cp-grid"><header class="cp-head"><h2><button class="cp-btn" data-do="cp" data-id="${c.id}" aria-expanded="${open}"><span class="cp-no"><span class="vh">Checkpoint </span>${i + 1}</span><span class="cp-name">${esc(c.name)}</span><span class="cp-sign" aria-hidden="true"></span></button></h2>
      <p class="cp-goal">${esc(c.goal)}</p>${live('meta|' + c.id, 'p', 'cp-meta')}</header>
      <div class="cp-side">${live('closed|' + c.id, 'p', 'cp-closed')}<div class="cp-body"><div>${open ? cpBody(c) : ''}</div></div></div></div></article>`;
  }
  const cpBody = c => `<ul class="threads">${P.tasksOf(c).map(thread).join('')}</ul>
      <form class="add-own" data-submit="addOwn" data-cp="${c.id}"><input type="text" aria-label="Add something of your own" placeholder="Add something of your own" maxlength="160"><button class="btn small quiet">Add</button></form>
      ${live('skipped|' + c.id, 'p', 'skipped')}<p class="cp-motif">${esc(c.name)} means ${esc(c.means)}. The band above is ${esc(c.motifName)}, ${esc(c.motifMeans)}.</p>`;

  /* where the browser is likely to forget, ask for a second copy in good time */
  function safe(o) {
    const b = (act, text, quiet) => `<button class="btn small${quiet ? ' quiet' : ''}" data-do="${act}">${text}</button>`;
    const say = o.forgets === 'app' ? `You’re in ${o.app}’s browser, and it may not keep your plan. Send yourselves the link, then open it in ${o.ios ? 'Safari' : 'Chrome'}.`
      : o.forgets === 'ios' ? `Your ${o.device} may clear this page’s saved data if you don’t open it for about a week. Put the planner on your home screen and your plan goes with it, or send yourselves the link.`
      : 'Safari clears a page’s saved data if you don’t open it for about a week. Send yourselves the link, or download a copy.';
    return `<section class="wrap safe"><div class="offer"><div><h2>Keep your plan safe</h2><p>${say}</p></div><div class="acts">${o.forgets === 'ios' ? b('install', 'Add to home screen') + b('sendLink', 'Send the link', 1) : b('sendLink', 'Send the link') + (o.forgets === 'mac' ? b('download', 'Download our copy', 1) : '')}</div></div></section>`;
  }
  function journey(o) {
    if (!ui.cps) { const c = P.current(); ui.cps = new Set(c ? [c.id] : []); }
    return `<section class="hero"><div class="kain" data-kain role="img" aria-label="Your songket, with ${names() ? esc(names()) : 'kita berdua'} woven across the middle"></div>
      <div class="wrap hero-text"><div class="hero-grid"><div>${live('h1', 'h1')}${live('when', 'p', 'hero-when')}</div>${live('next', 'section', 'next')}</div></div></section>${o.due ? safe(o) : ''}
      <section class="journey" aria-label="Your checkpoints">${P.cps().map(checkpoint).join('')}</section>${foot()}`;
  }

  /* ==========================================================================
     First visit
     ========================================================================== */
  function landing(o) {
    const n = G.checkpoints.length;
    return `<section class="hero"><div class="kain" data-kain="demo" role="img" aria-label="A finished songket with the words kita berdua woven across the middle"></div>
      <div class="wrap land-text"><h1>Plan your wedding one thread at a time.</h1>
      <div class="land-say"><p>${word(n)[0].toUpperCase() + word(n).slice(1)} checkpoints take you from the first family talk to the last thank-you. Each one you reach weaves another band of a songket with your names in it.</p>
      <div class="acts"><button class="btn" data-do="start">Start our plan</button><button class="link" data-do="openCopy">Open a saved copy</button></div>
      ${o.app ? `<p class="notice">You’re in ${o.app}’s browser, and it may not keep your plan. Open this page in ${o.ios ? 'Safari' : 'Chrome'} before you start. <button class="link" data-do="copyBlank">Copy the link</button></p>` : o.atHome ? '<p class="notice">Already have a plan? Tap “Open a saved copy” and paste its link here.</p>' : ''}<p class="hint">Free, with no sign-up. Your plan stays on this device until you share it.</p></div></div></section>
      <section class="seven"><ol>${G.checkpoints.map((c, i) => `<li><div class="band" data-band="${c.id}" data-full aria-hidden="true"></div><div class="wrap row"><h2><span class="cp-no">${i + 1}</span>${esc(c.name)}</h2><p>${esc(c.goal)}</p></div></li>`).join('')}</ol></section>
      <section class="wrap kit"><h2 class="big">Everything else has a place, too.</h2>
      <dl>${[['Money', 'What’s planned, agreed and paid, and what’s still owed.'], ['Guests', 'One line per household, with who’s replied.'], ['The day', 'Hour by hour, ready to send to everyone working it.'], ['Vendors', 'Names, prices and the questions to ask before you pay.'], ['Outfits and helpers', 'Every look, and who’s doing what.'], ['Nikah', 'Your exact ROMM dates and documents.']].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
      <div class="acts" style="margin-top:34px"><button class="btn" data-do="start">Start our plan</button><button class="link" data-do="look">Look around first</button></div></section>${foot()}`;
  }

  /* ==========================================================================
     Setting up: five questions
     ========================================================================== */
  const STEPS = [
    () => `<h1>Who’s getting married?</h1><p>Watch your names go onto the loom.</p><div class="fields">${f('Bride’s first name', 'a', 'text', { id: 'su-a' })}${f('Groom’s first name', 'b', 'text')}</div>`,
    () => `<h1>When’s the wedding?</h1><p>A rough date is fine. Every deadline is counted back from it, and moves if it does.</p><div class="fields">${f('Wedding date', 'date', 'date')}${S.plan.parts.nikah ? f('Nikah, if it’s on another day', 'nikah', 'date') : ''}${f('Venue, or your best idea', 'venue', 'text', { full: true, ph: 'Community club, hotel, still looking' })}</div>${live('datehint', 'p', 'echo')}`,
    () => `<h1>What’s part of it?</h1><p>Switch off anything you’re not having. It disappears from your plan, and you can bring it back later.</p>${partSwitches()}`,
    () => `<h1>How many people, and how much?</h1><p>Rough numbers now save a lot of rework later.</p><div class="fields">${f('Guests', 'heads', 'num', { ph: '200' })}${f('Total budget', 'budget', 'cash', { ph: '25000' })}</div>${live('perhead', 'p', 'echo')}`,
    () => `<h1>If you could only spend on three things?</h1><p>Pick the ones you’d protect. They get a bigger share when we suggest a budget.</p>${picks(priItems(), k => S.plan.pri[k] === 'must', 'must')}${live('mustleft', 'p', 'echo')}`
  ];
  const partSwitches = () => `<div class="switches">${G.parts.map(p => `<button type="button" class="switch" role="switch" data-do="part" data-id="${p.id}" aria-checked="${S.plan.parts[p.id]}"><span><b>${esc(p.name)}</b><small>${esc(p.note)}</small></span><i class="tog"></i></button>`).join('')}</div>`;
  function setup() {
    const i = ui.step, last = i === STEPS.length - 1;
    return `<div class="kain" data-kain="names" aria-hidden="true"></div><div class="setup"><div class="wrap slim" style="flex:1;display:flex;flex-direction:column">
      <div class="steps" role="img" aria-label="Question ${i + 1} of ${STEPS.length}">${STEPS.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div>
      <div class="setup-q">${STEPS[i]()}</div>
      <div class="setup-foot"><button class="btn quiet" data-do="${i ? 'back' : 'quit'}">${i ? 'Back' : 'Not now'}</button><button class="btn" data-do="${last ? 'finish' : 'forward'}">${last ? 'Weave our cloth' : 'Continue'}</button></div></div></div>`;
  }

  /* ==========================================================================
     Tool pages
     ========================================================================== */
  const page = (title, lead, body, wide) => `<div class="band" data-hem aria-hidden="true"></div><div class="wrap page${wide ? '' : ' slim'}"><header class="page-head"><h1>${title}</h1><p>${lead}</p></header>${body}</div>${foot()}`;

  /* ---------- money ---------- */
  function lineItem(l) {
    const open = ui.line === l.id, x = `lines.#${l.id}.`, groups = [...new Set(S.plan.lines.map(k => k.group))];
    return `<div class="item${l.status === 'booked' ? ' is-gold' : ''}" data-row="${l.id}"><button class="item-btn" data-do="line" data-id="${l.id}" aria-expanded="${open}"><span>${live('lname|' + l.id, 'span', 'item-name')}${live('lsub|' + l.id, 'span', 'item-sub')}</span>${live('lend|' + l.id, 'span', 'item-end')}</button>
      ${open ? `<div class="item-more"><div class="fields">${f('Planned', x + 'plan', 'cash')}${f('Price agreed', x + 'agreed', 'cash')}${f('Paid so far', x + 'paid', 'cash')}${f('Next payment due', x + 'due', 'date')}
        ${f('Called', x + 'item')}${f('How much it matters', 'pri.' + l.id, 'pick', { options: [['', 'Haven’t decided'], ['must', 'Must have'], ['keep', 'Keep it simple'], ['nice', 'Only if there’s money'], ['skip', 'Easy to skip']] })}
        ${P.seedOf(l.id).id ? '' : f('Group', x + 'group', 'pick', { options: groups.map(g => [g, g]) })}</div>
        <div class="acts"><button class="btn small" data-do="line" data-id="${l.id}">Done</button>${l.vendor ? `<a class="link" href="#/vendors" data-do="toVendor" data-id="${l.id}">Contact details</a>` : ''}<button class="link warn" data-do="dropLine" data-id="${l.id}">Remove</button></div></div>` : ''}</div>`;
  }
  function moneyPage() {
    const groups = [...new Set(P.linesOn().map(l => l.group))], due = P.payments(), m = P.money();
    return page('Money', 'Give every dollar a job, and always know what you still owe.', `<div class="money-grid"><div>
      <section class="sum"><div class="fields">${f('Your total', 'budget', 'cash', { ph: '25000' })}</div>${live('bar', 'div')}${live('keys', 'dl', 'keys')}${live('verdict', 'p', 'verdict' + (m.free < 0 && m.budget ? ' warn' : ''))}
      <div class="acts" style="margin-top:0"><button class="btn small${m.cost ? ' quiet' : ''}" data-do="split">${m.cost ? 'Suggest the split again' : 'Suggest a split'}</button></div></section>
      ${groups.map(g => `<section><h2 class="group-h">${esc(g)}${live('group|' + g, 'small')}</h2><div class="rows">${P.linesOn().filter(l => l.group === g).map(lineItem).join('')}</div></section>`).join('')}
      <div class="acts"><button class="btn small quiet" data-do="addLine">Add something else</button></div></div>
      <aside class="money-side">
      <section class="block"><h2>What you’ll pay</h2>${live('net', 'div')}</section>
      <section class="block"><h2>Coming in</h2><div class="fields">${S.plan.income.filter(i => P.on((G.income.find(x => x.id === i.id) || {}).needs)).map(i => f(esc(i.name), `income.#${i.id}.amount`, 'cash', { full: true })).join('')}</div></section>
      <section class="block"><h2>Payments coming up</h2>${due.length ? `<div class="rows">${due.map(l => { const n = gap(today(), parse(l.due)); return `<div class="item"><div class="item-btn"><span><span class="item-name">${esc(l.who || l.item)}</span><span class="item-sub${n < 0 ? ' over' : ''}">${shortDate(parse(l.due))}, ${away(n)}</span></span><span class="item-end">${cash((l.agreed || l.plan) - l.paid)}</span></div></div>`; }).join('')}</div>` : '<p>Add a due date to any line and it shows up here, soonest first.</p>'}</section></aside></div>`, true);
  }

  /* ---------- guests ---------- */
  const TICK = { yes: '<path d="M4 12l5 5L20 6"/>', wait: '<path d="M8.5 9a3.5 3.5 0 117 0c0 2.4-3.5 2.6-3.5 5.2M12 19v.1"/>', no: '<path d="M5 5l14 14M19 5L5 19"/>' };
  const RSVP = { yes: 'Coming', wait: 'Waiting', no: 'Can’t come' };
  function guestItem(g) {
    const open = ui.guest === g.id, x = `guests.#${g.id}.`, tel = g.phone.replace(/\D/g, ''), wa = tel.length === 8 ? '65' + tel : tel;
    const sub = [g.party > 1 && `party of ${g.party}`, g.group, g.notes].filter(Boolean).map(esc).join(', ');
    return `<div class="item${g.rsvp === 'yes' ? ' is-gold' : ''}"><div class="guest"><button class="item-btn" data-do="guest" data-id="${g.id}" aria-expanded="${open}"><span><span class="item-name">${esc(g.name) || 'No name yet'}</span>${sub ? `<span class="item-sub">${sub}</span>` : ''}</span></button>
      <div class="rsvp" role="group" aria-label="Reply from ${esc(g.name)}">${Object.keys(RSVP).map(k => `<button class="${k}" data-do="rsvp" data-id="${g.id}" data-v="${k}" aria-pressed="${g.rsvp === k}" aria-label="${RSVP[k]}" title="${RSVP[k]}"><svg viewBox="0 0 24 24" aria-hidden="true">${TICK[k]}</svg></button>`).join('')}</div></div>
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
  function guestsPage() {
    return page('Guests', 'Know who’s coming, because the venue, the food and most of the budget follow from it.', `
      ${live('tally', 'dl', 'tally')}${live('goal', 'p', 'costs')}
      <section class="block" style="margin-top:22px"><h2>Add a household</h2><p>Put a number at the end for the party: Kak Zainab + 4.</p>
      <div class="tabs" role="group" aria-label="Whose side" style="margin-bottom:10px">${['a', 'b', 'both'].map(k => `<button data-do="side" data-id="${k}" aria-pressed="${ui.side === k}">${esc(sideName(k))}</button>`).join('')}</div>
      <form class="adder" data-submit="addGuest"><input type="text" id="guest-new" aria-label="Name or household" placeholder="Pak Cik Rahman + 3" autocomplete="off"><button class="btn">Add</button></form>
      <details class="fold" style="margin-top:8px"><summary>Paste a whole list</summary><p>One household per line. They’ll go on ${esc(sideName(ui.side).replace(/^Both of you$/, 'both sides'))}.</p><form data-submit="addMany"><textarea id="guest-many" rows="6" aria-label="Guest list" placeholder="Pak Cik Rahman + 3&#10;Siti and Amir, 2&#10;Aunty Mei"></textarea><div class="acts"><button class="btn small">Add them all</button></div></form></details></section>
      ${S.plan.guests.length ? `<section class="block"><div class="tabs" role="group" aria-label="Show">${[['all', 'All'], ['wait', 'Waiting'], ['yes', 'Coming'], ['no', 'Can’t come']].map(([k, n]) => `<button data-do="filter" data-id="${k}" aria-pressed="${ui.filter === k}">${n}</button>`).join('')}</div>
      <input type="search" id="guest-find" aria-label="Search guests" placeholder="Search by name or group" value="${esc(ui.find)}" style="margin-top:12px"></section>` : ''}
      <div id="guest-rows">${guestRows()}</div>`);
  }

  /* ---------- the day ---------- */
  function nowIndex(list) {
    const d = P.now(), day = list === 'nikah' ? P.nikahDay() : P.weddingDay(); if (!day) return -1;
    const m = P.mins(P.toTime(d.getHours() * 60 + d.getMinutes())), t = gap(day, today());
    if (!(t === 0 || (t === 1 && d.getHours() < 5))) return -1;
    let k = -1; P.moments(list).forEach((x, i) => { if (P.mins(x.t) <= m) k = i; }); return k;
  }
  function dayRows(which) {
    const list = P.moments(which), cur = nowIndex(which); let out = '', part = null;
    if (!list.length) return '<p class="empty">Nothing here yet. Add the first moment, or bring back our typical day.</p>';
    list.forEach((d, i) => {
      if (d.part !== part) { if (part !== null) out += '</div></section>'; part = d.part; out += `<section><h2 class="group-h">${esc(G.dayParts[part])}</h2><div class="rows">`; }
      const open = ui.moment === d.id, x = `day.#${d.id}.`, nx = list[i + 1], end = P.mins(d.t) + d.dur;
      out += `<div class="item moment${i === cur ? ' is-now is-gold' : ''}"><button class="item-btn" data-do="moment" data-id="${d.id}" aria-expanded="${open}"><time>${P.isTime(d.t) ? P.clock(d.t) : 'When?'}</time><span><span class="item-name">${esc(d.what) || 'Untitled'}</span>${d.who ? `<span class="item-sub">${esc(d.who)}</span>` : ''}</span><span class="item-end"><small>${i === cur ? 'Now' : d.dur ? mins(d.dur) : ''}</small></span></button>
        ${open ? `<div class="item-more"><div class="fields">${f('Starts', x + 't', 'time')}${f('Minutes', x + 'dur', 'num')}${f('What happens', x + 'what', 'text', { full: true })}${f('Who’s needed', x + 'who', 'text', { full: true, ph: 'Photographer, emcee' })}${f('Part of the day', x + 'part', 'pick', { options: Object.entries(G.dayParts) })}</div>
        <div class="acts"><button class="btn small" data-do="moment" data-id="${d.id}">Done</button><button class="btn small quiet" data-do="shift" data-id="${d.id}" data-v="-15">15 min earlier</button><button class="btn small quiet" data-do="shift" data-id="${d.id}" data-v="15">15 min later</button><button class="link warn" data-do="dropMoment" data-id="${d.id}">Remove</button></div><p class="hint">Earlier and later move this and everything after it.</p></div>` : ''}</div>`;
      if (nx && P.isTime(d.t) && P.isTime(nx.t)) { const g = P.mins(nx.t) - end; if (g < 0) out += `<p class="gap warn">Overlaps the next one by ${mins(-g)}</p>`; else if (g >= 10) out += `<p class="gap">${mins(g)} free</p>`; }
    });
    return out + '</div></section>';
  }
  const tiny = d => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '').replace('Sept', 'Sep');
  const mins = n => n < 60 ? `${n} min` : `${Math.floor(n / 60)} hr${n % 60 ? ` ${n % 60} min` : ''}`;
  function dayPage() {
    const two = P.twoDays(), which = two ? (ui.dayTab === 'nikah' ? 'nikah' : 'main') : '', list = P.moments(which), t = list.filter(d => P.isTime(d.t));
    const first = t[0], end = t.length ? Math.max(...t.map(d => P.mins(d.t) + d.dur)) : 0;
    return page('The day', 'One page that everyone working your wedding can follow.', `
      ${two ? `<div class="tabs" role="group" aria-label="Which day" style="margin-bottom:16px"><button data-do="dayTab" data-id="nikah" aria-pressed="${which === 'nikah'}">Nikah, ${tiny(P.nikahDay())}</button><button data-do="dayTab" data-id="main" aria-pressed="${which === 'main'}">Wedding, ${tiny(P.weddingDay())}</button></div>` : ''}
      ${first ? `<p class="verdict">${P.clock(first.t)} to ${P.clock(P.toTime(end))}, ${mins(end - P.mins(first.t))} in all.</p>` : ''}
      <div class="acts"><button class="btn small" data-do="shareDay">Send it</button><button class="btn small quiet" data-do="printDay">Print it</button><button class="btn small quiet" data-do="addMoment">Add a moment</button></div>
      ${dayRows(which)}
      <div class="acts"><button class="btn small quiet" data-do="addMoment">Add a moment</button><button class="link" data-do="resetDay">Start again from our typical day</button></div>`);
  }

  /* ---------- vendors ---------- */
  function vendorItem(l) {
    const open = ui.line === l.id, x = `lines.#${l.id}.`, t = G.checkpoints.flatMap(c => c.tasks).find(k => k.vendor === l.id) || {};
    const tel = l.phone.replace(/\D/g, ''), wa = tel.length === 8 ? '65' + tel : tel, at = (l.handle.match(/^@([\w.]+)$/) || [])[1];
    return `<div class="item${l.status === 'booked' ? ' is-gold' : ''}" data-row="${l.id}"><button class="item-btn" data-do="line" data-id="${l.id}" aria-expanded="${open}"><span><span class="item-name">${esc(l.vendor)}</span><span class="item-sub">${esc(l.who) || 'Still looking'}</span></span><span class="item-end"><small>${l.status === 'booked' ? 'Booked' : l.agreed ? cash(l.agreed) : ''}</small></span></button>
      ${open ? `<div class="item-more"><div class="fields">${f('Who', x + 'who', 'text', { ph: 'Studio or person' })}${f('Phone', x + 'phone', 'tel', { ph: '+65' })}${f('Instagram or email', x + 'handle', 'text', { ph: '@' })}${f('Role', x + 'vendor')}
        ${f('Price agreed', x + 'agreed', 'cash')}${f('Paid so far', x + 'paid', 'cash')}${f('Next payment due', x + 'due', 'date')}${f('Notes', x + 'notes', 'area', { full: true, rows: 3, ph: 'What’s included, what they promised' })}</div>
        ${t.ask ? `<details class="asks"><summary>Ask before you pay a deposit</summary><ul>${t.ask.map(q => `<li>${esc(q)}</li>`).join('')}</ul></details>` : ''}
        <div class="acts"><button class="btn small" data-do="book" data-id="${l.id}">${l.status === 'booked' ? 'Not booked after all' : 'Mark as booked'}</button><button class="btn small quiet" data-do="line" data-id="${l.id}">Done</button>
        ${tel.length >= 8 ? `<a class="link" href="tel:${tel.length === 8 ? '+65' + tel : '+' + tel}">Call</a><a class="link" href="https://wa.me/${wa}" target="_blank" rel="noopener">WhatsApp</a>` : ''}${at ? `<a class="link" href="https://instagram.com/${esc(at)}" target="_blank" rel="noopener">Instagram</a>` : ''}
        <button class="link warn" data-do="dropLine" data-id="${l.id}">Remove</button></div></div>` : ''}</div>`;
  }
  function vendorsPage() {
    return page('Vendors', 'Everyone you’re hiring, and how to reach them on the day.', `${live('booked', 'p', 'verdict')}
      <div class="rows" style="margin-top:22px">${P.vendorsOn().map(vendorItem).join('')}</div><div class="acts"><button class="btn small quiet" data-do="addVendor">Add someone else</button></div>`);
  }

  /* ---------- outfits ---------- */
  function outfitItem(o) {
    const open = ui.outfit === o.id, x = `outfits.#${o.id}.`, sub = [o.how, o.source, o.notes].filter(Boolean).map(esc).join(', ');
    return `<div class="item"><button class="item-btn" data-do="outfit" data-id="${o.id}" aria-expanded="${open}"><span><span class="item-name">${esc(o.look) || 'Untitled look'}</span>${sub ? `<span class="item-sub">${sub}</span>` : ''}</span></button>
      ${open ? `<div class="item-more"><div class="fields">${f('Look', x + 'look')}${f('Who wears it', x + 'who', 'pick', { options: [['a', whose('a')], ['b', whose('b')]] })}${f('How you’re getting it', x + 'how', 'pick', { options: [['', 'Not sure yet']].concat(G.outfitHow.map(h => [h, h])) })}${f('From where', x + 'source')}${f('Notes', x + 'notes', 'text', { full: true, ph: 'Shoes, accessories, when you wear it' })}</div>
      <div class="acts"><button class="btn small" data-do="outfit" data-id="${o.id}">Done</button><button class="link warn" data-do="dropOutfit" data-id="${o.id}">Remove</button></div></div>` : ''}</div>`;
  }
  function outfitsPage() {
    const art = (id, who) => { const l = P.line(id); return l ? `<p class="costs">Make-up: ${l.who ? esc(l.who) : 'nobody yet'}. <a class="link" href="#/vendors" data-do="toVendor" data-id="${id}">${l.who ? 'See details' : 'Add them'}</a></p>` : ''; };
    return page('Outfits', 'Every look for both of you, so nobody’s guessing on the day.', `<div class="two">${['a', 'b'].map(k => `<section><h2 class="group-h">${esc(whose(k))}</h2><div class="rows">${S.plan.outfits.filter(o => o.who === k).map(outfitItem).join('')}</div><div class="acts"><button class="btn small quiet" data-do="addOutfit" data-id="${k}">Add a look</button></div>${art(k === 'a' ? 'mua' : 'mua2')}</section>`).join('')}</div>`, true);
  }

  /* ---------- helpers ---------- */
  function helpersPage() {
    const p = S.plan, who = [p.two.moh, p.two.best].concat(p.helpers.map(h => h.name)).filter(Boolean);
    return page('Helpers', 'You can’t run your own wedding. These people can.', `
      <section class="block"><h2>Your two right hands</h2><div class="fields">${f('Maid of honour', 'two.moh')}${f('Her number', 'two.mohPhone', 'tel', { ph: '+65' })}${f('Best man', 'two.best')}${f('His number', 'two.bestPhone', 'tel', { ph: '+65' })}</div></section>
      <section class="block"><h2>Everyone else</h2>${p.helpers.length ? p.helpers.map(h => `<div class="fields" style="padding:14px 0;border-bottom:1px solid var(--line)">${f('Name', `helpers.#${h.id}.name`)}${f('Role', `helpers.#${h.id}.role`, 'text', { list: 'roles' })}${f('Phone', `helpers.#${h.id}.phone`, 'tel', { ph: '+65' })}<div style="align-self:end"><button class="link warn" data-do="dropHelper" data-id="${h.id}">Remove</button></div></div>`).join('') : '<p>Bridesmaids, groomsmen, ushers, the cousin with a van.</p>'}
      <datalist id="roles">${G.helperRoles.map(r => `<option value="${esc(r)}">`).join('')}</datalist><div class="acts"><button class="btn small quiet" data-do="addHelper">Add a helper</button></div></section>
      <section class="block"><h2>Jobs for the day</h2><p>Put a name on every one. If a job has nobody, it’s yours.</p><datalist id="people">${who.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
      <div class="rows">${p.jobs.map(j => `<div class="jobrow"><b>${esc(j.job)}</b><div><input type="text" data-b="jobs.#${j.id}.who" value="${esc(j.who)}" list="people" placeholder="Who?" aria-label="Who will: ${esc(j.job)}" autocomplete="off"><button class="bin" data-do="dropJob" data-id="${j.id}" aria-label="Remove this job" title="Remove this job"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div></div>`).join('')}</div>
      <form class="adder" data-submit="addJob" style="margin-top:18px"><input type="text" aria-label="Add a job" placeholder="Add a job" maxlength="240"><button class="btn quiet">Add</button></form></section>`);
  }

  /* ---------- nikah ---------- */
  function nikahPage() {
    const n = G.nikah;
    if (!S.plan.parts.nikah) return page('Nikah', 'You’ve switched the nikah off for this plan.', `<div class="acts"><button class="btn" data-do="part" data-id="nikah">Switch it back on</button></div>`);
    return page('Nikah', 'When to apply, what to bring, and who needs to be there.', `
      <section class="block"><h2>When to apply to ROMM</h2><p>You can hold the nikah from ${n.noticeDays} days after you apply, and an application lasts ${n.validDays} days. We’ve kept a day of safety at each end.</p>${window_()}
      <div class="fields">${f('Date you applied', 'nik.applied', 'date')}${f('Session with your Kadi', 'nik.met', 'date')}${f('Declaration with ROMM', 'nik.declared', 'date')}</div>
      <p class="costs">The fee is ${cash(n.fee)} if either of you is a citizen or PR, or ${cash(n.feeForeign)} if you’re both foreigners. Changing the date, venue or witnesses later costs ${cash(n.feeChange)}, up to ${n.changeBy} days before.</p></section>
      <section class="block"><h2>Who’s involved</h2><div class="fields">${f('Kadi or Naib Kadi', 'nik.kadi')}${f('His number', 'nik.kadiPhone', 'tel', { ph: '+65' })}${f('Wali', 'nik.wali')}${f('Maskahwin', 'nik.mas', 'text', { ph: '$100 or a ring' })}${f('First witness', 'nik.w1')}${f('Second witness', 'nik.w2')}</div></section>
      <section class="block"><h2>To apply, have these ready</h2>${docs()}<details class="fold"><summary>When you’ll need more than this</summary><p>ROMM asks for extra documents if ${n.more.slice(0, -1).join(', ')}, or ${n.more[n.more.length - 1]}.</p></details></section>
      <section class="block"><h2>On the day, bring</h2><ul class="costs">${n.day.map(d => `<li style="padding:8px 0;border-bottom:1px solid var(--line)">${esc(d)}</li>`).join('')}</ul></section>
      <p class="hint">Checked against marriage.gov.sg on ${n.checked}. Rules change, so look there before you apply. The steps are different if either of you is under 21. <a class="link" href="${n.source}" target="_blank" rel="noopener">Read the official steps</a></p>`);
  }

  /* ---------- notes ---------- */
  const notesPage = () => page('Notes', 'The things you’d otherwise lose in a chat.', `
      <section class="block"><h2>Agreed between you</h2><div class="fields">${f('So neither of you has to remember it alone', 'notes.us', 'area', { full: true, rows: 6 })}</div></section>
      <section class="block"><h2>Everything else</h2><div class="fields">${f('Ideas, questions, what people told you', 'notes.all', 'area', { full: true, rows: 9 })}</div></section>`);

  /* ---------- details ---------- */
  const detailsPage = () => page('Wedding details', 'Change anything here and the whole plan follows.', `
      <section class="block"><div class="fields">${f('Bride’s first name', 'a')}${f('Groom’s first name', 'b')}${f('Wedding date', 'date', 'date')}${S.plan.parts.nikah ? f('Nikah, if it’s on another day', 'nikah', 'date') : '<span></span>'}${f('Venue', 'venue', 'text', { full: true })}${f('Guests, roughly', 'heads', 'num')}${f('Total budget', 'budget', 'cash')}</div>${live('datehint', 'p', 'echo')}</section>
      <section class="block"><h2>What’s part of it</h2><p>Switched off things leave your plan. Nothing you’ve typed is deleted.</p>${partSwitches()}</section>
      <div class="acts"><a class="btn" href="#/">Back to our plan</a></div>`);

  /* ---------- your copy ---------- */
  function copyPage(o) {
    const row = (h, p, acts) => `<section class="offer"><div><h2>${h}</h2><p>${p}</p></div><div class="acts">${acts}</div></section>`;
    const home = o.canInstall ? row('Keep it on your home screen', o.ios ? 'Your plan goes with it. It opens like an app, works without a signal, and Safari won’t clear it.' : 'It opens like an app and works without a signal.', `<button class="btn small${o.ios ? '' : ' quiet'}" data-do="install">Add to home screen</button>`) : '';
    return page('Your copy', `This plan belongs to the two of you. It’s saved in this browser and nowhere else, so keep a second copy.${o.forgets === 'ios' || o.forgets === 'mac' ? ' Safari clears it if you don’t open the planner for about a week.' : o.forgets === 'app' ? ` You’re in ${o.app}’s browser, which may not keep it.` : ''}`, `
      <p class="verdict">${T.savedlong()}</p><div style="height:22px"></div>
      ${o.ios ? home : ''}
      ${row('Send it to your partner', 'A link with the whole plan inside. It’s a snapshot, so send a fresh one after big changes.', '<button class="btn small" data-do="sendLink">Send the link</button>')}
      ${row('Keep a file', 'The planner and your plan together in one file. It opens on any computer, even offline, and you can bring it back here on any phone.', '<button class="btn small" data-do="download">Download our copy</button>')}
      ${row('Open a saved copy', 'Moving to a new phone, or got a link or file from your partner?', '<button class="btn small quiet" data-do="openCopy">Open a copy</button>')}
      ${row('Put it on paper', 'The full plan, or just the day for your helpers and vendors.', '<button class="btn small quiet" data-do="printAll">Print the plan</button><button class="btn small quiet" data-do="printDay">Print the day</button>')}
      ${row('Put the dates in your calendar', 'Your checkpoints, ROMM dates and payments, as reminders on your phone.', '<button class="btn small quiet" data-do="calendar">Add to calendar</button>')}
      ${row('Save a picture of your cloth', 'Sized for Stories, with your names in it.', '<button class="btn small quiet" data-do="picture">Save picture</button>')}
      ${o.ios ? '' : home}
      ${o.online ? `<section class="offer"><div><h2>Pass it on</h2><p>Friends getting married? They scan this and start with a blank cloth of their own. Nothing of yours goes with it.</p><div class="acts" style="justify-content:flex-start;margin-top:14px"><button class="link" data-do="copyBlank">Copy the link</button></div></div><canvas class="qr" id="qr" aria-label="QR code for a blank planner"></canvas></section>` : ''}
      ${B.repo ? row('Make your own version', 'Comfortable with GitHub? Copy the whole planner, then change any word, price or checkpoint.', `<a class="btn small quiet" href="${esc(B.repo)}" target="_blank" rel="noopener">Open it on GitHub</a>`) : ''}
      ${row('Start again', 'Clears this plan from this device. Download a copy first if you might want it back.', '<button class="link warn" data-do="wipe">Clear and start again</button>')}`);
  }

  const foot = () => `<footer class="wrap foot"><span class="ja" lang="ja">${esc(B.kanji)}</span><p>Made by ${esc(B.name)}, ${esc(B.motto)}. ${esc(B.line)}.</p><nav aria-label="${esc(B.name)}">${B.website ? `<a class="link" href="${esc(B.website)}" target="_blank" rel="noopener">Our work</a>` : ''}${B.rates ? `<a class="link" href="${esc(B.rates)}" target="_blank" rel="noopener">Packages</a>` : ''}${B.instagram ? `<a class="link" href="${esc(B.instagram)}" target="_blank" rel="noopener">${esc(B.instagramName)}</a>` : ''}</nav></footer>`;

  /* ==========================================================================
     On paper, and as a plain message
     ========================================================================== */
  function paperDay(which) {
    const rows = P.moments(which); if (!rows.length) return '';
    return `<table><tr><th>Time</th><th>What happens</th><th>Who</th></tr>${rows.map(d => `<tr><td>${P.isTime(d.t) ? P.clock(d.t) : ''}</td><td>${esc(d.what)}</td><td>${esc(d.who)}</td></tr>`).join('')}</table>`;
  }
  const paperDays = () => P.twoDays() ? `<h2>Nikah, ${longDate(P.nikahDay())}</h2>${paperDay('nikah')}<h2>Wedding, ${longDate(P.weddingDay())}</h2>${paperDay('main')}` : `<h2>The day</h2>${paperDay('')}`;
  function paperPeople() {
    const v = P.vendorsOn().filter(l => l.who || l.phone), p = S.plan, h = [[p.two.moh, 'Maid of honour', p.two.mohPhone], [p.two.best, 'Best man', p.two.bestPhone]].concat(p.helpers.map(x => [x.name, x.role, x.phone])).filter(x => x[0]), j = p.jobs.filter(x => x.who);
    return (v.length ? `<h2>Vendors</h2><table><tr><th>Role</th><th>Who</th><th>Phone</th></tr>${v.map(l => `<tr><td>${esc(l.vendor)}</td><td>${esc(l.who)}</td><td>${esc(l.phone)}</td></tr>`).join('')}</table>` : '') +
      (h.length ? `<h2>Helpers</h2><table><tr><th>Name</th><th>Role</th><th>Phone</th></tr>${h.map(x => `<tr>${x.map(y => `<td>${esc(y)}</td>`).join('')}</tr>`).join('')}</table>` : '') +
      (j.length ? `<h2>Jobs</h2><table><tr><th>Job</th><th>Who</th></tr>${j.map(x => `<tr><td>${esc(x.job)}</td><td>${esc(x.who)}</td></tr>`).join('')}</table>` : '');
  }
  const paperHead = pic => `<h1>${pic ? `<img src="${pic}" alt="${esc(names()) || 'Our wedding'}">` : esc(names()) || 'Our wedding'}</h1><p>${T.when()}</p>`;
  const paperFoot = () => `<footer>Planned with the ${esc(B.name)} Wedding Planner</footer>`;
  function paper(kind, pic) {
    if (kind === 'day') return paperHead(pic) + paperDays() + paperPeople() + paperFoot();
    const p = S.plan, L2 = P.linesOn().filter(l => P.price(l)), m = P.money(), g = p.guests, n = p.nik;
    return paperHead(pic) + P.cps().map((c, i) => { const s = P.stat(c), d = P.aim(c); return `<h2>${i + 1}. ${esc(c.name)}</h2><p>${esc(c.goal)}${d ? ` Aim for ${shortDate(d)}.` : ''} ${s.done} of ${s.total} done.</p><ul>${P.tasksOf(c).filter(t => !P.isSkip(t)).map(t => `<li class="${P.isDone(t) ? 'y' : ''}">${esc(t.title)}</li>`).join('')}</ul>`; }).join('') +
      (L2.length ? `<h2>Money</h2><p>Total ${cash(m.budget)}. Paid ${cash(m.paid)}, still owed ${cash(m.owed)}.</p><table><tr><th>What</th><th class="n">Planned</th><th class="n">Agreed</th><th class="n">Paid</th></tr>${L2.map(l => `<tr><td>${esc(l.item)}</td><td class="n">${l.plan ? cash(l.plan) : ''}</td><td class="n">${l.agreed ? cash(l.agreed) : ''}</td><td class="n">${l.paid ? cash(l.paid) : ''}</td></tr>`).join('')}</table>` : '') +
      paperDays() + paperPeople() +
      `<h2>Outfits</h2><table><tr><th>Who</th><th>Look</th><th>Details</th></tr>${p.outfits.map(o => `<tr><td>${esc(whose(o.who))}</td><td>${esc(o.look)}</td><td>${[o.how, o.source, o.notes].filter(Boolean).map(esc).join(', ')}</td></tr>`).join('')}</table>` +
      (p.parts.nikah && (n.kadi || n.w1 || n.wali) ? `<h2>Nikah</h2><table class="kv">${[['Kadi', n.kadi], ['Wali', n.wali], ['Witnesses', [n.w1, n.w2].filter(Boolean).join(', ')], ['Maskahwin', n.mas], ['Applied', n.applied && shortDate(parse(n.applied))]].filter(x => x[1]).map(x => `<tr><th>${x[0]}</th><td>${esc(x[1])}</td></tr>`).join('')}</table>` : '') +
      (g.length ? `<h2>Guests</h2><table><tr><th>Name</th><th class="n">People</th><th>Reply</th><th>Notes</th></tr>${g.map(x => `<tr><td>${esc(x.name)}</td><td class="n">${x.party}</td><td>${RSVP[x.rsvp]}</td><td>${esc(x.notes)}</td></tr>`).join('')}</table>` : '') +
      (p.notes.us || p.notes.all ? `<h2>Notes</h2><p>${esc([p.notes.us, p.notes.all].filter(Boolean).join('\n\n')).replace(/\n/g, '<br>')}</p>` : '') + paperFoot();
  }
  function dayText() {
    const block = w => P.moments(w).map(d => `${P.isTime(d.t) ? P.clock(d.t) : '?'}  ${d.what}${d.who ? ` (${d.who})` : ''}`).join('\n');
    const two = P.twoDays(), d = P.weddingDay(), who = P.vendorsOn().filter(l => l.who).map(l => `${l.vendor}: ${l.who}${l.phone ? ', ' + l.phone : ''}`).join('\n');
    return [names() || 'Our wedding', d && !two ? longDate(d) : '', S.plan.venue.trim(), '', two ? `Nikah, ${longDate(P.nikahDay())}\n${block('nikah')}\n\nWedding, ${longDate(d)}\n${block('main')}` : block(''), who ? '\n' + who : ''].filter((x, i) => x || i === 3).join('\n').trim();
  }

  root.Pages = { ui, T, L, esc, icon, names, word, taskBody, cpBody, thread, guestRows, paper, dayText, STEPS, journey, landing, setup, copy: copyPage,
    money: moneyPage, guests: guestsPage, day: dayPage, vendors: vendorsPage, outfits: outfitsPage, helpers: helpersPage, nikah: nikahPage, notes: notesPage, details: detailsPage };
})(window);
