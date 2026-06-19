// Shared chrome + icons + small primitives for the Create Template flow.
// Loaded once and exported to window for the two direction files.

const Icons = {
  // Single SVG sprite is mounted globally in index.html, these refs read it.
  chev: 'ic-chev',
  chevDown: 'ic-chev-down',
  plus: 'ic-plus',
  dots: 'ic-dots',
  search: 'ic-search',
  x: 'ic-x',
  cal: 'ic-cal',
  edit: 'ic-edit',
  copy: 'ic-copy',
  check: 'ic-check',
  events: 'ic-events',
  templates: 'ic-templates',
  reports: 'ic-reports',
  members: 'ic-members',
  settings: 'ic-settings',
  bell: 'ic-bell',
  help: 'ic-help',
  sparkles: 'ic-sparkles',
  upload: 'ic-upload',
  image: 'ic-image',
  globe: 'ic-globe',
  pin: 'ic-pin',
  clock: 'ic-clock',
  drag: 'ic-drag',
  trash: 'ic-trash',
  arrowL: 'ic-arrow-l',
  arrowR: 'ic-arrow-r',
  ticket: 'ic-ticket',
  band: 'ic-band',
  voucher: 'ic-voucher',
  parking: 'ic-parking',
  drink: 'ic-drink',
  star: 'ic-star',
  shield: 'ic-shield',
  user: 'ic-user',
  users: 'ic-users',
  mic: 'ic-mic',
  press: 'ic-press',
  warn: 'ic-warn',
  info: 'ic-info',
  archive: 'ic-archive',
  chevR: 'ic-chev',
  download: 'ic-download',
  zap: 'ic-zap',
  layers: 'ic-layers',
  filter: 'ic-filter',
};

const Ic = ({ id, w = 14, h = 14, ...rest }) => (
  <svg width={w} height={h} {...rest}><use href={`#${id}`} /></svg>
);

// Compact sidebar identical in spirit to Events/Settings pages but with
// "Templates" active and pinned to the Create flow context.
const Sidebar = ({ active = 'templates' }) => (
  <aside className="sb">
    <div className="sb-org">
      <div className="sb-mark">A</div>
      <div className="sb-org-name">Attendoor HQ</div>
      <Ic id="ic-chev-down" w={14} h={14} className="sb-org-chev" />
    </div>
    <div className="sb-section" style={{ marginTop: 6 }}>
      <a className={"sb-link" + (active === 'events' ? ' active' : '')}><Ic id="ic-events" /><span className="label">Events</span><span className="badge">6</span></a>
      <a className={"sb-link" + (active === 'templates' ? ' active' : '')}><Ic id="ic-templates" /><span className="label">Templates</span><span className="badge">4</span></a>
      <a className="sb-link"><Ic id="ic-reports" /><span className="label">Reports</span></a>
    </div>
    <div className="sb-section">
      <div className="sb-section-h"><span className="caret">▾</span>Templates</div>
      <div className="sb-recent">
        <a className="sb-link"><span className="dot draft"></span><span className="label">Festival Weekend</span></a>
        <a className="sb-link"><span className="dot draft"></span><span className="label">Conference · 1 day</span></a>
        <a className="sb-link"><span className="dot draft"></span><span className="label">Partner Dinner</span></a>
        <a className="sb-link"><span className="dot draft"></span><span className="label">Crew Briefing</span></a>
      </div>
    </div>
    <div className="sb-section">
      <div className="sb-section-h"><span className="caret">▾</span>Workspace</div>
      <a className="sb-link"><Ic id="ic-members" /><span className="label">Members</span><span className="badge">12</span></a>
      <a className="sb-link"><Ic id="ic-settings" /><span className="label">Settings</span></a>
    </div>
    <div className="sb-spacer"></div>
    <div className="sb-foot">
      <div className="av">EM</div>
      <div className="nm">Ellen Maas</div>
      <button className="more"><Ic id="ic-dots" /></button>
    </div>
  </aside>
);

const Topbar = ({ trail = ['Templates'], current = 'New template' }) => (
  <div className="topbar">
    <div className="crumbs">
      <span className="crumb"><Ic id="ic-templates" w={13} h={13} style={{ color: 'var(--text-3)' }} />Attendoor HQ</span>
      {trail.map((t, i) => (
        <React.Fragment key={i}>
          <Ic id="ic-chev" w={11} h={11} className="crumb-sep" />
          <span className="crumb">{t}</span>
        </React.Fragment>
      ))}
      <Ic id="ic-chev" w={11} h={11} className="crumb-sep" />
      <span className="crumb active">{current}</span>
    </div>
    <div className="grow"></div>
    <span style={{ fontSize: 11.5, color: 'var(--text-3)', marginRight: 6, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
      <span style={{ width: 6, height: 6, borderRadius: 3, background: 'var(--ok)' }}></span>
      Auto-saved · just now
    </span>
    <button className="icon-btn" title="Help"><Ic id="ic-help" w={15} h={15} /></button>
    <button className="icon-btn" title="Notifications"><Ic id="ic-bell" w={15} h={15} /></button>
  </div>
);

// Small primitives used in many screens
const Field = ({ label, optional, hint, children, full, error }) => (
  <div className={"field" + (full ? ' full' : '')}>
    <label className="lbl">{label}{optional && <span className="opt">Optional</span>}</label>
    {children}
    {hint && !error && <div className="hint">{hint}</div>}
    {error && <div className="err">{error}</div>}
  </div>
);

const TextInput = ({ value, placeholder, icon, suffix, ...rest }) => (
  <div className="input" {...rest}>
    {icon && <Ic id={icon} className="ic" />}
    <input defaultValue={value} placeholder={placeholder} />
    {suffix}
  </div>
);

const Select = ({ value, placeholder, icon }) => (
  <button className={"select" + (!value ? ' placeholder' : '')}>
    <span className="v">
      {icon && <Ic id={icon} className="ic" />}
      {value || placeholder}
    </span>
    <Ic id="ic-chev-down" w={12} h={12} className="ch" />
  </button>
);

const Toggle = ({ on, sm }) => (
  <span className={"toggle" + (on ? ' on' : '') + (sm ? ' sm' : '')}>
    <span className="nub"></span>
  </span>
);

const Badge = ({ kind = 'neutral', children, dot }) => (
  <span className={"badge-pill kind-" + kind}>
    {dot && <span className="d"></span>}
    {children}
  </span>
);

const Btn = ({ kind = 'default', size = 'md', icon, iconRight, children, kbd, ...rest }) => {
  const cls = ['btn', kind !== 'default' ? kind : '', size === 'sm' ? 'sm' : '', kbd ? 'with-kbd' : ''].filter(Boolean).join(' ');
  return (
    <button className={cls} {...rest}>
      {icon && <Ic id={icon} className="ic" />}
      {children}
      {iconRight && <Ic id={iconRight} className="ic" />}
      {kbd && <span className={"kbd" + (kind === 'primary' ? ' kbd-on-dark' : '')}>{kbd}</span>}
    </button>
  );
};

// Mobile frame matching Events v6 styling
const MobileFrame = ({ children, height = 760 }) => (
  <div className="mobile-frame" style={{ height }}>{children}</div>
);

Object.assign(window, { Ic, Icons, Sidebar, Topbar, Field, TextInput, Select, Toggle, Badge, Btn, MobileFrame });
