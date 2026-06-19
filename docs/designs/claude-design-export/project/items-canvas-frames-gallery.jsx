// items-canvas-frames-gallery.jsx
// Sections 4 + 5: Component inventory + Storybook-style variant frames (C01–C24).

// ───────── Section 4 · Inventory ─────────
const InvCard = ({ name, purpose, variants, states, where, responsive, kbd, children }) => (
  <div className="inv-card">
    <div className="h">
      <span className="nm">{name}</span>
      <div className="grow"/>
      <span className="tag">items</span>
    </div>
    <p className="purpose">{purpose}</p>
    <div className="preview">{children}</div>
    <dl className="kv">
      <dt>Variants</dt><dd>{variants}</dd>
      <dt>States</dt><dd>{states}</dd>
      <dt>Where</dt><dd>{where}</dd>
      <dt>Responsive</dt><dd>{responsive}</dd>
      <dt>Keyboard</dt><dd>{kbd}</dd>
    </dl>
  </div>
);

const FrameItemsInventory = () => {
  const sample = ITEMS_DATA[0];
  return (
    <div className="att">
      <div className="gallery-frame">
        <p className="ttl">Section 4 · Items component inventory</p>
        <h3>Items-specific components</h3>
        <p className="lead">Only components specific to the Items settings area. Generic shell — AppShell, EventSidebar, FloatingPanel, PanelTopbar — belongs to the broader design system and is not exported here.</p>

        <div className="inv-grid">
          <InvCard name="ItemsSettingsPage" purpose="Root page composition: topbar, page head with usage chip and primary CTA, plus the search / tabs / list area."
            variants="WithItems · Empty · Loading" states="—" where="/settings/items"
            responsive="Desktop list-only fills width. Tablet keeps page head; mobile drops the usage chip."
            kbd="Cmd/Ctrl+N triggers New item">
            <div style={{ display:'flex', flexDirection:'column', gap:6, width:'100%' }}>
              <div style={{ fontSize:13, fontWeight:600 }}>Items</div>
              <div style={{ fontSize:11, color:'var(--text-muted)' }}>Manage event resources & rules.</div>
            </div>
          </InvCard>

          <InvCard name="ItemsWorkspaceLayout" purpose="Switches between list-only (single panel) and split workspace (list + editor) depending on selection."
            variants="ListOnly · CreateMode · EditMode · MobileList · MobileEditor"
            states="select · deselect" where="Items page"
            responsive="Desktop split is 420 + 1fr. Tablet & mobile drop to one panel at a time."
            kbd="Esc clears selection / closes editor on mobile">
            <div style={{ display:'flex', gap:6, width:'100%' }}>
              <div style={{ flex:'0 0 60px', height:54, background:'var(--panel-bg)', border:'1px solid var(--border-2)', borderRadius:6 }}/>
              <div style={{ flex:1, height:54, background:'var(--panel-bg)', border:'1px solid var(--border-2)', borderRadius:6 }}/>
            </div>
          </InvCard>

          <InvCard name="ItemsListPanel" purpose="Floating panel that holds the search, tab filter, and item rows."
            variants="Empty · WithItems · Searching · Archived · Loading"
            states="—" where="Both list-only and split layouts"
            responsive="Width is fluid in list-only; locked to 420px in split."
            kbd="↑/↓ moves through rows, Enter selects">
            <ItemRow it={sample}/>
          </InvCard>

          <InvCard name="ItemsListHeader" purpose="The top strip of the list panel — title, total counts, optional New item CTA."
            variants="Default · WithCount · WithCreateAction · CompactMobile"
            states="—" where="Top of ItemsListPanel"
            responsive="Mobile collapses subtitle, keeps CTA"
            kbd="Tab moves through actions">
            <ItemsListHeader withCreate/>
          </InvCard>

          <InvCard name="ItemsSearchAndTabs" purpose="Search input plus segmented Active / Archived / All tab filter."
            variants="ActiveTab · ArchivedTab · AllTab · SearchFocused · SearchWithQuery · Mobile"
            states="focused · hover · open" where="Below list header"
            responsive="Mobile stacks search above tabs, full-width"
            kbd="/ focuses search · ←/→ moves tabs">
            <ItemsSearchAndTabs activeTab="active"/>
          </InvCard>

          <InvCard name="ItemsEmptyState" purpose="Calm fallback when the list has nothing to show."
            variants="NoItemsYet · NoSearchResults · NoArchivedItems · NoActiveItems"
            states="—" where="Inside list panel body"
            responsive="Same content; padding reduces on mobile" kbd="—">
            <div style={{ width:'100%', padding: '8px 0' }}><ItemsEmptyState variant="NoSearchResults"/></div>
          </InvCard>

          <InvCard name="ItemRow" purpose="Compact row showing icon, name, category, assignment summary, limit summary, and status."
            variants="Default · Hover · Focused · Selected · Active · Archived · Draft · WithRules · WithLimits · Mobile"
            states="hover · focus · selected" where="ItemsListPanel"
            responsive="Mobile stacks status under name; drag handle hides"
            kbd="Enter selects, Space toggles, → opens editor">
            <ItemRow it={sample} selected/>
          </InvCard>

          <InvCard name="ItemStatusBadge" purpose="Inline status pill for list rows and editor header."
            variants="Active · Archived · Draft · Disabled · Operational · Access · Hidden"
            states="—" where="ItemRow · ItemEditorHeader · ItemArchiveState"
            responsive="No change" kbd="—">
            <ItemStatusBadge status="active"/>
            <ItemStatusBadge status="archived"/>
            <ItemStatusBadge status="draft"/>
            <ItemStatusBadge status="operational"/>
          </InvCard>

          <InvCard name="ItemCategoryBadge" purpose="Color-coded category tag (Access, Operational, Credential, Vehicle, F&B, Merch, Custom)."
            variants="Access · Operational · Credential · Vehicle · FoodAndBeverage · Merch · Custom"
            states="—" where="Row meta · Header sub · Detail form"
            responsive="No change" kbd="—">
            <ItemCategoryBadge category="access"/>
            <ItemCategoryBadge category="credential"/>
            <ItemCategoryBadge category="food"/>
            <ItemCategoryBadge category="vehicle"/>
          </InvCard>

          <InvCard name="ItemIconPreview" purpose="The colored icon tile for an item. Background tint derives from item color."
            variants="Credential · Parking · Meal · Wristband · Key · Shirt · Clipboard · Custom"
            states="—" where="Row · Header · Picker"
            responsive="Mobile uses lg variant in row" kbd="—">
            <ItemIconPreview glyph="wristband" color="#8B5CF6"/>
            <ItemIconPreview glyph="parking"   color="#1E5C7E"/>
            <ItemIconPreview glyph="meal"      color="#B86E00"/>
            <ItemIconPreview glyph="key"       color="#475567"/>
          </InvCard>

          <InvCard name="ItemColorPicker" purpose="Inline row of color swatches for picking the item’s color."
            variants="Default · SelectedColor · KeyboardFocused · Disabled · Error · MobileGrid"
            states="hover · focus · selected · disabled"
            where="Details form" responsive="Mobile becomes 36px swatch grid"
            kbd="←/→ moves, Enter selects">
            <div className="it-colorpick" style={{ gap: 8 }}>
              {ITEM_COLORS.slice(0,6).map((c,i) => <ItemColorSwatch key={c} color={c} selected={i===1}/>)}
            </div>
          </InvCard>

          <InvCard name="ItemIconPicker" purpose="Row of icon tiles plus a More button to reveal the full catalog."
            variants="Default · SelectedIcon · KeyboardFocused · Disabled · MoreIcons · MobileGrid"
            states="hover · focus · selected" where="Details form"
            responsive="Mobile becomes 44px grid for touch"
            kbd="←/→ moves, Enter selects, M opens More">
            <div className="it-iconpick">
              <button className="it-icon-sw"><II.parking/></button>
              <button className="it-icon-sw selected"><II.wristband/></button>
              <button className="it-icon-sw"><II.meal/></button>
              <button className="it-icon-more">More…</button>
            </div>
          </InvCard>

          <InvCard name="ItemEditorPanel" purpose="Floating panel that hosts the editor: header, tabs, scrollable body, sticky action bar."
            variants="CreateEmpty · CreateValid · EditExisting · EditUnsaved · ReadOnly · Archived · Loading · MobileFullScreen"
            states="dirty · pristine · saving" where="Split layout · Mobile sheet"
            responsive="Mobile becomes a full-screen view with back action"
            kbd="Esc cancels · Cmd/Ctrl+S saves">
            <div style={{ width:'100%', display:'flex', flexDirection:'column', gap: 4 }}>
              <div style={{ fontSize:12, fontWeight:600 }}>VIP credential</div>
              <div style={{ fontSize:10.5, color:'var(--text-muted)' }}>Credential · Attendees · All dates · Unlimited</div>
            </div>
          </InvCard>

          <InvCard name="ItemEditorHeader" purpose="Editor header with icon, name, status, category, and quick-summary line."
            variants="NewItem · ExistingItem · UnsavedChanges · ArchivedItem · Mobile"
            states="dirty · archived" where="Top of ItemEditorPanel"
            responsive="Mobile uses smaller icon, hides summary line"
            kbd="—">
            <ItemEditorHeader it={sample}/>
          </InvCard>

          <InvCard name="ItemEditorTabs" purpose="Two-tab strip: Details, Rules. Validation dots flag tabs with errors."
            variants="DetailsActive · RulesActive · WithValidationDot · Mobile"
            states="active · hover · focus" where="Below editor header"
            responsive="Mobile gets bigger touch targets"
            kbd="←/→ moves between tabs">
            <ItemEditorTabs active="rules" rulesHasError/>
          </InvCard>

          <InvCard name="ItemDetailsForm" purpose="Name, category, color, icon, description. Validation lives on Name."
            variants="Empty · Complete · WithErrors · Unsaved · ReadOnly · MobileStacked"
            states="focused · errored · saved" where="Details tab"
            responsive="Form grid collapses to single column"
            kbd="Tab-order: Name → Category → Color → Icon → Desc">
            <div style={{ width:'100%' }}>
              <div style={{ fontSize:11, color:'var(--text-muted)' }}>NAME</div>
              <div className="it-input" style={{ display:'inline-flex', alignItems:'center', padding:'0 10px', height: 28 }}>VIP credential</div>
            </div>
          </InvCard>

          <InvCard name="ItemRulesForm" purpose="Composition of all rule sections: assignment, availability, limits, guestlists, visibility."
            variants="Default · WithLimits · WithDateRules · WithAssignmentRules · WithVisibilityRules · WithErrors · MobileStacked"
            states="—" where="Rules tab"
            responsive="Each sub-section collapses controls onto one column"
            kbd="—">
            <div style={{ width:'100%', display:'flex', flexDirection:'column', gap:4 }}>
              <div style={{ fontSize:11, fontWeight:500 }}>Assignment</div>
              <div style={{ fontSize:11, color:'var(--text-muted)' }}>Availability · Limits · Guestlists</div>
            </div>
          </InvCard>

          <InvCard name="ItemLimitsSection" purpose="Capacity controls: unlimited, total, or per-date table."
            variants="NoLimit · LimitedQuantity · PerAttendeeLimit · SoldOutOrMaxed · Error"
            states="error · sold-out" where="Inside ItemRulesForm"
            responsive="Per-date table stacks rows on mobile"
            kbd="Tab moves between number inputs">
            <div className="it-seg-lg" style={{ alignSelf:'center' }}>
              <button>Unlimited</button>
              <button className="on">Total</button>
              <button>Per-date</button>
            </div>
          </InvCard>

          <InvCard name="ItemAvailabilitySection" purpose="When the item is available: all dates / specific dates / single day / range."
            variants="AllDates · SpecificDates · EventDayOnly · DateRange · Error"
            states="error" where="Inside ItemRulesForm"
            responsive="Date chips grow to 36px touch targets"
            kbd="Space toggles a chip">
            <div className="it-date-chips" style={{ marginTop: 0 }}>
              <span className="it-date-chip on"><span className="ck"><II.check/></span><span className="dow">FRI</span>21 Jun</span>
              <span className="it-date-chip"><span className="ck"/><span className="dow">SAT</span>22 Jun</span>
            </div>
          </InvCard>

          <InvCard name="ItemAssignmentRulesSection" purpose="Who/what this item attaches to: attendees, partner orders, operational."
            variants="Anyone · SpecificGuestlists · SpecificAttendeeTypes · RequiresApproval · HiddenFromPublicForm · Error"
            states="—" where="Inside ItemRulesForm"
            responsive="Card spacing tightens on mobile"
            kbd="Space toggles each row">
            <div style={{ width:'100%' }}>
              <div className="it-ck-row on" style={{ padding: 6 }}>
                <span className="box"><II.check/></span>
                <div className="body"><div className="lab" style={{ fontSize: 11 }}>Attendees</div></div>
              </div>
            </div>
          </InvCard>

          <InvCard name="ItemVisibilitySection" purpose="Where the item appears: staff only, attendees, check-in only, assignment only, hidden."
            variants="VisibleToStaff · VisibleToAttendees · CheckInOnly · AssignmentOnly · Hidden"
            states="—" where="Optional section in ItemRulesForm"
            responsive="Radio cards stack" kbd="↑/↓ navigates options">
            <div style={{ width:'100%', display:'flex', flexDirection:'column', gap: 4 }}>
              <div className="it-vis-opt on" style={{ padding: 6 }}>
                <span className="radio"/>
                <div className="body"><div className="lab" style={{ fontSize: 11 }}>Staff only</div></div>
              </div>
            </div>
          </InvCard>

          <InvCard name="ItemActionBar" purpose="Sticky footer with Cancel, primary action, optional Archive/Restore."
            variants="CreateDisabled · CreateEnabled · SaveDisabled · SaveEnabled · UnsavedChanges · Archived · MobileSticky"
            states="dirty · disabled · saving" where="Bottom of ItemEditorPanel"
            responsive="Mobile sticks to viewport, primary fills width"
            kbd="Cmd+S = primary · Esc = cancel">
            <div style={{ width:'100%', display:'flex', alignItems:'center', gap: 6 }}>
              <span style={{ color:'var(--text-muted)', fontSize:11 }}>Unsaved changes</span>
              <span style={{ marginLeft:'auto' }}/>
              <button className="btn ghost sm">Cancel</button>
              <button className="btn primary sm">Save</button>
            </div>
          </InvCard>

          <InvCard name="ItemMoreActionsMenu" purpose="Overflow popover with Edit / Duplicate / Archive / Restore / Delete."
            variants="Default · EditActions · ArchiveAction · RestoreAction · DeleteAction · DisabledActions"
            states="open · keyboard-nav" where="Editor header · Row actions"
            responsive="Mobile uses bottom sheet"
            kbd="↑/↓ navigates · Enter activates · Esc closes">
            <div className="it-menu" style={{ minWidth: 0 }}>
              <span className="it-mi"><span className="ic"><II.edit/></span>Edit details</span>
              <span className="it-mi danger"><span className="ic"><II.archive/></span>Archive</span>
            </div>
          </InvCard>

          <InvCard name="ItemArchiveState" purpose="Inline banner shown on archived items, with restore CTA."
            variants="Default · WithReason · WithDate"
            states="—" where="Top of editor body when item.status === archived"
            responsive="Restore button drops below text on mobile"
            kbd="Restore is tabbable">
            <ItemArchiveState it={byItemId('earlybird')}/>
          </InvCard>

          <InvCard name="ItemValidationMessage" purpose="Field-level inline error / warning / success message."
            variants="Required · InvalidLimit · InvalidDateRange · DuplicateName · Warning · Success"
            states="—" where="Below form fields"
            responsive="No change" kbd="aria-live=polite">
            <div style={{ display:'flex', flexDirection:'column', gap: 4 }}>
              <ItemValidationMessage variant="Required">Name is required</ItemValidationMessage>
              <ItemValidationMessage variant="DuplicateName" tone="warning">Name already exists on another item</ItemValidationMessage>
            </div>
          </InvCard>

          <InvCard name="ItemsSkeletonState" purpose="Pulsing placeholders for list, editor, and rules body while loading."
            variants="ListLoading · EditorLoading · RulesLoading · MobileLoading"
            states="—" where="Wherever data is in flight"
            responsive="Skeleton heights match real component heights"
            kbd="—">
            <div style={{ width:'100%' }}>
              <ItemsSkeletonList rows={2}/>
            </div>
          </InvCard>
        </div>
      </div>
    </div>
  );
};

// ───────── Section 5 · Variant frames (C01–C24) ─────────
const GFrame = ({ label, sub, children }) => (
  <div className="att">
    <div className="gallery-frame">
      <p className="ttl">{label}</p>
      {sub && <p className="lead" style={{ marginBottom: 18 }}>{sub}</p>}
      {children}
    </div>
  </div>
);

const Gvar = ({ label, stage = 'col', minWidth = 280, children, app, tall, plain }) => (
  <div className="gvar" style={{ flex: app ? '1 1 380px' : '0 0 auto', minWidth }}>
    <div className="label"><span className="dot"/>{label}</div>
    <div className={`stage ${stage} ${app ? 'app' : ''} ${tall ? 'tall' : ''} ${plain ? 'plain' : ''}`}>{children}</div>
  </div>
);

// Mini app stage helper — used inside ItemsWorkspaceLayout variants
const MiniAppStage = ({ split, mobile, children }) => {
  if (mobile) {
    return (
      <div className="att" style={{ width:'100%', height:'100%' }}>
        <div className="m-shell" style={{ borderRadius: 0 }}>{children}</div>
      </div>
    );
  }
  return (
    <div className="att" style={{ width:'100%', height:'100%' }}>
      <div className={`shell ${split ? 'split' : ''}`} style={{ height:'100%' }}>
        <EventSidebar collapsed/>
        <div className="main">{children}</div>
      </div>
    </div>
  );
};

// C01 · ItemsWorkspaceLayout
const FrameC01_WorkspaceLayout = () => (
  <GFrame label="C01 · ItemsWorkspaceLayout" sub="One panel for list, two for create/edit, single screen on mobile.">
    <div className="gallery-row">
      <Gvar label="ListOnly" app tall minWidth={360}>
        <MiniAppStage>
          <section className="panel">
            <PanelTopbar crumbs={[{ label:'Settings' }, { label:'Items', active:true }]}/>
            <ItemsSearchAndTabs activeTab="active"/>
            <div className="panel-body"><div className="it-list">{ITEMS_DATA.filter(i=>i.status==='active').slice(0,4).map(it => <ItemRow key={it.id} it={it}/>)}</div></div>
          </section>
        </MiniAppStage>
      </Gvar>
      <Gvar label="CreateMode" app tall minWidth={520}>
        <MiniAppStage split>
          <section className="panel">
            <PanelTopbar crumbs={[{ label:'Items', active:true }]}/>
            <div className="panel-body" style={{ padding: 8 }}>{ITEMS_DATA.slice(0,3).map(it => <ItemRow key={it.id} it={it}/>)}</div>
          </section>
          <section className="panel">
            <ItemEditorHeader isNew/>
            <ItemEditorTabs active="details"/>
            <div className="panel-body" style={{ padding: 12, fontSize: 11, color:'var(--text-muted)' }}>Form…</div>
            <ItemActionBar variant="CreateDisabled" isNew/>
          </section>
        </MiniAppStage>
      </Gvar>
      <Gvar label="EditMode" app tall minWidth={520}>
        <MiniAppStage split>
          <section className="panel">
            <PanelTopbar crumbs={[{ label:'Items', active:true }]}/>
            <div className="panel-body" style={{ padding: 8 }}>
              <ItemRow it={byItemId('vip')} selected/>
              {ITEMS_DATA.filter(i=>i.status==='active').slice(1,4).map(it => <ItemRow key={it.id} it={it}/>)}
            </div>
          </section>
          <section className="panel">
            <ItemEditorHeader it={byItemId('vip')}/>
            <ItemEditorTabs active="details"/>
            <div className="panel-body" style={{ padding: 12, fontSize: 11, color:'var(--text-muted)' }}>Form…</div>
            <ItemActionBar variant="SaveDisabled"/>
          </section>
        </MiniAppStage>
      </Gvar>
    </div>
    <div className="gallery-row">
      <Gvar label="MobileList" app tall minWidth={240}>
        <MiniAppStage mobile>
          <div className="m-topbar"><div className="ttl">Items</div></div>
          <div className="m-scroll" style={{ padding: 8 }}>
            {ITEMS_DATA.slice(0,3).map(it => <ItemRow key={it.id} it={it} mobile/>)}
          </div>
        </MiniAppStage>
      </Gvar>
      <Gvar label="MobileEditor" app tall minWidth={240}>
        <MiniAppStage mobile>
          <div className="m-topbar"><button className="back"><II.back/></button><div className="ttl">VIP credential</div></div>
          <div className="m-scroll" style={{ padding: 12 }}>
            <ItemEditorTabs active="details"/>
            <div style={{ marginTop: 14, fontSize: 11, color:'var(--text-muted)' }}>Form…</div>
          </div>
          <div className="m-actbar-sticky">
            <button className="btn ghost" style={{ flex: 0, padding:'0 16px' }}>Cancel</button>
            <button className="btn primary">Save</button>
          </div>
        </MiniAppStage>
      </Gvar>
    </div>
  </GFrame>
);

// C02 · ItemsListPanel
const FrameC02_ListPanel = () => (
  <GFrame label="C02 · ItemsListPanel" sub="Container for header, search, tabs, and item rows.">
    <div className="gallery-row">
      <Gvar label="Empty" app minWidth={380}><div className="panel"><ItemsSearchAndTabs activeTab="active"/><ItemsEmptyState variant="NoItemsYet"/></div></Gvar>
      <Gvar label="WithItems" app minWidth={380}><div className="panel"><ItemsSearchAndTabs activeTab="active"/><div className="it-list">{ITEMS_DATA.slice(0,4).map(it => <ItemRow key={it.id} it={it}/>)}</div></div></Gvar>
      <Gvar label="Searching" app minWidth={380}><div className="panel"><ItemsSearchAndTabs activeTab="active" searchValue="vou" searchFocused/><div className="it-list"><ItemRow it={byItemId('meal')}/><ItemRow it={byItemId('catering')}/></div></div></Gvar>
    </div>
    <div className="gallery-row">
      <Gvar label="Archived" app minWidth={380}><div className="panel"><ItemsSearchAndTabs activeTab="archived"/><div className="it-list"><div className="it-arch-h">Archived</div>{ITEMS_DATA.filter(i=>i.status==='archived').map(it => <ItemRow key={it.id} it={it} archived/>)}</div></div></Gvar>
      <Gvar label="Loading" app minWidth={380}><div className="panel"><ItemsSearchAndTabs activeTab="active"/><ItemsSkeletonList rows={5}/></div></Gvar>
    </div>
  </GFrame>
);

// C03 · ItemsListHeader
const FrameC03_ListHeader = () => (
  <GFrame label="C03 · ItemsListHeader">
    <div className="gallery-row col">
      <Gvar label="Default" plain><ItemsListHeader/></Gvar>
      <Gvar label="WithCount" plain><ItemsListHeader count={12} archivedCount={3}/></Gvar>
      <Gvar label="WithCreateAction" plain><ItemsListHeader withCreate/></Gvar>
      <Gvar label="CompactMobile" plain minWidth={260}><div style={{ width:'100%', maxWidth:340 }}><ItemsListHeader variant="CompactMobile" withCreate/></div></Gvar>
    </div>
  </GFrame>
);

// C04 · ItemsSearchAndTabs
const FrameC04_SearchAndTabs = () => (
  <GFrame label="C04 · ItemsSearchAndTabs">
    <div className="gallery-row col">
      <Gvar label="ActiveTab" plain><ItemsSearchAndTabs activeTab="active"/></Gvar>
      <Gvar label="ArchivedTab" plain><ItemsSearchAndTabs activeTab="archived"/></Gvar>
      <Gvar label="AllTab" plain><ItemsSearchAndTabs activeTab="all"/></Gvar>
      <Gvar label="SearchFocused" plain><ItemsSearchAndTabs activeTab="active" searchFocused/></Gvar>
      <Gvar label="SearchWithQuery" plain><ItemsSearchAndTabs activeTab="active" searchValue="meal voucher"/></Gvar>
      <Gvar label="Mobile" plain minWidth={300}><div style={{ width: 340 }}><ItemsSearchAndTabs activeTab="active" mobile/></div></Gvar>
    </div>
  </GFrame>
);

// C05 · ItemsEmptyState
const FrameC05_Empty = () => (
  <GFrame label="C05 · ItemsEmptyState">
    <div className="gallery-row">
      <Gvar label="NoItemsYet"><ItemsEmptyState variant="NoItemsYet"/></Gvar>
      <Gvar label="NoSearchResults"><ItemsEmptyState variant="NoSearchResults"/></Gvar>
      <Gvar label="NoArchivedItems"><ItemsEmptyState variant="NoArchivedItems"/></Gvar>
      <Gvar label="NoActiveItems"><ItemsEmptyState variant="NoActiveItems"/></Gvar>
    </div>
  </GFrame>
);

// C06 · ItemRow
const FrameC06_Row = () => {
  const it = byItemId('vip');
  const itLim = byItemId('parking');
  const itRules = byItemId('artist');
  return (
    <GFrame label="C06 · ItemRow">
      <div className="gallery-row col">
        <Gvar label="Default" plain><ItemRow it={it}/></Gvar>
        <Gvar label="Hover" plain><ItemRow it={it} hover/></Gvar>
        <Gvar label="Focused" plain><ItemRow it={it} focused/></Gvar>
        <Gvar label="Selected" plain><ItemRow it={it} selected/></Gvar>
        <Gvar label="Active (default = selected variant)" plain><ItemRow it={it} selected variant="Active"/></Gvar>
        <Gvar label="Archived" plain><ItemRow it={byItemId('earlybird')} archived/></Gvar>
        <Gvar label="Draft" plain><ItemRow it={{ ...it, status:'draft', name: 'Untitled item' }} draft/></Gvar>
        <Gvar label="WithRules (targeted)" plain><ItemRow it={itRules} withRules/></Gvar>
        <Gvar label="WithLimits" plain><ItemRow it={itLim} withLimits/></Gvar>
        <Gvar label="Mobile" plain minWidth={280}><div style={{ width: 340 }}><ItemRow it={it} mobile/></div></Gvar>
      </div>
    </GFrame>
  );
};

// C07 · ItemStatusBadge
const FrameC07_StatusBadge = () => (
  <GFrame label="C07 · ItemStatusBadge">
    <div className="gallery-row">
      {['active','archived','draft','disabled','operational','access','hidden'].map(s => (
        <Gvar key={s} label={s}><ItemStatusBadge status={s}/></Gvar>
      ))}
    </div>
  </GFrame>
);

// C08 · ItemCategoryBadge
const FrameC08_CategoryBadge = () => (
  <GFrame label="C08 · ItemCategoryBadge">
    <div className="gallery-row">
      {['access','operational','credential','vehicle','food','merch','custom'].map(c => (
        <Gvar key={c} label={c}><ItemCategoryBadge category={c}/></Gvar>
      ))}
    </div>
  </GFrame>
);

// C09 · ItemIconPreview
const FrameC09_IconPreview = () => (
  <GFrame label="C09 · ItemIconPreview">
    <div className="gallery-row">
      <Gvar label="Credential"><ItemIconPreview glyph="wristband" color="#8B5CF6"/></Gvar>
      <Gvar label="Parking"><ItemIconPreview glyph="parking" color="#1E5C7E"/></Gvar>
      <Gvar label="Meal"><ItemIconPreview glyph="meal" color="#B86E00"/></Gvar>
      <Gvar label="Wristband"><ItemIconPreview glyph="wristband" color="#9C2B49"/></Gvar>
      <Gvar label="Key"><ItemIconPreview glyph="key" color="#475567"/></Gvar>
      <Gvar label="Shirt"><ItemIconPreview glyph="tshirt" color="#15824B"/></Gvar>
      <Gvar label="Clipboard"><ItemIconPreview glyph="clipboard" color="#5347A8"/></Gvar>
      <Gvar label="Custom"><ItemIconPreview glyph="box" color="#5A5A60"/></Gvar>
    </div>
  </GFrame>
);

// C10 · ItemColorPicker
const FrameC10_ColorPicker = () => (
  <GFrame label="C10 · ItemColorPicker">
    <div className="gallery-row col">
      <Gvar label="Default" plain><div className="it-colorpick" style={{ padding: 12 }}>{ITEM_COLORS.slice(0,10).map(c => <ItemColorSwatch key={c} color={c}/>)}</div></Gvar>
      <Gvar label="SelectedColor" plain><div className="it-colorpick" style={{ padding: 12 }}>{ITEM_COLORS.slice(0,10).map((c,i) => <ItemColorSwatch key={c} color={c} selected={i===3}/>)}</div></Gvar>
      <Gvar label="KeyboardFocused" plain><div className="it-colorpick" style={{ padding: 12 }}>{ITEM_COLORS.slice(0,10).map((c,i) => <ItemColorSwatch key={c} color={c} selected={i===3} focused={i===5}/>)}</div></Gvar>
      <Gvar label="Disabled" plain><div className="it-colorpick" style={{ padding: 12 }}>{ITEM_COLORS.slice(0,10).map(c => <ItemColorSwatch key={c} color={c} disabled/>)}</div></Gvar>
      <Gvar label="Error · ring tinted red" plain>
        <div className="it-colorpick" style={{ padding: 12 }}>
          {ITEM_COLORS.slice(0,10).map((c,i) => (
            <span key={c} className={`it-color-sw ${i===2 ? 'selected' : ''}`} style={{ background: c, outlineColor: i===2 ? 'var(--danger)' : 'var(--border-2)' }}>
              {i===2 && <span className="check" style={{ display:'grid' }}><II.check/></span>}
            </span>
          ))}
        </div>
        <div style={{ marginTop: 8 }}><ItemValidationMessage variant="Required">Choose a color</ItemValidationMessage></div>
      </Gvar>
      <Gvar label="MobileGrid" plain minWidth={300}>
        <div className="it-colorpick mobile" style={{ width: 280, padding: 12 }}>{ITEM_COLORS.slice(0,12).map(c => <ItemColorSwatch key={c} color={c}/>)}</div>
      </Gvar>
    </div>
  </GFrame>
);

// C11 · ItemIconPicker
const FrameC11_IconPicker = () => (
  <GFrame label="C11 · ItemIconPicker">
    <div className="gallery-row col">
      <Gvar label="Default" plain>
        <div className="it-iconpick" style={{ padding: 10 }}>
          {ITEM_ICONS.slice(0,8).map(g => <button key={g.key} className="it-icon-sw">{React.createElement(II[g.key])}</button>)}
          <button className="it-icon-more">More…</button>
        </div>
      </Gvar>
      <Gvar label="SelectedIcon" plain>
        <div className="it-iconpick" style={{ padding: 10 }}>
          {ITEM_ICONS.slice(0,8).map((g,i) => <button key={g.key} className={`it-icon-sw ${i===2 ? 'selected' : ''}`}>{React.createElement(II[g.key])}</button>)}
          <button className="it-icon-more">More…</button>
        </div>
      </Gvar>
      <Gvar label="KeyboardFocused" plain>
        <div className="it-iconpick" style={{ padding: 10 }}>
          {ITEM_ICONS.slice(0,8).map((g,i) => <button key={g.key} className={`it-icon-sw ${i===2 ? 'selected' : ''} ${i===4 ? 'focused' : ''}`}>{React.createElement(II[g.key])}</button>)}
        </div>
      </Gvar>
      <Gvar label="Disabled" plain>
        <div className="it-iconpick" style={{ padding: 10 }}>
          {ITEM_ICONS.slice(0,8).map(g => <button key={g.key} className="it-icon-sw disabled">{React.createElement(II[g.key])}</button>)}
        </div>
      </Gvar>
      <Gvar label="MoreIcons (open)" plain>
        <div className="it-iconpick" style={{ padding: 10 }}>
          {ITEM_ICONS.slice(0,12).map(g => <button key={g.key} className="it-icon-sw">{React.createElement(II[g.key])}</button>)}
          <button className="it-icon-sw" style={{ background:'var(--accent-soft)', color:'var(--accent-soft-fg)' }}><II.plus/></button>
        </div>
      </Gvar>
      <Gvar label="MobileGrid" plain minWidth={300}>
        <div className="it-iconpick mobile" style={{ width: 280, padding: 10 }}>
          {ITEM_ICONS.slice(0,9).map(g => <button key={g.key} className="it-icon-sw">{React.createElement(II[g.key])}</button>)}
        </div>
      </Gvar>
    </div>
  </GFrame>
);

// C12 · ItemEditorPanel
const FrameC12_EditorPanel = () => (
  <GFrame label="C12 · ItemEditorPanel">
    <div className="gallery-row">
      <Gvar label="CreateEmpty" app tall minWidth={360}>
        <div className="att" style={{ width:'100%' }}>
          <section className="panel" style={{ width:'100%', height:'100%' }}>
            <ItemEditorHeader isNew/>
            <ItemEditorTabs active="details"/>
            <div className="panel-body"><ItemDetailsForm variant="Empty" it={{ name:'', cat:'', color:'', glyph:'', desc:'' }}/></div>
            <ItemActionBar variant="CreateDisabled" isNew/>
          </section>
        </div>
      </Gvar>
      <Gvar label="CreateValid" app tall minWidth={360}>
        <div className="att" style={{ width:'100%' }}>
          <section className="panel" style={{ width:'100%', height:'100%' }}>
            <ItemEditorHeader it={{ name:'Catering token', glyph:'voucher', color:'#D97706', cat:'food' }} isNew isDirty/>
            <ItemEditorTabs active="details"/>
            <div className="panel-body"><ItemDetailsForm variant="Complete" it={{ name:'Catering token', glyph:'voucher', color:'#D97706', cat:'food', desc:'Crew & artist catering token.' }}/></div>
            <ItemActionBar variant="CreateEnabled" isNew isDirty/>
          </section>
        </div>
      </Gvar>
      <Gvar label="EditExisting" app tall minWidth={360}>
        <div className="att" style={{ width:'100%' }}>
          <section className="panel" style={{ width:'100%', height:'100%' }}>
            <ItemEditorHeader it={byItemId('vip')}/>
            <ItemEditorTabs active="details"/>
            <div className="panel-body"><ItemDetailsForm variant="Complete" it={byItemId('vip')}/></div>
            <ItemActionBar variant="SaveDisabled"/>
          </section>
        </div>
      </Gvar>
    </div>
    <div className="gallery-row">
      <Gvar label="EditUnsaved" app tall minWidth={360}>
        <div className="att" style={{ width:'100%' }}>
          <section className="panel" style={{ width:'100%', height:'100%' }}>
            <ItemEditorHeader it={{ ...byItemId('vip'), name:'VIP credential — silver tier' }} isDirty/>
            <ItemEditorTabs active="details"/>
            <div className="panel-body"><ItemDetailsForm variant="Unsaved" it={{ ...byItemId('vip'), name:'VIP credential — silver tier' }}/></div>
            <ItemActionBar variant="UnsavedChanges" isDirty/>
          </section>
        </div>
      </Gvar>
      <Gvar label="ReadOnly" app tall minWidth={360}>
        <div className="att" style={{ width:'100%' }}>
          <section className="panel" style={{ width:'100%', height:'100%' }}>
            <ItemEditorHeader it={byItemId('radio')}/>
            <ItemEditorTabs active="details"/>
            <div className="panel-body"><ItemDetailsForm variant="ReadOnly" it={byItemId('radio')}/></div>
            <ItemActionBar variant="SaveDisabled"/>
          </section>
        </div>
      </Gvar>
      <Gvar label="Archived" app tall minWidth={360}>
        <div className="att" style={{ width:'100%' }}>
          <section className="panel" style={{ width:'100%', height:'100%' }}>
            <ItemEditorHeader it={byItemId('earlybird')} isArchived/>
            <ItemEditorTabs active="details"/>
            <div className="panel-body"><div style={{ padding: '12px 16px' }}><ItemArchiveState it={byItemId('earlybird')}/></div><ItemDetailsForm variant="ReadOnly" it={byItemId('earlybird')}/></div>
            <ItemActionBar variant="Archived" isArchived/>
          </section>
        </div>
      </Gvar>
    </div>
    <div className="gallery-row">
      <Gvar label="Loading" app tall minWidth={360}>
        <div className="att" style={{ width:'100%' }}>
          <section className="panel" style={{ width:'100%', height:'100%' }}>
            <div className="it-edit-head"><span className="it-sk" style={{ width: 36, height: 36, borderRadius: 8 }}/><div style={{ flex: 1 }}><div className="it-sk" style={{ width: '40%', height: 14, marginBottom: 8 }}/><div className="it-sk" style={{ width: '70%', height: 10 }}/></div></div>
            <ItemEditorTabs active="details"/>
            <div className="panel-body" style={{ padding: 16 }}>
              {[80,60,70,50,90].map((w,i) => <div key={i} className="it-sk" style={{ width: w+'%', height: 32, marginBottom: 10, borderRadius: 6 }}/>)}
            </div>
            <ItemActionBar variant="SaveDisabled"/>
          </section>
        </div>
      </Gvar>
      <Gvar label="MobileFullScreen" app tall minWidth={240}>
        <MiniAppStage mobile>
          <div className="m-topbar"><button className="back"><II.back/></button><div className="ttl">{byItemId('vip').name}</div></div>
          <div className="m-scroll" style={{ padding: 0 }}>
            <ItemEditorTabs active="details"/>
            <ItemDetailsForm variant="Complete" it={byItemId('vip')} mobile/>
          </div>
          <div className="m-actbar-sticky">
            <button className="btn ghost" style={{ flex: 0, padding:'0 16px' }}>Cancel</button>
            <button className="btn primary">Save</button>
          </div>
        </MiniAppStage>
      </Gvar>
    </div>
  </GFrame>
);

// C13 · ItemEditorHeader
const FrameC13_EditorHeader = () => (
  <GFrame label="C13 · ItemEditorHeader">
    <div className="gallery-row col">
      <Gvar label="NewItem" plain><ItemEditorHeader isNew/></Gvar>
      <Gvar label="ExistingItem" plain><ItemEditorHeader it={byItemId('vip')}/></Gvar>
      <Gvar label="UnsavedChanges" plain><ItemEditorHeader it={{ ...byItemId('vip'), name:'VIP credential — silver tier' }} isDirty/></Gvar>
      <Gvar label="ArchivedItem" plain><ItemEditorHeader it={byItemId('earlybird')} isArchived/></Gvar>
      <Gvar label="Mobile" plain minWidth={320}><div style={{ width: 380 }}><ItemEditorHeader it={byItemId('vip')} mobile/></div></Gvar>
    </div>
  </GFrame>
);

// C14 · ItemEditorTabs
const FrameC14_EditorTabs = () => (
  <GFrame label="C14 · ItemEditorTabs">
    <div className="gallery-row col">
      <Gvar label="DetailsActive" plain><ItemEditorTabs active="details"/></Gvar>
      <Gvar label="RulesActive" plain><ItemEditorTabs active="rules"/></Gvar>
      <Gvar label="WithValidationDot · details has error" plain><ItemEditorTabs active="rules" detailsHasError/></Gvar>
      <Gvar label="WithValidationDot · rules has error" plain><ItemEditorTabs active="details" rulesHasError/></Gvar>
      <Gvar label="Mobile (taller touch targets)" plain minWidth={280}><div style={{ width: 360, fontSize: 14 }}><ItemEditorTabs active="details"/></div></Gvar>
    </div>
  </GFrame>
);

// C15 · ItemDetailsForm
const FrameC15_DetailsForm = () => (
  <GFrame label="C15 · ItemDetailsForm">
    <div className="gallery-row">
      <Gvar label="Empty" plain minWidth={420}><ItemDetailsForm variant="Empty" it={{ name:'', cat:'', color:'', glyph:'', desc:'' }}/></Gvar>
      <Gvar label="Complete" plain minWidth={420}><ItemDetailsForm variant="Complete" it={byItemId('vip')}/></Gvar>
    </div>
    <div className="gallery-row">
      <Gvar label="WithErrors" plain minWidth={420}><ItemDetailsForm variant="WithErrors" it={{ name:'', cat:'', color:'#8B5CF6', glyph:'wristband', desc:'' }} errors={{ name: true }}/></Gvar>
      <Gvar label="Unsaved" plain minWidth={420}><ItemDetailsForm variant="Unsaved" it={{ ...byItemId('vip'), name:'VIP credential — silver tier' }}/></Gvar>
    </div>
    <div className="gallery-row">
      <Gvar label="ReadOnly" plain minWidth={420}><ItemDetailsForm variant="ReadOnly" it={byItemId('radio')}/></Gvar>
      <Gvar label="MobileStacked" plain minWidth={300}><div style={{ width: 340 }}><ItemDetailsForm variant="Complete" it={byItemId('vip')} mobile/></div></Gvar>
    </div>
  </GFrame>
);

// C16 · ItemRulesForm
const FrameC16_RulesForm = () => (
  <GFrame label="C16 · ItemRulesForm">
    <div className="gallery-row">
      <Gvar label="Default" plain minWidth={420}><ItemRulesForm variant="Default" it={byItemId('vip')}/></Gvar>
      <Gvar label="WithLimits" plain minWidth={420}><ItemRulesForm variant="WithLimits" it={byItemId('parking')}/></Gvar>
    </div>
    <div className="gallery-row">
      <Gvar label="WithDateRules" plain minWidth={420}><ItemRulesForm variant="WithDateRules" it={byItemId('meal')}/></Gvar>
      <Gvar label="WithAssignmentRules" plain minWidth={420}><ItemRulesForm variant="WithAssignmentRules" it={byItemId('artist')}/></Gvar>
    </div>
    <div className="gallery-row">
      <Gvar label="WithVisibilityRules" plain minWidth={420}><ItemRulesForm variant="WithVisibilityRules" it={byItemId('crew')}/></Gvar>
      <Gvar label="WithErrors" plain minWidth={420}><ItemRulesForm variant="WithErrors" it={byItemId('parking')}/></Gvar>
    </div>
    <div className="gallery-row">
      <Gvar label="MobileStacked" plain minWidth={300}><div style={{ width: 360 }}><ItemRulesForm variant="Default" it={byItemId('meal')} mobile/></div></Gvar>
    </div>
  </GFrame>
);

// C17 · ItemLimitsSection
const FrameC17_Limits = () => (
  <GFrame label="C17 · ItemLimitsSection">
    <div className="gallery-row col">
      <Gvar label="NoLimit" plain><div style={{ padding: 14 }}><ItemLimitsSection variant="NoLimit"/></div></Gvar>
      <Gvar label="LimitedQuantity (Total)" plain><div style={{ padding: 14 }}><ItemLimitsSection variant="LimitedQuantity" it={{ total: 120 }}/></div></Gvar>
      <Gvar label="PerAttendeeLimit (Per-date)" plain><div style={{ padding: 14 }}><ItemLimitsSection variant="PerAttendeeLimit" it={byItemId('meal')}/></div></Gvar>
      <Gvar label="SoldOutOrMaxed" plain><div style={{ padding: 14 }}><ItemLimitsSection variant="SoldOutOrMaxed" it={{ total: 120 }}/></div></Gvar>
      <Gvar label="Error" plain><div style={{ padding: 14 }}><ItemLimitsSection variant="Error" it={{ total: -10 }}/></div></Gvar>
    </div>
  </GFrame>
);

// C18 · ItemAvailabilitySection
const FrameC18_Availability = () => (
  <GFrame label="C18 · ItemAvailabilitySection">
    <div className="gallery-row col">
      <Gvar label="AllDates" plain><div style={{ padding: 14 }}><ItemAvailabilitySection variant="AllDates"/></div></Gvar>
      <Gvar label="SpecificDates" plain><div style={{ padding: 14 }}><ItemAvailabilitySection variant="SpecificDates"/></div></Gvar>
      <Gvar label="EventDayOnly" plain><div style={{ padding: 14 }}><ItemAvailabilitySection variant="EventDayOnly"/></div></Gvar>
      <Gvar label="DateRange" plain><div style={{ padding: 14 }}><ItemAvailabilitySection variant="DateRange"/></div></Gvar>
      <Gvar label="Error · no dates selected" plain><div style={{ padding: 14 }}><ItemAvailabilitySection variant="Error" it={{ dates: [] }}/></div></Gvar>
    </div>
  </GFrame>
);

// C19 · ItemAssignmentRulesSection
const FrameC19_Assignment = () => (
  <GFrame label="C19 · ItemAssignmentRulesSection">
    <div className="gallery-row col">
      <Gvar label="Anyone" plain><div style={{ padding: 14 }}><ItemAssignmentRulesSection variant="Anyone" it={{ assign: 'both' }}/></div></Gvar>
      <Gvar label="SpecificGuestlists" plain><div style={{ padding: 14 }}><ItemGuestlistTargeting variant="SpecificGuestlists" it={{ glIds: ['vip','sponsors'] }}/></div></Gvar>
      <Gvar label="SpecificAttendeeTypes" plain><div style={{ padding: 14 }}><ItemAssignmentRulesSection variant="Anyone" it={{ assign: 'attendees' }}/></div></Gvar>
      <Gvar label="RequiresApproval" plain><div style={{ padding: 14 }}><ItemAssignmentRulesSection variant="RequiresApproval" it={{ assign: 'attendees' }}/></div></Gvar>
      <Gvar label="HiddenFromPublicForm" plain><div style={{ padding: 14 }}><ItemAssignmentRulesSection variant="HiddenFromPublicForm" it={{ assign: 'attendees' }}/></div></Gvar>
      <Gvar label="Error" plain><div style={{ padding: 14 }}><ItemAssignmentRulesSection variant="Anyone" it={{ assign: 'operational' }}/><div style={{ marginTop: 8 }}><ItemValidationMessage variant="Required">Choose at least one assignment target</ItemValidationMessage></div></div></Gvar>
    </div>
  </GFrame>
);

// C20 · ItemVisibilitySection
const FrameC20_Visibility = () => (
  <GFrame label="C20 · ItemVisibilitySection">
    <div className="gallery-row col">
      {['VisibleToStaff','VisibleToAttendees','CheckInOnly','AssignmentOnly','Hidden'].map(v => (
        <Gvar key={v} label={v} plain><div style={{ padding: 14 }}><ItemVisibilitySection variant={v}/></div></Gvar>
      ))}
    </div>
  </GFrame>
);

// C21 · ItemActionBar
const FrameC21_ActionBar = () => (
  <GFrame label="C21 · ItemActionBar">
    <div className="gallery-row col">
      <Gvar label="CreateDisabled" plain><ItemActionBar variant="CreateDisabled" isNew/></Gvar>
      <Gvar label="CreateEnabled" plain><ItemActionBar variant="CreateEnabled" isNew isDirty/></Gvar>
      <Gvar label="SaveDisabled" plain><ItemActionBar variant="SaveDisabled"/></Gvar>
      <Gvar label="SaveEnabled" plain><ItemActionBar variant="SaveEnabled" isDirty/></Gvar>
      <Gvar label="UnsavedChanges" plain><ItemActionBar variant="UnsavedChanges" isDirty/></Gvar>
      <Gvar label="Archived" plain><ItemActionBar variant="Archived" isArchived/></Gvar>
      <Gvar label="MobileSticky" plain minWidth={300}><div style={{ width: 360 }}><ItemActionBar variant="UnsavedChanges" isDirty mobile/></div></Gvar>
    </div>
  </GFrame>
);

// C22 · ItemMoreActionsMenu
const FrameC22_MoreActions = () => (
  <GFrame label="C22 · ItemMoreActionsMenu">
    <div className="gallery-row">
      {['Default','EditActions','ArchiveAction','RestoreAction','DeleteAction','DisabledActions'].map(v => (
        <Gvar key={v} label={v}><ItemMoreActionsMenu variant={v}/></Gvar>
      ))}
    </div>
  </GFrame>
);

// C23 · ItemValidationMessage
const FrameC23_Validation = () => (
  <GFrame label="C23 · ItemValidationMessage">
    <div className="gallery-row col">
      <Gvar label="Required" plain><div style={{ padding: 12 }}><ItemValidationMessage variant="Required">Name is required</ItemValidationMessage></div></Gvar>
      <Gvar label="InvalidLimit" plain><div style={{ padding: 12 }}><ItemValidationMessage variant="InvalidLimit">Limit must be a positive number.</ItemValidationMessage></div></Gvar>
      <Gvar label="InvalidDateRange" plain><div style={{ padding: 12 }}><ItemValidationMessage variant="InvalidDateRange">Select at least one date.</ItemValidationMessage></div></Gvar>
      <Gvar label="DuplicateName" plain><div style={{ padding: 12 }}><ItemValidationMessage variant="DuplicateName">An item called “VIP credential” already exists.</ItemValidationMessage></div></Gvar>
      <Gvar label="Warning" plain><div style={{ padding: 12 }}><ItemValidationMessage variant="Warning" tone="warning">Reducing the limit will not affect existing assignments.</ItemValidationMessage></div></Gvar>
      <Gvar label="Success" plain><div style={{ padding: 12 }}><ItemValidationMessage variant="Success" tone="success">Name is available.</ItemValidationMessage></div></Gvar>
    </div>
  </GFrame>
);

// C24 · ItemsSkeletonState
const FrameC24_Skeleton = () => (
  <GFrame label="C24 · ItemsSkeletonState">
    <div className="gallery-row col">
      <Gvar label="ListLoading" plain><ItemsSkeletonList rows={5}/></Gvar>
      <Gvar label="EditorLoading" plain>
        <div style={{ padding: 16 }}>
          <div style={{ display:'flex', gap: 12, marginBottom: 14 }}>
            <span className="it-sk" style={{ width: 36, height: 36, borderRadius: 8 }}/>
            <div style={{ flex: 1 }}>
              <div className="it-sk" style={{ width: '40%', height: 14, marginBottom: 6 }}/>
              <div className="it-sk" style={{ width: '70%', height: 10 }}/>
            </div>
          </div>
          {[80, 60, 70, 50, 90].map((w,i) => <div key={i} className="it-sk" style={{ width: w + '%', height: 32, marginBottom: 10, borderRadius: 6 }}/>)}
        </div>
      </Gvar>
      <Gvar label="RulesLoading" plain>
        <div style={{ padding: 16 }}>
          <div className="it-sk" style={{ width: '50%', height: 14, marginBottom: 8 }}/>
          <div className="it-sk" style={{ width: '100%', height: 56, marginBottom: 8, borderRadius: 7 }}/>
          <div className="it-sk" style={{ width: '100%', height: 56, marginBottom: 14, borderRadius: 7 }}/>
          <div className="it-sk" style={{ width: '40%', height: 14, marginBottom: 8 }}/>
          <div className="it-sk" style={{ width: '100%', height: 80, borderRadius: 8 }}/>
        </div>
      </Gvar>
      <Gvar label="MobileLoading" plain minWidth={280}>
        <div style={{ width: 360, padding: 12 }}>
          {[1,2,3].map(i => (
            <div key={i} style={{ display: 'flex', gap: 10, padding: '10px 0', borderBottom: '1px solid var(--border-1)' }}>
              <span className="it-sk" style={{ width: 36, height: 36, borderRadius: 8 }}/>
              <div style={{ flex: 1 }}>
                <div className="it-sk" style={{ width: '60%', height: 14, marginBottom: 6 }}/>
                <div className="it-sk" style={{ width: '40%', height: 10 }}/>
              </div>
            </div>
          ))}
        </div>
      </Gvar>
    </div>
  </GFrame>
);

Object.assign(window, {
  FrameItemsInventory,
  FrameC01_WorkspaceLayout, FrameC02_ListPanel, FrameC03_ListHeader, FrameC04_SearchAndTabs,
  FrameC05_Empty, FrameC06_Row, FrameC07_StatusBadge, FrameC08_CategoryBadge,
  FrameC09_IconPreview, FrameC10_ColorPicker, FrameC11_IconPicker,
  FrameC12_EditorPanel, FrameC13_EditorHeader, FrameC14_EditorTabs,
  FrameC15_DetailsForm, FrameC16_RulesForm, FrameC17_Limits, FrameC18_Availability,
  FrameC19_Assignment, FrameC20_Visibility, FrameC21_ActionBar, FrameC22_MoreActions,
  FrameC23_Validation, FrameC24_Skeleton,
});
