// checkin-canvas-frames-responsive.jsx
// Tablet (iPad check-in) + mobile (door-staff phone) screens.

// ───────── Tablet T01 · scan + split ─────────
const FrameT01_Tablet = () => (
  <CheckInShell tablet variant="Tablet" stats={false}
    left={
      <FloatingPanel variant="ScanQueuePanel">
        <div className="ptop">
          <span className="crumb active">Check-in</span>
          <div className="grow"/>
          <button className="icon-btn"><I.more/></button>
        </div>
        <ScanPane variant="Scanning" mode="camera"/>
        <div className="scan-meta"><span><b>6</b> in queue</span><span className="grow"/><span>Most recent</span></div>
        <div className="panel-body">
          <ResultCard p={CI_PEOPLE.noah} variant="pending" selected exact/>
          <ResultCard p={CI_PEOPLE.daan} variant="pending"/>
          <ResultCard p={CI_PEOPLE.emma} variant="checked-in"/>
        </div>
      </FloatingPanel>
    }
    right={
      <FloatingPanel variant="DetailReady">
        <Hero p={CI_PEOPLE.noah} state="not-checked-in" compact/>
        <div className="panel-body">
          <div className="dp-body">
            <StatRow stats={[
              { k: 'Checked in', v: 42, of: 128, dot: 'checked-in', tone: 'go', meter: 33 },
              { k: 'Pending', v: 79, dot: 'pending' },
              { k: 'VIP in', v: 9, of: 14 },
            ]}/>
            <div className="ci-sec">
              <div className="ci-sec-h">Assigned items <span className="ct">3</span></div>
              <IssuePane variant="checklist"/>
            </div>
          </div>
        </div>
        <div className="action-zone"><CheckInButton variant="ready" onLabel="Check in Noah Jansen"/></div>
      </FloatingPanel>
    }
  />
);

// ───────── Tablet T02 · focused detail drawer over queue ─────────
const FrameT02_TabletDrawer = () => (
  <div className="att">
    <div className="shell tablet" data-component="AppShell" data-variant="TabletDrawer">
      <EventSidebar variant="Collapsed"/>
      <div className="main" style={{ position: 'relative', display: 'block', padding: 12 }}>
        {/* dimmed queue underneath */}
        <FloatingPanel variant="ScanQueuePanel" style={{ height: '100%', filter: 'brightness(0.97)' }}>
          <div className="ptop"><span className="crumb active">Check-in</span><div className="grow"/><button className="icon-btn"><I.more/></button></div>
          <ScanPane variant="Scanning" mode="camera" camOff/>
          <div className="scan-meta"><span><b>6</b> in queue</span></div>
          <div className="panel-body">
            <ResultCard p={CI_PEOPLE.daan} variant="pending"/>
            <ResultCard p={CI_PEOPLE.emma} variant="checked-in"/>
          </div>
        </FloatingPanel>
        {/* drawer */}
        <div style={{ position: 'absolute', inset: 0, background: 'rgba(20,18,14,0.28)' }}/>
        <div style={{ position: 'absolute', top: 12, right: 12, bottom: 12, width: 460, maxWidth: '72%', background: 'var(--panel-bg)', borderRadius: 14, boxShadow: '0 24px 60px rgba(0,0,0,0.22)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div className="ptop"><button className="icon-btn" title="Close"><I.back/></button><span className="crumb active">Noah Jansen</span><div className="grow"/><button className="icon-btn bordered"><I.open/></button></div>
          <Hero p={CI_PEOPLE.noah} state="not-checked-in" compact/>
          <div className="panel-body">
            <div className="dp-body">
              <div className="ci-sec"><div className="ci-sec-h">Assigned items <span className="ct">3</span></div><IssuePane variant="checklist"/></div>
              <div className="ci-sec"><div className="ci-sec-h">Activity</div><ActivityLog items={[{ type: 'updated', l: <><span className="who">Added to Crew · Backstage by D. Park</span></>, time: 'Jun 12 · 09:40' }]}/></div>
            </div>
          </div>
          <div className="action-zone"><CheckInButton variant="ready" onLabel="Check in Noah Jansen"/></div>
        </div>
      </div>
    </div>
  </div>
);

// ───────── Mobile chrome ─────────
const CIMobileChrome = ({ title, meta, left, right, children, overlay }) => (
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
    {overlay}
  </div>
);

const CIBottomNav = () => (
  <nav className="m-bnav">
    <div className="item"><I.users/><span>Attendees</span></div>
    <div className="item active"><I.gate/><span>Check-in</span></div>
    <div className="item"><I.brief/><span>Briefings</span></div>
    <div className="item"><I.activity/><span>Activity</span></div>
    <div className="item"><I.gear/><span>More</span></div>
  </nav>
);

// ───────── Mobile M01 · scan + queue ─────────
const FrameM01_MobileScan = () => (
  <CIMobileChrome
    title="Check-in"
    meta="Mainstage Fest 2026 · Gate A"
    left={<span className="ws-mark" style={{ marginRight: 2 }}>M</span>}
    right={<button className="icon-btn"><CI.sync/></button>}
  >
    <div className="m-statpills">
      <div className="m-statpill go"><span className="v">42<span style={{ fontSize: 11, color: 'var(--text-quiet)', fontWeight: 500 }}>/128</span></span><span className="k">Checked in</span></div>
      <div className="m-statpill"><span className="v">79</span><span className="k">Pending</span></div>
      <div className="m-statpill"><span className="v">3</span><span className="k">Issues</span></div>
      <div className="m-statpill"><span className="v">9<span style={{ fontSize: 11, color: 'var(--text-quiet)', fontWeight: 500 }}>/14</span></span><span className="k">VIP in</span></div>
    </div>
    <div className="m-scanhead">
      <div className="scan-mode"><span className="seg on"><span className="ic"><CI.cam/></span>Scan</span><span className="seg"><span className="ic"><CI.keyboard/></span>Manual</span></div>
      <div className="cam sm"><div className="grain"/><span className="live"><span className="pulse"/>LIVE</span><div className="reticle"><i className="tl"/><i className="tr"/><i className="bl"/><i className="br"/></div><div className="sweep"/></div>
      <div className="scan-field"><span className="ic-l"><CI.qr/></span><input placeholder="or search name, ticket #…" readOnly/></div>
    </div>
    <div className="m-chiprow">
      <span className="chip" style={{ background: 'var(--accent-soft)', color: 'var(--accent-soft-fg)', borderColor: 'rgba(94,106,210,0.2)' }}>All</span>
      <span className="chip"><i className="dot pending"/>Pending</span>
      <span className="chip"><i className="dot checked-in"/>Checked in</span>
      <span className="chip"><I.vip/> VIP</span>
    </div>
    <div className="m-scroll">
      <ResultCard p={CI_PEOPLE.noah} variant="pending"/>
      <ResultCard p={CI_PEOPLE.daan} variant="pending"/>
      <ResultCard p={CI_PEOPLE.sophie} variant="flagged"/>
      <ResultCard p={CI_PEOPLE.emma} variant="checked-in"/>
      <ResultCard p={CI_PEOPLE.lisa2} variant="checked-in"/>
    </div>
    <CIBottomNav/>
  </CIMobileChrome>
);

// ───────── Mobile M02 · attendee bottom sheet ─────────
const FrameM02_MobileSheet = () => (
  <CIMobileChrome
    title="Check-in"
    meta="Gate A"
    left={<span className="ws-mark" style={{ marginRight: 2 }}>M</span>}
    right={<button className="icon-btn"><CI.sync/></button>}
    overlay={
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(15,15,30,0.32)', display: 'flex', alignItems: 'flex-end' }}>
        <div className="m-sheet" style={{ position: 'relative', width: '100%', maxHeight: '88%' }}>
          <div className="handle"/>
          <div className="body" style={{ paddingTop: 4 }}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <Av name={CI_PEOPLE.noah.name} size={46}/>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 18, fontWeight: 600, letterSpacing: '-0.01em' }}>{CI_PEOPLE.noah.name}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{CI_PEOPLE.noah.role} · {CI_PEOPLE.noah.org} · <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{CI_PEOPLE.noah.id}</span></div>
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 8 }}>
                  <CIBadge status="pending" lg/>
                  <span className="meta-pill"><span className="ic"><I.gate/></span>Backstage A</span>
                  <Meta kind="crew"/>
                </div>
              </div>
            </div>
            <div style={{ marginTop: 16 }}>
              <div className="ci-sec-h" style={{ marginBottom: 8 }}>Items to issue <span className="ct">3</span></div>
              <IssuePane variant="checklist"/>
            </div>
          </div>
          <div className="m-actbar" style={{ flexDirection: 'column', gap: 8 }}>
            <CheckInButton variant="ready" onLabel="Check in Noah Jansen"/>
          </div>
        </div>
      </div>
    }
  >
    <div style={{ filter: 'brightness(0.97)', flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <div className="m-scanhead"><div className="cam sm"><div className="grain"/><div className="reticle"><i className="tl"/><i className="tr"/><i className="bl"/><i className="br"/></div></div></div>
      <div className="m-scroll"><ResultCard p={CI_PEOPLE.daan} variant="pending"/></div>
    </div>
  </CIMobileChrome>
);

// ───────── Mobile M03 · success splash ─────────
const FrameM03_MobileSuccess = () => (
  <CIMobileChrome
    title="Check-in"
    meta="Gate A"
    left={<span className="ws-mark" style={{ marginRight: 2 }}>M</span>}
    right={<button className="icon-btn"><CI.sync/></button>}
    overlay={
      <div className="m-success">
        <div className="ring"><svg width="40" height="40" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21l7 7 16-17"/></svg></div>
        <div className="nm">Noah Jansen</div>
        <div className="sub">Checked in · 14:06 · Gate A</div>
        <div className="pills">
          <CIBadge status="checked-in" lg/>
          <span className="sbadge issued"><i className="ds"/>3 items issued</span>
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 8, maxWidth: 260 }}>Crew wristband, radio handset and 2 meal vouchers issued.</div>
        <div className="foot">
          <button className="undo-btn" style={{ flex: 1, justifyContent: 'center', height: 48 }}><CI.undo/> Undo</button>
          <button className="checkin-btn" style={{ flex: 2, height: 48 }}><span className="ic"><CI.qr/></span> Scan next</button>
        </div>
      </div>
    }
  >
    <div style={{ flex: 1, minHeight: 0, background: 'var(--go-soft-2)' }}/>
  </CIMobileChrome>
);

Object.assign(window, {
  CIMobileChrome, CIBottomNav,
  FrameT01_Tablet, FrameT02_TabletDrawer,
  FrameM01_MobileScan, FrameM02_MobileSheet, FrameM03_MobileSuccess,
});
