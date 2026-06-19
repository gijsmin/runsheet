// templates-frames-v2.jsx
// Artboards for the Event Templates · v2 "two-state" redesign canvas.
// Reuses v1 primitives + the new Tpl2* shell/editor/drawer components.

const Tpl2Shell = ({ children }) => (
  <div className="att" style={{ position:'relative' }}>
    <div className="shell tpl2">
      <TemplatesSidebar/>
      <div className="main">{children}</div>
    </div>
  </div>
);

// ════════ COVER ════════
const Tpl2Frame_Cover = () => (
  <div className="att">
    <div className="cover" style={{ width:'100%', overflow:'auto' }}>
      <div style={{ display:'inline-flex', alignItems:'center', gap:8, fontFamily:'var(--font-mono)', fontSize:11, color:'var(--tpl-briefing-fg)', background:'var(--tpl-briefing-bg)', padding:'3px 10px', borderRadius:999, fontWeight:600, letterSpacing:'0.05em', marginBottom:14 }}>ATTENDOOR · EVENT TEMPLATES · v2 · TWO-STATE</div>
      <h2>A content workspace, not a settings form</h2>
      <p className="lead">v2 replaces the v1 permanent three-pane layout. Event templates are <b>content documents</b>, so the template editor — not a metadata form — is the main experience. The module now has exactly <b>two states</b>, and reuses the <b>Items Canvas v3</b> visual language throughout: event sidebar, floating panels, breadcrumb topbar, segmented filters, list-row density, badges, skeleton/empty states and sticky action bars.</p>

      <div className="summary">
        <b>Why not a permanent 3-pane?</b> A fixed list + editor + inspector layout makes the document column narrow, creates three competing focal points, and forces a details-first mental model. v2 gives the selected template a <b>focused editing canvas</b> that owns the full width. Browsing and editing never compete on screen, and properties open <b>on demand</b> in a slide-over drawer rather than permanently consuming a column.
      </div>

      <div className="tpl2-diag-row">
        <div className="tpl2-diag">
          <div className="lbl">STATE 1 · OVERVIEW</div>
          <div className="ttl">Full-width template browser</div>
          <div className="stack">
            <div className="box sb">Nav</div>
            <div className="box full">Templates list · search · filters · stats</div>
          </div>
        </div>
        <div className="tpl2-diag">
          <div className="lbl">STATE 2 · FOCUSED EDITOR</div>
          <div className="ttl">Document owns the width</div>
          <div className="stack">
            <div className="box sb">Nav</div>
            <div className="box editor">Tiptap document editor</div>
          </div>
        </div>
        <div className="tpl2-diag">
          <div className="lbl">EDITOR · PROPERTIES OPEN</div>
          <div className="ttl">Drawer slides over — no reflow</div>
          <div className="stack rel">
            <div className="box sb">Nav</div>
            <div className="box editor">Editor</div>
            <div className="box drawer over">Props</div>
          </div>
        </div>
      </div>

      <div style={{ marginTop:28, display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12 }}>
        {[
          ['Content-first','Opening a template lands directly in the document. No “Content” vs “Details” tabs — content is never a secondary tab.'],
          ['Properties on demand','Name, type, description, status, usage and style config live in a right slide-over, opened from the header — accessible, never dominant.'],
          ['Explicit save','A sticky save bar shows Save / Cancel and the saved state. Archive & restore are separate actions, never buried in an inspector.'],
          ['file_id media only','Media nodes show a neutral placeholder + file_id. No permanent URLs, storage keys, or rendered preview. Foundation scope only.'],
        ].map(([t,d]) => (
          <div key={t} style={{ background:'#fff', border:'1px solid var(--border-2)', borderRadius:10, padding:'14px 16px' }}>
            <div style={{ fontSize:13, fontWeight:600, marginBottom:4 }}>{t}</div>
            <div style={{ fontSize:11.5, color:'var(--text-secondary)', lineHeight:1.5 }}>{d}</div>
          </div>
        ))}
      </div>

      <h4 style={{ margin:'28px 0 10px', fontSize:14, fontWeight:600 }}>Per-type accents · badges · v2 tokens</h4>
      <div style={{ display:'flex', gap:10, flexWrap:'wrap', marginBottom:18, alignItems:'center' }}>
        <TplTypeBadge type="briefing_page"/>
        <TplTypeBadge type="order_portal"/>
        <TplTypeBadge type="order_email"/>
        <TplStatusBadge status="active"/>
        <TplStatusBadge status="archived"/>
        <span className="tpl-lock"><TII.lock/>Type locked</span>
      </div>
      <pre style={{ background:'var(--panel-bg-3)', border:'1px solid var(--border-2)', borderRadius:8, padding:16, fontFamily:'var(--font-mono)', fontSize:11.5, lineHeight:1.6, color:'var(--text-primary)', maxWidth:780 }}>{`--tpl2-drawer-width:  396px;   /* right slide-over, overlays — no column reflow */
--tpl2-doc-measure:   724px;   /* readable document column, centered */
--tpl2-editor-pad:    32px;
--tpl-briefing: #5E6AD2;  --tpl-portal: #1E5C7E;  --tpl-email: #B86E00;`}</pre>
    </div>
  </div>
);

// ════════ OVERVIEW ════════
const Tpl2Frame_Overview = () => (
  <Tpl2Shell><Tpl2Overview status="Active"/></Tpl2Shell>
);
const Tpl2Frame_OverviewAll = () => (
  <Tpl2Shell><Tpl2Overview status="All" type="All types"/></Tpl2Shell>
);
const Tpl2Frame_OverviewReadOnly = () => (
  <div className="att" style={{ position:'relative' }}>
    <div className="shell tpl2">
      <TemplatesSidebar/>
      <div className="main">
        <Tpl2Overview status="Active" canManage={false}>
          <div className="tpl2-banner" style={{ borderBottom:0 }}>
            <TplNotice tone="info" icon={<TII.eyeoff/>} title="View only.">You can view templates, but you don’t have permission to manage them.</TplNotice>
          </div>
          <div className="tpl2-thead"><span/><span>Template</span><span>Type</span><span>Status</span><span>Usage</span><span className="th-r">Updated</span><span/></div>
          <div className="tpl2-list">
            {TEMPLATES_DATA.filter(t => t.status==='active').map(t => <Tpl2OverviewRow key={t.id} t={t} canManage={false}/>)}
          </div>
        </Tpl2Overview>
      </div>
    </div>
  </div>
);

// ════════ FOCUSED EDITOR ════════
const Tpl2Frame_EditSaved = () => {
  const t = byTplId('arrival');
  return (
    <Tpl2Shell>
      <Tpl2Editor t={t} save="saved" kind="briefing" toolbar={<TplRichToolbar block="Heading 1" active={['bold']}/>}/>
    </Tpl2Shell>
  );
};
const Tpl2Frame_EditingDrawer = () => {
  const t = byTplId('arrival');
  return (
    <Tpl2Shell>
      <Tpl2Editor t={t} save="unsaved" kind="briefing" withCaret propsOpen toolbar={<TplRichToolbar block="Paragraph" active={['bold','bullet']} canRedo/>}/>
      <Tpl2PropertiesDrawer t={t} locked styleOpen/>
    </Tpl2Shell>
  );
};
const Tpl2Frame_EditUnusedDrawer = () => {
  const t = byTplId('accred');
  return (
    <Tpl2Shell>
      <Tpl2Editor t={t} save="saved" kind="briefing" propsOpen toolbar={<TplRichToolbar block="Paragraph"/>}/>
      <Tpl2PropertiesDrawer t={t}/>
    </Tpl2Shell>
  );
};
const Tpl2Frame_Wide = () => {
  const t = byTplId('arrival');
  return (
    <Tpl2Shell>
      <Tpl2Editor t={t} save="saved" kind="briefing" propsOpen toolbar={<TplRichToolbar block="Heading 1"/>}/>
      <Tpl2PropertiesDrawer t={t} locked/>
    </Tpl2Shell>
  );
};

// ════════ PROPERTIES DRAWER · isolated states ════════
const Tpl2Frame_DrawerStates = () => {
  const used = byTplId('arrival');
  const unused = byTplId('accred');
  const portal = byTplId('orderportal');
  const DrawerCard = ({ label, children }) => (
    <div style={{ display:'flex', flexDirection:'column', gap:9 }}>
      <div style={{ fontFamily:'var(--font-mono)', fontSize:10.5, color:'var(--text-muted)', letterSpacing:'0.02em' }}>{label}</div>
      <div style={{ position:'relative', height:560, width:396, borderRadius:12, overflow:'hidden', boxShadow:'0 1px 2px rgba(20,20,30,0.05), 0 8px 24px -14px rgba(20,20,30,0.14)' }}>
        <div className="att" style={{ position:'absolute', inset:0, display:'block' }}>
          <aside className="tpl2-drawer" style={{ position:'absolute', inset:0, width:'auto', maxWidth:'none', animation:'none', boxShadow:'none' }}>
            {children}
          </aside>
        </div>
      </div>
    </div>
  );
  return (
    <div className="att">
      <div className="tpl2-spec">
        <div className="eyebrow">Properties · right slide-over</div>
        <h3>Drawer states</h3>
        <p className="lead">Opened from the <b>Properties</b> button in the editor header. Right slide-over on desktop, full-screen sheet on mobile. Sections: template properties, usage, style configuration, actions. Closed by default so the editor keeps the width.</p>
        <div style={{ display:'flex', gap:26, flexWrap:'wrap', alignItems:'flex-start' }}>
          <DrawerCard label="BRIEFING · USED · TYPE LOCKED">
            <Tpl2DrawerInner t={used} locked/>
          </DrawerCard>
          <DrawerCard label="BRIEFING · NOT USED · TYPE EDITABLE">
            <Tpl2DrawerInner t={unused} styleOpen/>
          </DrawerCard>
          <DrawerCard label="ORDER EMAIL · FUTURE USAGE NOTE">
            <Tpl2DrawerInner t={portal}/>
          </DrawerCard>
        </div>
      </div>
    </div>
  );
};
// inner-only drawer (head + body) for the isolated state cards
const Tpl2DrawerInner = ({ t, locked, styleOpen, readOnly, nameError, descError, styleInvalid }) => (
  <>
    <div className="tpl2-drawer-head"><span className="t">Properties</span><button className="close" aria-label="Close"><II.x/></button></div>
    <div className="tpl2-drawer-body">
      <div className="tpl2-dsec">
        <div className="sh">Template properties</div>
        <div className="tpl2-field"><span className="flab">Name <span className="req">*</span></span><input className={`tpl2-iinput ${nameError ? 'error' : ''}`} defaultValue={t.name} readOnly/>{nameError ? <span className="ferror"><II.err/>{nameError}</span> : <span className="fhelp">1–120 characters. Unique within this event and type.</span>}</div>
        <div className="tpl2-field"><span className="flab">Type</span><div className={`tpl2-itype ${locked ? 'locked' : ''}`}><TplTypeBadge type={t.type}/><span className="grow"/>{locked ? <span style={{ color:'var(--text-muted)' }}><TII.lock/></span> : <span style={{ color:'var(--text-muted)' }}><II.chev/></span>}</div>{locked ? <span className="fhelp" style={{ color:'var(--warn)' }}>Type can’t be changed because this template is already used.</span> : <span className="fhelp">Locks once the template is referenced.</span>}</div>
        <div className="tpl2-field"><span className="flab">Description <span className="charcount">{descError ? '512' : (t.desc||'').length}/500</span></span><textarea className={`tpl2-itextarea ${descError ? 'error' : ''}`} defaultValue={t.desc} readOnly/>{descError && <span className="ferror"><II.err/>{descError}</span>}</div>
        <div className="tpl2-field"><span className="flab">Status</span><div className="tpl2-istatus"><TplStatusBadge status={t.status}/><span className="fhelp">Changed via Archive / Restore.</span></div></div>
      </div>
      <div className="tpl2-dsec">
        <div className="sh">Usage</div>
        {t.type === 'briefing_page'
          ? (t.usedBy.length > 0
              ? <><div className="tpl2-usage-card">{t.usedBy.map(g => <div key={g.id} className="tpl2-uc-row"><span className="gl-dot" style={{ background:g.color }}/><span className="gl-nm">{g.name}</span><span className="gl-ct">{g.count}</span></div>)}</div><div className="tpl2-locknote"><TII.lock/><span>Type is locked because this template is selected by a guestlist briefing.</span></div></>
              : <div className="tpl2-usage-empty">This template is not used yet. Briefing templates can be selected from a guestlist’s editor.</div>)
          : <div className="tpl2-futurenote"><II.info/><span>Order usage will appear here once order templates are wired.</span></div>}
      </div>
      <div className="tpl2-dsec">
        <div className={`tpl2-collapse-h ${styleOpen ? 'open' : ''}`}><span className="ch"><II.caret/></span><span className="t">Style configuration</span><span className="opt">Optional</span></div>
        {styleOpen && <div className="tpl2-json"><textarea defaultValue={styleInvalid ? '{ "accent": "#5E6AD2", }' : '{\n  "accent": "#5E6AD2",\n  "density": "comfortable"\n}'} readOnly/><div className={`jhelp ${styleInvalid ? 'err' : ''}`}>{styleInvalid ? 'Style configuration must be a valid JSON object.' : 'Optional JSON for future rendering surfaces. Must be a JSON object.'}</div></div>}
      </div>
      <div className="tpl2-dsec">
        <div className="sh">Actions</div>
        {t.status === 'archived' ? <button className="btn sm block"><II.restore/>Restore template</button> : <button className="btn sm block" style={{ color:'var(--danger)', borderColor:'rgba(200,54,45,0.28)' }}><II.archive/>Archive template</button>}
        <div className="fhelp" style={{ marginTop:9, fontSize:11, color:'var(--text-muted)' }}>Templates are never permanently deleted.</div>
      </div>
    </div>
  </>
);

// ════════ CREATE ════════
const Tpl2Frame_CreateType = () => (
  <Tpl2Shell><Tpl2CreateCanvas selectedType="briefing_page"/></Tpl2Shell>
);
const Tpl2Frame_CreateNamed = () => {
  const draft = { id:'new', name:'Arrival & access briefing', type:'briefing_page', status:'active', desc:'', usedBy:[] };
  return (
    <Tpl2Shell>
      <Tpl2Editor t={draft} save="unsaved" kind="empty" withCaret isNew toolbar={<TplRichToolbar block="Paragraph" canUndo={false}/>}/>
    </Tpl2Shell>
  );
};

// ════════ ARCHIVE / RESTORE ════════
const Tpl2Frame_Archived = () => {
  const t = byTplId('oldbrief');
  return (
    <Tpl2Shell>
      <Tpl2Editor t={t} archived kind="briefing"
        banner={<Tpl2Banner><TplNotice tone="muted" icon={<II.archive/>} title="This template is archived." action={<button className="btn xs"><II.restore/>Restore</button>}>Restore it before editing. Archived templates stay readable.</TplNotice></Tpl2Banner>}/>
    </Tpl2Shell>
  );
};

// ════════ PERMISSIONS / READ-ONLY ════════
const Tpl2Frame_ReadOnly = () => {
  const t = byTplId('arrival');
  return (
    <Tpl2Shell>
      <Tpl2Editor t={t} readOnly kind="briefing"
        banner={<Tpl2Banner><TplNotice tone="info" icon={<TII.eyeoff/>} title="View only.">You can view templates, but you don’t have permission to manage them.</TplNotice></Tpl2Banner>}/>
    </Tpl2Shell>
  );
};
const Tpl2Frame_EventArchived = () => {
  const t = byTplId('arrival');
  return (
    <Tpl2Shell>
      <Tpl2Editor t={t} readOnly kind="briefing"
        banner={<Tpl2Banner><TplNotice tone="warn" icon={<TII.alert/>} title="This event is archived.">Templates are read-only. All edits, archiving, and uploads are disabled.</TplNotice></Tpl2Banner>}/>
    </Tpl2Shell>
  );
};

// ════════ VALIDATION (drawer open with field errors) ════════
const Tpl2Frame_Validation = () => {
  const t = { id:'dup', name:'Arrival & access briefing', type:'briefing_page', status:'active', desc:'', usedBy:[] };
  return (
    <Tpl2Shell>
      <Tpl2Editor t={t} save="failed" kind="empty" withCaret isNew propsOpen toolbar={<TplRichToolbar block="Paragraph" canUndo={false}/>}/>
      <Tpl2PropertiesDrawer t={t} styleOpen styleInvalid
        nameError="A template with this name already exists for this type."
        descError="Description must be 500 characters or fewer."/>
    </Tpl2Shell>
  );
};

// ════════ UNSAVED CHANGES DIALOG ════════
const Tpl2Frame_Dialog = () => {
  const t = byTplId('parking');
  return (
    <div className="att" style={{ position:'relative' }}>
      <div className="shell tpl2">
        <TemplatesSidebar/>
        <div className="main">
          <Tpl2Editor t={t} save="unsaved" kind="briefing" toolbar={<TplRichToolbar block="Paragraph" active={['bold']}/>}/>
        </div>
      </div>
      <TplDialog/>
    </div>
  );
};

// ════════ STATE PANELS (overview) ════════
const Tpl2StatePanel = ({ children, withHead = true, withFilters = true, canManage = true }) => (
  <div className="att">
    <div className="shell tpl2">
      <TemplatesSidebar/>
      <div className="main">
        <section className="panel">
          <PanelTopbar crumbs={[{ label:'Settings' }, { label:'Templates', active:true }]} right={canManage ? <button className="create-btn">New template <span className="kbd">N</span></button> : undefined}/>
          {withHead && (
            <div className="tpl2-ov-head"><div className="head-text"><h1>Templates</h1><p className="sub">Reusable event content for briefing pages, order portals, and order emails.</p></div></div>
          )}
          {withFilters && <Tpl2Filters/>}
          {children}
        </section>
      </div>
    </div>
  </div>
);
const Tpl2Frame_Empty = () => (
  <Tpl2StatePanel withFilters={false}><div className="panel-body"><TplStateEmpty/></div></Tpl2StatePanel>
);
const Tpl2Frame_Loading = () => (
  <Tpl2StatePanel>
    <div className="panel-body">
      <div className="tpl2-thead"><span/><span>Template</span><span>Type</span><span>Status</span><span>Usage</span><span className="th-r">Updated</span><span/></div>
      <TplSkeletonRows rows={6}/>
    </div>
  </Tpl2StatePanel>
);
const Tpl2Frame_Filtered = () => (
  <div className="att">
    <div className="shell tpl2">
      <TemplatesSidebar/>
      <div className="main">
        <section className="panel">
          <PanelTopbar crumbs={[{ label:'Settings' }, { label:'Templates', active:true }]} right={<button className="create-btn">New template <span className="kbd">N</span></button>}/>
          <div className="tpl2-ov-head"><div className="head-text"><h1>Templates</h1><p className="sub">Reusable event content for briefing pages, order portals, and order emails.</p></div></div>
          <Tpl2Filters status="Archived" type="Order email" search="parking"/>
          <div className="panel-body"><TplStateFilteredEmpty/></div>
        </section>
      </div>
    </div>
  </div>
);
const Tpl2Frame_Error = () => (
  <Tpl2StatePanel withFilters={false}><div className="panel-body"><TplStateError/></div></Tpl2StatePanel>
);
const Tpl2Frame_Access = () => (
  <div className="att">
    <div className="shell tpl2">
      <TemplatesSidebar/>
      <div className="main">
        <section className="panel">
          <PanelTopbar crumbs={[{ label:'Settings' }, { label:'Templates', active:true }]}/>
          <div className="panel-body"><TplStateAccessLimited/></div>
        </section>
      </div>
    </div>
  </div>
);
const Tpl2Frame_NotFound = () => (
  <Tpl2Shell>
    <section className="tpl2-editor">
      <div className="tpl2-topbar">
        <button className="tpl2-back"><II.back/>Templates</button>
        <span className="crumb-sep"><II.caret/></span>
        <div className="crumbs"><span className="crumb active">Not found</span></div>
      </div>
      <div className="panel-body" style={{ display:'grid', placeItems:'center' }}><TplStateNotFound/></div>
    </section>
  </Tpl2Shell>
);

// ════════ MEDIA ════════
const Tpl2Frame_Media = () => (
  <div className="att">
    <div className="tpl2-spec" style={{ background:'#F7F6F2' }}>
      <div className="eyebrow">Template media · file_id only</div>
      <h3>Media node upload states</h3>
      <p className="lead">Media uses the existing file upload flow (<span className="tpl-mono">createFileUpload / completeFileUpload</span>, kind <span className="tpl-mono">template_media</span>). Only the <b>file_id</b> is inserted into the Tiptap JSON — never a permanent URL or storage key. Because rendering is out of scope, media shows as a neutral structured placeholder, not a final image.</p>
      <div style={{ display:'flex', flexDirection:'column', gap:14, maxWidth:580 }}>
        <div><div style={{ fontFamily:'var(--font-mono)', fontSize:10.5, color:'var(--text-muted)', marginBottom:6 }}>UPLOADED</div><TplMediaNode/></div>
        <div><div style={{ fontFamily:'var(--font-mono)', fontSize:10.5, color:'var(--text-muted)', marginBottom:6 }}>UPLOADING</div><TplMediaNode name="load-in-route.pdf" fileId="file_2b71de08" status="uploading" progress={64}/></div>
        <div><div style={{ fontFamily:'var(--font-mono)', fontSize:10.5, color:'var(--text-muted)', marginBottom:6 }}>FAILED · RETRY</div><TplMediaNode name="stage-plan.png" fileId="file_9c0042af" status="failed"/></div>
      </div>
    </div>
  </div>
);

// ════════ GUESTLIST SELECTOR (reuse v1) ════════
const Tpl2Frame_GuestlistSelector = () => (
  <div className="att">
    <div className="tpl2-spec" style={{ background:'#F7F6F2' }}>
      <div className="eyebrow">Guestlist editor · briefingTemplateId</div>
      <h3>Briefing template selector</h3>
      <p className="lead">Lives inside the guestlist detail editor. Shows only <b>active briefing_page</b> templates from this event. Searchable, clearable (explicit null), with an unavailable state if a prior selection was archived. Order portal/email selection is <b>not</b> designed on orders.</p>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(2, minmax(320px, 460px))', gap:'26px 32px' }}>
        <div><div style={{ fontFamily:'var(--font-mono)', fontSize:10.5, color:'var(--text-muted)', marginBottom:9 }}>SELECTED</div><GuestlistBriefingSelector variant="selected"/></div>
        <div><div style={{ fontFamily:'var(--font-mono)', fontSize:10.5, color:'var(--text-muted)', marginBottom:9 }}>EMPTY · PLACEHOLDER</div><GuestlistBriefingSelector variant="placeholder"/></div>
        <div style={{ gridRow:'span 2' }}><div style={{ fontFamily:'var(--font-mono)', fontSize:10.5, color:'var(--text-muted)', marginBottom:9 }}>OPEN · SEARCHABLE</div><GuestlistBriefingSelector variant="open"/></div>
        <div><div style={{ fontFamily:'var(--font-mono)', fontSize:10.5, color:'var(--text-muted)', marginBottom:9 }}>UNAVAILABLE · SELECTION ARCHIVED</div><GuestlistBriefingSelector variant="unavailable"/></div>
        <div><div style={{ fontFamily:'var(--font-mono)', fontSize:10.5, color:'var(--text-muted)', marginBottom:9 }}>NO TEMPLATES · CAN MANAGE</div><GuestlistBriefingSelector variant="empty"/></div>
        <div><div style={{ fontFamily:'var(--font-mono)', fontSize:10.5, color:'var(--text-muted)', marginBottom:9 }}>NO TEMPLATES · READ-ONLY</div><GuestlistBriefingSelector variant="empty-readonly"/></div>
      </div>
    </div>
  </div>
);

// ════════ TOOLBAR INVENTORY ════════
const Tpl2Frame_Toolbar = () => (
  <div className="att">
    <div className="tpl2-spec" style={{ background:'#F7F6F2' }}>
      <div className="eyebrow">Components</div>
      <h3>Tiptap toolbar · type cards · save states</h3>
      <p className="lead">Required controls only: block style, bold, italic, underline, bullet/ordered list, link, media, undo, redo. <b>No</b> preview toggle, variable picker, merge-field menu, condition builder, or HTML/source editor.</p>
      <div className="tpl2-card" style={{ maxWidth:820 }}>
        <h4>TplRichToolbar — default · active marks · disabled (read-only)</h4>
        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
          <div style={{ border:'1px solid var(--border-2)', borderRadius:8, overflow:'hidden' }}><TplRichToolbar block="Heading 1" active={['bold']}/></div>
          <div style={{ border:'1px solid var(--border-2)', borderRadius:8, overflow:'hidden' }}><TplRichToolbar block="Paragraph" active={['italic','bullet','link']} canRedo/></div>
          <div style={{ border:'1px solid var(--border-2)', borderRadius:8, overflow:'hidden' }}><TplRichToolbar block="Paragraph" disabled/></div>
        </div>
      </div>
      <div className="tpl2-card" style={{ maxWidth:820 }}>
        <h4>TplTypeCard — create flow</h4>
        <div className="tpl-typegrid"><TplTypeCard type="briefing_page" on/><TplTypeCard type="order_portal"/><TplTypeCard type="order_email"/></div>
      </div>
      <div style={{ display:'flex', gap:16, flexWrap:'wrap' }}>
        <div className="tpl2-card" style={{ flex:'1 1 320px' }}>
          <h4>Badges &amp; indicators</h4>
          <div style={{ display:'flex', gap:8, flexWrap:'wrap', alignItems:'center' }}>
            <TplTypeBadge type="briefing_page"/><TplTypeBadge type="order_portal"/><TplTypeBadge type="order_email"/>
            <TplStatusBadge status="active"/><TplStatusBadge status="archived"/>
            <span className="tpl-lock"><TII.lock/>Type locked</span>
          </div>
        </div>
        <div className="tpl2-card" style={{ flex:'1 1 240px' }}>
          <h4>Save states</h4>
          <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
            <span className="tpl-savedot saved"><i className="d"/>Saved</span>
            <span className="tpl-savedot unsaved"><i className="d"/>Unsaved changes</span>
            <span className="tpl-savedot saving"><i className="d"/>Saving…</span>
            <span className="tpl-savedot failed"><i className="d"/>Save failed</span>
          </div>
        </div>
      </div>
    </div>
  </div>
);

// ════════ SPEC · ROUTES + COMPONENT TREE ════════
const Tpl2Frame_Routes = () => (
  <div className="att">
    <div className="tpl2-spec">
      <div className="eyebrow">Handoff · architecture</div>
      <h3>Route structure &amp; component tree</h3>
      <p className="lead">The two states map to two routes. Overview is the index; the focused editor is a child route. Properties are drawer UI, not a route.</p>
      <div className="tpl2-card">
        <h4>Routes</h4>
        <div className="tpl2-route">
          <code>…/events/$eventSlug/templates/</code><span className="d">Overview canvas — list, search, filters, stats. Breadcrumb <b>Settings › Templates</b>.</span>
          <code>…/templates/new</code><span className="d">Focused create canvas — type cards → name → empty document.</span>
          <code>…/templates/$templateId</code><span className="d">Focused editor canvas — document editor + Properties drawer.</span>
        </div>
      </div>
      <div style={{ display:'flex', gap:16, flexWrap:'wrap' }}>
        <div className="tpl2-card" style={{ flex:'1 1 360px' }}>
          <h4>components/</h4>
          <pre className="tpl2-tree">{`templates-page.tsx
templates-overview-canvas.tsx
templates-overview-header.tsx
templates-filter-bar.tsx
templates-list.tsx
templates-list-row.tsx
templates-empty-state.tsx
templates-filtered-empty-state.tsx
templates-loading-state.tsx
templates-error-state.tsx
templates-access-limited-state.tsx

`}<b>components/editor/</b>{`
  template-editor-page.tsx
  template-editor-header.tsx
  template-document-shell.tsx
  template-document-editor.tsx
  template-editor-toolbar.tsx
  template-save-bar.tsx
  template-media-node.tsx
  template-create-panel.tsx
  template-type-card.tsx
  template-readonly-notice.tsx
  template-unsaved-changes-dialog.tsx

`}<b>components/properties/</b>{`
  template-properties-drawer.tsx
  template-properties-form.tsx
  template-usage-section.tsx
  template-style-configuration-section.tsx
  template-actions-section.tsx`}</pre>
        </div>
        <div className="tpl2-card" style={{ flex:'1 1 300px' }}>
          <h4>api/ · hooks/ · utils/</h4>
          <pre className="tpl2-tree"><b>api/</b>{`
  use-templates-query.ts
  use-template-query.ts
  use-create-template-mutation.ts
  use-update-template-mutation.ts
  use-archive-template-mutation.ts
  use-restore-template-mutation.ts

`}<b>hooks/</b>{`
  use-template-filters.ts
  use-template-editor-state.ts
  use-template-dirty-state.ts
  use-template-media-upload.ts
  use-template-permissions.ts

`}<b>utils/</b>{`
  empty-tiptap-document.ts
  template-labels.ts
  template-filtering.ts
  template-content-media.ts
  template-validation.ts

`}<span className="c">constants.ts · types.ts</span></pre>
        </div>
      </div>
    </div>
  </div>
);

// ════════ SPEC · i18n ════════
const Tpl2Frame_I18n = () => {
  const groups = [
    ['templates.*', ['title','description','actions.new','actions.create','actions.save','actions.cancel','actions.back','actions.archive','actions.restore','actions.retry','actions.clearFilters','actions.openProperties','actions.closeProperties']],
    ['filters / status / types', ['filters.searchPlaceholder','filters.status.active','filters.status.archived','filters.status.all','filters.type.all','types.briefingPage','types.orderPortal','types.orderEmail','status.active','status.archived']],
    ['overview states', ['overview.empty.title','overview.empty.description','overview.empty.action','overview.filteredEmpty.title','overview.filteredEmpty.action','overview.error.title','overview.error.retry','accessLimited.title','accessLimited.description','notFound.title','notFound.action']],
    ['read-only', ['readOnly.noManagePermission','readOnly.archivedEvent','readOnly.archivedTemplate']],
    ['editor', ['editor.placeholder','editor.emptyHelper','editor.saved','editor.saving','editor.unsaved','editor.failed','editor.toolbar.paragraph','editor.toolbar.heading1','editor.toolbar.bold','editor.toolbar.italic','editor.toolbar.underline','editor.toolbar.bulletList','editor.toolbar.orderedList','editor.toolbar.link','editor.toolbar.media','editor.toolbar.undo','editor.toolbar.redo']],
    ['media', ['media.placeholder','media.fileIdOnly','media.noPermanentUrl','media.uploading','media.uploaded','media.failed','media.retry','media.remove']],
    ['properties / usage / style', ['properties.title','properties.name.label','properties.name.helper','properties.type.label','properties.type.lockedHelper','properties.description.label','properties.status.label','usage.title','usage.empty','usage.usedByGuestlists','usage.typeLockedReason','usage.futureOrderUsage','styleConfiguration.title','styleConfiguration.helper','styleConfiguration.invalid']],
    ['validation / unsaved / toasts', ['validation.nameRequired','validation.nameTooLong','validation.descriptionTooLong','validation.duplicateName','validation.typeRequired','validation.invalidContent','validation.invalidStyleConfiguration','unsaved.title','unsaved.description','unsaved.keepEditing','unsaved.discard','toasts.created','toasts.updated','toasts.archived','toasts.restored','toasts.mediaAdded','toasts.mediaRemoved']],
    ['guestlists.briefingTemplate', ['label','placeholder','empty','createAction','unavailable']],
  ];
  return (
    <div className="att">
      <div className="tpl2-spec">
        <div className="eyebrow">Handoff · localization</div>
        <h3>i18n key suggestions</h3>
        <p className="lead">Grouped under the <span className="tpl-mono">templates.*</span> namespace (plus <span className="tpl-mono">guestlists.briefingTemplate.*</span>). All UI copy in this proposal maps to these keys.</p>
        <div className="tpl2-i18n">
          {groups.map(([h, keys]) => (
            <div key={h} className="grp">
              <div className="gh">{h}</div>
              {keys.map(k => <div key={k} className="k">{k}</div>)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ════════ SPEC · CHECKLIST + NON-GOALS ════════
const Tpl2Frame_Checklist = () => {
  const done = [
    'Two-state architecture: overview canvas + focused editor canvas',
    'Properties moved from permanent inspector → on-demand slide-over drawer',
    'Full-width template browser with search, status + type filters, stats',
    'Document-first editor with sticky Tiptap toolbar + explicit save bar',
    'file_id-only media node (uploaded / uploading / failed)',
    'Create flow: type cards → name → empty document, no modal',
    'Archive / restore separate from save; restore-before-edit',
    'Permission + read-only + event-archived + template-archived states',
    'Empty / loading / filtered-empty / error / not-found / access-limited',
    'Guestlist briefing template selector (active briefing_page only)',
    'Unsaved-changes guard dialog',
    'Field-level validation (name, description, duplicate, style JSON)',
  ];
  const todo = [
    'Wire GraphQL: event.templates / template / create / update / archive / restore',
    'Mobile: properties drawer → full-screen sheet; toolbar overflow',
    'Tiptap schema config + empty-doc factory (utils/empty-tiptap-document)',
    'Keyboard: ⌘S save, Esc closes drawer, focus trap in drawer + dialog',
  ];
  const nongoals = [
    'Runtime rendering of pages or emails','Template preview','Rendered HTML editing','Variable resolution / merge-field picker','Conditional content blocks','Duplication','Version history','Cross-event cloning','Workspace-level reusable templates','Order template selection on orders','Hard delete','Permanent media URLs in content',
  ];
  return (
    <div className="att">
      <div className="tpl2-spec">
        <div className="eyebrow">Handoff · scope</div>
        <h3>Implementation checklist &amp; non-goals</h3>
        <p className="lead">What this design covers (foundation), what remains to wire, and what is explicitly out of scope.</p>
        <div style={{ display:'flex', gap:16, flexWrap:'wrap', alignItems:'flex-start' }}>
          <div className="tpl2-card" style={{ flex:'1 1 420px' }}>
            <h4>Covered by this proposal</h4>
            <div className="tpl2-check">
              {done.map(c => <div key={c} className="ci done"><span className="bx"><II.check/></span><span className="ct">{c}</span></div>)}
            </div>
          </div>
          <div className="tpl2-card" style={{ flex:'1 1 300px' }}>
            <h4>To wire in build</h4>
            <div className="tpl2-check">
              {todo.map(c => <div key={c} className="ci"><span className="bx"/><span className="ct">{c}</span></div>)}
            </div>
          </div>
        </div>
        <div className="tpl2-card">
          <h4>Explicit non-goals</h4>
          <div className="tpl2-nongoals">
            {nongoals.map(n => <div key={n} className="ng"><II.err/><span>{n}</span></div>)}
          </div>
        </div>
      </div>
    </div>
  );
};

Object.assign(window, {
  Tpl2Shell, Tpl2DrawerInner,
  Tpl2Frame_Cover,
  Tpl2Frame_Overview, Tpl2Frame_OverviewAll, Tpl2Frame_OverviewReadOnly,
  Tpl2Frame_EditSaved, Tpl2Frame_EditingDrawer, Tpl2Frame_EditUnusedDrawer, Tpl2Frame_Wide,
  Tpl2Frame_DrawerStates,
  Tpl2Frame_CreateType, Tpl2Frame_CreateNamed,
  Tpl2Frame_Archived, Tpl2Frame_ReadOnly, Tpl2Frame_EventArchived, Tpl2Frame_Validation, Tpl2Frame_Dialog,
  Tpl2Frame_Empty, Tpl2Frame_Loading, Tpl2Frame_Filtered, Tpl2Frame_Error, Tpl2Frame_Access, Tpl2Frame_NotFound,
  Tpl2Frame_Media, Tpl2Frame_GuestlistSelector, Tpl2Frame_Toolbar,
  Tpl2Frame_Routes, Tpl2Frame_I18n, Tpl2Frame_Checklist,
});
