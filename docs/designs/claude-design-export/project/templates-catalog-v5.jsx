// templates-catalog-v4.jsx
// Attendoor — Event Templates · v4 "smart content editor".
// Data catalogs + small atoms for the smart-insert / variable / block systems.
// Reuses TII / II from templates-components.jsx + items-canvas-components.jsx.
//
// SCOPE CONTRACT (foundation today vs future rendering layer):
//   mvp === true   → available now (stores into Tiptap JSON, no rendering needed)
//   mvp === false  → future-compatible design; the node is stored but resolution,
//                    forms, tables and variable substitution are a later spec.

// ───────── v4 icons (blocks + system) ─────────
const TII4 = {
  insert:  () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M8 2.2l1.3 3.1 3.4.3-2.6 2.2.8 3.3L8 9.6 5.1 11.4l.8-3.3-2.6-2.2 3.4-.3L8 2.2Z"/></svg>,
  slash:   () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M10.5 3 5.5 13"/></svg>,
  plus:    () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M6 2v8M2 6h8"/></svg>,
  variable:() => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M4.5 3C3 5 3 11 4.5 13M11.5 3c1.5 2 1.5 8 0 10M6.2 6l3.6 4M9.8 6l-3.6 4"/></svg>,
  grip:    () => <svg width="9" height="13" viewBox="0 0 9 13" fill="currentColor"><circle cx="2" cy="2" r="1.05"/><circle cx="7" cy="2" r="1.05"/><circle cx="2" cy="6.5" r="1.05"/><circle cx="7" cy="6.5" r="1.05"/><circle cx="2" cy="11" r="1.05"/><circle cx="7" cy="11" r="1.05"/></svg>,
  cog:     () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="8" cy="8" r="2"/><path d="M8 1.8v1.6M8 12.6v1.6M3.6 3.6l1.1 1.1M11.3 11.3l1.1 1.1M1.8 8h1.6M12.6 8h1.6M3.6 12.4l1.1-1.1M11.3 4.7l1.1-1.1" strokeLinecap="round"/></svg>,

  heading: () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M4 3v10M12 3v10M4 8h8"/></svg>,
  para:    () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="M3 4h10M3 7.5h10M3 11h6"/></svg>,
  callout: () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="2.5" y="3" width="11" height="8" rx="1.6"/><path d="m5.5 11-.5 2 2.4-2" strokeLinejoin="round"/><path d="M8 5.2v2.4M8 9v.01" strokeLinecap="round"/></svg>,
  table:   () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="2.5" y="3" width="11" height="10" rx="1.4"/><path d="M2.5 6.4h11M2.5 9.7h11M6.6 6.4V13"/></svg>,
  list:    () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="M6 4.5h7.5M6 8h7.5M6 11.5h7.5"/><circle cx="2.8" cy="4.5" r="1" fill="currentColor" stroke="none"/><circle cx="2.8" cy="8" r="1" fill="currentColor" stroke="none"/><circle cx="2.8" cy="11.5" r="1" fill="currentColor" stroke="none"/></svg>,
  form:    () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="2.5" y="2.5" width="11" height="11" rx="1.6"/><path d="M5 6h6M5 9h4" strokeLinecap="round"/><path d="M5 11.2h2.5" strokeLinecap="round"/></svg>,
  input:   () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="2.5" y="5.5" width="11" height="5" rx="1.3"/><path d="M5 6.8v2.4" strokeLinecap="round"/></svg>,
  select:  () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="2.5" y="5" width="11" height="6" rx="1.3"/><path d="m9.5 7.2 1.3 1.3 1.3-1.3" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  check:   () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="3" y="3" width="10" height="10" rx="2"/><path d="m5.5 8 1.8 1.8 3.4-3.8" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  date:    () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="2.5" y="3.5" width="11" height="10" rx="1.5"/><path d="M2.5 6.4h11M5.4 2.4v2.2M10.6 2.4v2.2" strokeLinecap="round"/></svg>,
  upload:  () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M8 10.5V3.5M5.4 6 8 3.3 10.6 6M3 11.5v1.2a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-1.2"/></svg>,
  info:    () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="8" cy="8" r="6"/><path d="M8 7v4M8 5v.01" strokeLinecap="round"/></svg>,
  clock:   () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="8" cy="8" r="6"/><path d="M8 4.6V8l2.4 1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  pin:     () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M8 14s4.5-4 4.5-7.5A4.5 4.5 0 0 0 3.5 6.5C3.5 10 8 14 8 14Z" strokeLinejoin="round"/><circle cx="8" cy="6.4" r="1.6"/></svg>,
  phone:   () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M5.2 2.8 7 3.2l.6 2.4-1.3 1a8 8 0 0 0 3.1 3.1l1-1.3 2.4.6.4 1.8c0 .6-.5 1.1-1.1 1.1A9.5 9.5 0 0 1 3 4.1c0-.6.5-1.3 1.1-1.3Z" strokeLinejoin="round"/></svg>,
  receipt: () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M3.5 2.5h9v11l-1.5-1-1.5 1-1.5-1-1.5 1-1.5-1V2.5Z" strokeLinejoin="round"/><path d="M5.5 6h5M5.5 8.5h3" strokeLinecap="round"/></svg>,
  cart:    () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M2 2.5h1.4l1.2 7h6.2l1.2-5H4.2"/><circle cx="6" cy="12.5" r="1"/><circle cx="11" cy="12.5" r="1"/></svg>,
  partner: () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M8 9.5 5.8 7.4a1.7 1.7 0 0 1 2.2-2.5 1.7 1.7 0 0 1 2.2 2.5L8 9.5Z" strokeLinejoin="round"/><path d="M3 13c.5-1.6 1.8-2.5 3.2-2.5M13 13c-.5-1.6-1.8-2.5-3.2-2.5" strokeLinecap="round"/></svg>,
  doc:     () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M4 2.5h5l3 3v8a.9.9 0 0 1-.9.9H4a.9.9 0 0 1-.9-.9V3.4A.9.9 0 0 1 4 2.5Z" strokeLinejoin="round"/><path d="M9 2.5v3h3M5.5 9h5M5.5 11h3.5" strokeLinecap="round"/></svg>,
  card:    () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="2" y="4" width="12" height="8" rx="1.4"/><path d="M2 6.6h12" strokeLinecap="round"/></svg>,
  render:  () => <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M8 1.8 13.5 5v6L8 14.2 2.5 11V5L8 1.8Z"/><path d="M2.6 5 8 8.1 13.4 5M8 8.1V14"/></svg>,
};

// ───────── Variable catalog ─────────
// category accent classes map to --var-* tokens defined in v4 css.
const VAR_CATS = {
  event:     { label:'Event',     cls:'event',     color:'var(--var-event)' },
  guestlist: { label:'Guestlist', cls:'guestlist', color:'var(--var-guestlist)' },
  attendee:  { label:'Attendee',  cls:'attendee',  color:'var(--var-attendee)' },
  partner:   { label:'Partner',   cls:'partner',   color:'var(--var-partner)' },
  order:     { label:'Order',     cls:'order',     color:'var(--var-order)' },
};

const VARIABLES = {
  event: [
    { label:'Event name',          key:'event.name' },
    { label:'Event date',          key:'event.date' },
    { label:'Event location',      key:'event.location' },
    { label:'Event contact email', key:'event.contactEmail' },
  ],
  guestlist: [
    { label:'Guestlist name',           key:'guestlist.name' },
    { label:'Guestlist deadline',       key:'guestlist.deadline' },
    { label:'Guestlist attendee limit', key:'guestlist.attendeeLimit' },
  ],
  attendee: [
    { label:'First name',           key:'attendee.firstName' },
    { label:'Last name',            key:'attendee.lastName' },
    { label:'Full name',            key:'attendee.fullName' },
    { label:'Email',                key:'attendee.email' },
    { label:'Company',              key:'attendee.company' },
    { label:'Assigned items',       key:'attendee.assignedItems' },
    { label:'Accreditation status', key:'attendee.accreditationStatus' },
  ],
  partner: [
    { label:'Partner name',         key:'partner.name' },
    { label:'Partner contact name', key:'partner.contactName' },
    { label:'Partner email',        key:'partner.email' },
    { label:'Partner company',      key:'partner.company' },
  ],
  order: [
    { label:'Order number',      key:'order.number' },
    { label:'Order status',      key:'order.status' },
    { label:'Order portal link', key:'order.portalLink' },
    { label:'Order deadline',    key:'order.deadline' },
    { label:'Order total',       key:'order.total' },
    { label:'Order items',       key:'order.items' },
  ],
};

// which variable categories are valid per template type (context filtering)
const VAR_CONTEXT = {
  briefing_page: ['event', 'guestlist', 'attendee'],
  order_portal:  ['event', 'partner', 'order'],
  order_email:   ['event', 'partner', 'order'],
};
const varCatsForType = (type) => Object.keys(VAR_CATS).map(c => ({ cat:c, ok:(VAR_CONTEXT[type] || []).includes(c) }));

// ───────── Smart-insert groups + items ─────────
// ctx:   which template type a block makes sense in (for warnings); null = any.
// avail: per-item scope marker — 'now' (stores into Tiptap today),
//        'render' (stored now, but only resolves with the rendering layer),
//        'future' (designed, not stored/active yet). Wrong-context items
//        surface as 'na' (Not available for this type) at render time.
const INSERT_GROUPS = [
  { id:'basic', label:'Basic content', tone:'', items:[
    { id:'heading',  ic:'heading', name:'Heading',       desc:'Section title (H1–H3)',        avail:'now', kbd:'#' },
    { id:'para',     ic:'para',    name:'Paragraph',     desc:'Body text',                    avail:'now' },
    { id:'bullet',   ic:'list',    name:'Bullet list',   desc:'Unordered list',               avail:'now', kbd:'-' },
    { id:'numbered', ic:'list',    name:'Numbered list', desc:'Ordered list',                 avail:'now', kbd:'1.' },
    { id:'divider',  ic:'para',    name:'Divider',       desc:'Horizontal rule',              avail:'now', kbd:'---' },
    { id:'callout',  ic:'callout', name:'Callout',       desc:'Static info / warning / success box', avail:'now' },
    { id:'link',     ic:'para',    name:'Link',          desc:'Inline or button link',        avail:'now' },
  ]},
  { id:'media', label:'Media', tone:'', items:[
    { id:'media',    ic:'callout', name:'Media',         desc:'Image / file — stored as file_id only', avail:'now' },
  ]},
  { id:'event', label:'Event content', tone:'ev', items:[
    { id:'eventinfo', ic:'info',  name:'Event info',           desc:'Name, date, location summary', avail:'render', ctx:['briefing_page','order_portal','order_email'] },
    { id:'arrival',   ic:'pin',   name:'Arrival instructions', desc:'Gate, parking & access notes', avail:'render', ctx:['briefing_page'] },
    { id:'contact',   ic:'phone', name:'Contact block',        desc:'Event contacts & support',     avail:'render' },
    { id:'schedule',  ic:'clock', name:'Dynamic schedule block', desc:'Times & key milestones',     avail:'future' },
    { id:'location',  ic:'pin',   name:'Location block',       desc:'Venue & directions',           avail:'render' },
  ]},
  { id:'attendee', label:'Guestlist & attendee content', tone:'gl', items:[
    { id:'att-list',   ic:'list',  name:'Attendee list',           desc:'Attendees on this guestlist', avail:'render', ctx:['briefing_page'] },
    { id:'att-table',  ic:'table', name:'Attendee table',          desc:'Columns: name, email, status', avail:'render', ctx:['briefing_page'] },
    { id:'assigned',   ic:'list',  name:'Assigned items list',     desc:'Items issued to attendee',    avail:'render', ctx:['briefing_page'] },
    { id:'checkin',    ic:'check', name:'Check-in instructions',   desc:'How to check in on site',     avail:'render', ctx:['briefing_page'] },
    { id:'accred',     ic:'card',  name:'Accreditation instructions', desc:'Credential collection',    avail:'render', ctx:['briefing_page'] },
  ]},
  { id:'order', label:'Partner order content', tone:'or', items:[
    { id:'ord-summary', ic:'receipt', name:'Order summary',     desc:'Order totals & status',          avail:'render', ctx:['order_portal','order_email'] },
    { id:'ord-items',   ic:'cart',    name:'Order items table', desc:'Selected items, qty, totals',    avail:'render', ctx:['order_portal','order_email'] },
    { id:'partner',     ic:'partner', name:'Partner details',   desc:'Partner / company info',         avail:'render', ctx:['order_portal','order_email'] },
    { id:'buyer',       ic:'partner', name:'Buyer details',     desc:'Contact who placed the order',   avail:'render', ctx:['order_portal','order_email'] },
    { id:'ord-instr',   ic:'info',    name:'Order instructions', desc:'What the partner must do next', avail:'render', ctx:['order_portal','order_email'] },
    { id:'payment',     ic:'card',    name:'Payment / confirmation', desc:'Pay or confirm guidance',   avail:'render', ctx:['order_portal','order_email'] },
    { id:'ord-docs',    ic:'doc',     name:'Uploaded documents', desc:'Files attached to the order',   avail:'render', ctx:['order_portal','order_email'] },
  ]},
  { id:'form', label:'Form & input blocks', tone:'fm', items:[
    { id:'text',     ic:'input',  name:'Text input',          desc:'Single-line field',          avail:'render', ctx:['order_portal'] },
    { id:'textarea', ic:'form',   name:'Textarea',            desc:'Multi-line field',           avail:'render', ctx:['order_portal'] },
    { id:'sel',      ic:'select', name:'Select',              desc:'Dropdown of options',        avail:'render', ctx:['order_portal'] },
    { id:'cbx',      ic:'check',  name:'Checkbox',            desc:'Single yes/no',              avail:'render', ctx:['order_portal'] },
    { id:'dt',       ic:'date',   name:'Date input',          desc:'Date picker',                avail:'render', ctx:['order_portal'] },
    { id:'file',     ic:'upload', name:'File upload request', desc:'Ask the partner for a file', avail:'render', ctx:['order_portal'] },
    { id:'contactf', ic:'form',   name:'Contact details form', desc:'Name, email, phone, company', avail:'render', ctx:['order_portal'] },
    { id:'custom',   ic:'form',   name:'Conditional content',  desc:'Show a block only when a rule matches', avail:'future', ctx:['order_portal'] },
  ]},
  { id:'variables', label:'Variables', tone:'', isVars:true, items:[
    { id:'v-event',     ic:'variable', name:'Event variables',     desc:'Name, date, location…',     avail:'future' },
    { id:'v-guestlist', ic:'variable', name:'Guestlist variables', desc:'Name, deadline, limit',     avail:'future', ctx:['briefing_page'] },
    { id:'v-attendee',  ic:'variable', name:'Attendee variables',  desc:'Name, email, items, status', avail:'future', ctx:['briefing_page'] },
    { id:'v-partner',   ic:'variable', name:'Partner variables',   desc:'Partner name, contact…',    avail:'future', ctx:['order_portal','order_email'] },
    { id:'v-order',     ic:'variable', name:'Order variables',     desc:'Number, status, total…',    avail:'future', ctx:['order_portal','order_email'] },
  ]},
];

// availability badge metadata
const AVAIL = {
  now:    { cls:'now',    label:'Now',                 icon:'check' },
  future: { cls:'future', label:'Future',              icon:'eyeoff' },
  render: { cls:'render', label:'Requires rendering',  icon:'render' },
  na:     { cls:'na',     label:'Not available',       icon:'eyeoff' },
};

// ───────── Smart-block metadata (for block nodes + settings pane) ─────────
// avail: 'now'   — static content stored straight into Tiptap (callout, media)
//        'render' — stored now, data resolves only with the rendering layer
const BLOCKS = {
  'att-table': { ic:'table',   title:'Attendee table',     ctx:'Guestlist', ctxCls:'guestlist', c:'var(--var-guestlist)', avail:'render',
    desc:'Shows attendees linked to this guestlist.' },
  'ord-items': { ic:'cart',    title:'Order items table',  ctx:'Order',     ctxCls:'order',     c:'var(--var-order)',     avail:'render',
    desc:'Shows selected order items in the portal.' },
  'partner-form': { ic:'form', title:'Partner form',       ctx:'Order',     ctxCls:'order',     c:'var(--var-order)',     avail:'render',
    desc:'Collects information from a partner in the order portal.' },
  'text-input': { ic:'input',  title:'Text input',         ctx:'Form',      ctxCls:'attendee',  c:'var(--var-attendee)',  avail:'render',
    desc:'A single-line field the partner fills in.' },
  'file-upload': { ic:'upload', title:'File upload request', ctx:'Form',     ctxCls:'attendee',  c:'var(--var-attendee)',  avail:'render',
    desc:'Asks the partner to attach a file.' },
  'callout':   { ic:'callout', title:'Callout',            ctx:'Content',   ctxCls:'event',     c:'var(--var-event)',     avail:'now',
    desc:'A static highlighted note: info, warning, success, or error.' },
};

// ───────── Helper copy (single source of truth for scope strings) ─────────
const TPL5_COPY = {
  insertMvpNote:   'Basic content is available now. Variables and dynamic blocks require the rendering phase.',
  insertFutureNote:'Blocks are filtered to what this template type can use. Dynamic blocks store now and resolve with the rendering layer.',
  varStored:       'Variables are stored in the template and resolved by future rendering surfaces.',
  blockRender:     'This block is stored in the template now. Its data resolves with the rendering layer.',
  blockNow:        'This block is static content stored straight into the template — available now.',
};

// ───────── Atoms ─────────
// availability badge — Now / Future / Requires rendering / Not available
const AVAIL_ICON = { now: II.check, future: TII.eyeoff, render: TII4.render, na: II.x };
const TplAvailBadge = ({ kind = 'now', mono = true, full }) => {
  const a = AVAIL[kind] || AVAIL.now;
  const Icon = AVAIL_ICON[kind] || II.check;
  return (
    <span className={`tpl4-avail ${a.cls} ${mono ? 'mono' : ''}`}>
      <Icon/>{full ? a.label : (kind === 'render' ? 'Render' : a.label)}
    </span>
  );
};

// legacy availability pill — kept for the cover legend (Available now / Design preview)
const TplAvail = ({ mvp, mono }) => (
  mvp
    ? <span className={`tpl4-avail now ${mono ? 'mono' : ''}`}><II.check/>Available now</span>
    : <span className={`tpl4-avail future ${mono ? 'mono' : ''}`}><TII.eyeoff/>Design preview</span>
);

// inline variable token — states:
//   valid (default) · future · invalid · missing · unknown
const TplVarToken = ({ cat = 'event', label, selected, state = 'valid', warn, title }) => {
  const st = warn ? 'invalid' : state;
  if (st === 'invalid') {
    return <span className="tpl4-var warn" title={title || 'Not valid for this template type'}><TII.alert/>{label}</span>;
  }
  if (st === 'unknown') {
    return <span className="tpl4-var unknown" title={title || 'Unknown or deleted variable'}><TII.alert/>{label}</span>;
  }
  if (st === 'missing') {
    return <span className="tpl4-var missing" title={title || 'Missing context — no source connected'}><i className="vd"/>{label}</span>;
  }
  if (st === 'future') {
    return (
      <span className={`tpl4-var future ${cat}`} title={title || 'Stored now — resolves with the rendering layer'}>
        <i className="vd"/>{label}<span className="vfut"><TII.eyeoff/></span>
      </span>
    );
  }
  return (
    <span className={`tpl4-var ${cat} ${selected ? 'selected' : ''}`} title={title}>
      <i className="vd"/>{label}
    </span>
  );
};

Object.assign(window, {
  TII4, VAR_CATS, VARIABLES, VAR_CONTEXT, varCatsForType,
  INSERT_GROUPS, BLOCKS, AVAIL, TPL5_COPY,
  TplAvail, TplAvailBadge, TplVarToken,
});
