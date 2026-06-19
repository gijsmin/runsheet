// checkin-canvas-frames-gallery.jsx
// Storybook-style component galleries. Uses the attendees gallery shell
// (.gallery-frame / .gvar / .stage) so it matches the existing board.

const GFrame = ({ name, title, lead, children }) => (
  <div className="att">
    <div className="gallery-frame">
      <div className="ttl">{name}</div>
      <h3>{title}</h3>
      <p className="lead">{lead}</p>
      {children}
    </div>
  </div>
);
const GVar = ({ label, dot, w, children, stageStyle, className = '' }) => (
  <div className="gvar" style={{ minWidth: w || 240, flex: w ? `0 0 ${w}px` : '1 1 240px' }}>
    <div className="label"><i className="dot" style={{ background: dot || 'var(--text-quiet)' }}/>{label}</div>
    <div className={`stage col ${className}`} style={{ alignItems: 'stretch', ...stageStyle }}>{children}</div>
  </div>
);

// mini scan field used across search-pane variants
const MiniScan = ({ value, focused, mode = 'manual' }) => (
  <div className={`scan-field ${focused ? 'focused' : ''}`} style={{ }}>
    <span className="ic-l"><CI.qr/></span>
    <input style={{ height: 40, fontSize: 13, paddingRight: 40 }} className={focused ? 'focused' : ''} value={value} placeholder="Scan or search…" readOnly/>
    <span className="ic-r"><button className="cam-btn" style={{ width: 28, height: 28 }}><CI.cam/></button></span>
  </div>
);

// ───────── CheckInSearchPane ─────────
const FrameG_SearchPane = () => (
  <GFrame name="CheckInSearchPane" title="Scan & search pane"
    lead="The operator's entry point. Camera scan and manual entry share one field; results render directly beneath. Scanner input lands in the field exactly like typed text.">
    <div className="gallery-row">
      <GVar label="empty" w={300}><div className="scan-mode"><span className="seg on"><span className="ic"><CI.cam/></span>Scan</span><span className="seg"><span className="ic"><CI.keyboard/></span>Manual</span></div><MiniScan value=""/></GVar>
      <GVar label="focused" dot="#5E6AD2" w={300}><MiniScan value="" focused/><div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Cursor active · “/” shortcut, scanner armed</div></GVar>
      <GVar label="scanning mode" dot="#34D399" w={300} stageStyle={{ padding: 0, background: 'transparent', border: 0 }}><div className="cam sm"><div className="grain"/><span className="live"><span className="pulse"/>LIVE</span><div className="reticle"><i className="tl"/><i className="tr"/><i className="bl"/><i className="br"/></div><div className="sweep"/></div></GVar>
    </div>
    <div className="gallery-row">
      <GVar label="no result" dot="#B05E11" w={300}>
        <MiniScan value="zzx-9931"/>
        <div className="empty" style={{ padding: '16px 12px' }}><div className="ic-wrap"><I.search/></div><div className="ttl">No match for “zzx-9931”</div><div className="sub">Check the code, or search by name or email.</div></div>
      </GVar>
      <GVar label="multiple matches" dot="#B05E11" w={320}>
        <MiniScan value="Lisa van Dijk"/>
        <div style={{ border: '1px solid var(--border-2)', borderRadius: 9, overflow: 'hidden', background: '#fff' }}>
          <ResultCard p={CI_PEOPLE.lisa} variant="dupe"/>
          <ResultCard p={CI_PEOPLE.lisa2} variant="dupe"/>
        </div>
      </GVar>
      <GVar label="exact match" dot="#15824B" w={320}>
        <MiniScan value="TK-3390"/>
        <div style={{ border: '1px solid var(--go-line)', borderRadius: 9, overflow: 'hidden', background: '#fff' }}>
          <ResultCard p={CI_PEOPLE.noah} variant="pending" exact/>
        </div>
      </GVar>
    </div>
  </GFrame>
);

// ───────── AttendeeResultCard ─────────
const FrameG_ResultCard = () => (
  <GFrame name="AttendeeResultCard" title="Attendee result card"
    lead="One row per match. Status badge on the right always answers “can I let them in?” at a glance. Flags, VIP and duplicate-name hints ride inline without crowding the name.">
    {[
      ['pending', '#F2C94C', <ResultCard p={CI_PEOPLE.noah} variant="pending"/>],
      ['checked in', '#5E6AD2', <ResultCard p={CI_PEOPLE.emma} variant="checked-in"/>],
      ['partially checked in', '#B05E11', <ResultCard p={{ ...CI_PEOPLE.daan }} variant="partial"/>],
      ['flagged · briefing', '#B05E11', <ResultCard p={CI_PEOPLE.sophie} variant="flagged"/>],
      ['VIP', '#5E6AD2', <ResultCard p={CI_PEOPLE.emma} variant="pending"/>],
      ['duplicate name', '#B05E11', <ResultCard p={CI_PEOPLE.lisa} variant="dupe"/>],
      ['revoked / ineligible', '#C8362D', <ResultCard p={CI_PEOPLE.omar} variant="revoked"/>],
      ['selected', '#5E6AD2', <ResultCard p={CI_PEOPLE.noah} variant="pending" selected/>],
    ].map(([label, dot, node]) => (
      <div key={label} className="gallery-row" style={{ marginBottom: 12 }}>
        <div style={{ width: 150, flex: '0 0 150px', fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--text-muted)', paddingTop: 14, display: 'flex', alignItems: 'center', gap: 8 }}><i className="dot" style={{ background: dot }}/>{label}</div>
        <div style={{ flex: 1, border: '1px solid var(--border-2)', borderRadius: 10, overflow: 'hidden', background: '#fff' }}>{node}</div>
      </div>
    ))}
  </GFrame>
);

// ───────── AttendeeDetailPane (Hero states) ─────────
const FrameG_DetailPane = () => (
  <GFrame name="AttendeeDetailPane" title="Selected-attendee surface"
    lead="The right-hand working surface. The header (hero) makes the person unmistakable; the body carries warnings, items and activity. Shown here as header states.">
    <div className="gallery-row col">
      {[
        ['not checked in (default)', CI_PEOPLE.noah, 'not-checked-in'],
        ['checked in', { ...CI_PEOPLE.emma }, 'checked-in'],
        ['VIP · with assigned items', CI_PEOPLE.emma, 'vip'],
        ['access denied', CI_PEOPLE.omar, 'access-denied'],
      ].map(([label, p, state]) => (
        <div key={label} style={{ marginBottom: 4 }}>
          <div className="label" style={{ marginBottom: 6 }}><i className="dot"/>{label}</div>
          <div style={{ border: '1px solid var(--border-2)', borderRadius: 12, overflow: 'hidden', background: '#fff' }}><Hero p={p} state={state} compact/></div>
        </div>
      ))}
      <div>
        <div className="label" style={{ marginBottom: 6 }}><i className="dot" style={{ background: '#B05E11' }}/>missing required info</div>
        <div style={{ border: '1px solid var(--border-2)', borderRadius: 12, overflow: 'hidden', background: '#fff' }}>
          <Hero p={CI_PEOPLE.sophie} state="missing-info" compact/>
          <div style={{ padding: 14 }}><Banner tone="warn" title="Briefing not confirmed" sub="Artist safety briefing must be acknowledged before stage access. Send or confirm now." actions={<><button className="btn sm">Send briefing</button><button className="btn sm ghost">Mark confirmed</button></>}/></div>
        </div>
      </div>
      <div>
        <div className="label" style={{ marginBottom: 6 }}><i className="dot"/>with internal remark</div>
        <div style={{ border: '1px solid var(--border-2)', borderRadius: 12, overflow: 'hidden', background: '#fff' }}>
          <Hero p={CI_PEOPLE.emma} state="with-remark" compact/>
          <div style={{ padding: 14 }}><ActivityLog items={[{ type: 'remark', l: <><span className="who">Remark by Jules R.</span></>, time: 'Today · 13:58', quote: '“Plus-one arriving separately, hold table 4.”' }]}/></div>
        </div>
      </div>
    </div>
  </GFrame>
);

// ───────── CheckInActionButton ─────────
const FrameG_ActionButton = () => (
  <GFrame name="CheckInActionButton" title="Check-in action button"
    lead="The single most important control. GO-green for a ready/done admit, amber when a warning blocks it, neutral-grey when nothing is selected. Always full-width in context.">
    <div className="gallery-row">
      {[
        ['ready to check in', '#15824B', <CheckInButton variant="ready"/>],
        ['loading', '#15824B', <CheckInButton variant="loading"/>],
        ['checked in · undo', '#5E6AD2', <CheckInButton variant="undo" at="14:06"/>],
        ['warning required', '#B05E11', <CheckInButton variant="warn"/>],
        ['disabled', '#B0B0B0', <CheckInButton variant="disabled"/>],
      ].map(([label, dot, node]) => (
        <GVar key={label} label={label} dot={dot} w={300} stageStyle={{ background: 'var(--panel-bg-2)' }}>{node}</GVar>
      ))}
    </div>
  </GFrame>
);

// ───────── AssignedItemsPane ─────────
const FrameG_ItemsPane = () => (
  <GFrame name="AssignedItemsPane" title="Assigned items pane"
    lead="What the attendee collects at the door. Single-issue items use a checkbox; multi-quantity items use a stepper. Issued items lock green. Extra (off-list) items are logged with the operator's name.">
    <div className="gallery-row">
      <GVar label="no items" w={300}><IssuePane variant="empty"/></GVar>
      <GVar label="item checklist" dot="#5E6AD2" w={340}><IssuePane variant="checklist"/></GVar>
    </div>
    <div className="gallery-row">
      <GVar label="multi-quantity" dot="#5E6AD2" w={340}><IssuePane variant="quantity"/></GVar>
      <GVar label="issued (locked)" dot="#15824B" w={340}><IssuePane variant="issued"/></GVar>
    </div>
    <div className="gallery-row">
      <GVar label="add extra item" dot="#5E6AD2" w={340}><IssuePane variant="extra"/></GVar>
      <GVar label="issuing…" dot="#15824B" w={340}><IssuePane variant="loading"/></GVar>
    </div>
  </GFrame>
);

// ───────── StatusBadge ─────────
const FrameG_Badges = () => (
  <GFrame name="StatusBadge" title="Status badges"
    lead="The shared status vocabulary, extended for the door with warning, VIP and access-denied. Same pill shape and dot as the attendees board — readable at arm's length.">
    <div className="gallery-row tight" style={{ gap: 10 }}>
      {['checked-in', 'pending', 'partial', 'issued', 'approved', 'revoked', 'declined', 'denied', 'warning', 'vip'].map(s => (
        <div key={s} className="gvar" style={{ minWidth: 0, padding: 14, alignItems: 'center', gap: 8 }}>
          <CIBadge status={s}/>
          <div className="label" style={{ fontSize: 10 }}>{s}</div>
        </div>
      ))}
    </div>
    <div className="gallery-row" style={{ marginTop: 8 }}>
      <GVar label="large (in-hero)" w={300} stageStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <CIBadge status="checked-in" lg/><CIBadge status="pending" lg/><CIBadge status="denied" lg/><CIBadge status="vip"/>
      </GVar>
      <GVar label="status icon (dot only)" w={300} stageStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <StatusIcon status="checked-in"/><StatusIcon status="pending"/><StatusIcon status="issued"/><StatusIcon status="declined"/><StatusIcon status="partial"/><StatusIcon status="revoked"/>
      </GVar>
    </div>
  </GFrame>
);

Object.assign(window, {
  GFrame, GVar, MiniScan,
  FrameG_SearchPane, FrameG_ResultCard, FrameG_DetailPane,
  FrameG_ActionButton, FrameG_ItemsPane, FrameG_Badges,
});
