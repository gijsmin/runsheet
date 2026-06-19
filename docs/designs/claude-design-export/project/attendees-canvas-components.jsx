// attendees-canvas-components.jsx
// Reusable Attendoor primitives, exposed on window for use across frame files.
// Every component root carries data-component / data-variant / data-state so
// the design board doubles as a Storybook spec.

// ───────── Icons (single source) ─────────
const I = {
  search:  () => <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="6" cy="6" r="4"/><path d="M9 9l3.5 3.5"/></svg>,
  caret:   () => <svg width="9" height="9" viewBox="0 0 9 9" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M3 1.5L6 4.5L3 7.5"/></svg>,
  chev:    () => <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M3 4l2 2 2-2"/></svg>,
  plus:    () => <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M5.5 2v7M2 5.5h7"/></svg>,
  x:       () => <svg width="9" height="9" viewBox="0 0 9 9" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M1.5 1.5l6 6M7.5 1.5l-6 6"/></svg>,
  check:   () => <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M2 5.5l2.2 2.2L8.2 2.6"/></svg>,
  dash:    () => <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M2.5 5h5"/></svg>,
  filter:  () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M1.5 2.5h9l-3.4 4v3.4l-2.2-1.1V6.5L1.5 2.5z"/></svg>,
  sort:    () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="M3 2v8M3 10l-1.5-1.5M3 10l1.5-1.5M9 10V2M9 2L7.5 3.5M9 2l1.5 1.5"/></svg>,
  group:   () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="1.5" y="1.5" width="4" height="4" rx="1"/><rect x="6.5" y="1.5" width="4" height="4" rx="1"/><rect x="1.5" y="6.5" width="4" height="4" rx="1"/><rect x="6.5" y="6.5" width="4" height="4" rx="1"/></svg>,
  display: () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="1.5" y="2.5" width="9" height="7" rx="1"/><path d="M3.5 5.5h5M3.5 7.5h3"/></svg>,
  more:    () => <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor"><circle cx="2.5" cy="6" r="1.1"/><circle cx="6" cy="6" r="1.1"/><circle cx="9.5" cy="6" r="1.1"/></svg>,
  vip:     () => <svg width="11" height="11" viewBox="0 0 11 11" fill="currentColor"><path d="M5.5 1l1.4 2.9 3.1.45-2.25 2.2.55 3.1L5.5 8.2 2.7 9.65l.55-3.1L1 4.35l3.1-.45L5.5 1z"/></svg>,
  parking: () => <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="1.5" y="1.5" width="8" height="8" rx="1.4"/><path d="M4 7.5v-4h2c.8 0 1.4.6 1.4 1.3s-.6 1.3-1.4 1.3H4"/></svg>,
  meal:    () => <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="M2.5 1v4c0 .8.6 1.5 1.4 1.5V10"/><path d="M5 1v3M5 1l0 9"/><path d="M8.5 1v4.5c-1 0-1.6.5-1.6 1.5V10"/></svg>,
  pass:    () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="1.5" y="2.5" width="9" height="7" rx="1"/><circle cx="4" cy="6" r="1.3"/><path d="M6.5 5h3M6.5 7h2"/></svg>,
  user:    () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="6" cy="4" r="2"/><path d="M2 10c0-2 1.8-3 4-3s4 1 4 3"/></svg>,
  users:   () => <svg width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="5" cy="4.5" r="1.7"/><circle cx="9.5" cy="5" r="1.3"/><path d="M2 11c0-1.6 1.4-2.6 3-2.6s3 1 3 2.6M8 10.5c0-1.2 1-2 2-2s1 0 1.5.4"/></svg>,
  cred:    () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="1.5" y="1.5" width="9" height="9" rx="1.4"/><circle cx="4.5" cy="5" r="1.2"/><path d="M3 8h3M7 4.5h2M7 6.5h1.5"/></svg>,
  bell:    () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="M3 5a3 3 0 016 0v2.5l.8 1H2.2l.8-1V5z"/><path d="M5 10a1 1 0 002 0"/></svg>,
  list:    () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M2 3h8M2 6h8M2 9h8"/></svg>,
  ticket:  () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M1.5 4.5V3a1 1 0 011-1h7a1 1 0 011 1v1.5a1.2 1.2 0 000 2.5V8a1 1 0 01-1 1h-7a1 1 0 01-1-1V7a1.2 1.2 0 000-2.5z"/></svg>,
  gate:    () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M2 10V3l4-1.5L10 3v7"/><path d="M2 6h8M5 6v4M7 6v4"/></svg>,
  brief:   () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M2 3h8v7H2zM4 5h4M4 7h4"/></svg>,
  activity:() => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M1.5 6h2l1.5-4 2 8L8.5 6h2"/></svg>,
  gear:    () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3"><circle cx="6" cy="6" r="1.5"/><path d="M6 1v1.5M6 9.5V11M11 6h-1.5M2.5 6H1M9.5 2.5l-1 1M3.5 8.5l-1 1M9.5 9.5l-1-1M3.5 3.5l-1-1"/></svg>,
  inbox:   () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M1.5 6.5L3 3h6l1.5 3.5V9.5a1 1 0 01-1 1H2.5a1 1 0 01-1-1V6.5zM1.5 6.5h3l1 1.5h1l1-1.5h3"/></svg>,
  back:    () => <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M9 3l-4 4 4 4"/></svg>,
  download:() => <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="M5.5 1.5v6.5M3 6l2.5 2.5L8 6M2 9.5h7"/></svg>,
  edit:    () => <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M2 9V7.5L7 2.5L8.5 4L3.5 9H2z"/></svg>,
  link:    () => <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M4.5 6.5L6.5 4.5M3.2 7.8L2 9c-.7.7-.7 1.8 0 2.5s1.8 0 2.5-.7M7.8 3.2L9 2c.7-.7 1.8-.7 2.5 0M6 0c.7 0 1.3.3 1.7.7l-.7.7"/></svg>,
  open:    () => <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M5.5 1H9v3.5M9 1L5 5M4 2H2v6h6V6"/></svg>,
  flag:    () => <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M2.5 1.5v8M2.5 1.8c2.4-1.2 3.6 1.2 6 0v4c-2.4 1.2-3.6-1.2-6 0z"/></svg>,
};

// ───────── Sample data ─────────
const ATTENDEES = [
  { id: 'AT-1248', name: 'Lina Brandt',          sec: 'Mainstage Crew · Stage Manager', status: 'pending',    items: ['vip','parking','meal'],    date: 'Jun 14', related: 1 },
  { id: 'AT-1247', name: 'Marcus Brandt',        sec: 'Mainstage Crew · Logistics',     status: 'pending',    items: ['parking'],                 date: 'Jun 14', related: 1 },
  { id: 'AT-1244', name: 'Dr. Hannah Aelbrecht', sec: 'Speaker · Keynote',              status: 'pending',    items: ['vip'],                      date: 'Jun 13' },
  { id: 'AT-1239', name: 'Sebastián Quiroga',    sec: 'Press · El País',                status: 'approved',   items: ['press'],                    date: 'Jun 12' },
  { id: 'AT-1235', name: 'Kofi Asante',          sec: 'Sponsor · Northwind',            status: 'approved',   items: ['vip','parking'],            date: 'Jun 11' },
  { id: 'AT-1228', name: 'Ana Reyes',            sec: 'Staff · Production',             status: 'issued',     items: ['crew','meal'],              date: 'Jun 09' },
  { id: 'AT-1225', name: 'David Okafor',         sec: 'Speaker · Panel B',              status: 'issued',     items: ['vip'],                      date: 'Jun 08' },
  { id: 'AT-1218', name: 'Mei Lin Chen',         sec: 'Sponsor · Kasai Labs',           status: 'checked-in', items: ['vip'],                      date: 'Today 14:02' },
  { id: 'AT-1214', name: 'Inês Carvalho',        sec: 'Volunteer · Greeters',           status: 'checked-in', items: ['crew'],                     date: 'Today 13:48' },
  { id: 'AT-1208', name: 'Yuki Tanaka',          sec: 'Guest · Day Pass',               status: 'checked-in', items: ['day pass'],                 date: 'Today 13:22' },
];

const GROUPS = [
  { key: 'pending',    label: 'Pending review', count: 3, ids: ['AT-1248','AT-1247','AT-1244'] },
  { key: 'approved',   label: 'Approved',       count: 2, ids: ['AT-1239','AT-1235'] },
  { key: 'issued',     label: 'Issued',         count: 2, ids: ['AT-1228','AT-1225'] },
  { key: 'checked-in', label: 'Checked in',     count: 3, ids: ['AT-1218','AT-1214','AT-1208'] },
];

// ───────── Avatar (initials) ─────────
const AV_COLORS = [
  ['#F4D9B0','#8A5A12'], ['#D9E8F4','#1A5FBF'], ['#E1F2DC','#2E7D32'],
  ['#F4D9D9','#A12525'], ['#E4DAF4','#4348A8'], ['#F2E4D9','#8A5A12'],
];
const Av = ({ name, size = 22 }) => {
  const initials = name.split(' ').filter(p => /^[A-Z]/.test(p)).slice(0,2).map(p => p[0]).join('') || name.slice(0,2).toUpperCase();
  const h = name.split('').reduce((a,c)=>a+c.charCodeAt(0),0) % AV_COLORS.length;
  const [bg, fg] = AV_COLORS[h];
  return <span style={{ width: size, height: size, borderRadius: '50%', background: bg, color: fg, display: 'grid', placeItems: 'center', fontWeight: 600, fontSize: size * 0.42, flex: `0 0 ${size}px` }}>{initials}</span>;
};

// ───────── StatusBadge / StatusIcon ─────────
const STATUS_LABEL = {
  pending: 'Pending review',
  approved: 'Approved',
  issued: 'Issued',
  'checked-in': 'Checked in',
  declined: 'Declined',
  partial: 'Partially issued',
  revoked: 'Revoked',
  neutral: 'Neutral',
};
const StatusBadge = ({ status = 'pending', label, dot = true, ...rest }) => (
  <span className={`sbadge ${status}`} data-component="StatusBadge" data-variant={status} {...rest}>
    {dot && <i className="ds"/>}
    {label ?? STATUS_LABEL[status]}
  </span>
);
const StatusIcon = ({ status = 'pending', ...rest }) => (
  <span className={`sicon ${status}`} data-component="StatusIcon" data-variant={status} {...rest}>
    {status === 'pending'    && <svg width="8" height="8" viewBox="0 0 8 8" fill="currentColor"><circle cx="4" cy="4" r="3"/></svg>}
    {status === 'approved'   && <svg width="9" height="9" viewBox="0 0 9 9" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1.6 4.5l2 2 4-4"/></svg>}
    {status === 'issued'     && <svg width="9" height="9" viewBox="0 0 9 9" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1.6 4.5l2 2 4-4"/></svg>}
    {status === 'checked-in' && <svg width="9" height="9" viewBox="0 0 9 9" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1.6 4.5l2 2 4-4"/></svg>}
    {status === 'declined'   && <svg width="9" height="9" viewBox="0 0 9 9" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 2l5 5M7 2l-5 5"/></svg>}
    {status === 'partial'    && <svg width="8" height="8" viewBox="0 0 8 8"><path d="M4 1a3 3 0 100 6V1z" fill="currentColor"/><circle cx="4" cy="4" r="3" fill="none" stroke="currentColor" strokeWidth="1.2"/></svg>}
    {status === 'revoked'    && <svg width="9" height="9" viewBox="0 0 9 9" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 4.5h5"/></svg>}
  </span>
);

// ───────── Meta pill ─────────
const META = {
  vip:      { ic: <I.vip/>,     cls: 'vip',     label: 'VIP' },
  parking:  { ic: <I.parking/>, cls: 'parking', label: 'Parking' },
  meal:     { ic: <I.meal/>,    cls: 'meal',    label: 'Meal' },
  press:    { ic: <I.cred/>,    cls: '',        label: 'Press' },
  crew:     { ic: <I.cred/>,    cls: '',        label: 'Crew' },
  'day pass': { ic: <I.pass/>,  cls: '',        label: 'Day pass' },
};
const Meta = ({ kind, label, count }) => {
  const m = META[kind] || { ic: <I.user/>, cls: '', label: kind };
  return (
    <span className={`meta-pill ${m.cls}`}>
      <span className="ic">{m.ic}</span>
      {label ?? m.label}
      {count ? <b style={{ marginLeft: 3, fontWeight: 500 }}>×{count}</b> : null}
    </span>
  );
};

// ───────── Event Sidebar ─────────
const EventSidebar = ({ variant = 'ActiveAttendees', state, collapsed }) => {
  const isCollapsed = variant === 'Collapsed' || collapsed;
  const settingsOpen = variant === 'NestedSettingsOpen';
  const checkinActive = variant === 'CheckIn';
  const attendeesActive = !checkinActive && (variant === 'ActiveAttendees' || variant === 'Default' || variant === 'NestedSettingsOpen' || variant === 'MobileDrawer');
  return (
    <aside className={`sb ${isCollapsed ? 'collapsed' : ''}`} data-component="EventSidebar" data-variant={variant} data-state={state}>
      <div className="sb-event" title="Mainstage Fest 2026">
        <span className="ws-mark">M</span>
        <span className="sb-event-name">Mainstage Fest 2026</span>
        <span className="sb-event-chev"><I.chev/></span>
      </div>

      <div className="sb-section">
        <div className="sb-section-h">Event</div>
        <div className={`sb-link ${state==='dashboardHover' ? 'hover' : ''}`}><span className="ic"><I.activity/></span><span className="label">Dashboard</span></div>
        <div className="sb-link"><span className="ic"><I.brief/></span><span className="label">Briefings</span><span className="badge">4</span></div>
      </div>

      <div className="sb-section">
        <div className="sb-section-h">Access</div>
        <div className={`sb-link ${attendeesActive ? 'active' : ''} ${attendeesActive ? 'open' : ''}`} aria-expanded={attendeesActive}>
          <span className="ic"><I.users/></span><span className="label">Attendees</span><span className="badge">128</span><span className="chev"><I.caret/></span>
        </div>
        {attendeesActive && (
          <div className="sb-sublist">
            <div className="sb-link active"><span className="label">Guests</span><span className="badge">10</span></div>
            <div className="sb-link"><span className="label">Speakers</span><span className="badge">14</span></div>
            <div className="sb-link"><span className="label">Sponsors</span><span className="badge">22</span></div>
            <div className="sb-link"><span className="label">Press</span><span className="badge">8</span></div>
            <div className="sb-link"><span className="label">Staff & Crew</span><span className="badge">74</span></div>
          </div>
        )}
        <div className="sb-link"><span className="ic"><I.cred/></span><span className="label">Credentials</span></div>
        <div className="sb-link"><span className="ic"><I.parking/></span><span className="label">Parking</span></div>
        <div className="sb-link"><span className="ic"><I.meal/></span><span className="label">Meal vouchers</span></div>
      </div>

      <div className="sb-section">
        <div className="sb-section-h">Operations</div>
        <div className={`sb-link ${checkinActive ? 'active' : ''}`}><span className="ic"><I.gate/></span><span className="label">Check-in</span>{checkinActive && <span className="badge">42</span>}</div>
        <div className="sb-link"><span className="ic"><I.list/></span><span className="label">Activity log</span></div>
        <div className={`sb-link ${settingsOpen ? 'open' : ''}`} aria-expanded={settingsOpen}><span className="ic"><I.gear/></span><span className="label">Settings</span><span className="chev"><I.caret/></span></div>
        {settingsOpen && (
          <div className="sb-sublist">
            <div className="sb-link"><span className="label">Guestlists</span></div>
            <div className="sb-link"><span className="label">Items</span></div>
            <div className="sb-link"><span className="label">Members</span></div>
            <div className="sb-link"><span className="label">Workspace</span></div>
          </div>
        )}
      </div>

      <div className="sb-spacer"/>

      <div className="sb-foot">
        <span className="av">JR</span>
        <span className="nm">Jules R.</span>
      </div>
    </aside>
  );
};

// ───────── Floating panel + topbar + body wrapper ─────────
const FloatingPanel = ({ variant = 'FullWidthPanel', state, children, style }) => (
  <section className="panel" data-component="FloatingPanel" data-variant={variant} data-state={state} style={style}>{children}</section>
);

const PanelTopbar = ({ variant = 'DesktopListOnly', crumbs, count, right }) => (
  <div className="ptop" data-component="PanelTopbar" data-variant={variant}>
    <div className="crumbs">
      {crumbs.map((c,i) => (
        <React.Fragment key={i}>
          {i > 0 && <span className="crumb-sep"><I.caret/></span>}
          <span className={`crumb ${c.active ? 'active' : ''}`}>{c.label}</span>
        </React.Fragment>
      ))}
      {typeof count === 'number' && <span className="crumb-count">{count}</span>}
    </div>
    <div className="grow"/>
    {right}
  </div>
);

// ───────── Attendees toolbar ─────────
const AttendeesToolbar = ({ variant = 'DesktopDefault', state, searchValue = '', searchFocused, activeFilters = [] }) => (
  <div className="tbar" data-component="AttendeesToolbar" data-variant={variant} data-state={state}>
    <div className="tbar-row">
      <div className="tb-search">
        <span className="ic-l"><I.search/></span>
        <input className={searchFocused ? 'focused' : ''} placeholder="Search name, email, ID…" defaultValue={searchValue} readOnly/>
        <span className="ic-r"><span className="kbd">/</span></span>
      </div>
      <div className="tb-grp">
        <button className={`tb-btn ${activeFilters.length ? 'has-value outlined' : ''}`} data-component="FilterChip" data-variant="ToolbarButton"><span className="ic"><I.filter/></span>Filter{activeFilters.length>0 && <span className="v-count">{activeFilters.length}</span>}<span className="ch"><I.chev/></span></button>
        <button className="tb-btn"><span className="ic"><I.sort/></span>Sort<span className="ch"><I.chev/></span></button>
        <button className="tb-btn has-value"><span className="ic"><I.group/></span>Group <span className="group-val">Status</span><span className="ch"><I.chev/></span></button>
        <button className="tb-btn"><span className="ic"><I.display/></span>Display<span className="ch"><I.chev/></span></button>
      </div>
      <button className="tb-icon" title="Refresh"><I.activity/></button>
      <button className="create-btn">New attendee <span className="kbd">N</span></button>
    </div>
    {activeFilters.length > 0 && (
      <div className="tbar-row row-chips">
        <div className="chips-row">
          {activeFilters.map((f, i) => (
            <span key={i} className={`chip ${f.disabled ? 'disabled' : ''}`}>
              {f.dot && <i className={`dot ${f.dot}`}/>}
              {f.k && <span className="k">{f.k}:</span>}
              {f.label}
              {f.count && <span style={{ marginLeft: 4, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>{f.count}</span>}
              <span className="x"><I.x/></span>
            </span>
          ))}
          <span className="summary"><b>{ATTENDEES.length}</b> of <b>128</b> attendees</span>
          <button className="clear-all">Clear</button>
        </div>
      </div>
    )}
  </div>
);

// ───────── Attendee row ─────────
const AttendeeRow = ({ a, state, checked, selected, focused, hover, mobile, withRelated }) => {
  const classes = ['ar'];
  if (checked) classes.push('checked');
  if (selected) classes.push('selected');
  if (focused) classes.push('focused');
  if (hover) classes.push('hover');
  if (mobile) classes.push('mobile');

  if (mobile) {
    return (
      <div className={classes.join(' ')} data-component="AttendeeRow" data-variant="Mobile" data-state={state}>
        <span className={`chk ${checked ? 'on' : ''}`}>{checked && <I.check/>}</span>
        <div className="col">
          <div className="row1">
            <Av name={a.name} size={26}/>
            <div style={{ display:'flex', flexDirection:'column', minWidth:0 }}>
              <span className="nm">{a.name}</span>
              <span className="sec">{a.sec}</span>
            </div>
          </div>
          <div className="row2">
            <StatusBadge status={a.status}/>
            {a.items.slice(0,3).map(k => <Meta key={k} kind={k}/>)}
            {a.related && <Meta kind="related" label={`+${a.related} related`}/>}
          </div>
        </div>
        <span className="date" style={{ alignSelf:'center' }}>{a.date}</span>
      </div>
    );
  }

  return (
    <div className={classes.join(' ')} data-component="AttendeeRow" data-variant={state || 'Default'} data-state={state}>
      <span className={`chk ${checked ? 'on' : ''}`}>{checked && <I.check/>}</span>
      <span className="id">{a.id}</span>
      <StatusIcon status={a.status}/>
      <div className="title">
        <Av name={a.name}/>
        <span className="nm">{a.name}</span>
        <span className="sec">· {a.sec}</span>
      </div>
      <div className="ar-end">
        {a.items.map(k => <Meta key={k} kind={k}/>)}
        {(withRelated || a.related) && <Meta kind="related" label={`+${a.related || 1}`}/>}
        <span className="date">{a.date}</span>
      </div>
    </div>
  );
};

// ───────── Attendee group header ─────────
const AttendeeGroup = ({ group, collapsed, children, empty }) => (
  <div data-component="AttendeeGroup" data-variant={group.key === 'pending' ? 'PendingReview' : group.label.replace(/\s+/g,'')} data-state={collapsed ? 'collapsed' : 'expanded'}>
    <div className={`ag-head ${group.key} ${collapsed ? 'collapsed' : ''}`}>
      <span className="caret"><I.caret/></span>
      <StatusIcon status={group.key === 'pending' ? 'pending' : group.key}/>
      <span className="nm">{group.label}</span>
      <span className="ct">· {group.count}</span>
      <span className="grow"/>
      <span className="add"><I.plus/></span>
    </div>
    {!collapsed && children}
    {!collapsed && empty && (
      <div style={{ padding: '14px 28px', color: 'var(--text-muted)', fontSize: 12 }}>No attendees in this group.</div>
    )}
  </div>
);

// ───────── Quick fields ─────────
const QuickFields = ({ variant = 'CompleteData' }) => {
  const full = variant === 'CompleteData' || variant === 'Editable' || variant === 'ReadOnly' || variant === 'MobileStacked';
  return (
    <div data-component="QuickFields" data-variant={variant}>
      <div className="dp-sec-h">Details<span className="grow"/>{variant === 'Editable' && <button className="a">Save</button>}</div>
      <div className="qf">
        <div className="field"><div className="k">Email</div><div className={`v ${variant==='Editable' ? 'edit' : ''}`}>lina.brandt@mainstage.co</div></div>
        <div className="field"><div className="k">Phone</div><div className={`v ${variant==='Editable' ? 'edit' : ''}`}>+49 30 555 0188</div></div>
        <div className="field"><div className="k">Company</div><div className={`v ${variant==='Editable' ? 'edit' : ''}`}>Mainstage GmbH</div></div>
        <div className="field"><div className="k">Role</div><div className={`v ${variant==='Editable' ? 'edit' : ''}`}>Stage Manager</div></div>
        <div className="field"><div className="k">Submitted by</div><div className="v">Jules R. · Jun 14, 10:24</div></div>
        <div className="field"><div className="k">Dietary</div>
          {full && variant !== 'MissingOptionalFields'
            ? <div className="v">Vegetarian · No nuts</div>
            : <div className="v muted">— Not provided</div>}
        </div>
        <div className="field"><div className="k">T-shirt</div>
          {variant === 'MissingOptionalFields'
            ? <div className="v muted">— Not provided</div>
            : <div className="v">M</div>}
        </div>
        <div className="field"><div className="k">Arrival</div><div className="v">Jun 18 · 09:00 (ground entrance)</div></div>
      </div>
    </div>
  );
};

// ───────── Assigned items section ─────────
const AssignedItemsSection = ({ variant = 'PendingItems' }) => {
  let items = [];
  if (variant === 'Empty') items = [];
  else if (variant === 'PendingItems') items = [
    { kind: 'vip',     name: 'VIP credential',      meta: 'Tier 1 · Backstage A · Riser', status: 'pending' },
    { kind: 'parking', name: 'Parking pass',         meta: 'Lot A · Saturday + Sunday',    status: 'pending' },
    { kind: 'meal',    name: 'Meal voucher',         meta: '3 days · Catering deck',       status: 'pending' },
  ];
  else if (variant === 'ApprovedItems') items = [
    { kind: 'vip', name: 'VIP credential', meta: 'Approved by D. Park · Jun 11', status: 'approved' },
    { kind: 'parking', name: 'Parking pass', meta: 'Lot A · Saturday', status: 'approved' },
  ];
  else if (variant === 'PartiallyIssuedItems') items = [
    { kind: 'vip', name: 'VIP credential', meta: 'Issued · #VIP-0421', status: 'issued' },
    { kind: 'parking', name: 'Parking pass', meta: '1 of 2 issued · pickup on-site', status: 'partial' },
    { kind: 'meal', name: 'Meal voucher', meta: 'Awaiting catering sync', status: 'pending' },
  ];
  else if (variant === 'AllIssued') items = [
    { kind: 'vip', name: 'VIP credential', meta: 'Issued · #VIP-0421 · Jun 17', status: 'issued' },
    { kind: 'parking', name: 'Parking pass', meta: 'Issued · #PRK-118', status: 'issued' },
    { kind: 'meal', name: 'Meal voucher', meta: 'Issued · 3 days', status: 'issued' },
  ];
  else if (variant === 'MobileStacked') items = [
    { kind: 'vip', name: 'VIP credential', meta: 'Tier 1 · Backstage A', status: 'pending' },
    { kind: 'parking', name: 'Parking pass', meta: 'Lot A · Sat + Sun', status: 'pending' },
  ];

  return (
    <div data-component="AssignedItemsSection" data-variant={variant}>
      <div className="dp-sec-h">Assigned items<span className="grow"/><button className="a">+ Assign</button></div>
      {items.length === 0 ? (
        <div className="empty">
          <div className="ic-wrap"><I.ticket/></div>
          <div className="ttl">No items assigned</div>
          <div className="sub">Assign a credential, parking pass or meal voucher to this attendee.</div>
          <div className="acts"><button className="btn sm">+ Assign item</button></div>
        </div>
      ) : (
        <div className="aitems">
          {items.map((it, idx) => (
            <div key={idx} className={`aitem ${it.status === 'declined' ? 'declined' : ''}`} data-component="AssignedItemRow" data-variant={`${it.kind}-${it.status}`}>
              <span className="ic">{(META[it.kind] && META[it.kind].ic) || <I.ticket/>}</span>
              <div className="info">
                <div className="nm">{it.name}</div>
                <div className="meta">{it.meta}</div>
              </div>
              <StatusBadge status={it.status === 'partial' ? 'partial' : it.status}/>
              <button className="more"><I.more/></button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ───────── Detail tabs ─────────
const DetailTabs = ({ active = 'Overview', counts = {} }) => {
  const tabs = [
    { k: 'Overview', label: 'Overview' },
    { k: 'Items',    label: 'Items',    ct: counts.items },
    { k: 'Notes',    label: 'Notes',    ct: counts.notes },
    { k: 'Activity', label: 'Activity', ct: counts.activity },
  ];
  return (
    <nav className="dp-tabs" data-component="DetailTabs" data-variant={`${active}Active`}>
      {tabs.map(t => (
        <span key={t.k} className={`dp-tab ${active === t.k ? 'active' : ''}`}>{t.label}{t.ct ? <span className="ct">{t.ct}</span> : null}</span>
      ))}
    </nav>
  );
};

// ───────── Detail header ─────────
const AttendeeDetailHeader = ({ a, variant = 'DesktopPending', state, compact, mobile, related, actions }) => (
  <header className={`dp-head ${compact ? 'compact' : ''}`} data-component="AttendeeDetailHeader" data-variant={variant} data-state={state}>
    <Av name={a.name} size={compact ? 32 : 40}/>
    <div className="info">
      <div className="nm">{a.name}</div>
      <div className="sub">{a.sec} · {a.id}</div>
      <div className="pills">
        <StatusBadge status={a.status}/>
        {a.items.map(k => <Meta key={k} kind={k}/>)}
        {related && <Meta kind="related" label={`Related · Marcus B.`}/>}
      </div>
    </div>
    {actions !== false && (
      <div className="acts">
        <button className="icon-btn bordered" title="Open in new tab"><I.open/></button>
        <button className="icon-btn bordered" title="More"><I.more/></button>
      </div>
    )}
  </header>
);

// ───────── Detail action bar ─────────
const DetailActionBar = ({ variant = 'PendingReviewDesktop', loading }) => {
  if (loading) return (
    <div className="actbar"><div className="sk" style={{ height: 18, width: 120 }}/><div className="grow"/><div className="sk" style={{ height: 28, width: 90 }}/><div className="sk" style={{ height: 28, width: 110 }}/></div>
  );
  if (variant === 'ApprovedDesktop') return (
    <div className="actbar" data-component="DetailActionBar" data-variant="ApprovedDesktop">
      <span style={{ color:'var(--text-muted)', fontSize: 11.5 }}>Approved · Jun 11 by D. Park</span>
      <div className="grow"/>
      <button className="btn ghost">Revoke</button>
      <button className="btn">Issue credentials →</button>
    </div>
  );
  if (variant === 'ReadOnly') return (
    <div className="actbar" data-component="DetailActionBar" data-variant="ReadOnly">
      <span style={{ color:'var(--text-muted)', fontSize: 11.5 }}>Read-only · You can view but not change this attendee</span>
      <div className="grow"/>
      <button className="btn disabled" disabled>Approve</button>
    </div>
  );
  if (variant === 'PendingReviewMobileSticky') return (
    <div className="m-actbar" data-component="DetailActionBar" data-variant="PendingReviewMobileSticky">
      <button className="btn ghost danger" style={{ flex: 1 }}>Decline</button>
      <button className="btn primary" style={{ flex: 2 }}>Approve attendee →</button>
    </div>
  );
  return (
    <div className="actbar" data-component="DetailActionBar" data-variant="PendingReviewDesktop">
      <span style={{ color:'var(--text-muted)', fontSize: 11.5 }}>3 items pending review · Submitted Jun 14</span>
      <div className="grow"/>
      <button className="btn ghost">Request changes</button>
      <button className="btn danger">Decline</button>
      <button className="btn primary">Approve →</button>
    </div>
  );
};

// ───────── Empty state ─────────
const EmptyState = ({ variant = 'NoAttendeeSelected', actions }) => {
  const M = {
    NoAttendeeSelected: { ic: <I.users/>,  ttl: 'No attendee selected', sub: 'Choose someone from the list to open their workspace.' },
    NoAttendeesFound:   { ic: <I.search/>, ttl: 'No matching attendees', sub: 'Try a different search or clear your filters.' },
    NoNotes:            { ic: <I.brief/>,  ttl: 'No notes yet',          sub: 'Add a note to share context with the rest of the access team.' },
    NoActivity:         { ic: <I.activity/>,ttl: 'No activity yet',      sub: 'Approvals, edits and check-ins will show up here.' },
    NoAssignedItems:    { ic: <I.ticket/>, ttl: 'No items assigned',    sub: 'Assign a credential, parking pass or meal voucher to this attendee.' },
  }[variant] || {};
  return (
    <div className="empty" data-component="EmptyState" data-variant={variant}>
      <div className="ic-wrap">{M.ic}</div>
      <div className="ttl">{M.ttl}</div>
      <div className="sub">{M.sub}</div>
      {actions !== false && <div className="acts">{actions || <><button className="btn sm">Clear filters</button><button className="btn sm ghost">Adjust search</button></>}</div>}
    </div>
  );
};

// ───────── Skeleton state ─────────
const SkeletonState = ({ variant = 'AttendeeListLoading' }) => {
  if (variant === 'AttendeeListLoading') return (
    <div data-component="SkeletonState" data-variant={variant}>
      <div className="ag-head pending"><span className="caret"/><span className="sk" style={{ width: 110, height: 12 }}/></div>
      {Array.from({ length: 8 }).map((_,i) => (
        <div key={i} className="sk-row">
          <span className="sk" style={{ width: 14 }}/>
          <span className="sk" style={{ width: 50 }}/>
          <span className="sk" style={{ width: 14, height: 14, borderRadius: 99 }}/>
          <span className="sk" style={{ width: `${50 + (i*7)%30}%` }}/>
          <span className="sk" style={{ width: 56 }}/>
        </div>
      ))}
    </div>
  );
  if (variant === 'AttendeeDetailLoading') return (
    <div data-component="SkeletonState" data-variant={variant} style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
        <span className="sk" style={{ width: 40, height: 40, borderRadius: '50%' }}/>
        <div style={{ flex: 1 }}>
          <span className="sk" style={{ width: '60%', height: 14 }}/>
          <div style={{ height: 6 }}/>
          <span className="sk" style={{ width: '40%', height: 11 }}/>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 6 }}>
        <span className="sk" style={{ width: 80, height: 22, borderRadius: 99 }}/>
        <span className="sk" style={{ width: 60, height: 22, borderRadius: 99 }}/>
        <span className="sk" style={{ width: 70, height: 22, borderRadius: 99 }}/>
      </div>
      <span className="sk" style={{ height: 1, marginTop: 8 }}/>
      <span className="sk" style={{ width: '30%', height: 12 }}/>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        {Array.from({ length: 6 }).map((_,i) => <span key={i} className="sk" style={{ height: 28 }}/>)}
      </div>
      <span className="sk" style={{ width: '30%', height: 12, marginTop: 8 }}/>
      {Array.from({ length: 3 }).map((_,i) => <span key={i} className="sk" style={{ height: 36 }}/>)}
    </div>
  );
  if (variant === 'ToolbarLoading') return (
    <div data-component="SkeletonState" data-variant={variant} className="tbar">
      <div className="tbar-row">
        <span className="sk" style={{ height: 30, flex: 1, maxWidth: 360, borderRadius: 7 }}/>
        <span className="sk" style={{ height: 30, width: 70, borderRadius: 7 }}/>
        <span className="sk" style={{ height: 30, width: 70, borderRadius: 7 }}/>
        <span className="sk" style={{ height: 30, width: 90, borderRadius: 7 }}/>
        <div style={{ flex: 1 }}/>
        <span className="sk" style={{ height: 30, width: 120, borderRadius: 7 }}/>
      </div>
    </div>
  );
  if (variant === 'MobileDetailLoading') return (
    <div data-component="SkeletonState" data-variant={variant} style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        <span className="sk" style={{ width: 36, height: 36, borderRadius: '50%' }}/>
        <div style={{ flex: 1 }}>
          <span className="sk" style={{ width: '70%', height: 14 }}/>
          <div style={{ height: 6 }}/>
          <span className="sk" style={{ width: '50%', height: 11 }}/>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 6 }}>
        {Array.from({ length: 3 }).map((_,i) => <span key={i} className="sk" style={{ height: 22, flex: 1, borderRadius: 99 }}/>)}
      </div>
      {Array.from({ length: 5 }).map((_,i) => <span key={i} className="sk" style={{ height: 30 }}/>)}
    </div>
  );
  return null;
};

// ───────── Helpers used across frame files ─────────
const byId = (id) => ATTENDEES.find(a => a.id === id);

Object.assign(window, {
  I, ATTENDEES, GROUPS, byId, Av, META,
  StatusBadge, StatusIcon, Meta,
  EventSidebar, FloatingPanel, PanelTopbar, AttendeesToolbar,
  AttendeeRow, AttendeeGroup,
  AttendeeDetailHeader, DetailTabs, QuickFields, AssignedItemsSection, DetailActionBar,
  EmptyState, SkeletonState,
});
