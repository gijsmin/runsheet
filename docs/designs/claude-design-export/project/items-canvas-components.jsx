// items-canvas-components.jsx
// Reusable Items-specific primitives, exposed on window for cross-file use.
// Every component root carries data-component / data-variant / data-state so
// the design board doubles as a Storybook spec.

// ───────── Icons ─────────
const II = {
  search:  () => <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="6" cy="6" r="4"/><path d="M9 9l3.5 3.5"/></svg>,
  caret:   () => <svg width="9" height="9" viewBox="0 0 9 9" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M3 1.5L6 4.5L3 7.5"/></svg>,
  chev:    () => <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M3 4l2 2 2-2"/></svg>,
  plus:    () => <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M5.5 2v7M2 5.5h7"/></svg>,
  x:       () => <svg width="9" height="9" viewBox="0 0 9 9" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M1.5 1.5l6 6M7.5 1.5l-6 6"/></svg>,
  check:   () => <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M2 5.5l2.2 2.2L8.2 2.6"/></svg>,
  info:    () => <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="7" cy="7" r="5.2"/><path d="M7 6.2v4M7 4.4v.01" strokeLinecap="round"/></svg>,
  warn:    () => <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M7 1.6L13 12H1L7 1.6z" strokeLinejoin="round"/><path d="M7 6v3M7 10.5v.01" strokeLinecap="round"/></svg>,
  err:     () => <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="7" cy="7" r="5.2"/><path d="M5 5l4 4M9 5l-4 4" strokeLinecap="round"/></svg>,
  ok:      () => <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="7" cy="7" r="5.2"/><path d="M4.5 7l2 2 3-3.5" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  more:    () => <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor"><circle cx="2.5" cy="6" r="1.1"/><circle cx="6" cy="6" r="1.1"/><circle cx="9.5" cy="6" r="1.1"/></svg>,
  back:    () => <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M9 3l-4 4 4 4"/></svg>,
  grip:    () => <svg width="9" height="13" viewBox="0 0 9 13" fill="currentColor"><circle cx="2" cy="2" r="1.05"/><circle cx="7" cy="2" r="1.05"/><circle cx="2" cy="6.5" r="1.05"/><circle cx="7" cy="6.5" r="1.05"/><circle cx="2" cy="11" r="1.05"/><circle cx="7" cy="11" r="1.05"/></svg>,
  archive: () => <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="10" height="2.5" rx="0.6"/><path d="M2.8 5.5v5.7a1 1 0 001 1h6.4a1 1 0 001-1V5.5M5.5 8h3"/></svg>,
  restore: () => <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6.8a4 4 0 104.2-3.6M3 4v3h3"/></svg>,
  dup:     () => <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="4.5" y="4.5" width="7.5" height="7.5" rx="1.2"/><path d="M2.5 9.5h-.5a1 1 0 01-1-1v-6a1 1 0 011-1h6a1 1 0 011 1v.5"/></svg>,
  trash:   () => <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 4h9M5.5 4V2.8h3V4M3.5 4v7.5a1 1 0 001 1h5a1 1 0 001-1V4M6 6.5v4M8 6.5v4"/></svg>,
  edit:    () => <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"><path d="M3 11l.9-3L9.5 2.4 11.6 4.5 6 10.1 3 11z"/></svg>,
  bell:    () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="M4 11V7.5a4 4 0 1 1 8 0V11l1 1.5H3L4 11Z" strokeLinejoin="round"/><path d="M6.5 13.5a1.5 1.5 0 0 0 3 0"/></svg>,
  help:    () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="8" cy="8" r="5.4"/><path d="M6.4 6.4a1.6 1.6 0 1 1 2.4 1.4c-.5.3-.8.6-.8 1.2v.4M8 11.4h.01" strokeLinecap="round"/></svg>,
  bnav_overview: () => <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="3" width="12" height="12" rx="2"/><path d="M3 7h12"/></svg>,
  bnav_items:    () => <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3.5" y="7" width="11" height="8" rx="1.5"/><path d="M6 7V5.5a3 3 0 016 0V7"/></svg>,
  bnav_check:    () => <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="4" width="12" height="10" rx="1.5"/><path d="M6 9l2 2 4-4" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  bnav_settings: () => <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="9" cy="9" r="2.4"/><path d="M9 2v2M9 14v2M2 9h2M14 9h2M4 4l1.5 1.5M12.5 12.5L14 14M4 14l1.5-1.5M12.5 5.5L14 4" strokeLinecap="round"/></svg>,

  // Item glyphs (event-ops)
  wristband: () => <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M2 8a6 4 0 1 0 12 0 6 4 0 1 0-12 0Z"/><rect x="5.5" y="6" width="5" height="4" rx="1" fill="currentColor" stroke="none" opacity="0.16"/><path d="M5.5 6.5v3M10.5 6.5v3" strokeLinecap="round"/></svg>,
  voucher:   () => <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M2 4.5h12v2.2a1.2 1.2 0 0 0 0 2.6V11.5H2V9.3a1.2 1.2 0 0 0 0-2.6V4.5Z" strokeLinejoin="round"/><path d="M6 6v1M6 9v1M9 6v4" strokeLinecap="round"/></svg>,
  parking:   () => <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="2.5" y="2.5" width="11" height="11" rx="2"/><path d="M6.2 11V5h2.6a2 2 0 1 1 0 4H6.2" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  forklift:  () => <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M2 11.5h5.5V4.5h-3l-2.5 3v4Z" strokeLinejoin="round"/><path d="M7.5 11.5H14M10 11.5V4M10 4h2M12 4v4" strokeLinecap="round" strokeLinejoin="round"/><circle cx="4" cy="13" r="1.1"/><circle cx="7" cy="13" r="1.1"/></svg>,
  merch:     () => <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M4 5 6 3h4l2 2 1.5 1.5L12 8v5.5H4V8L2.5 6.5 4 5Z" strokeLinejoin="round"/><path d="M6 3a2 2 0 0 0 4 0"/></svg>,
  press:     () => <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="3" y="2.5" width="10" height="11" rx="1.5"/><circle cx="8" cy="6.5" r="1.6"/><path d="M5 10.5h6M5.5 12h5" strokeLinecap="round"/></svg>,
  drink:     () => <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M4 3h8l-.8 8.5a2 2 0 0 1-2 1.8H6.8a2 2 0 0 1-2-1.8L4 3Z" strokeLinejoin="round"/><path d="M4.4 6h7.2"/></svg>,
  radio:     () => <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="3" y="5" width="7" height="9" rx="1.5"/><path d="M10 7h2.5v5H10M5.5 5V2.5l2 1.2 2-1.2V5" strokeLinejoin="round"/></svg>,
  tshirt:    () => <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M4 5 2.5 6.5 4 8v5.5h8V8l1.5-1.5L12 5l-2-2H6L4 5Z" strokeLinejoin="round"/><path d="M6 3a2 2 0 0 0 4 0"/></svg>,
  key:       () => <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="5.5" cy="10.5" r="2.5"/><path d="m7.3 8.7 5.7-5.7M11 5l1.5 1.5M9.5 6.5 11 8" strokeLinecap="round"/></svg>,
  box:       () => <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="m2.5 5 5.5-2.5L13.5 5l-5.5 2.5L2.5 5Z" strokeLinejoin="round"/><path d="M2.5 5v6L8 13.5 13.5 11V5M8 7.5v6"/></svg>,
  meal:      () => <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 3v6.5a1.5 1.5 0 0 0 3 0V3M5 3v10M11 3c-.8 0-1.5.7-1.5 1.5v3.5h3V13"/></svg>,
  clipboard: () => <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="3.5" y="3" width="9" height="11" rx="1.3"/><path d="M6 2.5h4v2H6z"/><path d="M5.5 7.5h5M5.5 10h4" strokeLinecap="round"/></svg>,

  // Sidebar icons
  sb_overview: () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="2.5" y="2.5" width="11" height="11" rx="2"/><path d="M2.5 6.5h11"/></svg>,
  sb_back:     () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="m9 4-4 4 4 4"/></svg>,
  sb_users:    () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="6" cy="6.5" r="2.4"/><path d="M2 13c.6-2 2.2-3 4-3s3.4 1 4 3" strokeLinecap="round"/><circle cx="11.5" cy="6" r="1.8" strokeWidth="1.3"/><path d="M10 13c.4-1.2 1.4-2 2.6-2 .9 0 1.7.4 2.1 1" strokeWidth="1.3" strokeLinecap="round"/></svg>,
  sb_items:    () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="3" y="6.5" width="10" height="7" rx="1.5"/><path d="M5.5 6.5V5a2.5 2.5 0 0 1 5 0v1.5"/></svg>,
  sb_briefings:() => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M3 3h7l3 3v7a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" strokeLinejoin="round"/><path d="M10 3v3h3M5 9h6M5 11.5h4" strokeLinecap="round"/></svg>,
  sb_templates:() => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="3" y="3" width="10" height="10" rx="1.5"/><path d="M3 6.5h10M6.5 6.5V13"/></svg>,
  sb_checkin:  () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="2.5" y="3.5" width="11" height="9" rx="1.5"/><path d="m5.5 8 2 2 3.5-3.5" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  sb_activity: () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M2 8.5h2.5L6 5l2.5 6.5L10 8h4"/></svg>,
  sb_reports:  () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="M3 13V6M7 13V3.5M11 13V8.5" strokeWidth="1.6"/><path d="M2 13.5h12"/></svg>,
  sb_settings: () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="8" cy="8" r="2"/><path d="M8 1.8v1.6M8 12.6v1.6M3.6 3.6l1.1 1.1M11.3 11.3l1.1 1.1M1.8 8h1.6M12.6 8h1.6M3.6 12.4l1.1-1.1M11.3 4.7l1.1-1.1" strokeLinecap="round"/></svg>,
};

// ───────── Sample data (preserved from Items v4) ─────────
const ITEM_CATEGORIES = [
  { id: 'access',      label: 'Access',       color: '#5347A8' },
  { id: 'operational', label: 'Operational',  color: '#475567' },
  { id: 'credential',  label: 'Credential',   color: '#5347A8' },
  { id: 'vehicle',     label: 'Vehicle',      color: '#1E5C7E' },
  { id: 'food',        label: 'F&B',          color: '#B86E00' },
  { id: 'merch',       label: 'Merch',        color: '#9C2B49' },
  { id: 'custom',      label: 'Custom',       color: '#5A5A60' },
];

const ITEM_COLORS = ['#8B5CF6','#5E6AD2','#1E5C7E','#15824B','#D97706','#C8362D','#9C2B49','#475567','#5347A8','#A8541C','#1A5FBF','#2E7D32'];

const ITEM_ICONS = [
  { key: 'wristband', label: 'Wristband' },
  { key: 'voucher',   label: 'Voucher' },
  { key: 'meal',      label: 'Meal' },
  { key: 'drink',     label: 'Drink' },
  { key: 'parking',   label: 'Parking' },
  { key: 'forklift',  label: 'Forklift' },
  { key: 'radio',     label: 'Radio' },
  { key: 'box',       label: 'Box' },
  { key: 'key',       label: 'Key' },
  { key: 'tshirt',    label: 'Shirt' },
  { key: 'merch',     label: 'Merch' },
  { key: 'press',     label: 'Press' },
  { key: 'clipboard', label: 'Clipboard' },
];

const ITEM_DATES = [
  { id: 'd1', dow: 'FRI', date: '21 Jun' },
  { id: 'd2', dow: 'SAT', date: '22 Jun' },
  { id: 'd3', dow: 'SUN', date: '23 Jun' },
];

const ITEM_GUESTLISTS = [
  { id: 'vip',     name: 'VIP Guests',  count: 64, color: '#8B5CF6' },
  { id: 'press',   name: 'Press',       count: 28, color: '#5347A8' },
  { id: 'crew',    name: 'Crew',        count: 96, color: '#475567' },
  { id: 'artists', name: 'Artists',     count: 42, color: '#9C2B49' },
  { id: 'sponsors',name: 'Sponsors',    count: 18, color: '#1E5C7E' },
];

const ITEMS_DATA = [
  { id:'vip',       name:'VIP credential',        glyph:'wristband', color:'#8B5CF6', cat:'credential',  desc:'Tier-1 wristband for VIP guests with access to backstage and lounges.', assign:'attendees', dateScope:'all', limit:'none', total:0, gl:'selected', glIds:['vip','sponsors'], status:'active', dates:['d1','d2','d3'], perDate:{} },
  { id:'parking',   name:'Parking pass',          glyph:'parking',   color:'#1E5C7E', cat:'vehicle',     desc:'On-site parking pass for guests and partner vehicles.',                  assign:'both',      dateScope:'all', limit:'total', total:120, gl:'all', glIds:[], status:'active', dates:['d1','d2','d3'], perDate:{} },
  { id:'meal',      name:'Meal voucher',          glyph:'meal',      color:'#B86E00', cat:'food',        desc:'Daily meal voucher redeemable at any festival kitchen.',                  assign:'attendees', dateScope:'selected', limit:'per', total:0, gl:'all', glIds:[], status:'active', dates:['d1','d2','d3'], perDate:{d1:60,d2:60,d3:40} },
  { id:'artist',    name:'Artist wristband',      glyph:'wristband', color:'#9C2B49', cat:'credential',  desc:'Performer-only wristband — backstage, dressing rooms, stage access.',     assign:'attendees', dateScope:'all', limit:'total', total:60, gl:'selected', glIds:['artists'], status:'active', dates:['d1','d2','d3'], perDate:{} },
  { id:'crew',      name:'Crew access',           glyph:'key',       color:'#475567', cat:'access',      desc:'All-areas crew credential with site, production and back-of-house access.', assign:'attendees', dateScope:'all', limit:'none', total:0, gl:'selected', glIds:['crew'], status:'active', dates:['d1','d2','d3'], perDate:{} },
  { id:'guestpark', name:'Guest parking',         glyph:'parking',   color:'#5E6AD2', cat:'vehicle',     desc:'Limited parking allocation for ticket-holder guests.',                    assign:'attendees', dateScope:'all', limit:'total', total:40, gl:'selected', glIds:['vip','sponsors'], status:'active', dates:['d1','d2','d3'], perDate:{} },
  { id:'catering',  name:'Catering token',        glyph:'voucher',   color:'#D97706', cat:'food',        desc:'Crew & artist catering token — sit-down meals at the production tent.',   assign:'both',      dateScope:'selected', limit:'per', total:0, gl:'all', glIds:[], status:'active', dates:['d1','d2','d3'], perDate:{d1:120,d2:140,d3:80} },
  { id:'radio',     name:'Two-way radio',         glyph:'radio',     color:'#475567', cat:'operational', desc:'Operational radio for crew & security. Tracked as resource only.',       assign:'operational', dateScope:'all', limit:'total', total:24, gl:'all', glIds:[], status:'active', dates:['d1','d2','d3'], perDate:{} },
  { id:'earlybird', name:'Early-bird drink voucher', glyph:'voucher', color:'#8A8A8A', cat:'food',       desc:'Retired pre-sale promo voucher.',                                          assign:'attendees', dateScope:'all', limit:'total', total:50, gl:'all', glIds:[], status:'archived', dates:['d1','d2','d3'], perDate:{} },
];

const byItemId = (id) => ITEMS_DATA.find(i => i.id === id);
const catOf = (id) => ITEM_CATEGORIES.find(c => c.id === id) || ITEM_CATEGORIES[6];

const assignSummary = (it) => {
  if (it.assign === 'attendees') return 'Attendees';
  if (it.assign === 'orders') return 'Orders';
  if (it.assign === 'both') return 'Attendees + Orders';
  return 'Operational';
};
const limitSummary = (it) => {
  if (it.limit === 'none') return 'Unlimited';
  if (it.limit === 'total') return `${it.total} total`;
  if (it.limit === 'per') {
    const tot = Object.values(it.perDate || {}).reduce((a,b)=>a+(+b||0),0);
    return `${tot} per-date`;
  }
  return '';
};
const dateSummary = (it) => it.dateScope === 'all' ? 'All dates' : `${it.dates.length} dates`;

// ───────── ItemIconPreview ─────────
const ItemIconPreview = ({ glyph = 'box', color = '#5E6AD2', size = 'md', state }) => {
  const G = II[glyph] || II.box;
  const cls = size === 'lg' ? 'it-ico lg' : 'it-ico';
  return (
    <span className={cls} style={{ '--it-color': color }}
      data-component="ItemIconPreview" data-variant={glyph} data-state={state}>
      <G/>
    </span>
  );
};

// ───────── ItemStatusBadge ─────────
const STATUS_LABELS = {
  active: 'Active', archived: 'Archived', draft: 'Draft',
  disabled: 'Disabled', operational: 'Operational', access: 'Access', hidden: 'Hidden',
};
const ItemStatusBadge = ({ status = 'active', label }) => (
  <span className={`it-sbadge ${status}`} data-component="ItemStatusBadge" data-variant={status}>
    <i className="sw"/>{label ?? STATUS_LABELS[status]}
  </span>
);

// ───────── ItemCategoryBadge ─────────
const CAT_LABELS = {
  access:'Access', operational:'Operational', credential:'Credential',
  vehicle:'Vehicle', food:'F&B', merch:'Merch', custom:'Custom',
};
const ItemCategoryBadge = ({ category = 'access', label }) => (
  <span className={`it-catpill ${category}`} data-component="ItemCategoryBadge" data-variant={category}>
    {label ?? CAT_LABELS[category]}
  </span>
);

// ───────── ItemColorSwatch ─────────
const ItemColorSwatch = ({ color = '#5E6AD2', selected, focused, disabled, state }) => {
  const cls = ['it-color-sw'];
  if (selected) cls.push('selected');
  if (focused) cls.push('focused');
  if (disabled) cls.push('disabled');
  return (
    <span className={cls.join(' ')} style={{ background: color }}
      data-component="ItemColorSwatch" data-variant={selected ? 'Selected' : 'Default'} data-state={state}>
      <span className="check"><II.check/></span>
    </span>
  );
};

// ───────── ItemRow ─────────
const ItemRow = ({ it, selected, hover, focused, active, archived, draft, mobile, state, variant, withRules, withLimits }) => {
  const c = catOf(it.cat);
  const cls = ['it-row'];
  if (selected) cls.push('active');
  if (hover) cls.push('hover');
  if (focused) cls.push('focused');
  if (archived || it.status === 'archived') cls.push('archived');
  if (draft || it.status === 'draft') cls.push('draft');

  const meta = [];
  meta.push(<ItemCategoryBadge key="c" category={it.cat}/>);
  meta.push(<span key="a">{assignSummary(it)}</span>);
  if (withLimits || it.limit !== 'none') meta.push(<span key="l">{limitSummary(it)}</span>);
  if (withRules) meta.push(<span key="r">Targeted</span>);

  if (mobile) {
    return (
      <div className={cls.join(' ')} style={{ '--it-color': it.color, gridTemplateColumns: '36px minmax(0,1fr) auto', minHeight: 64 }}
        data-component="ItemRow" data-variant={variant || 'Mobile'} data-state={state}>
        <ItemIconPreview glyph={it.glyph} color={it.color} size="lg"/>
        <div className="it-body">
          <div className="it-line1">
            <span className="it-name">{it.name}</span>
          </div>
          <div className="it-meta-line" style={{ display:'flex', alignItems:'center', gap:6, flexWrap:'wrap' }}>
            <ItemCategoryBadge category={it.cat}/>
            <span>{assignSummary(it)} · {limitSummary(it)}</span>
          </div>
        </div>
        <ItemStatusBadge status={archived || it.status === 'archived' ? 'archived' : 'active'}/>
      </div>
    );
  }

  return (
    <div className={cls.join(' ')} style={{ '--it-color': it.color }}
      data-component="ItemRow" data-variant={variant || (selected ? 'Selected' : 'Default')} data-state={state}>
      <span className="it-drag"><II.grip/></span>
      <ItemIconPreview glyph={it.glyph} color={it.color}/>
      <div className="it-body">
        <div className="it-line1">
          <span className="it-name">{it.name}</span>
        </div>
        <div className="it-meta-line">
          {meta.map((m, i) => (
            <React.Fragment key={i}>
              {i > 0 && <span style={{ color: 'var(--text-quiet)', margin: '0 4px' }}>·</span>}
              {m}
            </React.Fragment>
          ))}
        </div>
      </div>
      <ItemStatusBadge status={archived || it.status === 'archived' ? 'archived' : (draft || it.status === 'draft' ? 'draft' : 'active')}/>
      <div className="it-row-actions">
        <button className="row-act-btn" aria-label="Row actions"><II.more/></button>
      </div>
    </div>
  );
};

// ───────── ItemsListHeader ─────────
const ItemsListHeader = ({ variant = 'Default', count = 8, archivedCount = 1, withCreate }) => (
  <div className="ptop" data-component="ItemsListHeader" data-variant={variant} style={{ minHeight: 42 }}>
    <div className="crumbs">
      <span className="crumb active">Items</span>
      {variant !== 'CompactMobile' && <span style={{ fontSize:11.5, color:'var(--text-muted)', marginLeft:6 }}>{count} active · {archivedCount} archived</span>}
    </div>
    <div className="grow"/>
    {withCreate && (
      <button className="btn primary sm" data-component="CreateAction">
        <II.plus/>New item
      </button>
    )}
  </div>
);

// ───────── ItemsSearchAndTabs ─────────
const ItemsSearchAndTabs = ({ variant = 'ActiveTab', searchValue = '', searchFocused, activeTab = 'active', counts, mobile, state }) => {
  const tabs = [
    { id: 'active',   label: 'Active',   ct: counts?.active   ?? 8 },
    { id: 'archived', label: 'Archived', ct: counts?.archived ?? 1 },
    { id: 'all',      label: 'All',      ct: counts?.all      ?? 9 },
  ];
  const at = activeTab;
  return (
    <div className="it-listtoolbar" data-component="ItemsSearchAndTabs" data-variant={variant} data-state={state} style={mobile ? { flexDirection:'column', alignItems:'stretch' } : {}}>
      <div className="it-search">
        <span className="ic-l"><II.search/></span>
        <input className={searchFocused ? 'focused' : ''} value={searchValue} placeholder="Search items…" readOnly/>
        {searchValue && <span className="ic-r"><button className="icon-btn" style={{ width: 18, height: 18 }}><II.x/></button></span>}
      </div>
      <div className="it-seg">
        {tabs.map(t => (
          <button key={t.id} className={at === t.id ? 'on' : ''}>
            {t.label}<span className="ct">{t.ct}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

// ───────── ItemsEmptyState ─────────
const ItemsEmptyState = ({ variant = 'NoItemsYet', onCreate }) => {
  const cfg = {
    NoItemsYet:       { ttl: 'No items yet',                sub: 'Items are event resources you can assign — credentials, vouchers, parking, equipment.', cta: 'Create your first item' },
    NoSearchResults:  { ttl: 'No items match your search',  sub: 'Try a different query, or clear filters to see all items.',                                  cta: 'Clear search' },
    NoArchivedItems:  { ttl: 'No archived items',           sub: 'Items you archive will appear here. You can restore them anytime.',                          cta: null },
    NoActiveItems:    { ttl: 'No active items',             sub: 'All your items are archived. Restore one, or create a new item to get started.',            cta: 'Create new item' },
  }[variant];
  return (
    <div className="it-empty" data-component="ItemsEmptyState" data-variant={variant}>
      <span className="ic-wrap"><II.box/></span>
      <div className="ttl">{cfg.ttl}</div>
      <div className="sub">{cfg.sub}</div>
      {cfg.cta && (
        <div className="acts">
          <button className="btn primary sm"><II.plus/>{cfg.cta}</button>
        </div>
      )}
    </div>
  );
};

// ───────── ItemsListPanel ─────────
const ItemsListPanel = ({ variant = 'WithItems', items, search = '', activeTab = 'active', selected, headerCount }) => {
  const display = items ?? ITEMS_DATA;
  const isEmpty = variant === 'Empty';
  const isLoading = variant === 'Loading';
  const showArchHeader = activeTab === 'all' || activeTab === 'archived';

  return (
    <div data-component="ItemsListPanel" data-variant={variant}>
      <ItemsSearchAndTabs activeTab={activeTab} searchValue={search} searchFocused={variant === 'Searching'} counts={headerCount}/>
      {isEmpty ? (
        <ItemsEmptyState variant="NoItemsYet"/>
      ) : isLoading ? (
        <ItemsSkeletonList rows={6}/>
      ) : (
        <div className="it-list">
          {display.filter(i => activeTab !== 'archived' ? i.status !== 'archived' : true).filter(i => activeTab !== 'active' ? true : i.status !== 'archived').map(it => (
            <ItemRow key={it.id} it={it} selected={selected === it.id} archived={it.status === 'archived'}/>
          ))}
          {showArchHeader && display.some(i => i.status === 'archived') && (
            <>
              <div className="it-arch-h">Archived</div>
              {display.filter(i => i.status === 'archived').map(it => (
                <ItemRow key={it.id} it={it} archived/>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
};

// ───────── ItemsSkeletonList ─────────
const ItemsSkeletonList = ({ rows = 6 }) => (
  <div data-component="ItemsSkeletonState" data-variant="ListLoading">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="it-sk-row">
        <span/>
        <span className="it-sk" style={{ width: 30, height: 30, borderRadius: 7 }}/>
        <div>
          <div className="it-sk" style={{ width: '60%', marginBottom: 6 }}/>
          <div className="it-sk" style={{ width: '40%', height: 10 }}/>
        </div>
        <div className="it-sk" style={{ width: 60, height: 16, borderRadius: 999 }}/>
        <span/>
      </div>
    ))}
  </div>
);

// ───────── ItemEditorHeader ─────────
const ItemEditorHeader = ({ it, variant = 'ExistingItem', state, isNew, isDirty, isArchived, mobile, onBack }) => {
  const c = catOf(it?.cat || 'access');
  const name = isNew ? 'New item' : (it?.name ?? 'Untitled');
  return (
    <div className="it-edit-head" data-component="ItemEditorHeader" data-variant={variant} data-state={state}>
      {mobile && <button className="row-act-btn" style={{ width:32, height:32 }} onClick={onBack}><II.back/></button>}
      {it && <ItemIconPreview glyph={it.glyph} color={it.color} size="lg"/>}
      <div className="meta">
        <div className="nm">
          {name}
          {isNew && <span className="draft-pill">· Draft</span>}
          {!isNew && !isArchived && <ItemStatusBadge status="active"/>}
          {isArchived && <ItemStatusBadge status="archived"/>}
        </div>
        {!isNew && it && (
          <div className="sub">
            <ItemCategoryBadge category={it.cat}/>
            <span className="dot">·</span>
            <span>{assignSummary(it)}</span>
            <span className="dot">·</span>
            <span>{dateSummary(it)}</span>
            <span className="dot">·</span>
            <span>{limitSummary(it)}</span>
          </div>
        )}
        {isNew && <div className="sub">Fill in the details, then save to start assigning.</div>}
      </div>
      <div className="actions">
        {!isNew && <button className="row-act-btn" style={{ width:28, height:28 }} aria-label="Item actions"><II.more/></button>}
      </div>
    </div>
  );
};

// ───────── ItemEditorTabs ─────────
const ItemEditorTabs = ({ variant = 'DetailsActive', active = 'details', detailsHasError, rulesHasError, mobile, state }) => (
  <div className="it-tabs" data-component="ItemEditorTabs" data-variant={variant} data-state={state}>
    <button className={`it-tab ${active === 'details' ? 'on' : ''}`}>
      Details {detailsHasError && <span className="vdot"/>}
    </button>
    <button className={`it-tab ${active === 'rules' ? 'on' : ''}`}>
      Rules {rulesHasError && <span className="vdot"/>}
    </button>
  </div>
);

// ───────── ItemValidationMessage ─────────
const ItemValidationMessage = ({ variant = 'Required', tone = 'error', children }) => {
  const Cls = tone === 'warning' ? 'fwarn' : tone === 'success' ? 'fsuccess' : 'ferror';
  const Ic = tone === 'warning' ? II.warn : tone === 'success' ? II.ok : II.err;
  return (
    <span className={Cls} data-component="ItemValidationMessage" data-variant={variant} data-state={tone}>
      <Ic/>
      {children}
    </span>
  );
};

// ───────── ItemDetailsForm ─────────
const ItemDetailsForm = ({ variant = 'Complete', it, mobile, errors = {} }) => {
  const empty = variant === 'Empty';
  const v = empty ? { name:'', cat:'', color:'', glyph:'', desc:'' } : (it || ITEMS_DATA[0]);
  const isReadOnly = variant === 'ReadOnly';

  return (
    <div className="it-section" data-component="ItemDetailsForm" data-variant={variant}>
      <div className={mobile ? 'it-form-grid' : 'it-form-grid'} style={mobile ? { gridTemplateColumns: '1fr' } : {}}>
        <div className="it-field full">
          <label className="flab">Name <span className="req">*</span></label>
          <input className={`it-input ${errors.name ? 'error' : ''} ${variant === 'Unsaved' ? '' : ''}`}
            value={v.name} placeholder="e.g. VIP credential" disabled={isReadOnly} readOnly/>
          {errors.name ? <ItemValidationMessage variant="Required">Name is required</ItemValidationMessage>
            : <div className="fhelp">Short, descriptive. Shown on assignment, check-in, and reports.</div>}
        </div>
        <div className="it-field">
          <label className="flab">Category</label>
          <button className="it-select" disabled={isReadOnly}>
            <span className="val">
              {v.cat ? <><ItemCategoryBadge category={v.cat}/></> : <span style={{ color:'var(--text-quiet)' }}>Choose a category…</span>}
            </span>
            <span className="ch"><II.chev/></span>
          </button>
        </div>
        <div className="it-field">
          <label className="flab">Color</label>
          <div className="it-colorpick">
            {ITEM_COLORS.slice(0,10).map(c => (
              <ItemColorSwatch key={c} color={c} selected={c.toLowerCase() === (v.color||'').toLowerCase()}/>
            ))}
          </div>
        </div>
        <div className="it-field full">
          <label className="flab">Icon</label>
          <div className={mobile ? 'it-iconpick mobile' : 'it-iconpick'}>
            {ITEM_ICONS.slice(0, mobile ? 8 : 12).map(ic => (
              <button key={ic.key} className={`it-icon-sw ${ic.key === v.glyph ? 'selected' : ''}`} aria-label={ic.label}>
                {React.createElement(II[ic.key] || II.box)}
              </button>
            ))}
            <button className="it-icon-more">More…</button>
          </div>
        </div>
        <div className="it-field full">
          <label className="flab">Description</label>
          <textarea className="it-textarea" rows={3} value={v.desc || ''} placeholder="Short description for your team…" disabled={isReadOnly} readOnly/>
          <div className="fhelp">Visible to staff in check-in and assignment views.</div>
        </div>
      </div>
    </div>
  );
};

// ───────── Rules sub-sections ─────────
const ItemAssignmentRulesSection = ({ variant = 'Anyone', it, state }) => {
  const assign = it?.assign || (variant === 'Anyone' ? 'attendees' : variant === 'RequiresApproval' ? 'attendees' : 'attendees');
  const att = assign === 'attendees' || assign === 'both';
  const partner = assign === 'orders' || assign === 'both';
  const derived = !att && !partner ? { op: true, text: 'Operational resource only' }
    : att && partner ? { op: false, text: 'Attendees + Partner orders' }
    : att ? { op: false, text: 'Attendees only' } : { op: false, text: 'Partner orders only' };
  return (
    <div data-component="ItemAssignmentRulesSection" data-variant={variant} data-state={state}>
      <div className={`it-ck-row ${att ? 'on' : ''}`}>
        <span className="box"><II.check/></span>
        <div className="body">
          <div className="lab">Attendees</div>
          <div className="h">Assign this item to individual attendees on a guestlist.</div>
        </div>
      </div>
      <div className={`it-ck-row ${partner ? 'on' : ''}`}>
        <span className="box"><II.check/></span>
        <div className="body">
          <div className="lab">Partner orders</div>
          <div className="h">Make this item available on partner orders (production, suppliers, vendors).</div>
        </div>
      </div>
      <div className={`it-derived ${derived.op ? 'op' : ''}`}>
        <span className="lab">Derived</span>
        <strong>{derived.text}</strong>
      </div>
      {variant === 'RequiresApproval' && (
        <div className="it-muted-note">
          <II.info/>
          <span><b>Approval required</b> · Assignments are queued for review before being issued.</span>
        </div>
      )}
      {variant === 'HiddenFromPublicForm' && (
        <div className="it-muted-note">
          <II.info/>
          <span><b>Hidden from public form</b> · Attendees can't request this item; only staff can assign it.</span>
        </div>
      )}
    </div>
  );
};

const ItemAvailabilitySection = ({ variant = 'AllDates', it, state }) => {
  const scope = variant === 'AllDates' ? 'all' : 'selected';
  const dates = variant === 'EventDayOnly' ? ['d2'] :
                variant === 'DateRange' ? ['d1','d2'] :
                variant === 'SpecificDates' ? ['d1','d3'] :
                (it?.dates || ['d1','d2','d3']);
  return (
    <div data-component="ItemAvailabilitySection" data-variant={variant} data-state={state}>
      <div className="it-section-h">
        <div>
          <div className="t">When is this item available?</div>
          <p className="help">Use selected dates for items that only apply on specific days.</p>
        </div>
        <div className="right">
          <div className="it-seg-lg">
            <button className={scope === 'all' ? 'on' : ''}>All dates</button>
            <button className={scope === 'selected' ? 'on' : ''}>Selected dates</button>
          </div>
        </div>
      </div>
      {scope === 'selected' ? (
        <div className="it-date-chips">
          {ITEM_DATES.map(d => (
            <span key={d.id} className={`it-date-chip ${dates.includes(d.id) ? 'on' : ''}`}>
              <span className="ck"><II.check/></span>
              <span className="dow">{d.dow}</span>
              <span>{d.date}</span>
            </span>
          ))}
        </div>
      ) : (
        <div className="it-muted-note">
          <II.info/>
          <span>This item is available on all event dates (Fri 21 – Sun 23 Jun).</span>
        </div>
      )}
      {variant === 'Error' && <div style={{ marginTop: 8 }}><ItemValidationMessage variant="InvalidDateRange">Select at least one date.</ItemValidationMessage></div>}
    </div>
  );
};

const ItemLimitsSection = ({ variant = 'NoLimit', it, state }) => {
  const mode = variant === 'NoLimit' ? 'none' : variant === 'PerAttendeeLimit' ? 'per' : variant === 'SoldOutOrMaxed' ? 'total' : 'total';
  const used = variant === 'SoldOutOrMaxed';
  return (
    <div data-component="ItemLimitsSection" data-variant={variant} data-state={state}>
      <div className="it-section-h">
        <div>
          <div className="t">Limits</div>
          <p className="help">Cap how many of this item can be assigned across the event or per day.</p>
        </div>
        <div className="right">
          <div className="it-seg-lg">
            <button className={mode === 'none' ? 'on' : ''}>Unlimited</button>
            <button className={mode === 'total' ? 'on' : ''}>Total limit</button>
            <button className={mode === 'per' ? 'on' : ''}>Per-date</button>
          </div>
        </div>
      </div>
      {mode === 'none' && (
        <div className="it-muted-note">
          <II.info/>
          <span>This item has no capacity limit. Anyone in scope can be assigned one.</span>
        </div>
      )}
      {mode === 'total' && (
        <div className="it-total-row">
          <div className="ti-wrap"><input value={used ? 120 : (it?.total ?? 120)} readOnly/><span className="suf">across event</span></div>
          <span className="helper">{used ? <span style={{ color: 'var(--warn)' }}>120 / 120 assigned · sold out</span> : 'Maximum across the entire event.'}</span>
        </div>
      )}
      {mode === 'per' && (
        <div className="it-pd-table">
          <div className="it-pd-head"><span>Date</span><span style={{ textAlign:'right' }}>Limit</span></div>
          {ITEM_DATES.map(d => (
            <div key={d.id} className="it-pd-row">
              <span className="lab"><span className="dow">{d.dow}</span> {d.date}</span>
              <input className="num-input" value={(it?.perDate?.[d.id]) ?? (d.id === 'd3' ? 40 : 60)} readOnly/>
            </div>
          ))}
          <div className="it-pd-foot">
            <span>Daily limits across {ITEM_DATES.length} dates</span>
            <span style={{ marginLeft:'auto' }}>Total capacity <span className="total">{
              Object.values(it?.perDate || { d1: 60, d2: 60, d3: 40 }).reduce((a,b)=>a+(+b||0),0)
            }</span></span>
          </div>
        </div>
      )}
      {variant === 'Error' && <div style={{ marginTop: 10 }}><ItemValidationMessage variant="InvalidLimit">Limit must be a positive number.</ItemValidationMessage></div>}
    </div>
  );
};

const ItemVisibilitySection = ({ variant = 'VisibleToStaff', state }) => {
  const options = [
    { id: 'staff',    title: 'Staff only',         h: 'Internal items shown to event staff and admins.',        v: 'VisibleToStaff' },
    { id: 'attendees',title: 'Visible to attendees', h: 'Shown to attendees on their order page and self-serve forms.', v: 'VisibleToAttendees' },
    { id: 'checkin',  title: 'Check-in only',      h: 'Hidden from assignment, only used at check-in to issue.', v: 'CheckInOnly' },
    { id: 'assign',   title: 'Assignment only',    h: 'Used in assignment flows; not surfaced at check-in.',    v: 'AssignmentOnly' },
    { id: 'hidden',   title: 'Hidden',             h: 'Hidden everywhere except admin search.',                 v: 'Hidden' },
  ];
  const active = options.find(o => o.v === variant)?.id || 'staff';
  return (
    <div className="it-vis-row" data-component="ItemVisibilitySection" data-variant={variant} data-state={state}>
      {options.map(o => (
        <div key={o.id} className={`it-vis-opt ${o.id === active ? 'on' : ''}`}>
          <span className="radio"/>
          <div className="body">
            <div className="lab">{o.title}</div>
            <div className="h">{o.h}</div>
          </div>
        </div>
      ))}
    </div>
  );
};

const ItemGuestlistTargeting = ({ variant = 'AllGuestlists', it, state }) => {
  const scope = variant === 'AllGuestlists' ? 'all' : 'selected';
  const selected = it?.glIds || ['vip','sponsors'];
  return (
    <div data-variant={variant} data-state={state}>
      <div className="it-section-h">
        <div>
          <div className="t">Guestlist targeting</div>
          <p className="help">Limit which guestlists this item can be assigned to.</p>
        </div>
        <div className="right">
          <div className="it-seg-lg">
            <button className={scope === 'all' ? 'on' : ''}>All guestlists</button>
            <button className={scope === 'selected' ? 'on' : ''}>Selected</button>
          </div>
        </div>
      </div>
      {scope === 'selected' ? (
        <div className="it-gl-picker">
          {ITEM_GUESTLISTS.map(g => (
            <div key={g.id} className={`it-gl-row ${selected.includes(g.id) ? 'on' : ''}`} style={{ '--gl-c': g.color }}>
              <span className="ck"><II.check/></span>
              <span className="dot"/>
              <span className="nm">{g.name}</span>
              <span className="cnt">{g.count}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="it-muted-note">
          <II.info/>
          <span>This item can be assigned to attendees on any guestlist.</span>
        </div>
      )}
    </div>
  );
};

// ───────── ItemRulesForm ─────────
const ItemRulesForm = ({ variant = 'Default', it, mobile, errors = {} }) => {
  const item = it || ITEMS_DATA[0];
  return (
    <div data-component="ItemRulesForm" data-variant={variant}>
      <div className="it-section">
        <div className="it-section-h">
          <div>
            <div className="t">Where can this item be assigned?</div>
            <p className="help">If neither option is selected, this item is tracked as an operational resource only.</p>
          </div>
        </div>
        <ItemAssignmentRulesSection variant={variant === 'WithAssignmentRules' ? 'RequiresApproval' : 'Anyone'} it={item}/>
      </div>
      <div className="it-section">
        <ItemAvailabilitySection variant={variant === 'WithDateRules' ? 'SpecificDates' : (item.dateScope === 'all' ? 'AllDates' : 'SpecificDates')} it={item}/>
      </div>
      <div className="it-section">
        <ItemLimitsSection variant={variant === 'WithLimits' ? 'LimitedQuantity' : (item.limit === 'per' ? 'PerAttendeeLimit' : item.limit === 'total' ? 'LimitedQuantity' : 'NoLimit')} it={item}/>
      </div>
      <div className="it-section">
        <ItemGuestlistTargeting variant={item.gl === 'all' ? 'AllGuestlists' : 'SpecificGuestlists'} it={item}/>
      </div>
      {variant === 'WithVisibilityRules' && (
        <div className="it-section">
          <div className="it-section-h">
            <div>
              <div className="t">Visibility</div>
              <p className="help">Where this item shows up across the product.</p>
            </div>
          </div>
          <ItemVisibilitySection variant="VisibleToStaff"/>
        </div>
      )}
      {variant === 'WithErrors' && (
        <div className="it-section">
          <div className="it-section-h">
            <div><div className="t">Limits</div></div>
          </div>
          <ItemLimitsSection variant="Error" it={item}/>
        </div>
      )}
    </div>
  );
};

// ───────── ItemActionBar ─────────
const ItemActionBar = ({ variant = 'SaveDisabled', isNew, isDirty, isArchived, mobile, state }) => {
  const isCreate = isNew || variant === 'CreateDisabled' || variant === 'CreateEnabled';
  const enabled = variant === 'CreateEnabled' || variant === 'SaveEnabled' || variant === 'UnsavedChanges' || isDirty;
  const helperText =
    variant === 'UnsavedChanges' || isDirty ? 'Unsaved changes' :
    variant === 'Archived' ? 'This item is archived' :
    'No unsaved changes';

  if (mobile) {
    return (
      <div className="m-actbar-sticky" data-component="ItemActionBar" data-variant={variant + 'Mobile'} data-state={state}>
        <button className="btn ghost">Cancel</button>
        <button className={`btn primary ${enabled ? '' : 'disabled'}`}>{isCreate ? 'Create item' : 'Save changes'}</button>
      </div>
    );
  }
  return (
    <div className="it-actbar" data-component="ItemActionBar" data-variant={variant} data-state={state}>
      <div className="left">
        {isArchived || variant === 'Archived' ? (
          <button className="btn sm"><II.restore/>Restore item</button>
        ) : !isCreate ? (
          <button className="archive-link"><II.archive/>Archive item</button>
        ) : null}
      </div>
      <span className={`helper ${enabled ? 'dirty' : ''}`}>{helperText}</span>
      <div className="right">
        <button className={`btn ghost ${enabled ? '' : 'disabled'}`}>Cancel</button>
        <button className={`btn primary ${enabled ? '' : 'disabled'}`}>
          {isCreate ? 'Create item' : 'Save changes'}
        </button>
      </div>
    </div>
  );
};

// ───────── ItemMoreActionsMenu ─────────
const ItemMoreActionsMenu = ({ variant = 'EditActions', it, state }) => {
  const items = {
    Default:        [{ ic: II.edit, l: 'Edit details' }, { ic: II.dup, l: 'Duplicate' }, { sep: true }, { ic: II.archive, l: 'Archive', danger: true }],
    EditActions:    [{ ic: II.edit, l: 'Edit details' }, { ic: II.dup, l: 'Duplicate' }, { sep: true }, { ic: II.archive, l: 'Archive', danger: true }, { ic: II.trash, l: 'Delete', danger: true }],
    ArchiveAction:  [{ ic: II.archive, l: 'Archive item', danger: true }],
    RestoreAction:  [{ ic: II.restore, l: 'Restore item' }, { sep: true }, { ic: II.trash, l: 'Delete permanently', danger: true }],
    DeleteAction:   [{ ic: II.trash, l: 'Delete item', danger: true }],
    DisabledActions:[{ ic: II.edit, l: 'Edit details' }, { ic: II.dup, l: 'Duplicate', disabled: true }, { sep: true }, { ic: II.archive, l: 'Archive', disabled: true }],
  }[variant];
  return (
    <div className="it-menu" data-component="ItemMoreActionsMenu" data-variant={variant} data-state={state}>
      {items.map((mi, i) => mi.sep
        ? <span key={i} className="it-mi-sep"/>
        : <span key={i} className={`it-mi ${mi.danger ? 'danger' : ''} ${mi.disabled ? 'disabled' : ''}`}>
            <span className="ic">{React.createElement(mi.ic)}</span>{mi.l}
          </span>
      )}
    </div>
  );
};

// ───────── ItemArchiveState ─────────
const ItemArchiveState = ({ it, variant = 'Default' }) => (
  <div data-component="ItemArchiveState" data-variant={variant} style={{
    display:'flex', alignItems:'center', gap: 10, padding: '10px 12px',
    background:'var(--panel-bg-2)', border: '1px dashed var(--border-3)', borderRadius: 8, color:'var(--text-muted)', fontSize: 12
  }}>
    <II.archive/>
    <div style={{ flex: 1 }}>
      <div style={{ color:'var(--text-primary)', fontWeight: 500 }}>{(it?.name) || 'Item'} is archived</div>
      <div style={{ fontSize: 11.5 }}>Archived {it?.archivedAt || 'Jun 4, 2026'} · Existing assignments are preserved. Hidden from new assignments.</div>
    </div>
    <button className="btn xs"><II.restore/>Restore</button>
  </div>
);

// ───────── EventSidebar (shared shell — for context only; not exported as item-specific) ─────────
const EventSidebar = ({ variant = 'SettingsItemsActive', collapsed }) => (
  <aside className={`sb ${collapsed ? 'collapsed' : ''}`}>
    <div className="sb-event" title="Summer Warehouse Festival">
      <span className="ws-mark">SW</span>
      <span className="sb-event-name">Summer Warehouse Festival</span>
      <span className="sb-event-chev"><II.chev/></span>
    </div>
    <div className="sb-section" style={{ marginTop: 4 }}>
      <div className="sb-link"><span className="ic"><II.sb_back/></span><span className="label">Events</span></div>
      <div className="sb-link"><span className="ic"><II.sb_overview/></span><span className="label">Overview</span></div>
      <div className="sb-link"><span className="ic"><II.sb_users/></span><span className="label">Attendees</span><span className="badge">412</span></div>
    </div>
    <div className="sb-section">
      <div className="sb-section-h">Resources</div>
      <div className="sb-link"><span className="ic"><II.sb_items/></span><span className="label">Items</span></div>
      <div className="sb-link"><span className="ic"><II.sb_briefings/></span><span className="label">Briefings</span></div>
      <div className="sb-link"><span className="ic"><II.sb_templates/></span><span className="label">Templates</span></div>
    </div>
    <div className="sb-section">
      <div className="sb-section-h">Operations</div>
      <div className="sb-link"><span className="ic"><II.sb_checkin/></span><span className="label">Check-in</span></div>
      <div className="sb-link"><span className="ic"><II.sb_activity/></span><span className="label">Activity</span></div>
    </div>
    <div className="sb-section">
      <div className="sb-section-h">Manage</div>
      <div className="sb-link"><span className="ic"><II.sb_reports/></span><span className="label">Reports</span></div>
      <div className="sb-link open" aria-expanded><span className="ic"><II.sb_settings/></span><span className="label">Settings</span><span className="chev"><II.caret/></span></div>
      <div className="sb-sublist">
        <div className="sb-link"><span className="label">General</span></div>
        <div className="sb-link"><span className="label">Guestlists</span><span className="badge">4</span></div>
        <div className="sb-link active"><span className="label">Items</span><span className="badge">8</span></div>
        <div className="sb-link"><span className="label">Members</span><span className="badge">3</span></div>
        <div className="sb-link"><span className="label">Roles &amp; permissions</span></div>
        <div className="sb-link"><span className="label">Danger zone</span></div>
      </div>
    </div>
    <div className="sb-spacer"/>
    <div className="sb-foot">
      <span className="av">SV</span>
      <span className="nm">Sophie de Vries</span>
    </div>
  </aside>
);

// ───────── PanelTopbar ─────────
const PanelTopbar = ({ crumbs = [], count, right }) => (
  <div className="ptop">
    <div className="crumbs">
      {crumbs.map((c, i) => (
        <React.Fragment key={i}>
          {i > 0 && <span className="crumb-sep"><II.caret/></span>}
          <span className={`crumb ${c.active ? 'active' : ''}`}>{c.label}</span>
        </React.Fragment>
      ))}
      {typeof count === 'number' && <span className="crumb-count">{count}</span>}
    </div>
    <div className="grow"/>
    {right}
  </div>
);

// expose everything for the frame files
Object.assign(window, {
  II, ITEM_CATEGORIES, ITEM_COLORS, ITEM_ICONS, ITEM_DATES, ITEM_GUESTLISTS, ITEMS_DATA,
  byItemId, catOf, assignSummary, limitSummary, dateSummary,
  ItemIconPreview, ItemStatusBadge, ItemCategoryBadge, ItemColorSwatch,
  ItemRow, ItemsListHeader, ItemsSearchAndTabs, ItemsEmptyState, ItemsListPanel, ItemsSkeletonList,
  ItemEditorHeader, ItemEditorTabs, ItemValidationMessage,
  ItemDetailsForm, ItemRulesForm,
  ItemAssignmentRulesSection, ItemAvailabilitySection, ItemLimitsSection,
  ItemVisibilitySection, ItemGuestlistTargeting,
  ItemActionBar, ItemMoreActionsMenu, ItemArchiveState,
  EventSidebar, PanelTopbar,
});
