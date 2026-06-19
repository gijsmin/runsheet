// templates-frames.jsx
// Artboards for the Event Templates module design canvas.
// Composition mirrors the Items Canvas v3 shell language.

const TplShell = ({ mode = 'edit', inspector = 'open', children, w }) => (
  <div className="att">
    <div className="shell tpl" data-mode={mode} data-inspector={inspector}>
      <TemplatesSidebar/>
      <div className="main">{children}</div>
    </div>
  </div>
);

// ════════ COVER ════════
const TplFrame_Cover = () => (
  <div className="att">
    <div className="cover" style={{ width:'100%', overflow:'auto' }}>
      <div style={{ display:'inline-flex', alignItems:'center', gap:8, fontFamily:'var(--font-mono)', fontSize:11, color:'var(--tpl-briefing-fg)', background:'var(--tpl-briefing-bg)', padding:'3px 10px', borderRadius:999, fontWeight:600, letterSpacing:'0.05em', marginBottom:14 }}>ATTENDOOR · EVENT TEMPLATES · v1 · EDITOR-FIRST</div>
      <h2>Event Templates · a content editing workspace</h2>
      <p className="lead">This module is <b>not a metadata form with a content tab</b> — it is a content editing workspace with metadata and usage controls around it. It reuses the <b>Items Canvas v3</b> shell language: event sidebar, floating panels, breadcrumb topbar, the capped working area, badges, segmented filters and sticky action bars.</p>

      <div className="summary">
        <b>Layout contract.</b> Browse mode is a single full-width browser panel (like the Items list). Selecting a template opens a <b>three-zone workspace</b>: a <code>340px</code> browser rail, a flexible primary <b>editor canvas</b> (the Tiptap document is the largest object on screen), and a <code>320px</code> collapsible properties &amp; usage inspector. On smaller screens the inspector becomes a drawer.
      </div>

      <div className="diag-row">
        <div className="diag">
          <div className="lbl">BROWSE · full width</div>
          <div className="ttl">Sidebar | Template browser</div>
          <div className="stack">
            <div className="box sb">Side</div>
            <div className="box list">Browser</div>
          </div>
        </div>
        <div className="diag">
          <div className="lbl">EDIT · three zones</div>
          <div className="ttl">Browser | Editor | Inspector</div>
          <div className="stack">
            <div className="box sb">Side</div>
            <div className="box list" style={{ flex:'0 0 70px' }}>Browser</div>
            <div className="box d" style={{ flex:'1 1 auto', background:'#EEF0FB', borderColor:'rgba(94,106,210,0.3)' }}>Editor</div>
            <div className="box q" style={{ flex:'0 0 56px' }}>Inspect</div>
          </div>
        </div>
        <div className="diag">
          <div className="lbl">EDIT · inspector collapsed</div>
          <div className="ttl">Editor absorbs the width</div>
          <div className="stack">
            <div className="box sb">Side</div>
            <div className="box list" style={{ flex:'0 0 70px' }}>Browser</div>
            <div className="box d" style={{ flex:'1 1 auto', background:'#EEF0FB', borderColor:'rgba(94,106,210,0.3)' }}>Editor</div>
            <div className="box" style={{ flex:'0 0 22px' }}>▮</div>
          </div>
        </div>
      </div>

      <div style={{ marginTop:28, display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12 }}>
        {[
          ['Editor is primary','The document surface opens immediately on select. No “Content” tab, no “Details” default tab.'],
          ['Metadata supports','Name, type, description, status, usage and style config live in the right inspector — accessible, never dominant.'],
          ['file_id media only','Media nodes show a neutral placeholder + file_id. No permanent URLs, no storage keys, no rendered preview.'],
          ['Foundation scope','CRUD, archive/restore, usage context, guestlist selector. No runtime rendering, variables, or preview.'],
        ].map(([t,d]) => (
          <div key={t} style={{ background:'#fff', border:'1px solid var(--border-2)', borderRadius:10, padding:'14px 16px' }}>
            <div style={{ fontSize:13, fontWeight:600, marginBottom:4 }}>{t}</div>
            <div style={{ fontSize:11.5, color:'var(--text-secondary)', lineHeight:1.5 }}>{d}</div>
          </div>
        ))}
      </div>

      <h4 style={{ margin:'28px 0 10px', fontSize:14, fontWeight:600 }}>Per-type accents &amp; tokens · v1</h4>
      <div style={{ display:'flex', gap:10, flexWrap:'wrap', marginBottom:18 }}>
        <TplTypeBadge type="briefing_page"/>
        <TplTypeBadge type="order_portal"/>
        <TplTypeBadge type="order_email"/>
        <TplStatusBadge status="active"/>
        <TplStatusBadge status="archived"/>
        <span className="tpl-lock"><TII.lock/>Type locked</span>
      </div>
      <pre style={{ background:'var(--panel-bg-3)', border:'1px solid var(--border-2)', borderRadius:8, padding:16, fontFamily:'var(--font-mono)', fontSize:11.5, lineHeight:1.6, color:'var(--text-primary)', maxWidth:760 }}>{`--tpl-browser-width:    340px;
--tpl-inspector-width:  320px;
--tpl-doc-measure:      660px;   /* readable document column */
--tpl-editor-pad:       28px;
--tpl-briefing: #5E6AD2;  --tpl-portal: #1E5C7E;  --tpl-email: #B86E00;`}</pre>
    </div>
  </div>
);

// ════════ HERO · editor-first workspace ════════
const TplFrame_Workspace = () => {
  const t = byTplId('arrival');
  return (
    <TplShell mode="edit" inspector="open">
      <TplBrowser selected="arrival" compact/>
      <section className="tpl-editor">
        <TplEditorHeader t={t} save="saved"/>
        <TplRichToolbar block="Heading 1" active={['bold']}/>
        <TplDocument kind="briefing"/>
        <TplSaveBar save="saved"/>
      </section>
      <TplInspector t={t} locked/>
    </TplShell>
  );
};

// editing / dirty + caret + media focus
const TplFrame_Editing = () => {
  const t = byTplId('parking');
  return (
    <TplShell mode="edit" inspector="open">
      <TplBrowser selected="parking" compact/>
      <section className="tpl-editor">
        <TplEditorHeader t={t} save="unsaved"/>
        <TplRichToolbar block="Paragraph" active={['bold','bullet']} canRedo/>
        <TplDocument kind="briefing" withCaret/>
        <TplSaveBar save="unsaved"/>
      </section>
      <TplInspector t={t} styleOpen/>
    </TplShell>
  );
};

// inspector collapsed — editor absorbs width
const TplFrame_InspectorCollapsed = () => {
  const t = byTplId('arrival');
  return (
    <TplShell mode="edit" inspector="collapsed">
      <TplBrowser selected="arrival" compact/>
      <section className="tpl-editor">
        <TplEditorHeader t={t} save="saved"/>
        <TplRichToolbar block="Heading 1"/>
        <TplDocument kind="briefing" wide/>
        <TplSaveBar save="saved"/>
      </section>
      <TplInspectorRail/>
    </TplShell>
  );
};

// wide 1920
const TplFrame_Wide = () => {
  const t = byTplId('arrival');
  return (
    <TplShell mode="edit" inspector="open">
      <TplBrowser selected="arrival" compact/>
      <section className="tpl-editor">
        <TplEditorHeader t={t} save="saved"/>
        <TplRichToolbar block="Heading 1"/>
        <TplDocument kind="briefing" wide/>
        <TplSaveBar save="saved"/>
      </section>
      <TplInspector t={t} locked/>
    </TplShell>
  );
};

// ════════ BROWSE ════════
const TplFrame_Browse = () => (
  <TplShell mode="browse">
    <TplBrowser withChips/>
  </TplShell>
);

const TplFrame_BrowseArchived = () => (
  <TplShell mode="browse">
    <TplBrowser status="All" withChips/>
  </TplShell>
);

// ════════ CREATE ════════
const TplFrame_CreateType = () => (
  <TplShell mode="create" inspector="open">
    <TplBrowser selected={null} compact/>
    <TplCreatePanel selectedType="briefing_page" step="type"/>
    <TplInspector t={{ id:'new', name:'', type:'briefing_page', status:'active', desc:'', usedBy:[] }}/>
  </TplShell>
);

const TplFrame_CreateNamed = () => {
  const draft = { id:'new', name:'Arrival & access briefing', type:'briefing_page', status:'active', desc:'', usedBy:[] };
  return (
    <TplShell mode="create" inspector="open">
      <TplBrowser selected={null} compact/>
      <section className="tpl-editor">
        <TplEditorHeader t={draft} save="unsaved"/>
        <TplRichToolbar block="Paragraph" canUndo={false}/>
        <TplDocument kind="empty" withCaret/>
        <TplSaveBar save="unsaved" isNew/>
      </section>
      <TplInspector t={draft}/>
    </TplShell>
  );
};

// ════════ ARCHIVED · restore-before-edit ════════
const TplFrame_Archived = () => {
  const t = byTplId('oldbrief');
  return (
    <TplShell mode="edit" inspector="open">
      <TplBrowser selected="oldbrief" compact status="All"/>
      <section className="tpl-editor">
        <TplEditorHeader t={t} archived readOnly/>
        <div className="tpl-edit-banner">
          <TplNotice tone="muted" icon={<II.archive/>} title="This template is archived."
            action={<button className="btn xs"><II.restore/>Restore</button>}>
            Restore it before editing. Archived templates stay readable.
          </TplNotice>
        </div>
        <TplDocument kind="briefing" readOnly/>
        <TplSaveBar archived/>
      </section>
      <TplInspector t={t} readOnly/>
    </TplShell>
  );
};

// ════════ READ-ONLY (no manage permission) ════════
const TplFrame_ReadOnly = () => {
  const t = byTplId('arrival');
  return (
    <TplShell mode="edit" inspector="open">
      <TplBrowser selected="arrival" compact canManage={false}/>
      <section className="tpl-editor">
        <TplEditorHeader t={t} readOnly/>
        <div className="tpl-edit-banner">
          <TplNotice tone="info" icon={<TII.eyeoff/>} title="View only.">
            You can view templates, but you don’t have permission to manage them.
          </TplNotice>
        </div>
        <TplDocument kind="briefing" readOnly/>
      </section>
      <TplInspector t={t} locked readOnly/>
    </TplShell>
  );
};

// ════════ VALIDATION (duplicate name) ════════
const TplFrame_Validation = () => {
  const t = { id:'dup', name:'Arrival & access briefing', type:'briefing_page', status:'active', desc:'', usedBy:[] };
  return (
    <TplShell mode="create" inspector="open">
      <TplBrowser selected={null} compact/>
      <section className="tpl-editor">
        <TplEditorHeader t={t} save="unsaved"/>
        <TplRichToolbar block="Paragraph"/>
        <TplDocument kind="empty" withCaret/>
        <TplSaveBar save="unsaved" isNew/>
      </section>
      <section className="tpl-inspector">
        <div className="tpl-insp-head"><span className="t">Properties</span></div>
        <div className="tpl-insp-body">
          <div className="tpl-insp-sec">
            <div className="sh">Template properties</div>
            <div className="tpl-ifield">
              <span className="flab">Name <span className="req">*</span></span>
              <input className="tpl-iinput error" defaultValue="Arrival & access briefing" readOnly/>
              <span className="ferror"><II.err/>A template with this name already exists for this type.</span>
            </div>
            <div className="tpl-ifield">
              <span className="flab">Type</span>
              <div className="tpl-itype"><TplTypeBadge type="briefing_page"/><span className="grow"/><span style={{ color:'var(--text-muted)' }}><II.chev/></span></div>
            </div>
            <div className="tpl-ifield">
              <span className="flab">Description <span className="charcount">512/500</span></span>
              <textarea className="tpl-itextarea error" defaultValue="This description is intentionally a little too long to demonstrate the over-limit validation state on the description field within the properties inspector panel area here now today." readOnly/>
              <span className="ferror"><II.err/>Description must be 500 characters or fewer.</span>
            </div>
          </div>
          <div className="tpl-insp-sec">
            <div className="sh">Style configuration</div>
            <div className="tpl-json">
              <textarea defaultValue={'{ "accent": "#5E6AD2", }'} readOnly/>
              <div className="jhelp" style={{ color:'var(--danger)' }}>Style configuration must be a valid JSON object.</div>
            </div>
          </div>
        </div>
      </section>
    </TplShell>
  );
};

// ════════ UNSAVED DIALOG ════════
const TplFrame_Dialog = () => {
  const t = byTplId('parking');
  return (
    <div className="att" style={{ position:'relative' }}>
      <div className="shell tpl" data-mode="edit" data-inspector="open">
        <TemplatesSidebar/>
        <div className="main">
          <TplBrowser selected="parking" compact/>
          <section className="tpl-editor">
            <TplEditorHeader t={t} save="unsaved"/>
            <TplRichToolbar block="Paragraph" active={['bold']}/>
            <TplDocument kind="briefing"/>
            <TplSaveBar save="unsaved"/>
          </section>
          <TplInspector t={t}/>
        </div>
      </div>
      <TplDialog/>
    </div>
  );
};

// ════════ MEDIA UPLOAD STATES ════════
const TplFrame_MediaStates = () => (
  <div className="att">
    <div style={{ width:'100%', height:'100%', background:'#F7F6F2', padding:28, overflow:'auto' }}>
      <div style={{ fontFamily:'var(--font-mono)', fontSize:11, fontWeight:600, letterSpacing:'0.08em', textTransform:'uppercase', color:'var(--tpl-briefing-fg)', marginBottom:6 }}>Template media node · file_id only</div>
      <h3 style={{ fontSize:18, fontWeight:600, margin:'0 0 4px' }}>Upload states</h3>
      <p style={{ fontSize:12.5, color:'var(--text-secondary)', margin:'0 0 22px', maxWidth:600, lineHeight:1.55 }}>Media uses the existing file upload flow. Only the <b>file_id</b> is inserted into the Tiptap JSON — never a permanent URL or storage key. URL resolution is deferred to future rendering specs.</p>
      <div style={{ display:'flex', flexDirection:'column', gap:14, maxWidth:560 }}>
        <div><div style={{ fontFamily:'var(--font-mono)', fontSize:10.5, color:'var(--text-muted)', marginBottom:6 }}>UPLOADED</div><TplMediaNode/></div>
        <div><div style={{ fontFamily:'var(--font-mono)', fontSize:10.5, color:'var(--text-muted)', marginBottom:6 }}>UPLOADING</div><TplMediaNode name="load-in-route.pdf" fileId="file_2b71de08" status="uploading" progress={64}/></div>
        <div><div style={{ fontFamily:'var(--font-mono)', fontSize:10.5, color:'var(--text-muted)', marginBottom:6 }}>FAILED · RETRY</div><TplMediaNode name="stage-plan.png" fileId="file_9c0042af" status="failed"/></div>
      </div>
    </div>
  </div>
);

// ════════ STATES ════════
const StatePanel = ({ children, withHead = true }) => (
  <div className="att">
    <div className="shell tpl" data-mode="browse">
      <TemplatesSidebar/>
      <div className="main">
        <section className="panel">
          <PanelTopbar crumbs={[{ label:'Settings' }, { label:'Templates', active:true }]} right={<button className="create-btn">New template <span className="kbd">N</span></button>}/>
          {withHead && <TplPageHeader/>}
          {children}
        </section>
      </div>
    </div>
  </div>
);

const TplFrame_StateEmpty = () => (
  <StatePanel><div className="panel-body"><TplStateEmpty/></div></StatePanel>
);
const TplFrame_StateLoading = () => (
  <StatePanel>
    <TplBrowserToolbar/>
    <div className="panel-body"><TplSkeletonRows rows={6}/></div>
  </StatePanel>
);
const TplFrame_StateFiltered = () => (
  <StatePanel>
    <TplBrowserToolbar status="Archived" type="Order email" search="parking"/>
    <div className="panel-body"><TplStateFilteredEmpty/></div>
  </StatePanel>
);
const TplFrame_StateError = () => (
  <StatePanel><div className="panel-body"><TplStateError/></div></StatePanel>
);
const TplFrame_StateAccess = () => (
  <div className="att">
    <div className="shell tpl" data-mode="browse">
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
const TplFrame_StateNotFound = () => {
  const t = byTplId('arrival');
  return (
    <TplShell mode="edit" inspector="collapsed">
      <TplBrowser selected={null} compact/>
      <section className="tpl-editor">
        <div className="panel-body" style={{ display:'grid', placeItems:'center' }}><TplStateNotFound/></div>
      </section>
      <TplInspectorRail/>
    </TplShell>
  );
};
const TplFrame_StateArchivedEvent = () => {
  const t = byTplId('arrival');
  return (
    <TplShell mode="edit" inspector="open">
      <TplBrowser selected="arrival" compact canManage={false}/>
      <section className="tpl-editor">
        <TplEditorHeader t={t} readOnly/>
        <div className="tpl-edit-banner">
          <TplNotice tone="warn" icon={<TII.alert/>} title="This event is archived.">
            Templates are read-only. All edits, archiving, and uploads are disabled.
          </TplNotice>
        </div>
        <TplDocument kind="briefing" readOnly/>
      </section>
      <TplInspector t={t} locked readOnly/>
    </TplShell>
  );
};

// ════════ GUESTLIST BRIEFING SELECTOR ════════
const TplFrame_GuestlistSelector = () => (
  <div className="att">
    <div style={{ width:'100%', height:'100%', background:'#F7F6F2', padding:28, overflow:'auto' }}>
      <div style={{ fontFamily:'var(--font-mono)', fontSize:11, fontWeight:600, letterSpacing:'0.08em', textTransform:'uppercase', color:'var(--tpl-briefing-fg)', marginBottom:6 }}>Guestlist editor · briefingTemplateId</div>
      <h3 style={{ fontSize:18, fontWeight:600, margin:'0 0 4px' }}>Briefing template selector</h3>
      <p style={{ fontSize:12.5, color:'var(--text-secondary)', margin:'0 0 24px', maxWidth:640, lineHeight:1.55 }}>Lives inside the guestlist detail editor. Shows only <b>active briefing_page</b> templates from this event. Searchable, clearable, and shows an unavailable state if the prior selection was archived. Order portal/email selection is <b>not</b> designed on orders yet.</p>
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

// ════════ COMPONENT INVENTORY ════════
const TplFrame_Inventory = () => (
  <div className="att">
    <div style={{ width:'100%', height:'100%', background:'#F7F6F2', padding:28, overflow:'auto' }}>
      <div style={{ fontFamily:'var(--font-mono)', fontSize:11, fontWeight:600, letterSpacing:'0.08em', textTransform:'uppercase', color:'var(--tpl-briefing-fg)', marginBottom:6 }}>Components</div>
      <h3 style={{ fontSize:18, fontWeight:600, margin:'0 0 4px' }}>Editor toolbar, type cards, badges</h3>
      <p style={{ fontSize:12.5, color:'var(--text-secondary)', margin:'0 0 22px', maxWidth:600, lineHeight:1.55 }}>Required toolbar controls: block style, bold, italic, underline, bullet/ordered list, link, insert media, undo, redo. No variable picker, merge fields, condition builder, preview toggle, or HTML editor.</p>

      <div style={{ background:'#fff', border:'1px solid var(--border-2)', borderRadius:12, padding:18, marginBottom:18, maxWidth:780 }}>
        <div style={{ fontFamily:'var(--font-mono)', fontSize:11, color:'var(--text-muted)', marginBottom:12 }}>TplRichToolbar — default · with active marks · disabled (read-only)</div>
        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
          <div style={{ border:'1px solid var(--border-2)', borderRadius:8, overflow:'hidden' }}><TplRichToolbar block="Heading 1" active={['bold']}/></div>
          <div style={{ border:'1px solid var(--border-2)', borderRadius:8, overflow:'hidden' }}><TplRichToolbar block="Paragraph" active={['italic','bullet','link']} canRedo/></div>
          <div style={{ border:'1px solid var(--border-2)', borderRadius:8, overflow:'hidden' }}><TplRichToolbar block="Paragraph" disabled/></div>
        </div>
      </div>

      <div style={{ background:'#fff', border:'1px solid var(--border-2)', borderRadius:12, padding:18, marginBottom:18, maxWidth:780 }}>
        <div style={{ fontFamily:'var(--font-mono)', fontSize:11, color:'var(--text-muted)', marginBottom:12 }}>TplTypeCard — create flow</div>
        <div className="tpl-typegrid">
          <TplTypeCard type="briefing_page" on/>
          <TplTypeCard type="order_portal"/>
          <TplTypeCard type="order_email"/>
        </div>
      </div>

      <div style={{ display:'flex', gap:18, flexWrap:'wrap' }}>
        <div style={{ background:'#fff', border:'1px solid var(--border-2)', borderRadius:12, padding:18, flex:'1 1 300px' }}>
          <div style={{ fontFamily:'var(--font-mono)', fontSize:11, color:'var(--text-muted)', marginBottom:12 }}>Badges &amp; indicators</div>
          <div style={{ display:'flex', gap:8, flexWrap:'wrap', alignItems:'center' }}>
            <TplTypeBadge type="briefing_page"/><TplTypeBadge type="order_portal"/><TplTypeBadge type="order_email"/>
            <TplStatusBadge status="active"/><TplStatusBadge status="archived"/>
            <span className="tpl-lock"><TII.lock/>Type locked</span>
            <span className="tpl-usage-tag"><TII.users/>Used by 2 guestlists</span>
          </div>
        </div>
        <div style={{ background:'#fff', border:'1px solid var(--border-2)', borderRadius:12, padding:18, flex:'1 1 240px' }}>
          <div style={{ fontFamily:'var(--font-mono)', fontSize:11, color:'var(--text-muted)', marginBottom:12 }}>Save states</div>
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

Object.assign(window, {
  TplFrame_Cover,
  TplFrame_Workspace, TplFrame_Editing, TplFrame_InspectorCollapsed, TplFrame_Wide,
  TplFrame_Browse, TplFrame_BrowseArchived,
  TplFrame_CreateType, TplFrame_CreateNamed,
  TplFrame_Archived, TplFrame_ReadOnly, TplFrame_Validation, TplFrame_Dialog, TplFrame_MediaStates,
  TplFrame_StateEmpty, TplFrame_StateLoading, TplFrame_StateFiltered, TplFrame_StateError,
  TplFrame_StateAccess, TplFrame_StateNotFound, TplFrame_StateArchivedEvent,
  TplFrame_GuestlistSelector, TplFrame_Inventory,
});
