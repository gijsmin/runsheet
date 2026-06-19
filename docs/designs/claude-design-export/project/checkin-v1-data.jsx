// checkin-v1-data.jsx
// Interactive Check-in prototype — data, helpers, shared atoms.
// Reuses the Runsheet design vocabulary (attendees-canvas.css / checkin-canvas*.css)
// + the shared icon sprite (runsheet-icons.js, symbols #ic-*).

const { useState, useMemo, useCallback, useEffect, useRef } = React;

// ───────── Icon helper (sprite symbols) ─────────
const Ic = ({ n, w = 14 }) => <svg width={w} height={w} viewBox="0 0 16 16" aria-hidden="true"><use href={`#ic-${n}`}/></svg>;

// ───────── Event days (multi-date) ─────────
const DAYS = [
  { key: 'thu', dow: 'Thu', num: '18', short: 'Thu 18', label: 'Thu 18 Jun', kind: 'build', tag: 'Build-up' },
  { key: 'fri', dow: 'Fri', num: '19', short: 'Fri 19', label: 'Fri 19 Jun', kind: 'show',  tag: 'Show Day 1' },
  { key: 'sat', dow: 'Sat', num: '20', short: 'Sat 20', label: 'Sat 20 Jun', kind: 'show',  tag: 'Show Day 2' },
  { key: 'sun', dow: 'Sun', num: '21', short: 'Sun 21', label: 'Sun 21 Jun', kind: 'build', tag: 'Build-off' },
];
const DAY = Object.fromEntries(DAYS.map(d => [d.key, d]));
const SHOW_DAYS = DAYS.map(d => d.key);

// ───────── Guestlists ─────────
const LISTS = ['Guests', 'Crew', 'Artists', 'Press', 'Sponsors', 'Volunteers'];

// ───────── Item catalogue glyphs ─────────
const ITEM_IC = {
  wristband: 'ic-wrist', vip: 'ic-vip', meal: 'ic-meal', parking: 'ic-car',
  cred: 'ic-attendees', backstage: 'ic-attendees', radio: 'ic-phone',
  gift: 'ic-tag', shirt: 'ic-shirt', pass: 'ic-items',
};

// item: { id, name, icon, scope:'full'|day, ret, assigned, issued, block:'revoked'|'pending'|null }
const mk = (id, name, icon, scope, assigned, issued, extra = {}) =>
  ({ id, name, icon, scope, assigned, issued, ret: false, block: null, at: null, ...extra });

// ───────── Attendees ─────────
// approval: 'pending'|'approved'|'declined'
// attending: array of day keys (their profile attending dates — multi)
// checkin: { [day]: { time, gate, by } }  (operational, mutated at runtime)
const PEOPLE = {
  kofi: {
    id: 'GST-37', name: 'Kofi Silva', role: 'Guest', list: 'Guests', org: 'Silva & Co.',
    email: 'kofi@silva.co', phone: '+44 7700 900221', approval: 'pending', vip: false,
    attending: ['fri', 'sat'], access: 'GA',
    notes: [
      { by: 'Jules R.', time: '08:14', text: 'Plus-one arriving separately. Hold table 4.' },
      { by: 'Tessa K.', time: 'Yesterday', text: 'Dietary: vegetarian meal confirmed.' },
    ],
    related: ['emma', 'lisa'],
    checkin: {},
    items: [
      mk('i1', 'VIP wristband', 'wristband', 'full', 1, 0),
      mk('i2', 'Meal voucher', 'meal', 'fri', 3, 0),
      mk('i3', 'Parking pass', 'parking', 'full', 1, 0),
    ],
  },
  lena: {
    id: 'ART-12', name: 'Lena Roth', role: 'Artist', list: 'Artists', org: 'Roth Live',
    email: 'lena@rothlive.com', phone: '+49 151 23456789', approval: 'approved', vip: true,
    attending: ['fri', 'sat', 'sun'], access: 'Stage + Backstage',
    related: ['sophie'],
    checkin: { sat: { time: '18:24', gate: 'Artist entrance', by: 'Jules R.' } },
    items: [
      mk('i1', 'Artist pass (AAA)', 'vip', 'full', 1, 1, { code: 'AAA-204' }),
      mk('i2', 'Backstage credential', 'backstage', 'full', 1, 1, { code: 'BST-118' }),
      mk('i3', 'Meal voucher', 'meal', 'sat', 2, 2),
    ],
  },
  mira: {
    id: 'CRW-08', name: 'Mira Chen', role: 'Crew', list: 'Crew', org: 'Northside Production',
    email: 'mira@northside.io', phone: '+1 415 555 0133', approval: 'approved', vip: false,
    attending: ['sun'], access: 'Back of house',
    notes: [{ by: 'D. Park', time: 'Yesterday', text: 'On call for Build-off only.' }],
    related: ['priya'],
    checkin: {},
    items: [
      mk('i1', 'Crew wristband', 'wristband', 'full', 1, 0),
      mk('i2', 'Radio handset', 'radio', 'sun', 1, 0, { ret: true, code: 'RAD-21' }),
    ],
  },
  sophie: {
    id: 'ART-19', name: 'Sophie Bakker', role: 'Artist', list: 'Artists', org: 'Bakker Live',
    email: 'sophie.bakker@mail.com', phone: '+31 6 12345678', approval: 'approved', vip: true,
    attending: ['fri', 'sat'], access: 'Stage + Backstage',
    notes: [{ by: 'Prod. office', time: '07:55', text: 'Backstage credential under review by production.', alert: true }],
    related: ['lena'],
    checkin: {},
    items: [
      mk('i1', 'Artist pass (AAA)', 'vip', 'full', 1, 1, { code: 'AAA-219' }),
      mk('i2', 'Meal voucher', 'meal', 'sat', 3, 2),
      mk('i3', 'Backstage credential', 'backstage', 'sat', 1, 0, { block: 'revoked' }),
    ],
  },
  omar: {
    id: 'PRS-04', name: 'Omar Haddad', role: 'Press', list: 'Press', org: 'El Faro',
    email: 'omar@elfaro.news', phone: '+34 600 123 456', approval: 'declined', vip: false,
    attending: ['sat'], access: '—',
    notes: [{ by: 'Press office', time: 'Yesterday', text: 'Accreditation declined by press office.', alert: true }],
    checkin: {},
    items: [
      mk('i1', 'Press credential', 'cred', 'full', 1, 0, { block: 'revoked' }),
    ],
  },
  noah: {
    id: 'CRW-21', name: 'Noah Jansen', role: 'Crew', list: 'Crew', org: 'Stagehands Co.',
    email: 'noah@stagehands.co', phone: '+31 6 87654321', approval: 'approved', vip: false,
    attending: ['fri', 'sat'], access: 'Backstage A',
    related: ['priya'],
    checkin: {},
    items: [
      mk('i1', 'Crew wristband', 'wristband', 'full', 1, 0),
      mk('i2', 'Radio handset', 'radio', 'sat', 1, 0, { ret: true, code: 'RAD-12' }),
      mk('i3', 'Meal voucher', 'meal', 'sat', 2, 0),
    ],
  },
  emma: {
    id: 'GST-48', name: 'Emma de Vries', role: 'Guest', list: 'Guests', org: 'de Vries Group',
    email: 'emma@devries.group', phone: '+31 6 11122334', approval: 'approved', vip: true,
    attending: ['fri', 'sat'], access: 'GA + VIP deck',
    notes: [{ by: 'Concierge', time: '08:02', text: 'VIP — escort to VIP deck on arrival.', alert: true }],
    related: ['kofi'],
    checkin: { fri: { time: '19:30', gate: 'Gate A', by: 'A. Reyes' } },
    items: [
      mk('i1', 'VIP credential', 'vip', 'full', 1, 1, { code: 'VIP-0421' }),
      mk('i2', 'Parking pass', 'parking', 'fri', 1, 1, { code: 'PRK-118' }),
      mk('i3', 'Welcome gift', 'gift', 'sat', 1, 0),
    ],
  },
  daan: {
    id: 'VOL-15', name: 'Daan Meijer', role: 'Volunteer', list: 'Volunteers', org: 'Mainstage Crew',
    email: 'daan@volunteers.org', phone: '+31 6 99887766', approval: 'approved', vip: false,
    attending: ['sat'], access: 'Back of house',
    checkin: { sat: { time: '08:10', gate: 'Crew desk', by: 'D. Park' } },
    items: [
      mk('i1', 'Volunteer tee', 'shirt', 'full', 1, 1),
      mk('i2', 'Meal voucher', 'meal', 'sat', 2, 1),
    ],
  },
  lisa: {
    id: 'PRS-09', name: 'Lisa van Dijk', role: 'Press', list: 'Press', org: 'Northwind',
    email: 'lisa@northwind.media', phone: '+44 7700 900882', approval: 'approved', vip: false,
    attending: ['sat'], access: 'Press pit', dupe: 2,
    related: ['kofi'],
    checkin: {},
    items: [
      mk('i1', 'Press credential', 'cred', 'full', 1, 0),
    ],
  },
  mei: {
    id: 'SPN-06', name: 'Mei Lin Chen', role: 'Sponsor', list: 'Sponsors', org: 'Kasai Labs',
    email: 'mei@kasai.io', phone: '+1 408 555 0190', approval: 'approved', vip: false,
    attending: ['fri'], access: 'GA + Sponsor lounge',
    checkin: { fri: { time: '18:05', gate: 'Gate C', by: 'D. Park' } },
    items: [
      mk('i1', 'Sponsor credential', 'cred', 'full', 1, 1, { code: 'SPN-220' }),
      mk('i2', 'Parking pass', 'parking', 'fri', 1, 0),
    ],
  },
  priya: {
    id: 'CRW-44', name: 'Priya Nair', role: 'Crew', list: 'Crew', org: 'Northside Production',
    email: 'priya@northside.io', phone: '+44 7700 900145', approval: 'approved', vip: false,
    attending: ['thu', 'fri', 'sat', 'sun'], access: 'All areas',
    related: ['noah', 'mira'],
    checkin: { sat: { time: '07:42', gate: 'Crew desk', by: 'D. Park' } },
    items: [
      mk('i1', 'Crew wristband', 'wristband', 'full', 1, 1),
      mk('i2', 'Radio handset', 'radio', 'full', 1, 1, { ret: true, code: 'RAD-03' }),
    ],
  },
  sven: {
    id: 'CRW-58', name: 'Sven Aalto', role: 'Crew', list: 'Crew', org: 'Rigging Nordic',
    email: 'sven@rignordic.fi', phone: '+358 40 1234567', approval: 'pending', vip: false,
    attending: ['sat'], access: 'Rigging',
    notes: [{ by: 'Supervisor', time: '07:30', text: 'Awaiting rigging certification from supervisor.', alert: true }],
    checkin: {},
    items: [
      mk('i1', 'Crew wristband', 'wristband', 'full', 1, 0),
      mk('i2', 'Rigging cert badge', 'cred', 'full', 1, 0, { block: 'pending' }),
    ],
  },
};

const ORDER = ['kofi', 'noah', 'sophie', 'lisa', 'sven', 'mira', 'emma', 'daan', 'lena', 'mei', 'priya', 'omar'];

// seed an issued-at time for pre-issued items (their attendee's check-in time, else a default)
Object.values(PEOPLE).forEach(p => {
  const ci = Object.values(p.checkin)[0];
  p.items.forEach(it => { if (it.issued > 0 && !it.at) it.at = ci ? ci.time : '08:05'; });
});

// ───────── Helpers ─────────
// In single-date mode the whole event collapses to one operative date.
const SINGLE_DAY = 'sat';

const inScope = (p, day, single) => single ? true : p.attending.includes(day);
const isCheckedIn = (p, day, single) => !!p.checkin[single ? SINGLE_DAY : day];
const checkinRec = (p, day, single) => p.checkin[single ? SINGLE_DAY : day] || null;

const itemValid = (it, day, single) => single ? true : (it.scope === 'full' || it.scope === day);

// items relevant to the active operative date (valid scope), split by event-level vs date
const scopedItems = (p, day, single) => p.items.filter(it => itemValid(it, day, single));

const itemState = (it) => {
  if (it.block === 'revoked') return 'revoked';
  if (it.block === 'pending') return 'pending';
  if (it.issued >= it.assigned) return 'issued';
  if (it.issued > 0) return 'partial';
  return 'none';
};

// per-attendee issuance progress for the active date
const issueProgress = (p, day, single) => {
  const items = scopedItems(p, day, single).filter(it => it.block !== 'revoked');
  const issued = items.filter(it => it.issued >= it.assigned).length;
  const hasIssue = scopedItems(p, day, single).some(it => it.block === 'revoked' || it.block === 'pending');
  return { issued, total: items.length, hasIssue };
};

// blocker that prevents a clean check-in
const checkBlocker = (p, day, single) => {
  if (p.approval === 'declined') return 'declined';
  if (!inScope(p, day, single)) return 'scope';
  if (p.approval === 'pending') return 'pending';
  return null;
};

const fmtList = (n) => n.length === 0 ? 'No attendees' : `${n.length} attendee${n.length === 1 ? '' : 's'}`;

// stats for a given day across the roster
const dayStats = (state, day, single) => {
  const all = ORDER.map(k => state[k]);
  const scope = all.filter(p => inScope(p, day, single));
  const inN = scope.filter(p => isCheckedIn(p, day, single)).length;
  const issues = scope.filter(p => {
    if (p.approval === 'declined' || p.approval === 'pending') return true;
    return p.items.some(it => itemValid(it, day, single) && (it.block === 'revoked' || it.block === 'pending'));
  }).length;
  return { total: scope.length, allTotal: all.length, in: inN, pending: scope.length - inN, issues };
};

// ───────── Initials avatar ─────────
const AV_COLORS = [
  ['#F4D9B0', '#8A5A12'], ['#D9E8F4', '#1A5FBF'], ['#E1F2DC', '#2E7D32'],
  ['#F4D9D9', '#A12525'], ['#E4DAF4', '#4348A8'], ['#F2E4D9', '#8A5A12'],
];
const Av = ({ name, size = 32 }) => {
  const initials = name.split(' ').filter(p => /^[A-Z]/.test(p)).slice(0, 2).map(p => p[0]).join('') || name.slice(0, 2).toUpperCase();
  const h = name.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % AV_COLORS.length;
  const [bg, fg] = AV_COLORS[h];
  return <span style={{ width: size, height: size, borderRadius: '50%', background: bg, color: fg, display: 'grid', placeItems: 'center', fontWeight: 600, fontSize: size * 0.4, flex: `0 0 ${size}px` }}>{initials}</span>;
};

Object.assign(window, {
  Ic, DAYS, DAY, SHOW_DAYS, LISTS, ITEM_IC, PEOPLE, ORDER, SINGLE_DAY,
  inScope, isCheckedIn, checkinRec, itemValid, scopedItems, itemState,
  issueProgress, checkBlocker, fmtList, dayStats, Av,
});
