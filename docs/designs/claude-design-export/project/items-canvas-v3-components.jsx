// items-canvas-v3-components.jsx
// v3 capped-editor refinement — small additions on top of v2 components.

// ───────── ItemEditorPanelV3 ─────────
// Same composition as v2, but the panel itself is the constrained
// element. We keep .item-editor-content as a passthrough padding
// wrapper (CSS overrides its max-width). Adds .v3 marker class.
const ItemEditorPanelV3 = ({ it, isNew, isDirty, isArchived, tab = 'details', variant, errors }) => (
  <section className="panel item-editor-panel v3" data-component="ItemEditorPanel"
    data-variant={variant || (isNew ? 'CappedCreate' : 'CappedEdit')}>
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

// ───────── ItemsWorkspaceLayoutV3 ─────────
// Wraps the v3 shell. Same slot API as v2.
const ItemsWorkspaceLayoutV3 = ({ mode = 'list', sidebar, list, editor, tablet, mobile, variant }) => {
  if (mobile) {
    return (
      <div className="att">
        <div className="m-shell">{editor || list}</div>
      </div>
    );
  }
  return (
    <div className="att">
      <div className={`shell v3 ${tablet ? 'tablet' : ''}`} data-mode={mode}
        data-component="ItemsWorkspaceLayout"
        data-variant={variant || (
          mode === 'list' ? 'ListOnly'
          : mode === 'create' ? 'CreateModeWithCappedEditor'
          : 'EditModeWithCappedEditor'
        )}>
        {sidebar || <EventSidebar collapsed={tablet}/>}
        <div className="main">
          {list}
          {(mode === 'edit' || mode === 'create') && editor}
        </div>
      </div>
    </div>
  );
};

Object.assign(window, { ItemEditorPanelV3, ItemsWorkspaceLayoutV3 });
