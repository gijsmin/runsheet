// templates-components-v3.jsx
// Attendoor — Event Templates · v3 "adaptive 2-pane editor".
//
// Reuses v1 primitives (templates-components.jsx): TII / II icons, TPL_TYPES,
// TEMPLATES_DATA, badges, TplDocument, TplRichToolbar, TplMediaNode, type cards,
// state panels, guestlist selector. Reuses v2 (templates-components-v2.jsx):
// the OVERVIEW canvas (Tpl2Overview*), Tpl2SaveBar, Tpl2CreateCanvas.
//
// NEW here: the focused editor as an adaptive 2-pane layout — a primary
// document column + a DOCKED right properties pane that reflows the editor
// (not an overlay), with a clean closed state; plus the mobile editor shell
// and the full-height properties SHEET.

// ───────── Editor topbar (back · breadcrumb · save · Properties toggle · archive · more) ─────────
const Tpl3EditorTopbar = ({ t, save = 'saved', readOnly, archived, propsOpen, isNew, onlyDoc }) => {
  const sm = TPL2_SAVE[save];
  const crumbName = isNew ? 'New template' : (t?.name || 'Template');
  return (
    <div className="tpl3-topbar">
      <button className="tpl3-back"><II.back/>Templates</button>
      <span className="crumb-sep"><II.caret/></span>
      <div className="crumbs"><span className="crumb active">{crumbName}</span></div>
      <span className="grow"/>
      <div className="actions">
        {!readOnly && !archived && !isNew && <span className={`tpl-savedot ${sm.cls}`} style={{ marginRight:2 }}><i className="d"/>{sm.label}</span>}
        <button className={`tpl3-prop-btn ${propsOpen ? 'on' : ''}`}>
          <II.sb_settings/>Properties
          <span className="pchev"><II.caret/></span>
        </button>
        {archived
          ? <button className="btn sm"><II.restore/>Restore</button>
          : (!isNew && !readOnly && <button className="btn sm" style={{ color:'var(--danger)', borderColor:'rgba(200,54,45,0.28)' }}><II.archive/>Archive</button>)}
        <button className="icon-btn bordered" aria-label="More actions"><II.more/></button>
      </div>
    </div>
  );
};

// ───────── Compact identity header (lives in the document column) ─────────
const Tpl3IdHeader = ({ t, save = 'saved', readOnly, archived, isNew }) => {
  const ty = TPL_TYPES[t.type];
  const sm = TPL2_SAVE[save];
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

// ───────── Shared properties body (used by docked pane + mobile sheet) ─────────
const Tpl3PropsBody = ({ t, locked, readOnly, styleOpen, styleInvalid, nameError, descError }) => {
  const desc = t.desc || '';
  return (
    <>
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
          <div className={`tpl2-itype ${locked || readOnly ? 'locked' : ''}`}>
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
    </>
  );
};

// ───────── Docked properties pane (desktop right pane) ─────────
const Tpl3PropertiesPane = (props) => (
  <aside className="tpl3-props">
    <div className="tpl3-props-head">
      <span className="t">Properties</span>
      <button className="close" aria-label="Close properties"><II.x/></button>
    </div>
    <div className="tpl3-props-body">
      <Tpl3PropsBody {...props}/>
    </div>
  </aside>
);

// ───────── The focused editor — adaptive 2-pane ─────────
const Tpl3Editor = ({ t, save = 'saved', kind = 'briefing', readOnly, archived, isNew, propsOpen,
                      withCaret, banner, toolbar, locked, styleOpen, styleInvalid, nameError, descError }) => (
  <section className="tpl3-editor">
    <Tpl3EditorTopbar t={t} save={save} readOnly={readOnly} archived={archived} propsOpen={propsOpen} isNew={isNew}/>
    {banner}
    <div className="tpl3-split">
      <div className="tpl3-doc-col">
        <Tpl3IdHeader t={t} save={save} readOnly={readOnly} archived={archived} isNew={isNew}/>
        {!archived && !readOnly && (toolbar || <TplRichToolbar block="Paragraph"/>)}
        {readOnly && <TplRichToolbar block="Paragraph" disabled/>}
        <TplDocument kind={kind} wide withCaret={withCaret} readOnly={readOnly}/>
        <Tpl2SaveBar save={save} isNew={isNew} readOnly={readOnly} archived={archived}/>
      </div>
      {propsOpen && (
        <Tpl3PropertiesPane t={t} locked={locked} readOnly={readOnly} styleOpen={styleOpen}
          styleInvalid={styleInvalid} nameError={nameError} descError={descError}/>
      )}
    </div>
  </section>
);

// ════════════════════════════════════════════════════════════
//  MOBILE — editor shell + full-height properties sheet
// ════════════════════════════════════════════════════════════
const Tpl3MobileStatus = () => (
  <div className="m-status"><span>9:41</span><span style={{ display:'inline-flex', gap:4 }}>●●● ▮</span></div>
);

const Tpl3MobileEditor = ({ t, save = 'unsaved', kind = 'briefing', sheetOpen, scrim, isNew }) => {
  const sm = TPL2_SAVE[save];
  const ty = TPL_TYPES[t.type];
  const dirty = save === 'unsaved' || save === 'saving' || save === 'failed' || isNew;
  return (
    <div className="att" style={{ position:'relative' }}>
      <div className="m-shell" style={{ position:'relative' }}>
        <Tpl3MobileStatus/>
        <div className="m-topbar">
          <button className="back"><II.back/></button>
          <span className="ttl" style={{ fontSize:13.5, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{isNew ? 'New template' : t.name}</span>
          <button className="tpl3-m-propbtn"><II.sb_settings/>Properties</button>
        </div>
        <div className="tpl3-m-idhead" style={{ '--tpl-c': ty.c }}>
          <span className="tpl-ico">{React.createElement(TII[ty.glyph])}</span>
          <div className="meta">
            <div className="nm">{t.name}</div>
            <div className="state-strip">
              <TplTypeBadge type={t.type}/>
              <span className="dot">·</span>
              <span className={`tpl-savedot ${sm.cls}`}><i className="d"/>{sm.label}</span>
            </div>
          </div>
        </div>
        <div className="tpl3-m-toolbar">
          <button className="tpl-block-select"><span>Paragraph</span><span className="ch"><II.chev/></span></button>
          <span className="tpl-tb-divider"/>
          <button className="tpl-tb-btn on"><TII.bold/></button>
          <button className="tpl-tb-btn"><TII.italic/></button>
          <button className="tpl-tb-btn"><TII.underline/></button>
          <span className="tpl-tb-divider"/>
          <button className="tpl-tb-btn"><TII.bullet/></button>
          <button className="tpl-tb-btn"><TII.ordered/></button>
          <button className="tpl-tb-btn"><TII.link/></button>
          <button className="tpl-tb-btn wide"><TII.image/>Media</button>
          <span className="tpl-tb-divider"/>
          <button className="tpl-tb-btn"><TII.undo/></button>
          <button className="tpl-tb-btn"><TII.redo/></button>
        </div>
        <div className="tpl3-m-doc">
          <TplDocument kind={kind} withCaret/>
        </div>
        <div className="m-actbar-sticky">
          <button className="btn ghost">Cancel</button>
          <button className={`btn primary ${dirty ? '' : 'disabled'}`} style={{ flex:2 }}>{isNew ? 'Create template' : 'Save changes'}</button>
        </div>

        {sheetOpen && <Tpl3MobilePropsSheet t={t} locked={t.usedBy && t.usedBy.length > 0}/>}
        {scrim && !sheetOpen && <div className="tpl3-m-scrim"/>}
      </div>
    </div>
  );
};

const Tpl3MobilePropsSheet = ({ t, locked, styleOpen }) => (
  <>
    <div className="tpl3-m-scrim"/>
    <div className="tpl3-m-sheet">
      <div className="handle"/>
      <div className="sheet-head">
        <span className="t">Properties</span>
        <button className="close" aria-label="Close"><II.x/></button>
      </div>
      <div className="sheet-body">
        <Tpl3PropsBody t={t} locked={locked} styleOpen={styleOpen}/>
      </div>
    </div>
  </>
);

// ───────── Mobile overview list ─────────
const Tpl3MobileOverview = () => {
  const active = TEMPLATES_DATA.filter(t => t.status === 'active');
  return (
    <div className="att">
      <div className="m-shell">
        <Tpl3MobileStatus/>
        <div className="m-topbar">
          <button className="back"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11"/></svg></button>
          <span className="ttl">Templates</span>
          <button className="icon-btn bordered" style={{ width:32, height:32 }}><II.plus/></button>
        </div>
        <div className="m-chiprow">
          <span className="tpl2-stat" style={{ height:28 }}><b>4</b> active</span>
          <span className="tpl2-stat" style={{ height:28 }}><b>1</b> archived</span>
          <span className="tpl2-stat" style={{ height:28 }}><i className="dotc" style={{ background:'var(--tpl-briefing)' }}/><b>3</b> briefing</span>
        </div>
        <div className="m-search">
          <div className="it-search"><span className="ic-l"><II.search/></span><input placeholder="Search templates…" readOnly/></div>
        </div>
        <div className="m-scroll">
          {active.map(t => {
            const ty = TPL_TYPES[t.type];
            const used = t.usedBy.length > 0;
            return (
              <div key={t.id} className="tpl-row" style={{ '--tpl-c': ty.c, padding:'13px 16px' }}>
                <span className="tpl-ico">{React.createElement(TII[ty.glyph])}</span>
                <div className="body">
                  <div className="line1"><span className="nm">{t.name}</span></div>
                  <div className="excerpt">{t.desc}</div>
                  <div className="meta2">
                    <TplTypeBadge type={t.type}/>
                    {used && <><span className="dot">·</span><span className="tpl-usage-tag"><TII.users/>{t.usedBy.length} guestlist{t.usedBy.length>1?'s':''}</span></>}
                  </div>
                </div>
                <div className="right-col"><TplStatusBadge status={t.status}/><span className="updated">{t.updated}</span></div>
              </div>
            );
          })}
        </div>
        <div className="m-bnav">
          <div className="item"><II.sb_overview/><span>Home</span></div>
          <div className="item"><II.sb_users/><span>Attendees</span></div>
          <div className="item active"><II.sb_settings/><span>Settings</span></div>
        </div>
      </div>
    </div>
  );
};

Object.assign(window, {
  Tpl3EditorTopbar, Tpl3IdHeader, Tpl3PropsBody, Tpl3PropertiesPane, Tpl3Editor,
  Tpl3MobileStatus, Tpl3MobileEditor, Tpl3MobilePropsSheet, Tpl3MobileOverview,
});
