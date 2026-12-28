/* ==========================================================================
   The plan itself: what's saved, how dates and money are worked out, and how
   plans from earlier versions are carried over. No page code in here.
   ========================================================================== */
(function (root) {
  'use strict';
  const G = root.GUIDE;
  const KEY = 'natsuku_plan_v2', OLD_KEY = 'natsuku_wp';
  const FILE = root.__PLAN_FILE__ || null;            // set inside a downloaded copy
  const slot = () => FILE ? KEY + ':' + FILE.id : KEY;

  /* ---------- small helpers ---------- */
  const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
  const num = v => { const n = parseFloat(String(v == null ? '' : v).replace(/[^0-9.]/g, '')); return isFinite(n) ? n : 0; };
  const cash = n => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-SG');
  const count = (n, one, many) => `${n.toLocaleString('en-SG')} ${n === 1 ? one : (many || one + 's')}`;
  const pad = n => String(n).padStart(2, '0');

  /* ---------- dates (local days, no clock) ---------- */
  function parse(s) {
    const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || '');
    if (!m) return null;
    const d = new Date(+m[1], m[2] - 1, +m[3]);
    return isNaN(d) || d.getMonth() !== m[2] - 1 ? null : d;
  }
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const now = () => root.__NOW__ ? new Date(root.__NOW__) : new Date();
  const today = () => { const d = now(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
  const gap = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
  const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const longDate = d => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).replace(',', '');
  const shortDate = d => d.toLocaleDateString('en-GB', Object.assign({ day: 'numeric', month: 'long' }, d.getFullYear() !== today().getFullYear() ? { year: 'numeric' } : {}));
  const span = n => n < 14 ? count(n, 'day') : n < 61 ? count(Math.round(n / 7), 'week') : count(Math.round(n / 30.44), 'month');
  const away = n => n === 0 ? 'today' : n === 1 ? 'tomorrow' : n === -1 ? 'yesterday' : n > 0 ? 'in ' + span(n) : span(-n) + ' ago';

  /* ---------- clock times ---------- */
  const isTime = t => /^([01]\d|2[0-3]):[0-5]\d$/.test(t || '');
  const mins = t => { if (!isTime(t)) return 99999; const [h, m] = t.split(':').map(Number); return (h < 5 ? h + 24 : h) * 60 + m; };
  const toTime = n => { n = ((n % 1440) + 1440) % 1440; return pad(Math.floor(n / 60)) + ':' + pad(n % 60); };
  const clock = t => { if (!isTime(t)) return 'No time'; const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}${m ? ':' + pad(m) : ''} ${h < 12 ? 'am' : 'pm'}`; };

  /* ---------- a new plan ---------- */
  const blankLine = o => Object.assign({ id: uid(), item: '', group: 'Everything else', vendor: '', plan: 0, agreed: 0, paid: 0, due: '', status: '', who: '', phone: '', handle: '', notes: '' }, o);
  function fresh() {
    return {
      v: 3, id: uid(), made: iso(today()), saved: 0, setup: false,
      a: '', b: '', date: '', cday: '', venue: '', budget: 0, heads: 0,
      parts: Object.fromEntries(G.parts.map(p => [p.id, true])),
      cers: [], pri: {}, tasks: {}, own: [], reached: {},
      lines: G.lines.map(l => blankLine({ id: l.id, item: l.item, group: l.group, vendor: l.vendor || '' })),
      income: G.income.map(i => ({ id: i.id, name: i.name, amount: 0, guess: !!i.guess })),
      guests: [],
      day: G.day.map((d, i) => ({ id: 'd' + i, t: d.t, dur: d.dur, what: d.what, part: d.part, who: d.who, needs: d.needs || '' })),
      outfits: G.outfits.map((o, i) => ({ id: 'o' + i, who: o.who, look: o.look, how: '', source: '', notes: o.notes })),
      two: { one: '', onePhone: '', two: '', twoPhone: '' },
      helpers: [],
      jobs: G.jobs.map((j, i) => ({ id: 'j' + i, job: j, who: '' })),
      reg: { kind: '', lead: '', leadPhone: '', wali: '', w1: '', w2: '', mas: '', applied: '', met: '', declared: '', docs: {} },
      notes: { us: '', all: '', fam: '' }, trip: '', address: ''
    };
  }

  /* ---------- anything coming in from a link or a file is cleaned first ---------- */
  const str = (v, n) => typeof v === 'string' ? v.slice(0, n || 300) : typeof v === 'number' ? String(v) : '';
  const pos = v => Math.min(1e9, Math.max(0, num(v)));
  const day = v => parse(v) ? v : '';
  const key = v => str(v, 40).replace(/[^a-zA-Z0-9_-]/g, '');
  const one = (v, list, or) => list.includes(v) ? v : or;
  const list = (v, f, max) => (Array.isArray(v) ? v : []).slice(0, max || 300).filter(x => x && typeof x === 'object').map(f);

  function clean(d) {
    const p = fresh();
    if (!d || typeof d !== 'object') return p;
    p.id = key(d.id) || p.id; p.made = day(d.made) || p.made; p.saved = isFinite(+d.saved) ? +d.saved : 0; p.setup = !!d.setup;
    p.a = str(d.a, 60); p.b = str(d.b, 60); p.date = day(d.date); p.cday = day(d.cday); p.venue = str(d.venue, 120);
    p.budget = pos(d.budget); p.heads = Math.round(pos(d.heads));
    p.cers = list(d.cers, c => ({ id: key(c.id) || uid(), name: str(c.name, 80), lead: str(c.lead, 120), phone: str(c.phone, 40), needs: str(c.needs, 2000) }), 12);
    G.parts.forEach(x => { if (d.parts && typeof d.parts[x.id] === 'boolean') p.parts[x.id] = d.parts[x.id]; });
    Object.entries(d.pri || {}).slice(0, 200).forEach(([k, v]) => { if (key(k) && ['must', 'keep', 'nice', 'skip'].includes(v)) p.pri[key(k)] = v; });
    Object.entries(d.tasks || {}).slice(0, 400).forEach(([k, v]) => {
      if (!key(k) || !v || typeof v !== 'object') return;
      const t = {}; if (typeof v.done === 'boolean') t.done = v.done; if (v.skip) t.skip = true; if (day(v.at)) t.at = v.at;
      p.tasks[key(k)] = t;
    });
    const cpIds = G.checkpoints.map(c => c.id);
    p.own = list(d.own, o => ({ id: key(o.id) || uid(), cp: one(o.cp, cpIds, cpIds[0]), title: str(o.title, 160) }));
    Object.entries(d.reached || {}).forEach(([k, v]) => { if (cpIds.includes(k) && day(v)) p.reached[k] = v; });
    if (Array.isArray(d.lines)) p.lines = list(d.lines, l => ({
      id: key(l.id) || uid(), item: str(l.item, 120), group: str(l.group, 80) || 'Everything else', vendor: str(l.vendor, 120),
      plan: pos(l.plan), agreed: pos(l.agreed), paid: pos(l.paid), due: day(l.due), status: one(l.status, ['', 'booked'], ''),
      who: str(l.who, 120), phone: str(l.phone, 40), handle: str(l.handle, 120), notes: str(l.notes, 2000)
    }));
    if (Array.isArray(d.income)) p.income = list(d.income, i => ({ id: key(i.id) || uid(), name: str(i.name, 80), amount: pos(i.amount), guess: !!i.guess }), 40);
    p.guests = list(d.guests, g => ({
      id: key(g.id) || uid(), name: str(g.name, 120), party: Math.min(200, Math.max(1, Math.round(pos(g.party)) || 1)), side: one(g.side, ['a', 'b', 'both'], 'a'),
      rsvp: one(g.rsvp, ['yes', 'no', 'wait'], 'wait'), group: str(g.group, 60), phone: str(g.phone, 40), notes: str(g.notes, 400)
    }), 3000);
    const parts = Object.keys(G.dayParts);
    if (Array.isArray(d.day)) p.day = list(d.day, x => ({ id: key(x.id) || uid(), t: isTime(x.t) ? x.t : '', dur: Math.min(1440, Math.round(pos(x.dur))), what: str(x.what, 200), part: one(x.part, parts, parts[0]), who: str(x.who, 200), needs: G.parts.some(y => y.id === str(x.needs).replace('!', '')) || str(x.needs) === 'cers' ? x.needs : '' }), 120);
    if (Array.isArray(d.outfits)) p.outfits = list(d.outfits, o => ({ id: key(o.id) || uid(), who: one(o.who, ['a', 'b'], 'a'), look: str(o.look, 120), how: str(o.how, 60), source: str(o.source, 160), notes: str(o.notes, 400) }), 60);
    Object.keys(p.two).forEach(k => { p.two[k] = str((d.two || {})[k], 80); });
    p.helpers = list(d.helpers, h => ({ id: key(h.id) || uid(), name: str(h.name, 80), role: str(h.role, 60), phone: str(h.phone, 40) }), 80);
    if (Array.isArray(d.jobs)) p.jobs = list(d.jobs, j => ({ id: key(j.id) || uid(), job: str(j.job, 240), who: str(j.who, 120) }), 80);
    const n = d.reg || {};
    p.reg.kind = one(n.kind, ['', 'rom', 'romm', 'done'], '');
    ['lead', 'leadPhone', 'wali', 'w1', 'w2', 'mas'].forEach(k => { p.reg[k] = str(n[k], 120); });
    ['applied', 'met', 'declared'].forEach(k => { p.reg[k] = day(n[k]); });
    Object.keys(n.docs || {}).slice(0, 20).forEach(k => { if (key(k) && n.docs[k]) p.reg.docs[key(k)] = true; });
    p.notes.us = str((d.notes || {}).us, 20000); p.notes.all = str((d.notes || {}).all, 20000); p.notes.fam = str((d.notes || {}).fam, 20000);
    p.trip = str(d.trip, 160); p.address = str(d.address, 400);
    return p;
  }

  /* ---------- plans from the second version ----------
     It was written for Malay weddings, so what it knew by name (kompang,
     hantaran, henna) comes across as the couple's own lines and to-dos.     */
  const V2_CP = { bincang: 'agree', tempah: 'book', hias: 'style', daftar: 'register', jemput: 'invite', atur: 'arrange', raikan: 'celebrate' };
  const V2_LINE = { bridal: 'attire', mua: 'beauty', kadi: 'ceremony' };
  const V2_NAMED = { groom: ['Groom’s outfits', 'Outfits and rings', 'Groom’s tailor'], mua2: ['Groom’s make-up', 'Outfits and rings', 'Groom’s make-up artist'], henna: ['Henna', 'Outfits and rings', 'Henna artist'], kompang: ['Kompang', 'Photo, film and sound', 'Kompang'], trays: ['Hantaran trays', 'Ceremony', ''] };
  const V2_TASK = { hantaran: 'families', outfits: 'looks', bridal: 'attire', trays: 'needs', mua: 'beauty' };
  const V2_OWN = { hantaran: ['agree', 'Have the hantaran talk with both families'], kompang: ['book', 'Book the kompang'], henna: ['style', 'Book the henna artist'], trays: ['style', 'Prepare the hantaran trays'] };
  function fromV2(d) {
    const o = Object.assign({}, d, { v: 3, cday: d.nikah }), parts = d.parts || {}, nik = d.nik || {}, used = l => l && (l.plan || l.agreed || l.paid || l.who || l.phone || l.notes || l.status === 'booked');
    const has = k => parts[k] !== false;
    if (has('nikah')) {
      o.cers = [{ id: 'c-nikah', name: 'Nikah', lead: nik.kadi || '', phone: nik.kadiPhone || '', needs: '' }];
      o.reg = Object.assign({}, nik, { kind: 'romm', lead: nik.kadi || '', leadPhone: nik.kadiPhone || '' });
    }
    const seeds = fresh().lines, rows = (Array.isArray(d.lines) ? d.lines : []).map(l => typeof l === 'string' ? { id: l } : l).filter(l => l && typeof l === 'object');
    o.lines = seeds.map(b => { const l = rows.find(r => (V2_LINE[r.id] || r.id) === b.id); return l ? Object.assign({}, l, { id: b.id, item: b.item, group: b.group, vendor: b.vendor }) : b; });
    rows.forEach(l => {
      if (seeds.some(b => b.id === (V2_LINE[l.id] || l.id))) return;
      const n = V2_NAMED[l.id];
      if (!n) { if (l.item || l.vendor || used(l)) o.lines.push(blankLine(l)); }
      else if (used(l) || (has('kompang') && l.id === 'kompang' && d.carried)) o.lines.push(blankLine(Object.assign({}, l, { item: n[0], group: n[1], vendor: n[2] })));
    });
    o.pri = {}; Object.entries(d.pri || {}).forEach(([k, v]) => { o.pri[V2_LINE[k] || k] = v; });
    const inc = fresh().income, was = Array.isArray(d.income) ? d.income : [];
    o.income = inc.map(b => { const x = was.find(r => r && r.id === { gifts: 'salam' }[b.id] || r && r.id === b.id); return x ? Object.assign({}, b, { amount: x.amount || 0 }) : b; });
    const han = was.find(r => r && r.id === 'hantaran'); if (han && han.amount) o.income.push({ id: 'hantaran', name: 'Hantaran', amount: han.amount, guess: false });
    was.forEach(r => { if (r && r.id && !['family', 'salam', 'hantaran'].includes(r.id)) o.income.push(r); });
    o.tasks = {}; Object.entries(d.tasks || {}).forEach(([k, v]) => { o.tasks[V2_TASK[k] || k] = v; });
    o.own = (Array.isArray(d.own) ? d.own : []).map(x => Object.assign({}, x, { cp: V2_CP[x && x.cp] || 'agree' }));
    Object.entries(V2_OWN).forEach(([k, [cp, title]]) => {
      const t = (d.tasks || {})[k] || {}, l = rows.find(r => r.id === k) || {}, done = !!t.done || l.status === 'booked';
      if (!d.carried || !has(k) || t.skip) return;
      o.own.push({ id: 'v2-' + k, cp, title }); if (done) o.tasks['v2-' + k] = { done: true };
    });
    o.reached = {}; Object.entries(d.reached || {}).forEach(([k, v]) => { if (V2_CP[k]) o.reached[V2_CP[k]] = v; });
    const PART = { prep: 'ready', nikah: 'ceremony', sanding: 'party', last: 'after' };
    const rowsD = Array.isArray(d.day) ? d.day : [], theirs = rowsD.some(r => r && typeof r === 'object' && (!/^d\d+$/.test(r.id) || r.edited));
    if (theirs) o.day = rowsD.filter(r => r && typeof r === 'object' && r.what && !(r.needs && parts[String(r.needs).replace('!', '')] === (String(r.needs)[0] === '!'))).map(r => Object.assign({}, r, { part: PART[r.part] || 'party', needs: '' }));
    else delete o.day;
    if (Array.isArray(d.outfits)) o.outfits = d.outfits.filter(x => x && typeof x === 'object');
    if (!o.outfits || !o.outfits.length) delete o.outfits;
    const two = d.two || {}; o.two = { one: two.moh, onePhone: two.mohPhone, two: two.best, twoPhone: two.bestPhone };
    if (Array.isArray(d.jobs)) { o.jobs = d.jobs.filter(x => x && typeof x === 'object' && x.job); if (!o.jobs.length) delete o.jobs; }
    const p = clean(o); if (!theirs) syncCers(p, true);
    return p;
  }

  /* ---------- plans made with the first planner ---------- */
  const OLD_LINES = {
    'Venue Rental': 'venue', 'Catering & Food': 'catering', 'Photography': 'photo', 'Videography': 'video', 'Emcee': 'emcee', 'Kompang': 'kompang',
    'Bridal Attire (Bride)': 'bridal', 'Groom Attire': 'groom', 'MUA — Bride': 'mua', 'MUA — Groom': 'mua2', 'Henna Artist': 'henna',
    'Nikah Registration & Duit Salam Kadi': 'kadi', 'Wedding Rings': 'rings', 'Hantaran / Dulang': 'trays', 'Florals & Decor': 'decor',
    'Invitation Cards': 'invites', 'Door Gifts': 'gifts', 'Wedding Cake': 'cake', 'Transportation': 'transport', 'Honeymoon': 'honeymoon', 'Miscellaneous Buffer': 'buffer'
  };
  const OLD_VENDORS = {
    'Venue': 'venue', 'Photographer': 'photo', 'Videographer': 'video', 'Bridal / Attire': 'bridal', 'MUA — Bride': 'mua', 'MUA — Groom': 'mua2',
    'Emcee': 'emcee', 'Caterer': 'catering', 'Kompang': 'kompang', 'Florals / Decor': 'decor'
  };
  const OLD_PRI = {
    'Venue': 'venue', 'Catering': 'catering', 'Photography': 'photo', 'Videography': 'video', 'Florals': 'decor', 'Bridal Attire': 'bridal', 'Groom Attire': 'groom',
    'Door Gifts': 'gifts', 'Emcee': 'emcee', 'Kompang': 'kompang', 'Rings': 'rings', 'Hantaran': 'trays', 'Wedding Cake': 'cake', 'MUA': 'mua', 'Invitations': 'invites', 'Honeymoon': 'honeymoon'
  };
  const OLD_TASKS = {
    '0-0': ['apply'], '0-1': ['course'], '0-2': ['budget'], '0-3': ['list'], '0-4': ['venue'], '0-5': ['hantaran'],
    '1-0': ['photo', 'video'], '1-1': ['bridal'], '1-2': ['emcee'], '1-3': ['kompang'], '1-4': ['invites'],
    '2-0': ['mua'], '2-1': ['catering'], '2-2': ['rings'], '2-3': ['trays'], '2-4': ['cake'], '2-5': ['gifts'], '2-6': ['henna'], '2-7': ['transport'], '2-8': ['fittings'],
    '3-0': ['confirm'], '3-1': ['plan', 'share'], '3-2': ['envelope'], '3-3': ['kit'], '3-4': ['head'], '3-5': ['remind'],
    '4-0': ['honeymoon'], '4-1': ['address'], '4-2': ['thanks'], '4-3': ['gallery']
  };
  const OLD_CUSTOM = ['bincang', 'tempah', 'hias', 'atur', 'raikan'];
  const OLD_DAY_WHAT = ['Prep shots', 'Arrival', 'Bride walk-in', 'Nikah ceremony', 'Salam, ring', 'Salam restu', 'Outfit change — Songket', 'B&G walk-in with Kompang'];

  function oldTime(t) {                              // "2:30 PM" to "14:30"
    const m = /^\s*(\d{1,2})(?:[:.](\d\d))?\s*([ap])\.?m?\.?/i.exec(t || '');
    if (m) { let h = +m[1] % 12; if (/p/i.test(m[3])) h += 12; return pad(h) + ':' + (m[2] || '00'); }
    const n = /^\s*(\d{1,2}):(\d\d)\s*$/.exec(t || '');
    return n && +n[1] < 24 ? pad(+n[1]) + ':' + n[2] : '';
  }
  function fromOld(d) {
    const p = { v: 2, id: uid(), made: iso(today()), saved: 0, carried: true, nikah: '', parts: {}, pri: {}, tasks: {}, own: [], reached: {}, income: [], jobs: [], helpers: [], nik: { docs: {} }, notes: { us: '', all: '' },
      lines: ['venue', 'catering', 'photo', 'video', 'emcee', 'kompang', 'bridal', 'groom', 'mua', 'mua2', 'henna', 'kadi', 'rings', 'trays', 'decor', 'invites', 'gifts', 'cake', 'transport', 'honeymoon', 'buffer'].map(id => blankLine({ id })) };
    const S = d.state || {}, checks = d.checkStates || {}, L = id => p.lines.find(l => l.id === id);
    p.setup = true;
    p.a = str(d.p1, 60); p.b = str(d.p2, 60); p.date = day(d.wDate); p.venue = str(d.wVenue, 120);
    p.budget = pos(d.totalBudget); p.heads = Math.round(pos(d.guestCount));
    // priorities
    (S.priorityItems || []).forEach(x => { const id = OLD_PRI[x.name], k = { HH: 'must', HL: 'keep', LH: 'nice', LL: 'skip' }[x.key]; if (id && k) p.pri[id] = k; });
    // money
    (S.budgetRows || []).forEach(r => {
      let l = L(OLD_LINES[r.item]);
      if (!l) { if (!r.item && !r.alloc && !r.actual) return; l = blankLine({ item: str(r.item, 120) || 'Something else', group: str(r.cat, 80).replace(/^[^\w]+/, '') || 'Everything else' }); p.lines.push(l); }
      l.plan = pos(r.alloc); l.paid = pos(r.actual); if (r.status === 'confirmed') l.status = 'booked';
    });
    // vendors
    (S.vendors || []).forEach(v => {
      let l = L(OLD_VENDORS[v.name]);
      const used = v.company || v.contact || v.email || v.price || v.booked === 'confirmed';
      if (!l) { if (!used && (!v.name || v.name === 'New Vendor')) return; l = blankLine({ item: str(v.name, 120), vendor: str(v.name, 120) }); p.lines.push(l); }
      l.who = str(v.company, 120); l.phone = str(v.contact, 40); l.handle = str(v.email, 120); l.agreed = pos(v.price); l.status = v.booked === 'confirmed' ? 'booked' : l.status;
      if (v.notes && !/^(Request full portfolio|Confirm fittings dates|Brief on full itinerary)/.test(v.notes)) l.notes = str(v.notes, 2000);
    });
    [['mua', d.muaBride, d.muaBrideContact], ['mua2', d.muaGroom, d.muaGroomContact]].forEach(([id, who, ph]) => { const l = L(id); if (who && !l.who) l.who = str(who, 120); if (ph && !l.phone) l.phone = str(ph, 40); });
    // guests
    p.guests = (S.guests || []).map(g => ({ id: uid(), name: str(g.name, 120), party: pos(g.party) || 1, side: { p1: 'a', p2: 'b', both: 'both' }[g.side] || 'a', rsvp: { yes: 'yes', no: 'no' }[g.rsvp] || 'wait', group: str(g.group, 60), phone: str(g.phone, 40), notes: str(g.notes, 400) }));
    // the day: keep theirs only if they changed it
    const it = S.itinRows || [];
    const same = it.length === 19 && OLD_DAY_WHAT.every((w, i) => (it[i].event || '').startsWith(w)) && it[0].time === '2:30 PM' && it[18].time === '10:30 PM';
    p.day = same || !it.length ? [] : it.map((r, i) => ({ id: 'm' + i, t: oldTime(r.time), dur: pos(r.dur), what: str(r.event, 200).replace(/B&G/g, 'the two of you'), part: { prep: 'prep', p1: 'nikah', p2: 'sanding', p3: 'last' }[r.part] || 'prep', who: str(r.vendor, 200), needs: '' }));
    // outfits
    p.outfits = []; if ((S.outfitRows || []).length) p.outfits = S.outfitRows.map((o, i) => ({ id: 'x' + i, who: o.person === 'Groom' ? 'b' : 'a', look: str(o.look, 120), how: '', source: str(o.source, 160), notes: str(o.notes, 400) }));
    // people
    p.two = { moh: str(d.moh, 80), mohPhone: str(d.mohContact, 80), best: str(d.bestman, 80), bestPhone: str(d.bestmanContact, 80) };
    (S.partyMembers || []).forEach(m => {
      if (!m.name) return;
      p.helpers.push({ id: uid(), name: str(m.name, 80), role: str(m.role, 60), phone: '' });
      if (m.duties) p.jobs.push({ id: uid(), job: str(m.duties, 240), who: str(m.name, 80) });
    });
    const stock = ['B&G from prep', 'Collect: flowers', 'Know parents', 'Coordinate with emcee'];
    Object.values(d.roleTexts || {}).forEach((t, i) => { if (t && !(stock[i] && t.startsWith(stock[i]) && t.split('\n').length === 3)) t.split('\n').map(x => x.trim()).filter(Boolean).forEach(x => p.jobs.push({ id: uid(), job: str(x, 240), who: '' })); });
    // nikah, notes
    p.nik.kadi = str(d.kadiName, 120); p.nik.applied = day(d.kadiDate);
    p.notes.us = str(d.coupleNotes, 20000);
    p.notes.all = [d.generalNotes, d.cashOut && 'Money going out:\n' + d.cashOut, d.cashIn && 'Money coming in:\n' + d.cashIn].filter(Boolean).join('\n\n').slice(0, 20000);
    p.trip = str(d.honeymoon, 160); if (pos(d.honeymoonBudget)) L('honeymoon').plan = pos(d.honeymoonBudget);
    p.address = str(d.newAddress, 400);
    // ticks
    const lineOf = Object.fromEntries(['venue', 'catering', 'photo', 'video', 'bridal', 'emcee', 'kompang', 'mua', 'cake', 'henna', 'decor'].map(k => [k, k]));
    Object.entries(OLD_TASKS).forEach(([k, ids]) => { if (checks['chk-' + k]) ids.forEach(id => { if (lineOf[id]) L(lineOf[id]).status = 'booked'; else p.tasks[id] = { done: true }; }); });
    if (checks['chk-1-5'] && checks['chk-1-6']) p.tasks.two = { done: true };
    (S.customTasks || []).forEach(t => { if (!t.name) return; const id = uid(); p.own.push({ id, cp: OLD_CUSTOM[t.gi] || 'bincang', title: str(t.name, 160) }); if (t.done) p.tasks[id] = { done: true }; });
    return fromV2(p);
  }

  /* any shape of saved plan, old or new */
  function read(obj) {
    if (!obj || typeof obj !== 'object') return null;
    if (obj.v === 3) return clean(obj);
    if (obj.v === 2) return fromV2(obj);
    if (obj.state || obj.checkStates || 'wDate' in obj) return fromOld(obj);
    return null;
  }

  /* ---------- the live plan ---------- */
  const S = { plan: null, isNew: false, carried: false };
  function load() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(slot())); } catch (e) { }
    if (FILE && (!raw || (FILE.saved || 0) > (raw.saved || 0))) raw = FILE;
    let p = read(raw);
    if (!p && !FILE) {
      try { const old = JSON.parse(localStorage.getItem(OLD_KEY)); p = read(old); if (p) S.carried = true; } catch (e) { }
    }
    S.isNew = !p;
    S.plan = p || fresh();
    if (S.carried) save();
    return S.plan;
  }
  function save() {
    S.plan.saved = Date.now();
    try { localStorage.setItem(slot(), JSON.stringify(S.plan)); return true; } catch (e) { return false; }
  }
  function replace(p) { S.plan = p; S.isNew = false; save(); }
  function wipe() { try { localStorage.removeItem(slot()); } catch (e) { } S.plan = fresh(); S.isNew = true; }

  /* ---------- reading and writing by path: lines.#venue.agreed ---------- */
  function walk(path) {
    const keys = path.split('.'); let o = S.plan;
    for (let i = 0; i < keys.length - 1; i++) { o = keys[i][0] === '#' ? o.find(x => x.id === keys[i].slice(1)) : o[keys[i]]; if (!o) return [null]; }
    return [o, keys[keys.length - 1]];
  }
  const get = path => { const [o, k] = walk(path); return o ? o[k] : undefined; };
  const set = (path, v) => { const [o, k] = walk(path); if (o) o[k] = v; };

  /* ---------- checkpoints and tasks ---------- */
  const HAS = { cers: p => p.cers.length > 0, reg: p => p.reg.kind !== 'done', rom: p => p.reg.kind === 'rom', romm: p => p.reg.kind === 'romm' };
  const has = k => HAS[k] ? HAS[k](S.plan) : !!S.plan.parts[k];
  const on = needs => !needs || (needs[0] === '!' ? !has(needs.slice(1)) : has(needs));
  /* a tip can differ by registry */
  const said = x => typeof x === 'object' && x ? x[S.plan.reg.kind] || x[''] || '' : x || '';
  const registry = () => G.registries[S.plan.reg.kind] || null;
  const cps = () => G.checkpoints.filter(c => on(c.needs));
  const line = id => S.plan.lines.find(l => l.id === id);
  const seedOf = id => G.lines.find(l => l.id === id) || {};
  const linesOn = () => S.plan.lines.filter(l => on(seedOf(l.id).needs));
  const vendorsOn = () => linesOn().filter(l => l.vendor);
  const tasksOf = c => c.tasks.filter(t => on(t.needs)).concat(S.plan.own.filter(o => o.cp === c.id).map(o => ({ id: o.id, title: o.title, own: true })));
  const findTask = id => { for (const c of G.checkpoints) { const t = tasksOf(c).find(x => x.id === id); if (t) return { c, t }; } return null; };

  const musts = () => Object.keys(S.plan.pri).filter(k => S.plan.pri[k] === 'must');
  const AUTO = {
    date: p => !!p.date,
    must: () => musts().length >= 3,
    count: p => p.heads > 0,
    budget: p => p.budget > 0,
    families: p => !!p.notes.fam.trim(),
    cers: p => p.cers.length > 0, lead: p => p.cers.length > 0 && p.cers.every(c => c.lead.trim()), needs: p => p.cers.length > 0 && p.cers.every(c => c.needs.trim()),
    split: p => linesOn().filter(l => l.plan > 0 || l.agreed > 0).length >= 5,
    registry: p => !!p.reg.kind,
    people: p => { const r = p.reg; return !!(r.lead && r.w1 && r.w2 && (r.kind !== 'romm' || r.mas)); },
    docs: p => { const r = G.registries[p.reg.kind]; return !!r && r.docs.every(d => p.reg.docs[d.id]); },
    apply: p => !!p.reg.applied, meet: p => !!p.reg.met, declare: p => !!p.reg.declared,
    two: p => !!(p.two.one && p.two.two)
  };
  const isSkip = t => !!(S.plan.tasks[t.id] || {}).skip;
  function isDone(t) {
    if (t.vendor && line(t.vendor)) return line(t.vendor).status === 'booked';
    const s = S.plan.tasks[t.id];
    if (s && typeof s.done === 'boolean') return s.done;
    return AUTO[t.id] ? AUTO[t.id](S.plan) : false;
  }
  function setDone(t, v) {
    if (t.vendor && line(t.vendor)) { line(t.vendor).status = v ? 'booked' : ''; return; }
    const s = Object.assign({}, S.plan.tasks[t.id]);
    if (AUTO[t.id] && AUTO[t.id](S.plan) === v) delete s.done; else s.done = v;
    if (v) { s.at = iso(today()); delete s.skip; }
    S.plan.tasks[t.id] = s;
  }
  function setSkip(t, v) { const s = Object.assign({}, S.plan.tasks[t.id]); if (v) s.skip = true; else delete s.skip; S.plan.tasks[t.id] = s; }
  function stat(c) {
    const all = tasksOf(c), live = all.filter(t => !isSkip(t)), done = live.filter(isDone).length;
    return { total: live.length, done, p: live.length ? done / live.length : 1, reached: all.length > 0 && done === live.length };
  }
  function overall() { let d = 0, t = 0; cps().forEach(c => { const s = stat(c); d += s.done; t += s.total; }); return t ? d / t : 0; }
  /* usually page order; on a tight timeline the registry's notice period jumps the queue */
  function byAim() {
    const L = cps(); if (!weddingDay()) return L;
    return L.map((c, i) => [aim(c), i, c]).sort((x, y) => x[0] - y[0] || x[1] - y[1]).map(x => x[2]);
  }
  const current = () => byAim().find(c => !stat(c).reached) || null;

  /* ---------- when to aim for ----------
     A year or more: the usual timings. Less than that: everything is squeezed
     into the time left, with floors so nothing lands impossibly late.        */
  const weddingDay = () => parse(S.plan.date);
  const ceremonyDay = () => parse(S.plan.cday) || weddingDay();
  const daysLeft = () => { const d = weddingDay(); return d ? gap(today(), d) : null; };
  function aim(c) {
    const D = weddingDay(); if (!D) return null;
    if (c.aim <= 0) return plus(D, -c.aim);
    const made = parse(S.plan.made) || today(), T = Math.max(1, gap(made, D)), f = Math.min(1, T / 365);
    let off = c.aim * f, base = D;
    if (c.id === 'register') { base = ceremonyDay(); off = Math.min(140, Math.max(28, off)); }
    if (c.id === 'invite') off = Math.max(10, off);
    if (c.id === 'arrange') off = Math.max(2, Math.min(4, off));
    let d = plus(base, -Math.round(off));
    const cap = { agree: 45, book: 150 }[c.id];
    if (cap && gap(made, d) > cap) d = plus(made, cap);
    return d < made ? made : d;
  }
  /* When a couple can apply. Both registries want 21 clear days before the
     ceremony. ROM takes applications from 6 months ahead, and a ROMM one lapses
     after 150 days. One day of safety is kept on the ROMM side.             */
  function monthsBack(d, n) { const x = new Date(d.getFullYear(), d.getMonth() - n, 1), last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(); return new Date(x.getFullYear(), x.getMonth(), Math.min(d.getDate(), last)); }
  function applyWindow() {
    const N = ceremonyDay(), r = registry();
    if (!N || S.plan.reg.kind === 'done') return null;
    return { day: N, open: !r ? null : r.months ? monthsBack(N, r.months) : plus(N, -(r.days - 1)), close: plus(N, -22), reg: r };
  }

  function upNext(n) {
    const out = [], left = daysLeft();
    for (const c of byAim()) {
      if (c.id === 'celebrate' && !(left !== null && left <= 0)) continue;
      for (const t of tasksOf(c)) if (!isSkip(t) && !isDone(t)) { out.push({ c, t }); if (out.length >= n) return out; }
    }
    return out;
  }

  /* ---------- money ---------- */
  const price = l => Math.max(l.agreed || l.plan, l.paid);
  function money() {
    const m = { budget: S.plan.budget, paid: 0, owed: 0, planned: 0, cost: 0, income: 0, sure: 0 };
    linesOn().forEach(l => {
      m.cost += price(l); m.paid += l.paid;
      if (l.agreed) m.owed += Math.max(0, l.agreed - l.paid); else m.planned += Math.max(0, price(l) - l.paid);
    });
    S.plan.income.filter(i => on((G.income.find(x => x.id === i.id) || {}).needs)).forEach(i => { m.income += i.amount; if (!i.guess) m.sure += i.amount; });
    m.free = m.budget - m.cost;
    return m;
  }
  function suggestSplit() {
    const B = S.plan.budget; if (!B) return;
    const L = linesOn(), fixed = L.filter(l => l.agreed || !seedOf(l.id).share), open = L.filter(l => !l.agreed && seedOf(l.id).share);
    const left = Math.max(0, B - fixed.reduce((s, l) => s + price(l), 0));
    const W = l => seedOf(l.id).share * ({ must: 1.35, keep: 1, nice: 0.7, skip: 0 }[S.plan.pri[l.id]] ?? 1);
    const sum = open.reduce((s, l) => s + W(l), 0) || 1;
    let used = 0;
    open.forEach(l => { l.plan = Math.floor(left * W(l) / sum / 50) * 50; used += l.plan; });
    const buffer = open.find(l => l.id === 'buffer') || open[0];
    if (buffer) buffer.plan += Math.round(left - used);
  }
  const payments = () => linesOn().filter(l => l.due && (l.agreed || l.plan) > l.paid).sort((a, b) => a.due < b.due ? -1 : 1);

  /* ---------- guests ---------- */
  function heads() {
    const t = { all: 0, yes: 0, no: 0, wait: 0, rows: S.plan.guests.length };
    S.plan.guests.forEach(g => { t.all += g.party; t[g.rsvp] += g.party; });
    return t;
  }
  /* "Kak Zainab + 4" is five people, "Family Tan, 6" is six */
  function guestLine(text) {
    const t = text.trim(); if (!t) return null;
    const m = t.match(/^(.*?)[\s,]*(?:\+\s*(\d{1,3})|,\s*(\d{1,3}))\s*$/);
    if (m && m[1].trim()) return { name: m[1].trim().slice(0, 120), party: Math.min(200, m[2] ? +m[2] + 1 : Math.max(1, +m[3])) };
    return { name: t.slice(0, 120), party: 1 };
  }

  /* ---------- the day ---------- */
  const twoDays = () => !!(S.plan.cday && S.plan.date && S.plan.cday !== S.plan.date);
  function moments(which) {
    let r = S.plan.day.filter(d => on(d.needs));
    if (twoDays() && which) r = r.filter(d => (d.part === 'ceremony') === (which === 'ceremony'));
    return r.sort((a, b) => mins(a.t) - mins(b.t));
  }
  /* every ceremony has its own moment in the day, kept in step by name */
  function syncCers(p, make) {
    p = p || S.plan; const rid = c => 'c-' + c.id.replace(/^c-/, '');
    p.cers.forEach((c, i) => {
      const row = p.day.find(d => d.id === rid(c));
      if (row) { if (c._was !== undefined && row.what === c._was) row.what = c.name; if (c._led !== undefined && row.who === c._led) row.who = c.lead; }
      else if (make === true || make === c.id) p.day.push({ id: rid(c), t: toTime(i < 2 ? 660 + i * 60 : 720 + (i - 1) * 30), dur: p.cers.length > 2 && i ? 30 : 60, what: c.name, part: 'ceremony', who: c.lead, needs: '' });
      delete c._was; delete c._led;
    });
    p.day = p.day.filter(d => !/^c-/.test(d.id) || p.cers.some(c => rid(c) === d.id));
    return p;
  }
  function addCer(name) { const c = { id: uid(), name: name.trim().slice(0, 80), lead: '', phone: '', needs: '' }; S.plan.cers.push(c); syncCers(null, c.id); return c; }
  function dropCer(id) { S.plan.cers = S.plan.cers.filter(c => c.id !== id); syncCers(); }

  /* ---------- links: only what differs from a blank plan travels ---------- */
  const LISTS = ['lines', 'income', 'day', 'outfits', 'jobs'];
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function slim(p) {
    const base = fresh(), o = { v: 3, id: p.id, made: p.made, saved: p.saved, setup: true };
    Object.keys(base).forEach(k => {
      if (k in o || eq(p[k], base[k])) return;
      if (!LISTS.includes(k)) { o[k] = p[k]; return; }
      o[k] = p[k].map(row => {
        const b = base[k].find(x => x.id === row.id); if (!b) return row;
        const d = {}; Object.keys(row).forEach(f => { if (!eq(row[f], b[f])) d[f] = row[f]; });
        return Object.keys(d).length ? Object.assign({ id: row.id }, d) : row.id;
      });
    });
    return o;
  }
  function fat(o) {
    const base = fresh();
    LISTS.forEach(k => { if (Array.isArray(o[k])) o[k] = o[k].map(r => { const id = typeof r === 'string' ? r : r && r.id; const b = base[k].find(x => x.id === id); return typeof r === 'string' ? b : Object.assign({}, b, r); }).filter(Boolean); });
    return o;
  }
  const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const un64 = s => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/')); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  async function encode(p) {
    const json = JSON.stringify(slim(p));
    if (typeof CompressionStream !== 'undefined') {
      const buf = await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
      return '3g' + b64(new Uint8Array(buf));
    }
    return '3j' + b64(new TextEncoder().encode(json));
  }
  async function decode(code) {
    const v = /^[23]/.test(code) ? code[0] : ''; if (v) code = code.slice(1);
    const u = un64(code.slice(1)); let json;
    if (code[0] === 'g') json = new TextDecoder().decode(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    else json = new TextDecoder().decode(u);
    const o = JSON.parse(json);
    return read(v === '3' ? fat(o) : o);
  }

  /* a downloaded copy, from this planner or the first one */
  function fromFile(text) {
    try { const p = read(JSON.parse(text)); if (p) return p; } catch (e) { }
    let m = /<script id="plan-data" type="application\/json">([\s\S]*?)<\/script>/.exec(text);
    if (m) try { return read(JSON.parse(m[1])); } catch (e) { }
    m = /window\.__NATSUKU_SEED=("(?:[^"\\]|\\.)*")/.exec(text);
    if (m) try { return read(JSON.parse(JSON.parse(m[1]))); } catch (e) { }
    return null;
  }

  root.Plan = {
    S, FILE, blankLine, uid, num, cash, count, parse, iso, now, today, gap, plus, longDate, shortDate, span, away, isTime, mins, toTime, clock,
    fresh, clean, read, load, save, replace, wipe, get, set,
    on, cps, line, seedOf, linesOn, vendorsOn, tasksOf, findTask, musts, isSkip, isDone, setDone, setSkip, stat, overall, current,
    weddingDay, ceremonyDay, daysLeft, aim, applyWindow, registry, said, has, upNext, price, money, suggestSplit, payments, heads, guestLine, twoDays, moments, syncCers, addCer, dropCer,
    encode, decode, fromFile
  };
})(window);
