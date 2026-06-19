// templates-components.jsx
// Attendoor — Event Templates module primitives.
// Builds on the Items canvas language (II icons, badges, panel chrome).
// The Tiptap document editor is the primary surface; metadata lives in the
// supporting right-hand inspector.

// ───────── Template-specific icons ─────────
const TII = {
  briefing: () => <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M3 2.5h6l3 3v8a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1Z" strokeLinejoin="round"/><path d="M9 2.5v3h3M5 8.5h6M5 11h4" strokeLinecap="round"/></svg>,
  portal:   () => <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="2.5" y="3" width="11" height="10" rx="1.6"/><path d="M2.5 6h11M5 9.2h3.4M5 11h2.2" strokeLinecap="round"/></svg>,
  email:    () => <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="2.2" y="3.5" width="11.6" height="9" rx="1.6"/><path d="m2.6 4.5 5.4 4 5.4-4" strokeLinejoin="round"/></svg>,

  bold:      () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M5 3h4.2a2.4 2.4 0 0 1 0 4.8H5V3Z" strokeLinejoin="round"/><path d="M5 7.8h4.8a2.6 2.6 0 0 1 0 5.2H5V7.8Z" strokeLinejoin="round"/></svg>,
  italic:    () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M10.5 3H7M9 13H5.5M9.2 3 6.8 13"/></svg>,
  underline: () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M4.5 2.8v4.4a3.5 3.5 0 0 0 7 0V2.8M3.5 13.5h9"/></svg>,
  bullet:    () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M6 4h7M6 8h7M6 12h7"/><circle cx="3" cy="4" r="1.1" fill="currentColor" stroke="none"/><circle cx="3" cy="8" r="1.1" fill="currentColor" stroke="none"/><circle cx="3" cy="12" r="1.1" fill="currentColor" stroke="none"/></svg>,
  ordered:   () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M6.5 4h7M6.5 8h7M6.5 12h7"/><path d="M2.2 2.8h1v2.6M2 5.4h1.8M2 8.2c0-.5.4-.8.9-.8s.9.3.9.8c0 .8-1.8 1-1.8 2h1.8M2.2 10.8h1.4l-.9 1.1c.5 0 .9.3.9.8s-.4.8-.9.8-.8-.3-.9-.6" strokeWidth="1.2"/></svg>,
  link:      () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M6.5 9.5 9.5 6.5M7 4.5l.8-.8a2.3 2.3 0 0 1 3.3 3.3l-.8.8M9 11.5l-.8.8a2.3 2.3 0 0 1-3.3-3.3l.8-.8"/></svg>,
  image:     () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="2.5" y="3" width="11" height="10" rx="1.5"/><circle cx="6" cy="6.5" r="1.2"/><path d="m3.5 12 3-3 2.2 2 2-1.6 1.8 1.6" strokeLinejoin="round"/></svg>,
  undo:      () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 5H9.5a3.5 3.5 0 0 1 0 7H6M5 5l2.2-2M5 5l2.2 2"/></svg>,
  redo:      () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5H6.5a3.5 3.5 0 0 0 0 7H10M11 5 8.8 3M11 5 8.8 7"/></svg>,
  quote:     () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"><path d="M3 5.5C3 4.7 3.7 4 4.5 4H6v2.5C6 8 5 9 3.5 9.2M10 5.5C10 4.7 10.7 4 11.5 4H13v2.5C13 8 12 9 10.5 9.2"/></svg>,
  divider:   () => <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M2.5 8h11M5 4.5h6M5 11.5h6" opacity="0.5"/><path d="M2.5 8h11"/></svg>,
  lock:      () => <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3"><rect x="3" y="6.2" width="8" height="6" rx="1.2"/><path d="M4.8 6.2V4.8a2.2 2.2 0 0 1 4.4 0v1.4"/></svg>,
  users:     () => <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="6" cy="6.5" r="2.3"/><path d="M2 13c.6-2 2.2-3 4-3s3.4 1 4 3" strokeLinecap="round"/></svg>,
  retry:     () => <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M11 6.2A4.2 4.2 0 1 0 11.4 8.6M11 6.2V3.4M11 6.2H8.4"/></svg>,
  eyeoff:    () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="M2 8s2.4-4 6-4 6 4 6 4-2.4 4-6 4a6.7 6.7 0 0 1-3-.7M2 2l12 12"/></svg>,
  alert:     () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M8 2 14.5 13.5h-13L8 2Z" strokeLinejoin="round"/><path d="M8 6.5v3.2M8 11.6v.01" strokeLinecap="round"/></svg>,
  refresh:   () => <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M13 8a5 5 0 1 1-1.5-3.6M13 3.2V5.4H10.8"/></svg>,
};

// ───────── Type metadata ─────────
const TPL_TYPES = {
  briefing_page: { key:'briefing', label:'Briefing page', glyph:'briefing', c:'var(--tpl-briefing)',
    desc:'For arrival info, parking, access notes, accreditation instructions, and crew or artist briefings.' },
  order_portal:  { key:'portal', label:'Order portal', glyph:'portal', c:'var(--tpl-portal)',
    desc:'For content shown to buyers while completing or reviewing an order.' },
  order_email:   { key:'email', label:'Order email', glyph:'email', c:'var(--tpl-email)',
    desc:'For email content sent around order communication.' },
};
const typeC = (t) => TPL_TYPES[t]?.c || 'var(--accent-primary)';

// ───────── Sample data ─────────
const TEMPLATES_DATA = [
  { id:'arrival', name:'Arrival & access briefing', type:'briefing_page', status:'active',
    desc:'Gate times, wristband collection, and site access for all crew and artists.',
    updated:'2h ago', usedBy:[{id:'crew',name:'Crew',count:96,color:'#475567'},{id:'artists',name:'Artists',count:42,color:'#9C2B49'}] },
  { id:'parking', name:'Parking & vehicle access', type:'briefing_page', status:'active',
    desc:'Where to park, vehicle passes, and load-in routes for production vehicles.',
    updated:'Yesterday', usedBy:[{id:'crew',name:'Crew',count:96,color:'#475567'}] },
  { id:'accred', name:'Accreditation instructions', type:'briefing_page', status:'active',
    desc:'How to collect credentials on site, ID requirements, and pickup windows.',
    updated:'3 days ago', usedBy:[] },
  { id:'vip', name:'VIP welcome briefing', type:'briefing_page', status:'active',
    desc:'Lounge access, hospitality times, and concierge contacts for VIP guests.',
    updated:'5 days ago', usedBy:[{id:'vip',name:'VIP Guests',count:64,color:'#8B5CF6'}] },
  { id:'orderportal', name:'Partner order portal intro', type:'order_portal', status:'active',
    desc:'Welcome copy and ordering guidance shown to partners in the order portal.',
    updated:'1 week ago', usedBy:[] },
  { id:'orderemail', name:'Order confirmation email', type:'order_email', status:'active',
    desc:'Confirmation body sent to partners after an order is submitted.',
    updated:'2 weeks ago', usedBy:[] },
  { id:'oldbrief', name:'2025 arrival briefing (retired)', type:'briefing_page', status:'archived',
    desc:'Last year’s arrival notes. Kept for reference.',
    updated:'Apr 12', usedBy:[] },
];
const byTplId = (id) => TEMPLATES_DATA.find(t => t.id === id);

// ───────── Badges ─────────
const TplTypeBadge = ({ type }) => {
  const t = TPL_TYPES[type];
  return <span className={`tpl-tbadge ${t.key}`}><i className="tdot"/>{t.label}</span>;
};
const TplStatusBadge = ({ status }) => (
  <span className={`it-sbadge ${status === 'archived' ? 'archived' : 'active'}`}><i className="sw"/>{status === 'archived' ? 'Archived' : 'Active'}</span>
);

// ───────── Sidebar (Templates active under Settings) ─────────
const TemplatesSidebar = () => (
  <aside className="sb">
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
        <div className="sb-link"><span className="label">Items</span><span className="badge">8</span></div>
        <div className="sb-link active"><span className="label">Templates</span><span className="badge">6</span></div>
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

// ───────── Page header + summary chips ─────────
const TplPageHeader = ({ canManage = true }) => (
  <div className="tpl-pagehead">
    <div className="head-text">
      <h1>Templates</h1>
      <p className="sub">Reusable event content for briefing pages, order portals, and order emails.</p>
    </div>
    {canManage && (
      <div className="head-actions">
        <button className="create-btn">New template <span className="kbd">N</span></button>
      </div>
    )}
  </div>
);
const TplChips = () => (
  <div className="tpl-chips">
    <span className="tpl-chip"><b>4</b> active</span>
    <span className="tpl-chip"><b>1</b> archived</span>
    <span className="tpl-chip"><i className="dotc" style={{ background:'var(--tpl-briefing)' }}/><b>4</b> briefing pages</span>
    <span className="tpl-chip"><i className="dotc" style={{ background:'var(--tpl-portal)' }}/><b>1</b> order portal</span>
    <span className="tpl-chip"><i className="dotc" style={{ background:'var(--tpl-email)' }}/><b>1</b> order email</span>
  </div>
);

// ───────── Browser toolbar ─────────
const TplBrowserToolbar = ({ status = 'Active', type = 'All types', search = '', compact }) => (
  <div className="tpl-toolbar-row">
    <div className="it-search" style={{ flex: compact ? '1 1 100%' : '1 1 160px' }}>
      <span className="ic-l"><II.search/></span>
      <input value={search} placeholder="Search templates…" readOnly/>
      {search && <span className="ic-r"><button className="icon-btn" style={{ width:18, height:18 }}><II.x/></button></span>}
    </div>
    <button className="tpl-filter"><span>Status:</span><span className="fv">{status}</span><span className="ch"><II.chev/></span></button>
    <button className="tpl-filter"><span>Type:</span><span className="fv">{type}</span><span className="ch"><II.chev/></span></button>
  </div>
);

// ───────── Browser row ─────────
const TplRow = ({ t, active, compact }) => {
  const ty = TPL_TYPES[t.type];
  return (
    <div className={`tpl-row ${active ? 'active' : ''} ${t.status === 'archived' ? 'archived' : ''}`} style={{ '--tpl-c': ty.c }}>
      <span className="tpl-ico">{React.createElement(TII[ty.glyph])}</span>
      <div className="body">
        <div className="line1">
          <span className="nm">{t.name}</span>
        </div>
        {!compact && <div className="excerpt">{t.desc}</div>}
        <div className="meta2">
          <TplTypeBadge type={t.type}/>
          {t.usedBy.length > 0 && (
            <>
              <span className="dot">·</span>
              <span className="tpl-usage-tag"><TII.users/>Used by {t.usedBy.length} guestlist{t.usedBy.length>1?'s':''}</span>
            </>
          )}
        </div>
      </div>
      <div className="right-col">
        <TplStatusBadge status={t.status}/>
        <span className="updated">{t.updated}</span>
        <button className="row-act-btn" aria-label="Row actions"><II.more/></button>
      </div>
    </div>
  );
};

// ───────── Browser panel ─────────
const TplBrowser = ({ selected, compact, status = 'Active', type = 'All types', items, showHeader = true, withChips = false, canManage = true }) => {
  const data = items ?? TEMPLATES_DATA.filter(t => status === 'Archived' ? t.status === 'archived' : status === 'All' ? true : t.status === 'active');
  return (
    <section className="panel">
      <PanelTopbar crumbs={[{ label:'Settings' }, { label:'Templates', active:true }]} right={compact ? <button className="create-btn" style={{ height:28 }}><II.plus/>New</button> : undefined}/>
      {showHeader && !compact && <TplPageHeader canManage={canManage}/>}
      {withChips && <TplChips/>}
      <TplBrowserToolbar status={status} type={type} compact={compact}/>
      <div className="panel-body">
        <div className="tpl-list">
          {data.map(t => <TplRow key={t.id} t={t} active={selected === t.id} compact={compact}/>)}
        </div>
      </div>
    </section>
  );
};

// ───────── Editor: identity header ─────────
const TplEditorHeader = ({ t, save = 'saved', readOnly, archived }) => {
  const ty = TPL_TYPES[t.type];
  const saveMap = {
    saved: { cls:'saved', label:'Saved' },
    unsaved: { cls:'unsaved', label:'Unsaved changes' },
    saving: { cls:'saving', label:'Saving…' },
    failed: { cls:'failed', label:'Save failed' },
  }[save];
  return (
    <div className="tpl-edit-head" style={{ '--tpl-c': ty.c }}>
      <span className="tpl-ico">{React.createElement(TII[ty.glyph])}</span>
      <div className="meta">
        <div className="nm-row">
          {readOnly
            ? <span style={{ fontSize:16, fontWeight:600, letterSpacing:'-0.01em' }}>{t.name}</span>
            : <input className="tpl-name-input" defaultValue={t.name} readOnly/>}
          <TplStatusBadge status={archived ? 'archived' : t.status}/>
          {t.usedBy.length > 0 && <span className="tpl-lock"><TII.lock/>Type locked</span>}
        </div>
        <div className="state-strip">
          <TplTypeBadge type={t.type}/>
          <span className="dot">·</span>
          {!readOnly && !archived
            ? <span className={`tpl-savedot ${saveMap.cls}`}><i className="d"/>{saveMap.label}</span>
            : <span>Last updated {t.updated}</span>}
        </div>
      </div>
      <div className="head-actions">
        <button className="row-act-btn" style={{ width:28, height:28, color:'var(--text-muted)' }} aria-label="Template actions"><II.more/></button>
      </div>
    </div>
  );
};

// ───────── Editor: rich-text toolbar ─────────
const TplRichToolbar = ({ block = 'Paragraph', active = [], canUndo = true, canRedo = false, disabled }) => (
  <div className="tpl-rt-toolbar" style={disabled ? { opacity:0.55, pointerEvents:'none' } : undefined}>
    <button className="tpl-block-select"><span>{block}</span><span className="ch"><II.chev/></span></button>
    <span className="tpl-tb-divider"/>
    <button className={`tpl-tb-btn ${active.includes('bold') ? 'on' : ''}`} aria-label="Bold"><TII.bold/></button>
    <button className={`tpl-tb-btn ${active.includes('italic') ? 'on' : ''}`} aria-label="Italic"><TII.italic/></button>
    <button className={`tpl-tb-btn ${active.includes('underline') ? 'on' : ''}`} aria-label="Underline"><TII.underline/></button>
    <span className="tpl-tb-divider"/>
    <button className={`tpl-tb-btn ${active.includes('bullet') ? 'on' : ''}`} aria-label="Bullet list"><TII.bullet/></button>
    <button className={`tpl-tb-btn ${active.includes('ordered') ? 'on' : ''}`} aria-label="Ordered list"><TII.ordered/></button>
    <button className={`tpl-tb-btn ${active.includes('link') ? 'on' : ''}`} aria-label="Link"><TII.link/></button>
    <span className="tpl-tb-divider"/>
    <button className="tpl-tb-btn wide" aria-label="Insert media"><TII.image/>Media</button>
    <span className="tpl-tb-spacer"/>
    <button className="tpl-tb-btn" aria-label="Undo" disabled={!canUndo}><TII.undo/></button>
    <button className="tpl-tb-btn" aria-label="Redo" disabled={!canRedo}><TII.redo/></button>
  </div>
);

// ───────── Editor: media node ─────────
const TplMediaNode = ({ name = 'site-access-map.png', fileId = 'file_8f2a9c41', status = 'uploaded', progress = 64 }) => (
  <div className={`tpl-media ${status}`} contentEditable={false}>
    <div className="thumb">{status === 'uploading' ? <TII.refresh/> : <TII.image/>}</div>
    <div className="m-body">
      <div className="m-top">
        <span className="m-name">{name}</span>
        <span className={`tpl-mstatus ${status}`}>
          {status === 'uploaded' && <><II.ok/>Uploaded</>}
          {status === 'uploading' && <>Uploading…</>}
          {status === 'failed' && <><TII.alert/>Upload failed</>}
        </span>
      </div>
      <div className="m-fid"><span className="k">file_id</span>{fileId}</div>
      {status === 'uploading'
        ? <div className="m-progress"><i style={{ width: progress + '%' }}/></div>
        : <div className="m-note">Template media · stored as <b>file_id</b> only. No permanent URL is saved in template content.</div>}
    </div>
    <div className="m-actions">
      {status === 'failed' && <button className="btn xs"><TII.retry/>Retry</button>}
      <button className="row-act-btn" style={{ width:24, height:24, color:'var(--text-muted)' }} aria-label="Remove media"><II.x/></button>
    </div>
  </div>
);

// ───────── Editor: document surface ─────────
// kind: 'briefing' (rich sample) | 'empty' (placeholder + guide) | 'portal' | 'email'
const TplDocument = ({ kind = 'briefing', wide, withCaret, readOnly }) => {
  if (kind === 'empty') {
    return (
      <div className="tpl-doc-scroll">
        <div className={`tpl-doc ${wide ? 'tpl-doc-wide' : ''}`}>
          <p className="tpl-doc-placeholder">Start writing this template…{withCaret && <span className="tpl-caret"/>}</p>
          <div className="tpl-doc-guide">
            <div className="gt">Add the content that will be reused for this event.</div>
            <ul>
              <li>Use headings, lists, links, and media placeholders.</li>
              <li>Variables and preview will be added in a later rendering phase.</li>
            </ul>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="tpl-doc-scroll">
      <div className={`tpl-doc ${wide ? 'tpl-doc-wide' : ''}`}>
        <h1>Arrival &amp; access</h1>
        <p>Welcome to <strong>Summer Warehouse Festival</strong>. This briefing covers everything you need to arrive on site, collect your credential, and get to your area. Please read it fully before your call time.{withCaret && <span className="tpl-caret"/>}</p>
        <h2>Gate times</h2>
        <p>Crew and artist gates open at the times below. Arrive within your window so accreditation can process you without delays.</p>
        <ul>
          <li><strong>Friday</strong> — Crew load-in from 07:00, artist arrivals from 14:00.</li>
          <li><strong>Saturday</strong> — All gates open 09:00.</li>
          <li><strong>Sunday</strong> — All gates open 09:00, final load-out from 23:30.</li>
        </ul>
        <h2>Wristband collection</h2>
        <p>Collect your wristband at the <a href="#">Accreditation Portacabin</a> by the North Gate. Bring photo ID that matches your accreditation name.</p>
        <TplMediaNode/>
        <h3>What to bring</h3>
        <ol>
          <li>Photo ID (passport or driving licence).</li>
          <li>Your accreditation reference from the confirmation email.</li>
          <li>High-vis and safety boots if you are working load-in.</li>
        </ol>
        <blockquote>Lost your reference? Contact the production office at <em>ops@swf.example</em> — do not arrive without it.</blockquote>
      </div>
    </div>
  );
};

// ───────── Editor: save bar ─────────
const TplSaveBar = ({ save = 'saved', isNew, archived }) => {
  const dirty = save === 'unsaved' || save === 'saving' || isNew;
  const helper = save === 'unsaved' ? 'Unsaved changes' : save === 'saving' ? 'Saving…' : save === 'failed' ? 'Save failed — retry' : 'No unsaved changes';
  return (
    <div className="tpl-savebar">
      {archived
        ? <button className="btn sm restore-btn"><II.restore/>Restore template</button>
        : !isNew && <button className="archive-link"><II.archive/>Archive template</button>}
      <span className={`helper ${dirty ? 'dirty' : ''}`}>{helper}</span>
      <div className="right">
        <button className="btn ghost">Cancel</button>
        <button className={`btn primary ${dirty ? '' : 'disabled'}`}>{isNew ? 'Create template' : 'Save changes'}</button>
      </div>
    </div>
  );
};

// ───────── Inspector ─────────
const TplInspector = ({ t, locked, readOnly, styleOpen }) => {
  const ty = TPL_TYPES[t.type];
  return (
    <section className="tpl-inspector">
      <div className="tpl-insp-head">
        <span className="t">Properties</span>
        <button className="collapse" aria-label="Collapse inspector"><svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M5 3l4 4-4 4"/></svg></button>
      </div>
      <div className="tpl-insp-body">
        {/* Template properties */}
        <div className="tpl-insp-sec">
          <div className="sh">Template properties</div>
          <div className="tpl-ifield">
            <span className="flab">Name <span className="req">*</span></span>
            <input className="tpl-iinput" defaultValue={t.name} readOnly={readOnly}/>
            <span className="fhelp">Unique within this event and type.</span>
          </div>
          <div className="tpl-ifield">
            <span className="flab">Type</span>
            <div className={`tpl-itype ${locked ? 'locked' : ''}`}>
              <TplTypeBadge type={t.type}/>
              <span className="grow"/>
              {locked ? <TII.lock/> : <span style={{ color:'var(--text-muted)' }}><II.chev/></span>}
            </div>
            {locked && <span className="fhelp" style={{ color:'var(--warn)' }}>Type can’t be changed because this template is already used.</span>}
          </div>
          <div className="tpl-ifield">
            <span className="flab">Description <span className="charcount">{(t.desc||'').length}/500</span></span>
            <textarea className="tpl-itextarea" defaultValue={t.desc} readOnly={readOnly}/>
          </div>
          <div className="tpl-ifield">
            <span className="flab">Status</span>
            <div className="tpl-istatus-row">
              <TplStatusBadge status={t.status}/>
              <span className="fhelp">Changed via Archive / Restore.</span>
            </div>
          </div>
        </div>

        {/* Usage */}
        <div className="tpl-insp-sec">
          <div className="sh">Usage</div>
          {t.type === 'briefing_page' ? (
            t.usedBy.length > 0 ? (
              <>
                <div className="tpl-usage-card">
                  {t.usedBy.map(g => (
                    <div key={g.id} className="uc-row"><span className="gl-dot" style={{ background:g.color }}/><span className="gl-nm">{g.name}</span><span className="gl-ct">{g.count}</span></div>
                  ))}
                </div>
                <div className="tpl-locknote" style={{ marginTop:10 }}><TII.lock/><span>This template’s type is locked because it is already used by a guestlist.</span></div>
              </>
            ) : (
              <div className="tpl-usage-empty">Not used yet. Briefing templates can be selected from a guestlist’s editor.</div>
            )
          ) : (
            <div className="tpl-futurenote"><II.info/><span>Order usage will appear here once order templates are wired.</span></div>
          )}
        </div>

        {/* Style configuration */}
        <div className="tpl-insp-sec">
          <div className={`tpl-collapse-h ${styleOpen ? 'open' : ''}`}>
            <span className="ch"><II.caret/></span>
            <span className="t">Style configuration</span>
            <span style={{ marginLeft:'auto', fontSize:10, color:'var(--text-quiet)' }}>Optional</span>
          </div>
          {styleOpen && (
            <div className="tpl-json">
              <textarea defaultValue={'{\n  "accent": "#5E6AD2",\n  "density": "comfortable"\n}'} readOnly={readOnly}/>
              <div className="jhelp">Optional JSON for future rendering surfaces. Must be a JSON object.</div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="tpl-insp-sec">
          <div className="sh">Actions</div>
          {t.status === 'archived'
            ? <button className="btn sm block"><II.restore/>Restore template</button>
            : <button className="btn sm block" style={{ color:'var(--danger)', borderColor:'rgba(200,54,45,0.28)' }}><II.archive/>Archive template</button>}
          <div className="fhelp" style={{ marginTop:8 }}>Templates are never permanently deleted.</div>
        </div>
      </div>
    </section>
  );
};

const TplInspectorRail = () => (
  <div className="tpl-insp-rail">
    <button className="rbtn" aria-label="Expand inspector"><svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M9 3 5 7l4 4"/></svg></button>
    <span className="rlabel">Properties</span>
  </div>
);

// ───────── Type cards (create) ─────────
const TplTypeCard = ({ type, on }) => {
  const t = TPL_TYPES[type];
  return (
    <button className={`tpl-typecard ${on ? 'on' : ''}`} style={{ '--tpl-c': t.c }}>
      <div style={{ display:'flex', alignItems:'center', gap:10 }}>
        <span className="tc-ico">{React.createElement(TII[t.glyph])}</span>
        <span className="tc-check"><II.check/></span>
      </div>
      <div className="tc-name">{t.label}</div>
      <div className="tc-desc">{t.desc}</div>
    </button>
  );
};

// ───────── Create starter panel ─────────
const TplCreatePanel = ({ selectedType = 'briefing_page', step = 'type' }) => (
  <section className="tpl-editor">
    <div className="tpl-edit-head" style={{ '--tpl-c': typeC(selectedType) }}>
      <span className="tpl-ico">{React.createElement(TII[TPL_TYPES[selectedType].glyph])}</span>
      <div className="meta">
        <div className="nm-row"><span style={{ fontSize:16, fontWeight:600 }}>New template</span><span className="it-sbadge draft"><i className="sw"/>Draft</span></div>
        <div className="state-strip"><span>Pick a type and name it, then start writing.</span></div>
      </div>
    </div>
    <div className="tpl-doc-scroll">
      <div className="tpl-create-wrap">
        <div className="ct-step">Step 1 · Choose a type</div>
        <h2>What kind of template is this?</h2>
        <p className="ct-sub">Type is required and locks once the template is referenced. Pick the surface this content will be reused on.</p>
        <div className="tpl-typegrid">
          <TplTypeCard type="briefing_page" on={selectedType === 'briefing_page'}/>
          <TplTypeCard type="order_portal" on={selectedType === 'order_portal'}/>
          <TplTypeCard type="order_email" on={selectedType === 'order_email'}/>
        </div>
        <div className="tpl-create-fields">
          <div className="tpl-cf">
            <span className="flab">Name <span className="req">*</span></span>
            <input placeholder="e.g. Arrival & access briefing" defaultValue={step === 'named' ? 'Arrival & access briefing' : ''} readOnly/>
            <span className="fhelp">1–120 characters. Unique within this event and type.</span>
          </div>
          <div className="tpl-cf">
            <span className="flab">Description</span>
            <textarea placeholder="Optional — what this template is for…" readOnly/>
            <span className="fhelp">Optional. Max 500 characters.</span>
          </div>
        </div>
      </div>
    </div>
    <div className="tpl-savebar">
      <span className="helper">Status defaults to Active</span>
      <div className="right">
        <button className="btn ghost">Cancel</button>
        <button className={`btn primary ${step === 'named' ? '' : 'disabled'}`}>Create template</button>
      </div>
    </div>
  </section>
);

// ───────── Notices ─────────
const TplNotice = ({ tone = 'info', icon, title, children, action }) => (
  <div className={`tpl-notice ${tone}`}>
    {icon}
    <span><span className="nt">{title}</span> {children}</span>
    {action && <span className="na">{action}</span>}
  </div>
);

// ───────── Dialog ─────────
const TplDialog = () => (
  <div className="tpl-dialog-scrim">
    <div className="tpl-dialog">
      <div className="dh">
        <div className="di"><TII.alert/></div>
        <h3>Discard unsaved changes?</h3>
        <p>Your template changes haven’t been saved.</p>
      </div>
      <div className="df">
        <button className="btn ghost">Keep editing</button>
        <button className="btn danger">Discard changes</button>
      </div>
    </div>
  </div>
);

// ───────── State panels ─────────
const TplStateEmpty = ({ canManage = true }) => (
  <div className="it-empty" style={{ maxWidth:560, margin:'0 auto', paddingTop:48 }}>
    <span className="ic-wrap"><TII.briefing/></span>
    <div className="ttl">Create your first template</div>
    <div className="sub" style={{ maxWidth:380 }}>Templates store reusable event content for briefings, portals, and emails.</div>
    {canManage && (
      <div style={{ width:'100%', marginTop:18, maxWidth:560 }}>
        <div className="tpl-typegrid">
          <TplTypeCard type="briefing_page"/>
          <TplTypeCard type="order_portal"/>
          <TplTypeCard type="order_email"/>
        </div>
        <div style={{ marginTop:18 }}><button className="btn primary"><II.plus/>New template</button></div>
      </div>
    )}
  </div>
);
const TplStateFilteredEmpty = () => (
  <div className="it-empty" style={{ paddingTop:60 }}>
    <span className="ic-wrap"><II.search/></span>
    <div className="ttl">No templates match these filters</div>
    <div className="sub">Try a different search, status, or type.</div>
    <div className="acts"><button className="btn sm">Clear filters</button></div>
  </div>
);
const TplStateError = () => (
  <div className="it-empty" style={{ paddingTop:60 }}>
    <span className="ic-wrap" style={{ color:'var(--danger)' }}><TII.alert/></span>
    <div className="ttl">Templates couldn’t be loaded</div>
    <div className="sub">Something went wrong fetching this event’s templates.</div>
    <div className="acts"><button className="btn sm"><TII.refresh/>Retry</button></div>
  </div>
);
const TplStateAccessLimited = () => (
  <div className="it-empty" style={{ paddingTop:60 }}>
    <span className="ic-wrap"><TII.lock/></span>
    <div className="ttl">You don’t have access to templates</div>
    <div className="sub">Ask an event admin for access to view this event’s templates.</div>
  </div>
);
const TplStateNotFound = () => (
  <div className="it-empty" style={{ paddingTop:60 }}>
    <span className="ic-wrap"><TII.eyeoff/></span>
    <div className="ttl">Template not found</div>
    <div className="sub">It may have been removed or you may no longer have access.</div>
    <div className="acts"><button className="btn sm"><II.back/>Back to templates</button></div>
  </div>
);
const TplSkeletonRows = ({ rows = 5 }) => (
  <div>
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="it-sk-row" style={{ gridTemplateColumns:'32px minmax(0,1fr) 70px', minHeight:64 }}>
        <span className="it-sk" style={{ width:32, height:32, borderRadius:8 }}/>
        <div>
          <div className="it-sk" style={{ width:'62%', marginBottom:7 }}/>
          <div className="it-sk" style={{ width:'42%', height:10 }}/>
        </div>
        <div className="it-sk" style={{ width:54, height:16, borderRadius:999 }}/>
      </div>
    ))}
  </div>
);
const TplEditorSkeleton = () => (
  <section className="tpl-editor">
    <div className="tpl-edit-head" style={{ '--tpl-c':'var(--accent-primary)' }}>
      <span className="it-sk" style={{ width:36, height:36, borderRadius:9 }}/>
      <div style={{ flex:1 }}><div className="it-sk" style={{ width:'45%', height:16, marginBottom:9 }}/><div className="it-sk" style={{ width:'30%', height:11 }}/></div>
    </div>
    <div className="tpl-rt-toolbar"><div className="it-sk" style={{ width:120, height:30, borderRadius:7 }}/><div className="it-sk" style={{ width:160, height:30, borderRadius:7 }}/></div>
    <div className="tpl-doc-scroll"><div className="tpl-doc">
      {[70,90,80,55,85,40].map((w,i) => <div key={i} className="it-sk" style={{ width:w+'%', height:16, marginBottom:14, borderRadius:6 }}/>)}
    </div></div>
  </section>
);

// ───────── Guestlist briefing-template selector ─────────
const GuestlistBriefingSelector = ({ variant = 'selected' }) => {
  // variant: selected | placeholder | open | empty | empty-readonly | unavailable
  return (
    <div className="tpl-gl-demo">
      <div className="tpl-gl-field">
        <span className="flab">Briefing template</span>

        {variant === 'selected' && (
          <>
            <div className="tpl-gl-select">
              <span className="sel-ico"><TII.briefing/></span>
              <div className="sel-body">
                <div className="sel-nm">Arrival &amp; access briefing</div>
                <div className="sel-desc">Gate times, wristband collection, and site access.</div>
              </div>
              <span className="tpl-tbadge briefing" style={{ flex:'0 0 auto' }}><i className="tdot"/>Briefing page</span>
              <button className="sel-clear" aria-label="Clear"><II.x/></button>
            </div>
            <span className="fhelp" style={{ fontSize:11, color:'var(--text-muted)' }}>Shown to attendees on this guestlist as their briefing page.</span>
          </>
        )}

        {variant === 'placeholder' && (
          <div className="tpl-gl-select">
            <span className="sel-ico" style={{ background:'var(--panel-bg-3)', color:'var(--text-muted)' }}><TII.briefing/></span>
            <div className="sel-body"><span className="sel-ph">Select a briefing template…</span></div>
            <span className="sel-ch"><II.chev/></span>
          </div>
        )}

        {variant === 'open' && (
          <>
            <div className="tpl-gl-select open">
              <span className="sel-ico" style={{ background:'var(--panel-bg-3)', color:'var(--text-muted)' }}><TII.briefing/></span>
              <div className="sel-body"><span className="sel-ph">Select a briefing template…</span></div>
              <span className="sel-ch"><II.chev/></span>
            </div>
            <div className="tpl-gl-pop">
              <div className="pop-search"><input placeholder="Search briefing templates…" readOnly/></div>
              {TEMPLATES_DATA.filter(t => t.type==='briefing_page' && t.status==='active').map((t,i) => (
                <div key={t.id} className={`tpl-gl-opt ${i===0?'on':''}`}>
                  <span className="o-ico"><TII.briefing/></span>
                  <div className="o-body"><div className="o-nm">{t.name}</div><div className="o-desc">{t.desc}</div></div>
                  <span className="o-check"><II.check/></span>
                </div>
              ))}
              <div className="pop-foot"><button className="pop-clear">Clear selection</button></div>
            </div>
          </>
        )}

        {variant === 'empty' && (
          <div className="it-empty" style={{ padding:'22px 18px', border:'1px dashed var(--border-3)', borderRadius:9 }}>
            <div className="ttl" style={{ fontSize:13 }}>No briefing templates yet</div>
            <div className="sub" style={{ fontSize:11.5 }}>Create a briefing page template to use it here.</div>
            <div className="acts"><button className="btn primary sm"><II.plus/>Create briefing template</button></div>
          </div>
        )}

        {variant === 'empty-readonly' && (
          <div className="it-empty" style={{ padding:'22px 18px', border:'1px dashed var(--border-3)', borderRadius:9 }}>
            <div className="ttl" style={{ fontSize:13 }}>No briefing templates yet</div>
            <div className="sub" style={{ fontSize:11.5 }}>Ask an event admin to create one.</div>
          </div>
        )}

        {variant === 'unavailable' && (
          <>
            <div className="tpl-gl-select" style={{ borderColor:'rgba(184,110,0,0.4)' }}>
              <span className="sel-ico" style={{ background:'var(--warn-soft)', color:'var(--warn)' }}><TII.alert/></span>
              <div className="sel-body">
                <div className="sel-nm" style={{ color:'var(--text-muted)' }}>2025 arrival briefing (retired)</div>
                <div className="sel-desc">Previously selected — now archived.</div>
              </div>
              <button className="sel-clear" aria-label="Clear"><II.x/></button>
            </div>
            <span className="tpl-gl-unavail"><TII.alert/>This briefing template is no longer available. Pick another or clear the selection.</span>
          </>
        )}
      </div>
    </div>
  );
};

Object.assign(window, {
  TII, TPL_TYPES, typeC, TEMPLATES_DATA, byTplId,
  TplTypeBadge, TplStatusBadge, TemplatesSidebar,
  TplPageHeader, TplChips, TplBrowserToolbar, TplRow, TplBrowser,
  TplEditorHeader, TplRichToolbar, TplMediaNode, TplDocument, TplSaveBar,
  TplInspector, TplInspectorRail, TplTypeCard, TplCreatePanel,
  TplNotice, TplDialog,
  TplStateEmpty, TplStateFilteredEmpty, TplStateError, TplStateAccessLimited, TplStateNotFound,
  TplSkeletonRows, TplEditorSkeleton, GuestlistBriefingSelector,
});
