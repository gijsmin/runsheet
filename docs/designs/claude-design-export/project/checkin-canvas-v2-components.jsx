// checkin-canvas-v2-components.jsx
// Search-first, date-aware check-in primitives (v2). Reuses attendees
// primitives (Av, Meta, StatusBadge, StatusIcon, FloatingPanel, PanelTopbar,
// EventSidebar, EmptyState, SkeletonState) and a few v1 ones (CI icons,
// CIBadge, ActivityLog/LogItem, RemarkComposer). New v2 surfaces are c2-*.

// ───────── Event days ─────────
const DAYS = [
  { key: 'fri', dow: 'Fri', num: '13', label: 'Fri 13 Jun', short: 'Fri 13' },
  { key: 'sat', dow: 'Sat', num: '14', label: 'Sat 14 Jun', short: 'Sat 14' },
  { key: 'sun', dow: 'Sun', num: '15', label: 'Sun 15 Jun', short: 'Sun 15' },
  { key: 'all', dow: 'All', num: '',   label: 'All dates',  short: 'All' },
];
const DAY_LABEL = { fri: 'Fri 13 Jun', sat: 'Sat 14 Jun', sun: 'Sun 15 Jun', all: 'All dates' };

// ───────── People (per-date status + date-scoped items) ─────────
// days[key]: { t:'in'|'out'|'na', time?, gate?, by? }
// items: { name, icon, scope:'full'|'fri'|'sat'|'sun', req, ret, qty, st:'none'|'issued'|'revoked', id }
const C2 = {
  noah: {
    id: 'TK-3390', name: 'Noah Jansen', role: 'Crew', org: 'Stagehands Co.', list: 'Crew · Backstage', access: 'Backstage A',
    days: { fri: { t: 'na' }, sat: { t: 'out' }, sun: { t: 'out' } },
    items: [
      { name: 'Crew wristband', icon: 'crew', scope: 'full', req: true, st: 'none' },
      { name: 'Radio handset', icon: 'radio', scope: 'sat', ret: true, st: 'none', id: 'RAD-12' },
      { name: 'Meal voucher', icon: 'meal', scope: 'sat', qty: 2, st: 'none' },
    ],
  },
  emma: {
    id: 'TK-4821', name: 'Emma de Vries', role: 'Guest', org: 'de Vries Group', list: 'Main Guestlist', access: 'GA + VIP deck', vip: true,
    days: { fri: { t: 'in', time: '19:30', gate: 'Gate A', by: 'A. Reyes' }, sat: { t: 'in', time: '14:02', gate: 'Gate A', by: 'Jules R.' }, sun: { t: 'out' } },
    items: [
      { name: 'VIP credential', icon: 'vip', scope: 'full', req: true, st: 'issued', id: 'VIP-0421' },
      { name: 'Parking pass', icon: 'parking', scope: 'fri', st: 'issued', id: 'PRK-118' },
      { name: 'Welcome gift', icon: 'gift', scope: 'sat', st: 'none' },
    ],
  },
  daan: {
    id: 'TK-2245', name: 'Daan Meijer', role: 'Volunteer', org: 'Mainstage Crew', list: 'Volunteers', access: 'Back of house',
    days: { fri: { t: 'na' }, sat: { t: 'out' }, sun: { t: 'na' } },
    items: [
      { name: 'Meal voucher', icon: 'meal', scope: 'sat', qty: 2, st: 'issued' },
      { name: 'Radio handset', icon: 'radio', scope: 'sat', ret: true, st: 'none', id: 'RAD-44' },
      { name: 'Volunteer tee', icon: 'shirt', scope: 'full', st: 'none' },
    ],
  },
  sophie: {
    id: 'TK-5107', name: 'Sophie Bakker', role: 'Artist', org: 'Independent', list: 'Artist · Mainstage', access: 'Stage + Backstage', vip: true, warn: 'briefing',
    days: { fri: { t: 'na' }, sat: { t: 'out' }, sun: { t: 'out' } },
    items: [
      { name: 'Artist pass', icon: 'vip', scope: 'full', req: true, st: 'none' },
      { name: 'Backstage pass', icon: 'cred', scope: 'sat', req: true, st: 'none' },
    ],
  },
  mei: {
    id: 'TK-7702', name: 'Mei Lin Chen', role: 'Sponsor', org: 'Kasai Labs', list: 'Sponsors', access: 'GA + Sponsor lounge',
    days: { fri: { t: 'in', time: '18:05', gate: 'Gate C', by: 'D. Park' }, sat: { t: 'out' }, sun: { t: 'na' } },
    items: [
      { name: 'Sponsor credential', icon: 'cred', scope: 'full', req: true, st: 'issued', id: 'SPN-220' },
      { name: 'Parking pass', icon: 'parking', scope: 'sat', st: 'none' },
    ],
  },
  lisa: {
    id: 'TK-6680', name: 'Lisa van Dijk', role: 'Press', org: 'Northwind', list: 'Press', access: 'Press pit', dupe: 2, warn: 'dupe',
    days: { fri: { t: 'na' }, sat: { t: 'out' }, sun: { t: 'na' } },
    items: [{ name: 'Press credential', icon: 'cred', scope: 'full', req: true, st: 'none' }],
  },
  lisa2: {
    id: 'TK-6912', name: 'Lisa van Dijk', role: 'Guest', org: 'Kasai Labs', list: 'Main Guestlist', access: 'GA', dupe: 2,
    days: { fri: { t: 'na' }, sat: { t: 'in', time: '13:10', gate: 'Gate B', by: 'A. Reyes' }, sun: { t: 'na' } },
    items: [{ name: 'Day pass', icon: 'pass', scope: 'sat', st: 'issued', id: 'DAY-88' }],
  },
  omar: {
    id: 'TK-1180', name: 'Omar Haddad', role: 'Guest', org: 'El Faro', list: 'Press', access: '—', warn: 'revoked',
    days: { fri: { t: 'na' }, sat: { t: 'out' }, sun: { t: 'na' } },
    items: [{ name: 'Press credential', icon: 'cred', scope: 'full', req: true, st: 'revoked' }],
  },
};
const C2_ORDER = ['noah', 'daan', 'sophie', 'mei', 'emma', 'lisa', 'lisa2', 'omar'];

// item icons
const ITEM_IC = { crew: <I.cred/>, radio: <CI.radio/>, meal: <I.meal/>, vip: <I.vip/>, parking: <I.parking/>, cred: <I.cred/>, shirt: <CI.shirt/>, pass: <I.pass/>, gift: <CI.remark/> };

// ───────── Helpers ─────────
const dayStat = (p, day) => (day === 'all' ? null : (p.days[day] || { t: 'na' }));
const itemValid = (it, day) => day === 'all' || it.scope === 'full' || it.scope === day;
const issuedCount = (p, day) => {
  const valid = p.items.filter(it => itemValid(it, day) && it.st !== 'revoked');
  const issued = valid.filter(it => it.st === 'issued').length;
  return { issued, total: valid.length };
};

// ───────── Day selector (segmented) ─────────
const DaySelector = ({ value = 'sat', mini }) => (
  <div className="c2-days" data-component="CheckInDateSelector" data-variant={mini ? 'mini' : 'default'} role="tablist">
    {DAYS.map(d => (
      <div key={d.key} className={`c2-day ${d.key === value ? 'on' : ''}`} role="tab" aria-selected={d.key === value}>
        {d.key === 'all'
          ? <span className="dnum" style={{ fontSize: 12 }}>All</span>
          : <><span className="dow">{d.dow}</span><span className="dnum">{d.num}</span></>}
      </div>
    ))}
  </div>
);

// ───────── Search field ─────────
const C2Search = ({ value = '', focused, placeholder = 'Search attendee, email, company, ticket, or credential' }) => (
  <div className={`c2-search ${focused ? 'focused' : ''}`} data-component="CheckInSearchBar" data-state={focused ? 'focused' : 'default'}>
    <span className="ic-l"><I.search/></span>
    <input className={focused ? 'focused' : ''} value={value} placeholder={placeholder} readOnly/>
    <span className="ic-r"><span className="kbd">/</span></span>
  </div>
);

// ───────── Per-date progress strip (chosen stat treatment) ─────────
const ProgressStrip = ({ day = 'sat', checked = 42, total = 128, issues = 3, last = '14:06' }) => {
  const pct = Math.round((checked / total) * 100);
  return (
    <div className="c2-prog" data-component="CheckInProgressStrip" data-variant="per-date">
      <div className="top">
        <span className="d">{DAY_LABEL[day]}</span>
        <span className="grow"/>
        <span className="pct">{checked} / {total}</span>
      </div>
      <div className="meter"><div className="fill" style={{ width: `${pct}%` }}/></div>
      <div className="stats">
        <span className="s"><i className="dt" style={{ background: 'var(--accent-primary)' }}/><b>{checked}</b> in</span>
        <span className="s"><i className="dt" style={{ background: '#F2C94C' }}/><b>{total - checked}</b> pending</span>
        <span className="s"><i className="dt" style={{ background: '#EB5757' }}/><b>{issues}</b> issues</span>
        <span className="grow"/>
        <span className="s" style={{ color: 'var(--text-muted)' }}>Last {last}</span>
      </div>
    </div>
  );
};

// ───────── Header chips (alt stat treatment — option 2) ─────────
const HeaderChips = () => (
  <div className="c2-hchips" data-component="CheckInHeaderChips">
    <span className="c2-hchip"><i className="dt" style={{ background: 'var(--accent-primary)' }}/><b>42</b> in</span>
    <span className="c2-hchip"><i className="dt" style={{ background: '#F2C94C' }}/><b>79</b> pending</span>
    <span className="c2-hchip"><i className="dt" style={{ background: '#EB5757' }}/><b>3</b> issues</span>
    <span className="c2-hchip-sep"/>
    <span className="c2-hchip"><i className="dt" style={{ background: 'var(--accent-soft-fg)' }}/><b>9</b> VIP in</span>
  </div>
);

// ───────── Status segmented + filters ─────────
const StatusSeg = ({ value = 'all' }) => (
  <div className="c2-seg" data-component="CheckInFilterBar" data-variant="status">
    {[['all', 'All', 128], ['out', 'Not in', 79, '#F2C94C'], ['in', 'Checked in', 42, 'var(--accent-primary)'], ['issues', 'Issues', 3, '#EB5757']].map(([k, l, ct, dot]) => (
      <span key={k} className={`s ${k === value ? 'on' : ''}`}>
        {dot && <i className="dt" style={{ background: dot }}/>}{l}<span className="ct">{ct}</span>
      </span>
    ))}
  </div>
);
const FilterGrid = ({ active = {} }) => {
  const F = [
    ['list', 'List', active.list], ['type', 'Type', active.type],
    ['access', 'Access area', active.access], ['item', 'Item status', active.item],
    ['warn', 'Warnings', active.warn], ['vip', 'VIP / flagged', active.vip],
  ];
  return (
    <div className="c2-fgrid" data-component="CheckInFilterBar" data-variant="dropdowns">
      {F.map(([k, l, v]) => (
        <button key={k} className={`c2-fbtn ${v ? 'on' : ''}`}>
          <span className="grow">{l}</span>{v ? <span className="vc">{v}</span> : <span className="ch"><I.chev/></span>}
        </button>
      ))}
    </div>
  );
};

// ───────── Result row ─────────
const ResultRow = ({ p, day = 'sat', selected }) => {
  const ds = dayStat(p, day);
  const denied = p.warn === 'revoked';
  const { issued, total } = issuedCount(p, day);
  const classes = ['c2-row'];
  if (selected) classes.push('selected');
  if (denied) classes.push('dimmed');
  return (
    <div className={classes.join(' ')} data-component="CheckInResultRow" data-state={selected ? 'selected' : 'default'} data-variant={denied ? 'revoked' : ds && ds.t === 'in' ? 'checked-in' : 'not-checked-in'}>
      <Av name={p.name} size={32}/>
      <div className="b">
        <div className="l1">
          <span className="nm">{p.name}</span>
          <span className="typ">{p.role}</span>
          {p.vip && <CIBadge status="vip" dot={false}/>}
          {p.dupe && <span className="c2-tag req" style={{ textTransform: 'none', fontWeight: 600 }}>2 matches</span>}
        </div>
        <div className="l2">
          <span className="sec">{p.list}</span>
          <span className="sep">·</span>
          <span className="sec">{p.org}</span>
        </div>
      </div>
      <div className="end">
        {denied
          ? <span className="warnflag deny"><CI.ban/> Revoked</span>
          : p.warn === 'briefing'
          ? <span className="warnflag"><CI.alert/> Briefing</span>
          : ds && ds.t === 'in'
          ? <span className="in-stamp" style={{ fontSize: 11 }}><span className="dotg" style={{ background: 'var(--accent-primary)' }}/>In {ds.time}</span>
          : ds && ds.t === 'na'
          ? <span style={{ fontSize: 10.5, color: 'var(--text-quiet)' }}>Off {DAYS.find(d => d.key === day).short}</span>
          : <CIBadge status="pending" dot/>}
        {!denied && total > 0 && (
          <span className={`c2-items-ind ${issued < total && p.items.some(it => it.req && itemValid(it, day) && it.st === 'none') ? 'miss' : ''}`}>
            <span className="bar"><span className="f" style={{ width: `${total ? (issued / total) * 100 : 0}%` }}/></span>
            {issued}/{total} items
          </span>
        )}
      </div>
    </div>
  );
};

// ───────── Detail: status header ─────────
const StatusHeader = ({ p, day = 'sat' }) => {
  const ds = dayStat(p, day);
  return (
    <div className="c2-dhead" data-component="AttendeeStatusHeader" data-variant={p.warn || (ds && ds.t)}>
      <Av name={p.name} size={46}/>
      <div className="info">
        <div className="nm">{p.name}{p.vip && <CIBadge status="vip" dot={false}/>}</div>
        <div className="sub">{p.role} · {p.org} · <span className="id">{p.id}</span></div>
        <div className="pills">
          <span className="meta-pill"><span className="ic"><I.list/></span>{p.list}</span>
          {p.access && p.access !== '—' && <span className="meta-pill"><span className="ic"><I.gate/></span>{p.access}</span>}
        </div>
      </div>
      <div className="acts">
        <button className="icon-btn bordered" title="Open profile"><I.open/></button>
        <button className="icon-btn bordered" title="More"><I.more/></button>
      </div>
    </div>
  );
};

// per-day check-in strip
const DayStrip = ({ p, sel = 'sat' }) => (
  <div className="c2-daystrip" data-component="DayCheckInStrip">
    {DAYS.filter(d => d.key !== 'all').map(d => {
      const s = p.days[d.key] || { t: 'na' };
      const cls = s.t === 'in' ? 'in' : s.t === 'na' ? 'out' : '';
      return (
        <div key={d.key} className={`c2-dchip ${cls} ${d.key === sel ? 'sel' : ''}`}>
          <span className="dl">{d.short}</span>
          <span className="st">
            {s.t === 'in' ? <><span className="tick"><svg width="7" height="7" viewBox="0 0 8 8" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1.5 4l1.8 1.8L6.5 2"/></svg></span>{s.time}</>
              : s.t === 'na' ? '—'
              : 'Not in'}
          </span>
        </div>
      );
    })}
  </div>
);

// ───────── Slim warning bar ─────────
const WarnBar = ({ tone = 'warn', icon, title, sub, actions }) => (
  <div className={`c2-warnbar ${tone}`} data-component="WarningBanner" data-variant={tone}>
    <span className="wic">{icon || (tone === 'deny' ? <CI.ban/> : tone === 'ok' ? <CI.check/> : tone === 'info' ? <CI.clock/> : <CI.alert/>)}</span>
    <div className="wb">
      <div className="wt">{title}</div>
      {sub && <div className="ws">{sub}</div>}
      {actions && <div className="wa">{actions}</div>}
    </div>
  </div>
);

// ───────── Primary check-in action ─────────
const C2Action = ({ variant = 'ready', day = 'sat', at, gate, by }) => {
  const dl = DAYS.find(d => d.key === day).short;
  if (variant === 'loading') return <button className="c2-go spin-wrap" data-component="CheckInAction" data-variant="loading" disabled><span className="spin"/> Checking in…</button>;
  if (variant === 'disabled') return <button className="c2-go disabled" data-component="CheckInAction" data-variant="disabled" disabled><span className="ic"><CI.ban/></span> Not on {dl} list</button>;
  if (variant === 'warn') return <button className="c2-go warn" data-component="CheckInAction" data-variant="warning"><span className="ic"><CI.alert/></span> Resolve warning first</button>;
  if (variant === 'done') return (
    <div className="c2-done-row" data-component="CheckInAction" data-variant="done">
      <div className="c2-go done"><span className="ring"><CI.check/></span> Checked in at {at || '14:06'}</div>
      <button className="c2-undo"><CI.undo/> Undo</button>
    </div>
  );
  return <button className="c2-go" data-component="CheckInAction" data-variant="ready"><span className="ic"><CI.bolt/></span> Check in for {dl}<span className="kbd">↵</span></button>;
};

// ───────── Date-scoped assigned item row ─────────
const C2ItemRow = ({ it, day = 'sat' }) => {
  const valid = itemValid(it, day);
  const revoked = it.st === 'revoked';
  const issued = it.st === 'issued';
  const unavail = !valid && !issued;
  const cls = ['c2-item'];
  if (issued) cls.push('issued');
  if (revoked) cls.push('revoked');
  if (unavail) cls.push('unavail');
  const scopeChip = it.scope === 'full'
    ? <span className="c2-scope-chip full"><i className="cd"/>Full event</span>
    : it.scope === day
    ? <span className="c2-scope-chip today"><i className="cd"/>{DAYS.find(d => d.key === it.scope).short} only</span>
    : <span className="c2-scope-chip other"><i className="cd"/>{DAYS.find(d => d.key === it.scope).short} only</span>;
  return (
    <div className={cls.join(' ')} data-component="AssignedItemRow" data-variant={revoked ? 'revoked' : issued ? 'issued' : unavail ? 'unavailable' : it.qty ? 'quantity' : 'issuable'}>
      <span className="ic">{ITEM_IC[it.icon] || <I.ticket/>}</span>
      <div className="info">
        <div className="top">
          <span className="nm">{it.name}</span>
          {it.req ? <span className="c2-tag req">Required</span> : null}
          {it.ret && <span className="c2-tag ret">Return</span>}
        </div>
        <div className="meta">
          {scopeChip}
          {issued && it.id && <span className="id">#{it.id}</span>}
          {issued && <span style={{ fontSize: 10.5, color: 'var(--c2-issued)', fontWeight: 600 }}>Issued</span>}
          {revoked && <span style={{ fontSize: 10.5, color: 'var(--c2-deny)', fontWeight: 600 }}>Revoked</span>}
          {unavail && <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Not valid for {DAYS.find(d => d.key === day).short}</span>}
        </div>
      </div>
      <div className="ctrl">
        {revoked ? <CIBadge status="revoked"/>
          : issued ? <span className="c2-issue-chk on"><CI.check/></span>
          : unavail ? <span style={{ fontSize: 10.5, color: 'var(--text-quiet)' }}>—</span>
          : it.qty ? <><QtyStepper n={it.qty}/><button className="c2-issue-btn">Issue</button></>
          : <span className="c2-issue-chk"/>}
      </div>
    </div>
  );
};

// ───────── Date-scoped assigned items pane ─────────
const AssignedItems = ({ p, day = 'sat', variant }) => {
  if (variant === 'empty') return (
    <div className="empty" style={{ background: 'var(--panel-bg-2)' }} data-component="DateScopedAssignedItems" data-variant="empty">
      <div className="ic-wrap"><I.ticket/></div><div className="ttl">No items for {DAYS.find(d => d.key === day).short}</div>
      <div className="sub">Nothing to collect at the door today.</div>
    </div>
  );
  if (variant === 'loading') return (
    <div className="c2-items" data-component="DateScopedAssignedItems" data-variant="loading">
      {[0, 1].map(i => <div key={i} className="c2-item"><span className="sk" style={{ width: 28, height: 28, borderRadius: 7 }}/><div className="info"><span className="sk" style={{ width: 120, height: 11, display: 'block' }}/><span className="sk" style={{ width: 70, height: 9, display: 'block', marginTop: 5 }}/></div><span className="sk" style={{ width: 60, height: 28, borderRadius: 7 }}/></div>)}
      <div className="c2-item-foot"><span className="grow"/><span className="c2-go spin-wrap" style={{ width: 110, height: 28, fontSize: 11.5, borderRadius: 7 }}><span className="spin" style={{ width: 12, height: 12 }}/> Issuing…</span></div>
    </div>
  );
  // split into today (valid for selected day) and full-event/other
  const today = p.items.filter(it => itemValid(it, day));
  const issuable = today.filter(it => it.st === 'none').length;
  return (
    <div data-component="DateScopedAssignedItems" data-variant={variant || 'default'}>
      <div className="c2-items">
        {today.map((it, i) => <C2ItemRow key={i} it={it} day={day}/>)}
        <div className="c2-item-foot">
          <button className="c2-add-extra"><I.plus/> Add extra item</button>
          <span className="grow"/>
          {issuable > 0 && <button className="c2-issue-btn">Issue all available ({issuable})</button>}
        </div>
      </div>
    </div>
  );
};

Object.assign(window, {
  DAYS, DAY_LABEL, C2, C2_ORDER, ITEM_IC,
  dayStat, itemValid, issuedCount,
  DaySelector, C2Search, ProgressStrip, HeaderChips,
  StatusSeg, FilterGrid, ResultRow,
  StatusHeader, DayStrip, WarnBar, C2Action, C2ItemRow, AssignedItems,
});
