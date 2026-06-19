// checkin-canvas-frames-states.jsx
// FloatingPane + ActivityLog galleries, system states (empty/loading/error),
// the interaction-state flow board, and annotated handoff notes.

// ───────── FloatingPane ─────────
const MiniPane = ({ title = 'Check-in', children, style, foot, topRight }) => (
  <section className="panel" style={{ height: '100%', ...style }}>
    <div className="ptop" style={{ minHeight: 40, padding: '8px 12px' }}>
      <span className="crumb active">{title}</span><div className="grow"/>{topRight || <button className="icon-btn"><I.more/></button>}
    </div>
    {children}
    {foot}
  </section>
);
const FrameG_FloatingPane = () => (
  <GFrame name="FloatingPane" title="Floating pane"
    lead="The container every surface lives in — same 12px radius, hairline border and soft elevation as the attendees canvas. States cover default, compact, focused/dragging, minimized and the mobile bottom-sheet equivalent.">
    <div className="gallery-row" style={{ alignItems: 'stretch' }}>
      <GVar label="default" w={250} stageStyle={{ padding: 10, height: 200, background: 'var(--app-bg)' }}>
        <MiniPane><div className="panel-body" style={{ padding: 12 }}><div className="sk" style={{ height: 10, width: '70%', marginBottom: 8 }}/><div className="sk" style={{ height: 10, width: '50%' }}/></div></MiniPane>
      </GVar>
      <GVar label="compact" w={210} stageStyle={{ padding: 10, height: 200, background: 'var(--app-bg)' }}>
        <MiniPane title="Detail"><div className="panel-body" style={{ padding: 10 }}><div className="sk" style={{ height: 9, width: '80%', marginBottom: 6 }}/><div className="sk" style={{ height: 9, width: '60%' }}/></div></MiniPane>
      </GVar>
      <GVar label="focused / dragging" dot="#5E6AD2" w={250} stageStyle={{ padding: 14, height: 200, background: 'var(--app-bg)' }}>
        <MiniPane style={{ boxShadow: '0 16px 40px rgba(20,20,30,0.18), 0 0 0 2px var(--accent-primary)', transform: 'rotate(-0.6deg)' }} topRight={<span style={{ cursor: 'grab', color: 'var(--text-muted)' }}><svg width="9" height="13" viewBox="0 0 9 13" fill="currentColor"><circle cx="2" cy="2" r="1.1"/><circle cx="7" cy="2" r="1.1"/><circle cx="2" cy="6.5" r="1.1"/><circle cx="7" cy="6.5" r="1.1"/><circle cx="2" cy="11" r="1.1"/><circle cx="7" cy="11" r="1.1"/></svg></span>}><div className="panel-body" style={{ padding: 12 }}><div className="sk" style={{ height: 10, width: '70%' }}/></div></MiniPane>
      </GVar>
    </div>
    <div className="gallery-row" style={{ alignItems: 'stretch' }}>
      <GVar label="collapsed / minimized" w={260} stageStyle={{ padding: 10, background: 'var(--app-bg)' }}>
        <section className="panel"><div className="ptop" style={{ minHeight: 40, padding: '8px 12px', borderBottom: 0 }}><span className="crumb active">Detail · Noah Jansen</span><div className="grow"/><button className="icon-btn"><I.chev/></button></div></section>
      </GVar>
      <GVar label="mobile bottom sheet" w={220} stageStyle={{ padding: 0, background: 'var(--app-bg)', overflow: 'hidden', height: 180, justifyContent: 'flex-end' }}>
        <div style={{ background: 'var(--panel-bg)', borderTopLeftRadius: 16, borderTopRightRadius: 16, boxShadow: '0 -8px 24px rgba(0,0,0,0.12)', padding: '8px 14px 16px' }}>
          <div className="handle" style={{ width: 34, height: 4, background: 'rgba(0,0,0,0.18)', borderRadius: 99, margin: '2px auto 10px' }}/>
          <div style={{ fontSize: 14, fontWeight: 600 }}>Noah Jansen</div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 10 }}>Crew · Backstage A</div>
          <div className="checkin-btn" style={{ height: 40, fontSize: 13 }}><span className="ic"><CI.bolt/></span>Check in</div>
        </div>
      </GVar>
    </div>
  </GFrame>
);

// ───────── CheckInActivityLog ─────────
const FrameG_ActivityLog = () => (
  <GFrame name="CheckInActivityLog" title="Activity log"
    lead="A reverse-chronological record per attendee and per gate. Each event type owns a coloured node so an operator can skim what happened — check-ins indigo, issues green, revokes/errors red, remarks neutral.">
    <div className="gallery-row" style={{ alignItems: 'flex-start' }}>
      <GVar label="event types" w={420} stageStyle={{ background: '#fff', padding: 16 }}>
        <ActivityLog items={[
          { type: 'checkin', l: <><b>Emma de Vries</b> <span className="who">checked in by Jules R.</span></>, time: 'Today · 14:02 · Gate A' },
          { type: 'issued', l: <><b>VIP credential</b> issued <span className="who">· #VIP-0421</span></>, time: 'Today · 14:02' },
          { type: 'revoked', l: <><b>Parking pass</b> revoked <span className="who">by D. Park</span></>, time: 'Today · 13:40' },
          { type: 'remark', l: <><span className="who">Remark added by Jules R.</span></>, time: 'Today · 13:58', quote: '“Plus-one arriving separately, hold table 4.”' },
          { type: 'updated', l: <><span className="who">Phone number updated by D. Park</span></>, time: 'Today · 11:20' },
          { type: 'warn', l: <><b>Briefing reminder</b> sent <span className="who">· not yet confirmed</span></>, time: 'Today · 10:05' },
        ]}/>
      </GVar>
      <GVar label="empty" w={300} stageStyle={{ background: '#fff' }}>
        <EmptyState variant="NoActivity" actions={false}/>
      </GVar>
    </div>
  </GFrame>
);

// ───────── System states: empty / loading / error ─────────
const StateCard = ({ tone = 'info', icon, ttl, sub, actions }) => (
  <div className="empty" style={{ background: 'var(--panel-bg)', borderStyle: 'solid', borderColor: 'var(--border-2)' }}>
    <div className="ic-wrap" style={tone === 'deny' ? { color: 'var(--deny)', background: 'var(--deny-soft)', borderColor: 'var(--deny-line)' } : tone === 'warn' ? { color: 'var(--warn)', background: 'var(--warn-soft)', borderColor: 'rgba(176,94,17,0.2)' } : {}}>{icon}</div>
    <div className="ttl">{ttl}</div>
    <div className="sub">{sub}</div>
    {actions && <div className="acts">{actions}</div>}
  </div>
);
const FrameG_States = () => (
  <GFrame name="EmptyState · LoadingState · ErrorState" title="Empty, loading & error states"
    lead="Door tools fail in the field — flat networks, dead cameras, denied permissions. Each fallback explains what happened and the one action that recovers it, in the same calm card the attendees board uses.">
    <div className="gallery-row">
      <GVar label="scanner unavailable" dot="#B05E11" w={300}><StateCard tone="warn" icon={<CI.cam/>} ttl="Camera unavailable" sub="No camera was found on this device. Use manual entry to keep checking people in." actions={<button className="btn sm">Switch to manual</button>}/></GVar>
      <GVar label="camera permission denied" dot="#C8362D" w={300}><StateCard tone="deny" icon={<CI.ban/>} ttl="Camera access blocked" sub="Allow camera access in your browser settings to scan badges, or continue with manual entry." actions={<><button className="btn sm">How to enable</button><button className="btn sm ghost">Manual</button></>}/></GVar>
      <GVar label="offline mode" dot="#B05E11" w={300}><StateCard tone="warn" icon={<CI.wifioff/>} ttl="You're offline" sub="Check-ins are saved on this device and will sync automatically when the connection returns." actions={<button className="btn sm">Keep checking in</button>}/></GVar>
    </div>
    <div className="gallery-row">
      <GVar label="sync pending" dot="#5E6AD2" w={300}><StateCard icon={<CI.sync/>} ttl="6 check-ins waiting to sync" sub="Your latest admits are queued. They'll upload as soon as you're back online — no action needed." actions={<button className="btn sm">Retry now</button>}/></GVar>
      <GVar label="no attendees found" w={300}><StateCard icon={<I.search/>} ttl="No matching attendees" sub="Nothing matches that scan or search. Check the code, or search by name or email." actions={<button className="btn sm">Clear search</button>}/></GVar>
      <GVar label="permission denied (role)" dot="#C8362D" w={300}><StateCard tone="deny" icon={<I.user/>} ttl="You can't check in here" sub="Your role has view-only access to this gate. Ask an event admin for check-in permission." actions={<button className="btn sm">Request access</button>}/></GVar>
    </div>
    <div className="gallery-row">
      <GVar label="loading · results" w={300} stageStyle={{ background: '#fff', padding: 0 }}>
        {[0,1,2].map(i => <div key={i} className="rcard"><span className="sk" style={{ width: 34, height: 34, borderRadius: '50%' }}/><div className="body"><span className="sk" style={{ width: '60%', height: 11, display: 'block' }}/><span className="sk" style={{ width: '40%', height: 9, display: 'block', marginTop: 6 }}/></div><span className="sk" style={{ width: 56, height: 18, borderRadius: 99 }}/></div>)}
      </GVar>
      <GVar label="loading · detail" w={300} stageStyle={{ background: '#fff' }}><SkeletonState variant="AttendeeDetailLoading"/></GVar>
    </div>
  </GFrame>
);

// ───────── Interaction states (flow board) ─────────
const ICard = ({ n, title, children }) => (
  <div className="istate-card">
    <div className="lbl">{n} · {title}</div>
    <div className="stage">{children}</div>
  </div>
);
const FrameI_Interactions = () => (
  <div className="att">
    <div className="gallery-frame">
      <div className="ttl">INTERACTION STATES</div>
      <h3>Door flows, end to end</h3>
      <p className="lead">Every moment an operator hits during a live shift — from a clean scan to a disputed credential. Each tile is the visible result of one action, in sequence.</p>
      <div className="istate-row">
        <ICard n="01" title="Scan → instant find">
          <div className="scan-field" style={{ marginBottom: 2 }}><span className="ic-l"><CI.qr/></span><input style={{ height: 36, fontSize: 12.5 }} value="TK-4821" readOnly/></div>
          <ResultCard p={CI_PEOPLE.emma} variant="pending" exact/>
        </ICard>
        <ICard n="02" title="Search by name / email / company / ticket">
          <div className="scan-field"><span className="ic-l"><I.search/></span><input style={{ height: 36, fontSize: 12.5 }} value="northwind" readOnly/></div>
          <ResultCard p={CI_PEOPLE.lisa} variant="pending"/>
        </ICard>
        <ICard n="03" title="Select from multiple matches">
          <ResultCard p={CI_PEOPLE.lisa} variant="dupe" selected/>
          <ResultCard p={CI_PEOPLE.lisa2} variant="dupe"/>
        </ICard>
        <ICard n="04" title="Check in">
          <CheckInButton variant="ready"/>
        </ICard>
        <ICard n="05" title="Confirmed → undo available">
          <CheckInButton variant="undo" at="14:06"/>
        </ICard>
        <ICard n="06" title="Issue assigned items">
          <div className="issue"><IssueRow icon="crew" name="Crew wristband" state="issued"/><IssueRow icon="radio" name="Radio handset" qty={1}/></div>
        </ICard>
        <ICard n="07" title="Add extra (off-list) item">
          <div className="issue" style={{ background: 'var(--accent-soft)' }}><div className="issue-row" style={{ background: 'transparent', borderBottom: 0 }}><span className="ic" style={{ background: '#fff' }}><I.plus/></span><div className="info"><div className="nm">Add extra item</div><div className="meta">Logged with your name</div></div><button className="issue-btn ghost">Choose</button></div></div>
        </ICard>
        <ICard n="08" title="Add internal remark">
          <RemarkComposer focused value="Plus-one arriving separately…"/>
        </ICard>
        <ICard n="09" title="Already checked in">
          <Banner tone="info" icon={<CI.check/>} title="Already checked in at 14:02" sub="By Jules R. at Gate A."/>
        </ICard>
        <ICard n="10" title="Not on the selected list">
          <Banner tone="warn" title="Not on Crew · Backstage" sub="Found on Volunteers. Switch list or check anyway?" actions={<button className="btn sm">View on Volunteers</button>}/>
        </ICard>
        <ICard n="11" title="Revoked / declined access">
          <Banner tone="deny" title="Access revoked — do not admit" sub="Revoked by D. Park · Jun 16."/>
        </ICard>
        <ICard n="12" title="Warning / missing required field">
          <Banner tone="warn" title="Briefing not confirmed" sub="Required before stage access." actions={<button className="btn sm">Send briefing</button>}/>
        </ICard>
        <ICard n="13" title="Offline / slow network">
          <Banner tone="warn" icon={<CI.wifioff/>} title="Offline — saving locally" sub="6 check-ins will sync when back online."/>
        </ICard>
        <ICard n="14" title="Scanner disconnected / no permission">
          <Banner tone="deny" icon={<CI.cam/>} title="Camera access blocked" sub="Use manual entry to continue." actions={<button className="btn sm">Manual entry</button>}/>
        </ICard>
        <ICard n="15" title="Check-in in progress">
          <CheckInButton variant="loading"/>
        </ICard>
      </div>
    </div>
  </div>
);

// ───────── Annotated handoff notes ─────────
const NoteCard = ({ title, children }) => (
  <div className="sb-card"><h4>{title}</h4>{children}</div>
);
const Dl = ({ rows }) => (
  <div className="grid">{rows.map(([k, v]) => <React.Fragment key={k}><dt>{k}</dt><dd>{v}</dd></React.Fragment>)}</div>
);
const FrameNotes = () => (
  <div className="att">
    <div className="gallery-frame" style={{ background: '#F7F6F2' }}>
      <div className="ttl">HANDOFF</div>
      <h3>Design, responsive & accessibility notes</h3>
      <p className="lead">Implementation guidance for React + Tailwind + shadcn/ui. The check-in surface reuses the attendees component contracts; only the door-specific pieces below are new.</p>

      <NoteCard title="Design decisions">
        <Dl rows={[
          ['Action ≠ status', <>Persistent <code>checked-in</code> status keeps the system indigo badge. The big admit action and post-scan confirmation use <b>GO-green</b> — a transient action affordance, never a status colour. Prevents “is it done or not?” ambiguity.</>],
          ['One focus', 'Exactly one attendee occupies the right surface. The hero (54px avatar, 21px name, large badge) makes “who am I admitting” unmistakable.'],
          ['Loud, not chaotic', 'Warnings/denials render as a single banner at the top of the detail body — one icon, one message, one or two actions. No scattered red text or multiple alert chips.'],
          ['Hard vs soft blocks', <>Soft (missing briefing, wrong list) → amber, override allowed. Hard (revoked/declined) → red <code>warn</code> button, override needs supervisor.</>],
        ]}/>
      </NoteCard>

      <NoteCard title="Responsive behaviour">
        <Dl rows={[
          ['Desktop ≥1280', 'Stat row + two columns: scan/queue (440px) beside the detail surface. Both panels scroll independently.'],
          ['Tablet 768–1279', 'Sidebar collapses to icons; queue narrows to ~320px. Matched attendee can open as a focused drawer over the queue for one-handed iPad use.'],
          ['Mobile ≤767', 'Full-screen scanner + stat pills + result list. The matched attendee is a bottom sheet; a successful admit shows a full success splash with Undo / Scan-next. Bottom tab nav, Check-in active.'],
          ['Touch targets', 'All controls ≥44px on tablet/mobile (check-in button 48–52px, steppers 30px desktop → 44px touch).'],
        ]}/>
      </NoteCard>

      <NoteCard title="Accessibility">
        <Dl rows={[
          ['Status never colour-only', 'Every badge pairs colour with a dot/icon and a text label. Checked-in / denied also carry an icon in the hero.'],
          ['Keyboard', <><code>/</code> focuses search · <code>Enter</code> checks in the focused attendee · <code>Esc</code> clears selection · arrow keys move the result list.</>],
          ['Scanner = keyboard', 'Hardware scanners type into the focused field then send Enter — the same path as the keyboard flow, so no separate mode is required.'],
          ['Focus & contrast', <>Visible focus ring (<code>--focus-ring</code>) on all inputs/cards. Banner text meets 4.5:1 on its tinted background; GO-green button text is white on #15824B (≥4.5:1).</>],
          ['Announcements', 'Check-in result and warnings fire an aria-live="assertive" toast so screen-reader + noisy-door operators get confirmation.'],
        ]}/>
      </NoteCard>

      <NoteCard title="Implementation (React / Tailwind / shadcn)">
        <Dl rows={[
          ['New components', <code>CheckInSearchPane · AttendeeResultCard · CheckInActionButton · AssignedItemsPane · CheckInActivityLog · WarningBanner · StatusSummaryCard</code>],
          ['Reused as-is', <code>EventSidebar · FloatingPanel · PanelTopbar · StatusBadge · StatusIcon · Meta · Avatar · EmptyState · SkeletonState</code>],
          ['Tokens added', <><code>--go / --go-hover / --go-soft</code> (admit), <code>--deny*</code> (hard block), <code>--scan-ink / --scan-line</code> (camera). Everything else inherits the attendees tokens.</>],
          ['State machine', <>Per attendee: <code>idle → matched → (warn?) → checking-in → checked-in → (undo window)</code>. Offline writes to a local queue, replays on reconnect.</>],
          ['shadcn mapping', 'Banner → Alert · result list → Command/List · stepper → custom · badges → Badge variants · sheet → Sheet · stat cards → Card.'],
        ]}/>
      </NoteCard>
    </div>
  </div>
);

Object.assign(window, {
  FrameG_FloatingPane, FrameG_ActivityLog, FrameG_States,
  FrameI_Interactions, FrameNotes,
});
