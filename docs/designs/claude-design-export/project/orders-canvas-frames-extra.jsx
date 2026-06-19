// orders-canvas-frames-extra.jsx
// Permission-aware order states · empty/error/access states · the order
// badge system gallery · and the "Partners, updated" frames (related-order
// indicators in the list + the no-primary / archived-restore drawers
// carrying the new Orders tab).

// ───────── shared shells ─────────
const OrdersStateShell = ({ children, count = 0, canCreate = true, search, activeFilter = 'all' }) => (
  <div className="att">
    <div className="shell evt"><EventSidebar/>
      <div className="main">
        <section className="panel" data-component="OrdersView">
          <OrdersTopbar count={count} canCreate={canCreate}/>
          <OrdersToolbar count={count} search={search} activeFilter={activeFilter}/>
          <div className="mbr-tablewrap" style={{ display: 'flex', flexDirection: 'column' }}>{children}</div>
        </section>
      </div>
    </div>
  </div>
);

// ════════════ PERMISSION-AWARE ════════════
const OThumb = ({ children }) => (
  <div style={{ width: 1340, height: 840, transform: 'scale(0.315)', transformOrigin: 'top left' }}>{children}</div>
);
const OThumbWrap = ({ children }) => (
  <div style={{ width: Math.round(1340 * 0.315), height: Math.round(840 * 0.315), overflow: 'hidden', borderRadius: 8, border: '1px solid var(--border-2)', background: 'var(--app-bg)' }}><OThumb>{children}</OThumb></div>
);

const FramePM_OrderPermissions = () => (
  <div className="gallery-frame">
    <div className="ttl">PM · Permission-aware order states</div>
    <h3>One order surface, four access levels</h3>
    <p className="lead">Order lifecycle actions use <b>event-scoped</b> order permissions — never workspace partner permissions. Affordances appear, narrow to review-only, disable, or disappear; with no access the order is never queried.</p>

    <div className="ptn-perm-row">
      <div className="ptn-perm-card" data-variant="FullManager">
        <div className="ph"><span className="badge full"><OI.check/>Full order manager</span><span className="perm">order.* </span></div>
        <div className="pstage" style={{ height: 280 }}><OThumbWrap><EventShell><OrderDetailRoute o={orderByCode('ORD-12')} tab="overview" perm="full"/></EventShell></OThumbWrap></div>
        <div className="pnote">Create, update, <b>send</b>, approve, decline, request changes, lock, reopen, close, plus <b>rotate / revoke</b> the portal token.</div>
      </div>
      <div className="ptn-perm-card" data-variant="Reviewer">
        <div className="ph"><span className="badge view"><OI.approve/>Reviewer</span><span className="perm">order.view · review</span></div>
        <div className="pstage" style={{ height: 280 }}><OThumbWrap><EventShell><OrderDetailRoute o={orderByCode('ORD-12')} tab="attendees" perm="reviewer"/></EventShell></OThumbWrap></div>
        <div className="pnote">Reviews attendees &amp; item requests. <b>No send</b>, no lifecycle change, no portal-token management.</div>
      </div>
      <div className="ptn-perm-card" data-variant="Viewer">
        <div className="ph"><span className="badge view"><OI.eye/>Viewer</span><span className="perm">order.view</span></div>
        <div className="pstage" style={{ height: 280 }}><OThumbWrap><EventShell><OrderDetailRoute o={orderByCode('ORD-12')} tab="overview" perm="view"/></EventShell></OThumbWrap></div>
        <div className="pnote">Reads the order and its status. <b>No mutation controls</b> — every action button is gone.</div>
      </div>
      <div className="ptn-perm-card" data-variant="NoAccess">
        <div className="ph"><span className="badge none"><OI.lock/>No access</span><span className="perm">—</span></div>
        <div className="pstage" style={{ height: 280 }}><OThumbWrap><FrameST04_AccessLimited/></OThumbWrap></div>
        <div className="pnote">Access-limited surface — no order data is loaded.</div>
      </div>
    </div>

    <div className="sb-card" style={{ marginTop: 8 }}>
      <h4>Event-scoped order permissions</h4>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px 18px' }}>
        {['order.view', 'order.create', 'order.update', 'order.send', 'order.lock', 'order.reopen', 'order.close', 'order.approve', 'order.decline', 'order.request_changes', 'order.portal.view', 'order.portal.manage', 'order.portal.rotate_token', 'order.portal.revoke', 'order.activity.view'].map((p) => (
          <dd key={p} style={{ margin: 0 }}><code>{p}</code></dd>
        ))}
      </div>
      <p style={{ margin: '12px 0 0', fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.55 }}>Workspace <code style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, background: 'var(--panel-bg-3)', padding: '1px 5px', borderRadius: 4 }}>partner.*</code> permissions gate the partner record only — never an order’s lifecycle.</p>
    </div>
  </div>
);

// ════════════ STATES ════════════
// ST01 · No orders for this event
const FrameST01_NoOrders = () => (
  <OrdersStateShell count={0}>
    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><OrdersEmptyState variant="NoOrders"/></div>
  </OrdersStateShell>
);
// ST02 · Filtered-empty
const FrameST02_FilteredEmpty = () => (
  <OrdersStateShell count={0} search="declined" activeFilter="closed">
    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><OrdersEmptyState variant="NoSearchResults"/></div>
  </OrdersStateShell>
);
// ST03 · Order detail not found
const FrameST03_NotFound = () => (
  <div className="att"><div className="shell evt"><EventSidebar/><div className="main">
    <section className="panel o-detail">
      <div className="o-state"><div className="inner">
        <span className="glyph"><OI.doc/></span>
        <h2>Order not found</h2>
        <p>This order doesn’t exist or was removed from <b>{EVENT.name}</b>. It may have been closed, or the link is out of date.</p>
        <div className="acts"><button className="btn sm primary"><OI.back/>Back to orders</button></div>
        <div className="code">ORD-99 · not found</div>
      </div></div>
    </section>
  </div></div></div>
);
// ST04 · Access limited (no order.view)
const FrameST04_AccessLimited = () => (
  <div className="att"><div className="shell evt"><EventSidebar/><div className="main">
    <section className="panel" data-component="OrdersAccessLimited">
      <OrdersTopbar canCreate={false}/>
      <div className="o-state"><div className="inner">
        <span className="glyph lock"><OI.lock/></span>
        <h2>You don’t have access to Orders</h2>
        <p>Viewing orders for this event requires the <b>order.view</b> permission. Nothing was loaded.</p>
        <div className="who"><span className="ic"><OI.info/></span>Ask an event Owner or Manager for order access.</div>
        <div className="acts"><button className="btn sm"><OI.mail/>Request access</button></div>
      </div></div>
    </section>
  </div></div></div>
);
// ST05 · Read-only archived event
const FrameST05_ReadOnly = () => (
  <EventShell><OrderDetailRoute o={orderByCode('ORD-14')} tab="overview" readOnlyEvent/></EventShell>
);
// ST06 · No orders for selected partner (drawer)
const FrameST06_NoPartnerOrders = () => <PartnerDrawerShell selected="voltline" tab="orders"/>;
// ST07 · Orders list · loading
const FrameST07_Loading = () => (
  <div className="att"><div className="shell evt"><EventSidebar/><div className="main">
    <section className="panel"><OrdersTopbar/><OrdersToolbar loading/><div className="mbr-tablewrap"><OrdersSkeleton rows={5}/></div></section>
  </div></div></div>
);

// ════════════ BADGE SYSTEM GALLERY ════════════
const GBadgeLine = ({ lab, children }) => (
  <div className="o-badge-line"><span className="lab">{lab}</span><div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>{children}</div></div>
);

const FrameGAL_Badges = () => (
  <div className="gallery-frame">
    <div className="ttl">GAL · Status &amp; badge system</div>
    <h3>Order badge system</h3>
    <p className="lead">Every lifecycle, approval, portal and allocation state has one canonical badge — reused across the list, detail header, partner drawer and dialogs.</p>

    <div className="gallery-row col">
      <div className="gvar" style={{ minWidth: 520, flex: '1 1 520px' }}>
        <div className="label"><span className="dot"/>Order status · 9 states</div>
        <div className="stage col" style={{ background: 'var(--panel-bg)', borderStyle: 'solid', alignItems: 'stretch' }}>
          <div className="o-badge-grid">
            <GBadgeLine lab="lifecycle"><OrderStatusBadge status="draft"/><OrderStatusBadge status="sent"/><OrderStatusBadge status="submitted"/><OrderStatusBadge status="pending"/><OrderStatusBadge status="changes"/></GBadgeLine>
            <GBadgeLine lab=""><OrderStatusBadge status="approved"/><OrderStatusBadge status="declined"/><OrderStatusBadge status="locked"/><OrderStatusBadge status="closed"/></GBadgeLine>
          </div>
        </div>
      </div>
    </div>

    <div className="gallery-row tight">
      <div className="gvar" style={{ minWidth: 240 }}><div className="label"><span className="dot"/>Approval mode</div><div className="stage" style={{ background: 'var(--panel-bg)', borderStyle: 'solid' }}><ApprovalBadge mode="manual"/><ApprovalBadge mode="auto"/></div></div>
      <div className="gvar" style={{ minWidth: 300 }}><div className="label"><span className="dot"/>Portal</div><div className="stage" style={{ background: 'var(--panel-bg)', borderStyle: 'solid' }}><PortalBadge state="active"/><PortalBadge state="inactive"/><PortalBadge state="revoked"/><PortalBadge state="expired"/></div></div>
      <div className="gvar" style={{ minWidth: 320 }}><div className="label"><span className="dot"/>Allocation</div><div className="stage" style={{ background: 'var(--panel-bg)', borderStyle: 'solid' }}><AllocBadge state="available"/><AllocBadge state="near"/><AllocBadge state="full"/><AllocBadge state="blocked"/></div></div>
    </div>

    <div className="gallery-row tight">
      <div className="gvar" style={{ minWidth: 300 }}><div className="label"><span className="dot"/>Counts cell · requested → appr/pend</div><div className="stage" style={{ background: 'var(--panel-bg)', borderStyle: 'solid' }}><CountsCell c={{ req: 22, app: 14, pen: 6, rem: 8 }} kind="att"/></div></div>
      <div className="gvar" style={{ minWidth: 220 }}><div className="label"><span className="dot"/>Portal dot (table)</div><div className="stage" style={{ background: 'var(--panel-bg)', borderStyle: 'solid' }}><span className="o-portal-dot active"><OI.link/></span><span className="o-portal-dot"><OI.lock/></span><span className="o-portal-dot revoked"><OI.ban/></span><span className="o-portal-dot expired"><OI.link/></span></div></div>
      <div className="gvar" style={{ minWidth: 200 }}><div className="label"><span className="dot"/>Order code</div><div className="stage" style={{ background: 'var(--panel-bg)', borderStyle: 'solid' }}><span className="o-code">ORD-12</span><span className="o-code">ORD-104</span></div></div>
    </div>
  </div>
);

// ════════════ PARTNERS, UPDATED ════════════
// related-order indicator row — clones the partner row but adds an "N orders"
// chip into the primary-contact cell (kept subtle, never a new column).
const PartnerRowOrders = ({ p, selected }) => {
  const pc = primaryContact(p);
  const n = PARTNER_ORDER_COUNTS[p.id] || 0;
  const active = activeContacts(p).length;
  return (
    <div className={`mbr-row ptn-grid ptn-row ${selected ? 'selected' : ''} ${p.status === 'archived' ? 'archived' : ''}`} data-component="PartnerRowOrders">
      <div className="ptn-id"><PartnerLogo p={p}/><div className="txt"><span className="nm">{p.name}</span><span className="dm">{p.domain}</span></div></div>
      <div className="ptn-cell"><PartnerTypeBadge type={p.type}/></div>
      <div className="ptn-cell">
        {pc ? <div className="ptn-pc"><div className="txt"><div className="nm">{contactName(pc)}</div><div className="ro">{pc.role}</div></div></div>
            : <div className="ptn-pc none"><div className="txt"><span className="nm">No primary contact</span></div></div>}
      </div>
      <div className="ptn-cell"><span className="ptn-count">{active}</span></div>
      <div className="ptn-cell">
        {n > 0
          ? <span className="o-itchip" style={{ height: 20 }}><OI.doc/>{n} order{n > 1 ? 's' : ''}</span>
          : <span style={{ color: 'var(--text-quiet)', fontSize: 12 }}>No orders</span>}
      </div>
      <div className="ptn-cell"><PStatusBadge status={p.status}/></div>
      <div className="ptn-cell"><span className="ptn-updated">{p.updated}</span></div>
      <div className="mbr-rowact ptn-rowact"><button className="ra" aria-label="Partner actions"><OI.more/></button></div>
    </div>
  );
};

// PU01 · Partners list with related-order indicators (Website col → Orders)
const FramePU01_ListOrders = () => {
  const list = partnersByStatus('active');
  return (
    <div className="att"><div className="shell ptn" data-mode="list"><WorkspaceSidebar/>
      <div className="main">
        <section className="panel">
          <PartnersTopbar count={list.length}/>
          <PartnersToolbar tab="active" count={list.length} counts={{ active: 5, archived: 1, all: 6 }}/>
          <div className="mbr-tablewrap">
            <div className="mbr-table">
              <div className="mbr-thead ptn-thead ptn-grid">
                <span className="th-sort on">Partner <span className="so"><OI.chev/></span></span>
                <span>Type</span><span>Primary contact</span><span>Contacts</span><span>Orders</span>
                <span className="th-sort">Status <span className="so"><OI.chev/></span></span>
                <span className="th-sort">Last updated <span className="so"><OI.chev/></span></span>
                <span className="end"/>
              </div>
              {list.map((p) => <PartnerRowOrders key={p.id} p={p} selected={p.id === 'brightline'}/>)}
            </div>
          </div>
        </section>
      </div>
    </div></div>
  );
};

// PU02 · Partner drawer · Details tab (read mode, Orders tab present, no save footer)
const FramePU02_DetailsNoPrimary = () => <PartnerDrawerShell selected="echopress" tab="contacts"/>;
// PU03 · Archived partner · restore (Orders tab present)
const FramePU03_ArchivedRestore = () => {
  const sel = byPartnerId('voltline');
  const list = partnersByStatus('archived');
  return (
    <div className="att"><div className="shell ptn" data-mode="detail"><WorkspaceSidebar/>
      <div className="main">
        <PartnersMainPane variant="ArchivedTab" tab="archived" count={list.length} partners={list} selected="voltline"/>
        <PartnerDetailPanelX p={sel} tab="details"/>
      </div>
    </div></div>
  );
};

Object.assign(window, {
  OrdersStateShell, OThumb, OThumbWrap, FramePM_OrderPermissions,
  FrameST01_NoOrders, FrameST02_FilteredEmpty, FrameST03_NotFound, FrameST04_AccessLimited,
  FrameST05_ReadOnly, FrameST06_NoPartnerOrders, FrameST07_Loading,
  GBadgeLine, FrameGAL_Badges,
  PartnerRowOrders, FramePU01_ListOrders, FramePU02_DetailsNoPrimary, FramePU03_ArchivedRestore,
});
