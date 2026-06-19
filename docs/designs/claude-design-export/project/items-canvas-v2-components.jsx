// items-canvas-v2-components.jsx
// Wide-layout primitives + v2 versions of editor chrome.
// Layered on the v1 components (items-canvas-components.jsx) — only adds.

// ───────── ItemRowWide ─────────
// A management-table style row. Used when the list canvas is wide
// (list-only desktop, A09 wide list). The split-mode list keeps the
// compact ItemRow from v1.
const ItemRowWide = ({ it, selected, hover, focused, archived, draft, variant, state, withUsage = true }) => {
  const cls = ['it-row', 'wide'];
  if (selected) cls.push('active');
  if (hover) cls.push('hover');
  if (focused) cls.push('focused');
  if (archived || it.status === 'archived') cls.push('archived');
  if (draft || it.status === 'draft') cls.push('draft');

  // usage: derive a believable count + capacity from the item shape
  const cap = it.limit === 'total' ? (it.total || 0)
    : it.limit === 'per'
      ? Object.values(it.perDate || {}).reduce((a,b)=>a+(+b||0),0)
      : null;
  const usedSample = { vip: 38, parking: 92, meal: 124, artist: 42, crew: 38,
    guestpark: 22, catering: 198, radio: 14, earlybird: 50 }[it.id] ?? 0;
  const usagePct = cap ? Math.min(100, Math.round((usedSample/cap)*100)) : null;

  return (
    <div className={cls.join(' ')} style={{ '--it-color': it.color }}
      data-component="ItemRow" data-variant={variant || 'Wide'} data-state={state}>
      <div className="wide-cell icon-cell">
        <ItemIconPreview glyph={it.glyph} color={it.color} size="lg"/>
      </div>
      <div className="wide-cell identity">
        <span className="name">{it.name}</span>
        <span className="sub">{it.desc}</span>
      </div>
      <div className="wide-cell">
        <ItemCategoryBadge category={it.cat}/>
      </div>
      <div className="wide-cell">{assignSummary(it)}</div>
      <div className="wide-cell">{limitSummary(it)}</div>
      {withUsage && (
        <div className="wide-cell usage">
          {cap ? (
            <>
              <span className="meter"><i style={{ width: `${usagePct}%` }}/></span>
              <span>{usedSample}<span style={{ color: 'var(--text-quiet)' }}>/{cap}</span></span>
            </>
          ) : (
            <span style={{ color: 'var(--text-quiet)' }}>—</span>
          )}
        </div>
      )}
      <div className="wide-cell status-cell">
        <ItemStatusBadge status={archived || it.status === 'archived' ? 'archived' : (draft || it.status === 'draft' ? 'draft' : 'active')}/>
      </div>
      <div className="wide-cell actions-cell">
        <button className="row-act-btn" aria-label="Row actions"><II.more/></button>
      </div>
    </div>
  );
};

// ───────── ItemRowWide header (column titles) ─────────
const ItemRowWideHead = ({ withUsage = true }) => (
  <div className="it-row-head" role="row">
    <span className="wide-cell"/>
    <span className="wide-cell">Item</span>
    <span className="wide-cell">Category</span>
    <span className="wide-cell">Assignable to</span>
    <span className="wide-cell">Limits</span>
    {withUsage && <span className="wide-cell usage">Usage</span>}
    <span className="wide-cell status-cell">Status</span>
    <span className="wide-cell actions-cell"/>
  </div>
);

// ───────── ItemsListPanelV2 ─────────
// Renders compact rows by default, switches to wide rows when display="wide".
// Wide rows include a header row at the top.
const ItemsListPanelV2 = ({
  variant = 'Flexible',          // FullWidth · Flexible · SplitMode · Searching · Archived · Loading
  display = 'compact',           // 'compact' (split) | 'wide' (list-only)
  items,
  activeTab = 'active',
  searchValue = '',
  searchFocused,
  selected,
  counts,
  withUsage = true,
  showArchivedDivider = false,
  state,
}) => {
  const data = items ?? ITEMS_DATA;
  const isLoading = variant === 'Loading';
  const isEmpty = variant === 'Empty';

  return (
    <div data-component="ItemsListPanel" data-variant={variant} data-state={state}
      style={{ display: 'contents' }}>
      <ItemsSearchAndTabs
        activeTab={activeTab}
        counts={counts}
        searchValue={searchValue}
        searchFocused={searchFocused || variant === 'Searching'}
        variant={variant === 'Searching' ? 'SearchFocused' : (variant + 'Tab')}
      />
      <div className="panel-body">
        {isLoading ? (
          <ItemsSkeletonList rows={6}/>
        ) : isEmpty ? (
          <div style={{ display:'flex', alignItems:'center', justifyContent:'center', padding:'40px 20px' }}>
            <ItemsEmptyState variant="NoItemsYet"/>
          </div>
        ) : display === 'wide' ? (
          <div className="it-list">
            <ItemRowWideHead withUsage={withUsage}/>
            {data.filter(i => activeTab === 'all' ? true : activeTab === 'archived' ? i.status === 'archived' : i.status !== 'archived')
              .map(it => <ItemRowWide key={it.id} it={it} selected={selected === it.id} withUsage={withUsage}/>)}
            {showArchivedDivider && data.some(i => i.status === 'archived') && activeTab === 'all' && (
              <>
                <div className="it-arch-h">Archived</div>
                {data.filter(i => i.status === 'archived').map(it => (
                  <ItemRowWide key={'a-'+it.id} it={it} archived withUsage={withUsage}/>
                ))}
              </>
            )}
          </div>
        ) : (
          <div className="it-list">
            {data.filter(i => activeTab === 'all' ? true : activeTab === 'archived' ? i.status === 'archived' : i.status !== 'archived')
              .map(it => <ItemRow key={it.id} it={it} selected={selected === it.id}/>)}
          </div>
        )}
      </div>
    </div>
  );
};

// ───────── ItemEditorHeaderV2 ─────────
// Clearer state communication: name + state badge on one line,
// structured metadata strip underneath.
const ItemEditorHeaderV2 = ({ it, isNew, isDirty, isArchived, mobile, onBack, state, variant = 'ExistingItem' }) => {
  const display =
    isNew ? { name: 'New item', tone: 'draft', label: 'Draft' }
    : isArchived ? { name: it.name, tone: 'archived', label: 'Archived' }
    : isDirty ? { name: it.name, tone: 'active', label: 'Active', extra: 'Unsaved changes' }
    : { name: it.name, tone: 'active', label: 'Active' };

  return (
    <div className="it-edit-head v2" data-component="ItemEditorHeader" data-variant={variant} data-state={state}>
      {mobile && (
        <button className="row-act-btn" style={{ width: 32, height: 32 }} onClick={onBack}><II.back/></button>
      )}
      {it && <ItemIconPreview glyph={it.glyph || 'box'} color={it.color || '#5E6AD2'} size="lg"/>}
      <div className="meta">
        <div className="nm">
          <span className="name-text">{display.name}</span>
          <ItemStatusBadge status={display.tone} label={display.label}/>
          {display.extra && (
            <span className="kbd-like" style={{ color: 'var(--warn)', borderColor: 'rgba(184,110,0,0.22)', background: 'var(--warn-soft)' }}>{display.extra}</span>
          )}
        </div>
        <div className="state-strip">
          {it && !isNew ? (
            <>
              <ItemCategoryBadge category={it.cat || 'custom'}/>
              <span className="dot">·</span>
              <span>{assignSummary(it)}</span>
              <span className="dot">·</span>
              <span>{dateSummary(it)}</span>
              <span className="dot">·</span>
              <span>{limitSummary(it)}</span>
            </>
          ) : (
            <span style={{ color: 'var(--text-muted)' }}>Fill in the details, then save to start assigning.</span>
          )}
        </div>
      </div>
      <div className="actions" style={{ display:'inline-flex', gap: 6 }}>
        {!isNew && <button className="row-act-btn" style={{ width: 28, height: 28 }} aria-label="Item actions"><II.more/></button>}
      </div>
    </div>
  );
};

// ───────── ItemEditorTabsV2 ─────────
// Proper tab component — bg-tinted active state, accent underline,
// keyboard focus ring, validation dot.
const ItemEditorTabsV2 = ({ active = 'details', detailsHasError, rulesHasError, focused, mobile, state, variant = 'DetailsActive' }) => (
  <div className="it-tabs v2" data-component="ItemEditorTabs" data-variant={variant} data-state={state} role="tablist">
    <button
      role="tab"
      aria-selected={active === 'details'}
      className={`it-tab ${active === 'details' ? 'on' : ''} ${focused === 'details' ? 'focused' : ''}`}
    >
      Details
      {detailsHasError && <span className="vdot" aria-label="Has errors"/>}
      {active === 'details' && <span className="underline"/>}
    </button>
    <button
      role="tab"
      aria-selected={active === 'rules'}
      className={`it-tab ${active === 'rules' ? 'on' : ''} ${focused === 'rules' ? 'focused' : ''}`}
    >
      Rules
      {rulesHasError && <span className="vdot" aria-label="Has errors"/>}
      {active === 'rules' && <span className="underline"/>}
    </button>
  </div>
);

// ───────── ItemActionBarV2 ─────────
// Footer aligned to the editor-content max width via .actbar-inner.
const ItemActionBarV2 = ({ variant = 'SaveDisabled', isNew, isDirty, isArchived, state, mobile }) => {
  const isCreate = isNew || variant === 'CreateDisabled' || variant === 'CreateEnabled';
  const enabled = variant === 'CreateEnabled' || variant === 'SaveEnabled' || variant === 'UnsavedChanges' || isDirty;
  const helperText =
    variant === 'UnsavedChanges' || isDirty ? 'Unsaved changes' :
    variant === 'Archived' || isArchived ? 'This item is archived' :
    'No unsaved changes';

  if (mobile) {
    return (
      <div className="m-actbar-sticky" data-component="ItemActionBar" data-variant={variant + 'Mobile'} data-state={state}>
        <button className="btn ghost">Cancel</button>
        <button className={`btn primary ${enabled ? '' : 'disabled'}`}>{isCreate ? 'Create item' : 'Save changes'}</button>
      </div>
    );
  }

  return (
    <div className="it-actbar" data-component="ItemActionBar" data-variant={variant} data-state={state}>
      <div className="actbar-inner">
        <div className="left" style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
          {(isArchived || variant === 'Archived') ? (
            <button className="btn sm"><II.restore/>Restore item</button>
          ) : !isCreate ? (
            <button className="archive-link"><II.archive/>Archive item</button>
          ) : null}
        </div>
        <span className={`helper ${enabled ? 'dirty' : ''}`}>{helperText}</span>
        <div className="right">
          <button className={`btn ghost ${enabled ? '' : ''}`}>Cancel</button>
          <button className={`btn primary ${enabled ? '' : 'disabled'}`}>
            {isCreate ? 'Create item' : 'Save changes'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ───────── ItemEditorPanelV2 ─────────
// Wraps content in .item-editor-content (max-width) for readable form fields.
const ItemEditorPanelV2 = ({ it, isNew, isDirty, isArchived, tab = 'details', variant, errors }) => (
  <section className="panel item-editor-panel" data-component="ItemEditorPanel"
    data-variant={variant || (isNew ? 'Create' : 'Edit')}>
    <ItemEditorHeaderV2 it={it} isNew={isNew} isDirty={isDirty} isArchived={isArchived}/>
    <ItemEditorTabsV2 active={tab}
      detailsHasError={errors?.details}
      rulesHasError={errors?.rules}/>
    <div className="panel-body">
      <div className="item-editor-content">
        {isArchived && <div style={{ padding: '14px 0 0' }}><ItemArchiveState it={it}/></div>}
        {tab === 'details' ? (
          <ItemDetailsForm variant={isNew ? 'Empty' : (isDirty ? 'Unsaved' : 'Complete')} it={it} errors={errors?.fields}/>
        ) : (
          <ItemRulesForm variant="Default" it={it}/>
        )}
      </div>
    </div>
    <ItemActionBarV2
      variant={isNew ? (isDirty ? 'CreateEnabled' : 'CreateDisabled') : (isDirty ? 'UnsavedChanges' : 'SaveDisabled')}
      isNew={isNew} isDirty={isDirty} isArchived={isArchived}/>
  </section>
);

// ───────── ItemsWorkspaceLayoutV2 ─────────
// The shell wrapper that switches between list-only and split-mode
// based on data-mode. Children come in as { list, editor } slots.
const ItemsWorkspaceLayoutV2 = ({ mode = 'list', sidebar, list, editor, tablet, mobile, variant }) => {
  if (mobile) {
    return (
      <div className="att">
        <div className="m-shell">{editor || list}</div>
      </div>
    );
  }
  return (
    <div className="att">
      <div className={`shell v2 ${tablet ? 'tablet' : ''}`} data-mode={mode}
        data-component="ItemsWorkspaceLayout" data-variant={variant || (mode === 'list' ? 'ListOnly' : mode === 'create' ? 'CreateMode' : 'EditMode')}>
        {sidebar || <EventSidebar collapsed={tablet}/>}
        <div className="main">
          {list}
          {(mode === 'edit' || mode === 'create') && editor}
        </div>
      </div>
    </div>
  );
};

Object.assign(window, {
  ItemRowWide, ItemRowWideHead,
  ItemsListPanelV2,
  ItemEditorHeaderV2, ItemEditorTabsV2, ItemActionBarV2,
  ItemEditorPanelV2,
  ItemsWorkspaceLayoutV2,
});
