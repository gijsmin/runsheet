// partners-canvas-components.jsx
// Workspace Partners–specific atoms + data. Built on the .att shell from
// items-canvas.css and the mbr-* language from members-canvas.css.
// Every root carries data-component / data-variant so the board doubles
// as a Storybook-style spec.

// ───────── Icons ─────────
const PI = {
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
  phone:    () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"><path d="M3 3.2h2.3l1 2.6-1.5 1a8 8 0 0 0 3.4 3.4l1-1.5 2.6 1V13a.9.9 0 0 1-1 .9A10 10 0 0 1 2.1 4.2a.9.9 0 0 1 .9-1Z"/></svg>,
  globe:    () => <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3"><circle cx="7" cy="7" r="5.3"/><path d="M1.8 7h10.4M7 1.7c1.6 1.5 2.4 3.4 2.4 5.3S8.6 11.8 7 12.3C5.4 11.8 4.6 9.2 4.6 7S5.4 3.2 7 1.7Z"/></svg>,
  link:     () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="M6.5 9.5 9.5 6.5M7 4.5 8.2 3.3a2.4 2.4 0 0 1 3.5 3.4L10.5 8M9 11.5 7.8 12.7a2.4 2.4 0 0 1-3.5-3.4L5.5 8"/></svg>,
  at:       () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3"><circle cx="8" cy="8" r="2.4"/><path d="M10.4 8v1.1c0 1 .7 1.6 1.5 1.6 1 0 1.6-1 1.6-2.7A5.5 5.5 0 1 0 10 13" strokeLinecap="round"/></svg>,
  building: () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"><path d="M3 13.5V3.2a.7.7 0 0 1 .7-.7h5.1a.7.7 0 0 1 .7.7v10.3M9.5 13.5V6.5h2.8a.7.7 0 0 1 .7.7v6.3M2 13.5h12M5 5h2M5 7.5h2M5 10h2"/></svg>,
  partners: () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round"><path d="M2 9.5 4.6 7l2 1.4 1.8-1.6M14 9.5 11.4 7M8.4 6.8l1.8-1.6 2.2 2M6.5 8.4l1.6 1.4a1 1 0 0 0 1.3 0l.7-.6"/><path d="M2 6.5h2.2M11.8 6.5H14"/></svg>,
  events:   () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="2.5" y="3.5" width="11" height="10" rx="1.6"/><path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" strokeLinecap="round"/></svg>,
  templates:() => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="3" y="3" width="10" height="10" rx="1.5"/><path d="M3 6.5h10M6.5 6.5V13"/></svg>,
  reports:  () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="M3 13V6M7 13V3.5M11 13V8.5" strokeWidth="1.6"/><path d="M2 13.5h12"/></svg>,
  members:  () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="6" cy="6.5" r="2.4"/><path d="M2 13c.6-2 2.2-3 4-3s3.4 1 4 3" strokeLinecap="round"/><circle cx="11.5" cy="6" r="1.8" strokeWidth="1.3"/><path d="M10 13c.4-1.2 1.4-2 2.6-2 .9 0 1.7.4 2.1 1" strokeWidth="1.3" strokeLinecap="round"/></svg>,
  settings: () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="8" cy="8" r="2"/><path d="M8 1.8v1.6M8 12.6v1.6M3.6 3.6l1.1 1.1M11.3 11.3l1.1 1.1M1.8 8h1.6M12.6 8h1.6M3.6 12.4l1.1-1.1M11.3 4.7l1.1-1.1" strokeLinecap="round"/></svg>,
  menu:     () => <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11"/></svg>,
  help:     () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="8" cy="8" r="5.4"/><path d="M6.4 6.4a1.6 1.6 0 1 1 2.4 1.4c-.5.3-.8.6-.8 1.2v.4M8 11.4h.01" strokeLinecap="round"/></svg>,
  bell:     () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="M4 11V7.5a4 4 0 1 1 8 0V11l1 1.5H3L4 11Z" strokeLinejoin="round"/><path d="M6.5 13.5a1.5 1.5 0 0 0 3 0"/></svg>,
  trash:    () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 5h9M6.5 5V3.5h3V5M5 5l.6 8h4.8L11 5M7 8v3M9 8v3"/></svg>,
  archive:  () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 3.5h11v2.6h-11zM3.5 6.1V12a.6.6 0 0 0 .6.6h7.8a.6.6 0 0 0 .6-.6V6.1M6.4 8.6h3.2"/></svg>,
  restore:  () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8a5 5 0 1 1 1.5 3.6M3 11.5V8.4h3.1"/></svg>,
  star:     () => <svg width="11" height="11" viewBox="0 0 14 14" fill="currentColor"><path d="M7 1.6l1.6 3.3 3.6.5-2.6 2.5.6 3.6L7 9.9 3.8 11.5l.6-3.6L1.8 5.4l3.6-.5z"/></svg>,
  staro:    () => <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"><path d="M7 1.9l1.5 3 3.3.5-2.4 2.3.6 3.3L7 9.5l-3 1.5.6-3.3L2.2 5.4l3.3-.5z"/></svg>,
  userplus: () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="6.5" cy="6" r="2.4"/><path d="M2 13c.6-2 2.2-3 4.5-3s3.9 1 4.5 3" strokeLinecap="round"/><path d="M13 6v3.5M11.2 7.75H14.8" strokeLinecap="round"/></svg>,
  lock:     () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="3.5" y="7.2" width="9" height="6.3" rx="1.3"/><path d="M5.3 7.2V5.4a2.7 2.7 0 0 1 5.4 0v1.8"/></svg>,
  edit:     () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M9.5 3.2 12.8 6.5M3 13l.6-2.6 6.6-6.6a1 1 0 0 1 1.4 0l1.2 1.2a1 1 0 0 1 0 1.4l-6.6 6.6L3 13Z"/></svg>,
  refresh:  () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M13 8a5 5 0 1 1-1.5-3.6M13 2.5v3.1H9.9"/></svg>,
};

// ───────── Partner type defs ─────────
const PTYPES = {
  agency:      { label: 'Agency',       cls: 'agency' },
  crew:        { label: 'Crew company', cls: 'crew' },
  security:    { label: 'Security',     cls: 'security' },
  press:       { label: 'Press',        cls: 'press' },
  hospitality: { label: 'Hospitality',  cls: 'hospitality' },
  supplier:    { label: 'Supplier',     cls: 'supplier' },
  sponsor:     { label: 'Sponsor',      cls: 'sponsor' },
  other:       { label: 'Other',        cls: 'other' },
};

// ───────── Partner data ─────────
// A partner is a workspace-level record reused across events.
// Contacts: at most one active contact may be primary; archived contacts
// can never be primary; a partner may have no primary at all.
const PARTNERS_DATA = [
  {
    id: 'northstar', name: 'Northstar Artist Agency', type: 'agency',
    domain: 'northstaragency.com', website: 'https://northstaragency.com',
    phone: '+44 20 7946 0102', initials: 'NA',
    notes: 'Books headline talent across the summer festival circuit. Primary contact handles all artist riders and travel.',
    created: 'Jan 8, 2025', updated: '2 days ago', status: 'active',
    contacts: [
      { id: 'c1', first: 'Mara',  last: 'Lind',  role: 'Talent Lead',           email: 'mara@northstaragency.com',  phone: '+44 20 7946 0110', primary: true,  status: 'active' },
      { id: 'c2', first: 'Theo',  last: 'Vance', role: 'Logistics Coordinator', email: 'theo@northstaragency.com',  phone: '+44 20 7946 0114', primary: false, status: 'active' },
      { id: 'c3', first: 'Priya', last: 'Anand', role: 'Accounts',              email: 'priya@northstaragency.com', phone: '',                 primary: false, status: 'archived' },
    ],
  },
  {
    id: 'stagegrid', name: 'StageGrid Crew', type: 'crew',
    domain: 'stagegrid.io', website: 'https://stagegrid.io',
    phone: '+1 312 555 0148', initials: 'SG',
    notes: 'Rigging, stage build and load-in crew. Supplies 20–40 crew per event.',
    created: 'Oct 2, 2024', updated: '5 hours ago', status: 'active',
    contacts: [
      { id: 'c1', first: 'Dev',   last: 'Okonkwo', role: 'Crew Chief',         email: 'dev@stagegrid.io',   phone: '+1 312 555 0150', primary: true,  status: 'active' },
      { id: 'c2', first: 'Lena',  last: 'Hart',    role: 'Scheduling',         email: 'lena@stagegrid.io',  phone: '+1 312 555 0151', primary: false, status: 'active' },
      { id: 'c3', first: 'Marco', last: 'Reyes',   role: 'Safety Officer',     email: 'marco@stagegrid.io', phone: '+1 312 555 0152', primary: false, status: 'active' },
      { id: 'c4', first: 'Ada',   last: 'Cole',    role: 'Invoicing',          email: 'ada@stagegrid.io',   phone: '',                primary: false, status: 'active' },
    ],
  },
  {
    id: 'brightline', name: 'BrightLine Security', type: 'security',
    domain: 'brightline-sec.com', website: 'https://brightline-sec.com',
    phone: '+44 161 555 0193', initials: 'BS',
    notes: 'Licensed event security and crowd management. SIA-accredited staff.',
    created: 'Nov 19, 2024', updated: 'Yesterday', status: 'active',
    contacts: [
      { id: 'c1', first: 'Renee', last: 'Cole',  role: 'Operations Manager', email: 'renee@brightline-sec.com', phone: '+44 161 555 0195', primary: true,  status: 'active' },
      { id: 'c2', first: 'Omar',  last: 'Said',  role: 'Shift Lead',         email: 'omar@brightline-sec.com',  phone: '+44 161 555 0196', primary: false, status: 'active' },
    ],
  },
  {
    id: 'echopress', name: 'EchoPress Media', type: 'press',
    domain: 'echopress.media', website: 'https://echopress.media',
    phone: '', initials: 'EP',
    notes: 'Accredited press outlet covering music and tech events. No primary contact assigned yet.',
    created: 'Feb 3, 2025', updated: 'Apr 2', status: 'active',
    contacts: [
      { id: 'c1', first: 'Nadia', last: 'Roe',   role: 'Editor',     email: 'nadia@echopress.media', phone: '+1 646 555 0120', primary: false, status: 'active' },
      { id: 'c2', first: 'Jonas', last: 'Pike',  role: 'Photographer', email: 'jonas@echopress.media', phone: '',              primary: false, status: 'active' },
    ],
  },
  {
    id: 'greenroom', name: 'GreenRoom Hospitality', type: 'hospitality',
    domain: 'greenroomhq.com', website: 'https://greenroomhq.com',
    phone: '+44 20 7946 0455', initials: 'GR',
    notes: 'Artist hospitality, green rooms and backstage catering.',
    created: 'Dec 11, 2024', updated: 'Mar 28', status: 'active',
    contacts: [
      { id: 'c1', first: 'Sam',  last: 'Iyer',   role: 'Hospitality Lead', email: 'sam@greenroomhq.com',  phone: '+44 20 7946 0456', primary: true,  status: 'active' },
      { id: 'c2', first: 'Fiona', last: 'Webb',  role: 'Catering',         email: 'fiona@greenroomhq.com', phone: '',                primary: false, status: 'active' },
      { id: 'c3', first: 'Hugo', last: 'Marsh',  role: 'Runner',           email: 'hugo@greenroomhq.com',  phone: '',                primary: false, status: 'active' },
    ],
  },
  {
    id: 'voltline', name: 'Voltline Suppliers', type: 'supplier',
    domain: 'voltline.supply', website: 'https://voltline.supply',
    phone: '+49 30 5550 0177', initials: 'VS',
    notes: 'Power distribution, generators and cabling. Archived after the 2025 season — kept for historical records.',
    created: 'Aug 22, 2024', updated: 'Feb 14', status: 'archived',
    contacts: [
      { id: 'c1', first: 'Karl', last: 'Berg', role: 'Account Manager', email: 'karl@voltline.supply', phone: '+49 30 5550 0178', primary: true, status: 'active' },
    ],
  },
];

const byPartnerId = (id) => PARTNERS_DATA.find((p) => p.id === id);
const activeContacts  = (p) => p.contacts.filter((c) => c.status === 'active');
const primaryContact  = (p) => p.contacts.find((c) => c.primary && c.status === 'active');
const contactName     = (c) => `${c.first} ${c.last}`;
const partnersByStatus = (status) =>
  status === 'all' ? PARTNERS_DATA : PARTNERS_DATA.filter((p) => p.status === status);

// ───────── PartnerLogo ─────────
const PartnerLogo = ({ p, size }) => (
  <span className={['ptn-logo', PTYPES[p.type].cls, size].filter(Boolean).join(' ')}>{p.initials}</span>
);

// ───────── PartnerTypeBadge ─────────
const PartnerTypeBadge = ({ type = 'agency' }) => (
  <span className={`ptn-type ${PTYPES[type].cls}`} data-component="PartnerTypeBadge" data-variant={type}>
    <span className="d"/>{PTYPES[type].label}
  </span>
);

// ───────── PartnerStatusBadge ─────────
const PStatusBadge = ({ status = 'active' }) => (
  <span className={`mbr-status ${status}`} data-component="PartnerStatusBadge" data-variant={status}>
    <span className="d"/>{status === 'archived' ? 'Archived' : 'Active'}
  </span>
);

// ───────── PrimaryContactCell (table) ─────────
const PrimaryContactCell = ({ p }) => {
  const pc = primaryContact(p);
  if (!pc) return <div className="ptn-pc none" data-variant="NoPrimary"><div className="txt"><span className="nm">No primary contact</span></div></div>;
  return (
    <div className="ptn-pc" data-variant="HasPrimary">
      <div className="txt">
        <div className="nm">{contactName(pc)}</div>
        <div className="ro">{pc.role}</div>
      </div>
    </div>
  );
};

// ───────── PartnerRow ─────────
const PartnerRow = ({ p, selected, hover, focused, variant, rowActLocked }) => {
  const cls = ['mbr-row', 'ptn-grid', 'ptn-row'];
  if (selected) cls.push('selected');
  if (hover) cls.push('hover');
  if (focused) cls.push('focused');
  if (p.status === 'archived') cls.push('archived');
  const active = activeContacts(p).length;
  return (
    <div className={cls.join(' ')}
      data-component="PartnerRow"
      data-variant={variant || (selected ? 'Selected' : p.status === 'archived' ? 'Archived' : 'Default')}
      data-state={p.status}>
      <div className="ptn-id">
        <PartnerLogo p={p}/>
        <div className="txt">
          <span className="nm">{p.name}</span>
          <span className="dm">{p.domain}</span>
        </div>
      </div>
      <div className="ptn-cell"><PartnerTypeBadge type={p.type}/></div>
      <div className="ptn-cell"><PrimaryContactCell p={p}/></div>
      <div className="ptn-cell"><span className="ptn-count">{active}</span></div>
      <div className="ptn-cell">
        <span className="ptn-link"><span className="ic"><PI.globe/></span><span className="t">{p.domain}</span></span>
      </div>
      <div className="ptn-cell"><PStatusBadge status={p.status}/></div>
      <div className="ptn-cell"><span className="ptn-updated">{p.updated}</span></div>
      <div className="mbr-rowact ptn-rowact">
        <button className={`ra ${rowActLocked ? 'locked' : ''}`} aria-label="Partner actions" disabled={rowActLocked}><PI.more/></button>
      </div>
    </div>
  );
};

// ───────── WorkspaceSidebar (Partners selected) ─────────
const WorkspaceSidebar = ({ collapsed }) => (
  <aside className={`sb ${collapsed ? 'collapsed' : ''}`} data-component="WorkspaceSidebar">
    <div className="sb-event" title="Attendoor HQ">
      <span className="ws-mark">A</span>
      <span className="sb-event-name">Attendoor HQ</span>
      <span className="sb-event-chev"><PI.chev/></span>
    </div>
    <div className="sb-section" style={{ marginTop: 6 }}>
      <div className="sb-link"><span className="ic"><PI.events/></span><span className="label">Events</span><span className="badge">6</span></div>
      <div className="sb-link"><span className="ic"><PI.templates/></span><span className="label">Templates</span></div>
      <div className="sb-link"><span className="ic"><PI.reports/></span><span className="label">Reports</span></div>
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
      <div className="sb-link"><span className="ic"><PI.members/></span><span className="label">Members</span><span className="badge">7</span></div>
      <div className="sb-link active"><span className="ic"><PI.partners/></span><span className="label">Partners</span><span className="badge">6</span></div>
      <div className="sb-link"><span className="ic"><PI.settings/></span><span className="label">Settings</span></div>
    </div>
    <div className="sb-spacer"/>
    <div className="sb-foot">
      <span className="av sm c5">OU</span>
      <span className="nm">Owner User</span>
    </div>
  </aside>
);

// ───────── PartnersTopbar (main pane) ─────────
const PartnersTopbar = ({ count, mobileTrigger, canCreate = true, createDisabled, variant }) => (
  <div className="ptop" data-component="WorkspacePaneTopbar" data-variant={variant || 'PartnersMain'}>
    {mobileTrigger && <button className="icon-btn ptop-mobile-trigger" aria-label="Menu" style={{ display: 'grid' }}><PI.menu/></button>}
    <div className="crumbs">
      <span className="crumb">Workspace</span>
      <span className="crumb-sep"><PI.caret/></span>
      <span className="crumb active">Partners</span>
      {count != null && <span className="crumb-count">{count}</span>}
    </div>
    <div className="grow"/>
    <button className="icon-btn" title="Help"><PI.help/></button>
    <button className="icon-btn" title="Notifications"><PI.bell/></button>
    {canCreate && (
      <button className={`mbr-invite-btn ${createDisabled ? 'disabled' : ''}`} disabled={createDisabled}
        style={createDisabled ? { opacity: 0.5 } : undefined}>
        <span className="ic"><PI.plus/></span>Create partner
      </button>
    )}
  </div>
);

// ───────── PartnersToolbar (search + status tabs + type filter + count) ─────────
const PartnersToolbar = ({ variant = 'Default', search = '', searchFocused, tab = 'active', typeVal = 'All', count = 6, counts, loading }) => {
  const c = counts || { active: 5, archived: 1, all: 6 };
  return (
    <div className="mbr-toolbar" data-component="PartnersToolbar" data-variant={variant}>
      <div className="mbr-search">
        <span className="ic-l"><PI.search/></span>
        <input className={searchFocused ? 'focused' : ''} value={search} placeholder="Search partners by name or domain…" readOnly/>
        {search
          ? <span className="ic-r"><button className="icon-btn" style={{ width: 18, height: 18 }}><PI.x/></button></span>
          : <span className="ic-r"><span className="kbd">/</span></span>}
      </div>
      <div className="mbr-seg" data-component="PartnersStatusTabs">
        <button className={tab === 'active' ? 'on' : ''}>Active <span className="sc">{c.active}</span></button>
        <button className={tab === 'archived' ? 'on' : ''}>Archived <span className="sc">{c.archived}</span></button>
        <button className={tab === 'all' ? 'on' : ''}>All <span className="sc">{c.all}</span></button>
      </div>
      <button className={`mbr-filter ${typeVal !== 'All' ? 'on' : ''}`}>
        <span className="ic"><PI.building/></span>Type <span className="val">{typeVal}</span><span className="ch"><PI.chev/></span>
      </button>
      <div className="grow"/>
      <span className="mbr-count">{loading ? 'Loading…' : <><b>{count}</b> {count === 1 ? 'partner' : 'partners'}</>}</span>
    </div>
  );
};

// ───────── PartnersTableHead ─────────
const PartnersTableHead = () => (
  <div className="mbr-thead ptn-thead ptn-grid">
    <span className="th-sort on">Partner <span className="so"><PI.chev/></span></span>
    <span>Type</span>
    <span>Primary contact</span>
    <span>Contacts</span>
    <span>Website</span>
    <span className="th-sort">Status <span className="so"><PI.chev/></span></span>
    <span className="th-sort">Last updated <span className="so"><PI.chev/></span></span>
    <span className="end"/>
  </div>
);

// ───────── PartnersTable ─────────
const PartnersTable = ({ partners, selected, hoverId, rowActLocked }) => {
  const list = partners ?? partnersByStatus('active');
  return (
    <div className="mbr-table" data-component="PartnersTable">
      <PartnersTableHead/>
      {list.map((p) => (
        <PartnerRow key={p.id} p={p} selected={selected === p.id} hover={hoverId === p.id} rowActLocked={rowActLocked}/>
      ))}
    </div>
  );
};

// ───────── PartnersEmptyState ─────────
const PartnersEmptyState = ({ variant = 'NoPartners', canCreate = true }) => {
  const cfg = {
    NoPartners:       { icon: <PI.partners/>, ttl: 'No partners yet', sub: 'Add the agencies, crews, suppliers and other organisations you work with. Partners are saved at the workspace level and reused across every event.', cta: 'Create partner', primary: true },
    NoSearchResults:  { icon: <PI.search/>,   ttl: 'No partners match your filters', sub: 'Try a different search term, switch the status tab, or clear the type filter.', cta: 'Clear filters', primary: false },
    NoArchived:       { icon: <PI.archive/>,  ttl: 'No archived partners', sub: 'Partners you archive will appear here. They stay out of the Active list but keep all their history.', cta: null, primary: false },
  }[variant];
  return (
    <div className="mbr-empty" data-component="PartnersEmptyState" data-variant={variant}>
      <span className="glyph">{cfg.icon}</span>
      <h2>{cfg.ttl}</h2>
      <p>{cfg.sub}</p>
      {cfg.cta && (
        <div className="acts">
          {cfg.primary
            ? (canCreate && <button className="btn primary sm"><PI.plus/>{cfg.cta}</button>)
            : <button className="btn sm">{cfg.cta}</button>}
        </div>
      )}
    </div>
  );
};

// ───────── PartnersSkeletonState ─────────
const PartnersSkeletonState = ({ rows = 6 }) => (
  <div className="mbr-table" data-component="PartnersSkeletonState" data-variant="TableLoading">
    <PartnersTableHead/>
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="mbr-sk-row ptn-grid" style={{ gridTemplateColumns: undefined }}>
        <div className="mbr-sk-id">
          <span className="mbr-sk" style={{ width: 34, height: 34, borderRadius: 8 }}/>
          <div style={{ flex: 1 }}>
            <div className="mbr-sk" style={{ width: '60%', height: 11, marginBottom: 6 }}/>
            <div className="mbr-sk" style={{ width: '42%', height: 9 }}/>
          </div>
        </div>
        <span className="mbr-sk" style={{ width: 72, height: 18, borderRadius: 6 }}/>
        <span className="mbr-sk" style={{ width: 110, height: 14 }}/>
        <span className="mbr-sk" style={{ width: 28, height: 18, borderRadius: 999 }}/>
        <span className="mbr-sk" style={{ width: 100, height: 12 }}/>
        <span className="mbr-sk" style={{ width: 58, height: 18, borderRadius: 999 }}/>
        <span className="mbr-sk" style={{ width: 64, height: 12 }}/>
        <span/>
      </div>
    ))}
  </div>
);

Object.assign(window, {
  PI, PTYPES, PARTNERS_DATA, byPartnerId, activeContacts, primaryContact, contactName, partnersByStatus,
  PartnerLogo, PartnerTypeBadge, PStatusBadge, PrimaryContactCell, PartnerRow,
  WorkspaceSidebar, PartnersTopbar, PartnersToolbar, PartnersTableHead, PartnersTable,
  PartnersEmptyState, PartnersSkeletonState,
});
