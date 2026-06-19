// templates-frames-v3.jsx
// Artboards for Event Templates · v3 "adaptive 2-pane editor".
// Reuses v2 OVERVIEW + state + media + selector + i18n frames unchanged;
// replaces the editor frames with the docked 2-pane layout and adds the
// mobile editor + properties sheet.

const Tpl3Shell = ({ children }) => (
  <div className="att" style={{ position:'relative' }}>
    <div className="shell tpl3">
      <TemplatesSidebar/>
      <div className="main">{children}</div>
    </div>
  </div>
);

// ════════ COVER ════════
const Tpl3Frame_Cover = () => (
  <div className="att">
    <div className="cover" style={{ width:'100%', overflow:'auto' }}>
      <div style={{ display:'inline-flex', alignItems:'center', gap:8, fontFamily:'var(--font-mono)', fontSize:11, color:'var(--tpl-briefing-fg)', background:'var(--tpl-briefing-bg)', padding:'3px 10px', borderRadius:999, fontWeight:600, letterSpacing:'0.05em', marginBottom:14 }}>ATTENDOOR · EVENT TEMPLATES · v3 · ADAPTIVE 2-PANE</div>
      <h2>The editor is the product. Properties support it.</h2>
      <p className="lead">v3 keeps v2’s two-state model — a full-width <b>overview</b> for finding templates, and a <b>focused editor</b> for writing them — but upgrades the editor to an <b>adaptive 2-pane layout</b>. The Tiptap document is the primary pane and owns most of the width; properties, usage, style and actions live in a <b>docked right pane</b> that reflows the editor instead of floating over it. On smaller widths that same pane becomes a <b>full-height sheet</b>, closed by default. Everything else stays native to <b>Items Canvas v3</b>.</p>

      <div className="summary">
        <b>What changed from v2 → v3.</b> v2 opened properties as an <i>overlay</i> slide-over that covered the document. v3 <b>docks</b> the properties pane beside the editor (~384px, within the 360–420 spec) so both are usable at once, the document never gets occluded, and the layout reads as a true 2-pane workspace — never the cramped permanent 3-pane (list + editor + properties) we explicitly avoid. The pane closes to a clean full-width editor, and Save stays reachable without ever opening it.
      </div>

      <div className="tpl3-diag-row">
        <div className="tpl3-diag">
          <div className="lbl">EDITOR · PROPERTIES CLOSED</div>
          <div className="ttl">Document owns the full width</div>
          <div className="stack">
            <div className="box sb">Nav</div>
            <div className="box editor">Tiptap document editor</div>
          </div>
        </div>
        <div className="tpl3-diag">
          <div className="lbl">EDITOR · PROPERTIES OPEN</div>
          <div className="ttl">Docked pane — editor reflows</div>
          <div className="stack">
            <div className="box sb">Nav</div>
            <div className="box editor">Editor</div>
            <div className="box props">Properties · usage · style · actions</div>
          </div>
        </div>
        <div className="tpl3-diag">
          <div className="lbl">MOBILE / NARROW</div>
          <div className="ttl">Properties become a sheet</div>
          <div className="stack">
            <div className="box phone"><div className="pe"/><div className="ps">Props sheet</div></div>
          </div>
        </div>
      </div>

      <div style={{ marginTop:28, display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12 }}>
        {[
          ['Content-first','Opening a template lands directly in the document — no Details/Content tabs, no metadata form gate. Properties are non-dominant supporting controls.'],
          ['Docked, not overlaid','On desktop the properties pane sits beside the editor and reflows it. Both are usable at once; the document is never covered. A clean closed state restores full width.'],
          ['Save without properties','A sticky save bar under the document shows Save / Cancel + saved state. Archive & restore are separate actions in the topbar and the pane — never tangled with Save.'],
          ['Adapts down to a sheet','Below the 2-pane breakpoint the pane collapses; Properties opens as a full-height sheet from a button. Save actions stay pinned and reachable.'],
        ].map(([t,d]) => (
          <div key={t} style={{ background:'#fff', border:'1px solid var(--border-2)', borderRadius:10, padding:'14px 16px' }}>
            <div style={{ fontSize:13, fontWeight:600, marginBottom:4 }}>{t}</div>
            <div style={{ fontSize:11.5, color:'var(--text-secondary)', lineHeight:1.5 }}>{d}</div>
          </div>
        ))}
      </div>

      <h4 style={{ margin:'28px 0 10px', fontSize:14, fontWeight:600 }}>Per-type accents · badges · v3 layout tokens</h4>
      <div style={{ display:'flex', gap:10, flexWrap:'wrap', marginBottom:18, alignItems:'center' }}>
        <TplTypeBadge type="briefing_page"/>
        <TplTypeBadge type="order_portal"/>
        <TplTypeBadge type="order_email"/>
        <TplStatusBadge status="active"/>
        <TplStatusBadge status="archived"/>
        <span className="tpl-lock"><TII.lock/>Type locked</span>
      </div>
      <pre style={{ background:'var(--panel-bg-3)', border:'1px solid var(--border-2)', borderRadius:8, padding:16, fontFamily:'var(--font-mono)', fontSize:11.5, lineHeight:1.6, color:'var(--text-primary)', maxWidth:820 }}>{`--tpl3-props-width:  384px;   /* DOCKED right pane (spec 360–420), reflows the editor */
--tpl3-doc-measure:  700px;   /* calm, centered reading column — wide but never sprawling */
--tpl3-editor-pad:   32px;
--tpl-briefing: #5E6AD2;  --tpl-portal: #1E5C7E;  --tpl-email: #B86E00;`}</pre>
    </div>
  </div>
);

// ════════ FOCUSED EDITOR · adaptive 2-pane ════════
const Tpl3Frame_EditClosed = () => {
  const t = byTplId('arrival');
  return (
    <Tpl3Shell>
      <Tpl3Editor t={t} save="saved" kind="briefing" toolbar={<TplRichToolbar block="Heading 1" active={['bold']}/>}/>
    </Tpl3Shell>
  );
};
const Tpl3Frame_EditOpen = () => {
  const t = byTplId('arrival');
  return (
    <Tpl3Shell>
      <Tpl3Editor t={t} save="unsaved" kind="briefing" withCaret propsOpen locked styleOpen
        toolbar={<TplRichToolbar block="Paragraph" active={['bold','bullet']} canRedo/>}/>
    </Tpl3Shell>
  );
};
const Tpl3Frame_EditUnused = () => {
  const t = byTplId('accred');
  return (
    <Tpl3Shell>
      <Tpl3Editor t={t} save="saved" kind="briefing" propsOpen
        toolbar={<TplRichToolbar block="Paragraph"/>}/>
    </Tpl3Shell>
  );
};
const Tpl3Frame_Wide = () => {
  const t = byTplId('arrival');
  return (
    <Tpl3Shell>
      <Tpl3Editor t={t} save="saved" kind="briefing" propsOpen locked
        toolbar={<TplRichToolbar block="Heading 1"/>}/>
    </Tpl3Shell>
  );
};

// ════════ PROPERTIES PANE · isolated states ════════
const Tpl3Frame_PaneStates = () => {
  const used = byTplId('arrival');
  const unused = byTplId('accred');
  const email = byTplId('orderemail');
  const PaneCard = ({ label, children }) => (
    <div style={{ display:'flex', flexDirection:'column', gap:9 }}>
      <div style={{ fontFamily:'var(--font-mono)', fontSize:10.5, color:'var(--text-muted)', letterSpacing:'0.02em' }}>{label}</div>
      <div style={{ position:'relative', height:580, width:384, borderRadius:12, overflow:'hidden', border:'1px solid var(--border-2)', boxShadow:'0 1px 2px rgba(20,20,30,0.05), 0 8px 24px -14px rgba(20,20,30,0.14)' }}>
        <div className="att" style={{ position:'absolute', inset:0, display:'block' }}>
          <aside className="tpl3-props" style={{ position:'absolute', inset:0, width:'auto', borderLeft:0, animation:'none' }}>
            {children}
          </aside>
        </div>
      </div>
    </div>
  );
  return (
    <div className="att">
      <div className="tpl2-spec">
        <div className="eyebrow">Properties · docked right pane</div>
        <h3>Properties pane states</h3>
        <p className="lead">The docked pane opened from the editor’s <b>Properties</b> button. Four sections: template properties, usage, style configuration, actions. On desktop it reflows the editor; on mobile the same content becomes a full-height sheet. Closed by default so the document keeps the width.</p>
        <div style={{ display:'flex', gap:24, flexWrap:'wrap', alignItems:'flex-start' }}>
          <PaneCard label="BRIEFING · USED · TYPE LOCKED">
            <div className="tpl3-props-head"><span className="t">Properties</span><button className="close"><II.x/></button></div>
            <div className="tpl3-props-body"><Tpl3PropsBody t={used} locked/></div>
          </PaneCard>
          <PaneCard label="BRIEFING · NOT USED · TYPE EDITABLE">
            <div className="tpl3-props-head"><span className="t">Properties</span><button className="close"><II.x/></button></div>
            <div className="tpl3-props-body"><Tpl3PropsBody t={unused} styleOpen/></div>
          </PaneCard>
          <PaneCard label="ORDER EMAIL · FUTURE USAGE NOTE">
            <div className="tpl3-props-head"><span className="t">Properties</span><button className="close"><II.x/></button></div>
            <div className="tpl3-props-body"><Tpl3PropsBody t={email}/></div>
          </PaneCard>
        </div>
      </div>
    </div>
  );
};

// ════════ MOBILE ════════
const Tpl3Frame_MobileEditor = () => {
  const t = byTplId('arrival');
  return <Tpl3MobileEditor t={t} save="unsaved" kind="briefing"/>;
};
const Tpl3Frame_MobileSheet = () => {
  const t = byTplId('arrival');
  return <Tpl3MobileEditor t={t} save="unsaved" kind="briefing" sheetOpen/>;
};
const Tpl3Frame_MobileOverview = () => <Tpl3MobileOverview/>;

// ════════ CREATE (focused — reuses v2 create canvas inside the v3 shell) ════════
const Tpl3Frame_CreateType = () => (
  <div className="att" style={{ position:'relative' }}>
    <div className="shell tpl3">
      <TemplatesSidebar/>
      <div className="main"><Tpl2CreateCanvas selectedType="briefing_page"/></div>
    </div>
  </div>
);
const Tpl3Frame_CreateNamed = () => {
  const draft = { id:'new', name:'Arrival & access briefing', type:'briefing_page', status:'active', desc:'', usedBy:[] };
  return (
    <Tpl3Shell>
      <Tpl3Editor t={draft} save="unsaved" kind="empty" withCaret isNew
        toolbar={<TplRichToolbar block="Paragraph" canUndo={false}/>}/>
    </Tpl3Shell>
  );
};

// ════════ ARCHIVE / PERMISSIONS / VALIDATION / DIALOG ════════
const Tpl3Frame_Archived = () => {
  const t = byTplId('oldbrief');
  return (
    <Tpl3Shell>
      <Tpl3Editor t={t} archived kind="briefing"
        banner={<div className="tpl3-banner" style={{ padding:'11px 22px' }}><TplNotice tone="muted" icon={<II.archive/>} title="This template is archived." action={<button className="btn xs"><II.restore/>Restore</button>}>Restore it before editing. Archived templates stay readable.</TplNotice></div>}/>
    </Tpl3Shell>
  );
};
const Tpl3Frame_ReadOnly = () => {
  const t = byTplId('arrival');
  return (
    <Tpl3Shell>
      <Tpl3Editor t={t} readOnly kind="briefing" propsOpen
        banner={<div className="tpl3-banner" style={{ padding:'11px 22px' }}><TplNotice tone="info" icon={<TII.eyeoff/>} title="View only.">You can view templates, but you don’t have permission to manage them.</TplNotice></div>}/>
    </Tpl3Shell>
  );
};
const Tpl3Frame_EventArchived = () => {
  const t = byTplId('arrival');
  return (
    <Tpl3Shell>
      <Tpl3Editor t={t} readOnly kind="briefing"
        banner={<div className="tpl3-banner" style={{ padding:'11px 22px' }}><TplNotice tone="warn" icon={<TII.alert/>} title="This event is archived.">Templates are read-only. All edits, archiving, and uploads are disabled.</TplNotice></div>}/>
    </Tpl3Shell>
  );
};
const Tpl3Frame_Validation = () => {
  const t = { id:'dup', name:'Arrival & access briefing', type:'briefing_page', status:'active', desc:'', usedBy:[] };
  return (
    <Tpl3Shell>
      <Tpl3Editor t={t} save="failed" kind="empty" withCaret isNew propsOpen styleOpen styleInvalid
        nameError="A template with this name already exists for this type."
        descError="Description must be 500 characters or fewer."
        toolbar={<TplRichToolbar block="Paragraph" canUndo={false}/>}/>
    </Tpl3Shell>
  );
};
const Tpl3Frame_Dialog = () => {
  const t = byTplId('parking');
  return (
    <div className="att" style={{ position:'relative' }}>
      <div className="shell tpl3">
        <TemplatesSidebar/>
        <div className="main">
          <Tpl3Editor t={t} save="unsaved" kind="briefing" toolbar={<TplRichToolbar block="Paragraph" active={['bold']}/>}/>
        </div>
      </div>
      <TplDialog/>
    </div>
  );
};

// ════════ NOT FOUND (editor route) ════════
const Tpl3Frame_NotFound = () => (
  <Tpl3Shell>
    <section className="tpl3-editor">
      <div className="tpl3-topbar">
        <button className="tpl3-back"><II.back/>Templates</button>
        <span className="crumb-sep"><II.caret/></span>
        <div className="crumbs"><span className="crumb active">Not found</span></div>
      </div>
      <div className="panel-body" style={{ display:'grid', placeItems:'center' }}><TplStateNotFound/></div>
    </section>
  </Tpl3Shell>
);

// ════════ SPEC · ROUTES + COMPONENT TREE (v3) ════════
const Tpl3Frame_Routes = () => (
  <div className="att">
    <div className="tpl2-spec">
      <div className="eyebrow">Handoff · architecture</div>
      <h3>Route structure &amp; component tree</h3>
      <p className="lead">Two states, two routes. Overview is the index; the focused editor is a child route. The properties pane is in-route UI (docked pane / mobile sheet) — <b>not</b> a route, <b>not</b> a tab.</p>
      <div className="tpl2-card">
        <h4>Routes · /settings/templates</h4>
        <div className="tpl2-route">
          <code>…/events/$eventSlug/settings/templates</code><span className="d">Overview canvas — list, search, status + type filters, summary chips. Breadcrumb <b>Settings › Templates</b>.</span>
          <code>…/settings/templates/new</code><span className="d">Focused create canvas — type cards → name → empty document. Properties pane optional.</span>
          <code>…/settings/templates/$templateId</code><span className="d">Focused editor — document column + docked properties pane (closed by default). Breadcrumb adds the template name.</span>
        </div>
      </div>
      <div style={{ display:'flex', gap:16, flexWrap:'wrap' }}>
        <div className="tpl2-card" style={{ flex:'1 1 360px' }}>
          <h4>components/overview/ · components/editor/</h4>
          <pre className="tpl2-tree"><b>overview/</b>{`
  templates-overview-page.tsx
  templates-overview-header.tsx
  templates-summary-chips.tsx
  templates-filter-bar.tsx
  templates-list.tsx
  templates-list-row.tsx
  templates-loading-state.tsx
  templates-empty-state.tsx
  templates-filtered-empty-state.tsx
  templates-error-state.tsx
  templates-access-limited-state.tsx

`}<b>editor/</b>{`
  template-editor-page.tsx        `}<span className="c">{`// owns 2-pane + dirty`}</span>{`
  template-editor-topbar.tsx
  template-editor-identity.tsx
  template-document-shell.tsx
  template-document-editor.tsx
  template-editor-toolbar.tsx
  template-save-bar.tsx
  template-create-starter.tsx
  template-type-card.tsx
  template-media-node.tsx
  template-readonly-notice.tsx
  template-unsaved-changes-dialog.tsx`}</pre>
        </div>
        <div className="tpl2-card" style={{ flex:'1 1 300px' }}>
          <h4>properties/ · api/ · hooks/ · utils/</h4>
          <pre className="tpl2-tree"><b>properties/</b>{`
  template-properties-panel.tsx   `}<span className="c">{`// docked pane`}</span>{`
  template-properties-sheet.tsx   `}<span className="c">{`// mobile sheet`}</span>{`
  template-properties-form.tsx
  template-usage-section.tsx
  template-style-configuration-section.tsx
  template-actions-section.tsx

`}<b>api/</b>{`  use-templates-query · use-template-query
  use-create / update / archive / restore

`}<b>hooks/</b>{`  use-template-filters
  use-template-editor-state · -dirty-state
  use-template-media-upload · -permissions
  use-template-properties-panel  `}<span className="c">{`// open/close`}</span>{`

`}<b>utils/</b>{`  empty-tiptap-document · template-labels
  template-filtering · -content-media · -validation
`}<span className="c">constants.ts · types.ts</span></pre>
        </div>
      </div>
    </div>
  </div>
);

// ════════ SPEC · CHECKLIST + NON-GOALS (v3) ════════
const Tpl3Frame_Checklist = () => {
  const done = [
    'Overview and editor kept as separate states (no shared screen)',
    'Focused editor route with an adaptive 2-pane layout',
    'Editor is the primary pane; properties are a supporting docked pane',
    'Properties pane docked ~384px (spec 360–420) — reflows, never overlays',
    'Clean closed state: document returns to full width',
    'Properties become a full-height mobile sheet, closed by default',
    'No permanent 3-pane (list + editor + properties); list hidden while editing',
    'Save available without opening Properties; sticky save bar under the doc',
    'Archive / restore separate from Save; restore-before-edit on archived',
    'file_id-only media node (uploaded / uploading / failed) — no URLs/keys',
    'Permission, read-only, event-archived & template-archived states',
    'Empty / loading / filtered-empty / error / not-found / access-limited',
    'Guestlist briefing selector (active briefing_page only) + unavailable state',
    'Unsaved-changes guard + field-level validation (name, desc, dup, style JSON)',
  ];
  const todo = [
    'Wire GraphQL: event.templates / template / create / update / archive / restore',
    'Pane ↔ sheet breakpoint + focus management (Esc closes, focus trap)',
    'Tiptap schema config + empty-doc factory (utils/empty-tiptap-document)',
    'Keyboard: ⌘S save, ⌘. toggles Properties, Esc closes pane/sheet/dialog',
  ];
  const nongoals = [
    'Runtime rendering of pages or emails','Template / email preview','Rendered HTML editing','Variable resolution / merge-field picker','Conditional content blocks','Template duplication','Version history','Cross-event cloning','Workspace-reusable templates','Order template selection on orders','Hard delete','Permanent media URLs or storage keys in content','Raw JSON as the main editor','Details vs Content tabs',
  ];
  return (
    <div className="att">
      <div className="tpl2-spec">
        <div className="eyebrow">Handoff · scope</div>
        <h3>Implementation checklist &amp; non-goals</h3>
        <p className="lead">What this proposal covers (foundation), what remains to wire, and what is explicitly out of scope.</p>
        <div style={{ display:'flex', gap:16, flexWrap:'wrap', alignItems:'flex-start' }}>
          <div className="tpl2-card" style={{ flex:'1 1 440px' }}>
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
  Tpl3Shell,
  Tpl3Frame_Cover,
  Tpl3Frame_EditClosed, Tpl3Frame_EditOpen, Tpl3Frame_EditUnused, Tpl3Frame_Wide,
  Tpl3Frame_PaneStates,
  Tpl3Frame_MobileEditor, Tpl3Frame_MobileSheet, Tpl3Frame_MobileOverview,
  Tpl3Frame_CreateType, Tpl3Frame_CreateNamed,
  Tpl3Frame_Archived, Tpl3Frame_ReadOnly, Tpl3Frame_EventArchived, Tpl3Frame_Validation, Tpl3Frame_Dialog,
  Tpl3Frame_NotFound, Tpl3Frame_Routes, Tpl3Frame_Checklist,
});
