// orders-canvas-flow.jsx
// Create/configure order flow (stepper + section forms + validation),
// the send-invite confirmation dialog, portal rotate/revoke dialogs, and
// the partner-drawer contextual Orders tab + event-picker step. Plus the
// extended partner detail panel that adds the Orders tab to the drawer.

// ════════════ CREATE / CONFIGURE ORDER FLOW ════════════
const FLOW_STEPS = ['Partner', 'Contacts', 'Guestlists', 'Item allocations', 'Rules', 'Templates'];

const OrderFlowHeader = ({ title = 'Create order', sub }) => (
  <div className="o-flow-head" data-component="OrderFlowHeader">
    <span className="ptn-logo other" style={{ background: 'var(--panel-bg-3)', color: 'var(--text-muted)', boxShadow: 'none', border: '1px dashed var(--border-3)', width: 36, height: 36 }}><OI.doc/></span>
    <div className="titles">
      <h1>{title}</h1>
      <div className="sub">{sub || <>New order · {EVENT.name}</>}</div>
    </div>
    <div className="actions">
      <button className="btn sm ghost">Cancel</button>
      <button className="btn sm">Save draft</button>
      <button className="btn sm primary"><OI.send/>Send invite</button>
    </div>
  </div>
);

const OrderStepper = ({ current = 1 }) => (
  <div className="o-stepper" data-component="OrderStepper">
    {FLOW_STEPS.map((s, i) => {
      const n = i + 1;
      const state = n < current ? 'done' : n === current ? 'on' : '';
      return (
        <React.Fragment key={s}>
          {i > 0 && <span className="o-step-sep"/>}
          <span className={`o-step ${state}`}><span className="n">{n < current ? <OI.check/> : n}</span><span className="lb">{s}</span></span>
        </React.Fragment>
      );
    })}
  </div>
);

// section card used in the flow body
const FlowSection = ({ n, title, help, children, right }) => (
  <div className="o-card" data-flow-section={title}>
    <div className="ch"><span className="o-step" style={{ marginRight: 2 }}><span className="n on" style={{ width: 20, height: 20, fontSize: 10 }}>{n}</span></span><h3 style={{ flex: 1 }}>{title}</h3>{right}</div>
    <div className="cb">
      {help && <p style={{ margin: '0 0 12px', fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>{help}</p>}
      {children}
    </div>
  </div>
);

// The full configure flow body (long page). `show` controls validation demos.
const OrderConfigureFlow = ({ p = byPartnerId('echopress'), step = 1, show = {} }) => {
  const contacts = activeContacts(p);
  const sel = show.selectedContacts || [contacts[0]?.id];
  return (
    <div className="o-flow-wrap" data-component="OrderConfigureFlow">
      {/* 1 · Partner */}
      <FlowSection n={1} title="Partner" help="Orders link a workspace partner to this event. Pick the partner — its contacts and details carry over.">
        <div className="o-sel-summary">
          <PartnerLogo p={p} size="lg"/>
          <div className="txt"><div className="nm">{p.name}<PartnerTypeBadge type={p.type}/></div><div className="meta">{p.domain} · {activeContacts(p).length} contacts</div></div>
          <button className="btn sm"><OI.edit/>Change</button>
        </div>
      </FlowSection>

      {/* 2 · Contacts */}
      <FlowSection n={2} title="Contacts" help="Choose which partner contacts receive the invite. A contact without an email can’t be invited.">
        <div className="o-pick">
          {contacts.map((c) => {
            const noEmail = !c.email;
            const on = sel.includes(c.id) && !noEmail;
            return (
              <div key={c.id} className={`o-pick-row ${on ? 'on' : ''} ${noEmail ? 'invalid' : ''}`}>
                <span className="ck">{on && <OI.check/>}</span>
                <span className={`av sm c${(c.id.charCodeAt(1) % 9) + 1}`}>{c.first[0] + c.last[0]}</span>
                <div className="body"><div className="nm">{contactName(c)}<span style={{ fontWeight: 400, color: 'var(--text-muted)', fontSize: 11.5 }}>{c.role}</span></div>
                  {noEmail ? <span className="warn"><OI.warn/>No email on file — add one to invite this contact</span> : <div className="em">{c.email}</div>}
                </div>
              </div>
            );
          })}
        </div>
        {show.noContact && <div className="o-valid" style={{ marginTop: 10 }}><div className="vr err"><span className="ic"><OI.err/></span><span><b>Select at least one contact</b> with a valid email to send the invite.</span></div></div>}
      </FlowSection>

      {/* 3 · Guestlists */}
      <FlowSection n={3} title="Guestlist access" help="Pick which event guestlists this partner can submit attendees to.">
        <div className="o-gl-row">
          {[['Artists & guests', '#6E5BD8', 48, true], ['Backstage', '#1E7A6E', 22, true], ['Crew', '#1E6FB0', 60, false], ['Press', '#B86E00', 16, false]].map(([nm, col, cnt, on]) => (
            <div key={nm} className={`o-gl-chip ${on ? 'on' : ''}`}>
              <span className="ck">{on && <OI.check/>}</span><span className="dot" style={{ background: col }}/><span className="nm">{nm}</span><span className="cnt">{cnt} cap</span>
            </div>
          ))}
        </div>
      </FlowSection>

      {/* 4 · Item allocations */}
      <FlowSection n={4} title="Item allocations" help="Set a limit per item. Each allocation can override the order’s approval mode and optionally bind to event dates." right={<button className="btn xs"><OI.plus/>Add item</button>}>
        <div className="o-card" style={{ border: '1px solid var(--border-2)' }}>
          <table className="o-alloc-table">
            <thead><tr><th>Item</th><th>Approval</th><th>Dates</th><th className="num">Limit</th><th className="num">Req</th><th className="num">Rem</th></tr></thead>
            <tbody>
              {ITEM_ALLOC.slice(0, 3).map((a) => (
                <tr key={a.id} className={show.exceeded && a.id === 'i1' ? 'blocked' : ''}>
                  <td><div className="it-cell"><span className={`it-catpill ${a.cat}`} style={{ width: 24, height: 24, borderRadius: 6, justifyContent: 'center' }}>{a.ic}</span><div className="nm">{a.name}</div></div></td>
                  <td><ApprovalBadge mode={a.mode}/></td>
                  <td style={{ fontSize: 11.5, color: 'var(--text-muted)' }}><span className="o-itchip"><OI.cal/>{a.date}</span></td>
                  <td className="num"><span style={{ display: 'inline-flex', alignItems: 'center', height: 26, padding: '0 8px', border: `1px solid ${show.exceeded && a.id === 'i1' ? 'var(--danger)' : 'var(--border-2)'}`, borderRadius: 6, fontFamily: 'var(--font-mono)', background: 'var(--panel-bg)' }}>{show.exceeded && a.id === 'i1' ? 14 : a.limit}</span></td>
                  <td className="num">{a.req}</td>
                  <td className="num r">{show.exceeded && a.id === 'i1' ? <b style={{ color: 'var(--danger)' }}>−4</b> : a.rem}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {show.exceeded && <div className="o-valid" style={{ marginTop: 10 }}><div className="vr err"><span className="ic"><OI.err/></span><span><b>AAA Wristband</b> limit of 14 is below the 18 already requested — raise the limit or decline 4 requests.</span></div></div>}
      </FlowSection>

      {/* 5 · Rules */}
      <FlowSection n={5} title="Rules">
        <div className="it-form-grid" style={{ gridTemplateColumns: '1fr 1fr', rowGap: 14 }}>
          <div className="it-field"><label className="flab">Max attendees</label><input className="it-input num" defaultValue="16" readOnly/></div>
          <div className="it-field"><label className="flab">Deadline</label><input className={`it-input ${show.pastDeadline ? 'error' : ''}`} defaultValue={show.pastDeadline ? 'Apr 2, 2026' : 'Apr 20, 2026'} readOnly/>{show.pastDeadline && <span className="ferror"><OI.err/>Deadline is in the past.</span>}</div>
          <div className="it-field full"><label className="flab">Approval mode</label>
            <div className="it-seg-lg"><button className="on">Manual review</button><button>Auto approval</button></div>
          </div>
        </div>
        <div className={`it-ck-row on`} style={{ marginTop: 12 }}><span className="box"><OI.check/></span><div className="body"><div className="lab">Allow partner edits after submit</div><div className="h">Partner can keep editing until the deadline or until you lock the order.</div></div></div>
        <div className={`it-ck-row`} style={{ marginTop: 6 }}><span className="box"/><div className="body"><div className="lab">Auto-lock after approval</div><div className="h">Locks the order automatically once you approve it.</div></div></div>
      </FlowSection>

      {/* 6 · Templates */}
      <FlowSection n={6} title="Templates" help="Pick the invite email and the portal layout the partner sees.">
        <div className="it-form-grid" style={{ gridTemplateColumns: '1fr 1fr', rowGap: 14 }}>
          <div className="it-field"><label className="flab">Email template</label><button className="it-select"><span className="val"><OI.mail/>Festival partner invite</span><span className="ch"><OI.chev/></span></button></div>
          <div className="it-field"><label className="flab">Portal template</label><button className="it-select"><span className="val"><OI.doc/>Standard portal</span><span className="ch"><OI.chev/></span></button></div>
        </div>
      </FlowSection>

      {/* validation summary / plan limit */}
      {(show.planLimit || show.noContact || show.pastDeadline || show.exceeded) && (
        <div className="o-valid">
          <div className="vh">Before you can send</div>
          {show.noContact && <div className="vr err"><span className="ic"><OI.err/></span><span>No contact selected with a valid email.</span></div>}
          {show.pastDeadline && <div className="vr err"><span className="ic"><OI.err/></span><span>Deadline is in the past.</span></div>}
          {show.exceeded && <div className="vr err"><span className="ic"><OI.err/></span><span>An allocation limit is below what’s already requested.</span></div>}
          {show.planLimit && <div className="vr warn"><span className="ic"><OI.warn/></span><span><b>Plan limit reached</b> — your workspace allows 5 active orders per event on the Team plan. Close an order or upgrade to add another.</span></div>}
          <div className="vr ok"><span className="ic"><OI.check/></span><span>Guestlist access and templates are set.</span></div>
        </div>
      )}
    </div>
  );
};

// ════════════ SEND-INVITE CONFIRMATION DIALOG ════════════
const SendInviteDialog = ({ o = orderByCode('ORD-13'), sent }) => {
  const p = orderPartner(o);
  const recips = o.contacts.map((oc) => ({ ...oc, c: p.contacts.find((c) => c.id === oc.cid) })).filter((r) => r.c && r.c.email);
  return (
    <div className="o-dialog-stage" data-component="SendInviteDialog">
      <div className="o-dialog">
        <div className="dh">
          <span className="dic"><OI.send/></span>
          <div className="dt"><h3>Send invite to {p.name}?</h3><div className="ds">The portal link will be activated and the invite emailed to the recipients below.</div></div>
        </div>
        <div className="db">
          <div className="o-dlg-recips">
            {recips.map((r) => (
              <div key={r.cid} className="o-dlg-recip"><span className={`av sm c${(r.c.id.charCodeAt(1) % 9) + 1}`}>{r.c.first[0] + r.c.last[0]}</span><div className="body"><div className="nm">{contactName(r.c)}</div><div className="em">{r.c.email}</div></div>{r.primary && <span className="o-recip-badge"><span className="ic"><OI.star/></span>Primary</span>}</div>
            ))}
          </div>
          <dl className="o-dlg-kv">
            <dt>Order</dt><dd><span className="o-code">{o.code}</span></dd>
            <dt>Partner</dt><dd>{p.name}</dd>
            <dt>Event</dt><dd>{EVENT.name}</dd>
            <dt>Deadline</dt><dd><OI.cal/>{o.deadline}, 2026</dd>
            <dt>Email template</dt><dd><span className="o-itchip"><OI.mail/>{o.emailTemplate}</span></dd>
          </dl>
          <div className="o-helper amber" style={{ alignItems: 'center' }}><span className="ic"><OI.link/></span><span>Sending <b>activates the portal link</b>. The partner can submit attendees until the deadline.</span></div>
        </div>
        <div className="df"><span className="grow"/><button className="btn sm ghost">Cancel</button><button className="btn sm primary"><OI.send/>Send invite</button></div>
      </div>
    </div>
  );
};

// ════════════ PORTAL ROTATE / REVOKE DIALOGS ════════════
const RotateLinkDialog = ({ rotated }) => (
  <div className="o-dialog-stage" data-component="RotateLinkDialog">
    <div className="o-dialog">
      <div className="dh"><span className="dic warn"><OI.rotate/></span><div className="dt"><h3>Rotate portal link?</h3><div className="ds">A fresh link is generated. The <b>old link stops working immediately</b> — anyone using it will need the new one.</div></div></div>
      <div className="db">
        {!rotated ? (
          <div className="o-helper amber"><span className="ic"><OI.warn/></span><span>Recipients who already opened the portal keep their session, but the old URL can no longer be used to re-open it.</span></div>
        ) : (
          <>
            <div className="o-onetime"><span className="ic"><OI.info/></span>Shown once — copy it now. You won’t be able to see this link again.</div>
            <div className="o-link-field"><span className="url">https://portal.attendoor.com/o/Xq7-9fK2-newlink-2a</span><button className="btn xs primary"><OI.copy/>Copy</button></div>
          </>
        )}
      </div>
      <div className="df"><span className="grow"/>{!rotated ? <><button className="btn sm ghost">Cancel</button><button className="btn sm primary"><OI.rotate/>Rotate link</button></> : <button className="btn sm primary"><OI.check/>Done</button>}</div>
    </div>
  </div>
);

const RevokeLinkDialog = () => (
  <div className="o-dialog-stage" data-component="RevokeLinkDialog">
    <div className="o-dialog">
      <div className="dh"><span className="dic danger"><OI.ban/></span><div className="dt"><h3>Revoke portal link?</h3><div className="ds">The existing portal link <b>stops working</b> and the partner can no longer submit attendees. You can send a new invite later to re-activate it.</div></div></div>
      <div className="db"><div className="o-helper amber" style={{ background: 'var(--danger-soft)', borderColor: 'rgba(200,54,45,0.2)', color: 'var(--danger)' }}><span className="ic" style={{ color: 'var(--danger)' }}><OI.warn/></span><span>This is destructive. Already-submitted attendees and approvals are kept.</span></div></div>
      <div className="df"><span className="grow"/><button className="btn sm ghost">Cancel</button><button className="btn sm danger"><OI.ban/>Revoke link</button></div>
    </div>
  </div>
);

// ════════════ PARTNER-DRAWER CONTEXTUAL ORDERS TAB ════════════
// Contextual overview of a partner's related orders across events — NOT
// the full order editor. "Create order" opens an event-picker step first.
const PartnerOrdersTab = ({ p, eventPicker }) => {
  if (eventPicker) {
    return (
      <div data-component="PartnerOrdersTab" data-variant="EventPicker">
        <div className="po-evpick">
          <p className="lead">Orders are event-scoped. Choose the event to create <b>{p.name}</b>’s order in — you’ll continue in that event’s create-order flow.</p>
          {[['Mainstage Fest 2026', 'Jul 18–20, 2026', 'img-mainstage'], ['Amsterdam Tech Summit', 'Sep 4, 2026', 'img-summit'], ['Partner Dinner Rotterdam', 'Oct 11, 2026', 'img-dinner']].map(([nm, dt, th]) => (
            <div key={nm} className="po-evrow"><span className={`th mbr-acc-chip ${th}`} style={{ width: 30, height: 30, marginLeft: 0 }}/><div className="body"><div className="nm">{nm}</div><div className="dt">{dt}</div></div><span className="chev"><OI.caret/></span></div>
          ))}
          <div className="route-note"><span className="ic"><OI.info/></span><span>Choosing an event routes to <b>/events/…/orders/new</b> — the full editor lives in the event, not this drawer.</span></div>
        </div>
      </div>
    );
  }
  const list = ordersForPartner(p.id);
  const sum = {
    active: list.filter((o) => ['sent', 'submitted', 'pending', 'changes'].includes(o.status)).length,
    pending: list.filter((o) => o.status === 'pending').length,
    approved: list.filter((o) => o.status === 'approved').length,
    closed: list.filter((o) => ['closed', 'locked'].includes(o.status)).length,
  };
  return (
    <div data-component="PartnerOrdersTab">
      <div className="po-summary">
        <div className="po-sum active"><div className="v">{sum.active}</div><div className="k">Active</div></div>
        <div className="po-sum pending"><div className="v">{sum.pending}</div><div className="k">Pending</div></div>
        <div className="po-sum approved"><div className="v">{sum.approved}</div><div className="k">Approved</div></div>
        <div className="po-sum"><div className="v">{sum.closed}</div><div className="k">Closed</div></div>
      </div>
      <div className="po-bar"><span className="lbl">Recent orders</span><button className="btn xs primary"><OI.plus/>Create order</button></div>
      {list.length === 0 ? (
        <div className="po-list"><div className="o-rev-empty" style={{ border: '1px solid var(--border-2)', borderRadius: 10 }}><span className="glyph" style={{ background: 'var(--panel-bg-2)', borderColor: 'var(--border-2)', color: 'var(--text-muted)' }}><OI.doc/></span><div className="t">No orders for this partner</div><div className="d">This partner hasn’t been invited to an event yet.</div></div></div>
      ) : (
        <div className="po-list">
          {list.map((o) => (
            <div key={o.code} className="po-order">
              <div className="body">
                <div className="l1"><span className="o-code">{o.code}</span><span className="ev">{EVENT.name}</span><OrderStatusBadge status={o.status}/></div>
                <div className="l2">
                  <span className="o-deadline" style={{ fontSize: 11 }}><OI.cal/>{o.deadline === '—' ? 'No deadline' : o.deadline}</span><span className="sep">·</span>
                  <span>{o.attendees.req} att</span>{o.attendees.pen > 0 && <span className="pend">· {o.attendees.pen} pending</span>}<span className="sep">·</span>
                  <span>{o.items.req} items</span>{o.items.pen > 0 && <span className="pend">· {o.items.pen} pending</span>}<span className="sep">·</span>
                  <PortalBadge state={o.portal}/>
                </div>
              </div>
              <span className="chev"><OI.caret/></span>
            </div>
          ))}
        </div>
      )}
      <div className="po-foot"><button className="btn sm block"><OI.doc/>View all {p.name} orders</button></div>
    </div>
  );
};

// Extended partner drawer header tabs: Details / Contacts / Orders / Activity
const PartnerDetailTabsX = ({ active = 'details', contactCount, orderCount }) => (
  <div className="mbr-detail-tabs" data-component="PartnerDetailTabsX">
    <button className={`tab ${active === 'details' ? 'on' : ''}`}>Details</button>
    <button className={`tab ${active === 'contacts' ? 'on' : ''}`}>Contacts {contactCount != null && <span className="ct">{contactCount}</span>}</button>
    <button className={`tab ${active === 'orders' ? 'on' : ''}`}>Orders {orderCount != null && <span className="ct">{orderCount}</span>}</button>
    <button className={`tab ${active === 'activity' ? 'on' : ''}`}>Activity</button>
  </div>
);

// Extended partner detail panel (adds Orders tab). Wraps the existing tabs.
const PartnerDetailPanelX = ({ p, tab = 'details', onClose, headerMenuOpen, contactMenuFor, eventPicker }) => {
  const readOnly = p.status === 'archived';
  const contactCount = activeContacts(p).length;
  const orderCount = ordersForPartner(p.id).length;
  return (
    <section className="panel mbr-side" data-component="PartnerDetailPanelX" data-state={p.status}>
      <PartnerDetailHeader p={p} onClose={onClose} menuOpen={headerMenuOpen}/>
      <PartnerDetailTabsX active={tab} contactCount={contactCount} orderCount={orderCount}/>
      <div className="mbr-detail-body">
        {tab === 'details'  && <PartnerDetailsTab  p={p} canEdit={!readOnly}/>}
        {tab === 'contacts' && <PartnerContactsTab p={p} canEdit={!readOnly} menuFor={contactMenuFor}/>}
        {tab === 'orders'   && <PartnerOrdersTab p={p} eventPicker={eventPicker}/>}
        {tab === 'activity' && <PartnerActivityTab p={p}/>}
        {(tab === 'details' || tab === 'contacts') && (
          <div className="mbr-danger">
            {p.status === 'archived'
              ? <><div className="desc">Restore this partner to move it back to the Active list. Its contacts and history are kept.</div><button className="btn xs"><OI.restore/>Restore partner</button></>
              : <><div className="desc">Archiving removes this partner from the Active list. It is not deleted — you can restore it anytime, and its history is kept.</div><button className="btn xs danger"><OI.archive/>Archive partner</button></>}
          </div>
        )}
      </div>
    </section>
  );
};

Object.assign(window, {
  FLOW_STEPS, OrderFlowHeader, OrderStepper, FlowSection, OrderConfigureFlow,
  SendInviteDialog, RotateLinkDialog, RevokeLinkDialog,
  PartnerOrdersTab, PartnerDetailTabsX, PartnerDetailPanelX,
});
