// templates-editor-v4.jsx
// Attendoor — Event Templates · v4 editor surface.
// Composes the v3 adaptive 2-pane shell (.tpl3-*) with the v4 smart toolbar,
// variable-and-block-rich documents, and the CONTEXTUAL right pane that
// switches between template settings and selected-block settings.

// ───────── v5 toolbar — Insert is primary; Variable is demoted to a future shortcut ─────────
// Variable resolution is NOT in scope for this foundation, so the toolbar Variable
// button is a muted, future-tagged shortcut into the Insert menu's Variables group —
// it never implies values resolve. Insert stays the single primary entry point.
const Tpl4Toolbar = ({ block = 'Paragraph', active = [], type = 'briefing_page', canUndo = true, canRedo = false, disabled }) => (
  <div className="tpl-rt-toolbar" style={disabled ? { opacity:0.55, pointerEvents:'none' } : undefined} data-component="TemplateEditorToolbar">
    <button className="tpl-block-select"><span>{block}</span><span className="ch"><II.chev/></span></button>
    <span className="tpl-tb-divider"/>
    <button className={`tpl-tb-btn ${active.includes('bold') ? 'on' : ''}`} aria-label="Bold"><TII.bold/></button>
    <button className={`tpl-tb-btn ${active.includes('italic') ? 'on' : ''}`} aria-label="Italic"><TII.italic/></button>
    <button className={`tpl-tb-btn ${active.includes('underline') ? 'on' : ''}`} aria-label="Underline"><TII.underline/></button>
    <span className="tpl-tb-divider"/>
    <button className={`tpl-tb-btn ${active.includes('bullet') ? 'on' : ''}`} aria-label="Bullet list"><TII.bullet/></button>
    <button className={`tpl-tb-btn ${active.includes('ordered') ? 'on' : ''}`} aria-label="Ordered list"><TII.ordered/></button>
    <button className={`tpl-tb-btn ${active.includes('link') ? 'on' : ''}`} aria-label="Link"><TII.link/></button>
    <button className="tpl-tb-btn" aria-label="Media"><TII.image/></button>
    <span className="tpl-tb-divider"/>
    <button className={`tpl4-insert-btn ${active.includes('insert') ? 'on' : ''}`} aria-label="Smart insert"><TII4.insert/>Insert <span className="kbd">/</span></button>
    <button className={`tpl4-var-btn ${active.includes('var') ? 'on' : ''}`} aria-label="Insert variable (future)" title="Variables store now and resolve with the rendering layer">
      <TII4.variable className="vico"/>Variable<span className="ftag">Future</span>
    </button>
    <span className="tpl-tb-spacer"/>
    <button className="tpl-tb-btn" aria-label="Undo" disabled={!canUndo}><TII.undo/></button>
    <button className="tpl-tb-btn" aria-label="Redo" disabled={!canRedo}><TII.redo/></button>
  </div>
);

// ───────── Identity header — saved-state de-duplicated (topbar carries the live one) ─────────
// The topbar already shows the prominent save/dirty indicator, so the identity row
// keeps only a quiet, secondary cue and the last-updated time.
const Tpl5IdHeader = ({ t, save = 'saved', readOnly, archived, isNew }) => {
  const ty = TPL_TYPES[t.type];
  const dirty = save === 'unsaved' || save === 'saving' || save === 'failed';
  return (
    <div className="tpl3-idhead" style={{ '--tpl-c': ty.c }}>
      <span className="tpl-ico">{React.createElement(TII[ty.glyph])}</span>
      <div className="meta">
        <div className="nm-row">
          {readOnly || archived
            ? <span className="tpl3-name-static">{t.name}</span>
            : <input className="tpl3-name-input" defaultValue={t.name} placeholder="Untitled template" readOnly/>}
          <TplStatusBadge status={archived ? 'archived' : t.status}/>
          {t.usedBy && t.usedBy.length > 0 && <span className="tpl-lock"><TII.lock/>Type locked</span>}
        </div>
        <div className="state-strip">
          <TplTypeBadge type={t.type}/>
          <span className="dot">·</span>
          {isNew
            ? <span className="tpl5-quiet">Draft — not yet created</span>
            : <span className="tpl5-quiet"><i className="d"/>{dirty ? 'Editing — unsaved' : `Updated ${t.updated}`}</span>}
        </div>
      </div>
    </div>
  );
};

// ───────── Variable shorthand ─────────
const V = (cat, label, props) => <TplVarToken cat={cat} label={label} {...props}/>;

// ───────── Briefing document (event + guestlist + attendee variables, smart blocks) ─────────
const Tpl4DocBriefing = ({ withCaret, selectedBlock, showAdd }) => (
  <div className="tpl-doc-scroll">
    <div className="tpl-doc tpl-doc-wide" data-component="TemplateDocument" data-variant="Briefing">
      <h1>Arrival &amp; access briefing</h1>
      <p>Welcome to {V('event','Event name')}. This briefing covers everything {V('guestlist','Guestlist name')} need to arrive on site, collect a credential, and reach their area. Please read it fully before your call time.{withCaret && <span className="tpl-caret"/>}</p>

      <TplBlock id="callout" selected={selectedBlock === 'callout'}>
        <TplCalloutBody tone="warning"/>
      </TplBlock>

      <h2>Gate times</h2>
      <p>Gates for {V('event','Event name')} open from {V('event','Event date')}. Arrive within your window so accreditation can process you without delays.</p>
      <ul>
        <li><strong>Friday</strong> — Crew load-in from 07:00, artist arrivals from 14:00.</li>
        <li><strong>Saturday &amp; Sunday</strong> — All gates open 09:00.</li>
      </ul>

      <h2>Your accreditation</h2>
      <p>Hi {V('attendee','First name')}, your credential is linked to {V('attendee','Email')}. Collect it from the North Gate Accreditation cabin and bring photo ID that matches your name.</p>

      <TplBlock id="att-table" selected={selectedBlock === 'att-table'}>
        <TplAttendeeTableBody/>
      </TplBlock>

      {showAdd && <TplAddButton/>}

      <h3>What to bring</h3>
      <ol>
        <li>Photo ID (passport or driving licence).</li>
        <li>Your accreditation reference from {V('event','Event contact email')}.</li>
      </ol>
      <TplMediaNode/>
    </div>
  </div>
);

// ───────── Order portal document (partner + order variables, order/form blocks) ─────────
const Tpl4DocPortal = ({ withCaret, selectedBlock, showAdd }) => (
  <div className="tpl-doc-scroll">
    <div className="tpl-doc tpl-doc-wide" data-component="TemplateDocument" data-variant="OrderPortal">
      <h1>Complete your order</h1>
      <p>Hi {V('partner','Partner contact name')} — order {V('order','Order number')} for {V('event','Event name')} is almost ready. Review the items below, confirm your details, and upload the required documents before {V('order','Order deadline')}.{withCaret && <span className="tpl-caret"/>}</p>

      <TplBlock id="callout" selected={selectedBlock === 'callout-portal'}>
        <TplCalloutBody tone="info"><span className="ct">Submit by the deadline.</span> Orders not confirmed before {`{{order.deadline}}`} are released back to availability.</TplCalloutBody>
      </TplBlock>

      <h2>Your items</h2>
      <TplBlock id="ord-items" selected={selectedBlock === 'ord-items'}>
        <TplOrderItemsBody/>
      </TplBlock>

      <h2>Confirm your details</h2>
      <TplBlock id="partner-form" selected={selectedBlock === 'partner-form'}>
        <TplPartnerFormBody/>
      </TplBlock>

      <h2>Required documents</h2>
      <TplBlock id="file-upload" selected={selectedBlock === 'file-upload'}>
        <TplFileUploadBody/>
      </TplBlock>

      {showAdd && <TplAddButton/>}

      <p>Once submitted, track progress any time from {V('order','Order portal link')}.</p>
    </div>
  </div>
);

// ───────── The v4 focused editor — adaptive 2-pane + contextual pane ─────────
// propsOpen      — right pane visible
// propsMode      — 'template' (default) | 'block'
// selectedBlock  — block id (drives .selected in doc + which block pane shows)
// blockId        — which block-settings to render in the pane (defaults to selectedBlock)
// docOverlay     — ReactNode floated over the document column (insert menu / picker demos)
const Tpl4Editor = ({ t, type, save = 'saved', doc = 'briefing', readOnly, archived, isNew,
                      propsOpen, propsMode = 'template', selectedBlock, blockId, locked, styleOpen,
                      withCaret, banner, toolbar, docOverlay, showAdd, overlayPos }) => {
  const tType = type || t.type;
  const DocCmp = doc === 'portal' ? Tpl4DocPortal : Tpl4DocBriefing;
  return (
    <section className="tpl3-editor" data-component="TemplateEditorPage" data-variant={propsMode === 'block' ? 'BlockSettings' : (propsOpen ? 'TemplateSettings' : 'EditorOnly')}>
      <Tpl3EditorTopbar t={t} save={save} readOnly={readOnly} archived={archived} propsOpen={propsOpen} isNew={isNew}/>
      {banner}
      <div className="tpl3-split">
        <div className="tpl3-doc-col" style={{ position:'relative' }}>
          <Tpl5IdHeader t={t} save={save} readOnly={readOnly} archived={archived} isNew={isNew}/>
          {!archived && !readOnly && (toolbar || <Tpl4Toolbar type={tType}/>)}
          {readOnly && <Tpl4Toolbar type={tType} disabled/>}
          <DocCmp withCaret={withCaret} selectedBlock={selectedBlock} showAdd={showAdd}/>
          <Tpl2SaveBar save={save} isNew={isNew} readOnly={readOnly} archived={archived}/>
          {docOverlay && (
            <div style={{ position:'absolute', zIndex:30, ...(overlayPos || { top:120, left:'50%', transform:'translateX(-50%)' }) }} contentEditable={false}>
              {docOverlay}
            </div>
          )}
        </div>
        {propsOpen && (
          propsMode === 'block'
            ? <TplBlockSettings id={blockId || selectedBlock || 'att-table'}/>
            : <Tpl3PropertiesPane t={t} locked={locked} readOnly={readOnly} styleOpen={styleOpen}/>
        )}
      </div>
    </section>
  );
};

// ───────── Mobile: smart-insert sheet + block-settings sheet ─────────
const Tpl4MobileInsertSheet = ({ type = 'briefing_page' }) => (
  <>
    <div className="tpl3-m-scrim"/>
    <div className="tpl3-m-sheet">
      <div className="handle"/>
      <div className="sheet-head"><span className="t">Insert</span><button className="close"><II.x/></button></div>
      <div className="sheet-body" style={{ padding:0 }}>
        <div className="tpl4-insert" style={{ width:'auto', border:0, borderRadius:0, boxShadow:'none', maxHeight:'none' }}>
          <div className="ins-search"><II.search/><input placeholder="Search blocks, variables…" readOnly/></div>
          <div className="ins-scroll">
            <TplInsertMobileGroups type={type}/>
          </div>
        </div>
      </div>
    </div>
  </>
);

// compact mobile group rendering (basic + media now, others future/render)
const TplInsertMobileGroups = ({ type }) => {
  const nowGroups = ['basic', 'media'];
  return (
    <>
      {INSERT_GROUPS.slice(0, 4).map(g => {
        const groupNow = nowGroups.includes(g.id);
        return (
          <div key={g.id} className="ins-group">
            <div className="ins-ghead">
              <span className="gt">{g.label}</span><span className="grow"/>
              <TplAvailBadge kind={groupNow ? 'now' : (g.isVars ? 'future' : 'render')} full/>
            </div>
            {g.items.slice(0, 4).map(it => {
              const ctxOk = !it.ctx || it.ctx.includes(type);
              const blocked = !groupNow || !ctxOk;
              const rowKind = !ctxOk ? 'na' : (it.avail || 'now');
              return (
                <div key={it.id} className={`ins-item ${blocked ? 'disabled' : ''}`}>
                  <span className={`ins-ico ${g.tone || ''}`}>{React.createElement(TII4[it.ic] || TII4.para)}</span>
                  <div className="ins-body"><div className="ins-name">{it.name}</div><div className="ins-desc">{it.desc}</div></div>
                  {rowKind !== 'now' && <span className="ins-avail"><TplAvailBadge kind={rowKind}/></span>}
                </div>
              );
            })}
          </div>
        );
      })}
    </>
  );
};

const Tpl4MobileBlockSheet = ({ id = 'att-table' }) => {
  const b = BLOCKS[id];
  return (
    <>
      <div className="tpl3-m-scrim"/>
      <div className="tpl3-m-sheet" style={{ '--blk-c': b.c }}>
        <div className="handle"/>
        <div className="sheet-head">
          <span className="bc" style={{ display:'inline-flex', alignItems:'center', gap:6, flex:1, fontSize:12, color:'var(--text-muted)' }}>
            <button className="back" style={{ display:'inline-flex', alignItems:'center', gap:5, color:'var(--text-secondary)' }}><II.back/>Template</button>
            <span style={{ color:'var(--text-quiet)' }}><II.caret/></span>
            <span style={{ color:'var(--text-primary)', fontWeight:600 }}>{b.title}</span>
          </span>
          <button className="close"><II.x/></button>
        </div>
        <div className="sheet-body">
          <div className="tpl4-m-blkid"><span className="ico">{React.createElement(TII4[b.ic])}</span><div className="m"><div className="t">{b.title}</div><div className="d">{b.desc}</div></div></div>
          {React.createElement(BLOCK_SETTINGS[id] || (() => null))}
          <div className={`tpl5-availbar ${(b.avail || 'now') === 'now' ? 'now' : 'render'}`} style={{ marginTop:14 }}>
            {(b.avail || 'now') === 'now' ? <II.check/> : <TII4.render/>}
            <span>{(b.avail || 'now') === 'now' ? TPL5_COPY.blockNow : TPL5_COPY.blockRender}</span>
          </div>
        </div>
      </div>
    </>
  );
};

Object.assign(window, {
  Tpl4Toolbar, Tpl5IdHeader, Tpl4DocBriefing, Tpl4DocPortal, Tpl4Editor,
  Tpl4MobileInsertSheet, TplInsertMobileGroups, Tpl4MobileBlockSheet,
});
