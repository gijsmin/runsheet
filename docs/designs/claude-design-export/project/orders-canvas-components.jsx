// orders-canvas-components.jsx
// Partner Orders — data model + order-specific atoms, the event-context
// sidebar/topbar, the event Orders toolbar + DataTable, and list states.
// Builds on the .att shell, the mbr-* table/toolbar language, partners-
// canvas atoms (PartnerLogo / PI icons), and orders-canvas.css.
//
// Domain: an ORDER is event-scoped and links to a workspace PARTNER.
// Order lifecycle: draft → sent → submitted → pending review →
// (changes requested ↔ submitted) → approved → locked → closed
// (declined is a terminal branch). Approving an order does NOT approve
// pending attendees or pending item requests — those are reviewed
// separately on the Attendees / Items tabs.

// ───────── extra order icons (extends PI) ─────────
const OI = {
  ...PI,
  send:    () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2 7 9M14 2l-4.5 12-2.5-5-5-2.5L14 2Z"/></svg>,
  ticket:  () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round"><path d="M2.5 5.2A1.2 1.2 0 0 1 3.7 4h8.6a1.2 1.2 0 0 1 1.2 1.2v1.3a1.3 1.3 0 0 0 0 3v1.3a1.2 1.2 0 0 1-1.2 1.2H3.7a1.2 1.2 0 0 1-1.2-1.2V9.5a1.3 1.3 0 0 0 0-3V5.2Z"/><path d="M9.5 4.5v7" strokeDasharray="1.5 1.5"/></svg>,
  box:     () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round"><path d="M8 1.8 13.5 5v6L8 14.2 2.5 11V5L8 1.8Z"/><path d="M2.6 5 8 8l5.4-3M8 8v6.2"/></svg>,
  users:   () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="6" cy="6" r="2.4"/><path d="M1.8 13c.6-2.2 2.2-3.3 4.2-3.3s3.6 1.1 4.2 3.3" strokeLinecap="round"/><circle cx="11.6" cy="5.6" r="1.8" strokeWidth="1.3"/><path d="M10.2 13c.3-1.3 1.4-2.2 2.7-2.2.9 0 1.7.4 2.2 1.1" strokeWidth="1.3" strokeLinecap="round"/></svg>,
  approve: () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="8" cy="8" r="6.2" strokeWidth="1.3"/><path d="M5.4 8.2 7.2 10l3.4-3.8"/></svg>,
  decline: () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><circle cx="8" cy="8" r="6.2" strokeWidth="1.3"/><path d="M6 6l4 4M10 6l-4 4"/></svg>,
  changes: () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M9 3 13 7M3 13l.6-2.6 6-6L12 7l-6 6L3 13Z"/></svg>,
  reopen:  () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M3.4 8a4.6 4.6 0 1 1 1.4 3.3M3.4 11.2V8.1h3.1"/><path d="M11 7.2V5.4a2.6 2.6 0 1 0-5.2 0" opacity="0"/></svg>,
  unlock:  () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="3.5" y="7.2" width="9" height="6.3" rx="1.3"/><path d="M5.3 7.2V5.4a2.7 2.7 0 0 1 5.1-1.2" strokeLinecap="round"/></svg>,
  rotate:  () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M13 8a5 5 0 1 1-1.5-3.6M13 2.4v3.2H9.8"/></svg>,
  ban:     () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="8" cy="8" r="5.6"/><path d="m4 4 8 8" strokeLinecap="round"/></svg>,
  copy:    () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"><rect x="5.5" y="5.5" width="8" height="8" rx="1.4"/><path d="M3.5 10.5h-.5A1 1 0 0 1 2 9.5v-7a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v.5"/></svg>,
  cal:     () => <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="2.5" y="3.5" width="11" height="10" rx="1.6"/><path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" strokeLinecap="round"/></svg>,
  doc:     () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"><path d="M4 2h5l3 3v9H4V2Z"/><path d="M9 2v3h3M6 8.5h4M6 11h4"/></svg>,
  list:    () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="M5.5 4.5h8M5.5 8h8M5.5 11.5h8M2.5 4.5h.01M2.5 8h.01M2.5 11.5h.01"/></svg>,
  shield:  () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round"><path d="M8 1.8 13 3.5V8c0 3.3-2.2 5.3-5 6.2C5.2 13.3 3 11.3 3 8V3.5L8 1.8Z"/></svg>,
  eye:     () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M1.5 8S3.7 4 8 4s6.5 4 6.5 4-2.2 4-6.5 4S1.5 8 1.5 8Z"/><circle cx="8" cy="8" r="1.8"/></svg>,
};

// ───────── Order status defs ─────────
const OSTATUS = {
  draft:     { label: 'Draft',            cls: 'draft' },
  sent:      { label: 'Sent',             cls: 'sent' },
  submitted: { label: 'Submitted',        cls: 'submitted' },
  pending:   { label: 'Pending review',   cls: 'pending' },
  changes:   { label: 'Changes requested',cls: 'changes' },
  approved:  { label: 'Approved',         cls: 'approved' },
  declined:  { label: 'Declined',         cls: 'declined' },
  locked:    { label: 'Locked',           cls: 'locked' },
  closed:    { label: 'Closed',           cls: 'closed' },
};
// status-filter pills shown on the event Orders list
const OSTATUS_FILTERS = ['draft','sent','submitted','pending','changes','approved','locked','closed'];

// ───────── Event ─────────
const EVENT = { name: 'Mainstage Fest 2026', slug: 'mainstage-fest-2026', dates: 'Jul 18–20, 2026', th: 'img-mainstage' };

// ───────── Order data ─────────
// counts: { req, app, pen, rem }  (requested / approved / pending / remaining)
const ORDERS_DATA = [
  {
    code: 'ORD-12', partnerId: 'northstar', status: 'pending',
    deadline: 'Apr 20', deadlinePast: false, updated: '2h ago',
    attendees: { req: 22, app: 14, pen: 6, rem: 8 },
    items:     { req: 41, app: 30, pen: 7, rem: 9 },
    portal: 'active', portalLastOpened: 'Apr 12, 16:40', portalExpires: 'Apr 27',
    approvalMode: 'manual', maxAttendees: 30,
    emailTemplate: 'Festival partner invite', portalTemplate: 'Standard portal',
    changeMsg: null,
    guestlists: ['Artists & guests', 'Backstage'],
    contacts: [
      { cid: 'c1', sent: 'Apr 8, 09:12', primary: true },
      { cid: 'c2', sent: 'Apr 8, 09:12', primary: false },
    ],
  },
  {
    code: 'ORD-13', partnerId: 'stagegrid', status: 'sent',
    deadline: 'Apr 22', deadlinePast: false, updated: 'Yesterday',
    attendees: { req: 0, app: 0, pen: 0, rem: 40 },
    items:     { req: 0, app: 0, pen: 0, rem: 60 },
    portal: 'active', portalLastOpened: 'Not yet opened', portalExpires: 'Apr 29',
    approvalMode: 'manual', maxAttendees: 40,
    emailTemplate: 'Crew call invite', portalTemplate: 'Standard portal',
    changeMsg: null,
    guestlists: ['Crew'],
    contacts: [
      { cid: 'c1', sent: 'Apr 9, 11:02', primary: true },
      { cid: 'c2', sent: 'Apr 9, 11:02', primary: false },
    ],
  },
  {
    code: 'ORD-14', partnerId: 'brightline', status: 'approved',
    deadline: 'Apr 15', deadlinePast: false, updated: '3 days ago',
    attendees: { req: 18, app: 18, pen: 0, rem: 2 },
    items:     { req: 24, app: 24, pen: 0, rem: 6 },
    portal: 'active', portalLastOpened: 'Apr 11, 14:05', portalExpires: 'Apr 22',
    approvalMode: 'manual', maxAttendees: 20,
    emailTemplate: 'Festival partner invite', portalTemplate: 'Standard portal',
    changeMsg: null,
    guestlists: ['Crew', 'Backstage'],
    contacts: [
      { cid: 'c1', sent: 'Apr 5, 08:40', primary: true },
    ],
  },
  {
    code: 'ORD-15', partnerId: 'echopress', status: 'changes',
    deadline: 'Apr 18', deadlinePast: false, updated: '5h ago',
    attendees: { req: 9, app: 0, pen: 0, rem: 12 },
    items:     { req: 9, app: 0, pen: 0, rem: 12 },
    portal: 'active', portalLastOpened: 'Apr 10, 19:22', portalExpires: 'Apr 25',
    approvalMode: 'manual', maxAttendees: 12,
    emailTemplate: 'Press accreditation invite', portalTemplate: 'Press portal',
    changeMsg: 'Two photographers are missing valid emails and one requested a vehicle pass that isn’t covered by this order. Please update the contact emails and remove the vehicle request, then resubmit.',
    guestlists: ['Press'],
    contacts: [
      { cid: 'c1', sent: 'Apr 7, 13:15', primary: false },
    ],
  },
  {
    code: 'ORD-16', partnerId: 'greenroom', status: 'draft',
    deadline: '—', deadlinePast: false, updated: '1h ago',
    attendees: { req: 0, app: 0, pen: 0, rem: 16 },
    items:     { req: 0, app: 0, pen: 0, rem: 30 },
    portal: 'inactive', portalLastOpened: '—', portalExpires: '—',
    approvalMode: 'auto', maxAttendees: 16,
    emailTemplate: 'Hospitality invite', portalTemplate: 'Standard portal',
    changeMsg: null,
    guestlists: ['Artists & guests'],
    contacts: [],
  },
];

const orderByCode = (code) => ORDERS_DATA.find((o) => o.code === code);
const orderPartner = (o) => byPartnerId(o.partnerId);
const ordersForPartner = (pid) => ORDERS_DATA.filter((o) => o.partnerId === pid);

// per-partner related-order count (used in the partners list indicator)
const PARTNER_ORDER_COUNTS = { northstar: 3, stagegrid: 2, brightline: 4, echopress: 1, greenroom: 1, voltline: 0 };

// pending attendees awaiting review (ORD-12)
const PENDING_ATTENDEES = [
  { id: 'a1', name: 'Iris Calder',  guestlist: 'Artists & guests', items: [{ n: 'AAA Wristband', s: 'pending' }, { n: 'Buggy pass', s: 'pending' }], impact: 'warn',    av: 'c3' },
  { id: 'a2', name: 'Owen Frost',   guestlist: 'Backstage',        items: [{ n: 'Backstage pass', s: 'pending' }],                                   impact: 'normal',  av: 'c6' },
  { id: 'a3', name: 'Sana Iqbal',   guestlist: 'Artists & guests', items: [{ n: 'AAA Wristband', s: 'pending' }, { n: 'Meal voucher ×2', s: 'pending' }], impact: 'normal', av: 'c1' },
  { id: 'a4', name: 'Bruno Mejia',  guestlist: 'Backstage',        items: [{ n: 'Backstage pass', s: 'pending' }],                                   impact: 'normal',  av: 'c4' },
  { id: 'a5', name: 'Lyla Two',     guestlist: 'Artists & guests', items: [{ n: 'AAA Wristband', s: 'pending' }],                                     impact: 'last',    av: 'c8' },
  { id: 'a6', name: 'Marek Doyle',  guestlist: 'Artists & guests', items: [{ n: 'AAA Wristband', s: 'pending' }, { n: 'Buggy pass', s: 'pending' }], impact: 'blocked', av: 'c5' },
];

// item allocations for ORD-12 (Items tab)
const ITEM_ALLOC = [
  { id: 'i1', name: 'AAA Wristband',  type: 'Access',      cat: 'access',      ic: <OI.ticket/>, limit: 18, req: 18, app: 14, pen: 4, rem: 0, mode: 'manual', date: 'All days' },
  { id: 'i2', name: 'Backstage pass', type: 'Credential',  cat: 'credential',  ic: <OI.shield/>, limit: 10, req: 9,  app: 7,  pen: 2, rem: 1, mode: 'manual', date: 'All days' },
  { id: 'i3', name: 'Meal voucher',   type: 'Food',        cat: 'food',        ic: <OI.box/>,    limit: 40, req: 30, app: 25, pen: 1, rem: 10, mode: 'auto', date: 'Per day' },
  { id: 'i4', name: 'Buggy pass',     type: 'Vehicle',     cat: 'vehicle',     ic: <OI.box/>,    limit: 4,  req: 4,  app: 4,  pen: 0, rem: 0, mode: 'manual', date: 'All days' },
];
// pending item requests awaiting review (ORD-12)
const ITEM_REQUESTS = [
  { id: 'r1', who: 'Iris Calder',  item: 'AAA Wristband',  qty: 1, allocId: 'i1', blocked: true,  ts: 'Apr 11' },
  { id: 'r2', who: 'Marek Doyle',  item: 'AAA Wristband',  qty: 1, allocId: 'i1', blocked: true,  ts: 'Apr 11' },
  { id: 'r3', who: 'Owen Frost',   item: 'Backstage pass', qty: 1, allocId: 'i2', blocked: false, ts: 'Apr 10' },
  { id: 'r4', who: 'Sana Iqbal',   item: 'Meal voucher',   qty: 2, allocId: 'i3', blocked: false, ts: 'Apr 10' },
];

// ───────── Atoms ─────────
const OrderStatusBadge = ({ status = 'draft', lg }) => {
  const s = OSTATUS[status];
  return (
    <span className={`o-badge ${s.cls} ${lg ? 'lg' : ''}`} data-component="OrderStatusBadge" data-variant={status}>
      <span className="d"/>{s.label}
    </span>
  );
};
const ApprovalBadge = ({ mode = 'manual' }) => (
  <span className={`o-appr ${mode}`} data-component="ApprovalModeBadge" data-variant={mode}>
    <span className="d"/>{mode === 'auto' ? 'Auto approval' : 'Manual review'}
  </span>
);
const PortalBadge = ({ state = 'inactive' }) => {
  const lab = { active: 'Active', inactive: 'Inactive', revoked: 'Revoked', expired: 'Expired' }[state];
  return <span className={`o-portal ${state}`} data-component="PortalBadge" data-variant={state}><span className="d"/>{lab}</span>;
};
const AllocBadge = ({ state = 'available' }) => {
  const lab = { available: 'Available', near: 'Near limit', full: 'Full', blocked: 'Over — blocked' }[state];
  return <span className={`o-alloc ${state}`} data-component="AllocationBadge" data-variant={state}><span className="d"/>{lab}</span>;
};

// requested → approved/pending/remaining counter cell
const CountsCell = ({ c, kind }) => {
  const total = Math.max(c.req, c.app + c.pen + c.rem, 1);
  return (
    <div className="o-counts" data-kind={kind}>
      <span className="big">{c.req}</span>
      {(c.app > 0 || c.pen > 0) && (
        <span className="bar">
          <i className="a" style={{ width: `${(c.app / total) * 100}%` }}/>
          <i className="p" style={{ width: `${(c.pen / total) * 100}%` }}/>
        </span>
      )}
      <span className="bd">
        {c.pen > 0 && <span className="seg p"><b>{c.pen}</b><span className="k">pend</span></span>}
        {c.app > 0 && c.pen === 0 && <span className="seg a"><b>{c.app}</b><span className="k">appr</span></span>}
        {c.req === 0 && <span className="seg" style={{ color: 'var(--text-quiet)' }}>—</span>}
      </span>
    </div>
  );
};

// ───────── Event sidebar (event context) ─────────
const EventSidebar = ({ active = 'orders' }) => (
  <aside className="sb" data-component="EventSidebar">
    <div className="sb-back"><span className="ic"><OI.back/></span>All events</div>
    <div className="sb-evt" title={EVENT.name}>
      <span className={`ev-th mbr-acc-chip ${EVENT.th}`} style={{ width: 30, height: 30, marginLeft: 0 }}/>
      <span className="txt"><span className="nm">{EVENT.name}</span><span className="dt">{EVENT.dates}</span></span>
      <span className="ch"><OI.chev/></span>
    </div>
    <div className="sb-section" style={{ marginTop: 8 }}>
      <div className="sb-link"><span className="ic"><OI.events/></span><span className="label">Overview</span></div>
      <div className="sb-link"><span className="ic"><OI.users/></span><span className="label">Attendees</span><span className="badge">312</span></div>
      <div className="sb-link"><span className="ic"><OI.ticket/></span><span className="label">Items</span></div>
      <div className="sb-link"><span className="ic"><OI.list/></span><span className="label">Guestlists</span><span className="badge">5</span></div>
      <div className={`sb-link ${active === 'orders' ? 'active' : ''}`}><span className="ic"><OI.doc/></span><span className="label">Orders</span><span className="badge">5</span></div>
      <div className="sb-link"><span className="ic"><OI.shield/></span><span className="label">Check-in</span></div>
    </div>
    <div className="sb-section">
      <div className="sb-section-h">Event</div>
      <div className="sb-link"><span className="ic"><OI.settings/></span><span className="label">Settings</span></div>
    </div>
    <div className="sb-spacer"/>
    <div className="sb-foot"><span className="av sm c5">OU</span><span className="nm">Owner User</span></div>
  </aside>
);

// ───────── Orders topbar (event Orders main pane) ─────────
const OrdersTopbar = ({ count, canCreate = true, createDisabled }) => (
  <div className="ptop" data-component="OrdersTopbar">
    <div className="crumbs">
      <span className="crumb">{EVENT.name}</span>
      <span className="crumb-sep"><OI.caret/></span>
      <span className="crumb active">Orders</span>
      {count != null && <span className="crumb-count">{count}</span>}
    </div>
    <div className="grow"/>
    <button className="icon-btn" title="Help"><OI.help/></button>
    <button className="icon-btn" title="Notifications"><OI.bell/></button>
    {canCreate && (
      <button className={`mbr-invite-btn ${createDisabled ? 'disabled' : ''}`} disabled={createDisabled}
        style={createDisabled ? { opacity: 0.5 } : undefined}>
        <span className="ic"><OI.plus/></span>Create order
      </button>
    )}
  </div>
);

// ───────── Orders toolbar (search + status pills + count) ─────────
const OrdersToolbar = ({ search = '', searchFocused, activeFilter = 'all', count = 5, loading }) => {
  const counts = { all: 5, draft: 1, sent: 1, submitted: 0, pending: 1, changes: 1, approved: 1, locked: 0, closed: 0 };
  return (
    <div className="o-toolbar" data-component="OrdersToolbar">
      <div className="mbr-search" style={{ flex: '0 1 260px' }}>
        <span className="ic-l"><OI.search/></span>
        <input className={searchFocused ? 'focused' : ''} value={search} placeholder="Search by partner or ORD-N…" readOnly/>
        {search
          ? <span className="ic-r"><button className="icon-btn" style={{ width: 18, height: 18 }}><OI.x/></button></span>
          : <span className="ic-r"><span className="kbd">/</span></span>}
      </div>
      <div className="o-statusbar">
        <button className={`o-spill ${activeFilter === 'all' ? 'on' : ''}`}>All <span className="ct">{counts.all}</span></button>
        {OSTATUS_FILTERS.map((k) => (
          <button key={k} className={`o-spill ${activeFilter === k ? 'on' : ''}`}>
            <span className={`d ${k}`}/>{OSTATUS[k].label}{counts[k] ? <span className="ct">{counts[k]}</span> : null}
          </button>
        ))}
      </div>
      <div className="grow"/>
      <span className="mbr-count">{loading ? 'Loading…' : <><b>{count}</b> {count === 1 ? 'order' : 'orders'}</>}</span>
    </div>
  );
};

// ───────── Orders table head + row ─────────
const OrdersTableHead = () => (
  <div className="mbr-thead o-thead o-grid">
    <span>Order</span>
    <span className="th-sort on">Partner <span className="so"><OI.chev/></span></span>
    <span>Status</span>
    <span className="th-sort">Deadline <span className="so"><OI.chev/></span></span>
    <span>Contacts</span>
    <span>Attendees</span>
    <span>Items</span>
    <span>Portal</span>
    <span className="th-sort">Updated <span className="so"><OI.chev/></span></span>
    <span className="end"/>
  </div>
);

const ContactStack = ({ o }) => {
  const p = orderPartner(o);
  const cs = o.contacts.map((oc) => p.contacts.find((c) => c.id === oc.cid)).filter(Boolean);
  if (cs.length === 0) return <span style={{ color: 'var(--text-quiet)', fontSize: 12 }}>—</span>;
  const shown = cs.slice(0, 2);
  const extra = cs.length - shown.length;
  return (
    <span className="o-avstack">
      {shown.map((c, i) => <span key={i} className={`av sm c${(i % 9) + 1}`}>{c.first[0] + c.last[0]}</span>)}
      {extra > 0 && <span className="av sm more">+{extra}</span>}
    </span>
  );
};

const OrderRow = ({ o, selected, hover, rowActLocked }) => {
  const p = orderPartner(o);
  const cls = ['mbr-row', 'o-grid', 'o-row'];
  if (selected) cls.push('selected');
  if (hover) cls.push('hover');
  if (o.status === 'draft') cls.push('draft-row');
  const portalState = o.portal;
  return (
    <div className={cls.join(' ')} data-component="OrderRow" data-variant={selected ? 'Selected' : 'Default'} data-state={o.status}>
      <div><span className="o-code">{o.code}</span></div>
      <div className="o-ptn">
        <PartnerLogo p={p} size="sm"/>
        <div className="txt"><div className="nm">{p.name}</div><div className="ty">{PTYPES[p.type].label}</div></div>
      </div>
      <div><OrderStatusBadge status={o.status}/></div>
      <div>{o.deadline === '—'
        ? <span style={{ color: 'var(--text-quiet)', fontSize: 12 }}>—</span>
        : <span className={`o-deadline ${o.deadlinePast ? 'past' : ''}`}><span className="ic"><OI.cal/></span>{o.deadline}</span>}</div>
      <div className="o-contacts-cell"><ContactStack o={o}/></div>
      <div><CountsCell c={o.attendees} kind="attendees"/></div>
      <div><CountsCell c={o.items} kind="items"/></div>
      <div className="o-portal-cell">
        <span className={`o-portal-dot ${portalState}`} title={`Portal ${portalState}`}>
          {portalState === 'revoked' ? <OI.ban/> : portalState === 'inactive' ? <OI.lock/> : <OI.link/>}
        </span>
      </div>
      <div><span className="o-updated">{o.updated}</span></div>
      <div className="mbr-rowact">
        <button className={`ra ${rowActLocked ? 'locked' : ''}`} aria-label="Order actions" disabled={rowActLocked}><OI.more/></button>
      </div>
    </div>
  );
};

const OrdersTable = ({ orders, selected, hoverId, rowActLocked }) => {
  const list = orders ?? ORDERS_DATA;
  return (
    <div className="mbr-table" data-component="OrdersTable">
      <OrdersTableHead/>
      {list.map((o) => <OrderRow key={o.code} o={o} selected={selected === o.code} hover={hoverId === o.code} rowActLocked={rowActLocked}/>)}
    </div>
  );
};

// ───────── List states ─────────
const OrdersEmptyState = ({ variant = 'NoOrders', canCreate = true }) => {
  const cfg = {
    NoOrders:        { icon: <OI.doc/>,    ttl: 'No orders yet', sub: 'Create an order to invite a partner to this event. Each order links a workspace partner to this event with its own allocations, deadline and portal.', cta: 'Create order', primary: true },
    NoForPartner:    { icon: <OI.doc/>,    ttl: 'No orders for this partner', sub: 'This partner has no orders on any event yet. Create one to share guestlist access and item allocations.', cta: 'Create order', primary: true },
    NoSearchResults: { icon: <OI.search/>, ttl: 'No orders match your filters', sub: 'Try a different search term or clear the status filters.', cta: 'Clear filters', primary: false },
  }[variant];
  return (
    <div className="mbr-empty" data-component="OrdersEmptyState" data-variant={variant}>
      <span className="glyph">{cfg.icon}</span>
      <h2>{cfg.ttl}</h2>
      <p>{cfg.sub}</p>
      <div className="acts">
        {cfg.primary
          ? (canCreate && <button className="btn primary sm"><OI.plus/>{cfg.cta}</button>)
          : <button className="btn sm">{cfg.cta}</button>}
      </div>
    </div>
  );
};

const OrdersSkeleton = ({ rows = 5 }) => (
  <div className="mbr-table" data-component="OrdersSkeleton">
    <OrdersTableHead/>
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="mbr-sk-row o-grid" style={{ gridTemplateColumns: undefined }}>
        <span className="mbr-sk" style={{ width: 56, height: 20, borderRadius: 5 }}/>
        <div className="o-ptn"><span className="mbr-sk" style={{ width: 26, height: 26, borderRadius: 6 }}/><span className="mbr-sk" style={{ width: '70%', height: 12 }}/></div>
        <span className="mbr-sk" style={{ width: 90, height: 18, borderRadius: 999 }}/>
        <span className="mbr-sk" style={{ width: 60, height: 12 }}/>
        <span className="mbr-sk" style={{ width: 40, height: 22, borderRadius: 11 }}/>
        <span className="mbr-sk" style={{ width: '80%', height: 12 }}/>
        <span className="mbr-sk" style={{ width: '80%', height: 12 }}/>
        <span className="mbr-sk" style={{ width: 22, height: 22, borderRadius: 6 }}/>
        <span className="mbr-sk" style={{ width: 56, height: 12 }}/>
        <span/>
      </div>
    ))}
  </div>
);

Object.assign(window, {
  OI, OSTATUS, OSTATUS_FILTERS, EVENT, ORDERS_DATA, orderByCode, orderPartner, ordersForPartner,
  PARTNER_ORDER_COUNTS, PENDING_ATTENDEES, ITEM_ALLOC, ITEM_REQUESTS,
  OrderStatusBadge, ApprovalBadge, PortalBadge, AllocBadge, CountsCell,
  EventSidebar, OrdersTopbar, OrdersToolbar, OrdersTableHead, ContactStack, OrderRow, OrdersTable,
  OrdersEmptyState, OrdersSkeleton,
});
