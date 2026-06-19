// checkin-v1-app.jsx
// Stateful orchestration: desktop two-pane + mobile. Reuses Sidebar/Topbar/rows/
// items from checkin-v1-components.jsx and data/helpers from checkin-v1-data.jsx.

const { useState, useMemo, useCallback, useEffect, useRef } = React;

const nowHM = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
const clone = (obj) => JSON.parse(JSON.stringify(obj));

// ───────── Detail: compact + collapsible attendee info ─────────
const Facts = ({ p, single }) => {
  const [more, setMore] = useState(false);
  return (
    <div className="c2-sec">
      <div className="c2-sec-h">Attendee info <span className="grow"/>
        <a className="a" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>Open attendee detail <Ic n="external" w={12}/></a>
      </div>
      <div className="c2-facts ck1-facts">
        <div className="f"><span className="k">Email</span><span className="v">{p.email}</span></div>
        <div className="f"><span className="k">Company</span><span className="v">{p.org}</span></div>
        <div className="f"><span className="k">Guestlist</span><span className="v">{p.list}</span></div>
        {!single && <div className="f"><span className="k">Dates</span><span className="v">{p.attending.map(k => DAY[k].short).join(', ')}</span></div>}
        {more && <>
          <div className="f"><span className="k">Phone</span><span className="v">{p.phone}</span></div>
          <div className="f"><span className="k">Access</span><span className="v">{p.access}</span></div>
          {p.related ? <div className="f"><span className="k">Related</span><span className="v">{p.related} attendee{p.related > 1 ? 's' : ''}</span></div> : null}
        </>}
      </div>
      <button className="ck1-showmore" onClick={() => setMore(m => !m)}>{more ? 'Show less' : 'Show more'}<span className={`chev ${more ? 'open' : ''}`}><Ic n="chev-down" w={11}/></span></button>
    </div>
  );
};

// ───────── Detail: warnings for the active date ─────────
const Warnings = ({ p, day, single, onOverride }) => {
  const out = [];
  const scoped = inScope(p, day, single);
  const ci = checkinRec(p, day, single);
  if (p.approval === 'declined') {
    out.push(<WarnBar key="dec" tone="deny" title="Access revoked" sub="This attendee's accreditation was declined. Do not issue items or check in." />);
  }
  if (!single && !scoped && p.approval !== 'declined') {
    out.push(<WarnBar key="scope" tone="warn" title={`Not attending ${DAY[day].tag}`}
      sub={`Assigned to ${p.attending.map(k => DAY[k].tag).join(' & ')} only. Check-in is blocked — use override below.`} />);
  }
  if (p.approval === 'pending' && scoped) {
    out.push(<WarnBar key="pend" tone="warn" title="Approval pending"
      sub="This attendee is not yet approved. Check-in is allowed and their pending status is recorded." />);
  }
  const pendItem = scopedItems(p, day, single).find(it => it.block === 'pending');
  if (pendItem) {
    out.push(<WarnBar key="pi" tone="warn" title={`${pendItem.name} pending approval`} sub="Awaiting clearance — locked until approved." />);
  }
  return out.length ? <div className="c2-sec" style={{ gap: 7 }}>{out}</div> : null;
};

// ───────── Detail: items ─────────
const ItemsSection = ({ pk, p, day, single, pending, onSetPending, onIssue, onUndo, onIssueAll }) => {
  const items = scopedItems(p, day, single);
  const otherCount = single ? 0 : p.items.length - items.length;
  const issuable = items.filter(it => !it.block && it.issued < it.assigned).length;
  return (
    <div className="c2-sec">
      <div className="c2-sec-h">Items to issue
        <span className="grow"/>
        <span className="ct">{items.filter(it => it.issued >= it.assigned && !it.block).length}/{items.filter(it => !it.block).length}</span>
      </div>
      {items.length === 0
        ? <div className="empty" style={{ background: 'var(--panel-bg-2)' }}><div className="ic-wrap"><Ic n="items"/></div><div className="ttl">No items for {single ? 'this event' : DAY[day].tag}</div><div className="sub">Nothing to collect at the door.</div></div>
        : (
          <div className="c2-items">
            {items.map(it => (
              <ItemRow key={it.id} it={it} day={day} single={single}
                pending={pending[it.id] || (it.assigned - it.issued) || 1}
                onSetPending={(id, q) => onSetPending(pk, id, q)}
                onIssue={(id, q) => onIssue(pk, id, q)}
                onUndo={(id) => onUndo(pk, id)} />
            ))}
            <div className="c2-item-foot">
              <button className="c2-add-extra"><Ic n="plus" w={12}/> Add extra item</button>
              <span className="grow"/>
              {issuable > 0 && <button className="c2-issue-btn" onClick={() => onIssueAll(pk)}>Issue all available ({issuable})</button>}
            </div>
          </div>
        )}
      {otherCount > 0 && (
        <div className="c2-fullevent-h"><span className="ln"/>{otherCount} item{otherCount > 1 ? 's' : ''} for other dates<span className="ln"/></div>
      )}
    </div>
  );
};

// ───────── Detail: per-day attending strip (multi) ─────────
const DayStrip = ({ p, day }) => (
  <div className="c2-daystrip" style={{ flexWrap: 'wrap' }}>
    {DAYS.map(d => {
      const attending = p.attending.includes(d.key);
      const ci = p.checkin[d.key];
      const cls = ci ? 'in' : !attending ? 'out' : '';
      return (
        <div key={d.key} className={`c2-dchip ${cls} ${d.key === day ? 'sel' : ''}`}>
          <span className="dl">{d.tag}</span>
          <span className="st">{ci ? <><span className="tick"><Ic n="check" w={7}/></span>{ci.time}</> : attending ? 'Not in' : '—'}</span>
        </div>
      );
    })}
  </div>
);

// ───────── Detail: action zone (full-width, sticky bottom — like mobile) ─────────
const ActionZone = ({ p, day, single, onCheckIn, onUndo }) => {
  const ci = checkinRec(p, day, single);
  const blocker = checkBlocker(p, day, single);
  const dl = single ? '' : ` for ${DAY[day].tag}`;
  if (ci) {
    return (
      <div className="c2-action-zone ck1-action">
        <div className="ck1-statusbar in">
          <span className="d"><Ic n="check" w={12}/></span>
          <span className="lab">Checked in at <b>{ci.time}</b></span>
          <span className="sub">{ci.gate}</span>
          <span className="grow"/>
          <button className="ck1-undo-sm" onClick={() => onUndo(p._pk)}><Ic n="back" w={12}/> Undo</button>
        </div>
      </div>
    );
  }
  if (blocker === 'declined') {
    return (
      <div className="c2-action-zone ck1-action">
        <div className="ck1-statusbar deny">
          <span className="d"><Ic n="x" w={12}/></span>
          <span className="lab">Access revoked</span>
          <span className="sub">Cannot check in</span>
        </div>
      </div>
    );
  }
  if (blocker === 'scope') {
    return (
      <div className="c2-action-zone ck1-action">
        <button className="ck1-go override" onClick={() => onCheckIn(p._pk, { override: true })}><Ic n="settings" w={13}/> Override check-in{dl}</button>
      </div>
    );
  }
  if (blocker === 'pending') {
    return (
      <div className="c2-action-zone ck1-action">
        <button className="ck1-go warn" onClick={() => onCheckIn(p._pk, {})}><Ic n="warn" w={13}/> Check in{dl}</button>
      </div>
    );
  }
  return (
    <div className="c2-action-zone ck1-action">
      <button className="ck1-go" onClick={() => onCheckIn(p._pk, {})}><Ic n="checkin" w={14}/> Check in{dl} <span className="kbd">↵</span></button>
    </div>
  );
};

// ───────── Compact one-line operational summary ─────────
const SummaryLine = ({ p, day, single }) => {
  const ci = checkinRec(p, day, single);
  const scoped = inScope(p, day, single);
  const { issued, total } = issueProgress(p, day, single);
  let state, tone = 'muted';
  if (p.approval === 'declined') { state = 'Access revoked'; tone = 'deny'; }
  else if (!single && !scoped) { state = `Not attending ${DAY[day].tag}`; tone = 'warn'; }
  else if (ci) { state = `Checked in ${ci.time}`; tone = 'in'; }
  else if (p.approval === 'pending') { state = 'Pending approval'; tone = 'warn'; }
  else state = 'Not checked in';
  const notes = (p.notes || []).length, rel = (p.related || []).length;
  const rest = [`${issued}/${total} issued`];
  if (notes) rest.push(`${notes} remark${notes > 1 ? 's' : ''}`);
  if (rel) rest.push(`${rel} related`);
  return (
    <div className="ck1-summary">
      <span className={`s ${tone}`}>{state}</span>
      <span className="sep">·</span>{rest.join(' · ')}
    </div>
  );
};

// ───────── Right pane (detail / empty) ─────────
const DetailPane = ({ pk, p, people, day, single, pending, actions, nextPk, onSelect }) => {
  if (!p) {
    return (
      <section className="panel">
        <div className="panel-body" style={{ display: 'flex' }}>
          <div className="c3-empty-ws">
            <div className="ic"><Ic n="members" w={26}/></div>
            <div className="t">Select an attendee</div>
            <div className="s">Search or scan an attendee from the queue to start check-in{single ? '' : ` for ${DAY[day].tag}`}.</div>
            <div className="hints">
              <span className="h"><span className="kbd">/</span> search</span>
              <span className="h"><span className="kbd">↵</span> open</span>
            </div>
            {nextPk && <div className="c3-next"><div className="nh">Next in queue</div><ResultRow pk={nextPk} p={PEOPLE_LIVE(nextPk)} day={day} single={single} onSelect={onSelect}/></div>}
          </div>
        </div>
      </section>
    );
  }
  const scoped = inScope(p, day, single);
  return (
    <section className="panel">
      <div className="c2-dhead">
        <div className="info">
          <div className="nm">{p.name}</div>
          <div className="ck1-idrow"><span className="id">{p.id}</span><span className="ck1-listbadge">{p.list}</span></div>
          <SummaryLine p={p} day={day} single={single}/>
        </div>
        <div className="acts">
          <button className="icon-btn bordered" title="Open profile"><Ic n="external" w={13}/></button>
          <button className="icon-btn bordered" title="More"><Ic n="dots" w={13}/></button>
        </div>
      </div>
      <div className="c2-dbody">
        {!single && <DayStrip p={p} day={day}/>}
        <Warnings p={p} day={day} single={single}/>
        <ItemsSection pk={pk} p={p} day={day} single={single} pending={pending}
          onSetPending={actions.setPending} onIssue={actions.issue} onUndo={actions.undoItem} onIssueAll={actions.issueAll}/>
        <Facts p={p} single={single}/>
        <RelatedBlock related={p.related} people={people} day={day} single={single} onSelect={onSelect}/>
        <NotesBlock notes={p.notes} onAdd={(t) => actions.addNote(pk, t)} onEdit={(i, t) => actions.editNote(pk, i, t)}/>
      </div>
      <ActionZone p={{ ...p, _pk: pk }} day={day} single={single} onCheckIn={actions.checkIn} onUndo={actions.undoCheckIn}/>
    </section>
  );
};

let _LIVE = null;
const PEOPLE_LIVE = (pk) => _LIVE ? _LIVE[pk] : PEOPLE[pk];

// ───────── Mobile ─────────
const MobileShell = ({ people, day, single, view, selectedId, query, actions, pending, stats, filtered }) => {
  const p = selectedId ? people[selectedId] : null;
  if (view === 'detail' && p) {
    const ci = checkinRec(p, day, single);
    const scoped = inScope(p, day, single);
    return (
      <div className="m-shell m-detail">
        <div className="m-topbar">
          <button className="back" onClick={actions.backToList}><Ic n="arrow-left" w={16}/></button>
          <span className="ttl">{p.name}</span>
          <button className="back"><Ic n="dots" w={16}/></button>
        </div>
        <div className="m-scroll">
          <div className="c2-dhead" style={{ padding: '14px 14px 12px' }}>
            <div className="info">
              <div className="nm" style={{ fontSize: 16 }}>{p.name}</div>
              <div className="ck1-idrow"><span className="id">{p.id}</span><span className="ck1-listbadge">{p.list}</span></div>
              <SummaryLine p={p} day={day} single={single}/>
            </div>
          </div>
          <div className="c2-dbody" style={{ padding: '14px' }}>
            <Warnings p={p} day={day} single={single}/>
            <ItemsSection pk={selectedId} p={p} day={day} single={single} pending={pending}
              onSetPending={actions.setPending} onIssue={actions.issue} onUndo={actions.undoItem} onIssueAll={actions.issueAll}/>
            <Facts p={p} single={single}/>
            <RelatedBlock related={p.related} people={people} day={day} single={single} onSelect={actions.selectMobile}/>
            <NotesBlock notes={p.notes} onAdd={(t) => actions.addNote(selectedId, t)} onEdit={(i, t) => actions.editNote(selectedId, i, t)}/>
          </div>
        </div>
        <ActionZone p={{ ...p, _pk: selectedId }} day={day} single={single} onCheckIn={actions.checkIn} onUndo={actions.undoCheckIn}/>
      </div>
    );
  }
  return (
    <div className="m-shell">
      <div className="m-topbar">
        <span className="ttl">Check-in</span>
        <span className="meta">{single ? '' : DAY[day].tag}</span>
      </div>
      {!single && (
        <div className="m-datebar">
          {DAYS.map(d => <button key={d.key} className={`ck-datechip ${d.key === day ? 'active' : ''}`} onClick={() => actions.setDay(d.key)}>{d.short}</button>)}
        </div>
      )}
      <div className="m-search"><SearchBar value={query} onChange={actions.setQuery}/></div>
      <div className="c2-m-prog">
        <div className="meter"><div className="fill" style={{ width: `${stats.total ? (stats.in / stats.total) * 100 : 0}%` }}/></div>
        <b>{stats.in}</b>/{stats.total} in{stats.issues ? ` · ${stats.issues} issues` : ''}
      </div>
      <div className="m-scroll">
        {filtered.map(pk => <ResultRow key={pk} pk={pk} p={people[pk]} day={day} single={single} onSelect={actions.selectMobile}/>)}
        {filtered.length === 0 && <div className="empty" style={{ margin: 16 }}><div className="ic-wrap"><Ic n="attendees"/></div><div className="ttl">No matches</div></div>}
      </div>
    </div>
  );
};

// ───────── Root App ─────────
const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "eventType": "multi",
  "device": "desktop"
}/*EDITMODE-END*/;

function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const single = t.eventType === 'single';
  const mobile = t.device === 'mobile';

  const [people, setPeople] = useState(() => {
    const c = clone(PEOPLE);
    Object.keys(c).forEach(k => { c[k]._pk = k; });
    return c;
  });
  _LIVE = people;
  const [day, setDay] = useState('sat');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [scopeFilter, setScopeFilter] = useState('all');
  const [selectedId, setSelectedId] = useState('kofi');
  const [mobileView, setMobileView] = useState('list');
  const [pendingMap, setPendingMap] = useState({}); // { pk: { itemId: qty } }
  const [searchFocused, setSearchFocused] = useState(false);
  const searchRef = useRef(null);
  const [activity, setActivity] = useState(() => ([
    { time: '08:24', type: 'issue', text: 'Daan Meijer · 1× Meal voucher' },
    { time: '08:10', type: 'checkin', text: 'Daan Meijer checked in' },
    { time: '07:42', type: 'checkin', text: 'Priya Nair checked in' },
  ]));
  const [recentOpen, setRecentOpen] = useState(false);
  const logAct = useCallback((type, text) => setActivity(a => [{ time: nowHM(), type, text }, ...a]), []);

  // ── filtering ──
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ORDER.filter(pk => {
      const p = people[pk];
      if (q) {
        const hay = `${p.name} ${p.id} ${p.email} ${p.org} ${p.list} ${p.role}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      const scoped = inScope(p, day, single);
      const ci = isCheckedIn(p, day, single);
      // scope filter (multi only)
      if (!single) {
        if (scopeFilter === 'in' && !scoped) return false;
        if (scopeFilter === 'out' && scoped) return false;
      }
      // status filter
      if (statusFilter === 'in' && !ci) return false;
      if (statusFilter === 'out' && (ci || !scoped)) return false;
      if (statusFilter === 'issues') {
        const hasIssue = p.approval !== 'approved' || p.items.some(it => itemValid(it, day, single) && (it.block === 'revoked' || it.block === 'pending'));
        if (!hasIssue) return false;
      }
      return true;
    });
  }, [people, day, query, statusFilter, scopeFilter, single]);

  const stats = useMemo(() => dayStats(people, day, single), [people, day, single]);
  const counts = useMemo(() => {
    const scope = ORDER.map(pk => people[pk]).filter(p => single || inScope(p, day, single));
    const inN = scope.filter(p => isCheckedIn(p, day, single)).length;
    const issues = scope.filter(p => p.approval !== 'approved' || p.items.some(it => itemValid(it, day, single) && (it.block === 'revoked' || it.block === 'pending'))).length;
    return { all: ORDER.length, in: inN, out: scope.length - inN, issues };
  }, [people, day, single]);

  const scopeCounts = useMemo(() => {
    const inN = ORDER.filter(pk => inScope(people[pk], day, single)).length;
    return { all: ORDER.length, in: inN, out: ORDER.length - inN };
  }, [people, day, single]);

  // ── actions ──
  const mutate = useCallback((pk, fn) => {
    setPeople(prev => { const c = clone(prev); fn(c[pk]); return c; });
  }, []);

  const actions = useMemo(() => ({
    selectAttendee: (pk) => setSelectedId(pk),
    selectMobile: (pk) => { setSelectedId(pk); setMobileView('detail'); },
    backToList: () => setMobileView('list'),
    setDay, setQuery,
    checkIn: (pk, opts = {}) => mutate(pk, p => {
      const d = single ? SINGLE_DAY : day;
      const pend = p.approval === 'pending';
      p.checkin[d] = { time: nowHM(), gate: 'Gate A', by: opts.override ? 'Jules R. (override)' : 'Jules R.', pending: pend };
      logAct('checkin', `${p.name} checked in${opts.override ? ' (override)' : pend ? ' (pending)' : ''}`);
    }),
    undoCheckIn: (pk) => mutate(pk, p => { delete p.checkin[single ? SINGLE_DAY : day]; logAct('undo', `${p.name} check-in undone`); }),
    issue: (pk, id, qty) => mutate(pk, p => { const it = p.items.find(i => i.id === id); if (it && !it.block) { it.issued = Math.min(it.assigned, it.issued + qty); it.at = nowHM(); logAct('issue', `${p.name} · ${qty}× ${it.name}`); } }),
    undoItem: (pk, id) => mutate(pk, p => { const it = p.items.find(i => i.id === id); if (it) { it.issued = 0; it.at = null; logAct('undoissue', `${p.name} · ${it.name} undone`); } }),
    issueAll: (pk) => mutate(pk, p => { let n = 0; p.items.forEach(it => { if (!it.block && itemValid(it, day, single) && it.issued < it.assigned) { it.issued = it.assigned; it.at = nowHM(); n++; } }); logAct('issue', `${p.name} · issued all available (${n})`); }),
    addNote: (pk, text) => mutate(pk, p => { if (!p.notes) p.notes = []; p.notes.unshift({ by: 'Jules R.', time: nowHM(), text }); logAct('note', `${p.name} · note added`); }),
    editNote: (pk, idx, text) => mutate(pk, p => { if (p.notes && p.notes[idx]) { p.notes[idx] = { ...p.notes[idx], text }; logAct('note', `${p.name} · note edited`); } }),
    setPending: (pk, id, qty) => setPendingMap(m => ({ ...m, [id]: qty })),
  }), [day, single, mutate, logAct]);

  // keyboard: "/" focuses search, Enter checks in selected
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === '/' && document.activeElement.tagName !== 'INPUT') { e.preventDefault(); searchRef.current && searchRef.current.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const selected = selectedId ? people[selectedId] : null;
  const nextPk = filtered.find(pk => !isCheckedIn(people[pk], day, single) && inScope(people[pk], day, single)) || filtered[0];

  // ── Tweaks panel ──
  const panel = (
    <TweaksPanel>
      <TweakSection label="Event"/>
      <TweakRadio label="Date model" value={t.eventType} options={[{ value: 'single', label: 'Single-date' }, { value: 'multi', label: 'Multi-date' }]} onChange={v => setTweak('eventType', v)}/>
      <TweakSection label="Preview"/>
      <TweakRadio label="Device" value={t.device} options={[{ value: 'desktop', label: 'Desktop' }, { value: 'mobile', label: 'Mobile' }]} onChange={v => setTweak('device', v)}/>
    </TweaksPanel>
  );

  if (mobile) {
    return (
      <div className="att ck1-root">
        <div className="ck1-mobile-stage">
          <div className="ck1-phone">
            <MobileShell people={people} day={single ? SINGLE_DAY : day} single={single} view={mobileView}
              selectedId={selectedId} query={query} actions={actions} pending={pendingMap} stats={stats} filtered={filtered}/>
          </div>
        </div>
        {panel}
      </div>
    );
  }

  return (
    <div className="att ck1-root">
      <div className="shell">
        <Sidebar/>
        <div className="c3-main">
          {/* LEFT — queue */}
          <section className="panel">
            <Topbar right={<button className="icon-btn" title="More"><Ic n="dots" w={13}/></button>}/>
            <div className="c3-head">
              {!single && <DaySelector value={day} onChange={setDay}/>}
              <ProgLine stats={stats} dayLabel={single ? '' : DAY[day].tag}/>
              <SearchBar value={query} onChange={setQuery} focused={searchFocused} inputRef={searchRef}
                onFocus={() => setSearchFocused(true)} onBlur={() => setSearchFocused(false)}/>
              <StatusSeg value={statusFilter} onChange={setStatusFilter} counts={counts}/>
            </div>
            <div className="c3-qhead">
              <span className="t"><b>{filtered.length}</b> {single ? 'attendees' : `· ${DAY[day].tag}`}</span>
              <span className="grow"/>
              {!single && <ScopeChipMenu value={scopeFilter} onChange={setScopeFilter} counts={scopeCounts} dayTag={DAY[day].tag}/>}
              <button className="c3-sortbtn"><Ic n="arrows-vert" w={12}/> Recent</button>
            </div>
            <div className="panel-body">
              {filtered.map(pk => <ResultRow key={pk} pk={pk} p={people[pk]} day={day} single={single} selected={pk === selectedId} onSelect={actions.selectAttendee}/>)}
              {filtered.length === 0 && <div className="empty" style={{ margin: 16 }}><div className="ic-wrap"><Ic n="attendees"/></div><div className="ttl">No matches</div><div className="sub">Adjust filters or search a different term.</div></div>}
            </div>
            <RecentActivity items={activity} open={recentOpen} onToggle={() => setRecentOpen(o => !o)}/>
          </section>
          {/* RIGHT — workspace */}
          <DetailPane pk={selectedId} p={selected} people={people} day={day} single={single} pending={pendingMap} actions={actions} nextPk={nextPk} onSelect={actions.selectAttendee}/>
        </div>
      </div>
      {panel}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App/>);
