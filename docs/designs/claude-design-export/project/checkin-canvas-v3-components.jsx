// checkin-canvas-v3-components.jsx
// v3 two-pane primitives. Reuses v2 (DaySelector, C2Search, StatusSeg,
// ResultRow, DetailPane, C2 data) and attendees primitives. New v3 surfaces:
// the composed left-pane queue, a lightweight filter bar + popover, a subtle
// progress line, and the empty-selection workspace.

// ───────── Subtle progress line (chosen stat treatment) ─────────
const ProgLine = ({ day = 'sat', checked = 42, total = 128, issues = 3 }) => {
  const pct = Math.round((checked / total) * 100);
  return (
    <div className="c3-progline" data-component="AttendeeStatusSummary" data-variant="progress-line">
      <div className="r">
        <b>{checked}</b> / {total} checked in
        <span className="grow"/>
        <span className="iss"><b>{issues}</b> issues</span>
      </div>
      <div className="meter"><div className="f" style={{ width: `${pct}%` }}/></div>
    </div>
  );
};

// ───────── Filter popover ─────────
const FilterPopover = () => (
  <div className="pop" data-component="FilterPopover" style={{ minWidth: 280 }}>
    <div className="pop-sec-h">Attendee type</div>
    {[['Guest', 38, true], ['Crew', 74, false], ['Artist', 9, false], ['Press', 8, false], ['Volunteer', 22, false]].map(([l, ct, on]) => (
      <div key={l} className={`pop-item ${on ? 'on' : ''}`}><span className="pchk">{on && <I.check/>}</span><span>{l}</span><span className="ct">{ct}</span></div>
    ))}
    <div className="pop-divider"/>
    <div className="pop-sec-h">Item status</div>
    {[['Has items', 96], ['Missing required', 7], ['Partially issued', 14], ['Fully issued', 31]].map(([l, ct]) => (
      <div key={l} className="pop-item"><span className="pchk"/><span>{l}</span><span className="ct">{ct}</span></div>
    ))}
    <div className="pop-divider"/>
    <div className="pop-sec-h">Warnings</div>
    {[['Missing info', 4], ['Duplicate match', 2], ['Revoked access', 1], ['Declined item', 3]].map(([l, ct]) => (
      <div key={l} className="pop-item"><span className="pchk"/><span>{l}</span><span className="ct">{ct}</span></div>
    ))}
    <div className="pop-divider"/>
    <div className="pop-item"><span className="pchk"/><span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><I.vip/> VIP / flagged only</span><span className="ct">14</span></div>
    <div className="pop-foot">
      <button className="pf">Reset</button><span className="grow"/><button className="pf primary">Apply</button>
    </div>
  </div>
);

// ───────── Lightweight filter bar (segmented + popover trigger) ─────────
const CompactFilterBar = ({ status = 'all', filterCount = 0, chips }) => (
  <div className="c3-filterbar" data-component="CompactFilterBar">
    <StatusSeg value={status}/>
    {chips && chips.length > 0 && (
      <div className="c3-fchips">
        {chips.map((c, i) => <span key={i} className="chip">{c.k && <span className="k">{c.k}:</span>}{c.label}<span className="x"><I.x/></span></span>)}
        <button className="clear-all">Clear</button>
      </div>
    )}
  </div>
);

// ───────── Search header (date + progress + search) ─────────
const SearchHeader = ({ day = 'sat', focused, status = 'all', chips }) => (
  <div className="c3-head" data-component="CheckInSearchHeader">
    <DaySelector value={day}/>
    <ProgLine day={day}/>
    <C2Search value="" focused={focused}/>
    <CompactFilterBar status={status} chips={chips}/>
  </div>
);

// ───────── Composed left pane: search header + queue ─────────
const SearchQueue = ({ day = 'sat', focused, status = 'all', order = C2_ORDER, selected, count, label = 'attendees', chips, filtersOpen, filterCount = 0 }) => (
  <FloatingPanel variant="SearchQueue">
    <PanelTopbar variant="CheckIn"
      crumbs={[{ label: 'Mainstage Fest 2026' }, { label: 'Check-in', active: true }]}
      right={<button className="icon-btn" title="More"><I.more/></button>}
    />
    <SearchHeader day={day} focused={focused} status={status} chips={chips}/>
    <div className="c3-qhead">
      <span className="t"><b>{count != null ? count : order.length}</b> {label} · {DAY_LABEL[day]}</span>
      <span className="grow"/>
      <div style={{ position: 'relative' }}>
        <button className={`c3-fbtn ${filterCount ? 'on' : ''}`}><span className="ic"><I.filter/></span>Filters{filterCount ? <span className="vc">{filterCount}</span> : <span className="ch" style={{ color: 'var(--text-quiet)' }}><I.chev/></span>}</button>
        {filtersOpen && <div className="c3-pop" style={{ top: '100%', right: 0, marginTop: 4 }}><FilterPopover/></div>}
      </div>
      <button className="c3-sortbtn"><I.sort/> Recent</button>
    </div>
    <div className="panel-body">
      {order.map(k => <ResultRow key={k} p={C2[k]} day={day} selected={k === selected}/>)}
    </div>
  </FloatingPanel>
);

// ───────── Empty-selection workspace (right pane) ─────────
const EmptyWorkspace = ({ day = 'sat' }) => (
  <FloatingPanel variant="WorkspaceEmpty">
    <div className="panel-body" style={{ display: 'flex' }}>
      <div className="c3-empty-ws" data-component="EmptySelectionState">
        <div className="ic"><I.users/></div>
        <div className="t">No attendee selected</div>
        <div className="s">Search or pick someone from the queue to open their check-in workspace for {DAY_LABEL[day]}.</div>
        <div className="hints">
          <span className="h"><span className="kbd">/</span> search</span>
          <span className="h"><span className="kbd">↑↓</span> move queue</span>
          <span className="h"><span className="kbd">↵</span> open</span>
        </div>
        <div className="c3-next">
          <div className="nh">Next in queue</div>
          <ResultRow p={C2.noah} day={day}/>
        </div>
      </div>
    </div>
  </FloatingPanel>
);

// ───────── Two-pane shell ─────────
const C3Shell = ({ variant, left, right, tablet }) => (
  <div className="att">
    <div className={`shell ${tablet ? 'tablet' : ''}`} data-component="CheckInTwoPaneLayout" data-variant={variant}>
      <EventSidebar variant={tablet ? 'Collapsed' : 'CheckIn'}/>
      <div className={`c3-main ${tablet ? 'tablet' : ''}`}>
        {left}
        {right}
      </div>
    </div>
  </div>
);

Object.assign(window, {
  ProgLine, FilterPopover, CompactFilterBar, SearchHeader, SearchQueue, EmptyWorkspace, C3Shell,
});
