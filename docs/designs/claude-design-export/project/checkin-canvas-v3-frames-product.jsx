// checkin-canvas-v3-frames-product.jsx
// v3 cover + desktop two-pane screens. Left = SearchQueue, right = the v2
// DetailPane workspace (reused).

// ───────── Cover ─────────
const C3Cover = () => (
  <div className="att">
    <div className="cover" style={{ width: '100%', overflow: 'auto' }}>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--accent-soft-fg)', background: 'var(--accent-soft)', padding: '3px 10px', borderRadius: 999, fontWeight: 600, letterSpacing: '0.05em', marginBottom: 14 }}>ATTENDOOR · CHECK-IN · v3</div>
      <h2>Two-pane check-in command</h2>
      <p className="lead">A focused operational layout: a single left <b>queue</b> pane (day · search · light filters · results) and a right <b>workspace</b> for the selected attendee. No third filter pane, no stat cards, no scanner — find, verify, check in, issue.</p>
      <div className="summary">
        <b>What changed from v2.</b> The three panes collapse to <b>two</b>. Filters are no longer their own column — they're a compact segmented control plus a <b>Filters popover</b> inside the queue header, so results appear immediately. The stat treatment is now a single <b>subtle progress line</b> under the date selector (the least-distracting of the three options). The day selector still re-scopes the whole screen — status, row states, item validity and the primary action. The right pane is structured as a true workspace: header → warnings → check-in action → date-scoped items → details · activity.
      </div>
      <div className="diag-row">
        <div className="diag">
          <div className="lbl">LAYOUT</div>
          <div className="ttl">Queue + workspace</div>
          <div className="stack">
            <div className="box sb">Nav</div>
            <div className="box q" style={{ flex: '0 0 120px' }}>Queue<br/>(search · filters · results)</div>
            <div className="box d">Workspace</div>
          </div>
        </div>
        <div className="diag">
          <div className="lbl">FILTERS</div>
          <div className="ttl">Light, integrated</div>
          <div className="stack" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
            <div style={{ width: 200 }}><StatusSeg value="all"/></div>
            <button className="c3-fbtn" style={{ alignSelf: 'flex-start' }}><span className="ic"><I.filter/></span>Filters</button>
          </div>
        </div>
        <div className="diag">
          <div className="lbl">STATS</div>
          <div className="ttl">One subtle progress line</div>
          <div className="stack" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
            <div style={{ width: 220 }}><ProgLine day="sat"/></div>
          </div>
        </div>
      </div>
    </div>
  </div>
);

// ───────── Desktop states ─────────
const C3_D01_Empty = () => (
  <C3Shell variant="DesktopNoSelection"
    left={<SearchQueue day="sat" focused/>}
    right={<EmptyWorkspace day="sat"/>}
  />
);

const C3_D02_NotIn = () => (
  <C3Shell variant="DesktopNotCheckedIn"
    left={<SearchQueue day="sat" status="out" selected="noah"/>}
    right={<DetailPane pk="noah" day="sat" activity={[
      { type: 'updated', l: <><span className="who">Added to Crew · Backstage by D. Park</span></>, time: 'Jun 12 · 09:40' },
      { type: 'issued', l: <><b>Crew pass</b> approved <span className="who">· awaiting issue</span></>, time: 'Jun 12 · 09:41' },
    ]}/>}
  />
);

const C3_D03_In = () => (
  <C3Shell variant="DesktopCheckedIn"
    left={<SearchQueue day="sat" status="in" selected="emma"/>}
    right={<DetailPane pk="emma" day="sat" activity={[
      { type: 'checkin', l: <><b>Emma de Vries</b> <span className="who">checked in by Jules R.</span></>, time: 'Today · 14:02 · Gate A' },
      { type: 'issued', l: <><b>VIP credential</b> issued <span className="who">· #VIP-0421</span></>, time: 'Today · 14:02' },
      { type: 'remark', l: <><span className="who">Remark by Jules R.</span></>, time: 'Today · 13:58', quote: '“Plus-one arriving separately, hold table 4.”' },
    ]}/>}
  />
);

const C3_D04_OtherDate = () => (
  <C3Shell variant="DesktopCheckedInOtherDate"
    left={<SearchQueue day="sat" selected="mei"/>}
    right={<DetailPane pk="mei" day="sat" activity={[
      { type: 'checkin', l: <><b>Mei Lin Chen</b> <span className="who">checked in by D. Park</span></>, time: 'Fri 13 · 18:05 · Gate C' },
      { type: 'updated', l: <><span className="who">Added to Sponsors by D. Park</span></>, time: 'Jun 09 · 16:10' },
    ]}/>}
  />
);

const C3_D05_Warning = () => (
  <C3Shell variant="DesktopMissingBriefing"
    left={<SearchQueue day="sat" status="issues" selected="sophie" order={['sophie', 'omar', 'lisa']} count={3} label="with warnings"/>}
    right={<DetailPane pk="sophie" day="sat"/>}
  />
);

const C3_D06_Revoked = () => (
  <C3Shell variant="DesktopRevoked"
    left={<SearchQueue day="sat" status="issues" selected="omar" order={['omar', 'sophie', 'lisa']} count={3} label="with warnings"/>}
    right={<DetailPane pk="omar" day="sat"/>}
  />
);

const C3_D07_Filtered = () => (
  <C3Shell variant="DesktopFiltered"
    left={<SearchQueue day="sat" status="out" selected="noah" order={['noah', 'daan']} count={2} label="Crew · not in"
      filtersOpen filterCount={2} chips={[{ k: 'Type', label: 'Crew' }, { label: 'Has items' }]}/>}
    right={<DetailPane pk="noah" day="sat"/>}
  />
);

const C3_D08_MultiMatch = () => (
  <C3Shell variant="DesktopMultiMatch"
    left={
      <FloatingPanel variant="SearchQueue">
        <PanelTopbar variant="CheckIn" crumbs={[{ label: 'Mainstage Fest 2026' }, { label: 'Check-in', active: true }]} right={<button className="icon-btn"><I.more/></button>}/>
        <div className="c3-head"><DaySelector value="sat"/><ProgLine day="sat"/><C2Search value="Lisa van Dijk" focused/><CompactFilterBar status="all"/></div>
        <div className="c3-qhead"><span className="t" style={{ color: 'var(--c2-warn)' }}><b>2</b> match “Lisa van Dijk”</span><span className="grow"/><button className="c3-sortbtn"><I.sort/> Recent</button></div>
        <div className="panel-body"><ResultRow p={C2.lisa} day="sat" selected/><ResultRow p={C2.lisa2} day="sat"/></div>
      </FloatingPanel>
    }
    right={<DetailPane pk="lisa" day="sat"/>}
  />
);

Object.assign(window, {
  C3Cover, C3_D01_Empty, C3_D02_NotIn, C3_D03_In, C3_D04_OtherDate, C3_D05_Warning, C3_D06_Revoked, C3_D07_Filtered, C3_D08_MultiMatch,
});
