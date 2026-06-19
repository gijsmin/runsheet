/* ============================================================
   Attendoor — Assign dialog · data + helpers
   Grounded in the real Settings › Items model.
   Exposes globals via window for the other babel scripts.
   ============================================================ */

/* Event date catalogue. The base event is the 3-day Summer Warehouse
   Festival (Fri 21 – Sun 23 Jun). A longer run is generated for the
   "many dates" Tweak so we can exercise compact mode. */
function makeDates(count) {
  if (count <= 3) {
    return [
      { id: 'd1', dow: 'FRI', dt: '21 Jun', showDay: false },
      { id: 'd2', dow: 'SAT', dt: '22 Jun', showDay: true },
      { id: 'd3', dow: 'SUN', dt: '23 Jun', showDay: true },
    ];
  }
  // multi-week run starting Fri 5 Jun
  const DOW = ['THU', 'FRI', 'SAT', 'SUN', 'MON', 'TUE', 'WED'];
  const out = [];
  let day = 5; // 5 Jun is a Friday in this fictional calendar
  for (let i = 0; i < count; i++) {
    const dowIdx = (1 + i) % 7; // start Friday
    const dow = DOW[dowIdx];
    out.push({
      id: 'd' + (i + 1),
      dow,
      dt: (day + i) + ' Jun',
      showDay: dow === 'FRI' || dow === 'SAT' || dow === 'SUN',
    });
  }
  return out;
}

/* Category → accent colour, mirrors the product palette. */
const CATS = {
  access:    { label: 'Access',    color: '#5347A8' },
  voucher:   { label: 'Voucher',   color: '#95590A' },
  logistics: { label: 'Logistics', color: '#1E5C7E' },
  merch:     { label: 'Merch',     color: '#9C2B49' },
};

/* Catalogue of assignable items for this attendee.
   dateMode:
     'none'   → not tied to a date (one assignment covers the event)
     'single' → date-limited, exactly one date
     'multi'  → date-limited, one OR more dates (qty applies per date)
   review: assignment requires review before it is granted. */
const ITEMS = [
  { id: 'weekend',  name: 'Weekend Ticket',      glyph: 'ig-voucher',   color: '#5E6AD2', cat: 'access',  dateMode: 'none',   review: false, note: 'Covers all festival days' },
  { id: 'day',      name: 'Day Ticket',          glyph: 'ig-voucher',   color: '#1E5C7E', cat: 'access',  dateMode: 'single', review: false },
  { id: 'vip',      name: 'VIP Wristband',       glyph: 'ig-wristband', color: '#8B5CF6', cat: 'access',  dateMode: 'none',   review: true },
  { id: 'backstage',name: 'Backstage Wristband', glyph: 'ig-key',       color: '#5347A8', cat: 'access',  dateMode: 'none',   review: true },
  { id: 'press',    name: 'Press Accreditation', glyph: 'ig-press',     color: '#5347A8', cat: 'access',  dateMode: 'none',   review: true },
  { id: 'meal',     name: 'Meal Voucher',        glyph: 'ig-meal',      color: '#D97706', cat: 'voucher', dateMode: 'multi',  review: false },
  { id: 'drinks',   name: 'Drink Tokens',        glyph: 'ig-drink',     color: '#A8541C', cat: 'voucher', dateMode: 'multi',  review: false },
  { id: 'parking',  name: 'Parking Pass',        glyph: 'ig-parking',   color: '#1E5C7E', cat: 'logistics', dateMode: 'multi', review: false },
  { id: 'merch',    name: 'Artist Merch Pack',   glyph: 'ig-tshirt',    color: '#9C2B49', cat: 'merch',   dateMode: 'none',   review: false },
];

/* What is already on Lina's profile (backdrop context only). */
const ASSIGNED = [
  { glyph: 'ig-voucher', color: '#5E6AD2', name: 'Weekend Ticket', qty: 1, meta: 'All days', review: false },
  { glyph: 'ig-meal', color: '#D97706', name: 'Meal Voucher', qty: 2, meta: 'Sat 22 · Sun 23 Jun', review: false },
  { glyph: 'ig-wristband', color: '#8B5CF6', name: 'VIP Wristband', qty: 1, meta: 'All days', review: true },
];

/* ------------------------------------------------------------
   computeAssignmentDelta — single source of truth for the count.
   Returns { units, lines, perDate } where:
     units = total things granted (drives the footer count)
     lines = number of assignment rows that will be created
             (matches the flat assigned-items list)
   ------------------------------------------------------------ */
function computeAssignmentDelta(draft) {
  if (!draft.item) return { units: 0, lines: 0, perDate: {} };
  const { item, qty, dates, perDate, perDateMode } = draft;

  if (item.dateMode === 'none') {
    const u = Math.max(0, qty | 0);
    return { units: u, lines: u > 0 ? 1 : 0, perDate: {} };
  }

  if (item.dateMode === 'single') {
    if (!dates.length) return { units: 0, lines: 0, perDate: {} };
    const u = Math.max(0, qty | 0);
    return { units: u, lines: u > 0 ? 1 : 0, perDate: { [dates[0]]: u } };
  }

  // multi
  if (!dates.length) return { units: 0, lines: 0, perDate: {} };
  if (perDateMode) {
    const pd = {};
    let units = 0, lines = 0;
    dates.forEach((id) => {
      const q = Math.max(0, (perDate[id] | 0));
      pd[id] = q;
      if (q > 0) { units += q; lines += 1; }
    });
    return { units, lines, perDate: pd };
  }
  const per = Math.max(0, qty | 0);
  const pd = {};
  dates.forEach((id) => { pd[id] = per; });
  return { units: per * dates.length, lines: per > 0 ? dates.length : 0, perDate: pd };
}

/* Footer copy — never "Assign 0", review-aware. */
function footerLabel(draft) {
  const { units } = computeAssignmentDelta(draft);
  if (units <= 0) return { text: 'Assign items', disabled: true };
  const noun = units === 1 ? 'item' : 'items';
  if (draft.item && draft.item.review) {
    return { text: `Send ${units} for review`, disabled: false };
  }
  return { text: `Assign ${units} ${noun}`, disabled: false };
}

/* Helper math line for the uniform multi-date state. */
function helperText(draft) {
  const { units } = computeAssignmentDelta(draft);
  const n = draft.dates.length;
  return { per: draft.qty, dates: n, total: units };
}

Object.assign(window, {
  makeDates, CATS, ITEMS, ASSIGNED,
  computeAssignmentDelta, footerLabel, helperText,
});
