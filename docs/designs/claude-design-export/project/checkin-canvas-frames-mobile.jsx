// checkin-canvas-frames-mobile.jsx
// Mobile frames 8–11 for the Check-in module (390×844). Same component
// language, responsive — list and detail are separate full-screen views.

const MShell = ({ title, meta, left, right, children, sheet }) => (
  <div className="att" style={{ background: 'var(--panel-bg)' }}>
    <div className="m-shell">
      <div className="m-status"><span>9:41</span><span>●●●●● 5G</span></div>
      <div className="m-topbar">
        {left}
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
          <span className="ttl">{title}</span>
          {meta && <span className="meta">{meta}</span>}
        </div>
        {right}
      </div>
      {children}
    </div>
    {sheet}
  </div>
);

const MDateBar = () => (
  <div className="m-datebar">
    {DATES.map(d => <button key={d.key} className={`ck-datechip ${d.key === 'sat' ? 'active' : ''}`}>{d.label}</button>)}
  </div>
);

// ───────── Frame 8 · Mobile list ─────────
const CKF8_MobileList = () => (
  <MShell
    title="Check-in"
    meta="Mainstage Fest 2026"
    left={<button className="m-topbar back"><I.gate/></button>}
    right={<><button className="icon-btn"><I.search/></button><button className="icon-btn"><I.filter/></button></>}
  >
    <MDateBar/>
    <div className="m-countbar">
      <span><b>268</b>/412 checked in</span><i className="sep"/>
      <span><b>22</b> pending</span><i className="sep"/>
      <span><b>5</b> declined</span>
    </div>
    <div className="m-search">
      <div className="tb-search" style={{ maxWidth: 'none' }}>
        <span className="ic-l"><I.search/></span>
        <input placeholder="Search name, email or ID…" readOnly/>
      </div>
    </div>
    <div className="m-scroll">
      <div className="ag-list" style={{ padding: '4px 0 12px' }}>
        {CK_GROUPS.map(g => (
          <div key={g.key} data-component="AttendeeGroup">
            <div className={`ag-head ${g.key}`}>
              <span className="caret"><I.caret/></span>
              <StatusIcon status={g.key}/>
              <span className="nm">{g.label}</span>
              <span className="ct">· {g.ids.length}</span>
            </div>
            {g.ids.map(id => <CkRow key={id} a={ck(id)} mobile/>)}
          </div>
        ))}
      </div>
    </div>
    <nav className="m-bnav">
      <div className="item"><I.users/><span>Attendees</span></div>
      <div className="item active"><I.gate/><span>Check-in</span></div>
      <div className="item"><I.activity/><span>Activity</span></div>
      <div className="item"><I.gear/><span>More</span></div>
    </nav>
  </MShell>
);

// Mobile detail shared
const MDetail = ({ a, cta, sticky, email }) => (
  <MShell
    title={a.name}
    meta={a.id}
    left={<button className="m-topbar back"><CI.arrowL/></button>}
    right={<button className="icon-btn"><I.more/></button>}
  >
    <div className="m-detail" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <header className="dp-head ck-head compact" data-component="AttendeeDetailHeader" data-variant="CheckinMobile">
        <Av name={a.name} size={34}/>
        <div className="info">
          <div className="ck-namerow"><span className="nm" style={{ fontSize: 15 }}>{a.name}</span><StatusBadge status={a.status} label={a.status === 'checked-in' ? 'Checked in' : 'Approved'}/></div>
          <div className="ck-subrow"><span className="ck-idbadge">{a.id}</span><button className="ck-listchip">{a.list}<span className="ch"><I.chev/></span></button></div>
        </div>
      </header>
      <CkTabs active="Overview"/>
      <div className="panel-body" style={{ background: '#fff' }}>
        <CkDetailBody a={a} cta="none"/>
      </div>
      {sticky}
    </div>
  </MShell>
);

// ───────── Frame 9 · Mobile selected approved attendee ─────────
const CKF9_MobileApproved = () => (
  <MDetail a={ck('CRW-204')} cta="eligible" sticky={
    <div className="m-actbar">
      <button className="btn primary block lg"><I.gate/> Check in · Day 2</button>
    </div>
  }/>
);

// ───────── Frame 10 · Mobile selected checked-in attendee ─────────
const CKF10_MobileCheckedIn = () => {
  const a = { ...ck('CRW-204'), status: 'checked-in' };
  return (
    <MDetail a={a} cta="checked-in" sticky={
      <div className="m-actbar" style={{ alignItems: 'center' }}>
        <div className="ck-cta-done" style={{ flex: 1, padding: '8px 12px' }}>
          <span className="ico"><CI.check2/></span>
          <div className="txt"><div className="t1" style={{ fontSize: 12.5 }}>Checked in 08:41</div><div className="t2">by Jonas · Day 2</div></div>
        </div>
        <button className="btn lg"><CI.undo/> Undo</button>
      </div>
    }/>
  );
};

// ───────── Frame 11 · Mobile Assign item bottom sheet ─────────
const CKF11_MobileAssignSheet = () => {
  const picker = [
    { kind: 'parking', name: 'Parking pass', cat: 'Vehicle · Day-scoped', sel: true },
    { kind: 'meal',    name: 'Meal voucher', cat: 'F&B · Day-scoped' },
    { kind: 'radio',   name: 'Radio',        cat: 'Equipment · Days 1–3' },
  ];
  return (
    <MShell
      title="Sven Aalto"
      meta="CRW-204"
      left={<button className="m-topbar back"><CI.arrowL/></button>}
      right={<button className="icon-btn"><I.more/></button>}
      sheet={
        <div style={{ position: 'absolute', inset: 0, background: 'rgba(15,15,30,0.34)', display: 'flex', alignItems: 'flex-end' }}>
          <div className="m-sheet" style={{ position: 'relative', width: '100%', maxHeight: '82%' }}>
            <div className="handle"/>
            <div className="head"><span className="ttl">Assign item</span><button className="clear-all">Sven Aalto</button></div>
            <div className="body" style={{ padding: '8px 8px' }}>
              <div className="m-search" style={{ padding: '4px 8px 8px' }}>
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
                <div className="row"><div className="lbl">Date</div>
                  <div className="ck-segbtns">
                    <button className="seg">Thu 13</button>
                    <button className="seg active">Sat 15</button>
                    <button className="seg">Sun 16</button>
                  </div>
                </div>
                <div className="row"><div className="lbl">Quantity</div>
                  <div className="ck-stepper"><button className="st"><CI.minus/></button><span className="qv">2</span><button className="st"><I.plus/></button></div>
                </div>
              </div>
            </div>
            <div className="foot">
              <button className="btn" style={{ flex: 1 }}>Cancel</button>
              <button className="btn primary" style={{ flex: 2 }}>Assign &amp; issue 2</button>
            </div>
          </div>
        </div>
      }
    >
      <div style={{ filter: 'brightness(0.97)', flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        <CkTabs active="Items"/>
        <div className="panel-body" style={{ background: '#fff', padding: '14px 12px' }}>
          <div className="dp-sec-h">Assigned items<span className="grow"/></div>
          <div className="aitems">
            {SVEN_ITEMS.slice(0,2).map((it,i) => <CkItemRow key={i} it={it}/>)}
          </div>
        </div>
      </div>
    </MShell>
  );
};

Object.assign(window, {
  MShell, MDateBar, MDetail,
  CKF8_MobileList, CKF9_MobileApproved, CKF10_MobileCheckedIn, CKF11_MobileAssignSheet,
});
