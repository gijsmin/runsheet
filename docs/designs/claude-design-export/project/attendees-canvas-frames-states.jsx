// attendees-canvas-frames-states.jsx
// Sections 6 (Interaction states), 7 (Empty/Loading), 8 (Tokens), 9 (Storybook notes).

// ───────── Section 6: D01 Interaction states ─────────
const ICard = ({ label, children, w }) => (
  <div className="istate-card" style={w ? { flex: `0 0 ${w}px`, minWidth: w } : null}>
    <div className="lbl">{label}</div>
    <div className="stage">{children}</div>
  </div>
);

const FrameD01_Interaction = () => {
  const a = byId('AT-1248');
  const a2 = byId('AT-1235');
  return (
    <div className="gallery-frame">
      <div className="ttl">SECTION 6</div>
      <h3>Interaction states</h3>
      <p className="lead">All transient states — hover, focus, selection, open menus, expanded/collapsed — laid out side-by-side so Storybook stories can hit each one explicitly.</p>

      <div className="istate-row">
        <ICard label="Row · hover" w={420}>
          <AttendeeRow a={a2} hover/>
        </ICard>
        <ICard label="Row · selected" w={420}>
          <AttendeeRow a={a} selected/>
        </ICard>
        <ICard label="Row · keyboard focused" w={420}>
          <AttendeeRow a={a} focused/>
        </ICard>
        <ICard label="Row · checked" w={420}>
          <AttendeeRow a={a} checked/>
        </ICard>

        <ICard label="Search · focused" w={420}>
          <div className="tb-search" style={{ width: '100%', maxWidth: 'none' }}>
            <span className="ic-l"><I.search/></span>
            <input className="focused" defaultValue="lina" readOnly/>
            <span className="ic-r"><span className="kbd">/</span></span>
          </div>
        </ICard>
        <ICard label="FilterChip · active" w={420}>
          <span className="chip"><i className="dot pending"/><span className="k">Status:</span>Pending review<span className="x"><I.x/></span></span>
          <span className="chip"><I.vip/><span className="k">Item:</span>VIP credential<span className="x"><I.x/></span></span>
        </ICard>

        <ICard label="Filter popover · open" w={300}>
          <div className="pop">
            <div className="pop-sec-h">Status</div>
            <div className="pop-item on"><span className="pchk"><I.check/></span><span className="nm"><i className="dot pending"/>Pending review</span><span className="ct">3</span></div>
            <div className="pop-item on"><span className="pchk"><I.check/></span><span className="nm"><i className="dot approved"/>Approved</span><span className="ct">2</span></div>
            <div className="pop-item"><span className="pchk"/><span className="nm"><i className="dot issued"/>Issued</span><span className="ct">2</span></div>
            <div className="pop-item"><span className="pchk"/><span className="nm"><i className="dot checked-in"/>Checked in</span><span className="ct">3</span></div>
            <div className="pop-divider"/>
            <div className="pop-foot"><button className="pf">Reset</button><div className="grow"/><button className="pf primary">Apply (2)</button></div>
          </div>
        </ICard>

        <ICard label="Row action menu · open" w={320}>
          <div className="pop" style={{ minWidth: 220 }}>
            <div className="pop-item"><span className="pchk" style={{ border: 0 }}><I.user/></span><span className="nm">Open in workspace</span></div>
            <div className="pop-item"><span className="pchk" style={{ border: 0 }}><I.check/></span><span className="nm">Approve</span><span className="ct"><span className="kbd">⌘↵</span></span></div>
            <div className="pop-item"><span className="pchk" style={{ border: 0 }}><I.cred/></span><span className="nm">Assign item…</span></div>
            <div className="pop-item"><span className="pchk" style={{ border: 0 }}><I.brief/></span><span className="nm">Send briefing</span></div>
            <div className="pop-divider"/>
            <div className="pop-item" style={{ color: 'var(--status-declined)' }}><span className="pchk" style={{ border: 0 }}><I.x/></span><span className="nm">Decline access</span></div>
          </div>
        </ICard>

        <ICard label="Group · collapsed" w={420}>
          <AttendeeGroup group={GROUPS[2]} collapsed/>
        </ICard>
        <ICard label="Group · expanded" w={420}>
          <AttendeeGroup group={GROUPS[0]}>
            {GROUPS[0].ids.slice(0,2).map(id => <AttendeeRow key={id} a={byId(id)}/>)}
          </AttendeeGroup>
        </ICard>

        <ICard label="Action · disabled" w={420}>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <button className="btn disabled" disabled>Approve</button>
            <button className="btn disabled" disabled>Decline</button>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Role doesn't include access:write</span>
          </div>
        </ICard>

        <ICard label="Sticky action bar · desktop" w={640}>
          <DetailActionBar variant="PendingReviewDesktop"/>
        </ICard>

        <ICard label="Sticky action bar · mobile" w={340}>
          <DetailActionBar variant="PendingReviewMobileSticky"/>
        </ICard>

        <ICard label="Overflow menu · open" w={320}>
          <div className="pop" style={{ minWidth: 220 }}>
            <div className="pop-item"><span className="pchk" style={{ border: 0 }}><I.edit/></span><span className="nm">Edit attendee</span></div>
            <div className="pop-item"><span className="pchk" style={{ border: 0 }}><I.link/></span><span className="nm">Copy share link</span></div>
            <div className="pop-item"><span className="pchk" style={{ border: 0 }}><I.download/></span><span className="nm">Export to CSV</span></div>
            <div className="pop-divider"/>
            <div className="pop-item"><span className="pchk" style={{ border: 0 }}><I.flag/></span><span className="nm">Flag for review</span></div>
            <div className="pop-item" style={{ color: 'var(--status-declined)' }}><span className="pchk" style={{ border: 0 }}><I.x/></span><span className="nm">Remove from event</span></div>
          </div>
        </ICard>
      </div>
    </div>
  );
};

// ───────── Section 7: E01 Empty + loading states ─────────
const FrameE01_States = () => (
  <div className="gallery-frame">
    <div className="ttl">SECTION 7</div>
    <h3>Empty &amp; loading states</h3>
    <p className="lead">Every place data can be missing, in transit or not yet entered. The list-only desktop deliberately has <b>no</b> "no attendee selected" panel — that empty is a tablet/queue-only state.</p>

    <div className="istate-row">
      <ICard label="No attendee selected · queue + empty workspace" w={640}>
        <div style={{ width: '100%', display: 'grid', gridTemplateColumns: '200px 1fr', gap: 8 }}>
          <div className="panel" style={{ height: 220 }}>
            <div className="ptop" style={{ minHeight: 36, padding: '6px 10px' }}><span className="crumb active">Queue</span></div>
            <div className="panel-body" style={{ padding: 6 }}><div style={{ height: 18, background: 'var(--panel-bg-2)', borderRadius: 4, marginBottom: 4 }}/><div style={{ height: 18, background: 'var(--panel-bg-2)', borderRadius: 4 }}/></div>
          </div>
          <div className="panel" style={{ height: 220, padding: 12 }}><EmptyState variant="NoAttendeeSelected"/></div>
        </div>
      </ICard>
      <ICard label="No attendees found" w={420}>
        <EmptyState variant="NoAttendeesFound"/>
      </ICard>
      <ICard label="No assigned items" w={420}>
        <EmptyState variant="NoAssignedItems"/>
      </ICard>
      <ICard label="No notes" w={420}>
        <EmptyState variant="NoNotes"/>
      </ICard>
      <ICard label="No activity" w={420}>
        <EmptyState variant="NoActivity"/>
      </ICard>
      <ICard label="Attendee list · skeleton" w={520}>
        <SkeletonState variant="AttendeeListLoading"/>
      </ICard>
      <ICard label="Attendee detail · skeleton" w={420}>
        <SkeletonState variant="AttendeeDetailLoading"/>
      </ICard>
      <ICard label="Toolbar · skeleton" w={640}>
        <SkeletonState variant="ToolbarLoading"/>
      </ICard>
      <ICard label="Mobile detail · skeleton" w={340}>
        <SkeletonState variant="MobileDetailLoading"/>
      </ICard>
    </div>
  </div>
);

// ───────── Section 8: F01 Design tokens ─────────
const Sw = ({ name, val, swatchStyle }) => (
  <div className="tok">
    <div className="sw" style={swatchStyle}/>
    <div className="nm">{name}</div>
    <div className="val">{val}</div>
  </div>
);
const Num = ({ name, value, d }) => (
  <div className="tok-num">
    <div className="v">{value}</div>
    <div className="nm">{name}</div>
    {d && <div className="d">{d}</div>}
  </div>
);

const FrameF01_Tokens = () => (
  <div className="gallery-frame">
    <div className="ttl">SECTION 8 · F01</div>
    <h3>Design tokens</h3>
    <p className="lead">Every value the components consume, named the way Storybook stories will reference them. Backed by the CSS custom properties declared in <code style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>:root</code>.</p>

    <div className="dp-sec-h" style={{ marginTop: 12 }}>Surface</div>
    <div className="tok-grid">
      <Sw name="--app-bg" val="#ECECEE" swatchStyle={{ background: 'var(--app-bg)' }}/>
      <Sw name="--canvas-bg" val="#F0EEE9" swatchStyle={{ background: 'var(--canvas-bg)' }}/>
      <Sw name="--panel-bg" val="#FFFFFF" swatchStyle={{ background: 'var(--panel-bg)' }}/>
      <Sw name="--panel-bg-2" val="#FAFAFB" swatchStyle={{ background: 'var(--panel-bg-2)' }}/>
      <Sw name="--panel-bg-3" val="#F4F4F6" swatchStyle={{ background: 'var(--panel-bg-3)' }}/>
      <Sw name="--panel-border" val="rgba(0,0,0,0.06)" swatchStyle={{ background: 'var(--panel-bg)', borderColor: 'var(--panel-border)' }}/>
      <Sw name="--hover" val="rgba(0,0,0,0.035)" swatchStyle={{ background: 'var(--hover)' }}/>
      <Sw name="--hover-2" val="rgba(0,0,0,0.06)" swatchStyle={{ background: 'var(--hover-2)' }}/>
    </div>

    <div className="dp-sec-h" style={{ marginTop: 24 }}>Text</div>
    <div className="tok-grid">
      <Sw name="--text-primary" val="#1C1C1D" swatchStyle={{ background: 'var(--text-primary)' }}/>
      <Sw name="--text-secondary" val="#5E5E5E" swatchStyle={{ background: 'var(--text-secondary)' }}/>
      <Sw name="--text-muted" val="#8A8A8A" swatchStyle={{ background: 'var(--text-muted)' }}/>
      <Sw name="--text-quiet" val="#B0B0B0" swatchStyle={{ background: 'var(--text-quiet)' }}/>
    </div>

    <div className="dp-sec-h" style={{ marginTop: 24 }}>Accent</div>
    <div className="tok-grid">
      <Sw name="--accent-primary" val="#5E6AD2" swatchStyle={{ background: 'var(--accent-primary)' }}/>
      <Sw name="--accent-primary-hover" val="#4F5BC4" swatchStyle={{ background: 'var(--accent-primary-hover)' }}/>
      <Sw name="--accent-soft" val="#EBECFB" swatchStyle={{ background: 'var(--accent-soft)' }}/>
      <Sw name="--accent-soft-fg" val="#4348A8" swatchStyle={{ background: 'var(--accent-soft-fg)' }}/>
    </div>

    <div className="dp-sec-h" style={{ marginTop: 24 }}>Status</div>
    <div className="tok-grid">
      <Sw name="--status-pending" val="#B07A00" swatchStyle={{ background: 'var(--status-pending)' }}/>
      <Sw name="--status-pending-bg" val="#FAEFCB" swatchStyle={{ background: 'var(--status-pending-bg)' }}/>
      <Sw name="--status-approved" val="#15824B" swatchStyle={{ background: 'var(--status-approved)' }}/>
      <Sw name="--status-approved-bg" val="#DCF1E4" swatchStyle={{ background: 'var(--status-approved-bg)' }}/>
      <Sw name="--status-issued" val="#0F6E40" swatchStyle={{ background: 'var(--status-issued)' }}/>
      <Sw name="--status-issued-bg" val="#D2EBDB" swatchStyle={{ background: 'var(--status-issued-bg)' }}/>
      <Sw name="--status-checked-in" val="#4348A8" swatchStyle={{ background: 'var(--status-checked-in)' }}/>
      <Sw name="--status-checked-in-bg" val="#E2E4F6" swatchStyle={{ background: 'var(--status-checked-in-bg)' }}/>
      <Sw name="--status-declined" val="#C8362D" swatchStyle={{ background: 'var(--status-declined)' }}/>
      <Sw name="--status-declined-bg" val="#FBE6E4" swatchStyle={{ background: 'var(--status-declined-bg)' }}/>
      <Sw name="--warn" val="#B05E11" swatchStyle={{ background: 'var(--warn)' }}/>
      <Sw name="--success" val="#15824B" swatchStyle={{ background: 'var(--success)' }}/>
    </div>

    <div className="dp-sec-h" style={{ marginTop: 24 }}>Radii + shadows</div>
    <div className="tok-grid">
      <div className="tok-num"><div className="sw" style={{ borderRadius: 4, background: '#fff', border: '1px solid var(--border-2)' }}/><div className="nm">--radius-sm</div><div className="d">4px · chips, kbd</div></div>
      <div className="tok-num"><div className="sw" style={{ borderRadius: 8, background: '#fff', border: '1px solid var(--border-2)' }}/><div className="nm">--radius-md</div><div className="d">8px · buttons, popovers</div></div>
      <div className="tok-num"><div className="sw" style={{ borderRadius: 12, background: '#fff', border: '1px solid var(--border-2)' }}/><div className="nm">--panel-radius</div><div className="d">12px · panels, cards</div></div>
      <div className="tok-num"><div className="sw" style={{ borderRadius: 999, background: '#fff', border: '1px solid var(--border-2)' }}/><div className="nm">--radius-pill</div><div className="d">999px · chips, badges</div></div>
      <div className="tok-num"><div className="sw" style={{ borderRadius: 8, background: '#fff', boxShadow: '0 1px 2px rgba(20,20,30,0.04), 0 1px 0 rgba(255,255,255,0.6) inset' }}/><div className="nm">--panel-shadow</div><div className="d">Panel float</div></div>
      <div className="tok-num"><div className="sw" style={{ borderRadius: 8, background: '#fff', boxShadow: '0 12px 32px rgba(20,20,30,0.10), 0 2px 6px rgba(20,20,30,0.06)' }}/><div className="nm">--shadow-pop</div><div className="d">Popovers, menus</div></div>
      <div className="tok-num"><div className="sw" style={{ borderRadius: 8, background: '#fff', boxShadow: '0 0 0 3px var(--accent-soft)', border: '1px solid var(--accent-primary)' }}/><div className="nm">--focus-ring</div><div className="d">Accessible focus</div></div>
    </div>

    <div className="dp-sec-h" style={{ marginTop: 24 }}>Sizing &amp; layout</div>
    <div className="tok-grid">
      <Num name="--row-height-desktop" value="40px" d="AttendeeRow desktop"/>
      <Num name="--row-height-mobile" value="56px" d="Stacked mobile row"/>
      <Num name="--touch" value="44px" d="Mobile minimum hit"/>
      <Num name="--sidebar-width" value="260px" d="EventSidebar"/>
      <Num name="--queue-width" value="440px" d="QueuePanel min"/>
      <Num name="--desktop-gap" value="14px" d="Between panels"/>
      <Num name="--mobile-safe-bottom" value="18px" d="Action-bar inset"/>
    </div>

    <div className="dp-sec-h" style={{ marginTop: 24 }}>Spacing scale</div>
    <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
      {[['1','4'], ['2','8'], ['3','10'], ['4','12'], ['5','14'], ['6','16'], ['7','20'], ['8','24'], ['10','32']].map(([k,v]) => (
        <div key={k} style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
          <div style={{ width: parseInt(v), height: 14, background: 'var(--accent-primary)', borderRadius: 2 }}/>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--text-secondary)' }}>--space-{k}</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>{v}px</div>
        </div>
      ))}
    </div>

    <div className="dp-sec-h" style={{ marginTop: 24 }}>Breakpoints</div>
    <div className="tok-grid">
      <Num name="mobile" value="≤ 600" d="Single column, full-screen detail"/>
      <Num name="tablet" value="601–1024" d="Collapsed sidebar, narrowed queue"/>
      <Num name="desktop" value="1025–1599" d="Sidebar + 1 or 2 panels"/>
      <Num name="wide" value="≥ 1600" d="Sidebar + queue + wider detail"/>
    </div>

    <div className="dp-sec-h" style={{ marginTop: 24 }}>Type</div>
    <div className="tok-grid">
      <Num name="--text-xs"   value="10.5px" d="Labels"/>
      <Num name="--text-sm"   value="11.5px" d="Captions, chips"/>
      <Num name="--text-base" value="12.5px" d="Rows, body"/>
      <Num name="--text-md"   value="13px"   d="Inputs, secondary heads"/>
      <Num name="--text-lg"   value="16px"   d="Detail name"/>
      <Num name="--text-xl"   value="19px"   d="Section heads"/>
      <Num name="--text-2xl"  value="22px"   d="Page heads"/>
    </div>
  </div>
);

// ───────── Section 9: G01 Storybook notes ─────────
const SBCard = ({ name, props, variants, states, responsive, sticky, scroll, keyboard, empty, a11y }) => (
  <div className="sb-card">
    <h4>{name}</h4>
    <dl className="grid">
      <dt>Props</dt><dd>{props.map((p, i) => <code key={p+i} style={{ marginRight: 6 }}>{p}</code>)}</dd>
      <dt>Variants</dt><dd>{variants.join(' · ')}</dd>
      <dt>States</dt><dd>{states.join(' · ')}</dd>
      {responsive && <><dt>Responsive</dt><dd>{responsive}</dd></>}
      {sticky && <><dt>Sticky</dt><dd>{sticky}</dd></>}
      {scroll && <><dt>Scroll</dt><dd>{scroll}</dd></>}
      {keyboard && <><dt>Keyboard</dt><dd>{keyboard}</dd></>}
      {empty && <><dt>Empty / loading</dt><dd>{empty}</dd></>}
      <dt>A11y</dt><dd>{a11y}</dd>
    </dl>
  </div>
);

const FrameG01_Storybook = () => (
  <div className="gallery-frame">
    <div className="ttl">SECTION 9 · G01</div>
    <h3>Storybook implementation notes</h3>
    <p className="lead">Each card is the spec for a single React component story file. Props are suggestions sized to the variants this design uses; the AI agent translating these is free to refine.</p>

    <SBCard name="AppShell"
      props={['variant', 'sidebar', 'children']}
      variants={['DesktopListOnly','DesktopSplitWorkspace','Tablet','Mobile']}
      states={['default']}
      responsive="grid-template-columns derives from variant; 260px sidebar collapses to 56px on tablet, removed on mobile"
      a11y={`Top-level <div role="application"> wrap is optional; the actual landmarks come from <nav> in EventSidebar and <main> in the panel container`}
    />
    <SBCard name="EventSidebar"
      props={['variant', 'event', 'activeSection', 'onNavigate', 'collapsed', 'onToggleCollapsed']}
      variants={['Default','ActiveAttendees','NestedSettingsOpen','Collapsed','MobileDrawer']}
      states={['hover','focused','active','expanded']}
      responsive="Collapsed at ≤1024px, opens as a drawer on mobile"
      keyboard="Roving tab-index across nav links; Enter activates; ←/→ collapses/expands a group"
      a11y={'<nav aria-label="Event navigation">; each group is a <ul> with role="group" and aria-labelledby'}
    />
    <SBCard name="FloatingPanel"
      props={['variant','header','footer','children','onScroll']}
      variants={['FullWidthPanel','ListPanel','QueuePanel','DetailPanel','MobileFullScreen','WithStickyHeader','WithStickyFooter','ScrollableBody']}
      states={['default','loading']}
      sticky="Header and footer slots can sticky=true; body holds independent scroll"
      scroll="Only the body scrolls; header/footer stay fixed within the panel"
      a11y="<section aria-labelledby> wired to the title rendered by PanelTopbar"
    />
    <SBCard name="PanelTopbar"
      props={['crumbs','count','actions','onBack']}
      variants={['DesktopListOnly','DesktopQueue','DesktopDetail','MobileList','MobileDetail']}
      states={['default']}
      responsive="Mobile collapses crumb stack into title + meta; <back> appears when there is a parent route"
      a11y={`Breadcrumb is <nav aria-label="Breadcrumb"> with ordered list; current page has aria-current="page"`}
    />
    <SBCard name="AttendeesToolbar"
      props={['search','onSearchChange','filters','onFiltersChange','sort','group','display','onAction']}
      variants={['DesktopDefault','DesktopWithActiveFilters','DesktopFocusedSearch','MobileCollapsed','MobileFiltersOpen','Loading']}
      states={['default','focused-search','filter-popover-open','sort-open','group-open']}
      responsive="Drops Sort/Display buttons into an overflow menu under 640px; chips strip becomes horizontal scroll on mobile"
      keyboard="/ focuses search; Esc clears focus; ⌘K opens command palette (host); Tab cycles toolbar"
      a11y='<div role="toolbar" aria-label="Attendees filters">; each chip is role="button" with aria-pressed'
    />
    <SBCard name="FilterChip"
      props={['kind','label','count','dot','removable','disabled','onRemove']}
      variants={['StatusPending','ItemVip','Related','Removable','Disabled','CountBadge']}
      states={['default','hover','focused','disabled']}
      keyboard="Backspace on focused chip triggers onRemove; Enter toggles; arrow keys move within chips strip"
      a11y={`role="button" with aria-label including dimension and value; remove icon is its own button with aria-label="Remove filter"`}
    />
    <SBCard name="AttendeeGroup"
      props={['group','collapsed','onToggle','onAdd','children']}
      variants={['PendingReviewExpanded','ApprovedExpanded','IssuedCollapsed','CheckedInExpanded','EmptyGroup']}
      states={['expanded','collapsed','hover','focused']}
      keyboard="Enter / Space toggle collapsed; ←/→ jump between groups"
      empty="EmptyGroup renders an inline note instead of an empty <ul>"
      a11y="<section aria-expanded>; group label is the section heading"
    />
    <SBCard name="AttendeeRow"
      props={['attendee','selected','checked','status','tags','relatedCount','variant','onSelect','onToggleChecked']}
      variants={['Default','Hover','Focused','Selected','Checked','Pending','Approved','Issued','CheckedIn','WithVipTag','WithParkingTag','WithRelatedAttendees','Mobile']}
      states={['default','hover','focused','selected','checked','disabled']}
      responsive="Mobile collapses ID column, stacks name/section above status + meta pills, raises height to var(--row-height-mobile)"
      keyboard="↑/↓ move within group, ⏎ opens the workspace, Space toggles check, ⌘↵ approves"
      a11y={'<div role="button" aria-selected aria-checked tabindex="0">; checkbox has its own <input type="checkbox" aria-labelledby>'}
    />
    <SBCard name="StatusBadge / StatusIcon"
      props={['status','label?']}
      variants={['PendingReview','Pending','Approved','Issued','CheckedIn','Declined','Revoked','PartiallyIssued','Neutral']}
      states={['default']}
      a11y="Icon variant carries aria-label='Pending review'; badge label is the visible text"
    />
    <SBCard name="AttendeeDetailHeader"
      props={['attendee','status','tags','related','onClose','onMore']}
      variants={['DesktopPending','DesktopApproved','DesktopCheckedIn','Compact','MobilePending','WithRelatedAttendees']}
      states={['default','loading']}
      responsive="Compact drops avatar size, mobile stacks pills below name"
      a11y={`<header> region; close button has aria-label="Close attendee"`}
    />
    <SBCard name="DetailTabs"
      props={['active','counts','onChange']}
      variants={['OverviewActive','NotesActive','ActivityActive','WithCountBadges','Mobile']}
      states={['active','hover','focused']}
      keyboard="←/→ move active tab; Home/End jump to first/last; ⌘+1..4 jump by index"
      a11y={`role="tablist"; each tab role="tab" with aria-controls and aria-selected`}
    />
    <SBCard name="QuickFields"
      props={['fields','variant','onEdit','readOnly']}
      variants={['CompleteData','MissingOptionalFields','Editable','ReadOnly','MobileStacked']}
      states={['default','editing','saving','error']}
      responsive="Two-column → single-column at ≤640px"
      empty="Optional fields render '— Not provided' in --text-quiet italic"
      a11y="<dl> with <dt> labels; editable swaps in <input> with explicit <label>"
    />
    <SBCard name="AssignedItemsSection"
      props={['items','onAssign','variant']}
      variants={['Empty','PendingItems','ApprovedItems','PartiallyIssuedItems','AllIssued','MobileStacked']}
      states={['default','loading','error']}
      empty="EmptyState 'NoAssignedItems' inline with primary 'Assign item' CTA"
      a11y='<section aria-labelledby="assigned-items">; +Assign is a regular button'
    />
    <SBCard name="AssignedItemRow"
      props={['item','expanded','onExpand','onMore','readOnly','editable']}
      variants={['VipCredentialPending','ParkingPassPartiallyIssued','MealVoucherApproved','Declined','Expanded','Collapsed','Editable','ReadOnly','Mobile']}
      states={['default','expanded','editing','declined','loading']}
      keyboard="Enter expands/collapses; Esc collapses; M opens more menu"
      a11y={`<div role="group"> with aria-expanded; more button has aria-haspopup`}
    />
    <SBCard name="IssuedItemRow"
      props={['issued','name','meta','download','onIssue']}
      variants={['NotIssued','Issued','Downloadable','WithIssueMetadata','Mobile']}
      states={['default','loading','error']}
      a11y="Checkbox-like; not-issued state is a checkbox, issued state is a non-actionable 'done' indicator"
    />
    <SBCard name="DetailActionBar"
      props={['variant','primary','secondary','onAction','disabled','loading']}
      variants={['PendingReviewDesktop','PendingReviewMobileSticky','ApprovedDesktop','ReadOnly','Loading']}
      states={['default','disabled','loading']}
      sticky="bottom: 0 within FloatingPanel; safe-area inset on mobile"
      keyboard="⌘↵ triggers primary; Esc triggers secondary cancel; primary button has focus-visible ring"
      a11y='role="group" aria-label="Attendee decisions"'
    />
    <SBCard name="EmptyState"
      props={['variant','title?','description?','actions?']}
      variants={['NoAttendeeSelected','NoAttendeesFound','NoNotes','NoActivity','NoAssignedItems']}
      states={['default']}
      a11y="Heading-level matches surrounding container; actions are real buttons"
    />
    <SBCard name="SkeletonState"
      props={['variant','rows?']}
      variants={['AttendeeListLoading','AttendeeDetailLoading','ToolbarLoading','MobileDetailLoading']}
      states={['default']}
      a11y={`aria-busy="true" on the container being replaced; aria-hidden on the skeleton bars themselves`}
    />
  </div>
);

Object.assign(window, {
  FrameD01_Interaction, FrameE01_States, FrameF01_Tokens, FrameG01_Storybook,
});
