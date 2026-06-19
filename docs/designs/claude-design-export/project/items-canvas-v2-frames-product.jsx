// items-canvas-v2-frames-product.jsx
// v2 product frames (A01–A08) + new wide-screen frames (A09–A12).
// All split modes use the v2 workspace contract: flexible list + capped editor.

// ───────── A01 · Desktop · Items empty list ─────────
const FrameV2_A01_EmptyList = () => (
  <div className="att">
    <div className="shell v2" data-mode="list">
      <EventSidebar/>
      <div className="main">
        <section className="panel" data-component="ItemsSettingsPage" data-variant="Empty">
          <PanelTopbar
            crumbs={[{ label: 'Settings' }, { label: 'Items', active: true }]}
            right={<button className="create-btn">New item <span className="kbd">N</span></button>}
          />
          <div className="it-pagehead v2">
            <div className="head-text">
              <h1>Items</h1>
              <p className="sub">Create your first item to start defining event resources and assignment rules.</p>
            </div>
          </div>
          <ItemsSearchAndTabs activeTab="active" counts={{ active: 0, archived: 0, all: 0 }}/>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1, padding: '40px 20px' }}>
            <ItemsEmptyState variant="NoItemsYet"/>
          </div>
        </section>
      </div>
    </div>
  </div>
);

// ───────── A02 · Desktop · Items list populated ─────────
// List-only state: ONE panel, list canvas can stretch, wide row layout.
const FrameV2_A02_List = () => (
  <div className="att">
    <div className="shell v2" data-mode="list">
      <EventSidebar/>
      <div className="main">
        <section className="panel" data-component="ItemsSettingsPage" data-variant="WithItems">
          <PanelTopbar
            crumbs={[{ label: 'Settings' }, { label: 'Items', active: true }]}
            right={<button className="create-btn">New item <span className="kbd">N</span></button>}
          />
          <div className="it-pagehead v2">
            <div className="head-text">
              <h1>Items</h1>
              <p className="sub">Manage event resources, entitlements, and assignment rules for Summer Warehouse Festival.</p>
            </div>
            <div className="head-actions">
              <span className="usage-chip">
                <span className="meter"><i style={{ width: `${(8/20)*100}%` }}/></span>
                <span><strong>8</strong> of 20 used</span>
              </span>
            </div>
          </div>
          <ItemsListPanelV2 display="wide" variant="FullWidth"
            activeTab="active" counts={{ active: 8, archived: 1, all: 9 }}/>
        </section>
      </div>
    </div>
  </div>
);

// ───────── A03 · Desktop · Create new item · split workspace ─────────
const FrameV2_A03_Create = () => {
  const draft = { id: 'new', name: '', glyph: 'wristband', color: '#5E6AD2', cat: '', desc: '', assign: 'attendees', dateScope: 'all', limit: 'none', total: 0, gl: 'all', glIds: [], status: 'draft', dates: ['d1','d2','d3'], perDate: {} };
  return (
    <div className="att">
      <div className="shell v2" data-mode="create">
        <EventSidebar/>
        <div className="main">
          {/* List canvas — flexible */}
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Settings' }, { label: 'Items', active: true }]} count={8}/>
            <ItemsListPanelV2 display="compact" variant="SplitMode"
              activeTab="active" counts={{ active: 8, archived: 1, all: 9 }}
              items={ITEMS_DATA.filter(i => i.status === 'active').slice(0, 7)}/>
          </section>
          {/* Editor canvas — capped */}
          <ItemEditorPanelV2 it={draft} isNew tab="details" variant="Create"/>
        </div>
      </div>
    </div>
  );
};

// ───────── A04 · Desktop · Edit existing · Details ─────────
const FrameV2_A04_Edit = () => {
  const selected = byItemId('vip');
  return (
    <div className="att">
      <div className="shell v2" data-mode="edit">
        <EventSidebar/>
        <div className="main">
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Settings' }, { label: 'Items', active: true }]} count={8}/>
            <ItemsListPanelV2 display="compact" variant="SplitMode"
              activeTab="active" counts={{ active: 8, archived: 1, all: 9 }}
              selected={selected.id}
              items={ITEMS_DATA.filter(i => i.status === 'active')}/>
          </section>
          <ItemEditorPanelV2 it={selected} tab="details" variant="Edit"/>
        </div>
      </div>
    </div>
  );
};

// ───────── A05 · Desktop · Edit existing · Rules ─────────
const FrameV2_A05_Rules = () => {
  const selected = byItemId('meal');
  return (
    <div className="att">
      <div className="shell v2" data-mode="edit">
        <EventSidebar/>
        <div className="main">
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Settings' }, { label: 'Items', active: true }]} count={8}/>
            <ItemsListPanelV2 display="compact" variant="SplitMode"
              activeTab="active" counts={{ active: 8, archived: 1, all: 9 }}
              selected={selected.id}
              items={ITEMS_DATA.filter(i => i.status === 'active')}/>
          </section>
          <ItemEditorPanelV2 it={selected} tab="rules" variant="Rules"/>
        </div>
      </div>
    </div>
  );
};

// ───────── A06 · Desktop · Archived items ─────────
const FrameV2_A06_Archived = () => {
  const arch = byItemId('earlybird');
  return (
    <div className="att">
      <div className="shell v2" data-mode="edit">
        <EventSidebar/>
        <div className="main">
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Settings' }, { label: 'Items', active: true }]} count={1}/>
            <ItemsListPanelV2 display="compact" variant="Archived"
              activeTab="archived" counts={{ active: 8, archived: 1, all: 9 }}
              selected={arch.id}
              items={ITEMS_DATA.filter(i => i.status === 'archived')}/>
          </section>
          <ItemEditorPanelV2 it={arch} isArchived tab="details" variant="Edit"/>
        </div>
      </div>
    </div>
  );
};

// ───────── A07 · Desktop · Validation / errors ─────────
const FrameV2_A07_Validation = () => {
  const errItem = { id: 'new', name: '', glyph: 'parking', color: '#5E6AD2', cat: 'vehicle', desc: '', assign: 'attendees', dateScope: 'selected', limit: 'total', total: -10, gl: 'all', glIds: [], status: 'draft', dates: [], perDate: {} };
  return (
    <div className="att">
      <div className="shell v2" data-mode="create">
        <EventSidebar/>
        <div className="main">
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Settings' }, { label: 'Items', active: true }]} count={8}/>
            <ItemsListPanelV2 display="compact" variant="SplitMode"
              activeTab="active" counts={{ active: 8, archived: 1, all: 9 }}
              items={ITEMS_DATA.filter(i => i.status === 'active').slice(0, 6)}/>
          </section>
          <section className="panel item-editor-panel">
            <ItemEditorHeaderV2 it={errItem} isNew isDirty/>
            <ItemEditorTabsV2 active="details" detailsHasError rulesHasError/>
            <div className="panel-body">
              <div className="item-editor-content">
                <ItemDetailsForm variant="WithErrors" it={errItem} errors={{ name: true }}/>
                <div className="it-section">
                  <div className="it-section-h">
                    <div>
                      <div className="t">Limits</div>
                      <p className="help">Cap how many of this item can be assigned across the event or per day.</p>
                    </div>
                  </div>
                  <div className="it-total-row">
                    <div className="ti-wrap" style={{ borderColor: 'var(--danger)', boxShadow: '0 0 0 3px rgba(200,54,45,0.12)' }}>
                      <input defaultValue="-10" readOnly/>
                      <span className="suf">across event</span>
                    </div>
                    <ItemValidationMessage variant="InvalidLimit">Limit must be a positive number.</ItemValidationMessage>
                  </div>
                </div>
              </div>
            </div>
            <ItemActionBarV2 variant="CreateDisabled" isNew/>
          </section>
        </div>
      </div>
    </div>
  );
};

// ───────── A08 · Desktop · Unsaved changes ─────────
const FrameV2_A08_Unsaved = () => {
  const it = { ...byItemId('vip'), name: 'VIP credential — silver tier' };
  return (
    <div className="att">
      <div className="shell v2" data-mode="edit">
        <EventSidebar/>
        <div className="main">
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Settings' }, { label: 'Items', active: true }]} count={8}/>
            <ItemsListPanelV2 display="compact" variant="SplitMode"
              activeTab="active" counts={{ active: 8, archived: 1, all: 9 }}
              selected="vip"
              items={ITEMS_DATA.filter(x => x.status === 'active')}/>
          </section>
          <section className="panel item-editor-panel">
            <ItemEditorHeaderV2 it={it} isDirty/>
            <ItemEditorTabsV2 active="details"/>
            <div className="panel-body">
              <div className="item-editor-content">
                <ItemDetailsForm variant="Unsaved" it={it}/>
              </div>
            </div>
            <ItemActionBarV2 variant="UnsavedChanges" isDirty/>
          </section>
        </div>
      </div>
    </div>
  );
};

// ───────── A09 · Wide desktop · Items list only · 1920 ─────────
const FrameV2_A09_WideList = () => (
  <div className="att">
    <div className="shell v2" data-mode="list">
      <EventSidebar/>
      <div className="main">
        <section className="panel" data-component="ItemsSettingsPage" data-variant="WithItems">
          <PanelTopbar
            crumbs={[{ label: 'Settings' }, { label: 'Items', active: true }]}
            right={<button className="create-btn">New item <span className="kbd">N</span></button>}
          />
          <div className="it-pagehead v2">
            <div className="head-text">
              <h1>Items</h1>
              <p className="sub">Manage event resources, entitlements, and assignment rules for Summer Warehouse Festival.</p>
            </div>
            <div className="head-actions">
              <span className="usage-chip">
                <span className="meter"><i style={{ width: `${(8/20)*100}%` }}/></span>
                <span><strong>8</strong> of 20 used</span>
              </span>
              <button className="btn sm"><II.archive/>View archived</button>
            </div>
          </div>
          <ItemsListPanelV2 display="wide" variant="FullWidth"
            activeTab="active" counts={{ active: 8, archived: 1, all: 9 }}/>
        </section>
      </div>
    </div>
  </div>
);

// ───────── A10 · Wide desktop · Create item · 1920 ─────────
const FrameV2_A10_WideCreate = () => {
  const draft = { id: 'new', name: 'Backstage radio', glyph: 'radio', color: '#475567', cat: 'operational', desc: 'Crew/security tracked radio (resource-only).', assign: 'operational', dateScope: 'all', limit: 'total', total: 24, gl: 'all', glIds: [], status: 'draft', dates: ['d1','d2','d3'], perDate: {} };
  return (
    <div className="att">
      <div className="shell v2" data-mode="create">
        <EventSidebar/>
        <div className="main">
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Settings' }, { label: 'Items', active: true }]} count={8}/>
            <ItemsListPanelV2 display="compact" variant="SplitMode"
              activeTab="active" counts={{ active: 8, archived: 1, all: 9 }}
              items={ITEMS_DATA.filter(i => i.status === 'active')}/>
          </section>
          <ItemEditorPanelV2 it={draft} isNew isDirty tab="details" variant="Create"/>
        </div>
      </div>
    </div>
  );
};

// ───────── A11 · Wide desktop · Edit item · 1920 ─────────
const FrameV2_A11_WideEdit = () => {
  const selected = byItemId('vip');
  return (
    <div className="att">
      <div className="shell v2" data-mode="edit">
        <EventSidebar/>
        <div className="main">
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Settings' }, { label: 'Items', active: true }]} count={8}/>
            <ItemsListPanelV2 display="compact" variant="SplitMode"
              activeTab="active" counts={{ active: 8, archived: 1, all: 9 }}
              selected={selected.id}
              items={ITEMS_DATA.filter(i => i.status === 'active')}/>
          </section>
          <ItemEditorPanelV2 it={selected} tab="details" variant="Edit"/>
        </div>
      </div>
    </div>
  );
};

// ───────── A12 · Ultra-wide desktop · Edit item · 2560 ─────────
const FrameV2_A12_UltraWide = () => {
  const selected = byItemId('parking');
  return (
    <div className="att">
      <div className="shell v2" data-mode="edit">
        <EventSidebar/>
        <div className="main">
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Settings' }, { label: 'Items', active: true }]} count={8}/>
            <ItemsListPanelV2 display="wide" variant="Flexible"
              activeTab="active" counts={{ active: 8, archived: 1, all: 9 }}
              selected={selected.id}
              items={ITEMS_DATA.filter(i => i.status === 'active')}/>
          </section>
          <ItemEditorPanelV2 it={selected} tab="rules" variant="Edit"/>
        </div>
      </div>
    </div>
  );
};

// ───────── Cover · v2 ─────────
const FrameV2_Cover = () => (
  <div className="att">
    <div className="cover" style={{ width: '100%', overflow: 'auto' }}>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--accent-soft-fg)', background: 'var(--accent-soft)', padding: '3px 10px', borderRadius: 999, fontWeight: 600, letterSpacing: '0.05em', marginBottom: 14 }}>ATTENDOOR · SETTINGS · ITEMS · v2 · WIDE-LAYOUT REFINEMENT</div>
      <h2>Items workspace · wide-layout refinement</h2>
      <p className="lead">v2 keeps the floating-canvas pattern from v1 but rewires the responsive layout: <b>list canvas stretches</b>, <b>editor canvas is width-capped</b>. List rows have two display modes — wide for list-only, compact for split mode.</p>

      <div className="summary">
        <b>Layout contract.</b> The workspace is never max-width-constrained as a whole. The list canvas is always <code>minmax(0, 1fr)</code>. The editor canvas, when present, is <code>minmax(720px, 980px)</code>. Inside the editor, form content is held at <code>900px</code> for readability and the sticky footer aligns to that same width.
      </div>

      <div className="diag-row">
        <div className="diag">
          <div className="lbl">A02 / A09 · LIST ONLY</div>
          <div className="ttl">Sidebar | Items list (stretches)</div>
          <div className="stack">
            <div className="box sb">Sidebar</div>
            <div className="box list">List · wide grid</div>
          </div>
        </div>
        <div className="diag">
          <div className="lbl">A03 / A04 / A10 / A11 · SPLIT</div>
          <div className="ttl">Sidebar | List | Editor (capped 980)</div>
          <div className="stack">
            <div className="box sb">Sidebar</div>
            <div className="box list" style={{ flex: '1 1 auto' }}>List · compact</div>
            <div className="box d" style={{ flex: '0 0 220px' }}>Editor 720–980</div>
          </div>
        </div>
        <div className="diag">
          <div className="lbl">A12 · ULTRA-WIDE 2560</div>
          <div className="ttl">List absorbs · editor capped</div>
          <div className="stack">
            <div className="box sb">Sidebar</div>
            <div className="box list" style={{ flex: '2 1 auto' }}>List grows</div>
            <div className="box d" style={{ flex: '0 0 200px' }}>Editor 980 cap</div>
          </div>
        </div>
      </div>

      <div style={{ marginTop: 28, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        {[
          ['List canvas stretches', 'minmax(0, 1fr) — uses the extra width for a proper management-table grid with usage column.'],
          ['Editor canvas is capped', 'minmax(720px, 980px) — never stretches endlessly on 1920px or 2560px screens.'],
          ['Editor content stays readable', 'Inner content held at 900px; inputs are wide enough to read, never the full panel.'],
          ['Two row display modes', 'Wide grid for list-only · compact grid for split mode. The same ItemRow handles both via a display prop.'],
        ].map(([t, d]) => (
          <div key={t} style={{ background: '#fff', border: '1px solid var(--border-2)', borderRadius: 10, padding: '14px 16px' }}>
            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>{t}</div>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{d}</div>
          </div>
        ))}
      </div>

      <h4 style={{ margin: '28px 0 10px', fontSize: 14, fontWeight: 600 }}>Design tokens added in v2</h4>
      <pre style={{ background: 'var(--panel-bg-3)', border: '1px solid var(--border-2)', borderRadius: 8, padding: 16, fontFamily: 'var(--font-mono)', fontSize: 11.5, lineHeight: 1.6, color: 'var(--text-primary)', maxWidth: 760 }}>{`--sidebar-width:                  260px;
--workspace-gap:                  16px;
--items-list-min-width:           420px;
--item-editor-min-width:          720px;
--item-editor-max-width:          980px;
--item-editor-content-max-width:  900px;
--item-editor-footer-height:       64px;
--wide-list-row-grid:
  56px
  minmax(240px,1.6fr)
  minmax(150px,0.9fr)
  minmax(170px,1fr)
  minmax(160px,0.9fr)
  96px
  120px
  36px;`}</pre>
    </div>
  </div>
);

Object.assign(window, {
  FrameV2_Cover,
  FrameV2_A01_EmptyList, FrameV2_A02_List, FrameV2_A03_Create, FrameV2_A04_Edit,
  FrameV2_A05_Rules, FrameV2_A06_Archived, FrameV2_A07_Validation, FrameV2_A08_Unsaved,
  FrameV2_A09_WideList, FrameV2_A10_WideCreate, FrameV2_A11_WideEdit, FrameV2_A12_UltraWide,
});
