// items-canvas-v3-frames-product.jsx
// v3 product frames (A01–A08) + new wide-screen frames (A09–A12).
// All use shell.v3 with the capped editor canvas.

// ───────── Cover · v3 ─────────
const FrameV3_Cover = () => (
  <div className="att">
    <div className="cover" style={{ width: '100%', overflow: 'auto' }}>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--accent-soft-fg)', background: 'var(--accent-soft)', padding: '3px 10px', borderRadius: 999, fontWeight: 600, letterSpacing: '0.05em', marginBottom: 14 }}>ATTENDOOR · SETTINGS · ITEMS · v3 · CAPPED EDITOR</div>
      <h2>Items workspace · capped-editor refinement</h2>
      <p className="lead">v3 inverts where the cap lives. The <b>editor panel itself</b> is the constrained object (~680–760px). The list canvas absorbs remaining horizontal space. Form fields fill the editor panel naturally — no separate narrow content column.</p>

      <div className="summary">
        <b>Layout contract.</b> The editor canvas is a real bounded panel — <code>minmax(680px, 760px)</code> — not a wide container with a narrow form floating inside. The list canvas is <code>minmax(420px, 1fr)</code> and is the responsive column. At 2560px the extra width goes to the list. There is no inner-content max-width, no helper column, no fake summary panel.
      </div>

      <div className="diag-row">
        <div className="diag">
          <div className="lbl">A02 · LIST ONLY · 1440</div>
          <div className="ttl">Sidebar | Items list (full)</div>
          <div className="stack">
            <div className="box sb">Sidebar</div>
            <div className="box list">List · wide grid</div>
          </div>
        </div>
        <div className="diag">
          <div className="lbl">A03 / A04 · SPLIT · 1440</div>
          <div className="ttl">Sidebar | List | Editor (760)</div>
          <div className="stack">
            <div className="box sb">Sidebar</div>
            <div className="box list" style={{ flex: '1 1 auto' }}>List · compact</div>
            <div className="box d" style={{ flex: '0 0 200px' }}>Editor 680–760</div>
          </div>
        </div>
        <div className="diag">
          <div className="lbl">A12 · 2560 SPLIT</div>
          <div className="ttl">List absorbs · editor stays 760</div>
          <div className="stack">
            <div className="box sb">Sidebar</div>
            <div className="box list" style={{ flex: '3 1 auto' }}>List grows</div>
            <div className="box d" style={{ flex: '0 0 160px' }}>Editor 760</div>
          </div>
        </div>
      </div>

      <div style={{ marginTop: 28, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        {[
          ['Editor panel is the cap', 'minmax(680, 760). Not a wide container; not a workspace cap.'],
          ['List canvas grows', 'minmax(420, 1fr). At 1920 and 2560 the extra width goes here.'],
          ['Form fills the panel', 'No inner-content max-width. Inputs and rule cards stretch to the panel edges with --item-editor-padding (24px) gutters.'],
          ['No fake helper column', 'Two columns total in split mode — list and editor. Nothing else is added.'],
        ].map(([t, d]) => (
          <div key={t} style={{ background: '#fff', border: '1px solid var(--border-2)', borderRadius: 10, padding: '14px 16px' }}>
            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>{t}</div>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{d}</div>
          </div>
        ))}
      </div>

      <h4 style={{ margin: '28px 0 10px', fontSize: 14, fontWeight: 600 }}>Design tokens · v3</h4>
      <pre style={{ background: 'var(--panel-bg-3)', border: '1px solid var(--border-2)', borderRadius: 8, padding: 16, fontFamily: 'var(--font-mono)', fontSize: 11.5, lineHeight: 1.6, color: 'var(--text-primary)', maxWidth: 760 }}>{`--sidebar-width:                260px;
--workspace-gap:                16px;
--items-list-min-width:         420px;
--items-list-wide-breakpoint:   720px;
--item-editor-min-width:        680px;
--item-editor-max-width:        760px;
--item-editor-preferred-width:  760px;
--item-editor-padding:          24px;
/* removed in v3:                   */
/*   --item-editor-content-max-width — no separate inner cap */`}</pre>
    </div>
  </div>
);

// ───────── A01 · Desktop · Items empty list ─────────
const FrameV3_A01_EmptyList = () => (
  <div className="att">
    <div className="shell v3" data-mode="list">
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

// ───────── A02 · Desktop · Items list populated (wide grid) ─────────
const FrameV3_A02_List = () => (
  <div className="att">
    <div className="shell v3" data-mode="list">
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

// ───────── A03 · Desktop · Create new item · split ─────────
const FrameV3_A03_Create = () => {
  const draft = { id: 'new', name: '', glyph: 'wristband', color: '#5E6AD2', cat: '', desc: '', assign: 'attendees', dateScope: 'all', limit: 'none', total: 0, gl: 'all', glIds: [], status: 'draft', dates: ['d1','d2','d3'], perDate: {} };
  return (
    <div className="att">
      <div className="shell v3" data-mode="create">
        <EventSidebar/>
        <div className="main">
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Settings' }, { label: 'Items', active: true }]} count={8}/>
            <ItemsListPanelV2 display="compact" variant="FlexibleWithEditor"
              activeTab="active" counts={{ active: 8, archived: 1, all: 9 }}
              items={ITEMS_DATA.filter(i => i.status === 'active').slice(0, 7)}/>
          </section>
          <ItemEditorPanelV3 it={draft} isNew tab="details" variant="CappedCreate"/>
        </div>
      </div>
    </div>
  );
};

// ───────── A04 · Desktop · Edit · Details ─────────
const FrameV3_A04_Edit = () => {
  const selected = byItemId('vip');
  return (
    <div className="att">
      <div className="shell v3" data-mode="edit">
        <EventSidebar/>
        <div className="main">
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Settings' }, { label: 'Items', active: true }]} count={8}/>
            <ItemsListPanelV2 display="compact" variant="FlexibleWithEditor"
              activeTab="active" counts={{ active: 8, archived: 1, all: 9 }}
              selected={selected.id}
              items={ITEMS_DATA.filter(i => i.status === 'active')}/>
          </section>
          <ItemEditorPanelV3 it={selected} tab="details" variant="CappedEdit"/>
        </div>
      </div>
    </div>
  );
};

// ───────── A05 · Desktop · Edit · Rules ─────────
const FrameV3_A05_Rules = () => {
  const selected = byItemId('meal');
  return (
    <div className="att">
      <div className="shell v3" data-mode="edit">
        <EventSidebar/>
        <div className="main">
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Settings' }, { label: 'Items', active: true }]} count={8}/>
            <ItemsListPanelV2 display="compact" variant="FlexibleWithEditor"
              activeTab="active" counts={{ active: 8, archived: 1, all: 9 }}
              selected={selected.id}
              items={ITEMS_DATA.filter(i => i.status === 'active')}/>
          </section>
          <ItemEditorPanelV3 it={selected} tab="rules" variant="CappedRules"/>
        </div>
      </div>
    </div>
  );
};

// ───────── A06 · Desktop · Archived ─────────
const FrameV3_A06_Archived = () => {
  const arch = byItemId('earlybird');
  return (
    <div className="att">
      <div className="shell v3" data-mode="edit">
        <EventSidebar/>
        <div className="main">
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Settings' }, { label: 'Items', active: true }]} count={1}/>
            <ItemsListPanelV2 display="compact" variant="Archived"
              activeTab="archived" counts={{ active: 8, archived: 1, all: 9 }}
              selected={arch.id}
              items={ITEMS_DATA.filter(i => i.status === 'archived')}/>
          </section>
          <ItemEditorPanelV3 it={arch} isArchived tab="details" variant="CappedEdit"/>
        </div>
      </div>
    </div>
  );
};

// ───────── A07 · Desktop · Validation ─────────
const FrameV3_A07_Validation = () => {
  const errItem = { id: 'new', name: '', glyph: 'parking', color: '#5E6AD2', cat: 'vehicle', desc: '', assign: 'attendees', dateScope: 'selected', limit: 'total', total: -10, gl: 'all', glIds: [], status: 'draft', dates: [], perDate: {} };
  return (
    <div className="att">
      <div className="shell v3" data-mode="create">
        <EventSidebar/>
        <div className="main">
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Settings' }, { label: 'Items', active: true }]} count={8}/>
            <ItemsListPanelV2 display="compact" variant="FlexibleWithEditor"
              activeTab="active" counts={{ active: 8, archived: 1, all: 9 }}
              items={ITEMS_DATA.filter(i => i.status === 'active').slice(0, 6)}/>
          </section>
          <section className="panel item-editor-panel v3">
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
const FrameV3_A08_Unsaved = () => {
  const it = { ...byItemId('vip'), name: 'VIP credential — silver tier' };
  return (
    <div className="att">
      <div className="shell v3" data-mode="edit">
        <EventSidebar/>
        <div className="main">
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Settings' }, { label: 'Items', active: true }]} count={8}/>
            <ItemsListPanelV2 display="compact" variant="FlexibleWithEditor"
              activeTab="active" counts={{ active: 8, archived: 1, all: 9 }}
              selected="vip"
              items={ITEMS_DATA.filter(x => x.status === 'active')}/>
          </section>
          <section className="panel item-editor-panel v3">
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

// ───────── A09 · Wide desktop · List only · 1920 ─────────
const FrameV3_A09_WideList = () => (
  <div className="att">
    <div className="shell v3" data-mode="list">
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

// ───────── A10 · Wide desktop · Create · 1920 ─────────
const FrameV3_A10_WideCreate = () => {
  const draft = { id: 'new', name: 'Backstage radio', glyph: 'radio', color: '#475567', cat: 'operational', desc: 'Crew/security tracked radio (resource-only).', assign: 'operational', dateScope: 'all', limit: 'total', total: 24, gl: 'all', glIds: [], status: 'draft', dates: ['d1','d2','d3'], perDate: {} };
  return (
    <div className="att">
      <div className="shell v3" data-mode="create">
        <EventSidebar/>
        <div className="main">
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Settings' }, { label: 'Items', active: true }]} count={8}/>
            <ItemsListPanelV2 display="compact" variant="FlexibleWithEditor"
              activeTab="active" counts={{ active: 8, archived: 1, all: 9 }}
              items={ITEMS_DATA.filter(i => i.status === 'active')}/>
          </section>
          <ItemEditorPanelV3 it={draft} isNew isDirty tab="details" variant="CappedCreate"/>
        </div>
      </div>
    </div>
  );
};

// ───────── A11 · Wide desktop · Edit · 1920 ─────────
const FrameV3_A11_WideEdit = () => {
  const selected = byItemId('vip');
  return (
    <div className="att">
      <div className="shell v3" data-mode="edit">
        <EventSidebar/>
        <div className="main">
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Settings' }, { label: 'Items', active: true }]} count={8}/>
            <ItemsListPanelV2 display="compact" variant="FlexibleWithEditor"
              activeTab="active" counts={{ active: 8, archived: 1, all: 9 }}
              selected={selected.id}
              items={ITEMS_DATA.filter(i => i.status === 'active')}/>
          </section>
          <ItemEditorPanelV3 it={selected} tab="details" variant="CappedEdit"/>
        </div>
      </div>
    </div>
  );
};

// ───────── A12 · Ultra-wide · Edit · 2560 ─────────
const FrameV3_A12_UltraWide = () => {
  const selected = byItemId('parking');
  return (
    <div className="att">
      <div className="shell v3" data-mode="edit">
        <EventSidebar/>
        <div className="main">
          <section className="panel">
            <PanelTopbar crumbs={[{ label: 'Settings' }, { label: 'Items', active: true }]} count={8}/>
            <ItemsListPanelV2 display="wide" variant="FlexibleWithEditor"
              activeTab="active" counts={{ active: 8, archived: 1, all: 9 }}
              selected={selected.id}
              items={ITEMS_DATA.filter(i => i.status === 'active')}/>
          </section>
          <ItemEditorPanelV3 it={selected} tab="rules" variant="CappedRules"/>
        </div>
      </div>
    </div>
  );
};

Object.assign(window, {
  FrameV3_Cover,
  FrameV3_A01_EmptyList, FrameV3_A02_List, FrameV3_A03_Create, FrameV3_A04_Edit,
  FrameV3_A05_Rules, FrameV3_A06_Archived, FrameV3_A07_Validation, FrameV3_A08_Unsaved,
  FrameV3_A09_WideList, FrameV3_A10_WideCreate, FrameV3_A11_WideEdit, FrameV3_A12_UltraWide,
});
