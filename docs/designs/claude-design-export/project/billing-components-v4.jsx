// Billing components v2 — new plan catalog (Free / Pro / Scale / Enterprise),
// in-dashboard pricing, "workspace users" terminology.

// ───────── Icons ─────────
const IconDefs = () => (
  <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
    <defs>
      <symbol id="ic-events" viewBox="0 0 16 16"><rect x="2.5" y="3.5" width="11" height="10" rx="1.6" fill="none" stroke="currentColor" strokeWidth="1.4"/><path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></symbol>
      <symbol id="ic-templates" viewBox="0 0 16 16"><rect x="3" y="3" width="10" height="10" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.4"/><path d="M3 6.5h10M6.5 6.5V13" stroke="currentColor" strokeWidth="1.4"/></symbol>
      <symbol id="ic-reports" viewBox="0 0 16 16"><path d="M3 13V6M7 13V3.5M11 13V8.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/><path d="M2 13.5h12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></symbol>
      <symbol id="ic-members" viewBox="0 0 16 16"><circle cx="6" cy="6.5" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.4"/><path d="M2 13c.6-2 2.2-3 4-3s3.4 1 4 3" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/><circle cx="11" cy="6" r="1.8" fill="none" stroke="currentColor" strokeWidth="1.4"/><path d="M10.2 9.6c1.6 0 3 .9 3.6 2.4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></symbol>
      <symbol id="ic-settings" viewBox="0 0 16 16"><circle cx="8" cy="8" r="2" fill="none" stroke="currentColor" strokeWidth="1.4"/><path d="M8 1.8v1.6M8 12.6v1.6M3.6 3.6l1.1 1.1M11.3 11.3l1.1 1.1M1.8 8h1.6M12.6 8h1.6M3.6 12.4l1.1-1.1M11.3 4.7l1.1-1.1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></symbol>
      <symbol id="ic-billing" viewBox="0 0 16 16"><rect x="2" y="4" width="12" height="9" rx="1.4" fill="none" stroke="currentColor" strokeWidth="1.4"/><path d="M2 7h12M4.5 10.5h2M9 10.5h2.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></symbol>
      <symbol id="ic-chev" viewBox="0 0 16 16"><path d="m6 4 4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/></symbol>
      <symbol id="ic-chev-down" viewBox="0 0 16 16"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/></symbol>
      <symbol id="ic-bell" viewBox="0 0 16 16"><path d="M4 11V7.5a4 4 0 1 1 8 0V11l1 1.5H3L4 11Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/><path d="M6.5 13.5a1.5 1.5 0 0 0 3 0" fill="none" stroke="currentColor" strokeWidth="1.4"/></symbol>
      <symbol id="ic-help" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.4"/><path d="M6.4 6.4a1.6 1.6 0 1 1 2.4 1.4c-.5.3-.8.6-.8 1.2v.4M8 11.4h.01" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></symbol>
      <symbol id="ic-tick" viewBox="0 0 16 16"><path d="m3.5 8 3 3 6-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></symbol>
      <symbol id="ic-ext" viewBox="0 0 16 16"><path d="M7 4H4.5A1.5 1.5 0 0 0 3 5.5v6A1.5 1.5 0 0 0 4.5 13h6A1.5 1.5 0 0 0 12 11.5V9" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/><path d="M9 3h4v4M13 3 8 8" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/></symbol>
      <symbol id="ic-stripe" viewBox="0 0 16 16"><path d="M3 6.5c0-.8.7-1.4 2-1.4 1 0 2 .3 3 .8V4.2c-.9-.4-1.9-.6-3-.6C2.6 3.6 1 4.8 1 6.6c0 3 4.4 2.5 4.4 3.8 0 .5-.5.9-1.4.9-1.2 0-2.6-.5-3.7-1.2v2c1.1.5 2.4.8 3.7.8 2.5 0 4.2-1.2 4.2-2.9 0-3.1-4.4-2.6-4.4-3.5z" fill="currentColor"/></symbol>
      <symbol id="ic-info" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.3"/><path d="M8 7.3v3.7M8 5.2v.01" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></symbol>
      <symbol id="ic-warn" viewBox="0 0 16 16"><path d="M8 2.5 14 13H2L8 2.5Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/><path d="M8 6.5V9.5M8 11.5v.01" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></symbol>
      <symbol id="ic-arrow" viewBox="0 0 16 16"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/></symbol>
      <symbol id="ic-back" viewBox="0 0 16 16"><path d="m9 4-4 4 4 4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/></symbol>
      <symbol id="ic-dl" viewBox="0 0 16 16"><path d="M8 3v8M5 8l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/><path d="M3 13h10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></symbol>
      <symbol id="ic-close" viewBox="0 0 16 16"><path d="m4 4 8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></symbol>
      <symbol id="ic-dots" viewBox="0 0 16 16"><circle cx="4" cy="8" r="1.2" fill="currentColor"/><circle cx="8" cy="8" r="1.2" fill="currentColor"/><circle cx="12" cy="8" r="1.2" fill="currentColor"/></symbol>
      <symbol id="ic-lock" viewBox="0 0 16 16"><rect x="3.5" y="7.5" width="9" height="6" rx="1.4" fill="none" stroke="currentColor" strokeWidth="1.3"/><path d="M5.5 7.5V5.2a2.5 2.5 0 0 1 5 0V7.5" fill="none" stroke="currentColor" strokeWidth="1.3"/></symbol>
      <symbol id="ic-spark" viewBox="0 0 16 16"><path d="M8 1.5v3M8 11.5v3M1.5 8h3M11.5 8h3M3.5 3.5l2 2M10.5 10.5l2 2M3.5 12.5l2-2M10.5 5.5l2-2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></symbol>
    </defs>
  </svg>
);

const I = ({ n, w = 14 }) => <svg width={w} height={w}><use href={`#ic-${n}`}/></svg>;
const Tick = () => <svg className="ico-tick" viewBox="0 0 16 16"><path d="m3.5 8 3 3 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>;

// ───────── Plan catalog ─────────
// rank: -1 for free, ascending up to 3 for enterprise; used by CTA logic.
const PLANS = [
  { id: 'free', name: 'Free', rank: 0, bf: 'Testing Attendoor and running tiny events',
    yr: 0, mo: 0,
    attendees: 50, events: '1', users: 1, gl: 2, wf: 1, orders: 25,
    publicCta: 'Start free',
    feats: ['Basic check-in', 'Basic QR codes', 'CSV import / export', 'Attendoor branding required', 'Community / help-center support'] },

  { id: 'pro', name: 'Pro', rank: 1, bf: 'Organizers running real events',
    yr: 49, mo: 59,
    attendees: 750, events: 'Unlimited', users: 'Unlimited', gl: 10, wf: 5, orders: 25,
    featured: true, publicCta: 'Start with Pro',
    feats: ['Everything in Free', 'Custom event branding', 'Email confirmations', 'Guestlist filters', 'Duplicate detection', 'Basic analytics', 'Standard support'] },

  { id: 'scale', name: 'Scale', rank: 2, bf: 'Agencies, venues, festivals and larger recurring event teams',
    yr: 149, mo: 199,
    attendees: '5,000', events: 'Unlimited', users: 'Unlimited', gl: 'Unlimited', wf: 25, orders: '5,000',
    publicCta: 'Start with Scale',
    feats: ['Everything in Pro', 'Approval workflows', 'Custom fields & advanced order forms', 'Reusable event templates', 'Segmented emails & custom sender name', 'Advanced analytics', 'Advanced roles and permissions', 'Webhooks & integrations', 'API access', 'Advanced exports', 'Priority support'] },

  { id: 'enterprise', name: 'Enterprise', rank: 3, bf: 'Complex and high-volume event operations',
    yr: 'Custom', mo: 'Custom', priceNote: 'from €499/mo',
    attendees: 'Custom', events: 'Unlimited', users: 'Unlimited', gl: 'Unlimited', wf: 'Custom', orders: 'Custom',
    publicCta: 'Contact us',
    feats: ['Everything in Scale', 'SSO', 'Custom domain', 'Dedicated onboarding', 'Custom integrations', 'Hardware / badge / RFID / scanner support', 'Advanced access zones', 'Multi-venue support', 'Multi-team & stakeholder portals', 'Advanced audit log / audit export', 'Security & data-processing reviews', 'Custom SLA', 'Dedicated support'] },
];

const planById = (id) => PLANS.find(p => p.id === id);

// CTA label & button style for a card, given audience and current plan.
// In authenticated mode, every workspace has a subscription — defaults to Free
// if the caller forgot to pass currentPlan. Public mode has no current plan.
function ctaFor(plan, { audience = 'authenticated', currentPlan = null } = {}) {
  if (plan.id === 'enterprise') return { label: 'Contact us', style: '' };
  if (audience === 'public') return { label: plan.publicCta, style: plan.featured ? 'primary' : '' };
  // authenticated — there is always a current plan
  const cur = planById(currentPlan) || planById('free');
  if (plan.id === cur.id) return { label: 'Current plan', style: 'current' };
  if (plan.rank > cur.rank) return { label: `Upgrade to ${plan.name}`, style: plan.featured ? 'primary' : '' };
  return { label: `Switch to ${plan.name}`, style: '' };
}

// Helper: bill meta line (Free / yearly / monthly), with thousands separator.
function billMeta(plan, yearly) {
  if (plan.yr === 0) return 'Free forever · no card required';
  if (yearly) {
    const total = (plan.yr * 12).toLocaleString('en-GB');
    return `billed yearly · €${total}/year, excl. VAT`;
  }
  return 'billed monthly · excl. VAT';
}

// ───────── App shell ─────────
const Sidebar = ({ settingsActive = 'billing' }) => (
  <aside className="sb">
    <div className="sb-org">
      <div className="sb-mark">A</div>
      <div className="sb-org-name">Attendoor HQ</div>
      <svg style={{ color: 'var(--text-3)' }} width="14" height="14"><use href="#ic-chev-down"/></svg>
    </div>
    <div className="sb-section" style={{ marginTop: 6 }}>
      <a className="sb-link"><I n="events"/><span className="label">Events</span><span className="badge">6</span></a>
      <a className="sb-link"><I n="templates"/><span className="label">Templates</span></a>
      <a className="sb-link"><I n="reports"/><span className="label">Reports</span></a>
    </div>
    <div className="sb-section">
      <div className="sb-section-h"><span className="caret">▾</span>Workspace</div>
      <a className="sb-link"><I n="members"/><span className="label">Members</span><span className="badge">12</span></a>
      <a className="sb-link active"><I n="settings"/><span className="label">Settings</span></a>
      <div className="sb-sub">
        <a className={`sb-link ${settingsActive==='workspace' ? 'active' : ''}`}><span className="label">Workspace</span></a>
        <a className={`sb-link ${settingsActive==='billing' ? 'active' : ''}`}><span className="label">Billing &amp; plan</span></a>
        <a className={`sb-link ${settingsActive==='roles' ? 'active' : ''}`}><span className="label">Roles &amp; permissions</span></a>
        <a className={`sb-link ${settingsActive==='integrations' ? 'active' : ''}`}><span className="label">Integrations</span></a>
      </div>
    </div>
    <div className="sb-spacer"></div>
    <div className="sb-foot">
      <div className="av">EM</div>
      <div className="nm">Ellen Maas</div>
      <button className="icon-btn"><svg width="14" height="14"><use href="#ic-dots"/></svg></button>
    </div>
  </aside>
);

const Topbar = ({ crumbs = ['Attendoor HQ', 'Settings', 'Billing & plan'] }) => (
  <div className="topbar">
    <div className="crumbs">
      {crumbs.map((c, i) => (
        <React.Fragment key={i}>
          {i > 0 && <svg className="crumb-sep" width="11" height="11"><use href="#ic-chev"/></svg>}
          <span className={`crumb ${i === crumbs.length - 1 ? 'active' : ''}`}>{i === 0 && <svg width="13" height="13" style={{ color: 'var(--text-3)' }}><use href="#ic-settings"/></svg>}{c}</span>
        </React.Fragment>
      ))}
    </div>
    <div className="grow"></div>
    <button className="icon-btn" title="Help"><svg width="15" height="15"><use href="#ic-help"/></svg></button>
    <button className="icon-btn" title="Notifications"><svg width="15" height="15"><use href="#ic-bell"/></svg></button>
  </div>
);

const AppShell = ({ children, crumbs, settingsActive }) => (
  <div className="att-root">
    <IconDefs />
    <div className="app">
      <Sidebar settingsActive={settingsActive} />
      <main className="main">
        <Topbar crumbs={crumbs} />
        <div className="scroll">{children}</div>
      </main>
    </div>
  </div>
);

// ───────── Settings sub-tabs ─────────
const SettingsTabs = ({ active = 'billing' }) => (
  <div className="settings-tabs">
    {[
      ['workspace', 'Workspace'],
      ['billing', 'Billing & plan'],
      ['plans', 'Plans & pricing'],
      ['roles', 'Roles & permissions'],
      ['integrations', 'Integrations'],
    ].map(([k, l]) => (
      <a key={k} className={`settings-tab ${active === k ? 'active' : ''}`}>{l}</a>
    ))}
  </div>
);

// ───────── Bill toggle ─────────
const BillingToggle = ({ yearly = true, compact = false }) => (
  <div className="bill-toggle">
    <div className="seg">
      <button className={!yearly ? 'on' : ''}>Monthly</button>
      <button className={yearly ? 'on' : ''}>Yearly{!compact && <span className="save">Save 20%</span>}</button>
    </div>
  </div>
);

// Format a stat label with singular/plural. `value` may be a number or string.
function statLabel(value, singular, plural) {
  if (value === 'Unlimited' || value === 'Custom' || value === '∞') return plural;
  const n = Number(String(value).replace(/,/g, ''));
  return n === 1 ? singular : plural;
}

// ───────── Pricing card (3-up grid) ─────────
const PricingCard = ({ p, yearly, audience = 'authenticated', currentPlan = null }) => {
  const price = yearly ? p.yr : p.mo;
  const isCurrent = audience === 'authenticated' && currentPlan === p.id;
  const cta = ctaFor(p, { audience, currentPlan });
  const isFree = p.yr === 0;

  return (
    <div className={`plan ${p.featured ? 'featured' : ''} ${isCurrent ? 'is-current' : ''}`}>
      {p.featured && !isCurrent && <div className="featured-tag">Most popular</div>}
      {isCurrent && <div className="featured-tag current-tag">Current plan</div>}
      <div className="head">
        <div className="nm-row">
          <div className="nm">{p.name}</div>
        </div>
        <div className="bf">{p.bf}</div>
      </div>
      <div className="price-block">
        <div className="price">
          <span className="cur">€</span>
          <span className="num eur">{price}</span>
          <span className="per">/ mo</span>
        </div>
        <div className="bill-meta">{billMeta(p, yearly)}</div>
      </div>
      <div className="stats">
        <div className="stat">
          <span className="num eur">{p.attendees}</span>
          <span className="lab">{statLabel(p.attendees, 'attendee per event', 'attendees per event')}</span>
        </div>
        <div className="stat">
          <span className="num eur">{p.events}</span>
          <span className="lab">{statLabel(p.events, 'active event', 'active events')}</span>
        </div>
        <div className="stat">
          <span className="num eur">{p.users}</span>
          <span className="lab">{statLabel(p.users, 'workspace user', 'workspace users')}</span>
        </div>
      </div>
      <ul className="feats">
        {p.feats.map((f, i) => (
          <li key={i}><Tick/>{f}</li>
        ))}
      </ul>
      <div className="cta">
        <button className={`btn ${cta.style === 'current' ? 'disabled' : (cta.style || '')} block lg`} disabled={cta.style === 'current'}>
          {cta.label}
        </button>
      </div>
    </div>
  );
};

// Enterprise call-out card
const EnterpriseCard = () => (
  <div className="enterprise">
    <div className="ent-l">
      <div className="ent-eyebrow">
        <span className="chip" style={{ fontSize: 10.5 }}>Enterprise</span>
        <span style={{ fontSize: 11.5, color: 'var(--text-3)' }}>Custom · from €499/mo</span>
      </div>
      <div className="ent-t">Custom contracts, hardware, and dedicated support for complex operations</div>
      <div className="ent-d">For festivals, venue chains, agencies and high-volume teams that need SSO, custom domain, RFID / badge hardware, advanced access zones, multi-venue, multi-team portals, custom SLA and a dedicated onboarding engineer.</div>
      <ul className="ent-feats">
        <li><Tick/>Everything in Scale</li>
        <li><Tick/>SSO &amp; custom domain</li>
        <li><Tick/>Hardware, badge, RFID, scanner support</li>
        <li><Tick/>Multi-venue &amp; multi-team portals</li>
        <li><Tick/>Advanced audit log &amp; security reviews</li>
        <li><Tick/>Custom SLA &amp; dedicated support</li>
      </ul>
    </div>
    <div className="ent-r">
      <button className="btn primary lg block">Contact us <svg width="12" height="12"><use href="#ic-arrow"/></svg></button>
      <button className="btn ghost block" style={{ height: 32 }}>Book a demo</button>
      <p style={{ margin: '14px 0 0', fontSize: 11.5, color: 'var(--text-3)', textAlign: 'center', lineHeight: 1.5 }}>
        Replies within one business day from our European team.
      </p>
    </div>
  </div>
);

// CMP_GROUPS — features that distinguish the plans, no infinity symbols.
// 'Workspace activity feed' exists across all plans (basic feed is built-in).
// 'Advanced roles and permissions' is Scale+Enterprise only.
const CMP_GROUPS = [
  { name: 'Event capacity', rows: [
    ['Active events', '1', 'Unlimited', 'Unlimited', 'Unlimited'],
    ['Attendees per event', '50', '750', '5,000', 'Custom'],
    ['Submitted orders per event', '25', '25', '5,000', 'Custom'],
  ]},
  { name: 'Team & workspace', rows: [
    ['Workspace users', '1', 'Unlimited', 'Unlimited', 'Unlimited'],
    ['Workspace activity feed', true, true, true, true],
    ['Basic roles', true, true, true, true],
    ['Advanced roles and permissions', false, false, true, true],
    ['Multi-team & stakeholder portals', false, false, false, true],
    ['SSO', false, false, false, true],
  ]},
  { name: 'Guestlists & orders', rows: [
    ['Guestlists per event', '2', '10', 'Unlimited', 'Unlimited'],
    ['Order workflows per event', '1', '5', '25', 'Custom'],
    ['Approval workflows', false, false, true, true],
    ['Custom fields & advanced order forms', false, false, true, true],
    ['Duplicate detection', false, true, true, true],
  ]},
  { name: 'Branding & communication', rows: [
    ['Attendoor branding on attendee pages', 'Required', 'Removable', 'Removable', 'Removable'],
    ['Custom event branding', false, true, true, true],
    ['Email confirmations', false, true, true, true],
    ['Segmented emails & custom sender', false, false, true, true],
    ['Custom domain', false, false, false, true],
  ]},
  { name: 'Analytics & exports', rows: [
    ['CSV import / export', true, true, true, true],
    ['Basic analytics', false, true, true, true],
    ['Advanced analytics', false, false, true, true],
    ['Advanced exports', false, false, true, true],
    ['Advanced audit log / audit export', false, false, false, true],
  ]},
  { name: 'Integrations & security', rows: [
    ['Webhooks & integrations', false, false, true, true],
    ['API access', false, false, true, true],
    ['Advanced access zones', false, false, false, true],
    ['Multi-venue support', false, false, false, true],
    ['Hardware / RFID / badge / scanner', false, false, false, true],
    ['Security & data-processing reviews', false, false, false, true],
  ]},
  { name: 'Support', rows: [
    ['Community / help center', true, true, true, true],
    ['Standard support', false, true, true, true],
    ['Priority support', false, false, true, true],
    ['Dedicated support & custom SLA', false, false, false, true],
  ]},
];

const Cell = ({ v }) => {
  if (v === true) return <span className="tick"><Tick/></span>;
  if (v === false) return <span className="miss">Not included</span>;
  return <span>{v}</span>;
};

const ComparisonTable = ({ yearly = true }) => (
  <div className="cmp">
    <table>
      <thead>
        <tr>
          <th style={{ width: 280 }}>Feature</th>
          {PLANS.map(p => (
            <th key={p.id} style={{ textAlign: 'center' }}>
              <div className={`col-h ${p.featured ? 'featured' : ''}`}>
                <span className="nm">{p.name}</span>
                <span className="pr">{p.id === 'enterprise' ? 'Custom' : `€${yearly ? p.yr : p.mo}/mo`}</span>
              </div>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {CMP_GROUPS.map((g, gi) => (
          <React.Fragment key={gi}>
            <tr className="grp"><td colSpan={5}>{g.name}</td></tr>
            {g.rows.map((r, ri) => (
              <tr key={ri}>
                <td>{r[0]}</td>
                <td className="col"><Cell v={r[1]}/></td>
                <td className="col"><Cell v={r[2]}/></td>
                <td className="col"><Cell v={r[3]}/></td>
                <td className="col"><Cell v={r[4]}/></td>
              </tr>
            ))}
          </React.Fragment>
        ))}
      </tbody>
    </table>
  </div>
);

// ───────── Mobile shell ─────────
const MobileShell = ({ children, title, meta, hasBack = true }) => (
  <div className="att-root" style={{ background: '#fff' }}>
    <IconDefs />
    <div className="m-app">
      <div className="m-status">
        <span>9:41</span>
        <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <svg width="14" height="10" viewBox="0 0 14 10" fill="currentColor"><rect x="0" y="6" width="2" height="4" rx=".5"/><rect x="4" y="4" width="2" height="6" rx=".5"/><rect x="8" y="2" width="2" height="8" rx=".5"/><rect x="12" y="0" width="2" height="10" rx=".5"/></svg>
          <svg width="16" height="10" viewBox="0 0 16 10"><rect x="0.5" y="1" width="13" height="8" rx="2" fill="none" stroke="currentColor" strokeWidth="1"/><rect x="2" y="2.5" width="10" height="5" rx="1" fill="currentColor"/><rect x="14" y="3.5" width="1.5" height="3" rx=".5" fill="currentColor"/></svg>
        </span>
      </div>
      <div className="m-topbar">
        {hasBack && <button className="back"><svg width="16" height="16"><use href="#ic-back"/></svg></button>}
        <div style={{ flex: 1 }}>
          <div className="ttl">{title}</div>
          {meta && <div className="meta">{meta}</div>}
        </div>
      </div>
      <div className="m-scroll">{children}</div>
    </div>
  </div>
);

// ───────── Status badge ─────────
const StatusBadge = ({ status }) => {
  const map = {
    Active: { cls: 'ok', icon: <span className="dot"></span> },
    Free: { cls: '', icon: null },
    'Past due': { cls: 'danger', icon: <span className="dot"></span> },
    Trialing: { cls: 'accent', icon: <span className="dot"></span> },
    Canceled: { cls: 'warn', icon: <span className="dot"></span> },
    'Over limit': { cls: 'warn', icon: <span className="dot"></span> },
  };
  const m = map[status] || map.Active;
  return <span className={`chip ${m.cls}`}>{m.icon}{status}</span>;
};

// ───────── Usage row ─────────
// For unlimited resources: render "N used · Unlimited" with no bar.
// `state` only set when explicitly near/at/over limit — don't auto-color rows.
//   'warn'  → "Near limit"     (amber, partial bar)
//   'limit' → "Limit reached"  (amber, full bar)
//   'over'  → "Over limit"     (red, full bar)
const UsageRow = ({ label, used, limit, help, state }) => {
  const isUnlimited = limit === 'Unlimited' || limit === '∞' || limit === 'Custom';
  let pct = 0;
  if (!isUnlimited) {
    const u = Number(String(used).replace(/,/g, ''));
    const m = Number(String(limit).replace(/,/g, ''));
    pct = Number.isFinite(u) && Number.isFinite(m) && m > 0 ? Math.min(100, Math.round((u / m) * 100)) : 0;
  }
  return (
    <div className={`usage-row ${state || ''} ${isUnlimited ? 'unlim' : ''}`}>
      <div>
        <div className="lab">{label}
          {state === 'over'  && <span className="chip danger" style={{ marginLeft: 8 }}>Over limit</span>}
          {state === 'limit' && <span className="chip warn"   style={{ marginLeft: 8 }}>Limit reached</span>}
          {state === 'warn'  && <span className="chip warn"   style={{ marginLeft: 8 }}>Near limit</span>}
        </div>
        {help && <div className="help">{help}</div>}
      </div>
      <div className="val">
        {isUnlimited
          ? <><span className="used eur">{used}</span> used <span style={{ color: 'var(--text-4)' }}>·</span> <span className="eur" style={{ color: 'var(--text-3)' }}>Unlimited</span></>
          : <><span className="used eur">{used}</span> <span style={{ color: 'var(--text-4)' }}>of</span> <span className="eur">{limit}</span></>}
      </div>
      {!isUnlimited && (
        <div className="bar"><i style={{ width: state === 'over' || state === 'limit' ? '100%' : `${pct}%` }}/></div>
      )}
    </div>
  );
};

// ───────── Plan limits list ─────────
const LimitsList = ({ plan }) => {
  const p = planById(plan) || PLANS[1];
  return (
    <div className="limits">
      <div className="limit-line"><span className="k">Active events</span><span className="v eur">{p.events}</span></div>
      <div className="limit-line"><span className="k">Attendees per event</span><span className="v eur">{p.attendees}</span></div>
      <div className="limit-line"><span className="k">Guestlists per event</span><span className="v eur">{p.gl}</span></div>
      <div className="limit-line"><span className="k">Order workflows per event</span><span className="v eur">{p.wf}</span></div>
      <div className="limit-line"><span className="k">Submitted orders per event</span><span className="v eur">{p.orders}</span></div>
      <div className="limit-line"><span className="k">Workspace users</span><span className="v eur">{p.users}</span></div>
    </div>
  );
};

Object.assign(window, {
  IconDefs, I, Tick, PLANS, CMP_GROUPS, planById, ctaFor, billMeta, statLabel,
  Sidebar, Topbar, AppShell,
  SettingsTabs, BillingToggle, PricingCard, EnterpriseCard, ComparisonTable,
  MobileShell, StatusBadge, UsageRow, LimitsList,
});
