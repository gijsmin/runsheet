// checkin-canvas-components.jsx
// Runsheet · Check-in module — components built in the existing Attendoor
// split-pane vocabulary. Reuses attendees-canvas.css classes + the shared
// primitives on window (I, Av, StatusBadge, StatusIcon, Meta, FloatingPanel…).

// ───────── Local icons (extend the shared set) ─────────
const CI = {
  arrowL:  () => <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M7 2.5L3.5 5.5 7 8.5"/></svg>,
  arrowR:  () => <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M4 2.5L7.5 5.5 4 8.5"/></svg>,
  close:   () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M2.5 2.5l7 7M9.5 2.5l-7 7"/></svg>,
  undo:    () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 4.5H8a2.5 2.5 0 010 5H5"/><path d="M3.5 4.5L5.5 2.5M3.5 4.5L5.5 6.5"/></svg>,
  minus:   () => <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M2.5 5.5h6"/></svg>,
  radio:   () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3"><rect x="2" y="4.5" width="8" height="5.5" rx="1"/><path d="M6.5 4.5L9 1.8M8.7 7.2v.01"/><circle cx="4.3" cy="7.3" r="1"/></svg>,
  vehicle: () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3"><path d="M1.5 8V6l1.2-2.5A1 1 0 013.6 3h4.8a1 1 0 01.9.5L10.5 6v2"/><path d="M1.5 8h9M2.5 8v1M9.5 8v1"/><circle cx="3.5" cy="6.2" r=".1"/></svg>,
  food:    () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"><path d="M3 1.5v3.5a1.3 1.3 0 002.6 0V1.5M4.3 1.5v9M8.5 1.5c-.9 0-1.4.8-1.4 2.2 0 1.1.5 1.8 1.4 1.8v5"/></svg>,
  warn:    () => <svg width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M6.5 1.8l5 8.4H1.5l5-8.4z"/><path d="M6.5 5.2v2.4M6.5 9.1v.01"/></svg>,
  check2:  () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 6.2l2.4 2.4L9.6 3.5"/></svg>,
  clock:   () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3"><circle cx="6" cy="6" r="4.4"/><path d="M6 3.6V6l1.7 1" strokeLinecap="round"/></svg>,
  door:    () => <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3"><path d="M4 14V3a1 1 0 011-1h6a1 1 0 011 1v11"/><path d="M3 14h10M9.5 8v1"/></svg>,
  box:     () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"><path d="M6 1.4l4 2.1v5L6 10.6 2 8.5v-5L6 1.4z"/><path d="M2 3.5L6 5.6l4-2.1M6 5.6v5"/></svg>,
  shield:  () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"><path d="M6 1.4l4 1.5v3c0 2.4-1.7 4-4 4.7C4 9.9 2 8.3 2 5.9v-3L6 1.4z"/></svg>,
  overview:() => <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="2" y="2" width="4.2" height="4.2" rx="1"/><rect x="7.8" y="2" width="4.2" height="4.2" rx="1"/><rect x="2" y="7.8" width="4.2" height="4.2" rx="1"/><rect x="7.8" y="7.8" width="4.2" height="4.2" rx="1"/></svg>,
  resource:() => <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"><path d="M7 1.8l4.6 2.4v5.6L7 12.2 2.4 9.8V4.2L7 1.8z"/><path d="M2.4 4.2L7 6.6l4.6-2.4M7 6.6v5.6"/></svg>,
};

// ───────── Item glyph map for check-in ─────────
const CITEM = {
  backstage: { ic: <I.cred/>,   cls: '',        label: 'Backstage' },
  meal:      { ic: <CI.food/>,  cls: 'meal',    label: 'Meal' },
  parking:   { ic: <CI.vehicle/>, cls: 'parking', label: 'Parking' },
  press:     { ic: <I.cred/>,   cls: '',        label: 'Press' },
  radio:     { ic: <CI.radio/>, cls: '',        label: 'Radio' },
  artist:    { ic: <I.cred/>,   cls: '',        label: 'AAA' },
};

// Item chip used inside attendee rows (icon + readable label, never icon-only).
const ItemChip = ({ kind, count, label }) => {
  const m = CITEM[kind] || { ic: <I.ticket/>, cls: '', label: kind };
  return (
    <span className={`meta-pill ${m.cls}`}>
      <span className="ic">{m.ic}</span>
      {count && count > 1 ? `${count}× ` : ''}{label ?? m.label}
    </span>
  );
};

// ───────── Sample data ─────────
const EVENT = 'Mainstage Fest 2026';
const ME = 'Jonas Marik';

// Each attendee belongs to the event; status drives grouping.
const CK = [
  // Checked in
  { id: 'VIP-3',    name: 'Jordan Lee',     list: 'Sponsors',   status: 'checked-in', time: '14:32', by: 'Jonas', items: [{k:'backstage'}] },
  { id: 'CRW-188',  name: 'Priya Nair',     list: 'Crew',       status: 'checked-in', time: '12:18', by: 'Jonas', items: [{k:'backstage'},{k:'meal',n:2}] },
  { id: 'GST-1249', name: 'Marcus Brandt',  list: 'Guests',     status: 'checked-in', time: '09:30', by: 'Jonas', items: [] },
  { id: 'CRW-051',  name: 'Marco Bianchi',  list: 'Crew',       status: 'checked-in', time: '07:55', by: 'Jonas', items: [{k:'backstage'},{k:'parking',n:1}] },
  // Approved (not checked in)
  { id: 'CRW-204',  name: 'Sven Aalto',     list: 'Crew',       status: 'approved', items: [{k:'backstage'},{k:'meal',n:2},{k:'parking',n:1}] },
  { id: 'CRW-210',  name: 'Daan Vos',       list: 'Crew',       status: 'approved', items: [{k:'backstage'}] },
  { id: 'ART-18',   name: 'Lena Fischer',   list: 'Artists',    status: 'approved', items: [{k:'artist'},{k:'meal',n:1}] },
  { id: 'HAN-1302', name: 'Hannah Weiss',   list: 'Guests',     status: 'approved', items: [], noDate: true },
  { id: 'SPN-12',   name: 'Nadia Roux',     list: 'Sponsors',   status: 'approved', items: [{k:'parking',n:1}] },
  { id: 'VOL-77',   name: 'Tom Berg',       list: 'Volunteers', status: 'approved', items: [{k:'meal',n:1}] },
  { id: 'ART-42',   name: 'Kofi Mensah',    list: 'Artists',    status: 'approved', items: [{k:'artist'}] },
  // Issued
  { id: 'PRS-04',   name: 'Diego Salas',    list: 'Press',      status: 'issued', items: [{k:'press'}] },
  { id: 'PRS-09',   name: 'Mara Osei',      list: 'Press',      status: 'issued', items: [{k:'press'}] },
  // Pending
  { id: 'GST-1248', name: 'Lina Brandt',    list: 'Guests',     status: 'pending', items: [] },
  // Declined
  { id: 'GST-1290', name: 'Otto Lind',      list: 'Guests',     status: 'declined', items: [] },
];
const ck = (id) => CK.find(a => a.id === id);

const CK_GROUPS = [
  { key: 'approved',   label: 'Approved',   ids: ['CRW-204','CRW-210','ART-18','HAN-1302','SPN-12','VOL-77','ART-42'] },
  { key: 'issued',     label: 'Issued',     ids: ['PRS-04','PRS-09'] },
  { key: 'checked-in', label: 'Checked in', ids: ['VIP-3','CRW-188','GST-1249','CRW-051'] },
  { key: 'pending',    label: 'Pending',    ids: ['GST-1248'] },
  { key: 'declined',   label: 'Declined',   ids: ['GST-1290'] },
];

const DATES = [
  { key: 'all', label: 'All dates' },
  { key: 'thu', label: 'Thu 13' },
  { key: 'fri', label: 'Fri 14' },
  { key: 'sat', label: 'Sat 15' },
  { key: 'sun', label: 'Sun 16' },
];

// Assigned items for the focused attendee (Sven Aalto) — issuable rows.
const SVEN_ITEMS = [
  { kind: 'backstage', name: 'Backstage wristband', cat: 'Credential', scope: 'All dates',   issued: 1, total: 1, status: 'issued' },
  { kind: 'parking',   name: 'Parking pass',        cat: 'Vehicle',    scope: 'Day 2',       issued: 1, total: 2, status: 'partial', count: 2 },
  { kind: 'meal',      name: 'Meal voucher',        cat: 'F&B',        scope: 'Day 2',       issued: 1, total: 3, status: 'partial', count: 3 },
  { kind: 'radio',     name: 'Radio',               cat: 'Equipment',  scope: 'Days 1 to 3', issued: 0, total: 1, status: 'pending' },
];

// ───────── Check-in sidebar (existing .sb language) ─────────
const CheckinSidebar = ({ collapsed }) => (
  <aside className={`sb ${collapsed ? 'collapsed' : ''}`} data-component="EventSidebar" data-variant="CheckIn">
    <div className="sb-event" title={EVENT}>
      <span className="ws-mark">M</span>
      <span className="sb-event-name">{EVENT}</span>
      <span className="sb-event-chev"><I.chev/></span>
    </div>

    <div className="sb-section">
      <div className="sb-link" style={{ color: 'var(--text-secondary)' }}><span className="ic"><CI.arrowL/></span><span className="label">Back to events</span></div>
    </div>

    <div className="sb-section">
      <div className="sb-link"><span className="ic"><CI.overview/></span><span className="label">Overview</span></div>
    </div>

    <div className="sb-section">
      <div className="sb-section-h">Access</div>
      <div className="sb-link open" aria-expanded="true"><span className="ic"><I.users/></span><span className="label">Attendees</span><span className="badge">412</span><span className="chev"><I.caret/></span></div>
      <div className="sb-sublist">
        <div className="sb-link"><span className="label">Crew</span><span className="badge">88</span></div>
        <div className="sb-link"><span className="label">Guests</span><span className="badge">124</span></div>
        <div className="sb-link"><span className="label">Artists</span><span className="badge">36</span></div>
        <div className="sb-link"><span className="label">Press</span><span className="badge">12</span></div>
        <div className="sb-link"><span className="label">Sponsors</span><span className="badge">24</span></div>
        <div className="sb-link"><span className="label">Volunteers</span><span className="badge">56</span></div>
      </div>
      <div className="sb-link"><span className="ic"><CI.resource/></span><span className="label">Resources</span></div>
    </div>

    <div className="sb-section">
      <div className="sb-section-h">Operations</div>
      <div className="sb-link active"><span className="ic"><I.gate/></span><span className="label">Check-in</span><span className="badge">268</span></div>
      <div className="sb-link"><span className="ic"><I.activity/></span><span className="label">Activity log</span></div>
    </div>

    <div className="sb-section">
      <div className="sb-section-h">Manage</div>
      <div className="sb-link"><span className="ic"><I.list/></span><span className="label">Guestlists</span></div>
      <div className="sb-link"><span className="ic"><I.ticket/></span><span className="label">Items</span></div>
      <div className="sb-link"><span className="ic"><I.gear/></span><span className="label">Settings</span></div>
    </div>

    <div className="sb-spacer"/>

    <div className="sb-foot">
      <span className="av">JM</span>
      <span className="nm">{ME}</span>
    </div>
  </aside>
);

// ───────── Date / context row ─────────
const DateContextRow = ({ selected = 'sat', relevant = false }) => (
  <div className="ck-context" data-component="DateContextRow">
    <div className="ck-dates">
      {DATES.map(d => (
        <button key={d.key} className={`ck-datechip ${d.key === selected ? 'active' : ''}`}>{d.label}</button>
      ))}
      <span className="ck-ctx-div"/>
      <button className={`ck-relevant ${relevant ? 'on' : ''}`}>
        {relevant ? 'Relevant for Sat 15' : 'All attendees'}<span className="ch"><I.chev/></span>
      </button>
    </div>
    <div className="ck-counts">
      <span><b>268</b>/412 checked in</span>
      <i className="sep"/>
      <span><b>22</b> pending</span>
      <i className="sep"/>
      <span><b>5</b> declined</span>
    </div>
  </div>
);

// ───────── Check-in attendee row (left pane) ─────────
const CkRow = ({ a, selected, mobile }) => {
  if (mobile) {
    return (
      <div className={`ar mobile ${selected ? 'selected' : ''}`} data-component="AttendeeRow" data-variant="CheckinMobile">
        <StatusIcon status={a.status}/>
        <div className="col">
          <div className="row1">
            <span className="nm">{a.name}</span>
            {a.time && <span className="ck-time"><CI.check2/>{a.time}</span>}
          </div>
          <div className="row2">
            <span className="id">{a.id}</span>
            <span className="ck-listtag">{a.list}</span>
            {a.items.slice(0,2).map((it,i) => <ItemChip key={i} kind={it.k} count={it.n}/>)}
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className={`ar ck-row ${selected ? 'selected' : ''}`} data-component="AttendeeRow" data-variant="Checkin">
      <span className="id">{a.id}</span>
      <StatusIcon status={a.status}/>
      <div className="title">
        <span className="nm">{a.name}</span>
        <span className="ck-listtag">{a.list}</span>
      </div>
      <div className="ar-end">
        {a.items.slice(0,3).map((it,i) => <ItemChip key={i} kind={it.k} count={it.n}/>)}
        {a.time
          ? <span className="ck-time"><CI.check2/>{a.time}</span>
          : (a.noDate ? <span className="ck-nodate">No Day 2 items</span> : null)}
      </div>
    </div>
  );
};

// ───────── Left pane (list) ─────────
const CkListPane = ({ selectedId, chips = true, width = 460 }) => (
  <div className="ck-listpane" style={{ width }} data-component="CheckinListPane">
    <div className="tbar">
      <div className="tbar-row">
        <div className="tb-search">
          <span className="ic-l"><I.search/></span>
          <input placeholder="Search name, email or ID…" readOnly/>
          <span className="ic-r"><span className="kbd">/</span></span>
        </div>
        <button className="tb-btn outlined"><span className="ic"><I.filter/></span>Filter<span className="ch"><I.chev/></span></button>
      </div>
      {chips && (
        <div className="tbar-row row-chips">
          <div className="chips-row">
            <span className="chip"><span className="k">List:</span>Crew<span className="x"><I.x/></span></span>
            <span className="chip"><span className="k">Date:</span>Relevant for Sat 15<span className="x"><I.x/></span></span>
            <button className="clear-all">Clear</button>
          </div>
        </div>
      )}
    </div>
    <div className="panel-body">
      <div className="ag-list">
        {CK_GROUPS.map(g => (
          <div key={g.key} data-component="AttendeeGroup">
            <div className={`ag-head ${g.key}`}>
              <span className="caret"><I.caret/></span>
              <StatusIcon status={g.key}/>
              <span className="nm">{g.label}</span>
              <span className="ct">· {g.ids.length}</span>
              <span className="grow"/>
            </div>
            {g.ids.map(id => <CkRow key={id} a={ck(id)} selected={id === selectedId}/>)}
          </div>
        ))}
      </div>
    </div>
    <div className="panel-foot">
      <span className="summary"><b>15</b> shown · <b>412</b> attendees</span>
      <div className="grow" style={{ flex: 1 }}/>
      <span className="ck-foot-hint"><span className="kbd">↑</span><span className="kbd">↓</span> navigate · <span className="kbd">↵</span> check in</span>
    </div>
  </div>
);

Object.assign(window, {
  CI, CITEM, ItemChip, EVENT, ME, CK, ck, CK_GROUPS, DATES, SVEN_ITEMS,
  CheckinSidebar, DateContextRow, CkRow, CkListPane,
});
