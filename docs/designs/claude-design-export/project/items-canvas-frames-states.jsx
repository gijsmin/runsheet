// items-canvas-frames-states.jsx
// Sections 6–9: Interaction states (D01) · Empty/Loading (E01) · Tokens (F01) · Storybook notes (G01).

// ───────── D01 · Interaction states ─────────
const IState = ({ label, children }) => (
  <div className="istate-card">
    <div className="lbl">{label}</div>
    <div className="stage">{children}</div>
  </div>
);

const FrameD01_Interaction = () => {
  const it = byItemId('vip');
  const it2 = byItemId('parking');
  return (
    <div className="att">
      <div className="gallery-frame">
        <p className="ttl">D01 · Items interaction states</p>
        <h3>Hover · focus · selected · open · disabled · error</h3>
        <p className="lead">Every state the user can produce in the Items workspace — collected so a Storybook story can stop guessing at modifier names.</p>

        <div className="istate-row">
          <IState label="ItemRow · default → hover">
            <ItemRow it={it}/>
            <ItemRow it={it2} hover/>
          </IState>
          <IState label="ItemRow · selected">
            <ItemRow it={it} selected/>
          </IState>
          <IState label="ItemRow · keyboard-focused">
            <ItemRow it={it} focused/>
          </IState>
          <IState label="Search input · focused">
            <ItemsSearchAndTabs activeTab="active" searchFocused/>
          </IState>
          <IState label="Search input · with query">
            <ItemsSearchAndTabs activeTab="active" searchValue="meal voucher"/>
          </IState>
          <IState label="Tabs · Active selected">
            <div className="it-seg">
              <button className="on">Active <span className="ct">8</span></button>
              <button>Archived <span className="ct">1</span></button>
              <button>All <span className="ct">9</span></button>
            </div>
          </IState>
          <IState label="Color swatch · focused & selected">
            <div className="it-colorpick">
              {ITEM_COLORS.slice(0,6).map((c,i) => (
                <ItemColorSwatch key={c} color={c} selected={i===1} focused={i===3}/>
              ))}
            </div>
          </IState>
          <IState label="Icon swatch · focused & selected">
            <div className="it-iconpick">
              <button className="it-icon-sw selected"><II.wristband/></button>
              <button className="it-icon-sw focused"><II.parking/></button>
              <button className="it-icon-sw"><II.meal/></button>
              <button className="it-icon-sw"><II.key/></button>
            </div>
          </IState>
          <IState label="Category dropdown · open">
            <div className="it-select open" style={{ width: 240 }}>
              <span className="val"><ItemCategoryBadge category="credential"/></span>
              <span className="ch"><II.chev/></span>
            </div>
            <div className="it-menu" style={{ width: 240, marginTop: 4 }}>
              {['access','credential','vehicle','food','merch','operational','custom'].map(c => (
                <span key={c} className="it-mi" style={{ gap: 8 }}>
                  <ItemCategoryBadge category={c}/>
                  {c === 'credential' && <span style={{ marginLeft: 'auto', color: 'var(--accent-soft-fg)' }}><II.check/></span>}
                </span>
              ))}
            </div>
          </IState>
          <IState label="More-actions menu · open">
            <ItemMoreActionsMenu variant="EditActions"/>
          </IState>
          <IState label="Archive confirmation">
            <div style={{ background:'var(--panel-bg)', border:'1px solid var(--border-2)', borderRadius: 8, padding: 14, boxShadow: '0 12px 32px rgba(20,20,30,0.10)', maxWidth: 340 }}>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Archive “VIP credential”?</div>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: 12 }}>Existing assignments are preserved. The item will no longer be available for new assignments.</div>
              <div style={{ display:'flex', justifyContent:'flex-end', gap: 8 }}>
                <button className="btn ghost sm">Cancel</button>
                <button className="btn danger sm"><II.archive/>Archive</button>
              </div>
            </div>
          </IState>
          <IState label="Unsaved changes · footer">
            <ItemActionBar variant="UnsavedChanges" isDirty/>
          </IState>
          <IState label="Disabled Create button">
            <ItemActionBar variant="CreateDisabled" isNew/>
          </IState>
          <IState label="Enabled Create button">
            <ItemActionBar variant="CreateEnabled" isNew isDirty/>
          </IState>
          <IState label="Form validation · required name">
            <div style={{ width: '100%' }}>
              <label className="flab" style={{ fontSize: 11.5, color:'var(--text-secondary)' }}>Name <span style={{ color:'var(--danger)' }}>*</span></label>
              <input className="it-input error" defaultValue="" placeholder="e.g. VIP credential" style={{ marginTop: 4 }} readOnly/>
              <div style={{ marginTop: 4 }}><ItemValidationMessage variant="Required">Name is required</ItemValidationMessage></div>
            </div>
          </IState>
          <IState label="Number input · error (limit)">
            <div className="it-total-row" style={{ marginTop: 0 }}>
              <div className="ti-wrap" style={{ borderColor: 'var(--danger)', boxShadow: '0 0 0 3px rgba(200,54,45,0.12)' }}>
                <input value="-10" readOnly/>
                <span className="suf">across event</span>
              </div>
            </div>
            <ItemValidationMessage variant="InvalidLimit">Limit must be a positive number.</ItemValidationMessage>
          </IState>
          <IState label="Mobile sticky action bar">
            <div style={{ width: 320 }}>
              <ItemActionBar variant="UnsavedChanges" isDirty mobile/>
            </div>
          </IState>
        </div>
      </div>
    </div>
  );
};

// ───────── E01 · Empty + loading ─────────
const FrameE01_States = () => (
  <div className="att">
    <div className="gallery-frame">
      <p className="ttl">E01 · Empty and loading states</p>
      <h3>Calm fallbacks &amp; load placeholders</h3>
      <p className="lead">Every empty / loading / failure state in the Items workspace. Skeletons mirror the height of the real component they replace.</p>

      <div className="istate-row">
        <IState label="No items yet · primary CTA"><ItemsEmptyState variant="NoItemsYet"/></IState>
        <IState label="No active items · all archived"><ItemsEmptyState variant="NoActiveItems"/></IState>
        <IState label="No archived items"><ItemsEmptyState variant="NoArchivedItems"/></IState>
        <IState label="No search results"><ItemsEmptyState variant="NoSearchResults"/></IState>
      </div>

      <div className="istate-row" style={{ marginTop: 16 }}>
        <IState label="List loading · 5 row skeletons">
          <div style={{ width: '100%', background:'var(--panel-bg)', borderRadius: 8, border:'1px solid var(--border-2)' }}>
            <ItemsSkeletonList rows={5}/>
          </div>
        </IState>
        <IState label="Editor loading · header + fields">
          <div style={{ width: '100%', padding: 14, background:'var(--panel-bg)', borderRadius: 8, border:'1px solid var(--border-2)' }}>
            <div style={{ display:'flex', gap: 12, marginBottom: 14 }}>
              <span className="it-sk" style={{ width: 36, height: 36, borderRadius: 8 }}/>
              <div style={{ flex: 1 }}>
                <div className="it-sk" style={{ width: '40%', height: 14, marginBottom: 6 }}/>
                <div className="it-sk" style={{ width: '70%', height: 10 }}/>
              </div>
            </div>
            {[80, 60, 70, 50].map((w,i) => <div key={i} className="it-sk" style={{ width: w+'%', height: 32, marginBottom: 10, borderRadius: 6 }}/>)}
          </div>
        </IState>
        <IState label="Rules loading · sections & controls">
          <div style={{ width: '100%', padding: 14, background:'var(--panel-bg)', borderRadius: 8, border:'1px solid var(--border-2)' }}>
            <div className="it-sk" style={{ width: '50%', height: 14, marginBottom: 8 }}/>
            <div className="it-sk" style={{ width: '100%', height: 50, marginBottom: 8, borderRadius: 7 }}/>
            <div className="it-sk" style={{ width: '100%', height: 50, marginBottom: 14, borderRadius: 7 }}/>
            <div className="it-sk" style={{ width: '40%', height: 14, marginBottom: 8 }}/>
            <div className="it-sk" style={{ width: '100%', height: 80, borderRadius: 8 }}/>
          </div>
        </IState>
        <IState label="Mobile editor loading">
          <div style={{ width: 320, padding: 12, background:'var(--panel-bg)', borderRadius: 8, border:'1px solid var(--border-2)' }}>
            <div className="it-sk" style={{ width: 80, height: 24, borderRadius: 6, marginBottom: 10 }}/>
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
        </IState>
        <IState label="Failed to load">
          <div style={{ width: '100%', padding: 24, textAlign:'center', display:'flex', flexDirection:'column', alignItems:'center', gap: 10 }}>
            <span style={{ width: 40, height: 40, borderRadius: 10, background:'var(--danger-soft)', display:'grid', placeItems:'center', color:'var(--danger)' }}><II.err/></span>
            <div style={{ fontSize: 13, fontWeight: 600 }}>Couldn’t load items</div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)', maxWidth: 280 }}>Something went wrong loading the items for this event. Retry, or contact support if this keeps happening.</div>
            <div style={{ display:'flex', gap: 8, marginTop: 4 }}>
              <button className="btn sm">Retry</button>
              <button className="btn ghost sm">Get support</button>
            </div>
          </div>
        </IState>
      </div>
    </div>
  </div>
);

// ───────── F01 · Design tokens ─────────
const Tok = ({ name, value, swatch, sw }) => (
  <div className="tok">
    <div className="sw" style={{ background: swatch || value }}/>
    <div className="nm">{name}</div>
    <div className="val">{sw || value}</div>
  </div>
);
const TokNum = ({ value, name, desc }) => (
  <div className="tok-num">
    <div className="v">{value}</div>
    <div className="nm">{name}</div>
    <div className="d">{desc}</div>
  </div>
);

const FrameF01_Tokens = () => (
  <div className="att">
    <div className="gallery-frame">
      <p className="ttl">F01 · Items design tokens</p>
      <h3>Tokens specific to the Items settings area</h3>
      <p className="lead">Uses the same global neutrals as the broader system. Items adds its own category-color palette, picker dimensions, archived row styling, validation tones, and sticky-footer sizing.</p>

      <h4 style={{ margin: '6px 0 12px', fontSize: 14, fontWeight: 600 }}>Category colors</h4>
      <div className="tok-grid">
        <Tok name="--item-access"          value="#5347A8"/>
        <Tok name="--item-access-bg"       value="#EFEBFB"/>
        <Tok name="--item-operational"     value="#475567"/>
        <Tok name="--item-operational-bg"  value="#ECEFF2"/>
        <Tok name="--item-credential"      value="#5347A8"/>
        <Tok name="--item-credential-bg"   value="#EEECFA"/>
        <Tok name="--item-vehicle"         value="#1E5C7E"/>
        <Tok name="--item-vehicle-bg"      value="#E4F1F8"/>
        <Tok name="--item-food"            value="#B86E00"/>
        <Tok name="--item-food-bg"         value="#FDF1E0"/>
        <Tok name="--item-merch"           value="#9C2B49"/>
        <Tok name="--item-merch-bg"        value="#FBE9EE"/>
      </div>

      <h4 style={{ margin: '22px 0 12px', fontSize: 14, fontWeight: 600 }}>State colors</h4>
      <div className="tok-grid">
        <Tok name="--item-archived"        value="#8A8A8A"/>
        <Tok name="--item-draft"           value="#6C7280"/>
        <Tok name="--item-error"           value="#C8362D"/>
        <Tok name="--item-warning"         value="#B86E00"/>
        <Tok name="--item-success"         value="#15824B"/>
        <Tok name="--accent-primary"       value="#5E6AD2"/>
      </div>

      <h4 style={{ margin: '22px 0 12px', fontSize: 14, fontWeight: 600 }}>Icon &amp; color picker</h4>
      <div className="tok-grid">
        <Tok name="--item-icon-tile-bg"     value="#F4F4F6"/>
        <Tok name="--item-icon-tile-border" value="rgba(0,0,0,0.08)" swatch="#E8E8EB"/>
        <Tok name="--item-color-swatch-size" value="22px" swatch="#5E6AD2" sw="22px / mobile 36px"/>
        <Tok name="--item-color-ring (selected)" value="#18181B"/>
      </div>

      <h4 style={{ margin: '22px 0 12px', fontSize: 14, fontWeight: 600 }}>Row treatments</h4>
      <div className="gallery-row">
        <Gvar label="Selected row · color-mix tint" plain minWidth={340}>
          <ItemRow it={byItemId('vip')} selected/>
        </Gvar>
        <Gvar label="Archived row · 0.55 opacity" plain minWidth={340}>
          <ItemRow it={byItemId('earlybird')} archived/>
        </Gvar>
        <Gvar label="Draft row · striped bg" plain minWidth={340}>
          <ItemRow it={{ ...byItemId('vip'), name: 'Untitled item' }} draft/>
        </Gvar>
      </div>

      <h4 style={{ margin: '22px 0 12px', fontSize: 14, fontWeight: 600 }}>Editor spacing &amp; type</h4>
      <div className="tok-grid">
        <TokNum value="11.5px" name="--item-editor-label" desc="Field label · uppercase optional"/>
        <TokNum value="11px"   name="--item-editor-helper" desc="Helper text under inputs"/>
        <TokNum value="11px"   name="--item-error" desc="Validation message"/>
        <TokNum value="32px"   name="input height" desc="Single-line .it-input"/>
        <TokNum value="14px"   name="section padding" desc=".it-section block spacing"/>
        <TokNum value="6px"    name="form gap" desc="row-gap inside .it-form-grid"/>
        <TokNum value="56px"   name="--item-sticky-footer-height" desc="Min height of action bar"/>
        <TokNum value="44px"   name="--item-touch-target" desc="Mobile minimum hit area"/>
      </div>

      <h4 style={{ margin: '22px 0 12px', fontSize: 14, fontWeight: 600 }}>Validation tones</h4>
      <div className="gallery-row">
        <Gvar label="error" plain><div style={{ padding: 10 }}><ItemValidationMessage variant="Required">Name is required</ItemValidationMessage></div></Gvar>
        <Gvar label="warning" plain><div style={{ padding: 10 }}><ItemValidationMessage variant="Warning" tone="warning">Reducing the limit will not affect existing assignments.</ItemValidationMessage></div></Gvar>
        <Gvar label="success" plain><div style={{ padding: 10 }}><ItemValidationMessage variant="Success" tone="success">Name is available.</ItemValidationMessage></div></Gvar>
      </div>

      <h4 style={{ margin: '22px 0 12px', fontSize: 14, fontWeight: 600 }}>CSS custom properties · source list</h4>
      <pre style={{
        background: 'var(--panel-bg-3)', border: '1px solid var(--border-2)', borderRadius: 8,
        padding: 16, fontFamily: 'var(--font-mono)', fontSize: 11.5, lineHeight: 1.6,
        color: 'var(--text-primary)', overflowX: 'auto', whiteSpace: 'pre',
      }}>{`--item-access:           #5347A8;
--item-access-bg:        #EFEBFB;
--item-operational:      #475567;
--item-operational-bg:   #ECEFF2;
--item-credential:       #5347A8;
--item-credential-bg:    #EEECFA;
--item-vehicle:          #1E5C7E;
--item-vehicle-bg:       #E4F1F8;
--item-food:             #B86E00;
--item-food-bg:          #FDF1E0;
--item-merch:            #9C2B49;
--item-merch-bg:         #FBE9EE;
--item-archived:         #8A8A8A;
--item-draft:            #6C7280;
--item-icon-tile-bg:     #F4F4F6;
--item-icon-tile-border: rgba(0,0,0,0.08);
--item-color-swatch-size: 22px;
--item-color-ring:        #18181B;
--item-editor-label:      11.5px;
--item-editor-helper:     11px;
--item-error:             #C8362D;
--item-warning:           #B86E00;
--item-success:           #15824B;
--item-sticky-footer-height: 56px;
--item-touch-target:       44px;`}</pre>
    </div>
  </div>
);

// ───────── G01 · Storybook notes ─────────
const SBNote = ({ name, props, variants, states, responsive, sticky, scroll, kbd, empty, a11y }) => (
  <div className="sb-card">
    <h4>{name}</h4>
    <dl className="grid">
      <dt>Props</dt><dd>{props}</dd>
      <dt>Variants</dt><dd>{variants}</dd>
      <dt>States</dt><dd>{states}</dd>
      <dt>Responsive</dt><dd>{responsive}</dd>
      {sticky && <><dt>Sticky</dt><dd>{sticky}</dd></>}
      {scroll && <><dt>Scroll</dt><dd>{scroll}</dd></>}
      <dt>Keyboard</dt><dd>{kbd}</dd>
      {empty && <><dt>Empty / Loading</dt><dd>{empty}</dd></>}
      <dt>Accessibility</dt><dd>{a11y}</dd>
    </dl>
  </div>
);

const FrameG01_Storybook = () => (
  <div className="att">
    <div className="gallery-frame">
      <p className="ttl">G01 · Items Storybook implementation notes</p>
      <h3>Suggested props · variants · states · responsive · keyboard · a11y</h3>
      <p className="lead">One card per Items-specific component. Generic shell (AppShell, EventSidebar, FloatingPanel, PanelTopbar) is excluded — that lives in the broader system.</p>

      <SBNote
        name="ItemsSettingsPage"
        props={<code>event, plan, onCreate, onSelect, onFilterChange, items, loading</code>}
        variants="WithItems · Empty · Loading"
        states="initial → loaded → error"
        responsive="Page-head usage chip hides below 780px"
        scroll="The page itself does not scroll; ItemsListPanel scrolls internally"
        kbd="Cmd/Ctrl+N → new item"
        empty="Defers to ItemsListPanel's Empty variant"
        a11y={<>Single <code>main</code> landmark, sets <code>document.title</code></>}
      />
      <SBNote
        name="ItemsWorkspaceLayout"
        props={<code>selectedId, isCreating, isMobile, children</code>}
        variants="ListOnly · CreateMode · EditMode · MobileList · MobileEditor"
        states="No empty editor panel when nothing selected — never renders an empty right column."
        responsive="Desktop is 420 + 1fr; tablet/mobile is single-panel"
        kbd="Esc deselects (clears the editor and re-enters ListOnly)"
        a11y="Edit/create mode announces 'Item editor' as a live region label"
      />
      <SBNote
        name="ItemsListPanel"
        props={<code>items, search, activeTab, selectedId, onSelect, loading, isEmpty</code>}
        variants="Empty · WithItems · Searching · Archived · Loading"
        states="loading · empty · search · filtered"
        responsive="Width is fluid in list-only; locked to 420px in split"
        scroll="Internal scroll; sticky header stays pinned"
        kbd="↑/↓ moves rows · Enter selects · / focuses search"
        empty="ItemsEmptyState for no items / no results"
        a11y={<>Header is <code>role=region</code> labelled by 'Items list'</>}
      />
      <SBNote
        name="ItemsListHeader"
        props={<code>count, archivedCount, onCreate, variant</code>}
        variants="Default · WithCount · WithCreateAction · CompactMobile"
        states="hover/focus on Create button"
        responsive="Mobile hides subtitle"
        sticky="Sticky to top of list-panel body"
        kbd="Tab moves to Create"
        a11y={<>Heading is <code>h2</code>; counts live in same heading</>}
      />
      <SBNote
        name="ItemsSearchAndTabs"
        props={<code>searchValue, onSearch, activeTab, counts, onTabChange</code>}
        variants="ActiveTab · ArchivedTab · AllTab · SearchFocused · SearchWithQuery · Mobile"
        states="search focused · with query · tab selected"
        responsive="Mobile stacks search above tabs"
        sticky="Sticky below ListHeader"
        kbd="/ focuses search; ←/→ moves tabs"
        a11y={<>Tabs use <code>role=tablist</code>; search has aria-label</>}
      />
      <SBNote
        name="ItemsEmptyState"
        props={<code>variant, onPrimaryAction, secondaryAction</code>}
        variants="NoItemsYet · NoSearchResults · NoArchivedItems · NoActiveItems"
        states="—"
        responsive="Padding tightens below 780px; primary CTA reaches 44px tap target"
        kbd="Primary CTA tabbable"
        a11y={<>Container is <code>role=status</code>; heading is <code>h3</code></>}
      />
      <SBNote
        name="ItemRow"
        props={<code>item, selected, archived, disabled, variant, onSelect, onArchive, onRestore</code>}
        variants="Default · Hover · Focused · Selected · Active · Archived · Draft · WithRules · WithLimits · Mobile"
        states="default · hover · focused · selected · archived · draft"
        responsive="Desktop compact row; mobile stacked row (status moves under name; drag handle hides)"
        kbd="Enter/Space selects · → opens editor · M opens row menu"
        a11y={<>Row is <code>role=button</code> when selectable; selected row sets <code>aria-current=true</code></>}
      />
      <SBNote
        name="ItemStatusBadge"
        props={<code>status, label</code>}
        variants="Active · Archived · Draft · Disabled · Operational · Access · Hidden"
        states="—"
        responsive="No change"
        kbd="—"
        a11y={<>Visual badge; status is conveyed in text, not just color</>}
      />
      <SBNote
        name="ItemCategoryBadge"
        props={<code>category, label</code>}
        variants="Access · Operational · Credential · Vehicle · FoodAndBeverage · Merch · Custom"
        states="—"
        responsive="No change"
        kbd="—"
        a11y="Color is taxonomic, not load-bearing alone — always paired with a label"
      />
      <SBNote
        name="ItemIconPreview"
        props={<code>glyph, color, size</code>}
        variants="Credential · Parking · Meal · Wristband · Key · Shirt · Clipboard · Custom"
        states="—"
        responsive="size='lg' used on mobile rows and detail header"
        kbd="—"
        a11y="Decorative — labelled by surrounding name"
      />
      <SBNote
        name="ItemColorPicker"
        props={<code>colors, value, onChange, disabled, error</code>}
        variants="Default · SelectedColor · KeyboardFocused · Disabled · Error · MobileGrid"
        states="hover · focus · selected · error"
        responsive="Mobile becomes 36px swatch grid"
        kbd="←/→ moves, Enter/Space selects, Home/End jumps to ends"
        a11y={<>Group is <code>role=radiogroup</code>; each swatch is <code>role=radio</code> with <code>aria-checked</code></>}
      />
      <SBNote
        name="ItemIconPicker"
        props={<code>icons, value, onChange, onOpenMore</code>}
        variants="Default · SelectedIcon · KeyboardFocused · Disabled · MoreIcons · MobileGrid"
        states="hover · focus · selected"
        responsive="Mobile becomes 44px grid"
        kbd="←/→ moves, Enter selects, M opens 'More icons'"
        a11y={<>Same radiogroup pattern as color picker; each icon has aria-label</>}
      />
      <SBNote
        name="ItemEditorPanel"
        props={<code>item, isNew, isDirty, isReadOnly, isArchived, activeTab, onTabChange, onSave, onCancel, onArchive</code>}
        variants="CreateEmpty · CreateValid · EditExisting · EditUnsaved · ReadOnly · Archived · Loading · MobileFullScreen"
        states="dirty · pristine · saving · validation-error · success"
        responsive="Mobile = full-screen view, sticky bottom action bar, back arrow in header"
        sticky="ItemActionBar at panel-foot; on mobile sticks to viewport bottom"
        scroll="Panel body scrolls; header and tabs stay pinned"
        kbd="Esc cancels · Cmd/Ctrl+S saves · ←/→ moves tabs"
        empty="ReadOnly variant for archived items"
        a11y={<>Has unique heading id and <code>aria-labelledby</code> reference for screen-reader landmark</>}
      />
      <SBNote
        name="ItemEditorHeader"
        props={<code>item, isNew, isDirty, isArchived, mobile, onBack, onMore</code>}
        variants="NewItem · ExistingItem · UnsavedChanges · ArchivedItem · Mobile"
        states="dirty · archived"
        responsive="Mobile shows back chevron, hides summary line"
        kbd="Back is tabbable on mobile"
        a11y={<>Item name is <code>h2</code></>}
      />
      <SBNote
        name="ItemEditorTabs"
        props={<code>active, onChange, detailsHasError, rulesHasError, mobile</code>}
        variants="DetailsActive · RulesActive · WithValidationDot · Mobile"
        states="hover · focus · active"
        responsive="Mobile increases touch target to 44px"
        kbd="←/→ moves between tabs"
        a11y={<>Uses <code>role=tablist</code>; validation dot is hidden from a11y tree (labelled in panel)</>}
      />
      <SBNote
        name="ItemDetailsForm"
        props={<code>item, onChange, errors, disabled, mobile</code>}
        variants="Empty · Complete · WithErrors · Unsaved · ReadOnly · MobileStacked"
        states="focused · errored · saved"
        responsive="2-col grid collapses to 1 col below 780px"
        kbd="Tab order: Name → Category → Color → Icon → Description"
        empty="Empty variant for create flow"
        a11y={<>Each field labels its input; errors use <code>aria-describedby</code></>}
      />
      <SBNote
        name="ItemRulesForm"
        props={<code>item, onChange, errors, mobile</code>}
        variants="Default · WithLimits · WithDateRules · WithAssignmentRules · WithVisibilityRules · WithErrors · MobileStacked"
        states="—"
        responsive="Each sub-section collapses controls to single column"
        kbd="Tab through sections in DOM order"
        a11y="Each section is its own region with its own heading"
      />
      <SBNote
        name="ItemLimitsSection"
        props={<code>limitMode, totalLimit, perDate, onChange, errors</code>}
        variants="NoLimit · LimitedQuantity · PerAttendeeLimit · SoldOutOrMaxed · Error"
        states="error · sold-out"
        responsive="Per-date table stacks rows below 780px; inputs grow to 38px"
        kbd="Tab between number inputs; ↑/↓ steps quantity"
        empty="NoLimit shows a calm info note instead of inputs"
        a11y={<>Number inputs labelled by date string; foot total uses <code>role=status</code></>}
      />
      <SBNote
        name="ItemAvailabilitySection"
        props={<code>dateScope, dates, eventDates, onChange, errors</code>}
        variants="AllDates · SpecificDates · EventDayOnly · DateRange · Error"
        states="error · empty selection"
        responsive="Date chips grow to 36px on mobile"
        kbd="Space toggles a chip; ←/→ moves through chips"
        a11y={<>Chips are <code>role=checkbox</code>; muted note is <code>role=status</code></>}
      />
      <SBNote
        name="ItemAssignmentRulesSection"
        props={<code>assignments, approvalRequired, hiddenFromPublic, onChange</code>}
        variants="Anyone · SpecificGuestlists · SpecificAttendeeTypes · RequiresApproval · HiddenFromPublicForm · Error"
        states="derived 'Operational' label when nothing checked"
        responsive="Cards stretch; spacing tightens on mobile"
        kbd="Space toggles each row"
        a11y={<>Rows are <code>role=checkbox</code> with <code>aria-checked</code></>}
      />
      <SBNote
        name="ItemVisibilitySection"
        props={<code>visibility, onChange</code>}
        variants="VisibleToStaff · VisibleToAttendees · CheckInOnly · AssignmentOnly · Hidden"
        states="—"
        responsive="Radio cards stack"
        kbd="↑/↓ navigates options; Space/Enter selects"
        a11y={<>Group is <code>role=radiogroup</code>; each card is <code>role=radio</code></>}
      />
      <SBNote
        name="ItemActionBar"
        props={<code>variant, isNew, isDirty, isArchived, onCancel, onPrimary, onArchive, onRestore, mobile</code>}
        variants="CreateDisabled · CreateEnabled · SaveDisabled · SaveEnabled · UnsavedChanges · Archived · MobileSticky"
        states="dirty · disabled · saving"
        responsive="Mobile sticks to viewport bottom (env safe-area), primary fills width"
        sticky="Always sticky at the bottom of the editor panel"
        kbd="Cmd/Ctrl+S triggers primary; Esc triggers cancel; archive link tab-stops separately"
        a11y={<>Primary button is the form's submit; helper text is <code>role=status</code></>}
      />
      <SBNote
        name="ItemMoreActionsMenu"
        props={<code>variant, onEdit, onDuplicate, onArchive, onRestore, onDelete</code>}
        variants="Default · EditActions · ArchiveAction · RestoreAction · DeleteAction · DisabledActions"
        states="open · keyboard-navigation"
        responsive="Mobile uses a bottom sheet instead of a popover"
        kbd="↑/↓ navigates · Enter activates · Esc closes · letter-jumps allowed"
        a11y={<>Popover is <code>role=menu</code>; items are <code>role=menuitem</code></>}
      />
      <SBNote
        name="ItemArchiveState"
        props={<code>item, archivedAt, onRestore</code>}
        variants="Default · WithReason · WithDate"
        states="—"
        responsive="Restore button drops below text on mobile"
        kbd="Restore is tabbable"
        a11y={<>Region with <code>aria-label='Archived state'</code></>}
      />
      <SBNote
        name="ItemValidationMessage"
        props={<code>variant, tone, children</code>}
        variants="Required · InvalidLimit · InvalidDateRange · DuplicateName · Warning · Success"
        states="—"
        responsive="No change"
        kbd="—"
        a11y={<>Use <code>aria-live=polite</code>; pair with <code>aria-describedby</code> on the input</>}
      />
      <SBNote
        name="ItemsSkeletonState"
        props={<code>variant, rows</code>}
        variants="ListLoading · EditorLoading · RulesLoading · MobileLoading"
        states="—"
        responsive="Skeleton heights match real component heights at each breakpoint"
        kbd="—"
        a11y={<>Wrapped in <code>aria-busy=true</code>; <code>aria-hidden=true</code> on individual bones</>}
      />
    </div>
  </div>
);

Object.assign(window, {
  FrameD01_Interaction, FrameE01_States, FrameF01_Tokens, FrameG01_Storybook,
});
