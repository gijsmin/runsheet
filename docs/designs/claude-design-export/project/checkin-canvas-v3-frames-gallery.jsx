// checkin-canvas-v3-frames-gallery.jsx
// v3 Storybook galleries. Reuses GFrame/GVar and the v2 component primitives.

// ───────── Search header · date selector · compact filters · popover ─────────
const V3G_SearchFilters = () => (
  <GFrame name="CheckInSearchHeader · EventDateSelector · CompactFilterBar · FilterPopover" title="Search, date & filters"
    lead="The top of the queue pane. The day selector and a thin progress line sit above one strong search input; filters are a compact segmented control plus a popover — never a full column.">
    <div className="gallery-row">
      <GVar label="search header (assembled)" dot="#5E6AD2" w={420} stageStyle={{ padding: 0, background: '#fff', alignItems: 'stretch' }}>
        <div style={{ border: '1px solid var(--border-2)', borderRadius: 10, overflow: 'hidden' }}><SearchHeader day="sat" focused/></div>
      </GVar>
      <GVar label="filter popover (open)" dot="#5E6AD2" w={320} stageStyle={{ background: 'var(--app-bg)', alignItems: 'flex-start' }}><FilterPopover/></GVar>
    </div>
    <div className="gallery-row">
      {DAYS.map(d => <GVar key={d.key} label={`date · ${d.label}`} dot={d.key === 'sat' ? '#5E6AD2' : undefined} w={230} stageStyle={{ alignItems: 'center' }}><div style={{ width: 200 }}><DaySelector value={d.key}/></div></GVar>)}
    </div>
    <div className="gallery-row">
      <GVar label="status segmented" w={460} stageStyle={{ background: 'var(--panel-bg-2)' }}><StatusSeg value="all"/></GVar>
      <GVar label="active filter chips" w={360} stageStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
        <span className="chip"><span className="k">Type:</span>Crew<span className="x"><I.x/></span></span>
        <span className="chip"><span className="k">Item:</span>Has items<span className="x"><I.x/></span></span>
        <button className="clear-all">Clear</button>
      </GVar>
    </div>
  </GFrame>
);

// ───────── Result queue / row ─────────
const V3G_Queue = () => (
  <GFrame name="AttendeeResultQueue · AttendeeResultRow" title="Result queue"
    lead="The operational queue. Dense but readable rows; the right edge always answers the door question for the selected day, with a thin item-progress meter.">
    {[
      ['not checked in · 0/3 items', '#F2C94C', 'noah', false],
      ['checked in · VIP · 1/2', '#5E6AD2', 'emma', false],
      ['partially issued', '#B05E11', 'daan', false],
      ['briefing missing', '#B05E11', 'sophie', false],
      ['checked in another date', '#5E6AD2', 'mei', false],
      ['duplicate match', '#B05E11', 'lisa', false],
      ['revoked access', '#C8362D', 'omar', false],
      ['selected', '#5E6AD2', 'noah', true],
    ].map(([label, dot, k, sel]) => (
      <div key={label} className="gallery-row" style={{ marginBottom: 9 }}>
        <div style={{ width: 168, flex: '0 0 168px', fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--text-muted)', paddingTop: 13, display: 'flex', alignItems: 'center', gap: 8 }}><i className="dot" style={{ background: dot }}/>{label}</div>
        <div style={{ flex: 1, border: '1px solid var(--border-2)', borderRadius: 10, overflow: 'hidden', background: '#fff' }}><ResultRow p={C2[k]} day="sat" selected={sel}/></div>
      </div>
    ))}
  </GFrame>
);

// ───────── Workspace: status summary · header · primary action · quick actions ─────────
const V3G_Workspace = () => (
  <GFrame name="AttendeeStatusSummary · AttendeeStatusHeader · CheckInPrimaryAction · QuickActions" title="Workspace pieces"
    lead="The right pane's building blocks. The status summary is a quiet progress line; the header makes the person and their per-day state unmistakable; the action is system indigo with explicit state.">
    <div className="gallery-row">
      <GVar label="status summary (progress line)" w={300} stageStyle={{ background: 'var(--panel-bg-2)' }}><ProgLine day="sat"/></GVar>
    </div>
    <div className="gallery-row col">
      {['noah', 'emma', 'mei'].map(k => (
        <div key={k} style={{ border: '1px solid var(--border-2)', borderRadius: 12, overflow: 'hidden', background: '#fff' }}>
          <StatusHeader p={C2[k]} day="sat"/>
          <div style={{ padding: '12px 18px 16px' }}><DayStrip p={C2[k]} sel="sat"/></div>
        </div>
      ))}
    </div>
    <div className="gallery-row">
      <GVar label="action · ready" dot="#5E6AD2" w={290} stageStyle={{ background: 'var(--panel-bg-2)' }}><C2Action variant="ready" day="sat"/></GVar>
      <GVar label="action · checked in + undo" w={290} stageStyle={{ background: 'var(--panel-bg-2)' }}><C2Action variant="done" at="14:06"/></GVar>
      <GVar label="action · resolve warning" dot="#B05E11" w={290} stageStyle={{ background: 'var(--panel-bg-2)' }}><C2Action variant="warn"/></GVar>
    </div>
    <div className="gallery-row">
      <GVar label="action · cannot check in" dot="#B0B0B0" w={290} stageStyle={{ background: 'var(--panel-bg-2)' }}><C2Action variant="disabled" day="sun"/></GVar>
      <GVar label="action · loading" dot="#5E6AD2" w={290} stageStyle={{ background: 'var(--panel-bg-2)' }}><C2Action variant="loading"/></GVar>
      <GVar label="quick actions" w={290} stageStyle={{ background: 'var(--panel-bg-2)', alignItems: 'flex-start' }}><QuickActions/></GVar>
    </div>
  </GFrame>
);

// ───────── Date-scoped items ─────────
const V3G_Items = () => (
  <GFrame name="DateScopedItemsPanel · AssignedItemRow · ItemQuantityControl" title="Date-scoped items"
    lead="The core workflow. Each row carries a date-scope chip; required items are tagged, returnables flagged, multi-quantity items get a stepper. Items not valid for the selected day are dimmed and locked.">
    <div className="gallery-row">
      <GVar label="panel · Sat 14 Jun" dot="#5E6AD2" w={440}><AssignedItems p={C2.noah} day="sat"/></GVar>
    </div>
    <div className="gallery-row">
      <GVar label="row · required, not issued" w={430} stageStyle={{ padding: 0, background: '#fff' }}><div className="c2-items"><C2ItemRow it={{ name: 'Crew wristband', icon: 'crew', scope: 'full', req: true, st: 'none' }} day="sat"/></div></GVar>
      <GVar label="row · date-only + return" w={430} stageStyle={{ padding: 0, background: '#fff' }}><div className="c2-items"><C2ItemRow it={{ name: 'Radio handset', icon: 'radio', scope: 'sat', ret: true, st: 'none', id: 'RAD-12' }} day="sat"/></div></GVar>
    </div>
    <div className="gallery-row">
      <GVar label="row · quantity" w={430} stageStyle={{ padding: 0, background: '#fff' }}><div className="c2-items"><C2ItemRow it={{ name: 'Meal voucher', icon: 'meal', scope: 'sat', qty: 2, st: 'none' }} day="sat"/></div></GVar>
      <GVar label="row · issued (locked)" dot="#15824B" w={430} stageStyle={{ padding: 0, background: '#fff' }}><div className="c2-items"><C2ItemRow it={{ name: 'VIP credential', icon: 'vip', scope: 'full', req: true, st: 'issued', id: 'VIP-0421' }} day="sat"/></div></GVar>
    </div>
    <div className="gallery-row">
      <GVar label="row · unavailable for date" dot="#B0B0B0" w={430} stageStyle={{ padding: 0, background: '#fff' }}><div className="c2-items"><C2ItemRow it={{ name: 'Parking pass', icon: 'parking', scope: 'fri', st: 'none' }} day="sat"/></div></GVar>
      <GVar label="row · revoked" dot="#C8362D" w={430} stageStyle={{ padding: 0, background: '#fff' }}><div className="c2-items"><C2ItemRow it={{ name: 'Backstage pass', icon: 'cred', scope: 'sat', st: 'revoked' }} day="sat"/></div></GVar>
    </div>
    <div className="gallery-row">
      <GVar label="quantity control" w={200} stageStyle={{ alignItems: 'center' }}><QtyStepper n={2}/></GVar>
      <GVar label="empty (no items today)" w={300}><AssignedItems p={C2.noah} day="sun" variant="empty"/></GVar>
      <GVar label="issuing…" dot="#15824B" w={430}><AssignedItems p={C2.noah} day="sat" variant="loading"/></GVar>
    </div>
  </GFrame>
);

// ───────── Warnings · activity ─────────
const V3G_WarnActivity = () => (
  <GFrame name="WarningBanner · ActivityTimeline" title="Warnings & activity"
    lead="Warnings are slim left-accent bars — visible but calm. The activity timeline is colour-coded by event type, reusing the attendees pattern.">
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
          { type: 'remark', l: <><span className="who">Remark by Jules R.</span></>, time: 'Today · 13:58', quote: '“Hold table 4 for the plus-one.”' },
        ]}/>
      </GVar>
    </div>
  </GFrame>
);

// ───────── States ─────────
const V3G_States = () => (
  <GFrame name="EmptySelectionState · NoResultsState · LoadingState · ErrorState" title="Empty, loading & error"
    lead="Calm fallbacks. Empty-selection previews the next person in the queue so the operator can keep moving.">
    <div className="gallery-row">
      <GVar label="empty selection" w={340} stageStyle={{ background: '#fff', padding: 0, alignItems: 'stretch' }}>
        <div style={{ border: '1px solid var(--border-2)', borderRadius: 10, overflow: 'hidden', height: 300, display: 'flex' }}><EmptyWorkspace day="sat"/></div>
      </GVar>
      <GVar label="no results" dot="#B05E11" w={300} stageStyle={{ background: '#fff' }}>
        <div className="empty" style={{ background: 'var(--panel-bg-2)' }}><div className="ic-wrap"><I.search/></div><div className="ttl">No match for “zzx-9931”</div><div className="sub">Check the code, or search by name or email.</div><div className="acts"><button className="btn sm">Clear search</button></div></div>
      </GVar>
    </div>
    <div className="gallery-row">
      <GVar label="loading · queue" w={300} stageStyle={{ background: '#fff', padding: 0 }}>
        {[0, 1, 2, 3].map(i => <div key={i} className="c2-row"><span className="sk" style={{ width: 32, height: 32, borderRadius: '50%' }}/><div className="b"><span className="sk" style={{ width: '60%', height: 11, display: 'block' }}/><span className="sk" style={{ width: '40%', height: 9, display: 'block', marginTop: 6 }}/></div><span className="sk" style={{ width: 50, height: 16, borderRadius: 99 }}/></div>)}
      </GVar>
      <GVar label="offline / error" dot="#B05E11" w={300} stageStyle={{ background: '#fff' }}>
        <div className="empty" style={{ background: 'var(--panel-bg-2)' }}><div className="ic-wrap" style={{ color: 'var(--c2-warn)' }}><CI.wifioff/></div><div className="ttl">You're offline</div><div className="sub">Check-ins save here and sync when you reconnect.</div><div className="acts"><button className="btn sm">Keep checking in</button></div></div>
      </GVar>
      <GVar label="loading · workspace" w={300} stageStyle={{ background: '#fff' }}><SkeletonState variant="AttendeeDetailLoading"/></GVar>
    </div>
  </GFrame>
);

Object.assign(window, { V3G_SearchFilters, V3G_Queue, V3G_Workspace, V3G_Items, V3G_WarnActivity, V3G_States });
