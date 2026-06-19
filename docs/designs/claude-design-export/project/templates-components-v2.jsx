// templates-components-v2.jsx
// Attendoor — Event Templates · v2 "two-state" redesign primitives.
//
// Reuses v1 primitives from templates-components.jsx (TII, TPL_TYPES,
// TEMPLATES_DATA, badges, TplDocument, TplRichToolbar, TplMediaNode,
// TplTypeCard, TplDialog, GuestlistBriefingSelector, state panels).
//
// New here: the full-width OVERVIEW canvas, the FOCUSED editor canvas
// (editor owns the width), and the on-demand right-hand PROPERTIES
// slide-over drawer that replaces the v1 permanent inspector column.

// ───────── Save-state metadata ─────────
const TPL2_SAVE = {
  saved:   { cls:'saved',   label:'Saved' },
  unsaved: { cls:'unsaved', label:'Unsaved changes' },
  saving:  { cls:'saving',  label:'Saving…' },
  failed:  { cls:'failed',  label:'Save failed' },
};

// ════════════════════════════════════════════════════════════
//  OVERVIEW CANVAS  (full-width browse — no editor present)
// ════════════════════════════════════════════════════════════
const Tpl2Stats = () => (
  <div className="tpl2-stats">
    <span className="tpl2-stat"><b>4</b> active</span>
    <span className="tpl2-stat"><b>1</b> archived</span>
    <span className="tpl2-stat-sep"/>
    <span className="tpl2-stat"><i className="dotc" style={{ background:'var(--tpl-briefing)' }}/><b>3</b> briefing pages</span>
    <span className="tpl2-stat"><i className="dotc" style={{ background:'var(--tpl-portal)' }}/><b>1</b> order portal</span>
    <span className="tpl2-stat"><i className="dotc" style={{ background:'var(--tpl-email)' }}/><b>1</b> order email</span>
  </div>
);

const Tpl2Filters = ({ status = 'Active', type = 'All types', search = '' }) => (
  <div className="tpl2-filters">
    <div className="it-search">
      <span className="ic-l"><II.search/></span>
      <input value={search} placeholder="Search templates…" readOnly/>
      {search && <span className="ic-r"><button className="icon-btn" style={{ width:18, height:18 }}><II.x/></button></span>}
    </div>
    <button className="tpl-filter"><span>Status:</span><span className="fv">{status}</span><span className="ch"><II.chev/></span></button>
    <button className="tpl-filter"><span>Type:</span><span className="fv">{type}</span><span className="ch"><II.chev/></span></button>
  </div>
);

const Tpl2OverviewRow = ({ t, canManage = true }) => {
  const ty = TPL_TYPES[t.type];
  const used = t.usedBy.length > 0;
  return (
    <div className={`tpl2-row ${t.status === 'archived' ? 'archived' : ''}`} style={{ '--tpl-c': ty.c }}>
      <span className="tpl-ico">{React.createElement(TII[ty.glyph])}</span>
      <div className="cell-name">
        <div className="nm">{t.name}</div>
        <div className="excerpt">{t.desc}</div>
      </div>
      <div><TplTypeBadge type={t.type}/></div>
      <div><TplStatusBadge status={t.status}/></div>
      <div className={`cell-usage ${used ? '' : 'none'}`}>
        {t.type === 'briefing_page'
          ? (used
              ? <><TII.users/>Used by {t.usedBy.length} guestlist{t.usedBy.length > 1 ? 's' : ''}</>
              : <>Not used yet</>)
          : <span style={{ color:'var(--text-quiet)' }}>—</span>}
      </div>
      <div className="cell-updated">{t.updated}</div>
      <div className="cell-cm">
        {canManage && <button className="row-act-btn" aria-label="Row actions"><II.more/></button>}
      </div>
    </div>
  );
};

// items: explicit list overrides default filtering
const Tpl2Overview = ({ status = 'Active', type = 'All types', search = '', canManage = true, withStats = true, children }) => {
  const active = TEMPLATES_DATA.filter(t => t.status === 'active');
  const archived = TEMPLATES_DATA.filter(t => t.status === 'archived');
  const showArchived = status === 'All' || status === 'Archived';
  const showActive = status === 'All' || status === 'Active';
  return (
    <section className="panel">
      <PanelTopbar
        crumbs={[{ label:'Settings' }, { label:'Templates', active:true }]}
        right={canManage ? <button className="create-btn">New template <span className="kbd">N</span></button> : undefined}
      />
      <div className="tpl2-ov-head">
        <div className="head-text">
          <h1>Templates</h1>
          <p className="sub">Reusable event content for briefing pages, order portals, and order emails.</p>
        </div>
      </div>
      {withStats && <Tpl2Stats/>}
      <Tpl2Filters status={status} type={type} search={search}/>
      {children ? (
        <div className="panel-body">{children}</div>
      ) : (
        <div className="panel-body">
          <div className="tpl2-thead">
            <span/><span>Template</span><span>Type</span><span>Status</span><span>Usage</span><span className="th-r">Updated</span><span/>
          </div>
          <div className="tpl2-list">
            {showActive && active.map(t => <Tpl2OverviewRow key={t.id} t={t} canManage={canManage}/>)}
            {showArchived && archived.length > 0 && <div className="tpl2-arch-h">Archived</div>}
            {showArchived && archived.map(t => <Tpl2OverviewRow key={t.id} t={t} canManage={canManage}/>)}
          </div>
        </div>
      )}
    </section>
  );
};

// ════════════════════════════════════════════════════════════
//  FOCUSED EDITOR CANVAS
// ════════════════════════════════════════════════════════════

// top action / breadcrumb row
const Tpl2EditorTopbar = ({ t, save = 'saved', readOnly, archived, propsOpen, isNew }) => {
  const sm = TPL2_SAVE[save];
  const crumbName = isNew ? 'New template' : (t?.name || 'Template');
  return (
    <div className="tpl2-topbar">
      <button className="tpl2-back"><II.back/>Templates</button>
      <span className="crumb-sep"><II.caret/></span>
      <div className="crumbs">
        <span className="crumb active">{crumbName}</span>
      </div>
      <span className="grow"/>
      <div className="actions">
        {!readOnly && !archived && !isNew && <span className={`tpl-savedot ${sm.cls}`} style={{ marginRight:2 }}><i className="d"/>{sm.label}</span>}
        <button className={`tpl2-prop-btn ${propsOpen ? 'on' : ''}`}><II.sb_settings/>Properties</button>
        {archived
          ? <button className="btn sm"><II.restore/>Restore</button>
          : (!isNew && !readOnly && <button className="btn sm" style={{ color:'var(--danger)', borderColor:'rgba(200,54,45,0.28)' }}><II.archive/>Archive</button>)}
        <button className="icon-btn bordered" aria-label="More actions"><II.more/></button>
      </div>
    </div>
  );
};

// document identity header (title block)
const Tpl2IdHeader = ({ t, save = 'saved', readOnly, archived, isNew }) => {
  const ty = TPL_TYPES[t.type];
  const sm = TPL2_SAVE[save];
  return (
    <div className="tpl2-idhead" style={{ '--tpl-c': ty.c }}>
      <span className="tpl-ico">{React.createElement(TII[ty.glyph])}</span>
      <div className="meta">
        <div className="nm-row">
          {readOnly || archived
            ? <span className="tpl2-name-static">{t.name}</span>
            : <input className="tpl2-name-input" defaultValue={t.name} placeholder="Untitled template" readOnly/>}
          <TplStatusBadge status={archived ? 'archived' : t.status}/>
          {t.usedBy && t.usedBy.length > 0 && <span className="tpl-lock"><TII.lock/>Type locked</span>}
        </div>
        <div className="state-strip">
          <TplTypeBadge type={t.type}/>
          <span className="dot">·</span>
          {readOnly || archived
            ? <span>Last updated {t.updated}</span>
            : (isNew
                ? <span>Draft — not yet created</span>
                : <span className={`tpl-savedot ${sm.cls}`}><i className="d"/>{sm.label}</span>)}
        </div>
      </div>
    </div>
  );
};

// sticky save bar — Save / Cancel + state only (archive lives in topbar + drawer)
const Tpl2SaveBar = ({ save = 'saved', isNew, readOnly, archived }) => {
  if (readOnly) {
    return (
      <div className="tpl-savebar">
        <span className="helper">You don’t have permission to edit this template.</span>
        <div className="right"><button className="btn primary disabled">Save changes</button></div>
      </div>
    );
  }
  if (archived) {
    return (
      <div className="tpl-savebar">
        <span className="helper">Restore this template before editing.</span>
        <div className="right"><button className="btn sm restore-btn"><II.restore/>Restore template</button></div>
      </div>
    );
  }
  const dirty = save === 'unsaved' || save === 'saving' || save === 'failed' || isNew;
  const helper = save === 'unsaved' ? 'Unsaved changes' : save === 'saving' ? 'Saving…' : save === 'failed' ? 'Save failed — try again' : isNew ? 'Status defaults to Active' : 'No unsaved changes';
  return (
    <div className="tpl-savebar">
      <span className={`helper ${dirty && save !== 'saved' ? 'dirty' : ''}`}>{helper}</span>
      <div className="right">
        <button className="btn ghost">Cancel</button>
        <button className={`btn primary ${dirty && !(save === 'saving') ? '' : 'disabled'}`}>{isNew ? 'Create template' : 'Save changes'}</button>
      </div>
    </div>
  );
};

// the focused editor canvas (composes topbar + id header + toolbar + doc + savebar)
const Tpl2Editor = ({ t, save = 'saved', kind = 'briefing', readOnly, archived, isNew, propsOpen, withCaret, banner, toolbar }) => (
  <section className="tpl2-editor">
    <Tpl2EditorTopbar t={t} save={save} readOnly={readOnly} archived={archived} propsOpen={propsOpen} isNew={isNew}/>
    <Tpl2IdHeader t={t} save={save} readOnly={readOnly} archived={archived} isNew={isNew}/>
    {banner}
    {!archived && !readOnly && (toolbar || <TplRichToolbar block="Paragraph"/>)}
    {readOnly && <TplRichToolbar block="Paragraph" disabled/>}
    <TplDocument kind={kind} wide withCaret={withCaret} readOnly={readOnly}/>
    <Tpl2SaveBar save={save} isNew={isNew} readOnly={readOnly} archived={archived}/>
  </section>
);

// ════════════════════════════════════════════════════════════
//  PROPERTIES SLIDE-OVER DRAWER
// ════════════════════════════════════════════════════════════
const Tpl2PropertiesDrawer = ({ t, locked, readOnly, styleOpen, styleInvalid, nameError, descError, withScrim = true }) => {
  const ty = TPL_TYPES[t.type];
  const desc = t.desc || '';
  return (
    <>
      {withScrim && <div className="tpl2-scrim"/>}
      <aside className="tpl2-drawer">
        <div className="tpl2-drawer-head">
          <span className="t">Properties</span>
          <button className="close" aria-label="Close properties"><II.x/></button>
        </div>
        <div className="tpl2-drawer-body">

          {/* 1 · Template properties */}
          <div className="tpl2-dsec">
            <div className="sh">Template properties</div>
            <div className="tpl2-field">
              <span className="flab">Name <span className="req">*</span></span>
              <input className={`tpl2-iinput ${nameError ? 'error' : ''}`} defaultValue={t.name} readOnly={readOnly}/>
              {nameError
                ? <span className="ferror"><II.err/>{nameError}</span>
                : <span className="fhelp">1–120 characters. Unique within this event and type.</span>}
            </div>
            <div className="tpl2-field">
              <span className="flab">Type</span>
              <div className={`tpl2-itype ${locked ? 'locked' : ''}`}>
                <TplTypeBadge type={t.type}/>
                <span className="grow"/>
                {locked ? <span style={{ color:'var(--text-muted)' }}><TII.lock/></span> : <span style={{ color:'var(--text-muted)' }}><II.chev/></span>}
              </div>
              {locked
                ? <span className="fhelp" style={{ color:'var(--warn)' }}>Type can’t be changed because this template is already used.</span>
                : <span className="fhelp">Locks once the template is referenced.</span>}
            </div>
            <div className="tpl2-field">
              <span className="flab">Description <span className="charcount">{descError ? '512' : desc.length}/500</span></span>
              <textarea className={`tpl2-itextarea ${descError ? 'error' : ''}`} defaultValue={t.desc} placeholder="Optional — what this template is for…" readOnly={readOnly}/>
              {descError && <span className="ferror"><II.err/>{descError}</span>}
            </div>
            <div className="tpl2-field">
              <span className="flab">Status</span>
              <div className="tpl2-istatus">
                <TplStatusBadge status={t.status}/>
                <span className="fhelp">Changed via Archive / Restore.</span>
              </div>
            </div>
          </div>

          {/* 2 · Usage */}
          <div className="tpl2-dsec">
            <div className="sh">Usage</div>
            {t.type === 'briefing_page' ? (
              t.usedBy.length > 0 ? (
                <>
                  <div className="tpl2-usage-card">
                    {t.usedBy.map(g => (
                      <div key={g.id} className="tpl2-uc-row"><span className="gl-dot" style={{ background:g.color }}/><span className="gl-nm">{g.name}</span><span className="gl-ct">{g.count}</span></div>
                    ))}
                  </div>
                  <div className="tpl2-locknote"><TII.lock/><span>Type is locked because this template is selected by a guestlist briefing.</span></div>
                </>
              ) : (
                <div className="tpl2-usage-empty">This template is not used yet. Briefing templates can be selected from a guestlist’s editor.</div>
              )
            ) : (
              <div className="tpl2-futurenote"><II.info/><span>Order usage will appear here once order templates are wired.</span></div>
            )}
          </div>

          {/* 3 · Style configuration */}
          <div className="tpl2-dsec">
            <div className={`tpl2-collapse-h ${styleOpen ? 'open' : ''}`}>
              <span className="ch"><II.caret/></span>
              <span className="t">Style configuration</span>
              <span className="opt">Optional</span>
            </div>
            {styleOpen && (
              <div className="tpl2-json">
                <textarea defaultValue={styleInvalid ? '{ "accent": "#5E6AD2", }' : '{\n  "accent": "#5E6AD2",\n  "density": "comfortable"\n}'} readOnly={readOnly}/>
                <div className={`jhelp ${styleInvalid ? 'err' : ''}`}>{styleInvalid ? 'Style configuration must be a valid JSON object.' : 'Optional JSON for future rendering surfaces. Must be a JSON object.'}</div>
              </div>
            )}
          </div>

          {/* 4 · Actions */}
          <div className="tpl2-dsec">
            <div className="sh">Actions</div>
            {t.status === 'archived'
              ? <button className="btn sm block"><II.restore/>Restore template</button>
              : <button className="btn sm block" style={{ color:'var(--danger)', borderColor:'rgba(200,54,45,0.28)' }} disabled={readOnly}><II.archive/>Archive template</button>}
            <div className="fhelp" style={{ marginTop:9, fontSize:11, color:'var(--text-muted)' }}>Templates are never permanently deleted. Archived templates stay readable under the Archived filter.</div>
          </div>

        </div>
      </aside>
    </>
  );
};

// ════════════════════════════════════════════════════════════
//  CREATE CANVAS  (focused — type cards → name → editor)
// ════════════════════════════════════════════════════════════
const Tpl2CreateCanvas = ({ selectedType = 'briefing_page', ready }) => (
  <section className="tpl2-editor">
    <div className="tpl2-topbar">
      <button className="tpl2-back"><II.back/>Templates</button>
      <span className="crumb-sep"><II.caret/></span>
      <div className="crumbs"><span className="crumb active">New template</span></div>
      <span className="grow"/>
      <div className="actions">
        <span className="it-sbadge draft"><i className="sw"/>Draft</span>
      </div>
    </div>
    <div className="tpl2-create-scroll">
      <div className="tpl2-create-wrap">
        <div className="ct-step">Step 1 · Choose a type</div>
        <h2>What kind of template is this?</h2>
        <p className="ct-sub">Type is required and locks once the template is referenced. Pick the surface this content will be reused on.</p>
        <div className="tpl-typegrid">
          <TplTypeCard type="briefing_page" on={selectedType === 'briefing_page'}/>
          <TplTypeCard type="order_portal" on={selectedType === 'order_portal'}/>
          <TplTypeCard type="order_email" on={selectedType === 'order_email'}/>
        </div>
        <hr className="tpl2-cf-divider"/>
        <div className="tpl2-create-fields">
          <div className="tpl2-cf">
            <span className="flab">Name <span className="req">*</span><span className="charcount">{ready ? 24 : 0}/120</span></span>
            <input placeholder="e.g. Arrival & access briefing" defaultValue={ready ? 'Arrival & access briefing' : ''} readOnly/>
            <span className="fhelp">Unique within this event and type.</span>
          </div>
          <div className="tpl2-cf">
            <span className="flab">Description</span>
            <textarea placeholder="Optional — what this template is for…" readOnly/>
            <span className="fhelp">Optional. Max 500 characters.</span>
          </div>
        </div>
      </div>
    </div>
    <div className="tpl-savebar">
      <span className="helper">Content starts as an empty document. Status defaults to Active.</span>
      <div className="right">
        <button className="btn ghost">Cancel</button>
        <button className={`btn primary ${ready ? '' : 'disabled'}`}>Create template</button>
      </div>
    </div>
  </section>
);

// read-only / archived / event-archived banner (uses v1 TplNotice)
const Tpl2Banner = ({ children }) => <div className="tpl2-banner">{children}</div>;

Object.assign(window, {
  TPL2_SAVE,
  Tpl2Stats, Tpl2Filters, Tpl2OverviewRow, Tpl2Overview,
  Tpl2EditorTopbar, Tpl2IdHeader, Tpl2SaveBar, Tpl2Editor,
  Tpl2PropertiesDrawer, Tpl2CreateCanvas, Tpl2Banner,
});
