// items-canvas-frames-product.jsx
// Sections 1–3: Cover / Product screens (A01–A08) / Responsive (B01–B06).
// Product screens are clean — no component labels overlaid on them.

// ───────── Helpers ─────────
const ItemEditorPanel = ({ it, isNew, isDirty, isArchived, tab = 'details', variant }) => (
  <section className="panel" data-component="ItemEditorPanel" data-variant={variant || (isNew ? 'CreateEmpty' : 'EditExisting')}>
    <ItemEditorHeader it={it} isNew={isNew} isDirty={isDirty} isArchived={isArchived}/>
    <ItemEditorTabs active={tab}/>
    <div className="panel-body">
      {isArchived && <div style={{ padding: '14px 16px 0' }}><ItemArchiveState it={it}/></div>}
      {tab === 'details' ? (
        <ItemDetailsForm variant={isNew ? 'Empty' : (isDirty ? 'Unsaved' : 'Complete')} it={it}/>
      ) : (
        <ItemRulesForm variant="Default" it={it}/>
      )}
    </div>
    <ItemActionBar variant={isNew ? (isDirty ? 'CreateEnabled' : 'CreateDisabled') : (isDirty ? 'UnsavedChanges' : 'SaveDisabled')}
      isNew={isNew} isDirty={isDirty} isArchived={isArchived}/>
  </section>
);

const ItemsPagePanel = ({ children, title = 'Items', sub, withCreate = true, count = 8, archived = 1, variant = 'WithItems' }) => (
  <section className="panel" data-component="ItemsSettingsPage" data-variant={variant}>
    <PanelTopbar
      crumbs={[{ label: 'Settings' }, { label: 'Items', active: true }]}
      right={withCreate && <button className="create-btn">New item <span className="kbd">N</span></button>}
    />
    <div className="it-pagehead">
      <div className="head-text">
        <h1>{title}</h1>
        <p className="sub">{sub || 'Manage event resources, entitlements, and assignment rules for Summer Warehouse Festival.'}</p>
      </div>
      <div className="head-actions">
        <span className="usage-chip">
          <span className="meter"><i style={{ width: `${(count/20)*100}%` }}/></span>
          <span><strong>{count}</strong> of 20 used</span>
        </span>
      </div>
    </div>
    {children}
  </section>
);

// ───────── Section 1 · Cover ─────────
const FrameItemsCover = () => (
  <div className="att">
    <div className="cover" style={{ width: '100%', overflow: 'auto' }}>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--accent-soft-fg)', background: 'var(--accent-soft)', padding: '3px 10px', borderRadius: 999, fontWeight: 600, letterSpacing: '0.05em', marginBottom: 14 }}>ATTENDOOR · SETTINGS · ITEMS · v1</div>
      <h2>Items settings workspace</h2>
      <p className="lead">Floating list and editor workspace for event resources, credentials, passes, vouchers, and assignment rules.</p>

      <div className="summary">
        <b>Items are event resources</b> that can be assigned to attendees, configured with category, color, icon, description, and rules. The workspace follows the same layout principle as Attendees: <b>one panel</b> when nothing is selected, <b>two side-by-side floating panels</b> (list + editor) when creating or editing, and full-screen views on mobile. No placeholder editor panel, no modal, no drawer.
      </div>

      <div className="diag-row">
        <div className="diag">
          <div className="lbl">STATE · LIST ONLY</div>
          <div className="ttl">Desktop · nothing selected</div>
          <div className="stack">
            <div className="box sb">Sidebar</div>
            <div className="box list">Items panel</div>
          </div>
        </div>
        <div className="diag">
          <div className="lbl">STATE · CREATE / EDIT</div>
          <div className="ttl">Desktop · split workspace</div>
          <div className="stack">
            <div className="box sb">Sidebar</div>
            <div className="box q">List</div>
            <div className="box d">Editor</div>
          </div>
        </div>
        <div className="diag">
          <div className="lbl">RESPONSIVE</div>
          <div className="ttl">Mobile · full-screen editor</div>
          <div className="stack" style={{ justifyContent:'center' }}>
            <div className="box phone">List</div>
            <span className="arrow">→</span>
            <div className="box phone">Editor</div>
          </div>
        </div>
      </div>

      <div style={{ marginTop: 28, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        {[
          ['One panel, never empty', 'List-only state fills the canvas. No fake empty editor panel sitting there waiting for a selection.'],
          ['Editor is a workspace', 'Selected item opens beside the list, not on top of it. Tabs, sticky footer, action bar — never a modal drawer.'],
          ['Operational vocabulary', 'Credentials, parking, meal vouchers, crew radios, catering tokens. Real event-ops language end to end.'],
          ['Item color drives row', 'Category provides taxonomy. The chosen item color drives the row\u2019s left-rail tint and the selected state.'],
        ].map(([t,d]) => (
          <div key={t} style={{ background:'#fff', border:'1px solid var(--border-2)', borderRadius: 10, padding: '14px 16px' }}>
            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>{t}</div>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{d}</div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

// ───────── Section 2 · Product screens ─────────

// A01 · Desktop · Items empty list (no items yet)
const FrameA01_EmptyList = () => (
  <div className="att">
    <div className="shell">
      <EventSidebar/>
      <div className="main">
        <ItemsPagePanel count={0} archived={0} variant="Empty"
          sub="Create your first item to start defining event resources and assignment rules.">
          <ItemsSearchAndTabs activeTab="active" counts={{ active:0, archived:0, all:0 }}/>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'center', flex:1, padding:'40px 20px' }}>
            <ItemsEmptyState variant="NoItemsYet"/>
          </div>
        </ItemsPagePanel>
      </div>
    </div>
  </div>
);

// A02 · Desktop · Items list (populated, nothing selected)
const FrameA02_List = () => (
  <div className="att">
    <div className="shell">
      <EventSidebar/>
      <div className="main">
        <ItemsPagePanel count={8} archived={1}>
          <ItemsSearchAndTabs activeTab="active" counts={{ active: 8, archived: 1, all: 9 }}/>
          <div className="panel-body">
            <div className="it-list">
              {ITEMS_DATA.filter(i => i.status === 'active').map(it => (
                <ItemRow key={it.id} it={it}/>
              ))}
            </div>
          </div>
        </ItemsPagePanel>
      </div>
    </div>
  </div>
);

// A03 · Desktop · Create new item (split workspace)
const FrameA03_Create = () => {
  const draftItem = { id: 'new', name: '', glyph: 'wristband', color: '#5E6AD2', cat: '', desc: '', assign: 'attendees', dateScope: 'all', limit: 'none', total: 0, gl: 'all', glIds: [], status: 'draft', dates:['d1','d2','d3'], perDate:{} };
  return (
    <div className="att">
      <div className="shell split">
        <EventSidebar/>
        <div className="main">
          {/* Left: list */}
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Settings' }, { label: 'Items', active: true }]} count={8}/>
            <ItemsSearchAndTabs activeTab="active" counts={{ active: 8, archived: 1, all: 9 }}/>
            <div className="panel-body">
              <div className="it-list">
                {ITEMS_DATA.filter(i => i.status === 'active').slice(0,6).map(it => (
                  <ItemRow key={it.id} it={it}/>
                ))}
              </div>
            </div>
          </section>
          {/* Right: editor */}
          <ItemEditorPanel it={draftItem} isNew isDirty={false} tab="details" variant="CreateEmpty"/>
        </div>
      </div>
    </div>
  );
};

// A04 · Desktop · Edit existing item
const FrameA04_Edit = () => {
  const selected = byItemId('vip');
  return (
    <div className="att">
      <div className="shell split">
        <EventSidebar/>
        <div className="main">
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Settings' }, { label: 'Items', active: true }]} count={8}/>
            <ItemsSearchAndTabs activeTab="active" counts={{ active: 8, archived: 1, all: 9 }}/>
            <div className="panel-body">
              <div className="it-list">
                {ITEMS_DATA.filter(i => i.status === 'active').map(it => (
                  <ItemRow key={it.id} it={it} selected={it.id === selected.id}/>
                ))}
              </div>
            </div>
          </section>
          <ItemEditorPanel it={selected} tab="details" variant="EditExisting"/>
        </div>
      </div>
    </div>
  );
};

// A05 · Desktop · Rules tab active
const FrameA05_Rules = () => {
  const selected = byItemId('meal');
  return (
    <div className="att">
      <div className="shell split">
        <EventSidebar/>
        <div className="main">
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Settings' }, { label: 'Items', active: true }]} count={8}/>
            <ItemsSearchAndTabs activeTab="active" counts={{ active: 8, archived: 1, all: 9 }}/>
            <div className="panel-body">
              <div className="it-list">
                {ITEMS_DATA.filter(i => i.status === 'active').map(it => (
                  <ItemRow key={it.id} it={it} selected={it.id === selected.id}/>
                ))}
              </div>
            </div>
          </section>
          <ItemEditorPanel it={selected} tab="rules" variant="EditExisting"/>
        </div>
      </div>
    </div>
  );
};

// A06 · Desktop · Archived items
const FrameA06_Archived = () => {
  const archived = byItemId('earlybird');
  return (
    <div className="att">
      <div className="shell split">
        <EventSidebar/>
        <div className="main">
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Settings' }, { label: 'Items', active: true }]} count={1}/>
            <ItemsSearchAndTabs activeTab="archived" counts={{ active: 8, archived: 1, all: 9 }}/>
            <div className="panel-body">
              <div className="it-list">
                <div className="it-arch-h">Archived</div>
                {ITEMS_DATA.filter(i => i.status === 'archived').map(it => (
                  <ItemRow key={it.id} it={it} selected={it.id === archived.id} archived/>
                ))}
              </div>
            </div>
          </section>
          <ItemEditorPanel it={archived} isArchived tab="details" variant="Archived"/>
        </div>
      </div>
    </div>
  );
};

// A07 · Desktop · Validation/error state
const FrameA07_Validation = () => {
  const errorItem = { id: 'new', name: '', glyph: 'parking', color: '#5E6AD2', cat: 'vehicle', desc: '', assign: 'attendees', dateScope: 'selected', limit: 'total', total: -10, gl: 'all', glIds: [], status: 'draft', dates:[], perDate:{} };
  return (
    <div className="att">
      <div className="shell split">
        <EventSidebar/>
        <div className="main">
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Settings' }, { label: 'Items', active: true }]} count={8}/>
            <ItemsSearchAndTabs activeTab="active" counts={{ active: 8, archived: 1, all: 9 }}/>
            <div className="panel-body">
              <div className="it-list">
                {ITEMS_DATA.filter(i => i.status === 'active').slice(0,6).map(it => <ItemRow key={it.id} it={it}/>)}
              </div>
            </div>
          </section>
          <section className="panel">
            <ItemEditorHeader it={errorItem} isNew isDirty/>
            <ItemEditorTabs active="details" detailsHasError rulesHasError/>
            <div className="panel-body">
              <ItemDetailsForm variant="WithErrors" it={errorItem} errors={{ name: true }}/>
              <div className="it-section">
                <div className="it-section-h">
                  <div>
                    <div className="t">Limits</div>
                    <p className="help">Cap how many of this item can be assigned across the event or per day.</p>
                  </div>
                </div>
                <div className="it-total-row">
                  <div className="ti-wrap" style={{ borderColor: 'var(--danger)', boxShadow: '0 0 0 3px rgba(200,54,45,0.12)' }}>
                    <input value="-10" readOnly/>
                    <span className="suf">across event</span>
                  </div>
                  <ItemValidationMessage variant="InvalidLimit">Limit must be a positive number.</ItemValidationMessage>
                </div>
              </div>
            </div>
            <ItemActionBar variant="CreateDisabled" isNew/>
          </section>
        </div>
      </div>
    </div>
  );
};

// A08 · Desktop · Unsaved changes
const FrameA08_Unsaved = () => {
  const it = { ...byItemId('vip'), name: 'VIP credential — silver tier' };
  return (
    <div className="att">
      <div className="shell split">
        <EventSidebar/>
        <div className="main">
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Settings' }, { label: 'Items', active: true }]} count={8}/>
            <ItemsSearchAndTabs activeTab="active" counts={{ active: 8, archived: 1, all: 9 }}/>
            <div className="panel-body">
              <div className="it-list">
                {ITEMS_DATA.filter(i => i.status === 'active').map(x => (
                  <ItemRow key={x.id} it={x} selected={x.id === 'vip'}/>
                ))}
              </div>
            </div>
          </section>
          <section className="panel">
            <ItemEditorHeader it={it} isDirty/>
            <ItemEditorTabs active="details"/>
            <div className="panel-body">
              <ItemDetailsForm variant="Unsaved" it={it}/>
            </div>
            <ItemActionBar variant="UnsavedChanges" isDirty/>
          </section>
        </div>
      </div>
    </div>
  );
};

// ───────── Section 3 · Responsive ─────────

// Tablet shell — collapsed sidebar + items panel
const TabletShell = ({ children }) => (
  <div className="att">
    <div className="shell tablet">
      <EventSidebar collapsed/>
      <div className="main">{children}</div>
    </div>
  </div>
);

// B01 · Tablet · Items list
const FrameB01_TabletList = () => (
  <TabletShell>
    <ItemsPagePanel count={8} archived={1}>
      <ItemsSearchAndTabs activeTab="active" counts={{ active: 8, archived: 1, all: 9 }}/>
      <div className="panel-body">
        <div className="it-list">
          {ITEMS_DATA.filter(i => i.status === 'active').map(it => <ItemRow key={it.id} it={it}/>)}
        </div>
      </div>
    </ItemsPagePanel>
  </TabletShell>
);

// B02 · Tablet · Item editor (sheet-style, single panel)
const FrameB02_TabletEditor = () => {
  const selected = byItemId('vip');
  return (
    <TabletShell>
      <section className="panel">
        <PanelTopbar
          crumbs={[{ label: 'Items' }, { label: selected.name, active: true }]}
          right={<button className="row-act-btn" style={{ width:28, height:28 }}><II.more/></button>}
        />
        <ItemEditorHeader it={selected}/>
        <ItemEditorTabs active="details"/>
        <div className="panel-body">
          <ItemDetailsForm variant="Complete" it={selected}/>
        </div>
        <ItemActionBar variant="SaveDisabled"/>
      </section>
    </TabletShell>
  );
};

// Mobile shell
const MobileShell = ({ children, withBnav = true }) => (
  <div className="att">
    <div className="m-shell">
      <div className="m-status">
        <span>9:41</span>
        <span style={{ display:'flex', gap:6 }}>
          <span>●●●●●</span><span>WiFi</span><span>100%</span>
        </span>
      </div>
      {children}
      {withBnav && (
        <div className="m-bnav">
          <div className="item"><II.bnav_overview/><span>Overview</span></div>
          <div className="item active"><II.bnav_items/><span>Items</span></div>
          <div className="item"><II.bnav_check/><span>Check-in</span></div>
          <div className="item"><II.bnav_settings/><span>Settings</span></div>
        </div>
      )}
    </div>
  </div>
);

// B03 · Mobile · Items list
const FrameB03_MobileList = () => (
  <MobileShell>
    <div className="m-topbar">
      <div className="ttl">Items</div>
      <button className="row-act-btn" style={{ width:36, height:36 }}><II.plus/></button>
    </div>
    <div className="m-scroll">
      <div className="m-search">
        <div className="it-search"><span className="ic-l"><II.search/></span><input placeholder="Search items…" readOnly/></div>
      </div>
      <div className="m-chiprow">
        <span className="it-date-chip on" style={{ height: 30 }}>Active <span className="dow" style={{ marginLeft:2 }}>8</span></span>
        <span className="it-date-chip" style={{ height: 30 }}>Archived <span className="dow" style={{ marginLeft:2 }}>1</span></span>
        <span className="it-date-chip" style={{ height: 30 }}>All <span className="dow" style={{ marginLeft:2 }}>9</span></span>
      </div>
      <div className="it-list">
        {ITEMS_DATA.filter(i => i.status === 'active').slice(0,7).map(it => (
          <ItemRow key={it.id} it={it} mobile/>
        ))}
      </div>
    </div>
  </MobileShell>
);

// B04 · Mobile · Create item
const FrameB04_MobileCreate = () => {
  const draft = { id: 'new', name: '', glyph: 'wristband', color: '#5E6AD2', cat: '', desc: '', assign: 'attendees', dateScope: 'all', limit: 'none', total: 0, gl: 'all', glIds: [], status: 'draft', dates:['d1','d2','d3'], perDate:{} };
  return (
    <MobileShell withBnav={false}>
      <div className="m-topbar">
        <button className="back"><II.back/></button>
        <div className="ttl">New item</div>
        <span className="meta">Details</span>
      </div>
      <div className="m-scroll">
        <ItemEditorTabs active="details"/>
        <ItemDetailsForm variant="Empty" it={draft} mobile/>
      </div>
      <div className="m-actbar-sticky">
        <button className="btn ghost" style={{ flex: 0, padding: '0 16px' }}>Cancel</button>
        <button className="btn primary disabled">Create item</button>
      </div>
    </MobileShell>
  );
};

// B05 · Mobile · Edit item · Rules tab
const FrameB05_MobileRules = () => {
  const it = byItemId('meal');
  return (
    <MobileShell withBnav={false}>
      <div className="m-topbar">
        <button className="back"><II.back/></button>
        <div className="ttl">{it.name}</div>
        <button className="row-act-btn" style={{ width:36, height:36 }}><II.more/></button>
      </div>
      <div className="m-scroll">
        <ItemEditorTabs active="rules"/>
        <div className="it-section">
          <div className="it-section-h">
            <div>
              <div className="t">Where can this item be assigned?</div>
              <p className="help">Operational items are tracked as resources only.</p>
            </div>
          </div>
          <ItemAssignmentRulesSection variant="Anyone" it={it}/>
        </div>
        <div className="it-section" style={{ flexDirection: 'column' }}>
          <ItemAvailabilitySection variant="SpecificDates" it={it}/>
        </div>
        <div className="it-section">
          <ItemLimitsSection variant="PerAttendeeLimit" it={it}/>
        </div>
      </div>
      <div className="m-actbar-sticky">
        <button className="btn ghost" style={{ flex: 0, padding:'0 16px' }}>Cancel</button>
        <button className="btn primary">Save changes</button>
      </div>
    </MobileShell>
  );
};

// B06 · Mobile · More actions (bottom sheet)
const FrameB06_MobileMore = () => {
  const it = byItemId('vip');
  return (
    <MobileShell withBnav={false}>
      <div className="m-topbar">
        <button className="back"><II.back/></button>
        <div className="ttl">{it.name}</div>
        <button className="row-act-btn" style={{ width:36, height:36, background:'var(--hover-2)' }}><II.more/></button>
      </div>
      <div style={{ position:'absolute', inset:'66px 0 0 0', background:'rgba(15,15,30,0.32)', zIndex: 5, pointerEvents:'none' }}/>
      <div className="m-scroll" style={{ pointerEvents:'none', opacity:0.6 }}>
        <ItemEditorTabs active="details"/>
      </div>
      <div className="m-sheet" style={{ zIndex: 10 }}>
        <div className="handle"/>
        <div className="head">
          <div className="ttl">{it.name}</div>
          <button className="row-act-btn" style={{ width:32, height:32 }}><II.x/></button>
        </div>
        <div className="body" style={{ paddingTop: 12 }}>
          <div className="it-menu" style={{ width: '100%', boxShadow: 'none', border: 0, padding: 0 }}>
            <span className="it-mi" style={{ height: 44 }}><span className="ic"><II.edit/></span>Edit details</span>
            <span className="it-mi" style={{ height: 44 }}><span className="ic"><II.dup/></span>Duplicate item</span>
            <span className="it-mi-sep"/>
            <span className="it-mi danger" style={{ height: 44 }}><span className="ic"><II.archive/></span>Archive item</span>
            <span className="it-mi danger" style={{ height: 44 }}><span className="ic"><II.trash/></span>Delete item</span>
          </div>
        </div>
        <div style={{ padding:'8px 16px 0', borderTop:'1px solid var(--border-1)' }}>
          <button className="btn block" style={{ height: 44 }}>Cancel</button>
        </div>
      </div>
    </MobileShell>
  );
};

Object.assign(window, {
  ItemEditorPanel, ItemsPagePanel,
  FrameItemsCover,
  FrameA01_EmptyList, FrameA02_List, FrameA03_Create, FrameA04_Edit, FrameA05_Rules,
  FrameA06_Archived, FrameA07_Validation, FrameA08_Unsaved,
  FrameB01_TabletList, FrameB02_TabletEditor,
  FrameB03_MobileList, FrameB04_MobileCreate, FrameB05_MobileRules, FrameB06_MobileMore,
});
