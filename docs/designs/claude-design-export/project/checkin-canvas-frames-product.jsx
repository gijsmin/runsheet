// checkin-canvas-frames-product.jsx
// Cover + desktop check-in screens (P01–P05) + responsive (tablet, mobile).

// ───────── Shared shell: sidebar + stat row + split workspace ─────────
const CheckInShell = ({ variant, left, right, stats = true, tablet }) => (
  <div className="att">
    <div className={`shell ${tablet ? 'tablet' : ''}`} data-component="AppShell" data-variant={variant}>
      <EventSidebar variant={tablet ? 'Collapsed' : 'CheckIn'}/>
      <div className="main" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--desktop-gap)' }}>
        {stats && <StatRow/>}
        <div style={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: tablet ? '320px 1fr' : 'var(--queue-width) 1fr', gap: 'var(--desktop-gap)' }}>
          {left}
          {right}
        </div>
      </div>
    </div>
  </div>
);

// scan pane + live results — the left working column
const ScanColumn = ({ scan, results, count, label = 'Live queue', selectedId, exactId, focused, value, camOff, mode }) => (
  <FloatingPanel variant="ScanQueuePanel">
    <PanelTopbar variant="CheckInScan"
      crumbs={[{ label: 'Mainstage Fest 2026' }, { label: 'Check-in', active: true }]}
      right={<button className="icon-btn" title="More"><I.more/></button>}
    />
    {scan || <ScanPane variant="Scanning" mode={mode || 'camera'} focused={focused} value={value} camOff={camOff}/>}
    <div className="scan-meta">
      <span><b>{count != null ? count : CI_QUEUE.length}</b> {label.toLowerCase()}</span>
      <span className="grow"/>
      <span>Sorted by most recent</span>
    </div>
    <div className="panel-body">{results}</div>
  </FloatingPanel>
);

// ───────── Cover ─────────
const FrameCheckInCover = () => (
  <div className="att">
    <div className="cover" style={{ width: '100%', overflow: 'auto' }}>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--accent-soft-fg)', background: 'var(--accent-soft)', padding: '3px 10px', borderRadius: 999, fontWeight: 600, letterSpacing: '0.05em', marginBottom: 14 }}>ATTENDOOR · CHECK-IN · v1</div>
      <h2>Door check-in workspace</h2>
      <p className="lead">A continuation of the Attendees canvas, retuned for live door operation. Same shell, panels, tokens and status language — but the left column becomes a scanner + live queue, and the right column becomes a large, unmistakable check-in surface for one person at a time.</p>

      <div className="summary">
        <b>Layout principle.</b> Desktop keeps the two-column floating canvas. A compact <b>status summary</b> row sits on top (Total · Checked&nbsp;in · Pending · Issues · VIP). Below it, the <b>scan &amp; queue</b> panel (camera + manual search, then a live results list) sits beside the <b>selected-attendee</b> panel — a working surface with the person's status, assigned items to issue, activity, and one large check-in action. Warnings appear as a single banner at the top of the detail, never scattered. Tablet narrows the queue; mobile is a full-screen scanner with a bottom sheet for the matched attendee and a full success splash.
      </div>

      <div className="diag-row">
        <div className="diag">
          <div className="lbl">STATE · READY</div>
          <div className="ttl">Desktop · scan &amp; queue + detail</div>
          <div className="stack">
            <div className="box sb">Nav</div>
            <div className="box q" style={{ flex: '0 0 96px' }}>Scan +<br/>queue</div>
            <div className="box d">Check-in surface</div>
          </div>
        </div>
        <div className="diag">
          <div className="lbl">SIGNAL</div>
          <div className="ttl">Action ≠ status colour</div>
          <div className="stack" style={{ gap: 8 }}>
            <span className="sbadge checked-in"><i className="ds"/>Checked in</span>
            <span className="arrow">vs</span>
            <span className="checkin-btn" style={{ height: 34, width: 'auto', padding: '0 14px', fontSize: 13 }}><span className="ic"><CI.bolt/></span>Check in</span>
          </div>
        </div>
        <div className="diag">
          <div className="lbl">RESPONSIVE</div>
          <div className="ttl">Mobile · scan → sheet → done</div>
          <div className="stack" style={{ justifyContent: 'center' }}>
            <div className="box phone">Scan</div><span className="arrow">→</span>
            <div className="box phone">Sheet</div><span className="arrow">→</span>
            <div className="box phone" style={{ background: 'var(--go-soft-2)', color: 'var(--go)' }}>✓</div>
          </div>
        </div>
      </div>

      <div style={{ marginTop: 28, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        {[
          ['Fast & confident', 'A scan resolves to one large card with a single obvious action. The operator always sees what just happened.'],
          ['One person in focus', 'The selected attendee is unmistakable — large name, big status, GO-green action. Everything else is secondary.'],
          ['Loud, not chaotic', 'Warnings and access-denied use one banner with a clear icon and action. No scattered red text.'],
          ['Keyboard & scanner first', 'Enter checks in, “/” focuses search, scanner input lands straight in the field. Touch targets ≥44px on tablet/mobile.'],
        ].map(([t, d]) => (
          <div key={t} style={{ background: '#fff', border: '1px solid var(--border-2)', borderRadius: 10, padding: '14px 16px' }}>
            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>{t}</div>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{d}</div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

// ───────── P01 · Idle / ready to scan ─────────
const FrameP01_Idle = () => (
  <CheckInShell variant="DesktopIdle"
    left={<ScanColumn
      value=""
      results={
        <>
          <div className="scan-meta" style={{ border: 0, background: 'transparent', paddingTop: 12 }}><span style={{ textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 600, fontSize: 10.5 }}>Recent at this gate</span></div>
          <ResultCard p={CI_PEOPLE.emma} variant="checked-in"/>
          <ResultCard p={CI_PEOPLE.lisa2} variant="checked-in"/>
          <ResultCard p={CI_PEOPLE.daan} variant="pending"/>
        </>
      }
      label="Recent scans" count={3}
    />}
    right={
      <FloatingPanel variant="DetailEmpty">
        <div className="panel-body" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40 }}>
          <div style={{ maxWidth: 360, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 56, height: 56, borderRadius: 14, background: 'var(--panel-bg-2)', border: '1px solid var(--border-2)', display: 'grid', placeItems: 'center', color: 'var(--accent-soft-fg)' }}><CI.qr/></div>
            <div style={{ fontSize: 16, fontWeight: 600, letterSpacing: '-0.01em' }}>Ready to check in</div>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>Scan a badge, or search by name, email, company or ticket number. The matched attendee opens here with one tap to admit.</div>
            <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
              <span className="kbd" style={{ height: 22, padding: '0 7px' }}>/</span>
              <span style={{ fontSize: 11.5, color: 'var(--text-muted)', alignSelf: 'center' }}>to search</span>
              <span className="kbd" style={{ height: 22, padding: '0 7px', marginLeft: 8 }}>↵</span>
              <span style={{ fontSize: 11.5, color: 'var(--text-muted)', alignSelf: 'center' }}>to check in</span>
            </div>
          </div>
        </div>
        <div className="action-zone"><CheckInButton variant="disabled"/></div>
      </FloatingPanel>
    }
  />
);

// ───────── P02 · Attendee found, ready to check in ─────────
const FrameP02_Found = () => (
  <CheckInShell variant="DesktopFound"
    left={<ScanColumn
      value="TK-3390"
      mode="manual"
      results={
        <>
          <ResultCard p={CI_PEOPLE.noah} variant="pending" selected exact/>
          <ResultCard p={CI_PEOPLE.daan} variant="pending"/>
          <ResultCard p={CI_PEOPLE.emma} variant="checked-in"/>
          <ResultCard p={CI_PEOPLE.lisa2} variant="checked-in"/>
        </>
      }
      label="match + recent" count={1}
    />}
    right={
      <FloatingPanel variant="DetailReady">
        <Hero p={CI_PEOPLE.noah} state="not-checked-in"/>
        <div className="panel-body">
          <div className="dp-body">
            <div className="ci-sec">
              <div className="ci-sec-h">Assigned items <span className="ct">3</span><span className="grow"/><span className="a">Manage</span></div>
              <IssuePane variant="checklist"/>
            </div>
            <div className="ci-sec">
              <div className="ci-sec-h">Activity</div>
              <ActivityLog items={[
                { type: 'updated', l: <><span className="who">Added to Crew · Backstage by D. Park</span></>, time: 'Jun 12 · 09:40' },
                { type: 'issued', l: <><b>Crew pass</b> approved <span className="who">· awaiting issue</span></>, time: 'Jun 12 · 09:41' },
              ]}/>
            </div>
          </div>
        </div>
        <div className="action-zone">
          <CheckInButton variant="ready" onLabel="Check in Noah Jansen"/>
        </div>
      </FloatingPanel>
    }
  />
);

// ───────── P03 · Just checked in (success) ─────────
const FrameP03_Success = () => (
  <CheckInShell variant="DesktopCheckedIn"
    left={<ScanColumn
      value=""
      results={
        <>
          <div className="scan-meta" style={{ border: 0, background: 'transparent', paddingTop: 12 }}><span style={{ textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 600, fontSize: 10.5 }}>Just now</span></div>
          <ResultCard p={CI_PEOPLE.noah} variant="checked-in" selected/>
          <ResultCard p={CI_PEOPLE.emma} variant="checked-in"/>
          <ResultCard p={CI_PEOPLE.lisa2} variant="checked-in"/>
        </>
      }
      label="recent scans" count={3}
    />}
    right={
      <FloatingPanel variant="DetailCheckedIn">
        <Hero p={{ ...CI_PEOPLE.noah, status: 'checked-in', inAt: '14:06', gate: 'Gate A' }} state="checked-in"/>
        <div className="panel-body">
          <div className="dp-body">
            <Banner tone="info" icon={<CI.check/>} title="Checked in at 14:06 · Gate A"
              sub="3 items issued. Undo is available for 5 minutes."
            />
            <div className="ci-sec">
              <div className="ci-sec-h">Issued items <span className="ct">3</span></div>
              <IssuePane variant="issued"/>
            </div>
            <div className="ci-sec">
              <div className="ci-sec-h">Activity</div>
              <ActivityLog items={[
                { type: 'checkin', l: <><b>Noah Jansen</b> <span className="who">checked in by Jules R.</span></>, time: 'Today · 14:06 · Gate A' },
                { type: 'issued', l: <><b>Crew wristband</b> issued <span className="who">· #CRW-3390</span></>, time: 'Today · 14:06' },
                { type: 'issued', l: <><b>Radio handset</b> issued <span className="who">· #RAD-12</span></>, time: 'Today · 14:06' },
              ]}/>
            </div>
          </div>
        </div>
        <div className="action-zone">
          <CheckInButton variant="undo" at="14:06"/>
        </div>
      </FloatingPanel>
    }
  />
);

// ───────── P04 · Multiple matches ─────────
const FrameP04_MultiMatch = () => (
  <CheckInShell variant="DesktopMultiMatch"
    left={<ScanColumn
      value="Lisa van Dijk"
      mode="manual"
      focused
      results={
        <>
          <div className="scan-meta" style={{ border: 0, background: 'transparent', paddingTop: 12 }}><span style={{ textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 600, fontSize: 10.5, color: 'var(--warn)' }}>2 people match “Lisa van Dijk”</span></div>
          <ResultCard p={CI_PEOPLE.lisa} variant="dupe" selected/>
          <ResultCard p={CI_PEOPLE.lisa2} variant="dupe"/>
        </>
      }
      label="matches" count={2}
    />}
    right={
      <FloatingPanel variant="DetailDisambiguate">
        <div className="hero">
          <div style={{ width: 54, height: 54, borderRadius: 14, background: 'var(--warn-soft)', color: 'var(--warn)', display: 'grid', placeItems: 'center', flex: '0 0 54px' }}><CI.alert/></div>
          <div className="h-info">
            <div className="h-nm">Two people match</div>
            <div className="h-sub">Confirm which “Lisa van Dijk” is at the door before checking in.</div>
          </div>
        </div>
        <div className="panel-body">
          <div className="dp-body">
            <Banner tone="warn" title="Duplicate name on the list"
              sub="These are different people on different lists. Check the company and ticket number, or ask for ID."
            />
            <div className="ci-sec">
              <div className="ci-sec-h">Candidates</div>
              {[CI_PEOPLE.lisa, CI_PEOPLE.lisa2].map((p, i) => (
                <div key={p.id} className="rcard" style={{ border: '1px solid var(--border-2)', borderRadius: 10, marginBottom: 8 }}>
                  <Av name={p.name} size={34}/>
                  <div className="body">
                    <div className="l1"><span className="nm">{p.name}</span>{p.status === 'checked-in' && <CIBadge status="checked-in"/>}</div>
                    <div className="l2"><span className="sec">{p.role} · {p.org} · {p.list}</span><span className="id">{p.id}</span></div>
                  </div>
                  <div className="end">{p.status === 'checked-in'
                    ? <span className="in-stamp" style={{ fontSize: 10.5 }}><span className="dotg"/>In {p.inAt}</span>
                    : <button className="btn sm primary">Select</button>}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="action-zone"><CheckInButton variant="disabled"/></div>
      </FloatingPanel>
    }
  />
);

// ───────── P05 · Warning · access revoked (hard block) ─────────
const FrameP05_Warning = () => (
  <CheckInShell variant="DesktopWarning"
    left={<ScanColumn
      value="TK-1180"
      mode="manual"
      results={
        <>
          <ResultCard p={CI_PEOPLE.omar} variant="revoked" selected/>
          <ResultCard p={CI_PEOPLE.emma} variant="checked-in"/>
          <ResultCard p={CI_PEOPLE.daan} variant="pending"/>
        </>
      }
      label="match + recent" count={1}
    />}
    right={
      <FloatingPanel variant="DetailDenied">
        <Hero p={CI_PEOPLE.omar} state="access-denied"/>
        <div className="panel-body">
          <div className="dp-body">
            <Banner tone="deny" title="Access revoked — do not admit"
              sub="Press accreditation for Omar Haddad was revoked by D. Park on Jun 16. Reason: credential reassigned. Escalate to a supervisor if the attendee disputes this."
              actions={<>
                <button className="btn sm danger">View revocation</button>
                <button className="btn sm">Call supervisor</button>
              </>}
            />
            <div className="ci-sec">
              <div className="ci-sec-h">Why this is blocked</div>
              <div className="issue">
                <div className="issue-row declined"><span className="ic"><I.cred/></span><div className="info"><div className="nm">Press credential</div><div className="meta">Revoked Jun 16 · 16:20</div></div><CIBadge status="revoked"/></div>
                <div className="issue-row"><span className="ic"><I.list/></span><div className="info"><div className="nm">Press list</div><div className="meta">Removed from list</div></div><CIBadge status="denied"/></div>
              </div>
            </div>
            <div className="ci-sec">
              <div className="ci-sec-h">Activity</div>
              <ActivityLog items={[
                { type: 'deny', l: <><b>Press credential revoked</b> <span className="who">by D. Park</span></>, time: 'Jun 16 · 16:20', quote: '“Reassigned to El País — confirmed with desk.”' },
                { type: 'updated', l: <><span className="who">Removed from Press list by D. Park</span></>, time: 'Jun 16 · 16:21' },
              ]}/>
            </div>
          </div>
        </div>
        <div className="action-zone">
          <CheckInButton variant="warn"/>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'center' }}>Override requires supervisor approval.</div>
        </div>
      </FloatingPanel>
    }
  />
);

Object.assign(window, {
  CheckInShell, ScanColumn,
  FrameCheckInCover,
  FrameP01_Idle, FrameP02_Found, FrameP03_Success, FrameP04_MultiMatch, FrameP05_Warning,
});
