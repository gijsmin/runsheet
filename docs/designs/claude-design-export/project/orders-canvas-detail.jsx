// orders-canvas-detail.jsx
// The full order-detail route: header (context + actions menu), page-level
// tabs (Overview / Attendees / Items / Activity) and each tab body.
// A detail route — NOT the partner drawer. Approving an order never
// cascades to pending attendees or pending item requests; those are
// reviewed on their own tabs, and the UI says so explicitly.

// ───────── status → available primary actions ─────────
const ORDER_ACTIONS = {
  draft:     [['send', 'Send invite', 'primary']],
  sent:      [['changes', 'Request changes'], ['decline', 'Decline', 'danger']],
  submitted: [['approve', 'Approve order', 'primary'], ['changes', 'Request changes'], ['decline', 'Decline', 'danger']],
  pending:   [['approve', 'Approve order', 'primary'], ['changes', 'Request changes'], ['decline', 'Decline', 'danger']],
  changes:   [['send', 'Resend invite'], ['decline', 'Decline', 'danger']],
  approved:  [['lock', 'Lock', 'primary'], ['reopen', 'Reopen']],
  declined:  [['reopen', 'Reopen']],
  locked:    [['close', 'Close', 'primary'], ['reopen', 'Reopen']],
  closed:    [['reopen', 'Reopen']],
};
const ACT_ICON = { send: <OI.send/>, changes: <OI.changes/>, approve: <OI.approve/>, decline: <OI.decline/>, lock: <OI.lock/>, reopen: <OI.reopen/>, close: <OI.ban/> };

// ───────── Order detail header ─────────
const OrderDetailHeader = ({ o, tab = 'overview', menuOpen, perm = 'full' }) => {
  const p = orderPartner(o);
  const pc = o.contacts.find((c) => c.primary);
  const recip = pc ? p.contacts.find((c) => c.id === pc.cid) : null;
  const acts = ORDER_ACTIONS[o.status] || [];
  const canManage = perm === 'full';
  return (
    <div className="o-head" data-component="OrderDetailHeader" data-state={o.status}>
      <div className="ctx">
        <span>{EVENT.name}</span><span className="sep">·</span><span>Orders</span>
        <span className="sep">·</span><span className="o-code">{o.code}</span>
      </div>
      <div className="row">
        <PartnerLogo p={p} size="lg"/>
        <div className="titles">
          <h1>{p.name}</h1>
          <div className="sub">
            <span>{o.code}</span><span className="sep">·</span>
            <span>{EVENT.name}</span>
            {recip && <><span className="sep">·</span><span>Primary recipient <b>{contactName(recip)}</b></span></>}
          </div>
        </div>
        <div className="actions">
          {canManage ? acts.map(([k, label, tone]) => (
            <button key={k} className={`btn sm ${tone === 'primary' ? 'primary' : tone === 'danger' ? 'danger' : ''}`}>
              <span className="ic">{ACT_ICON[k]}</span>{label}
            </button>
          )) : <span className="o-badge closed" style={{ height: 26 }}><span className="ic"><OI.eye/></span>{perm === 'reviewer' ? 'Reviewer' : 'View-only'}</span>}
          <div style={{ position: 'relative' }}>
            <button className="icon-btn bordered" title="More actions" style={{ width: 30, height: 30 }}><OI.more/></button>
            {menuOpen && (
              <div className="it-menu" style={{ position: 'absolute', top: 34, right: 0, zIndex: 30, minWidth: 200 }} data-component="OrderActionsMenu">
                <span className="it-mi"><span className="ic"><OI.copy/></span>Copy order link</span>
                <span className="it-mi"><span className="ic"><OI.doc/></span>Duplicate order</span>
                <div className="it-mi-sep"/>
                <span className="it-mi"><span className="ic"><OI.rotate/></span>Rotate portal link</span>
                <span className="it-mi danger"><span className="ic"><OI.ban/></span>Revoke portal link</span>
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="chips">
        <OrderStatusBadge status={o.status}/>
        <ApprovalBadge mode={o.approvalMode}/>
        <PortalBadge state={o.portal}/>
        {o.deadline !== '—' && <span className={`o-deadline ${o.deadlinePast ? 'past' : ''}`} style={{ height: 21, padding: '0 9px', border: '1px solid var(--border-2)', borderRadius: 999 }}><span className="ic"><OI.cal/></span>Deadline {o.deadline}</span>}
        {recip && <span className="recip"><span className="av sm c2" style={{ width: 16, height: 16, fontSize: 8 }}>{recip.first[0] + recip.last[0]}</span>To <b>{contactName(recip)}</b></span>}
      </div>
    </div>
  );
};

const OrderDetailTabs = ({ tab = 'overview', pendAtt = 0, pendItems = 0 }) => (
  <div className="o-tabs" data-component="OrderDetailTabs" style={{ borderBottom: '1px solid var(--border-1)', background: 'var(--panel-bg)' }}>
    <button className={`o-tab ${tab === 'overview' ? 'on' : ''}`}>Overview</button>
    <button className={`o-tab ${tab === 'attendees' ? 'on' : ''}`}>Attendees {pendAtt > 0 && <span className="vdot"/>}<span className="ct">{pendAtt > 0 ? pendAtt : ''}{pendAtt > 0 ? ' pend' : ''}</span></button>
    <button className={`o-tab ${tab === 'items' ? 'on' : ''}`}>Items {pendItems > 0 && <span className="vdot"/>}<span className="ct">{pendItems > 0 ? pendItems + ' pend' : ''}</span></button>
    <button className={`o-tab ${tab === 'activity' ? 'on' : ''}`}>Activity</button>
  </div>
);

// ───────── Overview tab ─────────
const OPropRow = ({ lab, children, muted }) => (
  <div className="p"><span className="lab">{lab}</span><span className={`val ${muted ? 'muted' : ''}`}>{children}</span></div>
);

const OrderOverviewTab = ({ o }) => {
  const p = orderPartner(o);
  const recips = o.contacts.map((oc) => ({ ...oc, c: p.contacts.find((c) => c.id === oc.cid) })).filter((r) => r.c);
  const allocBlocked = ITEM_ALLOC.filter((a) => a.rem === 0).length;
  return (
    <div className="o-wrap" data-component="OrderOverviewTab">
      {/* lifecycle helper — approval doesn't cascade */}
      {(o.status === 'pending' || o.status === 'submitted') && (
        <div className="o-helper">
          <span className="ic"><OI.info/></span>
          <span><b>Approving this order</b> confirms the order itself — it does <b>not</b> approve the {o.attendees.pen} pending attendees or {o.items.pen} pending item requests. Review those on the Attendees and Items tabs.</span>
        </div>
      )}
      {o.changeMsg && (
        <div className="o-msg">
          <div className="mh"><OI.changes/>Latest change request</div>
          <div className="mt">{o.changeMsg}</div>
          <div className="mf">Sent to partner by Admin User · {o.updated}</div>
        </div>
      )}

      <div className="o-cols wide-left">
        {/* Partner card */}
        <div className="o-card">
          <div className="ch"><h3>Partner</h3><span className="h-act"><OI.partners/>View partner</span></div>
          <div className="cb">
            <div className="o-ptn-card">
              <PartnerLogo p={p} size="lg"/>
              <div className="txt">
                <div className="nm">{p.name}<PartnerTypeBadge type={p.type}/></div>
                <div className="meta"><span className="ptn-link"><span className="ic"><OI.globe/></span>{p.domain}</span><span className="sep">·</span><span>{activeContacts(p).length} contacts</span></div>
              </div>
            </div>
          </div>
        </div>
        {/* Deadline / approval / rules quick props */}
        <div className="o-card">
          <div className="ch"><h3>Rules</h3></div>
          <div className="cb" style={{ paddingTop: 4, paddingBottom: 4 }}>
            <div className="o-props">
              <OPropRow lab="Approval mode"><ApprovalBadge mode={o.approvalMode}/></OPropRow>
              <OPropRow lab="Max attendees"><b style={{ fontVariantNumeric: 'tabular-nums' }}>{o.maxAttendees}</b></OPropRow>
              <OPropRow lab="Deadline" muted={o.deadline === '—'}>{o.deadline === '—' ? 'Not set' : o.deadline + ', 2026'}</OPropRow>
            </div>
          </div>
        </div>
      </div>

      {/* Selected contacts / recipient snapshots */}
      <div className="o-card">
        <div className="ch"><h3>Recipients</h3><span className="h-act primary"><OI.userplus/>Manage recipients</span></div>
        <div className="cb" style={{ paddingTop: 2, paddingBottom: 2 }}>
          {recips.length === 0 ? (
            <div style={{ padding: '14px 0', fontSize: 12.5, color: 'var(--text-muted)' }}>No recipients selected yet. Add a partner contact to send the invite.</div>
          ) : (
            <div className="o-recips">
              {recips.map((r) => (
                <div key={r.cid} className="o-recip">
                  <span className={`av sm c${(r.c.id.charCodeAt(1) % 9) + 1}`}>{r.c.first[0] + r.c.last[0]}</span>
                  <div className="body">
                    <div className="nm">{contactName(r.c)}{r.primary && <span className="o-recip-badge"><span className="ic"><OI.star/></span>Primary</span>}<span style={{ fontWeight: 400, color: 'var(--text-muted)', fontSize: 11.5 }}>{r.c.role}</span></div>
                    {r.c.email ? <div className="em">{r.c.email}</div> : <span className="noemail"><OI.warn/>No email — can’t receive invite</span>}
                  </div>
                  {r.c.email && (r.sent ? <span className="sent"><OI.check/>Invite sent {r.sent}</span> : <span className="sent no">Not sent</span>)}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Item allocations summary */}
      <div className="o-card">
        <div className="ch"><h3>Item allocations</h3><span className="h-act"><OI.edit/>Edit</span></div>
        <div className="cb flush">
          <table className="o-alloc-table">
            <thead><tr><th>Item</th><th>Approval</th><th className="num">Limit</th><th className="num">Req</th><th className="num">Appr</th><th className="num">Pend</th><th className="num">Rem</th><th>State</th></tr></thead>
            <tbody>
              {ITEM_ALLOC.map((a) => {
                const state = a.rem === 0 ? (a.pen > 0 ? 'blocked' : 'full') : a.rem <= 2 ? 'near' : 'available';
                return (
                  <tr key={a.id} className={state === 'blocked' ? 'blocked' : ''}>
                    <td><div className="it-cell"><span className={`it-ico`} style={{ width: 26, height: 26 }}><span className={`it-catpill ${a.cat}`} style={{ background: 'transparent', border: 0, padding: 0 }}>{a.ic}</span></span><div><div className="nm">{a.name}</div><div className="ty">{a.type} · {a.date}</div></div></div></td>
                    <td><ApprovalBadge mode={a.mode}/></td>
                    <td className="num">{a.limit}</td>
                    <td className="num">{a.req}</td>
                    <td className="num a">{a.app}</td>
                    <td className={`num p ${a.pen === 0 ? 'zero' : ''}`}>{a.pen > 0 ? <b>{a.pen}</b> : '0'}</td>
                    <td className="num r">{a.rem}</td>
                    <td><AllocBadge state={state}/></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="o-alloc-foot">
            <span className="stat">Guestlist access: <b>{o.guestlists.join(', ')}</b></span>
            <span className="grow"/>
            {allocBlocked > 0 && <span className="o-impact blocked"><OI.warn/>{allocBlocked} item{allocBlocked > 1 ? 's' : ''} fully allocated</span>}
          </div>
        </div>
      </div>

      {/* Portal + templates */}
      <div className="o-cols">
        <div className="o-card o-portal-card">
          <div className="ch"><h3>Portal</h3><PortalBadge state={o.portal}/></div>
          <div className="cb">
            <div className="o-portal-statline">
              <div className="col"><div className="k">Status</div><div className="v"><PortalBadge state={o.portal}/></div></div>
              <div className="col"><div className="k">Last opened</div><div className="v">{o.portalLastOpened}</div></div>
              <div className="col"><div className="k">Token expires</div><div className="v">{o.portalExpires === '—' ? <span style={{ color: 'var(--text-muted)' }}>—</span> : o.portalExpires}</div></div>
            </div>
            {o.portal === 'active' && (
              <>
                <div className="o-link-field masked"><span className="url">https://portal.attendoor.com/o/••••••••••••</span><button className="btn xs"><OI.copy/>Copy</button></div>
                <div className="o-portal-acts"><button className="btn sm"><OI.rotate/>Rotate link</button><button className="btn sm danger"><OI.ban/>Revoke link</button></div>
                <div style={{ fontSize: 11, color: 'var(--text-quiet)' }}>Token values are never shown here. Use Rotate to issue a fresh link.</div>
              </>
            )}
            {o.portal === 'inactive' && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>The portal activates when the invite is sent.</div>}
          </div>
        </div>
        <div className="o-card">
          <div className="ch"><h3>Templates</h3></div>
          <div className="cb" style={{ paddingTop: 4, paddingBottom: 4 }}>
            <div className="o-props">
              <OPropRow lab="Email template"><span className="o-itchip"><OI.mail/>{o.emailTemplate}</span></OPropRow>
              <OPropRow lab="Portal template"><span className="o-itchip"><OI.doc/>{o.portalTemplate}</span></OPropRow>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ───────── Attendees review tab ─────────
const OrderAttendeesTab = ({ o, empty }) => {
  if (empty) {
    return (
      <div className="o-wrap" data-component="OrderAttendeesTab" data-variant="Empty">
        <div className="o-card">
          <div className="o-rev-empty">
            <span className="glyph"><OI.check/></span>
            <div className="t">No pending attendees</div>
            <div className="d">Every attendee the partner submitted has been reviewed. New submissions will appear here for approval.</div>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="o-wrap" data-component="OrderAttendeesTab">
      <div className="o-helper amber">
        <span className="ic"><OI.warn/></span>
        <span>Each attendee is reviewed individually. Approving an attendee may consume remaining allocation — <b>approving the order does not approve these</b>.</span>
      </div>
      <div className="o-card">
        <div className="o-review-head">
          <span className="ttl"><span className="ic"><OI.users/></span>Pending attendees</span>
          <span className="grow"/>
          <span className="ct">{PENDING_ATTENDEES.length} awaiting review</span>
        </div>
        {PENDING_ATTENDEES.map((a) => {
          const impact = a.impact === 'blocked'
            ? <span className="o-impact blocked"><OI.warn/>No remaining allocation</span>
            : a.impact === 'warn' || a.impact === 'last'
            ? <span className="o-impact warn"><OI.warn/>{a.impact === 'last' ? 'Uses the last remaining slot' : 'May consume remaining allocation'}</span>
            : <span className="o-impact"><OI.info/>Within allocation</span>;
          return (
            <div key={a.id} className="o-rev-row">
              <span className={`av c${a.av.slice(1)}`} style={{ width: 32, height: 32 }}>{a.name.split(' ').map((n) => n[0]).join('')}</span>
              <div className="body">
                <div className="nm">{a.name}<span className="o-itchip"><OI.list/>{a.guestlist}</span></div>
                <div className="sub">
                  <span style={{ color: 'var(--text-quiet)' }}>Submitted by partner</span><span className="sep">·</span>
                  <span className="o-itchips">{a.items.map((it, i) => <span key={i} className="o-itchip pending"><span className="d"/>{it.n}</span>)}</span>
                  <span className="sep">·</span>{impact}
                </div>
              </div>
              <div className="acts">
                <button className="btn xs danger"><OI.decline/>Decline</button>
                <button className={`btn xs ${a.impact === 'blocked' ? 'disabled' : 'primary'}`} disabled={a.impact === 'blocked'} title={a.impact === 'blocked' ? 'No remaining allocation' : undefined}><OI.approve/>Approve</button>
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ fontSize: 11, color: 'var(--text-quiet)', textAlign: 'center' }}>Reviewed attendees move to the event Attendees list. There is no bulk approve — each consumes allocation individually.</div>
    </div>
  );
};

// ───────── Items review tab ─────────
const OrderItemsTab = ({ o }) => (
  <div className="o-wrap" data-component="OrderItemsTab">
    <div className="o-card">
      <div className="ch"><h3>Item allocations</h3><span className="h-act"><OI.edit/>Edit allocations</span></div>
      <div className="cb flush">
        <table className="o-alloc-table">
          <thead><tr><th>Item</th><th>Approval</th><th className="num">Limit</th><th className="num">Req</th><th className="num">Appr</th><th className="num">Pend</th><th className="num">Rem</th><th>Usage</th><th>State</th></tr></thead>
          <tbody>
            {ITEM_ALLOC.map((a) => {
              const state = a.rem === 0 ? (a.pen > 0 ? 'blocked' : 'full') : a.rem <= 2 ? 'near' : 'available';
              const total = a.limit || 1;
              return (
                <tr key={a.id} className={state === 'blocked' ? 'blocked' : ''}>
                  <td><div className="it-cell"><span className={`it-catpill ${a.cat}`} style={{ width: 26, height: 26, borderRadius: 6, justifyContent: 'center' }}>{a.ic}</span><div><div className="nm">{a.name}</div><div className="ty">{a.type} · {a.date}</div></div></div></td>
                  <td><ApprovalBadge mode={a.mode}/></td>
                  <td className="num">{a.limit}</td>
                  <td className="num">{a.req}</td>
                  <td className="num a">{a.app}</td>
                  <td className={`num p ${a.pen === 0 ? 'zero' : ''}`}>{a.pen > 0 ? <b>{a.pen}</b> : '0'}</td>
                  <td className="num r">{a.rem}</td>
                  <td><span className="o-meter"><i className="a" style={{ width: `${(a.app / total) * 100}%` }}/><i className="p" style={{ width: `${(a.pen / total) * 100}%` }}/></span></td>
                  <td><AllocBadge state={state}/></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="o-alloc-foot"><span className="stat">Total approved <b>{ITEM_ALLOC.reduce((s, a) => s + a.app, 0)}</b></span><span className="stat">Pending <b style={{ color: 'var(--warn)' }}>{ITEM_ALLOC.reduce((s, a) => s + a.pen, 0)}</b></span><span className="grow"/><span className="stat">Remaining <b>{ITEM_ALLOC.reduce((s, a) => s + a.rem, 0)}</b></span></div>
      </div>
    </div>

    <div className="o-helper">
      <span className="ic"><OI.info/></span>
      <span>Item requests are reviewed per request. A request can be approved only while its allocation has remaining capacity — otherwise it is <b>blocked</b> with a visible reason.</span>
    </div>

    <div className="o-card">
      <div className="o-review-head"><span className="ttl"><span className="ic"><OI.box/></span>Pending item requests</span><span className="grow"/><span className="ct">{ITEM_REQUESTS.length} awaiting review</span></div>
      {ITEM_REQUESTS.map((r) => {
        const alloc = ITEM_ALLOC.find((a) => a.id === r.allocId);
        return (
          <div key={r.id} className="o-rev-row">
            <span className={`it-catpill ${alloc.cat}`} style={{ width: 30, height: 30, borderRadius: 7, justifyContent: 'center', flex: '0 0 30px' }}>{alloc.ic}</span>
            <div className="body">
              <div className="nm">{r.item} <span style={{ fontWeight: 400, color: 'var(--text-muted)', fontSize: 11.5 }}>×{r.qty}</span></div>
              <div className="sub"><span>Requested by <b style={{ color: 'var(--text-secondary)' }}>{r.who}</b></span><span className="sep">·</span><span>{r.ts}</span><span className="sep">·</span>
                {r.blocked ? <span className="o-impact blocked"><OI.warn/>No remaining allocation</span> : <span className="o-impact"><OI.info/>{alloc.rem} remaining</span>}
              </div>
            </div>
            <div className="acts">
              <button className="btn xs danger"><OI.decline/>Decline</button>
              <button className={`btn xs ${r.blocked ? 'disabled' : 'primary'}`} disabled={r.blocked} title={r.blocked ? 'No remaining allocation' : undefined}><OI.approve/>Approve</button>
            </div>
          </div>
        );
      })}
    </div>

    <div className="o-card">
      <div className="ch"><h3>Recently approved</h3></div>
      <div className="o-rev-row is-done">
        <span className="it-catpill access" style={{ width: 30, height: 30, borderRadius: 7, justifyContent: 'center', flex: '0 0 30px' }}><OI.ticket/></span>
        <div className="body"><div className="nm">AAA Wristband ×1</div><div className="sub"><span>Approved for <b style={{ color: 'var(--text-secondary)' }}>Theo Vance</b></span><span className="sep">·</span><span>Apr 10</span></div></div>
        <div className="acts"><button className="btn xs"><OI.reopen/>Revoke before issuing</button></div>
      </div>
    </div>
  </div>
);

// ───────── Activity tab ─────────
const OrderActivityTab = ({ o }) => {
  const groups = [
    { day: 'Today', rows: [
      { tone: 'amber',  ic: <OI.changes/>, t: <>Submitted for review <span className="muted">· partner completed the portal</span></>, who: 'Partner · Mara Lind', when: '08:12' },
      { tone: 'indigo', ic: <OI.box/>,     t: <>Item allocation changed <span className="muted">· AAA Wristband limit 16 → 18</span></>, who: 'Admin User', when: 'Yesterday' },
    ]},
    { day: 'Earlier', rows: [
      { tone: 'green',  ic: <OI.send/>,    t: <>Invite sent <span className="muted">· to 2 recipients</span></>, who: 'Owner User', when: 'Apr 8' },
      { tone: 'indigo', ic: <OI.rotate/>,  t: <>Portal link rotated</>, who: 'Owner User', when: 'Apr 8' },
      { tone: '',       ic: <OI.cal/>,     t: <>Deadline changed <span className="muted">· from Apr 18 to Apr 20</span></>, who: 'Admin User', when: 'Apr 7' },
      { tone: '',       ic: <OI.approve/>, t: <>Approval mode changed <span className="muted">· Auto → Manual review</span></>, who: 'Admin User', when: 'Apr 7' },
      { tone: '',       ic: <OI.edit/>,    t: <>Notes changed</>, who: 'Admin User', when: 'Apr 6' },
      { tone: 'indigo', ic: <OI.doc/>,     t: <>Order created</>, who: 'Owner User', when: 'Apr 6' },
    ]},
  ];
  return (
    <div className="o-wrap" data-component="OrderActivityTab">
      <div className="o-helper neutral"><span className="ic"><OI.shield/></span><span>Activity records <b>what changed</b>, never sensitive values — no raw portal tokens, token hashes or free-text contents. Entries read “Notes changed”, “Deadline changed from X to Y”, “Portal link rotated”.</span></div>
      <div className="o-card">
        <div className="cb">
          <div className="o-activity">
            {groups.map((g) => (
              <div key={g.day} className="o-act-grp">
                <div className="day">{g.day}</div>
                {g.rows.map((r, i) => (
                  <div key={i} className="o-act-row">
                    <div className="gl"><span className={`dot2 ${r.tone}`}>{r.ic}</span></div>
                    <div className="b"><div className="t">{r.t}</div><div className="who">{r.who}</div></div>
                    <span className="when">{r.when}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// ───────── compose detail body ─────────
const OrderDetailBody = ({ o, tab = 'overview', attEmpty }) => (
  <div className="o-body">
    {tab === 'overview'  && <OrderOverviewTab o={o}/>}
    {tab === 'attendees' && <OrderAttendeesTab o={o} empty={attEmpty}/>}
    {tab === 'items'     && <OrderItemsTab o={o}/>}
    {tab === 'activity'  && <OrderActivityTab o={o}/>}
  </div>
);

const OrderDetailRoute = ({ o, tab = 'overview', menuOpen, perm = 'full', attEmpty, readOnlyEvent }) => (
  <section className="panel o-detail" data-component="OrderDetailRoute" data-state={o.status}>
    {readOnlyEvent && <div className="o-robanner"><span className="ic"><OI.lock/></span><b>This event is archived.</b><span>Orders are read-only — lifecycle and portal actions are disabled.</span></div>}
    <OrderDetailHeader o={o} tab={tab} menuOpen={menuOpen} perm={readOnlyEvent ? 'view' : perm}/>
    <OrderDetailTabs tab={tab} pendAtt={o.attendees.pen} pendItems={o.items.pen}/>
    <OrderDetailBody o={o} tab={tab} attEmpty={attEmpty}/>
  </section>
);

Object.assign(window, {
  ORDER_ACTIONS, OrderDetailHeader, OrderDetailTabs, OPropRow,
  OrderOverviewTab, OrderAttendeesTab, OrderItemsTab, OrderActivityTab,
  OrderDetailBody, OrderDetailRoute,
});
