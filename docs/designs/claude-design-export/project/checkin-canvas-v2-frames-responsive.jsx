// checkin-canvas-v2-frames-responsive.jsx
// v2 tablet + mobile.

// ───────── Tablet · split (search/filters left rail folded into results) ─────────
const C2_T01_Tablet = () => (
  <div className="att">
    <div className="shell tablet" data-component="CheckInPageLayout" data-variant="Tablet">
      <EventSidebar variant="Collapsed"/>
      <div className="main" style={{ display: 'grid', gridTemplateColumns: '372px 1fr', gap: 'var(--desktop-gap)' }}>
        <FloatingPanel variant="SearchResults">
          <div className="ptop"><span className="crumb active">Check-in</span><div className="grow"/><HeaderChips/></div>
          <div className="c2-pane-pad" style={{ gap: 11, paddingBottom: 11 }}>
            <DaySelector value="sat"/>
            <C2Search value="" focused/>
            <ProgressStrip day="sat"/>
            <StatusSeg value="all"/>
          </div>
          <div className="c2-rhead"><span className="t"><b>8</b> attendees · Sat 14 Jun</span><span className="grow"/><button className="sortbtn"><I.filter/> Filters</button></div>
          <div className="panel-body">
            {['noah', 'daan', 'sophie', 'mei'].map(k => <ResultRow key={k} p={C2[k]} day="sat" selected={k === 'noah'}/>)}
          </div>
        </FloatingPanel>
        <DetailPane pk="noah" day="sat"/>
      </div>
    </div>
  </div>
);

// ───────── Mobile chrome ─────────
const C2MobileChrome = ({ children, overlay }) => (
  <div className="att" style={{ background: 'var(--panel-bg)' }}>
    <div className="m-shell">
      <div className="m-status"><span>9:41</span><span>●●●●● 5G</span></div>
      <div className="m-topbar">
        <span className="ws-mark" style={{ marginRight: 2 }}>M</span>
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
          <span className="ttl">Check-in</span>
          <span className="meta">Mainstage Fest · Gate A</span>
        </div>
        <button className="icon-btn"><CI.sync/></button>
      </div>
      {children}
    </div>
    {overlay}
  </div>
);
const C2MobileNav = () => (
  <nav className="m-bnav">
    <div className="item"><I.users/><span>Attendees</span></div>
    <div className="item active"><I.gate/><span>Check-in</span></div>
    <div className="item"><I.brief/><span>Briefings</span></div>
    <div className="item"><I.activity/><span>Activity</span></div>
    <div className="item"><I.gear/><span>More</span></div>
  </nav>
);

// ───────── Mobile · search + results ─────────
const C2_M01_Mobile = () => (
  <C2MobileChrome>
    <div className="c2-m-head">
      <div className="c2-m-days"><DaySelector value="sat"/></div>
      <div className="c2-m-search"><C2Search value="" placeholder="Search name, email, ticket…"/></div>
      <div className="c2-m-prog"><span>Sat 14 Jun</span><div className="meter"><div className="fill" style={{ width: '33%' }}/></div><b>42</b>/128 · <b>3</b> issues</div>
    </div>
    <div className="c2-m-chips">
      <span className="chip" style={{ background: 'var(--accent-soft)', color: 'var(--accent-soft-fg)', borderColor: 'rgba(94,106,210,0.2)' }}>All</span>
      <span className="chip"><i className="dot pending"/>Not in</span>
      <span className="chip"><i className="dot checked-in"/>Checked in</span>
      <span className="chip"><i className="dot declined"/>Issues</span>
      <span className="chip"><I.vip/> VIP</span>
    </div>
    <div className="m-scroll">
      {['noah', 'daan', 'sophie', 'mei', 'emma', 'omar'].map(k => <ResultRow key={k} p={C2[k]} day="sat"/>)}
    </div>
    <C2MobileNav/>
  </C2MobileChrome>
);

// ───────── Mobile · detail bottom sheet (not checked in) ─────────
const C2_M02_Sheet = () => {
  const p = C2.noah;
  return (
    <C2MobileChrome overlay={
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(15,15,30,0.32)', display: 'flex', alignItems: 'flex-end' }}>
        <div className="m-sheet" style={{ position: 'relative', width: '100%', maxHeight: '90%' }}>
          <div className="handle"/>
          <div className="body" style={{ paddingTop: 2 }}>
            <div className="c2-m-sheet-head">
              <Av name={p.name} size={44}/>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="nm">{p.name}</div>
                <div className="sub">{p.role} · {p.org} · <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{p.id}</span></div>
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 8 }}>
                  <span className="meta-pill"><span className="ic"><I.list/></span>{p.list}</span>
                  <span className="meta-pill"><span className="ic"><I.gate/></span>{p.access}</span>
                </div>
              </div>
            </div>
            <div style={{ marginTop: 4, marginBottom: 14 }}><DayStrip p={p} sel="sat"/></div>
            <div className="c2-sec-h" style={{ marginBottom: 8 }}>Items for Sat 14 <span className="ct">3</span></div>
            <AssignedItems p={p} day="sat"/>
          </div>
          <div className="m-actbar" style={{ flexDirection: 'column', gap: 8 }}>
            <C2Action variant="ready" day="sat"/>
          </div>
        </div>
      </div>
    }>
      <div style={{ filter: 'brightness(0.97)', flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        <div className="c2-m-head"><div className="c2-m-search" style={{ paddingTop: 10 }}><C2Search value="Noah"/></div></div>
        <div className="m-scroll"><ResultRow p={C2.daan} day="sat"/></div>
      </div>
    </C2MobileChrome>
  );
};

// ───────── Mobile · checked-in detail (with undo) ─────────
const C2_M03_In = () => {
  const p = C2.emma;
  return (
    <C2MobileChrome overlay={
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(15,15,30,0.32)', display: 'flex', alignItems: 'flex-end' }}>
        <div className="m-sheet" style={{ position: 'relative', width: '100%', maxHeight: '90%' }}>
          <div className="handle"/>
          <div className="body" style={{ paddingTop: 2 }}>
            <div className="c2-m-sheet-head">
              <Av name={p.name} size={44}/>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="nm" style={{ display: 'flex', alignItems: 'center', gap: 7 }}>{p.name}<CIBadge status="vip" dot={false}/></div>
                <div className="sub">{p.role} · {p.org}</div>
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 8 }}>
                  <span className="meta-pill"><span className="ic"><I.list/></span>{p.list}</span>
                </div>
              </div>
            </div>
            <div style={{ marginTop: 4, marginBottom: 12 }}><DayStrip p={p} sel="sat"/></div>
            <WarnBar tone="ok" title="Checked in at 14:02 · Gate A" sub="By Jules R. Undo available for 5 minutes."/>
            <div className="c2-sec-h" style={{ margin: '14px 0 8px' }}>Items for Sat 14 <span className="ct">2</span></div>
            <AssignedItems p={p} day="sat"/>
          </div>
          <div className="m-actbar" style={{ gap: 8 }}>
            <button className="c2-undo" style={{ flex: 1, justifyContent: 'center', height: 46 }}><CI.undo/> Undo</button>
            <button className="c2-go" style={{ flex: 2, height: 46 }}><span className="ic"><I.search/></span> Next attendee</button>
          </div>
        </div>
      </div>
    }>
      <div style={{ flex: 1, minHeight: 0, background: 'var(--accent-soft)', opacity: 0.5 }}/>
    </C2MobileChrome>
  );
};

Object.assign(window, {
  C2MobileChrome, C2MobileNav,
  C2_T01_Tablet, C2_M01_Mobile, C2_M02_Sheet, C2_M03_In,
});
