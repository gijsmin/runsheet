// attendees-canvas-frames-gallery.jsx
// Section 4 (Component inventory) + Section 5 (Component variants C01–C18).

// ───────── Section 4: Inventory ─────────
const InvCard = ({ nm, h, purpose, variants, where, tags, preview }) => (
  <div className="inv-card">
    <div className="h">
      <span className="nm">{nm}</span>
      <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{h}</span>
      <span className="grow"/>
      <span className="tags">
        {tags && tags.map(t => <span key={t.label} className={`tag ${t.on ? 'on' : ''}`}>{t.label}</span>)}
      </span>
    </div>
    <p className="purpose">{purpose}</p>
    <div className="preview">{preview}</div>
    <dl className="kv">
      <dt>Variants</dt><dd>{variants}</dd>
      <dt>Used in</dt><dd>{where}</dd>
    </dl>
  </div>
);

const FrameInventory = () => (
  <div className="gallery-frame">
    <div className="ttl">SECTION 4</div>
    <h3>Component inventory</h3>
    <p className="lead">Every major UI block, what it does and where it appears. Each card shows a small live preview using the same CSS classes the product screens use, so a Storybook story can ship the same markup. Tags call out responsiveness, sticky behaviour and keyboard wiring.</p>

    <div className="inv-grid">
      <InvCard
        nm="AppShell" h="App-level frame"
        purpose="Outermost layout. Composes EventSidebar with a content area of one or two FloatingPanels."
        variants="DesktopListOnly · DesktopSplitWorkspace · Tablet · Mobile"
        where="Every attendees frame (A01–A04, B01–B05)"
        tags={[{ label: 'responsive', on: true }]}
        preview={<div style={{ display: 'grid', gridTemplateColumns: '20px 1fr 1fr', gap: 4, width: 180 }}>
          <div style={{ background: '#EAEAEE', height: 48, borderRadius: 4 }}/>
          <div style={{ background: '#fff', border:'1px solid var(--border-2)', height: 48, borderRadius: 4 }}/>
          <div style={{ background: '#fff', border:'1px solid var(--border-2)', height: 48, borderRadius: 4 }}/>
        </div>}
      />
      <InvCard
        nm="EventSidebar" h="Workspace navigation"
        purpose="Event-scoped left rail with Access, Operations and Settings groups. Collapses on tablet, drawer on mobile."
        variants="Default · ActiveAttendees · NestedSettingsOpen · Collapsed · MobileDrawer"
        where="AppShell"
        tags={[{ label: 'responsive', on: true }, { label: 'keyboard', on: true }]}
        preview={<div style={{ display: 'flex', flexDirection: 'column', gap: 3, width: 140 }}>
          {[1,2,3,4].map(i => <div key={i} style={{ display:'flex', alignItems:'center', gap: 6, padding: '4px 6px', background: i === 2 ? 'rgba(0,0,0,0.06)' : 'transparent', borderRadius: 4, fontSize: 11 }}>
            <span style={{ width: 8, height: 8, background: 'var(--text-quiet)', borderRadius: 2 }}/>
            <span style={{ flex: 1, height: 6, background: 'var(--panel-bg-3)', borderRadius: 2 }}/>
          </div>)}
        </div>}
      />
      <InvCard
        nm="FloatingPanel" h="Surface primitive"
        purpose="Rounded panel that holds list, queue or detail content. Subtle shadow, white background, independent scroll."
        variants="FullWidthPanel · ListPanel · QueuePanel · DetailPanel · MobileFullScreen · WithStickyHeader · WithStickyFooter · ScrollableBody"
        where="All product screens"
        tags={[{ label: 'sticky', on: true }, { label: 'scroll', on: true }]}
        preview={<div style={{ background:'#fff', border:'1px solid var(--border-2)', borderRadius: 8, width: 200, height: 64, boxShadow: 'var(--panel-shadow)' }}/>}
      />
      <InvCard
        nm="AttendeesPageLayout" h="Page composer"
        purpose="Glues PanelTopbar + AttendeesToolbar + list/group/row body. Owns selection model + URL state."
        variants="ListOnly · Split · Empty · Loading"
        where="A01–A04"
        tags={[]}
        preview={<div style={{ width: 200, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ height: 14, background: '#fff', border:'1px solid var(--border-2)', borderRadius: 3 }}/>
          <div style={{ height: 14, background: 'var(--panel-bg-2)', border:'1px solid var(--border-2)', borderRadius: 3 }}/>
          <div style={{ height: 28, background: '#fff', border:'1px solid var(--border-2)', borderRadius: 3 }}/>
        </div>}
      />
      <InvCard
        nm="PanelTopbar" h="Panel-level chrome"
        purpose="Breadcrumb + count + per-panel actions. One per FloatingPanel."
        variants="DesktopListOnly · DesktopQueue · DesktopDetail · MobileList · MobileDetail"
        where="Every FloatingPanel"
        tags={[]}
        preview={<div style={{ width: 240 }}><PanelTopbar crumbs={[{ label:'Attendees' },{ label:'Guests', active: true }]} count={10} right={null}/></div>}
      />
      <InvCard
        nm="AttendeesToolbar" h="Search + filter + sort"
        purpose="One-row search and filter/sort/group/display chrome, plus an active-filters strip when chips are present."
        variants="DesktopDefault · DesktopWithActiveFilters · DesktopFocusedSearch · MobileCollapsed · MobileFiltersOpen · Loading"
        where="List + Queue panels"
        tags={[{ label: 'responsive', on: true }, { label: 'keyboard', on: true }]}
        preview={<div style={{ width: 240 }}><AttendeesToolbar activeFilters={[{ k:'Status', label:'Pending', dot:'pending' }]}/></div>}
      />
      <InvCard
        nm="FilterChip" h="Active-filter token"
        purpose="A removable, optionally counted token displayed in the toolbar's chips row or in mobile filter sheets."
        variants="StatusPending · ItemVip · Related · Removable · Disabled · CountBadge"
        where="AttendeesToolbar, MobileFilters"
        tags={[{ label: 'keyboard', on: true }]}
        preview={<><span className="chip"><i className="dot pending"/>Pending<span className="x"><I.x/></span></span><span className="chip"><I.vip/>VIP</span></>}
      />
      <InvCard
        nm="AttendeeGroup" h="Status grouping"
        purpose="Coloured section header with count, collapse caret and inline 'add to group' action."
        variants="PendingReviewExpanded · ApprovedExpanded · IssuedCollapsed · CheckedInExpanded · EmptyGroup"
        where="List + Queue panels"
        tags={[{ label: 'keyboard', on: true }]}
        preview={<div style={{ width: 220 }}><AttendeeGroup group={GROUPS[0]}/></div>}
      />
      <InvCard
        nm="AttendeeRow" h="List row"
        purpose="One attendee — checkbox, status icon, ID, identity cluster and right-side metadata pills. Doubles as queue row (compact)."
        variants="Default · Hover · Focused · Selected · Checked · Pending · Approved · Issued · CheckedIn · WithVipTag · WithParkingTag · WithRelatedAttendees · Mobile"
        where="List + Queue panels (D + M)"
        tags={[{ label: 'responsive', on: true }, { label: 'keyboard', on: true }]}
        preview={<div style={{ width: 240 }}><AttendeeRow a={byId('AT-1248')}/></div>}
      />
      <InvCard
        nm="StatusBadge + StatusIcon" h="Status visualisation"
        purpose="A coloured pill with a label (cards, headers) or its iconic-dot counterpart (dense rows). Same status taxonomy."
        variants="PendingReview · Pending · Approved · Issued · CheckedIn · Declined · Revoked · PartiallyIssued · Neutral"
        where="Rows, group heads, detail headers, item rows"
        tags={[]}
        preview={<><StatusBadge status="pending"/><StatusBadge status="approved"/><StatusBadge status="checked-in"/><StatusIcon status="pending"/><StatusIcon status="approved"/></>}
      />
      <InvCard
        nm="AttendeeDetailPanel" h="Workspace panel"
        purpose="Composite — header + tabs + body + sticky action bar. Always lives beside the queue; never modal."
        variants="PendingReview · Approved · Issued · CheckedIn · ReadOnly · Loading"
        where="A02, A03 batch detail (optional), B02, B04"
        tags={[{ label: 'sticky', on: true }, { label: 'scroll', on: true }]}
        preview={<div style={{ background: '#fff', border:'1px solid var(--border-2)', borderRadius: 8, width: 220, height: 80, display:'flex', flexDirection:'column' }}>
          <div style={{ flex: 1, padding: 6, fontSize: 9 }}>Detail body</div>
          <div style={{ height: 18, borderTop: '1px solid var(--border-2)', background: 'var(--panel-bg-2)' }}/>
        </div>}
      />
      <InvCard
        nm="AttendeeDetailHeader" h="Identity header"
        purpose="Avatar, name, section, ID, status badge, key item pills and quick actions. Compact on tablet, vertical on mobile."
        variants="DesktopPending · DesktopApproved · DesktopCheckedIn · Compact · MobilePending · WithRelatedAttendees"
        where="AttendeeDetailPanel"
        tags={[{ label: 'responsive', on: true }]}
        preview={<div style={{ width: 240 }}><AttendeeDetailHeader a={byId('AT-1248')} compact actions={false}/></div>}
      />
      <InvCard
        nm="DetailTabs" h="Detail navigation"
        purpose="Overview / Items / Notes / Activity. Tab counts use the badge style; mobile becomes a horizontally-scrolling strip."
        variants="OverviewActive · NotesActive · ActivityActive · WithCountBadges · Mobile"
        where="AttendeeDetailPanel"
        tags={[{ label: 'keyboard', on: true }]}
        preview={<div style={{ width: 240 }}><DetailTabs active="Overview" counts={{ items: 3, notes: 1, activity: 6 }}/></div>}
      />
      <InvCard
        nm="QuickFields" h="Editable data grid"
        purpose="Two-column key/value grid for the most-edited attendee fields. Stacks to one column on mobile."
        variants="CompleteData · MissingOptionalFields · Editable · ReadOnly · MobileStacked"
        where="AttendeeDetailPanel · Overview tab"
        tags={[{ label: 'responsive', on: true }]}
        preview={<div style={{ width: 220 }}><QuickFields/></div>}
      />
      <InvCard
        nm="AssignedItemsSection" h="Credentials, parking, meals"
        purpose="Lists the items attached to an attendee. Each row shows item, status badge and an overflow menu."
        variants="Empty · PendingItems · ApprovedItems · PartiallyIssuedItems · AllIssued · MobileStacked"
        where="AttendeeDetailPanel · Overview/Items tabs"
        tags={[]}
        preview={<div style={{ width: 240 }}><div className="aitems"><div className="aitem"><span className="ic"><I.vip/></span><div className="info"><div className="nm">VIP credential</div></div><StatusBadge status="pending"/><button className="more"><I.more/></button></div></div></div>}
      />
      <InvCard
        nm="AssignedItemRow" h="Single item row"
        purpose="One credential/pass/voucher. Includes inline status, metadata and expand-to-edit."
        variants="VipCredentialPending · ParkingPassPartiallyIssued · MealVoucherApproved · Declined · Expanded · Collapsed · Editable · ReadOnly · Mobile"
        where="AssignedItemsSection"
        tags={[]}
        preview={<div style={{ width: 240 }}><div className="aitems"><div className="aitem"><span className="ic"><I.parking/></span><div className="info"><div className="nm">Parking pass</div><div className="meta">Lot A · Saturday</div></div><StatusBadge status="partial"/><button className="more"><I.more/></button></div></div></div>}
      />
      <InvCard
        nm="IssuedItemRow" h="Issuance checklist"
        purpose="Used inside an item's expanded detail to show what physical artifacts have been issued and to whom."
        variants="NotIssued · Issued · Downloadable · WithIssueMetadata · Mobile"
        where="AssignedItemRow expanded"
        tags={[]}
        preview={<div style={{ width: 240, background: '#fff', border:'1px solid var(--border-2)', borderRadius: 8, overflow:'hidden' }}>
          <div className="iitem issued"><span className="check"><I.check/></span><div><div className="nm">Lanyard · VIP</div><div className="meta">#VIP-0421 · 17 Jun, 09:12</div></div><button className="dl"><I.download/></button></div>
          <div className="iitem"><span className="check"/><div><div className="nm">Hospitality wristband</div><div className="meta">Not yet issued</div></div></div>
        </div>}
      />
      <InvCard
        nm="DetailActionBar" h="Sticky decisions"
        purpose="Bottom-anchored decision bar — primary action sized to status. Mobile becomes a 2-button safe-area-padded bar."
        variants="PendingReviewDesktop · PendingReviewMobileSticky · ApprovedDesktop · ReadOnly · Loading"
        where="AttendeeDetailPanel foot"
        tags={[{ label: 'sticky', on: true }]}
        preview={<div style={{ width: 240 }}><DetailActionBar/></div>}
      />
      <InvCard
        nm="EmptyState" h="Calm fallback"
        purpose="Reusable 'nothing here' for the right-panel, list, items, notes and activity."
        variants="NoAttendeeSelected · NoAttendeesFound · NoNotes · NoActivity · NoAssignedItems"
        where="Anywhere the data set can be empty"
        tags={[]}
        preview={<div style={{ width: 240 }}><EmptyState variant="NoNotes"/></div>}
      />
      <InvCard
        nm="SkeletonState" h="Loading placeholder"
        purpose="Matches the layout of whatever it replaces — row, detail, toolbar, mobile detail."
        variants="AttendeeListLoading · AttendeeDetailLoading · ToolbarLoading · MobileDetailLoading"
        where="During async loads"
        tags={[]}
        preview={<div style={{ width: 240 }}><SkeletonState variant="ToolbarLoading"/></div>}
      />
    </div>
  </div>
);

// ───────── Section 5: Component variants ─────────
// Each frame is a Storybook canvas: light bg, labelled stages, real data, no UI annotation overlays inside the actual component preview.

const Stage = ({ label, children, app, tight, col, style }) => (
  <div className="gvar" style={style}>
    <div className="label"><span className="dot"/>{label}</div>
    <div className={`stage ${app ? 'app' : ''} ${tight ? 'tight' : ''} ${col ? 'col' : ''}`}>{children}</div>
  </div>
);

const SectionFrame = ({ id, ttl, lead, children }) => (
  <div className="gallery-frame">
    <div className="ttl">{id}</div>
    <h3>{ttl}</h3>
    <p className="lead">{lead}</p>
    {children}
  </div>
);

// ───── C01 AppShell
const FrameC01_AppShell = () => (
  <SectionFrame id="C01 · APPSHELL" ttl="AppShell" lead="Two-column desktop, narrows on tablet, collapses to single column on mobile. The shell never shows an empty placeholder panel.">
    <div className="gallery-row">
      <Stage label="DesktopListOnly" app><div className="shell"><EventSidebar variant="Default"/><div className="main"><div className="panel"><div className="ptop"><span className="crumb active">List</span></div></div></div></div></Stage>
      <Stage label="DesktopSplitWorkspace" app><div className="shell split"><EventSidebar variant="ActiveAttendees"/><div className="main" style={{ display: 'grid', gridTemplateColumns: '120px 1fr', gap: 8 }}><div className="panel"><div className="ptop"><span className="crumb active">Queue</span></div></div><div className="panel"><div className="ptop"><span className="crumb active">Detail</span></div></div></div></div></Stage>
      <Stage label="Tablet" app><div className="shell tablet"><EventSidebar variant="Collapsed"/><div className="main"><div className="panel"><div className="ptop"><span className="crumb active">List</span></div></div></div></div></Stage>
      <Stage label="Mobile" app style={{ width: 240 }}><div className="shell mobile" style={{ width:'100%' }}><div className="m-shell"><div className="m-topbar"><button className="back"><I.back/></button><span className="ttl">Guests</span></div><div style={{ flex: 1, background: 'var(--panel-bg-2)' }}/><div className="m-bnav" style={{ paddingBottom: 6 }}><div className="item active"><I.users/></div><div className="item"><I.gate/></div><div className="item"><I.brief/></div></div></div></div></Stage>
    </div>
  </SectionFrame>
);

// ───── C02 EventSidebar
const FrameC02_EventSidebar = () => (
  <SectionFrame id="C02 · EVENTSIDEBAR" ttl="EventSidebar" lead="Event-scoped left rail. Each variant shows a different opened/active configuration, plus the collapsed and mobile-drawer forms.">
    <div className="gallery-row">
      {['Default','ActiveAttendees','NestedSettingsOpen','Collapsed','MobileDrawer'].map(v => (
        <Stage key={v} label={v} style={{ minWidth: v === 'Collapsed' ? 120 : 240 }}>
          <div style={{ height: 380, width: v === 'Collapsed' ? 60 : 220, background: 'var(--app-bg)', borderRadius: 8, overflow: 'hidden', border: '1px solid var(--border-2)' }}>
            <EventSidebar variant={v}/>
          </div>
        </Stage>
      ))}
    </div>
  </SectionFrame>
);

// ───── C03 FloatingPanel
const FrameC03_FloatingPanel = () => {
  const wrap = (children, h = 200) => <div style={{ width: 280, height: h, padding: 8, background: 'var(--app-bg)', borderRadius: 8, border:'1px solid var(--border-2)' }}>{children}</div>;
  return (
    <SectionFrame id="C03 · FLOATINGPANEL" ttl="FloatingPanel" lead="The white rounded panel everything sits inside. These variants change which header/body/footer slots are sticky.">
      <div className="gallery-row">
        <Stage label="FullWidthPanel">{wrap(<div className="panel" style={{ width:'100%', height:'100%' }}><div className="ptop"><span className="crumb active">Guests</span><div className="grow"/><button className="icon-btn"><I.more/></button></div><div className="panel-body pad" style={{ color: 'var(--text-muted)', fontSize: 11 }}>Body</div></div>)}</Stage>
        <Stage label="ListPanel">{wrap(<div className="panel" style={{ width:'100%', height:'100%' }}><div className="ptop"><span className="crumb active">List</span></div><div className="panel-body" style={{ padding: 8 }}><div style={{ height: 24, background: 'var(--panel-bg-2)', borderRadius: 4, marginBottom: 4 }}/><div style={{ height: 24, background: 'var(--panel-bg-2)', borderRadius: 4, marginBottom: 4 }}/><div style={{ height: 24, background: 'var(--panel-bg-2)', borderRadius: 4 }}/></div></div>)}</Stage>
        <Stage label="QueuePanel">{wrap(<div className="panel" style={{ width:'100%', height:'100%' }}><div className="ptop"><span className="crumb active">Queue</span><div className="grow"/><span className="crumb-count">10</span></div><div className="panel-body" style={{ padding: 8 }}><div style={{ height: 20, background: 'rgba(94,106,210,0.09)', borderLeft: '2px solid var(--accent-primary)', borderRadius: 4, marginBottom: 4 }}/><div style={{ height: 20, background: 'var(--panel-bg-2)', borderRadius: 4, marginBottom: 4 }}/></div></div>)}</Stage>
        <Stage label="DetailPanel">{wrap(<div className="panel" style={{ width:'100%', height:'100%' }}><div className="dp-head compact" style={{ padding: '8px 10px' }}><Av name="Lina Brandt" size={24}/><div className="info"><div className="nm" style={{ fontSize: 12 }}>Lina Brandt</div><div className="sub" style={{ fontSize: 10 }}>AT-1248</div></div></div><div className="panel-body" style={{ padding: 8, fontSize: 11, color:'var(--text-muted)' }}>Workspace body</div><div className="actbar" style={{ padding: 8 }}><div className="grow"/><button className="btn primary sm">Approve</button></div></div>)}</Stage>
        <Stage label="MobileFullScreen">{wrap(<div className="m-shell" style={{ height:'100%' }}><div className="m-topbar" style={{ height: 32 }}><button className="back"><I.back/></button><span className="ttl" style={{ fontSize: 12 }}>Detail</span></div><div style={{ flex: 1, background: 'var(--panel-bg-2)', fontSize: 10, color: 'var(--text-muted)', display:'grid', placeItems:'center' }}>Body</div><div className="m-actbar" style={{ padding: 6 }}><button className="btn primary sm" style={{ flex: 1 }}>Approve</button></div></div>, 240)}</Stage>
        <Stage label="WithStickyHeader">{wrap(<div className="panel" style={{ width:'100%', height:'100%' }}><div className="ptop" style={{ background: '#fff', boxShadow: '0 1px 0 var(--border-2)' }}><span className="crumb active">Header</span><span className="kbd" style={{ marginLeft: 6 }}>sticky</span></div><div className="panel-body pad" style={{ color: 'var(--text-muted)', fontSize: 11 }}>scrollable body</div></div>)}</Stage>
        <Stage label="WithStickyFooter">{wrap(<div className="panel" style={{ width:'100%', height:'100%' }}><div className="ptop"><span className="crumb active">Detail</span></div><div className="panel-body pad" style={{ color: 'var(--text-muted)', fontSize: 11 }}>scrollable body</div><div className="actbar" style={{ padding: 8, boxShadow: '0 -1px 0 var(--border-2)' }}><div className="grow"/><button className="btn sm">Action</button><span className="kbd">sticky</span></div></div>)}</Stage>
        <Stage label="ScrollableBody">{wrap(<div className="panel" style={{ width:'100%', height:'100%' }}><div className="ptop"><span className="crumb active">Long body</span></div><div className="panel-body" style={{ padding: 8, display: 'flex', flexDirection: 'column', gap: 4 }}>{Array.from({ length: 12 }).map((_,i) => <div key={i} style={{ height: 18, background: 'var(--panel-bg-2)', borderRadius: 4 }}/>)}</div></div>)}</Stage>
      </div>
    </SectionFrame>
  );
};

// ───── C04 PanelTopbar
const FrameC04_PanelTopbar = () => (
  <SectionFrame id="C04 · PANELTOPBAR" ttl="PanelTopbar" lead="Per-panel chrome. Crumbs scope to that panel's job: the list shows the page path; the queue truncates; the detail shows attendee identity and exit.">
    <div className="gallery-row col">
      <Stage label="DesktopListOnly"><div style={{ width: 600 }}><PanelTopbar crumbs={[{ label:'Mainstage Fest 2026' },{ label:'Attendees' },{ label:'Guests', active: true }]} count={128} right={<button className="create-btn">New attendee <span className="kbd">N</span></button>}/></div></Stage>
      <Stage label="DesktopQueue"><div style={{ width: 380 }}><PanelTopbar crumbs={[{ label:'Attendees' },{ label:'Guests', active: true }]} count={10} right={<button className="icon-btn"><I.more/></button>}/></div></Stage>
      <Stage label="DesktopDetail"><div style={{ width: 540 }}><div className="ptop" data-component="PanelTopbar" data-variant="DesktopDetail"><div className="crumbs"><span className="crumb">Guests</span><span className="crumb-sep"><I.caret/></span><span className="crumb active">Lina Brandt</span><span className="crumb-count">AT-1248</span></div><div className="grow"/><button className="icon-btn bordered"><I.open/></button><button className="icon-btn bordered"><I.more/></button></div></div></Stage>
      <Stage label="MobileList"><div style={{ width: 320 }}><div className="m-topbar"><button className="back"><I.back/></button><div style={{ flex: 1 }}><div className="ttl">Guests</div><div className="meta">Mainstage Fest 2026</div></div><button className="icon-btn"><I.search/></button><button className="icon-btn"><I.filter/></button></div></div></Stage>
      <Stage label="MobileDetail"><div style={{ width: 320 }}><div className="m-topbar"><button className="back"><I.back/></button><div style={{ flex: 1 }}><div className="ttl">Lina Brandt</div><div className="meta">AT-1248</div></div><button className="icon-btn"><I.brief/></button><button className="icon-btn"><I.more/></button></div></div></Stage>
    </div>
  </SectionFrame>
);

// ───── C05 AttendeesToolbar
const FrameC05_Toolbar = () => (
  <SectionFrame id="C05 · ATTENDEESTOOLBAR" ttl="AttendeesToolbar" lead="Search + Filter / Sort / Group / Display. Acts as the entry point for every list-shaping action.">
    <div className="gallery-row col">
      <Stage label="DesktopDefault"><div style={{ width: 720 }}><AttendeesToolbar/></div></Stage>
      <Stage label="DesktopWithActiveFilters"><div style={{ width: 720 }}><AttendeesToolbar activeFilters={[{ k:'Status', label:'Pending review', dot:'pending' }, { k:'Item', label:'VIP credential', dot:'checked-in' }, { k:'Window', label:'This week' }]}/></div></Stage>
      <Stage label="DesktopFocusedSearch"><div style={{ width: 720 }}><AttendeesToolbar searchValue="lina" searchFocused/></div></Stage>
      <Stage label="MobileCollapsed"><div style={{ width: 320 }}><div className="m-search"><div className="tb-search" style={{ maxWidth: 'none' }}><span className="ic-l"><I.search/></span><input placeholder="Search guests" readOnly/></div></div><div className="m-chiprow"><span className="chip"><i className="dot pending"/>Pending</span><span className="chip"><I.vip/>VIP</span><span className="chip"><I.parking/>Parking</span></div></div></Stage>
      <Stage label="MobileFiltersOpen"><div style={{ width: 320 }}><div className="m-sheet" style={{ position: 'relative' }}><div className="handle"/><div className="head"><span className="ttl">Filters</span><button className="clear-all">Clear</button></div><div className="body" style={{ paddingTop: 6 }}><h5>Status</h5><div style={{ display: 'flex', flexWrap:'wrap', gap: 6 }}><span className="chip" style={{ background:'var(--accent-soft)', color:'var(--accent-soft-fg)', borderColor:'rgba(94,106,210,0.2)' }}><i className="dot pending"/>Pending<span className="ct">3</span></span><span className="chip"><i className="dot approved"/>Approved<span className="ct">2</span></span></div></div></div></div></Stage>
      <Stage label="Loading"><div style={{ width: 720 }}><SkeletonState variant="ToolbarLoading"/></div></Stage>
    </div>
  </SectionFrame>
);

// ───── C06 FilterChip
const FrameC06_Chip = () => (
  <SectionFrame id="C06 · FILTERCHIP" ttl="FilterChip" lead="The chips strip and the in-popover items use the same atoms. Counts and remove-icons are wired the same on every variant.">
    <div className="gallery-row">
      <Stage label="StatusPending"><span className="chip"><i className="dot pending"/><span className="k">Status:</span>Pending review<span className="x"><I.x/></span></span></Stage>
      <Stage label="ItemVip"><span className="chip"><I.vip/><span className="k">Item:</span>VIP credential<span className="x"><I.x/></span></span></Stage>
      <Stage label="Related"><span className="chip"><I.users/><span className="k">Related:</span>Brandt family<span className="x"><I.x/></span></span></Stage>
      <Stage label="Removable"><span className="chip"><i className="dot approved"/>Approved<span className="x"><I.x/></span></span></Stage>
      <Stage label="Disabled"><span className="chip disabled"><i className="dot revoked"/>Revoked<span className="x"><I.x/></span></span></Stage>
      <Stage label="CountBadge"><span className="chip count-badge"><i className="dot checked-in"/>Checked in<span className="ct">38</span></span></Stage>
    </div>
  </SectionFrame>
);

// ───── C07 AttendeeGroup
const FrameC07_Group = () => (
  <SectionFrame id="C07 · ATTENDEEGROUP" ttl="AttendeeGroup" lead="Status-tinted group bands that own the list's vertical rhythm. The colour comes from the status taxonomy — no decorative accents.">
    <div className="gallery-row col">
      <Stage label="PendingReviewExpanded"><div style={{ width: 600, background:'#fff', border:'1px solid var(--border-2)', borderRadius: 8, overflow:'hidden' }}><AttendeeGroup group={GROUPS[0]}>{GROUPS[0].ids.slice(0,2).map(id => <AttendeeRow key={id} a={byId(id)}/>)}</AttendeeGroup></div></Stage>
      <Stage label="ApprovedExpanded"><div style={{ width: 600, background:'#fff', border:'1px solid var(--border-2)', borderRadius: 8, overflow:'hidden' }}><AttendeeGroup group={GROUPS[1]}>{GROUPS[1].ids.map(id => <AttendeeRow key={id} a={byId(id)}/>)}</AttendeeGroup></div></Stage>
      <Stage label="IssuedCollapsed"><div style={{ width: 600, background:'#fff', border:'1px solid var(--border-2)', borderRadius: 8, overflow:'hidden' }}><AttendeeGroup group={GROUPS[2]} collapsed/></div></Stage>
      <Stage label="CheckedInExpanded"><div style={{ width: 600, background:'#fff', border:'1px solid var(--border-2)', borderRadius: 8, overflow:'hidden' }}><AttendeeGroup group={GROUPS[3]}>{GROUPS[3].ids.map(id => <AttendeeRow key={id} a={byId(id)}/>)}</AttendeeGroup></div></Stage>
      <Stage label="EmptyGroup"><div style={{ width: 600, background:'#fff', border:'1px solid var(--border-2)', borderRadius: 8, overflow:'hidden' }}><AttendeeGroup group={{ key: 'declined', label: 'Declined', count: 0, ids: [] }} empty/></div></Stage>
    </div>
  </SectionFrame>
);

// ───── C08 AttendeeRow
const FrameC08_Row = () => {
  const a = byId('AT-1248');
  const stage = (label, content) => <Stage label={label} col><div style={{ width: 720, background:'#fff', border:'1px solid var(--border-2)', borderRadius: 8, overflow:'hidden' }}>{content}</div></Stage>;
  return (
    <SectionFrame id="C08 · ATTENDEEROW" ttl="AttendeeRow" lead="One row, every state. Selection, focus and check use orthogonal channels so a row can be focused but unselected, or checked but unselected.">
      <div className="gallery-row col">
        {stage('Default',     <AttendeeRow a={byId('AT-1239')}/>)}
        {stage('Hover',       <AttendeeRow a={a} hover/>)}
        {stage('Focused',     <AttendeeRow a={a} focused/>)}
        {stage('Selected',    <AttendeeRow a={a} selected/>)}
        {stage('Checked',     <AttendeeRow a={a} checked/>)}
        {stage('Pending',     <AttendeeRow a={byId('AT-1244')}/>)}
        {stage('Approved',    <AttendeeRow a={byId('AT-1239')}/>)}
        {stage('Issued',      <AttendeeRow a={byId('AT-1228')}/>)}
        {stage('CheckedIn',   <AttendeeRow a={byId('AT-1218')}/>)}
        {stage('WithVipTag',  <AttendeeRow a={{ ...byId('AT-1235'), items: ['vip'] }}/>)}
        {stage('WithParkingTag', <AttendeeRow a={{ ...byId('AT-1235'), items: ['parking'] }}/>)}
        {stage('WithRelatedAttendees', <AttendeeRow a={a} withRelated/>)}
      </div>
      <div className="gallery-row">
        <Stage label="Mobile" style={{ minWidth: 360 }}><div style={{ width: 340, background:'#fff', border:'1px solid var(--border-2)', borderRadius: 8, overflow:'hidden' }}><AttendeeRow a={a} mobile/><AttendeeRow a={byId('AT-1235')} mobile/></div></Stage>
      </div>
    </SectionFrame>
  );
};

// ───── C09 StatusBadge + StatusIcon
const FrameC09_Status = () => {
  const statuses = ['pending','approved','issued','checked-in','declined','partial','revoked','neutral'];
  const labels = { pending: 'Pending review' };
  return (
    <SectionFrame id="C09 · STATUS" ttl="StatusBadge + StatusIcon" lead="Both atoms share a single taxonomy. The badge is for headers and cards; the icon is for dense list rows where the label would crowd everything else.">
      <div className="gallery-row tight">
        {statuses.map(s => (
          <Stage key={s} label={s.replace('-', '')}><StatusBadge status={s} label={labels[s]}/></Stage>
        ))}
      </div>
      <div className="gallery-row tight">
        {statuses.filter(s => s !== 'neutral').map(s => (
          <Stage key={s+'i'} label={`Icon · ${s}`}><StatusIcon status={s}/></Stage>
        ))}
      </div>
    </SectionFrame>
  );
};

// ───── C10 AttendeeDetailHeader
const FrameC10_DetailHeader = () => {
  const stage = (label, a, props={}) => <Stage label={label}><div style={{ width: 540, background:'#fff', border:'1px solid var(--border-2)', borderRadius: 8, overflow:'hidden' }}><AttendeeDetailHeader a={a} {...props}/></div></Stage>;
  return (
    <SectionFrame id="C10 · ATTENDEEDETAILHEADER" ttl="AttendeeDetailHeader" lead="Identity-first header. The pills row is built from the same Meta/StatusBadge atoms used in the list row.">
      <div className="gallery-row col">
        {stage('DesktopPending',     byId('AT-1248'))}
        {stage('DesktopApproved',    byId('AT-1235'))}
        {stage('DesktopCheckedIn',   byId('AT-1218'))}
        {stage('Compact',            byId('AT-1244'), { compact: true })}
        {stage('WithRelatedAttendees', byId('AT-1248'), { related: true })}
      </div>
      <div className="gallery-row">
        <Stage label="MobilePending" style={{ minWidth: 360 }}><div style={{ width: 340, background:'#fff', border:'1px solid var(--border-2)', borderRadius: 8, overflow:'hidden' }}><AttendeeDetailHeader a={byId('AT-1248')} compact actions={false}/></div></Stage>
      </div>
    </SectionFrame>
  );
};

// ───── C11 DetailTabs
const FrameC11_Tabs = () => {
  const stage = (label, active, counts) => <Stage label={label}><div style={{ width: 480, background:'#fff', border:'1px solid var(--border-2)', borderRadius: 8 }}><DetailTabs active={active} counts={counts}/></div></Stage>;
  return (
    <SectionFrame id="C11 · DETAILTABS" ttl="DetailTabs" lead="The Overview / Items / Notes / Activity quartet. Counts surface workload at a glance.">
      <div className="gallery-row col">
        {stage('OverviewActive', 'Overview')}
        {stage('NotesActive',    'Notes')}
        {stage('ActivityActive', 'Activity', { activity: 6 })}
        {stage('WithCountBadges','Items', { items: 3, notes: 1, activity: 6 })}
      </div>
      <div className="gallery-row">
        <Stage label="Mobile" style={{ minWidth: 360 }}><div style={{ width: 340, background:'#fff', border:'1px solid var(--border-2)', borderRadius: 8, overflow: 'hidden' }}><DetailTabs active="Items" counts={{ items: 3, notes: 1, activity: 6 }}/></div></Stage>
      </div>
    </SectionFrame>
  );
};

// ───── C12 QuickFields
const FrameC12_QuickFields = () => {
  const stage = (label, variant) => <Stage label={label}><div style={{ width: 460, background:'#fff', border:'1px solid var(--border-2)', borderRadius: 8, padding: 14 }}><QuickFields variant={variant}/></div></Stage>;
  return (
    <SectionFrame id="C12 · QUICKFIELDS" ttl="QuickFields" lead="Two-column key/value grid. Editable swaps values for inline inputs; mobile drops the grid for a stacked list.">
      <div className="gallery-row col">
        {stage('CompleteData',         'CompleteData')}
        {stage('MissingOptionalFields','MissingOptionalFields')}
        {stage('Editable',             'Editable')}
        {stage('ReadOnly',             'ReadOnly')}
      </div>
      <div className="gallery-row">
        <Stage label="MobileStacked" style={{ minWidth: 360 }}><div className="m-detail" style={{ width: 340, background:'#fff', border:'1px solid var(--border-2)', borderRadius: 8, padding: 12 }}><QuickFields variant="MobileStacked"/></div></Stage>
      </div>
    </SectionFrame>
  );
};

// ───── C13 AssignedItemsSection
const FrameC13_AssignedItems = () => {
  const stage = (label, variant) => <Stage label={label}><div style={{ width: 480, background:'#fff', border:'1px solid var(--border-2)', borderRadius: 8, padding: 14 }}><AssignedItemsSection variant={variant}/></div></Stage>;
  return (
    <SectionFrame id="C13 · ASSIGNEDITEMSSECTION" ttl="AssignedItemsSection" lead="The 'what does this attendee carry' section. Same shell, different item statuses.">
      <div className="gallery-row col">
        {stage('Empty',                  'Empty')}
        {stage('PendingItems',           'PendingItems')}
        {stage('ApprovedItems',          'ApprovedItems')}
        {stage('PartiallyIssuedItems',   'PartiallyIssuedItems')}
        {stage('AllIssued',              'AllIssued')}
      </div>
      <div className="gallery-row">
        <Stage label="MobileStacked" style={{ minWidth: 360 }}><div className="m-detail" style={{ width: 340, background:'#fff', border:'1px solid var(--border-2)', borderRadius: 8, padding: 12 }}><AssignedItemsSection variant="MobileStacked"/></div></Stage>
      </div>
    </SectionFrame>
  );
};

// ───── C14 AssignedItemRow
const ItemRow = ({ kind, name, meta, status, expanded, declined, readonly, editable }) => (
  <div className={`aitem ${expanded ? 'expanded' : ''} ${declined ? 'declined' : ''}`} data-component="AssignedItemRow" data-variant={`${kind}-${status}`}>
    <span className="ic">{(META[kind] && META[kind].ic) || <I.ticket/>}</span>
    <div className="info">
      <div className="nm">{name}</div>
      <div className="meta">{meta}</div>
    </div>
    {!readonly && <StatusBadge status={status === 'partial' ? 'partial' : status}/>}
    {readonly ? <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>read-only</span> : <button className="more">{editable ? <I.edit/> : <I.more/>}</button>}
  </div>
);
const FrameC14_AssignedItemRow = () => (
  <SectionFrame id="C14 · ASSIGNEDITEMROW" ttl="AssignedItemRow" lead="A single item assignment. Collapsed shows status and quick summary; expanded reveals issuance + assignment metadata.">
    <div className="gallery-row col">
      {[
        ['VipCredentialPending',          <ItemRow kind="vip"     name="VIP credential" meta="Tier 1 · Backstage A · Riser"  status="pending"/>],
        ['ParkingPassPartiallyIssued',    <ItemRow kind="parking" name="Parking pass"   meta="1 of 2 issued · pickup on-site" status="partial"/>],
        ['MealVoucherApproved',           <ItemRow kind="meal"    name="Meal voucher"   meta="3 days · Catering deck"          status="approved"/>],
        ['Declined',                      <ItemRow kind="vip"     name="VIP credential" meta="Declined by D. Park · Jun 11"   status="declined" declined/>],
        ['ReadOnly',                      <ItemRow kind="meal"    name="Meal voucher"   meta="3 days"                          status="approved" readonly/>],
        ['Editable',                      <ItemRow kind="parking" name="Parking pass"   meta="Lot A · Saturday + Sunday"      status="approved" editable/>],
      ].map(([label, row]) => (
        <Stage key={label} label={label}><div style={{ width: 480, background: '#fff', border:'1px solid var(--border-2)', borderRadius: 8, overflow:'hidden' }}><div className="aitems">{row}</div></div></Stage>
      ))}
      <Stage label="Expanded">
        <div style={{ width: 480, background:'#fff', border:'1px solid var(--border-2)', borderRadius: 8, overflow:'hidden' }}>
          <div className="aitems">
            <ItemRow kind="vip" name="VIP credential" meta="Tier 1 · Backstage A · Riser" status="pending" expanded/>
            <div style={{ padding: '4px 14px 14px', background: 'var(--panel-bg-2)', borderTop: '1px dashed var(--border-1)' }}>
              <div className="dp-sec-h" style={{ marginTop: 8 }}>Issuance</div>
              <div className="iitem issued"><span className="check"><I.check/></span><div><div className="nm">Lanyard · VIP</div><div className="meta">#VIP-0421 · 17 Jun, 09:12 · A. Reyes</div></div><button className="dl"><I.download/></button></div>
              <div className="iitem"><span className="check"/><div><div className="nm">Hospitality wristband</div><div className="meta">Not yet issued</div></div></div>
            </div>
          </div>
        </div>
      </Stage>
      <Stage label="Collapsed">
        <div style={{ width: 480, background:'#fff', border:'1px solid var(--border-2)', borderRadius: 8, overflow:'hidden' }}>
          <div className="aitems">
            <ItemRow kind="vip" name="VIP credential" meta="Tier 1 · Backstage A" status="approved"/>
          </div>
        </div>
      </Stage>
    </div>
    <div className="gallery-row">
      <Stage label="Mobile" style={{ minWidth: 360 }}><div className="m-detail" style={{ width: 340, background:'#fff', border:'1px solid var(--border-2)', borderRadius: 8, overflow:'hidden' }}><div className="aitems"><ItemRow kind="vip" name="VIP credential" meta="Tier 1 · Backstage A" status="pending"/></div></div></Stage>
    </div>
  </SectionFrame>
);

// ───── C15 IssuedItemRow
const IIRow = ({ done, name, meta, dl }) => (
  <div className={`iitem ${done ? 'issued' : ''}`} data-component="IssuedItemRow" data-variant={done ? 'Issued' : 'NotIssued'}>
    <span className="check">{done && <I.check/>}</span>
    <div><div className="nm">{name}</div>{meta && <div className="meta">{meta}</div>}</div>
    {dl && <button className="dl"><I.download/> {typeof dl === 'string' ? dl : 'PDF'}</button>}
  </div>
);
const FrameC15_IssuedItemRow = () => (
  <SectionFrame id="C15 · ISSUEDITEMROW" ttl="IssuedItemRow" lead="The expanded item's issuance checklist. Each artifact has its own status, plus optional download.">
    <div className="gallery-row col">
      <Stage label="NotIssued"><div style={{ width: 480, background:'#fff', border:'1px solid var(--border-2)', borderRadius: 8, overflow:'hidden' }}><IIRow name="Hospitality wristband" meta="Awaiting batch · Lot A"/></div></Stage>
      <Stage label="Issued"><div style={{ width: 480, background:'#fff', border:'1px solid var(--border-2)', borderRadius: 8, overflow:'hidden' }}><IIRow done name="Lanyard · VIP" meta="#VIP-0421 · 17 Jun, 09:12 · A. Reyes"/></div></Stage>
      <Stage label="Downloadable"><div style={{ width: 480, background:'#fff', border:'1px solid var(--border-2)', borderRadius: 8, overflow:'hidden' }}><IIRow done name="Parking permit" meta="PRK-118" dl/></div></Stage>
      <Stage label="WithIssueMetadata"><div style={{ width: 480, background:'#fff', border:'1px solid var(--border-2)', borderRadius: 8, overflow:'hidden' }}><IIRow done name="Meal voucher · 3-day" meta="MV-3D · pickup at Catering deck · 18 Jun"/></div></Stage>
    </div>
    <div className="gallery-row">
      <Stage label="Mobile" style={{ minWidth: 360 }}><div className="m-detail" style={{ width: 340, background:'#fff', border:'1px solid var(--border-2)', borderRadius: 8, overflow:'hidden' }}><IIRow done name="Lanyard · VIP" meta="#VIP-0421"/><IIRow name="Wristband"/></div></Stage>
    </div>
  </SectionFrame>
);

// ───── C16 DetailActionBar
const FrameC16_ActionBar = () => (
  <SectionFrame id="C16 · DETAILACTIONBAR" ttl="DetailActionBar" lead="The decision belt at the bottom of an attendee's workspace. Always one primary, optional ghost/danger secondaries.">
    <div className="gallery-row col">
      <Stage label="PendingReviewDesktop"><div style={{ width: 640, background:'#fff', border:'1px solid var(--border-2)', borderRadius: 8, overflow:'hidden' }}><DetailActionBar variant="PendingReviewDesktop"/></div></Stage>
      <Stage label="ApprovedDesktop"><div style={{ width: 640, background:'#fff', border:'1px solid var(--border-2)', borderRadius: 8, overflow:'hidden' }}><DetailActionBar variant="ApprovedDesktop"/></div></Stage>
      <Stage label="ReadOnly"><div style={{ width: 640, background:'#fff', border:'1px solid var(--border-2)', borderRadius: 8, overflow:'hidden' }}><DetailActionBar variant="ReadOnly"/></div></Stage>
      <Stage label="Loading"><div style={{ width: 640, background:'#fff', border:'1px solid var(--border-2)', borderRadius: 8, overflow:'hidden' }}><DetailActionBar loading/></div></Stage>
    </div>
    <div className="gallery-row">
      <Stage label="PendingReviewMobileSticky" style={{ minWidth: 360 }}><div style={{ width: 340, background:'#fff', border:'1px solid var(--border-2)', borderRadius: 8, overflow:'hidden' }}><DetailActionBar variant="PendingReviewMobileSticky"/></div></Stage>
    </div>
  </SectionFrame>
);

// ───── C17 EmptyState
const FrameC17_Empty = () => (
  <SectionFrame id="C17 · EMPTYSTATE" ttl="EmptyState" lead="Calm, single-purpose fallbacks. Each variant resolves the user's last action — clear filters, assign an item, add a note.">
    <div className="gallery-row">
      {['NoAttendeeSelected','NoAttendeesFound','NoNotes','NoActivity','NoAssignedItems'].map(v => (
        <Stage key={v} label={v} style={{ minWidth: 280 }}><div style={{ width: 260 }}><EmptyState variant={v} actions={false}/></div></Stage>
      ))}
    </div>
  </SectionFrame>
);

// ───── C18 SkeletonState
const FrameC18_Skeleton = () => (
  <SectionFrame id="C18 · SKELETONSTATE" ttl="SkeletonState" lead="Each skeleton mirrors the layout of what it replaces — same widths, same number of rows.">
    <div className="gallery-row col">
      <Stage label="AttendeeListLoading"><div style={{ width: 640, background:'#fff', border:'1px solid var(--border-2)', borderRadius: 8, overflow:'hidden' }}><SkeletonState variant="AttendeeListLoading"/></div></Stage>
      <Stage label="AttendeeDetailLoading"><div style={{ width: 480, background:'#fff', border:'1px solid var(--border-2)', borderRadius: 8, overflow:'hidden' }}><SkeletonState variant="AttendeeDetailLoading"/></div></Stage>
      <Stage label="ToolbarLoading"><div style={{ width: 640, background:'#fff', border:'1px solid var(--border-2)', borderRadius: 8, overflow:'hidden' }}><SkeletonState variant="ToolbarLoading"/></div></Stage>
    </div>
    <div className="gallery-row">
      <Stage label="MobileDetailLoading" style={{ minWidth: 360 }}><div style={{ width: 340, background:'#fff', border:'1px solid var(--border-2)', borderRadius: 8, overflow:'hidden' }}><SkeletonState variant="MobileDetailLoading"/></div></Stage>
    </div>
  </SectionFrame>
);

Object.assign(window, {
  FrameInventory,
  FrameC01_AppShell, FrameC02_EventSidebar, FrameC03_FloatingPanel, FrameC04_PanelTopbar,
  FrameC05_Toolbar, FrameC06_Chip, FrameC07_Group, FrameC08_Row, FrameC09_Status,
  FrameC10_DetailHeader, FrameC11_Tabs, FrameC12_QuickFields, FrameC13_AssignedItems,
  FrameC14_AssignedItemRow, FrameC15_IssuedItemRow, FrameC16_ActionBar, FrameC17_Empty, FrameC18_Skeleton,
});
