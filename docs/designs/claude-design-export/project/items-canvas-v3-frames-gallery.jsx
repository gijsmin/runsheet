// items-canvas-v3-frames-gallery.jsx
// v3 gallery additions + Storybook "Capped editor layout contract" notes.

// Mini app stage that uses the v3 shell
const MiniAppStageV3 = ({ mode = 'list', children, mobile }) => {
  if (mobile) {
    return <div className="att" style={{ width: '100%', height: '100%' }}><div className="m-shell" style={{ borderRadius: 0 }}>{children}</div></div>;
  }
  return (
    <div className="att" style={{ width: '100%', height: '100%' }}>
      <div className="shell v3" data-mode={mode} style={{ height: '100%' }}>
        <EventSidebar collapsed/>
        <div className="main">{children}</div>
      </div>
    </div>
  );
};

// ───────── C33 · ItemsWorkspaceLayout · v3 ─────────
const FrameC33_WorkspaceLayoutV3 = () => (
  <GFrame label="C33 · ItemsWorkspaceLayout — v3"
    sub="The editor panel itself is capped at 760. The list canvas absorbs remaining width.">
    <div className="gallery-row">
      <Gvar label="ListOnly" app tall minWidth={380}>
        <MiniAppStageV3 mode="list">
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Items', active: true }]}/>
            <ItemsListPanelV2 display="wide" activeTab="active"
              counts={{ active: 4, archived: 0, all: 4 }}
              items={ITEMS_DATA.slice(0, 4)}/>
          </section>
        </MiniAppStageV3>
      </Gvar>
      <Gvar label="CreateModeWithCappedEditor" app tall minWidth={620}>
        <MiniAppStageV3 mode="create">
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Items', active: true }]}/>
            <ItemsListPanelV2 display="compact" activeTab="active"
              counts={{ active: 4, archived: 0, all: 4 }}
              items={ITEMS_DATA.slice(0, 4)}/>
          </section>
          <ItemEditorPanelV3 it={{ id: 'new', name: '', glyph: 'wristband', color: '#5E6AD2', cat: '', desc: '', assign: 'attendees', dateScope: 'all', limit: 'none', total: 0, gl: 'all', glIds: [], status: 'draft', dates: ['d1','d2','d3'], perDate: {} }} isNew tab="details"/>
        </MiniAppStageV3>
      </Gvar>
    </div>
    <div className="gallery-row">
      <Gvar label="EditModeWithCappedEditor" app tall minWidth={620}>
        <MiniAppStageV3 mode="edit">
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Items', active: true }]}/>
            <ItemsListPanelV2 display="compact" activeTab="active"
              counts={{ active: 4, archived: 0, all: 4 }}
              selected="vip"
              items={ITEMS_DATA.slice(0, 4)}/>
          </section>
          <ItemEditorPanelV3 it={byItemId('vip')} tab="details"/>
        </MiniAppStageV3>
      </Gvar>
    </div>
    <div className="gallery-row">
      <Gvar label="WideListFlexible · 1920 list-only" app tall minWidth={760}>
        <MiniAppStageV3 mode="list">
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Items', active: true }]}/>
            <ItemsListPanelV2 display="wide" activeTab="active"
              counts={{ active: 8, archived: 1, all: 9 }}
              items={ITEMS_DATA.filter(i => i.status === 'active')}/>
          </section>
        </MiniAppStageV3>
      </Gvar>
    </div>
    <div className="gallery-row">
      <Gvar label="UltraWideListFlexible · 2560 split · list absorbs width" app tall minWidth={760}>
        <MiniAppStageV3 mode="edit">
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Items', active: true }]}/>
            <ItemsListPanelV2 display="wide" activeTab="active"
              counts={{ active: 8, archived: 1, all: 9 }}
              selected="parking"
              items={ITEMS_DATA.filter(i => i.status === 'active')}/>
          </section>
          <ItemEditorPanelV3 it={byItemId('parking')} tab="rules"/>
        </MiniAppStageV3>
      </Gvar>
    </div>
    <div className="gallery-row">
      <Gvar label="MobileList" app tall minWidth={240}>
        <MiniAppStageV3 mobile>
          <div className="m-topbar"><div className="ttl">Items</div></div>
          <div className="m-scroll" style={{ padding: 8 }}>
            {ITEMS_DATA.slice(0, 3).map(it => <ItemRow key={it.id} it={it} mobile/>)}
          </div>
        </MiniAppStageV3>
      </Gvar>
      <Gvar label="MobileEditor" app tall minWidth={240}>
        <MiniAppStageV3 mobile>
          <div className="m-topbar"><button className="back"><II.back/></button><div className="ttl">VIP credential</div></div>
          <div className="m-scroll" style={{ padding: 0 }}>
            <ItemEditorTabsV2 active="details"/>
            <div style={{ padding: 14, fontSize: 11, color: 'var(--text-muted)' }}>Form…</div>
          </div>
          <div className="m-actbar-sticky">
            <button className="btn ghost" style={{ flex: 0, padding: '0 16px' }}>Cancel</button>
            <button className="btn primary">Save</button>
          </div>
        </MiniAppStageV3>
      </Gvar>
    </div>
  </GFrame>
);

// ───────── C34 · ItemsListPanel · v3 ─────────
const FrameC34_ListPanelV3 = () => (
  <GFrame label="C34 · ItemsListPanel — v3"
    sub="FullWidth and WideRows in list-only; FlexibleWithEditor + CompactRows in split mode.">
    <div className="gallery-row">
      <Gvar label="FullWidth · wide rows" app tall minWidth={760}>
        <div className="att" style={{ width: '100%' }}>
          <section className="panel" style={{ width: '100%', height: '100%' }}>
            <ItemsListPanelV2 display="wide" variant="FullWidth"
              activeTab="active" counts={{ active: 5, archived: 0, all: 5 }}
              items={ITEMS_DATA.slice(0, 5)}/>
          </section>
        </div>
      </Gvar>
    </div>
    <div className="gallery-row">
      <Gvar label="FlexibleWithEditor · compact rows" app tall minWidth={380}>
        <div className="att" style={{ width: '100%' }}>
          <section className="panel" style={{ width: '100%', height: '100%' }}>
            <ItemsListPanelV2 display="compact" variant="FlexibleWithEditor"
              activeTab="active" counts={{ active: 5, archived: 0, all: 5 }}
              selected="vip"
              items={ITEMS_DATA.slice(0, 5)}/>
          </section>
        </div>
      </Gvar>
      <Gvar label="CompactRows · split-mode density" app tall minWidth={380}>
        <div className="att" style={{ width: '100%' }}>
          <section className="panel" style={{ width: '100%', height: '100%' }}>
            <ItemsListPanelV2 display="compact" variant="CompactRows"
              activeTab="active" counts={{ active: 5, archived: 0, all: 5 }}
              items={ITEMS_DATA.slice(0, 5)}/>
          </section>
        </div>
      </Gvar>
      <Gvar label="WideRows · list-only density" app tall minWidth={760}>
        <div className="att" style={{ width: '100%' }}>
          <section className="panel" style={{ width: '100%', height: '100%' }}>
            <ItemsListPanelV2 display="wide" variant="WideRows"
              activeTab="active" counts={{ active: 5, archived: 0, all: 5 }}
              items={ITEMS_DATA.slice(0, 5)}/>
          </section>
        </div>
      </Gvar>
    </div>
  </GFrame>
);

// ───────── C35 · ItemEditorPanel · v3 (capped) ─────────
const FrameC35_EditorPanelV3 = () => (
  <GFrame label="C35 · ItemEditorPanel — v3 capped"
    sub="The panel itself caps at --item-editor-max-width (760). Form fields fill the panel naturally.">
    <div className="gallery-row">
      <Gvar label="CappedCreate" app tall minWidth={520}>
        <div className="att" style={{ width: '100%', display: 'flex', justifyContent: 'flex-start', padding: 4, background: 'var(--app-bg)' }}>
          <ItemEditorPanelV3 it={{ id: 'new', name: '', glyph: 'wristband', color: '#5E6AD2', cat: '', desc: '', assign: 'attendees', dateScope: 'all', limit: 'none', total: 0, gl: 'all', glIds: [], status: 'draft', dates: ['d1','d2','d3'], perDate: {} }} isNew tab="details"/>
        </div>
      </Gvar>
      <Gvar label="CappedEdit · Details" app tall minWidth={520}>
        <div className="att" style={{ width: '100%', display: 'flex', justifyContent: 'flex-start', padding: 4, background: 'var(--app-bg)' }}>
          <ItemEditorPanelV3 it={byItemId('vip')} tab="details"/>
        </div>
      </Gvar>
    </div>
    <div className="gallery-row">
      <Gvar label="CappedRules" app tall minWidth={520}>
        <div className="att" style={{ width: '100%', display: 'flex', justifyContent: 'flex-start', padding: 4, background: 'var(--app-bg)' }}>
          <ItemEditorPanelV3 it={byItemId('meal')} tab="rules"/>
        </div>
      </Gvar>
      <Gvar label="MobileFullScreen" app tall minWidth={240}>
        <MiniAppStageV3 mobile>
          <div className="m-topbar"><button className="back"><II.back/></button><div className="ttl">{byItemId('vip').name}</div></div>
          <div className="m-scroll" style={{ padding: 0 }}>
            <ItemEditorTabsV2 active="details"/>
            <ItemDetailsForm variant="Complete" it={byItemId('vip')} mobile/>
          </div>
          <div className="m-actbar-sticky">
            <button className="btn ghost" style={{ flex: 0, padding: '0 16px' }}>Cancel</button>
            <button className="btn primary">Save</button>
          </div>
        </MiniAppStageV3>
      </Gvar>
    </div>
  </GFrame>
);

// ───────── C36 · ItemRow · v3 density modes ─────────
const FrameC36_RowV3 = () => {
  const it = byItemId('vip');
  return (
    <GFrame label="C36 · ItemRow — v3 density modes"
      sub="Compact row for split mode (narrower list panel) · Wide row for list-only (icon, name+desc, category, scope, limits, usage, status, actions).">
      <h4 style={{ margin: '4px 0 10px', fontSize: 13, fontWeight: 600 }}>Compact</h4>
      <div className="gallery-row col">
        <Gvar label="Compact · default" plain><ItemRow it={it}/></Gvar>
        <Gvar label="SelectedCompact" plain><ItemRow it={it} selected/></Gvar>
        <Gvar label="Compact · archived" plain><ItemRow it={byItemId('earlybird')} archived/></Gvar>
      </div>
      <h4 style={{ margin: '20px 0 10px', fontSize: 13, fontWeight: 600 }}>Wide</h4>
      <div className="gallery-row col">
        <Gvar label="Wide · default" plain minWidth={760}>
          <div style={{ width: '100%' }}>
            <ItemRowWideHead/>
            <ItemRowWide it={it}/>
          </div>
        </Gvar>
        <Gvar label="SelectedWide" plain minWidth={760}>
          <div style={{ width: '100%' }}>
            <ItemRowWideHead/>
            <ItemRowWide it={it} selected/>
          </div>
        </Gvar>
        <Gvar label="Wide · archived" plain minWidth={760}>
          <div style={{ width: '100%' }}>
            <ItemRowWideHead/>
            <ItemRowWide it={byItemId('earlybird')} archived/>
          </div>
        </Gvar>
      </div>
      <h4 style={{ margin: '20px 0 10px', fontSize: 13, fontWeight: 600 }}>Mobile</h4>
      <div className="gallery-row">
        <Gvar label="Mobile" plain minWidth={280}>
          <div style={{ width: 340 }}><ItemRow it={it} mobile/></div>
        </Gvar>
      </div>
    </GFrame>
  );
};

// ───────── C37 · ItemActionBar · v3 ─────────
const FrameC37_ActionBarV3 = () => (
  <GFrame label="C37 · ItemActionBar — v3"
    sub="CappedEditorFooter: footer fills the panel and uses --item-editor-padding gutters. No max-width-centered inner row.">
    <div className="gallery-row col">
      <Gvar label="CappedEditorFooter · CreateDisabled" plain>
        <div className="item-editor-panel v3" style={{ background: 'var(--panel-bg)', border: '1px solid var(--border-2)', borderRadius: 8, maxWidth: 760 }}>
          <ItemActionBarV2 variant="CreateDisabled" isNew/>
        </div>
      </Gvar>
      <Gvar label="CappedEditorFooter · CreateEnabled" plain>
        <div className="item-editor-panel v3" style={{ background: 'var(--panel-bg)', border: '1px solid var(--border-2)', borderRadius: 8, maxWidth: 760 }}>
          <ItemActionBarV2 variant="CreateEnabled" isNew isDirty/>
        </div>
      </Gvar>
      <Gvar label="CappedEditorFooter · SaveDisabled" plain>
        <div className="item-editor-panel v3" style={{ background: 'var(--panel-bg)', border: '1px solid var(--border-2)', borderRadius: 8, maxWidth: 760 }}>
          <ItemActionBarV2 variant="SaveDisabled"/>
        </div>
      </Gvar>
      <Gvar label="CappedEditorFooter · UnsavedChanges" plain>
        <div className="item-editor-panel v3" style={{ background: 'var(--panel-bg)', border: '1px solid var(--border-2)', borderRadius: 8, maxWidth: 760 }}>
          <ItemActionBarV2 variant="UnsavedChanges" isDirty/>
        </div>
      </Gvar>
      <Gvar label="MobileSticky" plain minWidth={300}>
        <div style={{ width: 360 }}>
          <ItemActionBarV2 variant="UnsavedChanges" isDirty mobile/>
        </div>
      </Gvar>
    </div>
  </GFrame>
);

// ───────── F03 · v3 tokens ─────────
const FrameF03_TokensV3 = () => (
  <div className="att">
    <div className="gallery-frame">
      <p className="ttl">F03 · v3 capped-editor tokens</p>
      <h3>Workspace + capped-editor tokens</h3>
      <p className="lead">v3 simplifies the layout to a single rule: the editor PANEL is the cap. The list canvas absorbs the rest. <code>--item-editor-content-max-width</code> is removed.</p>

      <h4 style={{ margin: '6px 0 12px', fontSize: 14, fontWeight: 600 }}>Sizing</h4>
      <div className="tok-grid">
        <TokNum value="260px" name="--sidebar-width" desc="Left sidebar"/>
        <TokNum value="16px"  name="--workspace-gap" desc="Gap between list and editor canvas"/>
        <TokNum value="420px" name="--items-list-min-width" desc="Min list canvas width"/>
        <TokNum value="720px" name="--items-list-wide-breakpoint" desc="Above this, list switches to wide rows"/>
        <TokNum value="680px" name="--item-editor-min-width" desc="Editor panel min width"/>
        <TokNum value="760px" name="--item-editor-max-width" desc="Editor panel max width"/>
        <TokNum value="760px" name="--item-editor-preferred-width" desc="Preferred editor width on wide screens"/>
        <TokNum value="24px"  name="--item-editor-padding" desc="Padding inside the editor panel"/>
      </div>

      <h4 style={{ margin: '22px 0 12px', fontSize: 14, fontWeight: 600 }}>Removed in v3</h4>
      <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.6, maxWidth: 720 }}>
        <code style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, background: 'var(--panel-bg-3)', padding: '1px 6px', borderRadius: 4 }}>--item-editor-content-max-width</code> is no longer the primary layout solution. The editor panel is the cap; inner content fills it naturally. The token is dropped from the v3 token set.
      </div>

      <h4 style={{ margin: '22px 0 12px', fontSize: 14, fontWeight: 600 }}>Live preview · capped editor panel at 760</h4>
      <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
        <div className="att" style={{ width: '100%' }}>
          <ItemEditorPanelV3 it={byItemId('vip')} tab="details"/>
        </div>
      </div>
    </div>
  </div>
);

// ───────── G03 · Capped editor layout contract ─────────
const FrameG03_CappedContract = () => (
  <div className="att">
    <div className="gallery-frame">
      <p className="ttl">G03 · Capped editor layout contract</p>
      <h3>Where the cap lives, and why</h3>
      <p className="lead">v3's layout rule, written so the Storybook story can assert it.</p>

      <div style={{ background: '#fff', border: '1px solid var(--border-2)', borderRadius: 12, padding: '18px 22px', marginBottom: 14, maxWidth: 920 }}>
        <ol style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, lineHeight: 1.65, color: 'var(--text-primary)' }}>
          <li><b>The editor panel has a max width, not just the inner form.</b> 680–760px on desktop.</li>
          <li><b>The list panel absorbs additional horizontal space.</b> It is the responsive/flexible column.</li>
          <li><b>The editor content fills the editor panel naturally.</b> Inputs, sections and tables stretch to the panel edges with <code>--item-editor-padding</code> gutters.</li>
          <li><b>No empty editor panel</b> when no item is selected.</li>
          <li><b>No helper/sidebar column</b> inside the editor unless it is a real feature.</li>
          <li><b>The full workspace is not max-width-constrained.</b> Only the editor canvas is.</li>
          <li><b>Mobile never uses split view.</b> The full-screen editor pattern from v1 is preserved.</li>
        </ol>
      </div>

      <SBNote
        name="ItemsWorkspaceLayout"
        props={<code>mode, list, editor, isMobile</code>}
        variants="ListOnly · CreateModeWithCappedEditor · EditModeWithCappedEditor · WideListFlexible · UltraWideListFlexible · MobileList · MobileEditor"
        states={<>Grid in create/edit is <code>sidebar | minmax(420, 1fr) | minmax(680, 760)</code>. List-only is <code>sidebar | minmax(0, 1fr)</code>.</>}
        responsive="The list canvas absorbs extra width on 1920 and 2560 screens. The editor canvas does not grow past 760."
        kbd="Esc deselects (clears editor, returns to ListOnly)"
        a11y="Edit/create mode announces 'Item editor' as a live region label"
      />
      <SBNote
        name="ItemsListPanel"
        props={<code>display, items, search, activeTab, selectedId, onSelect</code>}
        variants="FullWidth · FlexibleWithEditor · CompactRows · WideRows"
        states={<>Switches row density via <code>display</code> — <code>'wide'</code> for list-only canvases, <code>'compact'</code> for split mode.</>}
        responsive={<>The list canvas is the responsive column. Width is fluid in list-only; in split mode it shrinks to give the capped editor its <code>~760px</code>.</>}
        scroll="Internal scroll; header + tabs stay pinned"
        kbd="↑/↓ moves rows · Enter selects · / focuses search"
        a11y="Wide rows expose semantic columns; compact rows use a single labelled cell"
      />
      <SBNote
        name="ItemEditorPanel"
        props={<code>item, isNew, isDirty, isArchived, activeTab, errors</code>}
        variants="CappedCreate · CappedEdit · CappedRules · MobileFullScreen"
        states={<>The panel itself has <code>max-width: var(--item-editor-max-width)</code> (760). No inner-content max-width. <b>Do not</b> create a wide panel with a narrow form floating inside.</>}
        responsive={<>On desktop and above, panel sits at 680–760. On mobile it becomes a full-screen view with sticky bottom actions.</>}
        sticky="ItemActionBar sticks at the bottom of the panel; its content fills the panel with --item-editor-padding gutters."
        scroll="Panel body scrolls; header and tabs stay pinned."
        kbd="Esc cancels · Cmd/Ctrl+S saves · ←/→ moves tabs"
        a11y="Panel has a unique heading id and aria-labelledby reference"
      />
      <SBNote
        name="ItemRow"
        props={<code>item, display, selected, archived</code>}
        variants="Compact · Wide · SelectedCompact · SelectedWide · Mobile"
        states="display='compact' → split-mode row; display='wide' → list-only row with usage column."
        responsive="The list panel chooses the density. Wide → list-only or list panel above wide breakpoint. Compact → split mode."
        kbd="Enter/Space selects · → opens editor · M opens row menu"
        a11y="Wide rows expose role=row + role=columnheader on the row header"
      />
      <SBNote
        name="ItemActionBar"
        props={<code>variant, isNew, isDirty, isArchived, onCancel, onPrimary, onArchive, mobile</code>}
        variants="CappedEditorFooter · MobileSticky"
        states="Footer fills the editor panel (no centered inner row). Padding = --item-editor-padding."
        responsive="Mobile sticks to viewport bottom (env safe-area)."
        sticky="Always sticky at the bottom of the editor panel."
        kbd="Cmd/Ctrl+S triggers primary; Esc triggers cancel"
        a11y="Primary button is the form's submit; helper text is role=status"
      />

      <div style={{ background: 'var(--warn-soft)', border: '1px solid rgba(184,110,0,0.22)', borderRadius: 10, padding: '14px 16px', maxWidth: 920, marginTop: 12 }}>
        <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--warn)', marginBottom: 6 }}>Anti-patterns · v3</div>
        <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12, lineHeight: 1.6, color: 'var(--text-primary)' }}>
          <li>Do <b>not</b> render a wide editor panel with a narrow inner-form column.</li>
          <li>Do <b>not</b> add a summary or helper column inside the editor unless it is real product functionality.</li>
          <li>Do <b>not</b> cap the whole workspace — only the editor canvas is capped.</li>
          <li>Do <b>not</b> render an empty editor panel when no item is selected.</li>
        </ul>
      </div>
    </div>
  </div>
);

Object.assign(window, {
  MiniAppStageV3,
  FrameC33_WorkspaceLayoutV3, FrameC34_ListPanelV3, FrameC35_EditorPanelV3,
  FrameC36_RowV3, FrameC37_ActionBarV3,
  FrameF03_TokensV3, FrameG03_CappedContract,
});
