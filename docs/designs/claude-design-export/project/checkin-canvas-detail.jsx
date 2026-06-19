// checkin-canvas-detail.jsx
// Right-pane content for the Check-in module: Door overview (no selection),
// the selected-attendee check-in workspace (CTA states), issuable item rows,
// and the dialogs (Assign item, Undo issued, Issue quantity).

// ───────── Door overview (no selection) ─────────
const DoorOverview = () => {
  const recents = [
    { name: 'Jordan Lee',    time: '14:32', by: 'Jonas' },
    { name: 'Priya Nair',    time: '12:18', by: 'Jonas' },
    { name: 'Marco Bianchi', time: '07:55', by: 'Jonas' },
  ];
  const stats = [
    { v: '268', d: 'of 412', k: 'Checked in', cls: 'in' },
    { v: '144', d: 'attendees', k: 'Not checked in', cls: 'out' },
    { v: '22',  d: 'attendees', k: 'Pending', cls: 'pending' },
    { v: '5',   d: 'attendees', k: 'Declined', cls: 'declined' },
  ];
  return (
    <div className="ck-door" data-component="DoorOverview">
      <div className="ck-door-head">
        <span className="ck-door-ic"><CI.door/></span>
        <div>
          <div className="ttl">Door overview</div>
          <div className="sub">Sat 15 · live check-in</div>
        </div>
        <div className="grow" style={{ flex: 1 }}/>
        <span className="ck-progress"><i style={{ width: '65%' }}/></span>
      </div>

      <div className="ck-statgrid">
        {stats.map(s => (
          <div key={s.k} className={`ck-stat ${s.cls}`}>
            <div className="num">{s.v} <span className="den">{s.d}</span></div>
            <div className="lbl">{s.k}</div>
          </div>
        ))}
      </div>

      <div className="dp-sec-h" style={{ marginTop: 4 }}>Recent check-ins<span className="grow"/><button className="a">View all</button></div>
      <div className="aitems">
        {recents.map((r,i) => (
          <div key={i} className="aitem ck-recent">
            <Av name={r.name} size={26}/>
            <div className="info">
              <div className="nm">{r.name}</div>
              <div className="meta"><CI.clock/> {r.time} · by {r.by}</div>
            </div>
            <button className="btn sm ghost ck-undo"><CI.undo/> Undo</button>
          </div>
        ))}
      </div>

      <div className="ck-kbdhint">
        <span className="kbd">/</span> search · <span className="kbd">↑</span><span className="kbd">↓</span> move · <span className="kbd">↵</span> open · <span className="kbd">C</span> check in
      </div>
    </div>
  );
};

// ───────── Detail header (check-in flavour) ─────────
const CkDetailHeader = ({ a, mobile, actions = true }) => (
  <header className={`dp-head ck-head ${mobile ? 'compact' : ''}`} data-component="AttendeeDetailHeader" data-variant="Checkin">
    <Av name={a.name} size={mobile ? 34 : 40}/>
    <div className="info">
      <div className="ck-namerow">
        <span className="nm">{a.name}</span>
        <span className="ck-idbadge">{a.id}</span>
        <StatusBadge status={a.status}/>
      </div>
      <div className="ck-subrow">
        <button className="ck-listchip">{a.list}<span className="ch"><I.chev/></span></button>
        <span className="ck-email">sven@mainstagecrew.fi</span>
      </div>
    </div>
    {actions && !mobile && (
      <div className="acts">
        <button className="btn sm"><I.plus/> Assign item</button>
        <button className="icon-btn bordered" title="More"><I.more/></button>
        <span className="ck-navgrp">
          <button className="icon-btn" title="Previous"><CI.arrowL/></button>
          <button className="icon-btn" title="Next"><CI.arrowR/></button>
        </span>
        <button className="icon-btn" title="Back to overview"><CI.close/></button>
      </div>
    )}
    {actions && mobile && (
      <button className="icon-btn bordered" title="More"><I.more/></button>
    )}
  </header>
);

// ───────── Check-in CTA (the 5 states) ─────────
const CheckinCTA = ({ state = 'eligible', dateSuffix = 'Day 2', mobile }) => {
  if (state === 'checked-in') return (
    <div className="ck-cta-done" data-component="CheckinCTA" data-variant="CheckedIn">
      <span className="ico"><CI.check2/></span>
      <div className="txt">
        <div className="t1">Checked in 08:41</div>
        <div className="t2">by Jonas · {dateSuffix}</div>
      </div>
      <div className="grow" style={{ flex: 1 }}/>
      <button className="btn sm"><CI.undo/> Undo</button>
    </div>
  );
  if (state === 'pending') return (
    <div className="ck-cta-warn pending" data-component="CheckinCTA" data-variant="Pending">
      <span className="ico"><CI.warn/></span>
      <div className="txt">
        <div className="t1">Pending approval</div>
        <div className="t2">Approve this attendee before check-in.</div>
      </div>
      <div className="grow" style={{ flex: 1 }}/>
      <button className="btn sm ghost danger">Decline</button>
      <button className="btn sm primary">Approve</button>
    </div>
  );
  if (state === 'declined') return (
    <div className="ck-cta-warn declined" data-component="CheckinCTA" data-variant="Declined">
      <span className="ico"><I.x/></span>
      <div className="txt">
        <div className="t1">Declined</div>
        <div className="t2">Declined attendees are not eligible for check-in.</div>
      </div>
    </div>
  );
  if (state === 'readonly') return (
    <div className="ck-cta-warn readonly" data-component="CheckinCTA" data-variant="ReadOnly">
      <span className="ico"><CI.shield/></span>
      <div className="txt">
        <div className="t1">Read-only event</div>
        <div className="t2">This event is archived. Check-in is disabled.</div>
      </div>
    </div>
  );
  // eligible, not checked in
  return (
    <button className="btn primary lg block ck-cta" data-component="CheckinCTA" data-variant="Eligible">
      <I.gate/> Check in{dateSuffix ? ` · ${dateSuffix}` : ''}
    </button>
  );
};

// ───────── Issuable assigned-item row ─────────
const CkItemRow = ({ it, expanded, onStepper }) => {
  const remaining = it.total - it.issued;
  const badge = it.status === 'issued' ? 'issued' : it.status === 'pending' ? 'pending' : 'partial';
  const m = CITEM[it.kind] || { ic: <I.ticket/> };
  return (
    <div className={`aitem ck-item ${expanded ? 'expanded' : ''}`} data-component="AssignedItemRow" data-variant={`${it.kind}-${it.status}`}>
      <span className="ic">{m.ic}</span>
      <div className="info">
        <div className="nm">{it.count && it.count > 1 ? `${it.count}× ` : ''}{it.name}</div>
        <div className="meta">{it.cat} · {it.scope} · <b>{it.issued} of {it.total} issued</b></div>
      </div>
      <StatusBadge status={badge} label={it.status === 'issued' ? 'Issued' : it.status === 'pending' ? 'Pending' : 'Issued'} dot={it.status !== 'partial'}/>
      <div className="ck-item-acts">
        {it.status === 'issued' && null}
        {it.status === 'partial' && (
          <button className="btn sm primary">Issue{remaining > 1 ? ` (${remaining})` : ''}</button>
        )}
        {it.status === 'pending' && (
          <button className="btn sm disabled" disabled>Issue</button>
        )}
        <button className="more"><I.more/></button>
      </div>
    </div>
  );
};

// Inline "issue quantity" expansion row (Frame 5)
const IssueQuantityRow = ({ it, qty = 2 }) => {
  const remaining = it.total - it.issued;
  return (
    <div className="ck-issuepanel" data-component="IssueQuantity">
      <div className="ck-issue-l">
        <div className="t1">Issue quantity</div>
        <div className="t2">{remaining} of {it.total} remaining · {it.scope}</div>
      </div>
      <div className="ck-stepper">
        <button className="st"><CI.minus/></button>
        <span className="qv">{qty}</span>
        <button className="st"><I.plus/></button>
      </div>
      <button className="btn sm ghost">Cancel</button>
      <button className="btn sm primary">Issue {qty}</button>
    </div>
  );
};

// ───────── Details + Record summary + Related + History ─────────
const CkDetailBody = ({ a, cta = 'eligible', items = SVEN_ITEMS, issuingIndex = null }) => (
  <div className="dp-body ck-detailbody">
    {cta !== 'none' && <CheckinCTA state={cta}/>}

    <div>
      <div className="dp-sec-h">Details</div>
      <div className="qf ck-qf">
        <div className="field"><div className="k">Type</div><div className="v">Mainstage Crew</div></div>
        <div className="field"><div className="k">Company</div><div className="v">Mainstage Crew</div></div>
        <div className="field"><div className="k">Role</div><div className="v">Production lead</div></div>
        <div className="field"><div className="k">Arrival date</div><div className="v">Thu, Mar 13</div></div>
        <div className="field"><div className="k">Arrival time</div><div className="v">07:30 load-in</div></div>
        <div className="field"><div className="k">Access</div><div className="v">Stage · Backstage · Production office</div></div>
        <div className="field"><div className="k">Dietary</div><div className="v muted">— None</div></div>
      </div>
      <button className="ck-morefields">Show 4 more fields <span className="ch"><I.chev/></span></button>
    </div>

    <div>
      <div className="dp-sec-h">Assigned items<span className="grow"/><button className="a"><I.plus/> Assign item</button></div>
      <div className="aitems">
        {items.map((it, i) => (
          <React.Fragment key={i}>
            <CkItemRow it={it} expanded={issuingIndex === i}/>
            {issuingIndex === i && <IssueQuantityRow it={it}/>}
          </React.Fragment>
        ))}
      </div>
    </div>

    <div className="ck-two">
      <div>
        <div className="dp-sec-h">Record summary</div>
        <div className="qf ck-summary">
          <div className="field"><div className="k">Status</div><div className="v"><StatusBadge status={a.status}/></div></div>
          <div className="field"><div className="k">List</div><div className="v">Crew</div></div>
          <div className="field"><div className="k">Submitted</div><div className="v">Feb 28</div></div>
          <div className="field"><div className="k">Last updated</div><div className="v">Mar 12 · 09:14</div></div>
          <div className="field"><div className="k">Assigned items</div><div className="v">4 items · 2 issued</div></div>
          <div className="field"><div className="k">Notes</div><div className="v muted">— None</div></div>
        </div>
      </div>
      <div>
        <div className="dp-sec-h">Related attendees</div>
        <div className="aitems">
          <div className="aitem ck-related">
            <Av name="Lina Brandt" size={24}/>
            <div className="info"><div className="nm">Lina Brandt</div><div className="meta">Reports to · Guest</div></div>
            <StatusBadge status="pending" label="Pending"/>
          </div>
          <div className="aitem ck-related">
            <Av name="Marcus Brandt" size={24}/>
            <div className="info"><div className="nm">Marcus Brandt</div><div className="meta">Plus-one · Guest</div></div>
            <StatusBadge status="checked-in" label="Checked in"/>
          </div>
        </div>
      </div>
    </div>

    <div>
      <div className="dp-sec-h">Latest history<span className="grow"/><button className="a">View all</button></div>
      <div className="ck-timeline">
        {[
          ['Backstage wristband issued', 'by Jonas Marik', 'Today 08:41'],
          ['Parking pass approved', 'by Jonas Marik', 'Mar 12'],
          ['Approved for Crew list', 'by D. Park', 'Mar 10'],
          ['Submitted for review', '', 'Feb 28'],
        ].map(([t, by, when], i) => (
          <div key={i} className="ck-tl">
            <span className="dot"/>
            <span className="t">{t}{by && <span className="by"> {by}</span>}</span>
            <span className="when">{when}</span>
          </div>
        ))}
      </div>
    </div>
  </div>
);

// ───────── Assign item dialog (Frame 6) ─────────
const AssignItemDialog = () => {
  const picker = [
    { kind: 'parking', name: 'Parking pass',     cat: 'Vehicle · Day-scoped',   sel: true },
    { kind: 'meal',    name: 'Meal voucher',     cat: 'F&B · Day-scoped' },
    { kind: 'radio',   name: 'Radio',            cat: 'Equipment · Days 1–3' },
    { kind: 'backstage', name: 'Guest wristband', cat: 'Credential · All dates' },
  ];
  return (
    <div className="ck-modal-wrap">
      <div className="ck-modal" data-component="AssignItemDialog">
        <div className="ck-modal-head">
          <div className="ttl">Assign item</div>
          <div className="sub">Sven Aalto · Crew</div>
          <div className="grow" style={{ flex: 1 }}/>
          <button className="icon-btn" title="Close"><CI.close/></button>
        </div>
        <div className="ck-modal-search">
          <div className="tb-search" style={{ maxWidth: 'none' }}>
            <span className="ic-l"><I.search/></span>
            <input placeholder="Search items available to Crew…" readOnly/>
          </div>
        </div>
        <div className="ck-picker">
          {picker.map((p,i) => {
            const m = CITEM[p.kind];
            return (
              <div key={i} className={`ck-pick ${p.sel ? 'sel' : ''}`}>
                <span className="ic">{m.ic}</span>
                <div className="info"><div className="nm">{p.name}</div><div className="meta">{p.cat}</div></div>
                {p.sel ? <span className="ck-pickdot"><CI.check2/></span> : <span className="ck-pickadd"><I.plus/></span>}
              </div>
            );
          })}
        </div>
        <div className="ck-modal-config">
          <div className="row">
            <div className="lbl">Date</div>
            <div className="ck-segbtns">
              <button className="seg">Thu 13</button>
              <button className="seg">Fri 14</button>
              <button className="seg active">Sat 15</button>
              <button className="seg">Sun 16</button>
            </div>
          </div>
          <div className="row">
            <div className="lbl">Quantity</div>
            <div className="ck-stepper">
              <button className="st"><CI.minus/></button>
              <span className="qv">2</span>
              <button className="st"><I.plus/></button>
            </div>
            <span className="ck-remain">Lot A · preselected for Sat 15</span>
          </div>
        </div>
        <div className="ck-modal-foot">
          <button className="btn">Cancel</button>
          <div className="grow" style={{ flex: 1 }}/>
          <button className="btn primary">Assign &amp; issue 2</button>
        </div>
      </div>
    </div>
  );
};

// ───────── Undo issued confirmation (Frame 7) ─────────
const UndoIssuedDialog = () => (
  <div className="ck-modal-wrap">
    <div className="ck-modal ck-confirm" data-component="UndoIssuedDialog">
      <div className="ck-confirm-ic"><CI.undo/></div>
      <div className="ttl">Undo issued items?</div>
      <div className="body">This marks the items as not issued. Nothing is deleted and the action is logged.</div>
      <div className="ck-confirm-foot">
        <button className="btn">Cancel</button>
        <button className="btn danger">Undo issued</button>
      </div>
    </div>
  </div>
);

Object.assign(window, {
  DoorOverview, CkDetailHeader, CheckinCTA, CkItemRow, IssueQuantityRow,
  CkDetailBody, AssignItemDialog, UndoIssuedDialog,
});
