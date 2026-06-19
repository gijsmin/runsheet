// checkin-canvas-v2-frames-product.jsx
// v2 desktop: cover + search-first 3-pane screens.

// ───────── Shared shell ─────────
const C2Shell = ({ variant, left, mid, right, day = 'sat' }) => (
  <div className="att">
    <div className="shell" data-component="CheckInPageLayout" data-variant={variant}>
      <EventSidebar variant="CheckIn"/>
      <div className="c2-main">
        {left}
        {mid}
        {right}
      </div>
    </div>
  </div>
);

// ───────── Left pane: search + filters + progress ─────────
const SearchPane = ({ day = 'sat', focused = true, status = 'all', filters = {}, chips }) => (
  <FloatingPanel variant="SearchFilters">
    <PanelTopbar variant="CheckIn"
      crumbs={[{ label: 'Mainstage Fest 2026' }, { label: 'Check-in', active: true }]}
      right={<button className="icon-btn" title="More"><I.more/></button>}
    />
    <div className="c2-pane-pad" style={{ gap: 13, overflow: 'auto' }}>
      <div>
        <div className="c2-label" style={{ marginBottom: 6 }}>Event day</div>
        <DaySelector value={day}/>
      </div>
      <C2Search value="" focused={focused}/>
      <ProgressStrip day={day}/>
      <div>
        <div className="c2-label" style={{ marginBottom: 6 }}>Check-in status</div>
        <StatusSeg value={status}/>
      </div>
      <div>
        <div className="c2-label" style={{ marginBottom: 6 }}>Filters</div>
        <FilterGrid active={filters}/>
      </div>
      {chips && (
        <div className="c2-fchips">
          {chips.map((c, i) => <span key={i} className="chip">{c.dot && <i className={`dot ${c.dot}`}/>}{c.k && <span className="k">{c.k}:</span>}{c.label}<span className="x"><I.x/></span></span>)}
          <button className="clear-all">Clear</button>
        </div>
      )}
    </div>
  </FloatingPanel>
);

// ───────── Middle pane: results ─────────
const ResultsPane = ({ day = 'sat', order = C2_ORDER, selected, count, label }) => (
  <FloatingPanel variant="Results">
    <PanelTopbar variant="Results"
      crumbs={[{ label: 'Results', active: true }]}
      count={count != null ? count : order.length}
      right={<HeaderChips/>}
    />
    <div className="c2-rhead">
      <span className="t"><b>{count != null ? count : order.length}</b> {label || 'attendees'} · {DAY_LABEL[day]}</span>
      <span className="grow"/>
      <button className="sortbtn"><I.sort/> Recent</button>
    </div>
    <div className="panel-body">
      {order.map(k => <ResultRow key={k} p={C2[k]} day={day} selected={k === selected}/>)}
    </div>
  </FloatingPanel>
);

// ───────── Right pane: detail ─────────
const FACTS = {
  noah:   [['Email', 'noah.jansen@stagehands.co'], ['Phone', '+31 6 2210 4471'], ['Ticket', 'TK-3390'], ['Added by', 'D. Park · Jun 12']],
  emma:   [['Email', 'emma@devriesgroup.nl'], ['Phone', '+31 6 1184 9920'], ['Ticket', 'TK-4821'], ['Host', 'Mainstage VIP desk']],
  daan:   [['Email', 'daan.meijer@mainstage.co'], ['Phone', '+31 6 3390 1188'], ['Ticket', 'TK-2245'], ['Shift', 'Sat · 12:00–22:00']],
  sophie: [['Email', 'sophie@sophiebakker.art'], ['Phone', '—'], ['Ticket', 'TK-5107'], ['Set time', 'Sat · 20:30 Mainstage']],
  mei:    [['Email', 'mei.chen@kasailabs.com'], ['Phone', '+44 7700 900145'], ['Ticket', 'TK-7702'], ['Added by', 'D. Park · Jun 09']],
  lisa:   [['Email', 'l.vandijk@northwind.io'], ['Phone', '+31 6 5560 2231'], ['Ticket', 'TK-6680'], ['Added by', 'A. Reyes · Jun 11']],
  omar:   [['Email', 'omar.haddad@elfaro.es'], ['Phone', '+34 600 221 905'], ['Ticket', 'TK-1180'], ['Added by', 'A. Reyes · Jun 08']],
};
const Facts = ({ k }) => (
  <div className="c2-facts">
    {(FACTS[k] || []).map(([key, val]) => (
      <div className="f" key={key}><div className="k">{key}</div><div className={`v ${val === '—' ? 'muted' : ''}`}>{val === '—' ? '— Not provided' : val}</div></div>
    ))}
  </div>
);

const QuickActions = ({ items }) => (
  <div className="c2-quick">
    {(items || [['edit', 'Edit details'], ['brief', 'Send briefing'], ['cred', 'Reprint credential'], ['remark', 'Add remark']]).map(([ic, l]) => (
      <button key={l} className="c2-qbtn"><span className="ic">{ic === 'edit' ? <I.edit/> : ic === 'brief' ? <I.brief/> : ic === 'cred' ? <I.cred/> : <CI.remark/>}</span>{l}</button>
    ))}
  </div>
);

// the composed detail pane. `action` overrides the auto-chosen button.
const DetailPane = ({ pk, day = 'sat', action, warn, activity, showItemsVariant }) => {
  const p = C2[pk];
  const ds = dayStat(p, day);
  // auto action if not forced
  let act = action;
  if (!act) {
    if (p.warn === 'revoked') act = 'warn';
    else if (p.warn === 'briefing') act = 'warn';
    else if (ds && ds.t === 'na') act = 'disabled';
    else if (ds && ds.t === 'in') act = 'done';
    else act = 'ready';
  }
  const doneAt = ds && ds.t === 'in' ? ds.time : null;
  return (
    <FloatingPanel variant="DetailPane">
      <StatusHeader p={p} day={day}/>
      <div className="panel-body">
        <div className="c2-dbody">
          <div className="c2-sec">
            <div className="c2-sec-h">Check-in by day</div>
            <DayStrip p={p} sel={day}/>
          </div>
          {warn !== false && p.warn === 'revoked' && (
            <WarnBar tone="deny" title="Access revoked — do not admit"
              sub="Press credential revoked by D. Park on Jun 16 (reassigned). Escalate to a supervisor if disputed."
              actions={<><button className="btn sm danger">View revocation</button><button className="btn sm">Call supervisor</button></>}/>
          )}
          {warn !== false && p.warn === 'briefing' && (
            <WarnBar tone="warn" title="Safety briefing not confirmed"
              sub="Required before stage access on Sat 14 Jun. Send or mark as confirmed to enable check-in."
              actions={<><button className="btn sm">Send briefing</button><button className="btn sm ghost">Mark confirmed</button></>}/>
          )}
          {warn !== false && p.warn === 'dupe' && (
            <WarnBar tone="warn" title="Duplicate name on the list"
              sub="Another “Lisa van Dijk” is on Main Guestlist. Confirm company + ticket before checking in."
              actions={<button className="btn sm">Compare matches</button>}/>
          )}
          {ds && ds.t === 'in' && (
            <WarnBar tone="ok" title={`Checked in at ${ds.time} · ${ds.gate}`} sub={`By ${ds.by}. Undo available for 5 minutes.`}/>
          )}
          <div className="c2-sec">
            <div className="c2-sec-h">Items for {DAYS.find(d => d.key === day).short}<span className="ct">{p.items.filter(it => itemValid(it, day)).length}</span><span className="grow"/><span className="a">Manage</span></div>
            <AssignedItems p={p} day={day} variant={showItemsVariant}/>
            {p.items.some(it => !itemValid(it, day)) && (
              <>
                <div className="c2-fullevent-h"><span>Other dates</span><span className="ln"/></div>
                <div className="c2-items">
                  {p.items.filter(it => !itemValid(it, day)).map((it, i) => <C2ItemRow key={i} it={it} day={day}/>)}
                </div>
              </>
            )}
          </div>
          <div className="c2-sec">
            <div className="c2-sec-h">Details</div>
            <Facts k={pk}/>
          </div>
          <div className="c2-sec">
            <div className="c2-sec-h">Activity</div>
            <ActivityLog items={activity || [
              { type: 'updated', l: <><span className="who">Added to {p.list} by D. Park</span></>, time: 'Jun 12 · 09:40' },
            ]}/>
          </div>
          <div className="c2-sec">
            <div className="c2-sec-h">Quick actions</div>
            <QuickActions/>
          </div>
        </div>
      </div>
      <div className="c2-action-zone">
        {act === 'done' && <div className="c2-action-meta"><CI.clock/> In at {doneAt} · {ds && ds.gate} · by {ds && ds.by}<span className="grow"/></div>}
        <C2Action variant={act} day={day} at={doneAt}/>
      </div>
    </FloatingPanel>
  );
};

// ───────── Cover ─────────
const C2Cover = () => (
  <div className="att">
    <div className="cover" style={{ width: '100%', overflow: 'auto' }}>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--accent-soft-fg)', background: 'var(--accent-soft)', padding: '3px 10px', borderRadius: 999, fontWeight: 600, letterSpacing: '0.05em', marginBottom: 14 }}>ATTENDOOR · CHECK-IN · v2</div>
      <h2>Search-first check-in</h2>
      <p className="lead">A focused redesign: the camera is gone, search leads, and the event <b>day</b> drives everything — who's listed, their per-day check-in state, and which assigned items are valid. Three dense floating panes on the existing Attendoor shell.</p>
      <div className="summary">
        <b>What changed from v1.</b> Scanner/camera removed — a single auto-focused search bar is the entry point. A <b>day selector</b> (Fri 13 / Sat 14 / Sun 15 / All) sits with search and re-scopes the whole screen. The heavy stat cards are replaced by a slim <b>per-date progress strip</b> inside the search pane (chosen over header chips and “no stats” — see the comparison frame). The primary action is now the system <b>indigo</b>, not green, and warnings are slim left-accent bars instead of big tinted blocks. The right pane is denser and more useful: a per-day strip, date-scoped items, facts, remarks, activity and quick actions.
      </div>
      <div className="diag-row">
        <div className="diag">
          <div className="lbl">LAYOUT</div>
          <div className="ttl">Three working panes</div>
          <div className="stack">
            <div className="box sb">Nav</div>
            <div className="box q" style={{ flex: '0 0 80px' }}>Search<br/>+ filters</div>
            <div className="box q" style={{ flex: '0 0 80px' }}>Results</div>
            <div className="box d">Detail</div>
          </div>
        </div>
        <div className="diag">
          <div className="lbl">DATE-DRIVEN</div>
          <div className="ttl">Day scopes items</div>
          <div className="stack" style={{ gap: 6, flexWrap: 'wrap' }}>
            <span className="c2-scope-chip full"><i className="cd"/>Full event</span>
            <span className="c2-scope-chip today"><i className="cd"/>Sat 14 only</span>
            <span className="c2-scope-chip other"><i className="cd"/>Fri 13 only</span>
          </div>
        </div>
        <div className="diag">
          <div className="lbl">CALMER</div>
          <div className="ttl">Indigo action · slim warnings</div>
          <div className="stack" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
            <span className="c2-go" style={{ height: 32, fontSize: 12.5 }}><span className="ic"><CI.bolt/></span>Check in for Sat 14</span>
          </div>
        </div>
      </div>
    </div>
  </div>
);

// ───────── Desktop screens ─────────
const C2_D01_Empty = () => (
  <C2Shell variant="DesktopPreSearch"
    left={<SearchPane day="sat" focused/>}
    mid={<ResultsPane day="sat" label="on Sat 14 Jun list"/>}
    right={
      <FloatingPanel variant="DetailEmpty">
        <div className="panel-body" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="c2-presearch">
            <div className="ic"><I.search/></div>
            <div className="t">Search to begin</div>
            <div className="s">Find an attendee by name, email, company, ticket or credential. They open here with their items for the selected day and one tap to check in.</div>
            <div className="c2-kbds">
              <span className="row"><span className="kbd">/</span> search</span>
              <span className="row"><span className="kbd">↵</span> check in</span>
              <span className="row"><span className="kbd">esc</span> clear</span>
            </div>
          </div>
        </div>
        <div className="c2-action-zone"><C2Action variant="disabled" day="sat"/></div>
      </FloatingPanel>
    }
  />
);

const C2_D02_NotIn = () => (
  <C2Shell variant="DesktopNotCheckedIn"
    left={<SearchPane day="sat" focused={false} status="out"/>}
    mid={<ResultsPane day="sat" selected="noah" label="match + queue"/>}
    right={<DetailPane pk="noah" day="sat" activity={[
      { type: 'updated', l: <><span className="who">Added to Crew · Backstage by D. Park</span></>, time: 'Jun 12 · 09:40' },
      { type: 'issued', l: <><b>Crew pass</b> approved <span className="who">· awaiting issue</span></>, time: 'Jun 12 · 09:41' },
    ]}/>}
  />
);

const C2_D03_In = () => (
  <C2Shell variant="DesktopCheckedIn"
    left={<SearchPane day="sat" focused={false} status="in"/>}
    mid={<ResultsPane day="sat" selected="emma" label="match + queue"/>}
    right={<DetailPane pk="emma" day="sat" activity={[
      { type: 'checkin', l: <><b>Emma de Vries</b> <span className="who">checked in by Jules R.</span></>, time: 'Today · 14:02 · Gate A' },
      { type: 'issued', l: <><b>VIP credential</b> issued <span className="who">· #VIP-0421</span></>, time: 'Today · 14:02' },
      { type: 'remark', l: <><span className="who">Remark by Jules R.</span></>, time: 'Today · 13:58', quote: '“Plus-one arriving separately, hold table 4.”' },
    ]}/>}
  />
);

const C2_D04_OtherDate = () => (
  <C2Shell variant="DesktopCheckedInOtherDate"
    left={<SearchPane day="sat" focused={false}/>}
    mid={<ResultsPane day="sat" selected="mei" label="match + queue"/>}
    right={<DetailPane pk="mei" day="sat" activity={[
      { type: 'checkin', l: <><b>Mei Lin Chen</b> <span className="who">checked in by D. Park</span></>, time: 'Fri 13 · 18:05 · Gate C' },
      { type: 'updated', l: <><span className="who">Added to Sponsors by D. Park</span></>, time: 'Jun 09 · 16:10' },
    ]}/>}
  />
);

const C2_D05_Warning = () => (
  <C2Shell variant="DesktopMissingInfo"
    left={<SearchPane day="sat" focused={false} status="issues" filters={{ warn: 1 }} chips={[{ k: 'Warning', label: 'Missing info' }]}/>}
    mid={<ResultsPane day="sat" selected="sophie" order={['sophie', 'omar', 'lisa']} count={3} label="with warnings"/>}
    right={<DetailPane pk="sophie" day="sat"/>}
  />
);

const C2_D06_Revoked = () => (
  <C2Shell variant="DesktopRevoked"
    left={<SearchPane day="sat" focused={false} status="issues"/>}
    mid={<ResultsPane day="sat" selected="omar" order={['omar', 'sophie', 'lisa']} count={3} label="with warnings"/>}
    right={<DetailPane pk="omar" day="sat"/>}
  />
);

const C2_D07_MultiMatch = () => (
  <C2Shell variant="DesktopMultiMatch"
    left={<SearchPane day="sat" focused/>}
    mid={
      <FloatingPanel variant="Results">
        <PanelTopbar variant="Results" crumbs={[{ label: 'Results', active: true }]} count={2} right={<HeaderChips/>}/>
        <div className="c2-rhead"><span className="t" style={{ color: 'var(--c2-warn)' }}><b>2</b> match “Lisa van Dijk”</span><span className="grow"/><button className="sortbtn"><I.sort/> Recent</button></div>
        <div className="panel-body">
          <ResultRow p={C2.lisa} day="sat" selected/>
          <ResultRow p={C2.lisa2} day="sat"/>
        </div>
      </FloatingPanel>
    }
    right={<DetailPane pk="lisa" day="sat"/>}
  />
);

Object.assign(window, {
  C2Shell, SearchPane, ResultsPane, DetailPane, Facts, QuickActions, FACTS,
  C2Cover, C2_D01_Empty, C2_D02_NotIn, C2_D03_In, C2_D04_OtherDate, C2_D05_Warning, C2_D06_Revoked, C2_D07_MultiMatch,
});
