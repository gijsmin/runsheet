// orders-canvas-frames-product.jsx
// Product frames — the actual designed Order screens at 1440-wide, plus the
// create flow, the confirmation/portal dialogs, and the partner-drawer
// Orders tab. Shells reuse .att + .shell.evt (event context) and the
// existing PartnersMainPane for the partner-drawer screens.

// ───────── shells ─────────
const EventShell = ({ children, sidebarActive = 'orders' }) => (
  <div className="att">
    <div className="shell evt">
      <EventSidebar active={sidebarActive}/>
      <div className="main">{children}</div>
    </div>
  </div>
);

const OrdersMainPane = ({ orders, selected, count, activeFilter, search, canCreate = true, createDisabled, rowActLocked, children }) => (
  <section className="panel" data-component="OrdersView">
    <OrdersTopbar count={count} canCreate={canCreate} createDisabled={createDisabled}/>
    <OrdersToolbar count={count} activeFilter={activeFilter} search={search}/>
    <div className="mbr-tablewrap" style={{ display: 'flex', flexDirection: 'column' }}>
      {children || <OrdersTable orders={orders} selected={selected} rowActLocked={rowActLocked}/>}
    </div>
  </section>
);

// ───────── O01 · Event Orders list ─────────
const FrameO01_OrdersList = () => (
  <EventShell><OrdersMainPane count={5} activeFilter="all"/></EventShell>
);

// ───────── O02 · Order detail · Overview (ORD-12 · Pending review) ─────────
const FrameO02_Overview = () => (
  <EventShell><OrderDetailRoute o={orderByCode('ORD-12')} tab="overview"/></EventShell>
);

// ───────── O03 · Order detail · Attendees review ─────────
const FrameO03_Attendees = () => (
  <EventShell><OrderDetailRoute o={orderByCode('ORD-12')} tab="attendees"/></EventShell>
);

// ───────── O04 · Order detail · Items review ─────────
const FrameO04_Items = () => (
  <EventShell><OrderDetailRoute o={orderByCode('ORD-12')} tab="items"/></EventShell>
);

// ───────── O05 · Order detail · Activity ─────────
const FrameO05_Activity = () => (
  <EventShell><OrderDetailRoute o={orderByCode('ORD-12')} tab="activity"/></EventShell>
);

// ───────── O06 · Order detail · Approved (ORD-14, actions menu open) ─────────
const FrameO06_Approved = () => (
  <EventShell><OrderDetailRoute o={orderByCode('ORD-14')} tab="overview" menuOpen/></EventShell>
);

// ───────── O07 · Order detail · Changes requested (ORD-15) ─────────
const FrameO07_Changes = () => (
  <EventShell><OrderDetailRoute o={orderByCode('ORD-15')} tab="overview"/></EventShell>
);

// ───────── O08 · Attendees review · empty ─────────
const FrameO08_AttendeesEmpty = () => (
  <EventShell><OrderDetailRoute o={orderByCode('ORD-14')} tab="attendees" attEmpty/></EventShell>
);

// ════════════ CREATE / SEND ════════════

const FlowShell = ({ step = 1, show, title, sub }) => (
  <EventShell>
    <section className="panel o-detail" data-component="OrderFlowView">
      <OrderFlowHeader title={title} sub={sub}/>
      <OrderStepper current={step}/>
      <div className="o-flow-body"><OrderConfigureFlow step={step} show={show}/></div>
    </section>
  </EventShell>
);

// C01 · Create order flow — configure (clean)
const FrameC01_Create = () => <FlowShell step={2}/>;

// C02 · Create order flow — validation examples
const FrameC02_Validation = () => (
  <FlowShell step={2} show={{ noContact: true, pastDeadline: true, exceeded: true, planLimit: true, selectedContacts: [] }}/>
);

// C03 · Send-invite confirmation dialog (over app bg)
const FrameC03_SendInvite = () => (
  <div className="att" style={{ height: '100%' }}>
    <div className="shell evt"><EventSidebar/><div className="main"><div className="panel" style={{ overflow: 'hidden' }}><SendInviteDialog o={orderByCode('ORD-13')}/></div></div></div>
  </div>
);

// C04 · After send — order now Sent, portal active, invite timestamps (ORD-13 overview)
const FrameC04_AfterSend = () => (
  <EventShell><OrderDetailRoute o={orderByCode('ORD-13')} tab="overview"/></EventShell>
);

// ════════════ PORTAL TOKEN MANAGEMENT ════════════
const DialogOnPanel = ({ children }) => (
  <div className="att" style={{ height: '100%' }}>
    <div className="shell evt"><EventSidebar/><div className="main"><div className="panel" style={{ overflow: 'hidden' }}>{children}</div></div></div>
  </div>
);

const FramePT01_Rotate = () => <DialogOnPanel><RotateLinkDialog/></DialogOnPanel>;
const FramePT02_RotateDone = () => <DialogOnPanel><RotateLinkDialog rotated/></DialogOnPanel>;
const FramePT03_Revoke = () => <DialogOnPanel><RevokeLinkDialog/></DialogOnPanel>;

// ════════════ PARTNER-DRAWER ORDERS TAB ════════════
// reuse the workspace Partners shell + PartnersMainPane, swap in the
// extended drawer with the Orders tab.

const PartnerDrawerShell = ({ selected, tab, eventPicker, headerMenuOpen, contactMenuFor }) => {
  const sel = byPartnerId(selected);
  const list = partnersByStatus('active');
  return (
    <div className="att">
      <div className="shell ptn" data-mode="detail">
        <WorkspaceSidebar/>
        <div className="main">
          <PartnersMainPane variant="PartnerSelected" tab="active" count={list.length} partners={list} selected={selected}/>
          <PartnerDetailPanelX p={sel} tab={tab} eventPicker={eventPicker} headerMenuOpen={headerMenuOpen} contactMenuFor={contactMenuFor}/>
        </div>
      </div>
    </div>
  );
};

// PD01 · Partner drawer · Orders tab (Northstar)
const FramePD01_OrdersTab = () => <PartnerDrawerShell selected="northstar" tab="orders"/>;
// PD02 · Partner drawer · Create order → event picker
const FramePD02_EventPicker = () => <PartnerDrawerShell selected="northstar" tab="orders" eventPicker/>;
// PD03 · Partner drawer · Contacts · contact actions menu open
const FramePD03_ContactMenu = () => <PartnerDrawerShell selected="stagegrid" tab="contacts" contactMenuFor="c2"/>;

Object.assign(window, {
  EventShell, OrdersMainPane,
  FrameO01_OrdersList, FrameO02_Overview, FrameO03_Attendees, FrameO04_Items, FrameO05_Activity,
  FrameO06_Approved, FrameO07_Changes, FrameO08_AttendeesEmpty,
  FlowShell, FrameC01_Create, FrameC02_Validation, FrameC03_SendInvite, FrameC04_AfterSend,
  DialogOnPanel, FramePT01_Rotate, FramePT02_RotateDone, FramePT03_Revoke,
  PartnerDrawerShell, FramePD01_OrdersTab, FramePD02_EventPicker, FramePD03_ContactMenu,
});
