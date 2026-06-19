// items-canvas-v2-frames-gallery.jsx
// v2 additions to the component gallery + Storybook notes.
// New wide-layout variants for the components that change in v2:
//   ItemsWorkspaceLayout · ItemsListPanel · ItemRow · ItemEditorPanel
//   ItemDetailsForm · ItemRulesForm · ItemActionBar
// Plus the new G02 · Responsive layout contract Storybook section.

// ───────── Helper · mini app stage ─────────
const MiniAppStageV2 = ({ mode = 'list', children, tablet, mobile }) => {
  if (mobile) {
    return <div className="att" style={{ width: '100%', height: '100%' }}><div className="m-shell" style={{ borderRadius: 0 }}>{children}</div></div>;
  }
  return (
    <div className="att" style={{ width: '100%', height: '100%' }}>
      <div className={`shell v2 ${tablet ? 'tablet' : ''}`} data-mode={mode} style={{ height: '100%' }}>
        <EventSidebar collapsed={tablet || true}/>
        <div className="main">{children}</div>
      </div>
    </div>
  );
};

// ───────── C25 · ItemsWorkspaceLayout · wide variants ─────────
const FrameC25_WorkspaceLayoutV2 = () => (
  <GFrame label="C25 · ItemsWorkspaceLayout — v2"
    sub="ListOnly / CreateMode / EditMode for desktop, plus their Wide variants. Mobile is unchanged from v1.">
    <div className="gallery-row">
      <Gvar label="ListOnly" app tall minWidth={380}>
        <MiniAppStageV2 mode="list">
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Items', active: true }]}/>
            <ItemsListPanelV2 display="wide" activeTab="active"
              counts={{ active: 4, archived: 0, all: 4 }}
              items={ITEMS_DATA.slice(0, 4)}/>
          </section>
        </MiniAppStageV2>
      </Gvar>
      <Gvar label="CreateMode" app tall minWidth={520}>
        <MiniAppStageV2 mode="create">
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Items', active: true }]}/>
            <ItemsListPanelV2 display="compact" activeTab="active"
              counts={{ active: 3, archived: 0, all: 3 }}
              items={ITEMS_DATA.slice(0, 3)}/>
          </section>
          <ItemEditorPanelV2 it={{ id:'new', name:'', glyph:'wristband', color:'#5E6AD2', cat:'', desc:'', assign:'attendees', dateScope:'all', limit:'none', total:0, gl:'all', glIds:[], status:'draft', dates:['d1','d2','d3'], perDate:{} }} isNew tab="details"/>
        </MiniAppStageV2>
      </Gvar>
      <Gvar label="EditMode" app tall minWidth={520}>
        <MiniAppStageV2 mode="edit">
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Items', active: true }]}/>
            <ItemsListPanelV2 display="compact" activeTab="active"
              counts={{ active: 4, archived: 0, all: 4 }}
              selected="vip"
              items={ITEMS_DATA.slice(0, 4)}/>
          </section>
          <ItemEditorPanelV2 it={byItemId('vip')} tab="details"/>
        </MiniAppStageV2>
      </Gvar>
    </div>
    <div className="gallery-row">
      <Gvar label="WideListOnly" app tall minWidth={680}>
        <MiniAppStageV2 mode="list">
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Items', active: true }]}/>
            <ItemsListPanelV2 display="wide" activeTab="active"
              counts={{ active: 8, archived: 1, all: 9 }}
              items={ITEMS_DATA.filter(i => i.status === 'active')}/>
          </section>
        </MiniAppStageV2>
      </Gvar>
    </div>
    <div className="gallery-row">
      <Gvar label="WideCreateMode" app tall minWidth={680}>
        <MiniAppStageV2 mode="create">
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Items', active: true }]}/>
            <ItemsListPanelV2 display="compact" activeTab="active"
              counts={{ active: 4, archived: 0, all: 4 }}
              items={ITEMS_DATA.slice(0, 4)}/>
          </section>
          <ItemEditorPanelV2 it={{ id:'new', name:'Catering token', glyph:'voucher', color:'#D97706', cat:'food', desc:'Crew & artist catering token.', assign:'both', dateScope:'all', limit:'none', total:0, gl:'all', glIds:[], status:'draft', dates:['d1','d2','d3'], perDate:{} }} isNew isDirty tab="details"/>
        </MiniAppStageV2>
      </Gvar>
      <Gvar label="WideEditMode" app tall minWidth={680}>
        <MiniAppStageV2 mode="edit">
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Items', active: true }]}/>
            <ItemsListPanelV2 display="compact" activeTab="active"
              counts={{ active: 4, archived: 0, all: 4 }}
              selected="parking"
              items={ITEMS_DATA.slice(0, 4)}/>
          </section>
          <ItemEditorPanelV2 it={byItemId('parking')} tab="rules"/>
        </MiniAppStageV2>
      </Gvar>
    </div>
    <div className="gallery-row">
      <Gvar label="MobileList" app tall minWidth={240}>
        <MiniAppStageV2 mobile>
          <div className="m-topbar"><div className="ttl">Items</div></div>
          <div className="m-scroll" style={{ padding: 8 }}>
            {ITEMS_DATA.slice(0, 3).map(it => <ItemRow key={it.id} it={it} mobile/>)}
          </div>
        </MiniAppStageV2>
      </Gvar>
      <Gvar label="MobileEditor" app tall minWidth={240}>
        <MiniAppStageV2 mobile>
          <div className="m-topbar"><button className="back"><II.back/></button><div className="ttl">VIP credential</div></div>
          <div className="m-scroll" style={{ padding: 0 }}>
            <ItemEditorTabsV2 active="details"/>
            <div style={{ padding: 14, fontSize: 11, color: 'var(--text-muted)' }}>Form…</div>
          </div>
          <div className="m-actbar-sticky">
            <button className="btn ghost" style={{ flex: 0, padding: '0 16px' }}>Cancel</button>
            <button className="btn primary">Save</button>
          </div>
        </MiniAppStageV2>
      </Gvar>
    </div>
  </GFrame>
);

// ───────── C26 · ItemsListPanel · v2 ─────────
const FrameC26_ListPanelV2 = () => (
  <GFrame label="C26 · ItemsListPanel — v2"
    sub="Stretches in list-only (FullWidth + wide rows), becomes compact in split mode.">
    <div className="gallery-row">
      <Gvar label="FullWidth · wide rows" app tall minWidth={680}>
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
      <Gvar label="Flexible · between two modes" app tall minWidth={380}>
        <div className="att" style={{ width: '100%' }}>
          <section className="panel" style={{ width: '100%', height: '100%' }}>
            <ItemsListPanelV2 display="compact" variant="Flexible"
              activeTab="active" counts={{ active: 5, archived: 0, all: 5 }}
              items={ITEMS_DATA.slice(0, 5)}/>
          </section>
        </div>
      </Gvar>
      <Gvar label="SplitMode · compact rows" app tall minWidth={380}>
        <div className="att" style={{ width: '100%' }}>
          <section className="panel" style={{ width: '100%', height: '100%' }}>
            <ItemsListPanelV2 display="compact" variant="SplitMode"
              activeTab="active" counts={{ active: 5, archived: 0, all: 5 }}
              selected="vip"
              items={ITEMS_DATA.slice(0, 5)}/>
          </section>
        </div>
      </Gvar>
    </div>
    <div className="gallery-row">
      <Gvar label="Searching" app tall minWidth={380}>
        <div className="att" style={{ width: '100%' }}>
          <section className="panel" style={{ width: '100%', height: '100%' }}>
            <ItemsListPanelV2 display="compact" variant="Searching"
              searchValue="voucher" searchFocused
              activeTab="active" counts={{ active: 2, archived: 0, all: 2 }}
              items={[byItemId('meal'), byItemId('catering')]}/>
          </section>
        </div>
      </Gvar>
      <Gvar label="Archived" app tall minWidth={380}>
        <div className="att" style={{ width: '100%' }}>
          <section className="panel" style={{ width: '100%', height: '100%' }}>
            <ItemsListPanelV2 display="compact" variant="Archived"
              activeTab="archived" counts={{ active: 8, archived: 1, all: 9 }}
              items={[byItemId('earlybird')]}/>
          </section>
        </div>
      </Gvar>
      <Gvar label="Loading" app tall minWidth={380}>
        <div className="att" style={{ width: '100%' }}>
          <section className="panel" style={{ width: '100%', height: '100%' }}>
            <ItemsListPanelV2 display="compact" variant="Loading" activeTab="active"/>
          </section>
        </div>
      </Gvar>
    </div>
  </GFrame>
);

// ───────── C27 · ItemRow · v2 (wide variants) ─────────
const FrameC27_RowV2 = () => {
  const it = byItemId('vip');
  const itLim = byItemId('parking');
  const itPer = byItemId('meal');
  return (
    <GFrame label="C27 · ItemRow — v2"
      sub="Default / Selected stay compact for split mode. Wide / WideWithUsage / WideWithRulesSummary use the new wide grid for list-only.">
      <div className="gallery-row col">
        <Gvar label="Default · compact (split mode)" plain><ItemRow it={it}/></Gvar>
        <Gvar label="Selected · compact" plain><ItemRow it={it} selected/></Gvar>
      </div>
      <div className="gallery-row col">
        <Gvar label="Wide" plain minWidth={680}>
          <div style={{ width: '100%' }}>
            <ItemRowWideHead/>
            <ItemRowWide it={it}/>
          </div>
        </Gvar>
        <Gvar label="WideWithUsage · total limit" plain minWidth={680}>
          <div style={{ width: '100%' }}>
            <ItemRowWideHead/>
            <ItemRowWide it={itLim}/>
          </div>
        </Gvar>
        <Gvar label="WideWithRulesSummary · per-date" plain minWidth={680}>
          <div style={{ width: '100%' }}>
            <ItemRowWideHead/>
            <ItemRowWide it={itPer}/>
          </div>
        </Gvar>
        <Gvar label="Wide · selected" plain minWidth={680}>
          <div style={{ width: '100%' }}>
            <ItemRowWideHead/>
            <ItemRowWide it={it} selected/>
          </div>
        </Gvar>
        <Gvar label="Wide · archived" plain minWidth={680}>
          <div style={{ width: '100%' }}>
            <ItemRowWideHead/>
            <ItemRowWide it={byItemId('earlybird')} archived/>
          </div>
        </Gvar>
        <Gvar label="Mobile" plain minWidth={280}>
          <div style={{ width: 340 }}><ItemRow it={it} mobile/></div>
        </Gvar>
      </div>
    </GFrame>
  );
};

// ───────── C28 · ItemEditorPanel · v2 ─────────
const FrameC28_EditorPanelV2 = () => (
  <GFrame label="C28 · ItemEditorPanel — v2"
    sub="MaxWidth variant shows the capped 980 panel with the 900-wide inner content column. Footer aligns to the same content width.">
    <div className="gallery-row">
      <Gvar label="Create" app tall minWidth={520}>
        <div className="att" style={{ width: '100%' }}>
          <ItemEditorPanelV2 it={{ id:'new', name:'', glyph:'wristband', color:'#5E6AD2', cat:'', desc:'', assign:'attendees', dateScope:'all', limit:'none', total:0, gl:'all', glIds:[], status:'draft', dates:['d1','d2','d3'], perDate:{} }} isNew tab="details"/>
        </div>
      </Gvar>
      <Gvar label="Edit · Details" app tall minWidth={520}>
        <div className="att" style={{ width: '100%' }}>
          <ItemEditorPanelV2 it={byItemId('vip')} tab="details"/>
        </div>
      </Gvar>
    </div>
    <div className="gallery-row">
      <Gvar label="Rules" app tall minWidth={520}>
        <div className="att" style={{ width: '100%' }}>
          <ItemEditorPanelV2 it={byItemId('meal')} tab="rules"/>
        </div>
      </Gvar>
      <Gvar label="MaxWidth · stretched container (980 cap)" app tall minWidth={680}>
        <div className="att" style={{ width: '100%' }}>
          <ItemEditorPanelV2 it={byItemId('vip')} tab="details"/>
        </div>
      </Gvar>
    </div>
    <div className="gallery-row">
      <Gvar label="MobileFullScreen" app tall minWidth={240}>
        <MiniAppStageV2 mobile>
          <div className="m-topbar"><button className="back"><II.back/></button><div className="ttl">{byItemId('vip').name}</div></div>
          <div className="m-scroll" style={{ padding: 0 }}>
            <ItemEditorTabsV2 active="details"/>
            <ItemDetailsForm variant="Complete" it={byItemId('vip')} mobile/>
          </div>
          <div className="m-actbar-sticky">
            <button className="btn ghost" style={{ flex: 0, padding: '0 16px' }}>Cancel</button>
            <button className="btn primary">Save</button>
          </div>
        </MiniAppStageV2>
      </Gvar>
      <Gvar label="Loading" app tall minWidth={520}>
        <div className="att" style={{ width: '100%' }}>
          <section className="panel item-editor-panel" style={{ width: '100%', height: '100%' }}>
            <div className="it-edit-head v2"><span className="it-sk" style={{ width: 36, height: 36, borderRadius: 8 }}/><div style={{ flex: 1 }}><div className="it-sk" style={{ width: '40%', height: 14, marginBottom: 8 }}/><div className="it-sk" style={{ width: '70%', height: 10 }}/></div></div>
            <ItemEditorTabsV2 active="details"/>
            <div className="panel-body"><div className="item-editor-content" style={{ padding: '20px 28px' }}>
              {[80, 60, 70, 50, 90].map((w,i) => <div key={i} className="it-sk" style={{ width: w + '%', height: 32, marginBottom: 10, borderRadius: 6 }}/>)}
            </div></div>
            <ItemActionBarV2 variant="SaveDisabled"/>
          </section>
        </div>
      </Gvar>
    </div>
  </GFrame>
);

// ───────── C29 · ItemEditorTabs · v2 + ItemEditorHeader · v2 ─────────
const FrameC29_TabsAndHeaderV2 = () => (
  <GFrame label="C29 · ItemEditorTabs &amp; Header — v2"
    sub="Proper tab component: active background tint, accent underline, validation dot, keyboard focus ring. Header communicates state clearly.">
    <h4 style={{ margin: '4px 0 10px', fontSize: 13, fontWeight: 600 }}>ItemEditorTabs · v2</h4>
    <div className="gallery-row col">
      <Gvar label="DetailsActive" plain><ItemEditorTabsV2 active="details"/></Gvar>
      <Gvar label="RulesActive" plain><ItemEditorTabsV2 active="rules"/></Gvar>
      <Gvar label="WithValidationDot · rules" plain><ItemEditorTabsV2 active="details" rulesHasError/></Gvar>
      <Gvar label="KeyboardFocused" plain><ItemEditorTabsV2 active="details" focused="rules"/></Gvar>
    </div>
    <h4 style={{ margin: '22px 0 10px', fontSize: 13, fontWeight: 600 }}>ItemEditorHeader · v2</h4>
    <div className="gallery-row col">
      <Gvar label="NewItem · Draft" plain><ItemEditorHeaderV2 isNew/></Gvar>
      <Gvar label="ExistingItem · Active" plain><ItemEditorHeaderV2 it={byItemId('vip')}/></Gvar>
      <Gvar label="ExistingItem · Meal voucher · Active" plain><ItemEditorHeaderV2 it={byItemId('meal')}/></Gvar>
      <Gvar label="UnsavedChanges" plain><ItemEditorHeaderV2 it={{ ...byItemId('vip'), name: 'VIP credential — silver tier' }} isDirty/></Gvar>
      <Gvar label="ArchivedItem" plain><ItemEditorHeaderV2 it={byItemId('earlybird')} isArchived/></Gvar>
    </div>
  </GFrame>
);

// ───────── C30 · ItemDetailsForm · ConstrainedWidth ─────────
const FrameC30_DetailsFormV2 = () => (
  <GFrame label="C30 · ItemDetailsForm — v2"
    sub="Inputs never stretch beyond the readable content width inside the editor panel.">
    <div className="gallery-row">
      <Gvar label="Default · within 900 column" plain minWidth={520}>
        <div style={{ maxWidth: 'var(--item-editor-content-max-width)', width: '100%' }}>
          <ItemDetailsForm variant="Complete" it={byItemId('vip')}/>
        </div>
      </Gvar>
    </div>
    <div className="gallery-row">
      <Gvar label="ConstrainedWidth · 1200px outer · still 900 inner" plain minWidth={520}>
        <div style={{ width: '100%', background: 'repeating-linear-gradient(135deg, transparent 0 8px, rgba(94,106,210,0.04) 8px 16px)', padding: 16 }}>
          <div style={{ maxWidth: 'var(--item-editor-content-max-width)', margin: '0 auto' }}>
            <ItemDetailsForm variant="Complete" it={byItemId('vip')}/>
          </div>
        </div>
      </Gvar>
    </div>
    <div className="gallery-row">
      <Gvar label="WithErrors" plain minWidth={520}>
        <div style={{ maxWidth: 'var(--item-editor-content-max-width)', width: '100%' }}>
          <ItemDetailsForm variant="WithErrors" it={{ name: '', cat: '', color: '#8B5CF6', glyph: 'wristband', desc: '' }} errors={{ name: true }}/>
        </div>
      </Gvar>
      <Gvar label="Unsaved" plain minWidth={520}>
        <div style={{ maxWidth: 'var(--item-editor-content-max-width)', width: '100%' }}>
          <ItemDetailsForm variant="Unsaved" it={{ ...byItemId('vip'), name: 'VIP credential — silver tier' }}/>
        </div>
      </Gvar>
      <Gvar label="MobileStacked" plain minWidth={300}>
        <div style={{ width: 340 }}>
          <ItemDetailsForm variant="Complete" it={byItemId('vip')} mobile/>
        </div>
      </Gvar>
    </div>
  </GFrame>
);

// ───────── C31 · ItemRulesForm · ConstrainedWidth ─────────
const FrameC31_RulesFormV2 = () => (
  <GFrame label="C31 · ItemRulesForm — v2"
    sub="Sections remain readable. Tables and rule cards don't stretch unnecessarily.">
    <div className="gallery-row">
      <Gvar label="Default" plain minWidth={520}>
        <div style={{ maxWidth: 'var(--item-editor-content-max-width)', width: '100%' }}>
          <ItemRulesForm variant="Default" it={byItemId('vip')}/>
        </div>
      </Gvar>
    </div>
    <div className="gallery-row">
      <Gvar label="ConstrainedWidth · per-date table doesn't stretch" plain minWidth={520}>
        <div style={{ maxWidth: 'var(--item-editor-content-max-width)', width: '100%' }}>
          <ItemRulesForm variant="WithDateRules" it={byItemId('meal')}/>
        </div>
      </Gvar>
    </div>
    <div className="gallery-row">
      <Gvar label="WithLimits" plain minWidth={520}>
        <div style={{ maxWidth: 'var(--item-editor-content-max-width)', width: '100%' }}>
          <ItemRulesForm variant="WithLimits" it={byItemId('parking')}/>
        </div>
      </Gvar>
      <Gvar label="WithAssignmentRules" plain minWidth={520}>
        <div style={{ maxWidth: 'var(--item-editor-content-max-width)', width: '100%' }}>
          <ItemRulesForm variant="WithAssignmentRules" it={byItemId('artist')}/>
        </div>
      </Gvar>
    </div>
    <div className="gallery-row">
      <Gvar label="MobileStacked" plain minWidth={300}>
        <div style={{ width: 360 }}>
          <ItemRulesForm variant="Default" it={byItemId('meal')} mobile/>
        </div>
      </Gvar>
    </div>
  </GFrame>
);

// ───────── C32 · ItemActionBar · v2 (WideAligned) ─────────
const FrameC32_ActionBarV2 = () => (
  <GFrame label="C32 · ItemActionBar — v2"
    sub="Footer spans the editor panel; content inside aligns with the constrained form width.">
    <div className="gallery-row col">
      <Gvar label="CreateDisabled" plain>
        <div style={{ background: 'var(--panel-bg)', border: '1px solid var(--border-2)', borderRadius: 8 }}>
          <ItemActionBarV2 variant="CreateDisabled" isNew/>
        </div>
      </Gvar>
      <Gvar label="CreateEnabled" plain>
        <div style={{ background: 'var(--panel-bg)', border: '1px solid var(--border-2)', borderRadius: 8 }}>
          <ItemActionBarV2 variant="CreateEnabled" isNew isDirty/>
        </div>
      </Gvar>
      <Gvar label="SaveDisabled" plain>
        <div style={{ background: 'var(--panel-bg)', border: '1px solid var(--border-2)', borderRadius: 8 }}>
          <ItemActionBarV2 variant="SaveDisabled"/>
        </div>
      </Gvar>
      <Gvar label="SaveEnabled · UnsavedChanges" plain>
        <div style={{ background: 'var(--panel-bg)', border: '1px solid var(--border-2)', borderRadius: 8 }}>
          <ItemActionBarV2 variant="UnsavedChanges" isDirty/>
        </div>
      </Gvar>
      <Gvar label="WideAligned · footer inner aligned to 900 column" plain minWidth={680}>
        <div style={{ background: 'var(--panel-bg)', border: '1px solid var(--border-2)', borderRadius: 8, width: '100%' }} className="item-editor-panel">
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

// ───────── G02 · Responsive layout contract (Storybook notes) ─────────
const FrameG02_LayoutContract = () => (
  <div className="att">
    <div className="gallery-frame">
      <p className="ttl">G02 · Responsive layout contract</p>
      <h3>How the workspace, list, editor and forms behave at every width</h3>
      <p className="lead">v2 introduces a single layout contract that the components must honour. This card is the spec for Storybook: each entry describes a guarantee a component makes about its sizing.</p>

      <SBNote
        name="ItemsWorkspaceLayout"
        props={<code>mode, list, editor, isMobile</code>}
        variants="ListOnly · CreateMode · EditMode · WideListOnly · WideCreateMode · WideEditMode · MobileList · MobileEditor"
        states="No empty editor panel in list-only — only one content panel is rendered."
        responsive={<>List-only renders exactly one content panel. Create/edit renders the split workspace on desktop. Mobile renders either list <i>or</i> editor, never both. The whole workspace is <b>not</b> max-width constrained by default — only the editor canvas is.</>}
        kbd="Esc deselects (clears editor, returns to ListOnly)"
        a11y="Edit/create mode announces 'Item editor' as a live region label"
      />
      <SBNote
        name="ItemsListPanel"
        props={<code>display, items, search, activeTab, selectedId, onSelect, loading</code>}
        variants="FullWidth · Flexible · SplitMode · Searching · Archived · Loading"
        states="display='wide' switches the row layout to the management-table grid; display='compact' keeps the standard row."
        responsive={<>Stretches to fill in list-only mode (<code>minmax(0, 1fr)</code>). Becomes compact in split mode (still flexible — list canvas can absorb width before the editor does).</>}
        scroll="Internal scroll; header + tabs stay pinned at the top of the panel."
        kbd="↑/↓ moves rows · Enter selects · / focuses search"
        a11y="When display='wide', the row header gets role=row, columns get role=columnheader"
      />
      <SBNote
        name="ItemEditorPanel"
        props={<code>item, isNew, isDirty, isArchived, activeTab, errors</code>}
        variants="Create · Edit · Rules · MaxWidth · MobileFullScreen · Loading"
        states="Capped at --item-editor-max-width (980) on desktop and above. Inner content held at --item-editor-content-max-width (900)."
        responsive={<>Max width applies at desktop and above. Inner content has its own readable max width. Footer is sticky inside the panel; the panel scrolls independently from the list. On mobile becomes a full-screen view with sticky bottom actions.</>}
        sticky="ItemActionBar sticks at the bottom of the panel; its inner content aligns to the form's content width."
        scroll="Panel body scrolls; header and tabs stay pinned."
        kbd="Esc cancels · Cmd/Ctrl+S saves · ←/→ moves tabs"
        a11y="Panel has unique heading id and aria-labelledby reference"
      />
      <SBNote
        name="ItemDetailsForm"
        props={<code>item, onChange, errors, disabled, mobile</code>}
        variants="Default · ConstrainedWidth · WithErrors · Unsaved · MobileStacked"
        states="Inputs must not stretch beyond readable width. Color and icon pickers wrap predictably."
        responsive={<>Lives inside <code>.item-editor-content</code>, so even when the panel grows it stays at the form max width. Helper and validation text align with their fields.</>}
        kbd="Tab order: Name → Category → Color → Icon → Description"
        empty="Empty variant used for create flow"
        a11y="Each field labels its input; errors use aria-describedby"
      />
      <SBNote
        name="ItemRulesForm"
        props={<code>item, onChange, errors, mobile</code>}
        variants="Default · ConstrainedWidth · WithLimits · WithAssignmentRules · MobileStacked"
        states="Sections remain readable; tables do not stretch unnecessarily."
        responsive="Each sub-section collapses controls to a single column on mobile. Per-date limits table never exceeds the form content width."
        kbd="Tab through sections in DOM order"
        a11y="Each section is its own region with its own heading"
      />
      <SBNote
        name="ItemActionBar"
        props={<code>variant, isNew, isDirty, isArchived, onCancel, onPrimary, onArchive, mobile</code>}
        variants="CreateDisabled · CreateEnabled · SaveDisabled · SaveEnabled · UnsavedChanges · Archived · WideAligned · MobileSticky"
        states="Footer spans the panel for visual completeness, but its content aligns with the constrained form column."
        responsive="Mobile sticks to viewport bottom (env safe-area), primary action fills width."
        sticky="Always sticky at the bottom of the editor panel."
        kbd="Cmd/Ctrl+S triggers primary; Esc triggers cancel; archive link tab-stops separately"
        a11y="Primary button is the form's submit; helper text is role=status"
      />
      <SBNote
        name="ItemRow"
        props={<code>item, display, selected, archived, variant</code>}
        variants="Default · Selected · Wide · WideWithUsage · WideWithRulesSummary · Mobile"
        states="display='wide' renders the management-table row (icon, name+desc, category, scope, limits, usage, status, actions); display='compact' renders the original split-mode row."
        responsive="Wide grid is used in list-only canvases. Compact grid is used in split mode and below. Mobile is unchanged from v1."
        kbd="Enter/Space selects · → opens editor · M opens row menu"
        a11y="Wide rows expose semantic columns; compact rows expose the same data in a single labelled cell"
      />
    </div>
  </div>
);

// ───────── F02 · v2 Tokens ─────────
const FrameF02_TokensV2 = () => (
  <div className="att">
    <div className="gallery-frame">
      <p className="ttl">F02 · Items v2 — layout tokens</p>
      <h3>Workspace + editor + wide-row tokens</h3>
      <p className="lead">Tokens introduced or updated in v2. Used by ItemsWorkspaceLayout, ItemsListPanel, ItemEditorPanel, ItemRow.</p>

      <h4 style={{ margin: '6px 0 12px', fontSize: 14, fontWeight: 600 }}>Workspace</h4>
      <div className="tok-grid">
        <TokNum value="260px" name="--sidebar-width" desc="Left sidebar"/>
        <TokNum value="16px"  name="--workspace-gap" desc="Gap between list and editor canvas"/>
        <TokNum value="420px" name="--items-list-min-width" desc="Min width before list collapses"/>
      </div>

      <h4 style={{ margin: '22px 0 12px', fontSize: 14, fontWeight: 600 }}>Editor canvas &amp; content</h4>
      <div className="tok-grid">
        <TokNum value="720px" name="--item-editor-min-width" desc="Editor panel min width"/>
        <TokNum value="980px" name="--item-editor-max-width" desc="Editor panel max width"/>
        <TokNum value="900px" name="--item-editor-content-max-width" desc="Inner form content max width"/>
        <TokNum value="64px"  name="--item-editor-footer-height" desc="Sticky footer height"/>
      </div>

      <h4 style={{ margin: '22px 0 12px', fontSize: 14, fontWeight: 600 }}>Wide row grid</h4>
      <pre style={{ background: 'var(--panel-bg-3)', border: '1px solid var(--border-2)', borderRadius: 8, padding: 16, fontFamily: 'var(--font-mono)', fontSize: 11.5, lineHeight: 1.6, color: 'var(--text-primary)', maxWidth: 720 }}>{`--wide-list-row-grid:
  56px                          /* icon */
  minmax(240px, 1.6fr)          /* identity (name + desc) */
  minmax(150px, 0.9fr)          /* category */
  minmax(170px, 1fr)            /* assignable to */
  minmax(160px, 0.9fr)          /* limits */
  96px                          /* usage */
  120px                         /* status */
  36px;                         /* actions */`}</pre>

      <h4 style={{ margin: '22px 0 12px', fontSize: 14, fontWeight: 600 }}>Live preview · wide row</h4>
      <div style={{ background: 'var(--panel-bg)', border: '1px solid var(--border-2)', borderRadius: 8, overflow: 'hidden' }}>
        <ItemRowWideHead/>
        <ItemRowWide it={byItemId('vip')}/>
        <ItemRowWide it={byItemId('parking')}/>
        <ItemRowWide it={byItemId('meal')}/>
      </div>
    </div>
  </div>
);

Object.assign(window, {
  MiniAppStageV2,
  FrameC25_WorkspaceLayoutV2,
  FrameC26_ListPanelV2,
  FrameC27_RowV2,
  FrameC28_EditorPanelV2,
  FrameC29_TabsAndHeaderV2,
  FrameC30_DetailsFormV2,
  FrameC31_RulesFormV2,
  FrameC32_ActionBarV2,
  FrameG02_LayoutContract,
  FrameF02_TokensV2,
});
