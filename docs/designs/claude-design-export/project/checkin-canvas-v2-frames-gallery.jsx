// checkin-canvas-v2-frames-gallery.jsx
// v2 Storybook component galleries. Reuses GFrame/GVar from
// checkin-canvas-frames-gallery.jsx.

// ───────── SearchBar + DateSelector ─────────
const C2G_Search = () => (
  <GFrame name="CheckInSearchBar · CheckInDateSelector" title="Search & date selector"
    lead="The two controls that drive the whole screen. Search is auto-focused on load; the day selector re-scopes results, check-in state and which assigned items are valid.">
    <div className="gallery-row">
      <GVar label="search · empty (auto-focus)" dot="#5E6AD2" w={360}><C2Search value="" focused/></GVar>
      <GVar label="search · query" w={360}><C2Search value="northwind"/></GVar>
    </div>
    <div className="gallery-row">
      {DAYS.map(d => <GVar key={d.key} label={`day · ${d.label}`} dot={d.key === 'sat' ? '#5E6AD2' : undefined} w={250} stageStyle={{ alignItems: 'center' }}><div style={{ width: 220 }}><DaySelector value={d.key}/></div></GVar>)}
    </div>
  </GFrame>
);

// ───────── FilterBar ─────────
const C2G_Filters = () => (
  <GFrame name="CheckInFilterBar" title="Filters"
    lead="A status segmented control plus a tidy grid of filter dropdowns. Compact, scannable, and consistent with the attendees toolbar. Active filters surface as removable chips.">
    <div className="gallery-row col">
      <GVar label="status · segmented" w={520} stageStyle={{ background: 'var(--panel-bg-2)' }}><StatusSeg value="all"/></GVar>
    </div>
    <div className="gallery-row">
      <GVar label="filters · default" w={300}><FilterGrid/></GVar>
      <GVar label="filters · active" dot="#5E6AD2" w={300}><FilterGrid active={{ type: 1, warn: 2 }}/></GVar>
      <GVar label="active chips" w={300} stageStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
        <span className="chip"><span className="k">Type:</span>Crew<span className="x"><I.x/></span></span>
        <span className="chip"><span className="k">Warning:</span>Missing info<span className="x"><I.x/></span></span>
        <span className="chip"><span className="k">VIP</span><span className="x"><I.x/></span></span>
        <button className="clear-all">Clear</button>
      </GVar>
    </div>
  </GFrame>
);

// ───────── ResultRow ─────────
const C2G_ResultRow = () => (
  <GFrame name="CheckInResultList · CheckInResultRow" title="Result row"
    lead="One compact, readable row per match. The right edge always answers the door question — checked-in time, a warning flag, or pending — plus a thin item-progress meter. Selected gets the accent rail.">
    {[
      ['not checked in · items pending', '#F2C94C', 'noah', false],
      ['checked in · VIP', '#5E6AD2', 'emma', false],
      ['partially issued', '#B05E11', 'daan', false],
      ['flagged · briefing', '#B05E11', 'sophie', false],
      ['checked in another date', '#5E6AD2', 'mei', false],
      ['duplicate match', '#B05E11', 'lisa', false],
      ['revoked / ineligible', '#C8362D', 'omar', false],
      ['selected', '#5E6AD2', 'noah', true],
    ].map(([label, dot, k, sel]) => (
      <div key={label} className="gallery-row" style={{ marginBottom: 10 }}>
        <div style={{ width: 170, flex: '0 0 170px', fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--text-muted)', paddingTop: 13, display: 'flex', alignItems: 'center', gap: 8 }}><i className="dot" style={{ background: dot }}/>{label}</div>
        <div style={{ flex: 1, border: '1px solid var(--border-2)', borderRadius: 10, overflow: 'hidden', background: '#fff' }}><ResultRow p={C2[k]} day="sat" selected={sel}/></div>
      </div>
    ))}
  </GFrame>
);

// ───────── StatusHeader + DayStrip ─────────
const C2G_Header = () => (
  <GFrame name="AttendeeStatusHeader · DayCheckInStrip" title="Status header & day strip"
    lead="The top of the detail pane. The day strip shows where the attendee stands across every event day at a glance — green for checked-in days, dash for days they're not attending.">
    <div className="gallery-row col">
      {['noah', 'emma', 'omar'].map(k => (
        <div key={k} style={{ border: '1px solid var(--border-2)', borderRadius: 12, overflow: 'hidden', background: '#fff' }}>
          <StatusHeader p={C2[k]} day="sat"/>
          <div style={{ padding: '12px 18px 16px' }}><DayStrip p={C2[k]} sel="sat"/></div>
        </div>
      ))}
    </div>
  </GFrame>
);

// ───────── CheckInAction ─────────
const C2G_Action = () => (
  <GFrame name="CheckInAction" title="Primary check-in action"
    lead="System indigo, not green — calmer and on-brand. State is always explicit: ready (with the selected day), done with a secondary undo, blocked when off-list, or held when a warning must be resolved.">
    <div className="gallery-row">
      <GVar label="ready · for selected day" dot="#5E6AD2" w={300} stageStyle={{ background: 'var(--panel-bg-2)' }}><C2Action variant="ready" day="sat"/></GVar>
      <GVar label="loading" dot="#5E6AD2" w={300} stageStyle={{ background: 'var(--panel-bg-2)' }}><C2Action variant="loading"/></GVar>
      <GVar label="checked in · undo" w={300} stageStyle={{ background: 'var(--panel-bg-2)' }}><C2Action variant="done" at="14:06"/></GVar>
    </div>
    <div className="gallery-row">
      <GVar label="resolve warning first" dot="#B05E11" w={300} stageStyle={{ background: 'var(--panel-bg-2)' }}><C2Action variant="warn"/></GVar>
      <GVar label="cannot check in (off-list)" dot="#B0B0B0" w={300} stageStyle={{ background: 'var(--panel-bg-2)' }}><C2Action variant="disabled" day="sun"/></GVar>
    </div>
  </GFrame>
);

// ───────── Date-scoped items + AssignedItemRow + Quantity ─────────
const C2G_Items = () => (
  <GFrame name="DateScopedAssignedItems · AssignedItemRow · QuantityIssueControl" title="Date-scoped assigned items"
    lead="The core workflow. Every item carries a date-scope chip (Full event vs a single day). Required items are tagged; returnable items flagged; multi-quantity items get a stepper. Items not valid for the selected day are dimmed and locked.">
    <div className="gallery-row">
      <GVar label="checklist · Sat 14 Jun" dot="#5E6AD2" w={420}><AssignedItems p={C2.noah} day="sat"/></GVar>
    </div>
    <div className="gallery-row">
      <GVar label="row · required, not issued" w={420} stageStyle={{ padding: 0, background: '#fff' }}><div className="c2-items"><C2ItemRow it={{ name: 'Crew wristband', icon: 'crew', scope: 'full', req: true, st: 'none' }} day="sat"/></div></GVar>
      <GVar label="row · date-only + return" w={420} stageStyle={{ padding: 0, background: '#fff' }}><div className="c2-items"><C2ItemRow it={{ name: 'Radio handset', icon: 'radio', scope: 'sat', ret: true, st: 'none', id: 'RAD-12' }} day="sat"/></div></GVar>
    </div>
    <div className="gallery-row">
      <GVar label="row · quantity stepper" w={420} stageStyle={{ padding: 0, background: '#fff' }}><div className="c2-items"><C2ItemRow it={{ name: 'Meal voucher', icon: 'meal', scope: 'sat', qty: 2, st: 'none' }} day="sat"/></div></GVar>
      <GVar label="row · issued (locked)" dot="#15824B" w={420} stageStyle={{ padding: 0, background: '#fff' }}><div className="c2-items"><C2ItemRow it={{ name: 'VIP credential', icon: 'vip', scope: 'full', req: true, st: 'issued', id: 'VIP-0421' }} day="sat"/></div></GVar>
    </div>
    <div className="gallery-row">
      <GVar label="row · unavailable for date" dot="#B0B0B0" w={420} stageStyle={{ padding: 0, background: '#fff' }}><div className="c2-items"><C2ItemRow it={{ name: 'Parking pass', icon: 'parking', scope: 'fri', st: 'none' }} day="sat"/></div></GVar>
      <GVar label="row · revoked" dot="#C8362D" w={420} stageStyle={{ padding: 0, background: '#fff' }}><div className="c2-items"><C2ItemRow it={{ name: 'Backstage pass', icon: 'cred', scope: 'sat', st: 'revoked' }} day="sat"/></div></GVar>
    </div>
    <div className="gallery-row">
      <GVar label="quantity control" w={200} stageStyle={{ alignItems: 'center' }}><QtyStepper n={2}/></GVar>
      <GVar label="empty (no items today)" w={300}><AssignedItems p={C2.noah} day="sun" variant="empty"/></GVar>
      <GVar label="issuing…" dot="#15824B" w={420}><AssignedItems p={C2.noah} day="sat" variant="loading"/></GVar>
    </div>
  </GFrame>
);

// ───────── WarningBanner + ActivityTimeline ─────────
const C2G_WarnLog = () => (
  <GFrame name="WarningBanner · ActivityTimeline" title="Warnings & activity"
    lead="Warnings are slim left-accent bars — visible but calm, never large coloured blocks. The activity timeline reuses the attendees pattern, colour-coded by event type.">
    <div className="gallery-row col">
      <WarnBar tone="warn" title="Safety briefing not confirmed" sub="Required before stage access on Sat 14 Jun." actions={<><button className="btn sm">Send briefing</button><button className="btn sm ghost">Mark confirmed</button></>}/>
      <WarnBar tone="deny" title="Access revoked — do not admit" sub="Revoked by D. Park on Jun 16 (reassigned)."/>
      <WarnBar tone="info" title="Checked in for another day" sub="In on Fri 13 Jun, not yet on Sat 14 Jun."/>
      <WarnBar tone="ok" title="Checked in at 14:02 · Gate A" sub="By Jules R. Undo available for 5 minutes."/>
    </div>
    <div className="gallery-row" style={{ marginTop: 6 }}>
      <GVar label="activity timeline" w={460} stageStyle={{ background: '#fff', padding: 16 }}>
        <ActivityLog items={[
          { type: 'checkin', l: <><b>Emma de Vries</b> <span className="who">checked in by Jules R.</span></>, time: 'Today · 14:02 · Gate A' },
          { type: 'issued', l: <><b>VIP credential</b> issued <span className="who">· #VIP-0421</span></>, time: 'Today · 14:02' },
          { type: 'revoked', l: <><b>Parking pass</b> revoked <span className="who">by D. Park</span></>, time: 'Today · 13:40' },
          { type: 'remark', l: <><span className="who">Remark by Jules R.</span></>, time: 'Today · 13:58', quote: '“Hold table 4 for the plus-one.”' },
        ]}/>
      </GVar>
    </div>
  </GFrame>
);

// ───────── Empty / Loading / Error ─────────
const C2G_States = () => (
  <GFrame name="EmptyState · LoadingState · ErrorState" title="Empty, loading & error"
    lead="Calm, search-first fallbacks. No camera errors in this version — failures are about data, network and permissions.">
    <div className="gallery-row">
      <GVar label="before search" w={300} stageStyle={{ background: '#fff' }}>
        <div className="c2-presearch" style={{ padding: '20px 14px' }}><div className="ic"><I.search/></div><div className="t">Search to begin</div><div className="s">Find by name, email, company, ticket or credential.</div></div>
      </GVar>
      <GVar label="no results" dot="#B05E11" w={300} stageStyle={{ background: '#fff' }}>
        <div className="empty" style={{ background: 'var(--panel-bg-2)' }}><div className="ic-wrap"><I.search/></div><div className="ttl">No match for “zzx-9931”</div><div className="sub">Check the code, or search by name or email.</div><div className="acts"><button className="btn sm">Clear search</button></div></div>
      </GVar>
      <GVar label="offline" dot="#B05E11" w={300} stageStyle={{ background: '#fff' }}>
        <div className="empty" style={{ background: 'var(--panel-bg-2)' }}><div className="ic-wrap" style={{ color: 'var(--c2-warn)' }}><CI.wifioff/></div><div className="ttl">You're offline</div><div className="sub">Check-ins save on this device and sync when you reconnect.</div><div className="acts"><button className="btn sm">Keep checking in</button></div></div>
      </GVar>
    </div>
    <div className="gallery-row">
      <GVar label="sync pending" dot="#5E6AD2" w={300} stageStyle={{ background: '#fff' }}>
        <div className="empty" style={{ background: 'var(--panel-bg-2)' }}><div className="ic-wrap"><CI.sync/></div><div className="ttl">6 check-ins waiting to sync</div><div className="sub">They'll upload automatically when you're back online.</div><div className="acts"><button className="btn sm">Retry now</button></div></div>
      </GVar>
      <GVar label="permission denied" dot="#C8362D" w={300} stageStyle={{ background: '#fff' }}>
        <div className="empty" style={{ background: 'var(--panel-bg-2)' }}><div className="ic-wrap" style={{ color: 'var(--c2-deny)' }}><I.user/></div><div className="ttl">View-only at this gate</div><div className="sub">Ask an event admin for check-in permission.</div><div className="acts"><button className="btn sm">Request access</button></div></div>
      </GVar>
      <GVar label="loading · results" w={300} stageStyle={{ background: '#fff', padding: 0 }}>
        {[0, 1, 2].map(i => <div key={i} className="c2-row"><span className="sk" style={{ width: 32, height: 32, borderRadius: '50%' }}/><div className="b"><span className="sk" style={{ width: '60%', height: 11, display: 'block' }}/><span className="sk" style={{ width: '40%', height: 9, display: 'block', marginTop: 6 }}/></div><span className="sk" style={{ width: 50, height: 16, borderRadius: 99 }}/></div>)}
      </GVar>
    </div>
  </GFrame>
);

Object.assign(window, {
  C2G_Search, C2G_Filters, C2G_ResultRow, C2G_Header, C2G_Action, C2G_Items, C2G_WarnLog, C2G_States,
});
