// members-canvas-components.jsx
// Workspace Members–specific components. Every root carries
// data-component / data-variant / data-state so the board doubles
// as a Storybook spec. Built on the .att shell from items-canvas.css.

// ───────── Icons ─────────
const MI = {
  search:   () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="7" cy="7" r="4.4"/><path d="M10.2 10.2 13.5 13.5" strokeLinecap="round"/></svg>,
  chev:     () => <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3 4.5 6 7.5 9 4.5"/></svg>,
  caret:    () => <svg width="9" height="9" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 2 6.5 5 3.5 8"/></svg>,
  plus:     () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M6 2v8M2 6h8"/></svg>,
  x:        () => <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M2.5 2.5 9.5 9.5M9.5 2.5 2.5 9.5"/></svg>,
  check:    () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 6.2 5 8.7 9.5 3.5"/></svg>,
  more:     () => <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor"><circle cx="3" cy="7" r="1.3"/><circle cx="7" cy="7" r="1.3"/><circle cx="11" cy="7" r="1.3"/></svg>,
  back:     () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="m9.5 4-4 4 4 4"/></svg>,
  info:     () => <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="7" cy="7" r="5.4"/><path d="M7 6.2v4M7 4.2v.01" strokeLinecap="round"/></svg>,
  warn:     () => <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M7 1.8 13 12H1L7 1.8Z" strokeLinejoin="round"/><path d="M7 6v3M7 10.4v.01" strokeLinecap="round"/></svg>,
  err:      () => <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="7" cy="7" r="5.4"/><path d="M5 5l4 4M9 5l-4 4" strokeLinecap="round"/></svg>,
  clock:    () => <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="7" cy="7" r="5.2"/><path d="M7 4v3.2l2 1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  mail:     () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="2" y="3.5" width="12" height="9" rx="1.5"/><path d="m2.6 4.5 5.4 4 5.4-4" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  shield:   () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M8 1.8 13 3.4v4.2c0 3.2-2.1 5.4-5 6.6-2.9-1.2-5-3.4-5-6.6V3.4L8 1.8Z" strokeLinejoin="round"/></svg>,
  filter:   () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="M2.5 4h11M4.5 8h7M6.5 12h3"/></svg>,
  events:   () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="2.5" y="3.5" width="11" height="10" rx="1.6"/><path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" strokeLinecap="round"/></svg>,
  trash:    () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 5h9M6.5 5V3.5h3V5M5 5l.6 8h4.8L11 5M7 8v3M9 8v3"/></svg>,
  resend:   () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8a5 5 0 0 1 8.5-3.5L13 6M13 3v3h-3M13 8a5 5 0 0 1-8.5 3.5L3 10M3 13v-3h3"/></svg>,
  ban:      () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.35"><circle cx="8" cy="8" r="5.5"/><path d="m4 4 8 8" strokeLinecap="round"/></svg>,
  power:    () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round"><path d="M5 4.5A5 5 0 1 0 11 4.5M8 2v6"/></svg>,
  globe:    () => <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3"><circle cx="7" cy="7" r="5.3"/><path d="M1.8 7h10.4M7 1.7c1.6 1.5 2.4 3.4 2.4 5.3S8.6 11.8 7 12.3C5.4 11.8 4.6 9.2 4.6 7S5.4 3.2 7 1.7Z"/></svg>,
  menu:     () => <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11"/></svg>,
  help:     () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="8" cy="8" r="5.4"/><path d="M6.4 6.4a1.6 1.6 0 1 1 2.4 1.4c-.5.3-.8.6-.8 1.2v.4M8 11.4h.01" strokeLinecap="round"/></svg>,
  bell:     () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="M4 11V7.5a4 4 0 1 1 8 0V11l1 1.5H3L4 11Z" strokeLinejoin="round"/><path d="M6.5 13.5a1.5 1.5 0 0 0 3 0"/></svg>,
  members:  () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="6" cy="6.5" r="2.4"/><path d="M2 13c.6-2 2.2-3 4-3s3.4 1 4 3" strokeLinecap="round"/><circle cx="11.5" cy="6" r="1.8" strokeWidth="1.3"/><path d="M10 13c.4-1.2 1.4-2 2.6-2 .9 0 1.7.4 2.1 1" strokeWidth="1.3" strokeLinecap="round"/></svg>,
  settings: () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="8" cy="8" r="2"/><path d="M8 1.8v1.6M8 12.6v1.6M3.6 3.6l1.1 1.1M11.3 11.3l1.1 1.1M1.8 8h1.6M12.6 8h1.6M3.6 12.4l1.1-1.1M11.3 4.7l1.1-1.1" strokeLinecap="round"/></svg>,
  reports:  () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="M3 13V6M7 13V3.5M11 13V8.5" strokeWidth="1.6"/><path d="M2 13.5h12"/></svg>,
  templates:() => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="3" y="3" width="10" height="10" rx="1.5"/><path d="M3 6.5h10M6.5 6.5V13"/></svg>,
  userplus: () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="6.5" cy="6" r="2.4"/><path d="M2 13c.6-2 2.2-3 4.5-3s3.9 1 4.5 3" strokeLinecap="round"/><path d="M13 6v3.5M11.2 7.75H14.8" strokeLinecap="round"/></svg>,
  lock:     () => <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="3" y="6.2" width="8" height="5.6" rx="1.2"/><path d="M4.6 6.2V4.6a2.4 2.4 0 0 1 4.8 0v1.6"/></svg>,
  dot:      () => <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor"><circle cx="7" cy="7" r="2.4"/></svg>,
};

// ───────── Data ─────────
const EVENT_LIBRARY = {
  mainstage: { name: 'Mainstage Fest 2026',       date: 'May 9 – 10, 2026', cls: 'img-mainstage' },
  summit:    { name: 'Amsterdam Tech Summit',     date: 'May 14, 2026',     cls: 'img-summit' },
  dinner:    { name: 'Partner Dinner Rotterdam',  date: 'May 22, 2026',     cls: 'img-dinner' },
  festival:  { name: 'Summer Festival Crew',      date: 'May 19, 2026',     cls: 'img-festival' },
  launch:    { name: 'Product Launch Night',      date: 'Jun 3, 2026',      cls: 'img-launch' },
  brand:     { name: 'Brand Refresh Roundtable',  date: 'Apr 24, 2026',     cls: 'img-brand' },
};

// Workspace role definitions — Owner, Admin, Event Creator, Viewer.
const ROLE_DEFS = {
  Owner:           { key: 'owner',   desc: 'Full control of the workspace, billing, members, and every event.' },
  Admin:           { key: 'admin',   desc: 'Can manage workspace settings, members, and every event.' },
  'Event Creator': { key: 'creator', desc: 'Can create and manage their own events across the workspace.' },
  Viewer:          { key: 'viewer',  desc: 'Can only access events explicitly shared with them.' },
};
const roleClass = (role) => (ROLE_DEFS[role]?.key) || 'custom';
// Owner + Admin reach every event through their role; others are scoped.
const roleGrantsAll = (role) => role === 'Owner' || role === 'Admin';

// Workspace member roster (workspace level — not an event roster).
const MEMBERS_DATA = [
  { id: 'owner',   name: 'Owner User',   email: 'owner@attendoor.com',   initials: 'OU', color: 'c5', role: 'Owner',         events: [], status: 'active', last: 'Now',           joined: 'Jan 8, 2024',  you: true },
  { id: 'admin',   name: 'Admin User',   email: 'admin@attendoor.com',   initials: 'AU', color: 'c2', role: 'Admin',         events: [], status: 'active', last: '18 min ago',    joined: 'Feb 2, 2024' },
  { id: 'creator', name: 'Creator User', email: 'creator@attendoor.com', initials: 'CU', color: 'c1', role: 'Event Creator', events: [{ id: 'mainstage', role: 'Event Creator' }, { id: 'summit', role: 'Viewer' }], status: 'active', last: '2 hours ago', joined: 'Sep 30, 2025' },
  { id: 'manager', name: 'Manager User', email: 'manager@attendoor.com', initials: 'MU', color: 'c4', role: 'Event Creator', events: [], status: 'active', last: 'Yesterday', joined: 'Nov 11, 2025' },
  { id: 'viewer',  name: 'Viewer User',  email: 'viewer@attendoor.com',  initials: 'VU', color: 'c3', role: 'Viewer',        events: [{ id: 'mainstage', role: 'Viewer' }], status: 'active', last: '3 days ago', joined: 'Jan 14, 2026' },
  { id: 'invitee', name: 'invitee-pending@attendoor.com', email: 'invitee-pending@attendoor.com', initials: 'IP', color: 'c0', role: 'Event Creator', events: [{ id: 'summit', role: 'Event Creator' }], status: 'pending', last: 'Invited 2 d ago', joined: '—', invitedBy: 'Owner User', inviteSent: '2 days ago' },
  { id: 'disabled', name: 'Disabled User', email: 'disabled@attendoor.com', initials: 'DU', color: 'c0', role: 'Admin', events: [], status: 'disabled', last: 'Mar 22', joined: 'Mar 6, 2024', disabled: true, disabledReason: 'Disabled by Owner User on Mar 22, 2026' },
];
const byMemberId = (id) => MEMBERS_DATA.find((m) => m.id === id);

// Effective event-access summary for a member.
const accessSummary = (m) => {
  if (roleGrantsAll(m.role)) return { kind: 'all', label: 'All events', sub: 'via workspace role' };
  const evs = m.events || [];
  if (evs.length === 0) return { kind: 'none', label: 'No event access', sub: '' };
  if (evs.length === 1) {
    const e = EVENT_LIBRARY[evs[0].id];
    return { kind: 'one', label: e ? e.name : '1 event', sub: '1 specific event', events: evs };
  }
  return { kind: 'multi', label: `${evs.length} events`, sub: `${evs.length} specific events`, events: evs };
};

// ───────── Avatar ─────────
const Avatar = ({ m, size, dashed }) => {
  const cls = ['av']; if (size) cls.push(size);
  if (dashed) return <span className={['av', size, 'dashed'].filter(Boolean).join(' ')}><MI.mail/></span>;
  cls.push(m.color || 'c0');
  return <span className={cls.join(' ')}>{m.initials}</span>;
};

// ───────── MemberRoleBadge ─────────
const MemberRoleBadge = ({ role = 'Viewer' }) => (
  <span className={`mbr-role ${roleClass(role)}`} data-component="MemberRoleBadge" data-variant={role}>
    <span className="d"/>{role}
  </span>
);

// ───────── MemberStatusBadge ─────────
const STATUS_LABEL = { active: 'Active', pending: 'Pending invite', disabled: 'Disabled' };
const MemberStatusBadge = ({ status = 'active', label }) => (
  <span className={`mbr-status ${status}`} data-component="MemberStatusBadge" data-variant={status}>
    <span className="d"/>{label ?? STATUS_LABEL[status]}
  </span>
);

// ───────── EventAccessSummary ─────────
const EventAccessSummary = ({ m, variant }) => {
  const a = accessSummary(m);
  if (a.kind === 'all') {
    return (
      <span className="mbr-acc-allpill" data-component="EventAccessSummary" data-variant={variant || 'AllEvents'}>
        <span className="ic"><MI.globe/></span>All events
      </span>
    );
  }
  if (a.kind === 'none') {
    return (
      <div className="mbr-access" data-component="EventAccessSummary" data-variant={variant || 'NoEventAccess'}>
        <div className="mbr-acc-txt none"><span className="p">No event access</span></div>
      </div>
    );
  }
  const evs = a.events;
  const shown = evs.slice(0, 3);
  return (
    <div className="mbr-access" data-component="EventAccessSummary" data-variant={variant || (a.kind === 'one' ? 'SpecificEvent' : 'MultipleEvents')}>
      <span className="mbr-acc-chips">
        {shown.map((e) => <span key={e.id} className={`mbr-acc-chip ${EVENT_LIBRARY[e.id]?.cls || ''}`}/>)}
        {evs.length > 3 && <span className="mbr-acc-chip more">+{evs.length - 3}</span>}
      </span>
      <div className="mbr-acc-txt">
        <span className="p">{a.kind === 'one' ? EVENT_LIBRARY[evs[0].id]?.name : `${evs.length} specific events`}</span>
        <span className="s">{a.kind === 'one' ? 'as ' + evs[0].role : 'specific events'}</span>
      </div>
    </div>
  );
};

// ───────── MemberRow ─────────
const MemberRow = ({ m, selected, hover, focused, variant, state }) => {
  const cls = ['mbr-row', 'mbr-grid'];
  if (selected) cls.push('selected');
  if (hover) cls.push('hover');
  if (focused) cls.push('focused');
  if (m.status === 'disabled') cls.push('disabled');
  return (
    <div className={cls.join(' ')}
      data-component="MemberRow"
      data-variant={variant || (selected ? 'Selected' : m.you ? 'CurrentUser' : m.status === 'pending' ? 'PendingInvite' : 'Default')}
      data-state={state || m.status}>
      <div className="mbr-id">
        <Avatar m={m} dashed={m.status === 'pending'}/>
        <div className="txt">
          <span className="nm">
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.you ? 'You' : m.name}</span>
            {m.you && <span className="you">You</span>}
          </span>
          <span className="em">{m.email}</span>
        </div>
      </div>
      <div className="mbr-cell"><MemberRoleBadge role={m.role}/></div>
      <div className="mbr-cell"><EventAccessSummary m={m}/></div>
      <div className="mbr-cell"><MemberStatusBadge status={m.status}/></div>
      <div className="mbr-rowact"><button className="ra" aria-label="Member actions"><MI.more/></button></div>
    </div>
  );
};

// ───────── WorkspaceSidebar (workspace-level nav) ─────────
const WorkspaceSidebar = ({ collapsed }) => (
  <aside className={`sb ${collapsed ? 'collapsed' : ''}`} data-component="WorkspaceSidebar">
    <div className="sb-event" title="Attendoor HQ">
      <span className="ws-mark" style={{ background: 'linear-gradient(135deg,#3E2D6A,#B65F35)' }}>A</span>
      <span className="sb-event-name">Attendoor HQ</span>
      <span className="sb-event-chev"><MI.chev/></span>
    </div>
    <div className="sb-section" style={{ marginTop: 6 }}>
      <div className="sb-link"><span className="ic"><MI.events/></span><span className="label">Events</span><span className="badge">6</span></div>
      <div className="sb-link"><span className="ic"><MI.templates/></span><span className="label">Templates</span></div>
      <div className="sb-link"><span className="ic"><MI.reports/></span><span className="label">Reports</span></div>
    </div>
    <div className="sb-section">
      <div className="sb-section-h">Recent events</div>
      <div className="sb-sublist">
        <div className="sb-link"><span className="label">Mainstage Fest 2026</span></div>
        <div className="sb-link"><span className="label">Amsterdam Tech Summit</span></div>
        <div className="sb-link"><span className="label">Partner Dinner Rotterdam</span></div>
        <div className="sb-link"><span className="label">Product Launch Night</span></div>
      </div>
    </div>
    <div className="sb-section">
      <div className="sb-section-h">Workspace</div>
      <div className="sb-link active"><span className="ic"><MI.members/></span><span className="label">Members</span><span className="badge">7</span></div>
      <div className="sb-link"><span className="ic"><MI.settings/></span><span className="label">Settings</span></div>
    </div>
    <div className="sb-spacer"/>
    <div className="sb-foot">
      <span className="av sm c5">OU</span>
      <span className="nm">Owner User</span>
    </div>
  </aside>
);

// ───────── WorkspacePaneTopbar (main pane) ─────────
const MembersTopbar = ({ count, mobileTrigger, withInvite = true, variant }) => (
  <div className="ptop" data-component="WorkspacePaneTopbar" data-variant={variant || 'MembersMain'}>
    {mobileTrigger && <button className="icon-btn ptop-mobile-trigger" aria-label="Menu" style={{ display: 'grid' }}><MI.menu/></button>}
    <div className="crumbs">
      <span className="crumb">Workspace</span>
      <span className="crumb-sep"><MI.caret/></span>
      <span className="crumb active">Members</span>
      {count != null && <span className="crumb-count">{count}</span>}
    </div>
    <div className="grow"/>
    <button className="icon-btn" title="Help"><MI.help/></button>
    <button className="icon-btn" title="Notifications"><MI.bell/></button>
    {withInvite && (
      <button className="mbr-invite-btn"><span className="ic"><MI.userplus/></span>Invite member <span className="kbd" style={{ background: 'rgba(255,255,255,0.18)', color: '#fff', border: 0 }}>I</span></button>
    )}
  </div>
);

// ───────── MembersToolbar ─────────
const MembersToolbar = ({ variant = 'Default', search = '', searchFocused, roleVal = 'All', statusVal = 'All', accessVal = 'All', count = 7, loading }) => (
  <div className="mbr-toolbar" data-component="MembersToolbar" data-variant={variant}>
    <div className="mbr-search">
      <span className="ic-l"><MI.search/></span>
      <input className={searchFocused ? 'focused' : ''} value={search} placeholder="Search by name or email…" readOnly/>
      {search ? <span className="ic-r"><button className="icon-btn" style={{ width: 18, height: 18 }}><MI.x/></button></span>
        : <span className="ic-r"><span className="kbd">/</span></span>}
    </div>
    <button className={`mbr-filter ${roleVal !== 'All' ? 'on' : ''}`}>
      <span className="ic"><MI.shield/></span>Role <span className="val">{roleVal}</span><span className="ch"><MI.chev/></span>
    </button>
    <button className={`mbr-filter ${statusVal !== 'All' ? 'on' : ''}`}>
      <span className="ic"><MI.filter/></span>Status <span className="val">{statusVal}</span><span className="ch"><MI.chev/></span>
    </button>
    <button className={`mbr-filter ${accessVal !== 'All' ? 'on' : ''}`}>
      <span className="ic"><MI.events/></span>Event access <span className="val">{accessVal}</span><span className="ch"><MI.chev/></span>
    </button>
    <div className="grow"/>
    <span className="mbr-count">{loading ? 'Loading…' : <><b>{count}</b> members</>}</span>
  </div>
);

// ───────── MembersTableHead ─────────
const MembersTableHead = () => (
  <div className="mbr-thead mbr-grid">
    <span className="th-sort on">Member <span className="so"><MI.chev/></span></span>
    <span className="th-sort">Workspace role <span className="so"><MI.chev/></span></span>
    <span>Event access</span>
    <span className="th-sort">Status <span className="so"><MI.chev/></span></span>
    <span className="end"/>
  </div>
);

// ───────── MembersTable ─────────
const MembersTable = ({ members, selected, hoverId }) => {
  const list = members ?? MEMBERS_DATA;
  return (
    <div className="mbr-table" data-component="MembersTable">
      <MembersTableHead/>
      {list.map((m) => (
        <MemberRow key={m.id} m={m} selected={selected === m.id} hover={hoverId === m.id}/>
      ))}
    </div>
  );
};

// ───────── MembersEmptyState ─────────
const MembersEmptyState = ({ variant = 'NoMembers' }) => {
  const cfg = {
    NoMembers:       { icon: <MI.members/>, ttl: 'No members yet', sub: 'Invite teammates to collaborate on events. Give them broad workspace access, or limit them to specific events only.', cta: 'Invite member', cta2: null },
    NoSearchResults: { icon: <MI.search/>,  ttl: 'No members match these filters', sub: 'Try a different search term, or clear the role and status filters.', cta: 'Clear filters', cta2: null },
    NoPendingInvites:{ icon: <MI.mail/>,    ttl: 'No pending invites', sub: 'Everyone you’ve invited has accepted. Invite more teammates to give them access.', cta: 'Invite member', cta2: null },
  }[variant];
  return (
    <div className="mbr-empty" data-component="MembersEmptyState" data-variant={variant}>
      <span className="glyph">{cfg.icon}</span>
      <h2>{cfg.ttl}</h2>
      <p>{cfg.sub}</p>
      <div className="acts">
        {variant === 'NoSearchResults'
          ? <button className="btn sm">{cfg.cta}</button>
          : <button className="btn primary sm"><MI.userplus/>{cfg.cta}</button>}
      </div>
    </div>
  );
};

// ───────── MembersSkeletonState ─────────
const MembersSkeletonState = ({ variant = 'TableLoading', rows = 6 }) => {
  if (variant === 'DetailLoading') {
    return (
      <div data-component="MembersSkeletonState" data-variant="DetailLoading" style={{ padding: 18 }}>
        <div style={{ display: 'flex', gap: 13, alignItems: 'center', marginBottom: 18 }}>
          <span className="mbr-sk" style={{ width: 46, height: 46, borderRadius: '50%' }}/>
          <div style={{ flex: 1 }}>
            <div className="mbr-sk" style={{ width: '55%', height: 14, marginBottom: 8 }}/>
            <div className="mbr-sk" style={{ width: '40%', height: 11 }}/>
          </div>
        </div>
        {[80, 60, 70].map((w, i) => (
          <div key={i} style={{ marginBottom: 16 }}>
            <div className="mbr-sk" style={{ width: 90, height: 10, marginBottom: 10 }}/>
            <div className="mbr-sk" style={{ width: `${w}%`, height: 38, borderRadius: 9 }}/>
          </div>
        ))}
      </div>
    );
  }
  if (variant === 'MobileLoading') {
    return (
      <div data-component="MembersSkeletonState" data-variant="MobileLoading">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="mbr-m-row">
            <span className="mbr-sk" style={{ width: 32, height: 32, borderRadius: '50%' }}/>
            <div style={{ flex: 1 }}>
              <div className="mbr-sk" style={{ width: '50%', height: 12, marginBottom: 7 }}/>
              <div className="mbr-sk" style={{ width: '70%', height: 10 }}/>
            </div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="mbr-table" data-component="MembersSkeletonState" data-variant="TableLoading">
      <MembersTableHead/>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="mbr-sk-row">
          <div className="mbr-sk-id">
            <span className="mbr-sk" style={{ width: 32, height: 32, borderRadius: '50%' }}/>
            <div style={{ flex: 1 }}>
              <div className="mbr-sk" style={{ width: '55%', height: 11, marginBottom: 6 }}/>
              <div className="mbr-sk" style={{ width: '40%', height: 9 }}/>
            </div>
          </div>
          <span className="mbr-sk" style={{ width: 70, height: 18, borderRadius: 6 }}/>
          <span className="mbr-sk" style={{ width: 120, height: 14 }}/>
          <span className="mbr-sk" style={{ width: 60, height: 18, borderRadius: 999 }}/>
          <span/>
        </div>
      ))}
    </div>
  );
};

Object.assign(window, {
  MI, EVENT_LIBRARY, ROLE_DEFS, MEMBERS_DATA, byMemberId,
  roleClass, roleGrantsAll, accessSummary,
  Avatar, MemberRoleBadge, MemberStatusBadge, EventAccessSummary, MemberRow,
  WorkspaceSidebar, MembersTopbar, MembersToolbar, MembersTableHead, MembersTable,
  MembersEmptyState, MembersSkeletonState,
});
