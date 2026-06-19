// templates-frames-v4-spec.jsx
// Attendoor — Event Templates · v4 handoff / spec artboards.
// Cover thesis, MVP-vs-future scope, routes, component tree, i18n, checklist,
// non-goals. Reuses .tpl2-spec / .tpl2-card / .tpl2-route / .tpl2-check /
// .tpl2-nongoals + v4 .tpl4-scope / .tpl4-legend.

// ════════ COVER — thesis + how it stays native ════════
const Tpl4F_Cover = () => (
  <div className="att">
    <div className="cover" style={{ width:'100%', overflow:'auto' }}>
      <div style={{ display:'inline-flex', alignItems:'center', gap:8, fontFamily:'var(--font-mono)', fontSize:11, color:'var(--tpl-briefing-fg)', background:'var(--tpl-briefing-bg)', padding:'3px 10px', borderRadius:999, fontWeight:600, letterSpacing:'0.05em', marginBottom:14 }}>ATTENDOOR · EVENT TEMPLATES · v4 · SMART CONTENT EDITOR</div>
      <h2>A 2-pane editor for smart event-operations content.</h2>
      <p className="lead">v4 keeps the two states v3 established — a full-width <b>overview</b> for finding templates and a focused <b>2-pane editor</b> for writing them — and makes the editor genuinely capable: a <b>smart insert</b> menu, <b>variable tokens</b>, and <b>smart blocks</b> for attendee tables, order items, and partner forms. The editor stays dominant; the right pane becomes <b>contextual</b> — template settings by default, selected-block settings when a block is chosen.</p>

      <div className="summary">
        <b>Native to Items Canvas v3.</b> Everything inherits the canvas shell, spacing, row language, filters, badges, skeletons, empty states and action hierarchy from <code>Settings · Items · Canvas v3</code>. No new chrome, no separate-product feel. Per-type accents and variable category colours are drawn from existing item/template hues — no invented palette. The smart systems sit <i>inside</i> the same calm document surface.
      </div>

      <h4 style={{ margin:'4px 0 12px', fontSize:14, fontWeight:600 }}>Why 2-pane — not 3-pane, not full-screen</h4>
      <div className="tpl3-diag-row">
        <div className="tpl3-diag">
          <div className="lbl">CHOSEN · 2-PANE</div>
          <div className="ttl">Editor dominant · pane supports</div>
          <div className="stack">
            <div className="box sb">Nav</div>
            <div className="box editor">Editor</div>
            <div className="box props">Settings / block</div>
          </div>
        </div>
        <div className="tpl3-diag">
          <div className="lbl">REJECTED · 3-PANE</div>
          <div className="ttl">List + editor + props — cramped</div>
          <div className="stack">
            <div className="box sb">Nav</div>
            <div className="box" style={{ flex:'0 0 60px', background:'#EAEAEE' }}>List</div>
            <div className="box editor" style={{ flex:'1' }}>Editor</div>
            <div className="box props">Props</div>
          </div>
        </div>
        <div className="tpl3-diag">
          <div className="lbl">REJECTED · FULL-SCREEN</div>
          <div className="ttl">Stops feeling like settings</div>
          <div className="stack">
            <div className="box editor" style={{ flex:1 }}>Full-bleed editor — leaves the dashboard</div>
          </div>
        </div>
      </div>
      <p style={{ fontSize:12, color:'var(--text-secondary)', lineHeight:1.6, maxWidth:760, margin:'14px 0 0' }}>
        Most Attendoor settings pages are 2-pane, so Templates reads as native rather than a separate product. The list rail is dropped while editing (the overview is its own page), so the editor isn’t squeezed into a permanent third column — and it never goes full-screen, which would break the settings mental model.
      </p>

      <h4 style={{ margin:'28px 0 12px', fontSize:14, fontWeight:600 }}>Variable categories &amp; availability markers</h4>
      <div className="tpl4-legend">
        <div className="lg"><TplVarToken cat="event" label="Event name"/><div className="body"><div className="t">Five categories</div><div className="d">Event · Guestlist · Attendee · Partner · Order — each a distinct hue from the existing palette.</div></div></div>
        <div className="lg"><TplAvail mvp/><div className="body"><div className="t">Available now</div><div className="d">Rich text, lists, links, callouts, media — stored straight into Tiptap JSON, no rendering required.</div></div></div>
        <div className="lg"><TplAvail/><div className="body"><div className="t">Design preview</div><div className="d">Smart blocks &amp; variables are designed and stored now; resolution is a later rendering layer.</div></div></div>
      </div>

      <h4 style={{ margin:'28px 0 10px', fontSize:14, fontWeight:600 }}>Per-type accents · v4 tokens</h4>
      <div style={{ display:'flex', gap:10, flexWrap:'wrap', marginBottom:16, alignItems:'center' }}>
        <TplTypeBadge type="briefing_page"/><TplTypeBadge type="order_portal"/><TplTypeBadge type="order_email"/>
        <span className="tpl-lock"><TII.lock/>Type locked</span>
        <span className="tpl4-ctx" style={{ '--blk-c':'var(--var-guestlist)' }}><TII.users/>Guestlist</span>
        <span className="tpl4-ctx" style={{ '--blk-c':'var(--var-order)' }}><TII4.cart/>Order</span>
      </div>
      <pre style={{ background:'var(--panel-bg-3)', border:'1px solid var(--border-2)', borderRadius:8, padding:16, fontFamily:'var(--font-mono)', fontSize:11.5, lineHeight:1.6, color:'var(--text-primary)', maxWidth:820 }}>{`--tpl3-props-width: 384px;   /* docked right pane — template OR block settings */
--var-event:#5E6AD2  --var-guestlist:#8B5CF6  --var-attendee:#1E5C7E
--var-partner:#9C2B49  --var-order:#B86E00     /* shared chroma family */
--mvp-fg:#15824B  --future-fg:#6C6CA8          /* now vs future markers */`}</pre>
    </div>
  </div>
);

// ════════ MVP vs FUTURE scope ════════
const Tpl4F_Scope = () => (
  <div className="att">
    <div className="tpl2-spec">
      <div className="eyebrow">Scope · foundation vs rendering layer</div>
      <h3>What ships now vs what is future-compatible design</h3>
      <p className="lead">The foundation stores template data and Tiptap JSON. It does not render pages/emails, resolve variables, or process forms. The editor is designed so all of that can land later without a redesign — but the UI is explicit about which capabilities are live today.</p>
      <div className="tpl4-scope">
        <div className="col now">
          <h5><span className="tpl4-avail now"><II.check/>Available now (MVP)</span></h5>
          <ul>
            {['Rich text — headings, paragraphs, bold/italic/underline','Bullet & numbered lists, links, dividers','Callout blocks (info / warning / success / error)','Template media — inserted & stored as file_id only','Smart insert menu, slash command & + affordance (entry points)','Create / edit / archive / restore + explicit save & dirty state','Contextual right pane: template settings ↔ block settings','Properties, usage, style configuration (JSON object)'].map(x => <li key={x}><II.check/><span>{x}</span></li>)}
          </ul>
        </div>
        <div className="col future">
          <h5><span className="tpl4-avail future"><TII.eyeoff/>Future (rendering layer)</span></h5>
          <ul>
            {['Variable resolution — tokens render real event/order data','Smart-block data: attendee tables, order items, assigned items','Form & input blocks actually collecting partner responses','File upload requests wired to real submissions','Conditional content & merge-field logic','Order portal / order email runtime rendering','Live preview of the rendered page or email','Validation that blocks/variables match resolved context'].map(x => <li key={x}><TII.eyeoff/><span>{x}</span></li>)}
          </ul>
        </div>
      </div>
      <div className="tpl2-card" style={{ marginTop:16 }}>
        <h4>The four availability markers</h4>
        <div className="tpl5-badgelegend">
          <div className="bl"><TplAvailBadge kind="now" full/><div className="body"><div className="t">Now</div><div className="d">Stores straight into Tiptap JSON — usable today. Basic content, callout, link, media.</div></div></div>
          <div className="bl"><TplAvailBadge kind="render" full/><div className="body"><div className="t">Requires rendering</div><div className="d">Designed &amp; stored now, but the data only resolves with the rendering layer — tables, forms, merge content.</div></div></div>
          <div className="bl"><TplAvailBadge kind="future" full/><div className="body"><div className="t">Future</div><div className="d">Not stored or active yet — variables, conditional content, dynamic schedule.</div></div></div>
          <div className="bl"><TplAvailBadge kind="na" full/><div className="body"><div className="t">Not available</div><div className="d">Valid block, wrong template type — filtered/disabled so it can’t be inserted where it can’t resolve.</div></div></div>
        </div>
        <p style={{ fontSize:12, color:'var(--text-secondary)', lineHeight:1.6, margin:'14px 0 0' }}>
          The insert menu labels every group and row with one of these. Smart blocks carry the same marker in their card and settings pane. Variables insert and store today, but every surface states resolution arrives with the rendering layer. Nothing pretends to render — no fake page/email output, no resolved values, no preview.
        </p>
      </div>
    </div>
  </div>
);

// ════════ ROUTES + COMPONENT TREE ════════
const Tpl4F_Routes = () => (
  <div className="att">
    <div className="tpl2-spec">
      <div className="eyebrow">Handoff · architecture</div>
      <h3>Route structure &amp; component tree</h3>
      <p className="lead">Two states, two routes. Overview is the index; the focused editor is a child route. The right pane (template or block settings) is in-route UI — a docked pane / mobile sheet — never a route and never a tab that hides the editor.</p>
      <div className="tpl2-card">
        <h4>Routes · /settings/templates</h4>
        <div className="tpl2-route">
          <code>…/events/$eventSlug/settings/templates</code><span className="d">Overview — list, search, status + type filters, summary chips. Breadcrumb <b>Settings › Templates</b>.</span>
          <code>…/settings/templates/new</code><span className="d">Focused create — type cards → name → empty document. Smart insert filtered by chosen type.</span>
          <code>…/settings/templates/$templateId</code><span className="d">Focused 2-pane editor. Breadcrumb <b>Templates › Arrival &amp; access briefing</b>.</span>
        </div>
      </div>
      <div style={{ display:'flex', gap:16, flexWrap:'wrap' }}>
        <div className="tpl2-card" style={{ flex:'1 1 300px' }}>
          <h4>components/overview/ · editor/</h4>
          <pre className="tpl2-tree"><b>overview/</b>{`
  templates-overview-page.tsx
  templates-overview-header.tsx
  templates-summary-chips.tsx
  templates-filter-bar.tsx
  templates-list.tsx · -list-row.tsx
  templates-loading / empty / filtered-empty
  templates-error / access-limited-state.tsx

`}<b>editor/</b>{`
  template-editor-page.tsx     `}<span className="c">{`// owns 2-pane + dirty`}</span>{`
  template-editor-topbar / -identity
  template-document-shell / -document-editor
  template-editor-toolbar.tsx
  template-save-bar.tsx
  template-create-starter / -type-card
  template-media-node.tsx
  template-readonly-notice
  template-unsaved-changes-dialog.tsx`}</pre>
        </div>
        <div className="tpl2-card" style={{ flex:'1 1 300px' }}>
          <h4>insert/ · blocks/</h4>
          <pre className="tpl2-tree"><b>insert/</b>{`
  template-insert-menu.tsx
  template-slash-command-menu.tsx
  template-insert-group.tsx
  template-variable-picker.tsx
  template-variable-token.tsx
  template-smart-block-card.tsx

`}<b>blocks/</b>{`
  template-smart-block-node.tsx
  attendee-table-block-node.tsx
  order-items-block-node.tsx
  partner-form-block-node.tsx
  input-field-block-node.tsx
  file-upload-request-block-node.tsx
  callout-block-node.tsx`}</pre>
        </div>
        <div className="tpl2-card" style={{ flex:'1 1 300px' }}>
          <h4>properties/ · api/ · hooks/ · utils/</h4>
          <pre className="tpl2-tree"><b>properties/</b>{`
  template-properties-panel / -sheet
  template-properties-form.tsx
  selected-block-properties-panel.tsx  `}<span className="c">{`// contextual`}</span>{`
  usage / style-configuration / actions

`}<b>api/</b>{`  use-templates-query · use-template-query
  create / update / archive / restore

`}<b>hooks/</b>{`  use-template-filters · -editor-state
  -dirty-state · -media-upload · -permissions
  -properties-panel · -insert-menu
  -block-selection  `}<span className="c">{`// drives the pane`}</span>{`

`}<b>utils/</b>{`  empty-tiptap-document · template-labels
  template-filtering · -content-media · -validation
  template-variable-catalog · -block-catalog
  template-context-compatibility
`}<span className="c">constants.ts · types.ts</span></pre>
        </div>
      </div>
    </div>
  </div>
);

// ════════ i18n KEYS ════════
const Tpl4F_I18n = () => {
  const groups = [
    ['templates', ['title','description','actions.new','actions.create','actions.save','actions.archive','actions.restore','actions.clearFilters','actions.openProperties']],
    ['filters / types / status', ['filters.searchPlaceholder','filters.status.active/archived/all','filters.type.all','types.briefingPage/orderPortal/orderEmail','status.active/archived']],
    ['editor', ['editor.placeholder','editor.emptyHelper','editor.saved/saving/unsaved/failed','editor.toolbar.heading1-3','editor.toolbar.bold/italic/underline','editor.toolbar.bulletList/orderedList','editor.toolbar.link/media/insert/undo/redo']],
    ['insert', ['insert.title','insert.searchPlaceholder','insert.groups.basicContent','insert.groups.eventContent','insert.groups.guestlistAttendeeContent','insert.groups.partnerOrderContent','insert.groups.formInputs','insert.groups.variables','insert.futureBadge','insert.notAvailableForType']],
    ['variables', ['variables.title','variables.event/guestlist/attendee','variables.partner/order','variables.unavailable','variables.invalidContext']],
    ['blocks', ['blocks.attendeeTable.title/description','blocks.orderItems.title/description','blocks.partnerForm.title/description','blocks.inputField.title','blocks.fileUploadRequest.title','blocks.callout.title','blocks.configure','blocks.missingConfiguration','blocks.invalidForTemplateType']],
    ['media', ['media.placeholder','media.fileIdOnly','media.noPermanentUrl','media.uploading/uploaded/failed','media.retry/remove']],
    ['properties', ['properties.templateSettings','properties.blockSettings','properties.name.label/helper','properties.type.label/lockedHelper','properties.description.label','properties.status.label']],
    ['usage / style', ['usage.title','usage.usedByGuestlists','usage.typeLockedReason','usage.futureOrderUsage','styleConfiguration.title/helper/invalid']],
    ['validation / unsaved', ['validation.nameRequired/nameTooLong','validation.duplicateName/typeRequired','validation.invalidContent/invalidStyleConfiguration','unsaved.title/description/keepEditing/discard']],
    ['toasts / guestlist', ['toasts.created/updated/archived/restored','toasts.mediaAdded/mediaRemoved','guestlists.briefingTemplate.label/placeholder','guestlists.briefingTemplate.empty/createAction/unavailable']],
  ];
  return (
    <div className="att">
      <div className="tpl2-spec">
        <div className="eyebrow">Handoff · localization</div>
        <h3>i18n key suggestions</h3>
        <p className="lead">All user-facing copy via i18n keys — no hardcoded production strings. New v4 groups: <code>insert.*</code>, <code>variables.*</code>, <code>blocks.*</code>, <code>properties.blockSettings</code>.</p>
        <div className="tpl2-card">
          <div className="tpl2-i18n">
            {groups.map(([h, keys]) => (
              <div key={h} className="grp">
                <div className="gh">{h}</div>
                {keys.map(k => <div key={k} className="k">templates.{k}</div>)}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// ════════ CHECKLIST + NON-GOALS ════════
const Tpl4F_Checklist = () => {
  const done = [
    'Overview & editor kept as separate states (no shared screen, no list rail while editing)',
    'Focused 2-pane editor — editor dominant, right pane supporting',
    'Right pane is CONTEXTUAL: template settings ↔ selected-block settings + breadcrumb',
    'Smart insert: slash, +-between-blocks, toolbar Insert, searchable menu, 6 groups',
    'MVP-safe vs future-ready insert states; every group labelled Now / Future',
    'Variable tokens (5 categories) + context-aware picker filtered by template type',
    'Smart blocks: attendee table, order items, partner form, input, file upload, callout',
    'Partner order templates make sense — order, form & input blocks + order variables',
    'Block warning when context is wrong (e.g. order items in a briefing)',
    'Media stays file_id-only (uploaded / uploading / failed) — no URLs / storage keys',
    'Save outside the properties pane; archive / restore separate from save',
    'Overview, editor, mobile sheet, permission, read-only & archived states',
    'Guestlist briefing selector (active briefing_page only) + unavailable state',
  ];
  const todo = [
    'Wire GraphQL: event.templates / template / create / update / archive / restore',
    'Tiptap schema: marks, nodes + custom block NodeViews + slash extension',
    'Block selection ↔ pane sync (use-template-block-selection)',
    'Variable token node + catalog + context-compatibility util',
    'Keyboard: ⌘S save, / insert, ⌘. toggles Properties, Esc closes pane/menu',
    'Rendering layer (separate spec): resolution, forms, tables, preview',
  ];
  const nongoals = [
    'Runtime rendering of pages or emails','Variable resolution / merge-field substitution','Form & table data collection at runtime','Conditional content logic','Live preview of rendered output','Raw HTML or JSON as the main editor','Template duplication / version history','Cross-event or workspace-reusable templates','Order template selection on orders (this module)','Hard delete','Permanent media URLs or storage keys in content','Activity events for individual block edits (covered by template.updated)',
  ];
  return (
    <div className="att">
      <div className="tpl2-spec">
        <div className="eyebrow">Handoff · scope</div>
        <h3>Implementation checklist &amp; non-goals</h3>
        <p className="lead">What this proposal covers, what remains to wire, and what is explicitly out of scope for the foundation.</p>
        <div style={{ display:'flex', gap:16, flexWrap:'wrap', alignItems:'flex-start' }}>
          <div className="tpl2-card" style={{ flex:'1 1 440px' }}>
            <h4>Covered by this proposal</h4>
            <div className="tpl2-check">{done.map(c => <div key={c} className="ci done"><span className="bx"><II.check/></span><span className="ct">{c}</span></div>)}</div>
          </div>
          <div className="tpl2-card" style={{ flex:'1 1 300px' }}>
            <h4>To wire in build</h4>
            <div className="tpl2-check">{todo.map(c => <div key={c} className="ci"><span className="bx"/><span className="ct">{c}</span></div>)}</div>
          </div>
        </div>
        <div className="tpl2-card">
          <h4>Explicit non-goals</h4>
          <div className="tpl2-nongoals">{nongoals.map(n => <div key={n} className="ng"><II.err/><span>{n}</span></div>)}</div>
        </div>
      </div>
    </div>
  );
};

Object.assign(window, {
  Tpl4F_Cover, Tpl4F_Scope, Tpl4F_Routes, Tpl4F_I18n, Tpl4F_Checklist,
});
