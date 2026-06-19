// checkin-canvas-frames-desktop.jsx
// Desktop frames 1–7 for the Check-in module. One rounded panel, internal
// split pane (list | right), built entirely from the existing vocabulary.

// Tabs in the check-in detail: Overview / Items / History
const CkTabs = ({ active = 'Overview' }) => (
  <nav className="dp-tabs" data-component="DetailTabs">
    {['Overview', 'Items', 'History'].map(t => (
      <span key={t} className={`dp-tab ${active === t ? 'active' : ''}`}>{t}{t === 'Items' ? <span className="ct">4</span> : null}</span>
    ))}
  </nav>
);

// One-panel split shell
const CkShell = ({ selectedId, right, dialog, relevant }) => (
  <div className="att">
    <div className="shell" data-component="AppShell" data-variant="DesktopCheckin">
      <CheckinSidebar/>
      <div className="main">
        <FloatingPanel variant="CheckinPanel" style={{ position: 'relative' }}>
          <PanelTopbar
            variant="DesktopCheckin"
            crumbs={[{ label: 'Mainstage Fest 2026' }, { label: 'Operations' }, { label: 'Check-in', active: true }]}
            right={<>
              <button className="icon-btn" title="Activity"><I.activity/></button>
              <button className="icon-btn" title="More"><I.more/></button>
            </>}
          />
          <DateContextRow selected="sat" relevant={relevant}/>
          <div className="ck-split">
            <CkListPane selectedId={selectedId}/>
            <div className="ck-rightpane">{right}</div>
          </div>
          {dialog}
        </FloatingPanel>
      </div>
    </div>
  </div>
);

// Selected-attendee right pane (Sven), parametrised by CTA + issuing state
const SvenWorkspace = ({ cta = 'eligible', issuingIndex = null }) => (
  <>
    <CkDetailHeader a={ck('CRW-204')}/>
    <CkTabs active="Overview"/>
    <div className="panel-body">
      <CkDetailBody a={ck('CRW-204')} cta={cta} issuingIndex={issuingIndex}/>
    </div>
  </>
);

// ───────── Frame 1 · Door overview (no selection) ─────────
const CKF1_Door = () => (
  <CkShell selectedId={null} relevant right={
    <div className="panel-body"><DoorOverview/></div>
  }/>
);

// ───────── Frame 2 · Selected approved attendee, not checked in ─────────
const CKF2_Approved = () => (
  <CkShell selectedId="CRW-204" right={<SvenWorkspace cta="eligible"/>}/>
);

// ───────── Frame 3 · Checked-in attendee with Undo ─────────
const CKF3_CheckedIn = () => (
  <CkShell selectedId="CRW-204" right={<SvenWorkspace cta="checked-in"/>}/>
);

// ───────── Frame 4 · Pending attendee, blocked check-in ─────────
const CKF4_Pending = () => {
  const a = ck('GST-1248'); // Lina Brandt
  return (
    <CkShell selectedId="GST-1248" right={
      <>
        <header className="dp-head ck-head" data-component="AttendeeDetailHeader" data-variant="CheckinPending">
          <Av name={a.name} size={40}/>
          <div className="info">
            <div className="ck-namerow">
              <span className="nm">{a.name}</span>
              <span className="ck-idbadge">{a.id}</span>
              <StatusBadge status="pending" label="Pending"/>
            </div>
            <div className="ck-subrow">
              <button className="ck-listchip">Guests<span className="ch"><I.chev/></span></button>
              <span className="ck-email">lina.brandt@guestmail.com</span>
            </div>
          </div>
          <div className="acts">
            <button className="btn sm"><I.plus/> Assign item</button>
            <button className="icon-btn bordered" title="More"><I.more/></button>
            <span className="ck-navgrp">
              <button className="icon-btn" title="Previous"><CI.arrowL/></button>
              <button className="icon-btn" title="Next"><CI.arrowR/></button>
            </span>
            <button className="icon-btn" title="Back to overview"><CI.close/></button>
          </div>
        </header>
        <CkTabs active="Overview"/>
        <div className="panel-body">
          <div className="dp-body ck-detailbody">
            <CheckinCTA state="pending"/>
            <div>
              <div className="dp-sec-h">Details</div>
              <div className="qf ck-qf">
                <div className="field"><div className="k">Type</div><div className="v">Guest</div></div>
                <div className="field"><div className="k">Company</div><div className="v muted">— None</div></div>
                <div className="field"><div className="k">Role</div><div className="v muted">— None</div></div>
                <div className="field"><div className="k">Arrival date</div><div className="v">Sat, Mar 15</div></div>
                <div className="field"><div className="k">Access</div><div className="v muted">— Pending approval</div></div>
                <div className="field"><div className="k">Dietary</div><div className="v">Vegetarian</div></div>
              </div>
              <button className="ck-morefields">Show 4 more fields <span className="ch"><I.chev/></span></button>
            </div>
            <div>
              <div className="dp-sec-h">Assigned items<span className="grow"/><button className="a"><I.plus/> Assign item</button></div>
              <div className="empty">
                <div className="ic-wrap"><I.ticket/></div>
                <div className="ttl">No items assigned</div>
                <div className="sub">Approve this attendee, then assign credentials or access for the selected date.</div>
              </div>
            </div>
            <div>
              <div className="dp-sec-h">Latest history<span className="grow"/><button className="a">View all</button></div>
              <div className="ck-timeline">
                <div className="ck-tl"><span className="dot"/><span className="t">Submitted for review <span className="by">by Lina Brandt</span></span><span className="when">Mar 11</span></div>
                <div className="ck-tl"><span className="dot"/><span className="t">Added to Guests list</span><span className="when">Mar 11</span></div>
              </div>
            </div>
          </div>
        </div>
      </>
    }/>
  );
};

// ───────── Frame 5 · Item issuing interaction open ─────────
const CKF5_Issuing = () => (
  <CkShell selectedId="CRW-204" right={<SvenWorkspace cta="eligible" issuingIndex={2}/>}/>
);

// ───────── Frame 6 · Assign item dialog ─────────
const CKF6_AssignDialog = () => (
  <CkShell selectedId="CRW-204" right={<SvenWorkspace cta="eligible"/>} dialog={<AssignItemDialog/>}/>
);

// ───────── Frame 7 · Undo issued confirmation ─────────
const CKF7_UndoDialog = () => (
  <CkShell selectedId="CRW-204" right={<SvenWorkspace cta="checked-in"/>} dialog={<UndoIssuedDialog/>}/>
);

Object.assign(window, {
  CkTabs, CkShell, SvenWorkspace,
  CKF1_Door, CKF2_Approved, CKF3_CheckedIn, CKF4_Pending, CKF5_Issuing, CKF6_AssignDialog, CKF7_UndoDialog,
});
