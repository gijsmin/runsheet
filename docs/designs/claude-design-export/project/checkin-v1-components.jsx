// checkin-v1-components.jsx
// Presentational + small interactive leaf components for the Check-in prototype.
// Built on the existing .sb / .c2-* / .c3-* / .ck-* class vocabulary.

const { useState: useS, useRef: useR, useEffect: useE } = React;

// dismiss-on-outside-click helper
const useDismiss = (open, close) => {
  const ref = useR(null);
  useE(() => {
    if (!open) return;
    const fn = (e) => { if (ref.current && !ref.current.contains(e.target)) close(); };
    document.addEventListener('mousedown', fn);
    return () => document.removeEventListener('mousedown', fn);
  }, [open]);
  return ref;
};

// ───────── App sidebar (Runsheet shell) ─────────
const Sidebar = ({ collapsed }) => (
  <aside className={`sb ${collapsed ? 'collapsed' : ''}`}>
    <div className="sb-event" title="Northside Summer Festival">
      <span className="ws-mark">N</span>
      <span className="sb-event-name">Northside Summer Festival</span>
      <span className="sb-event-chev"><Ic n="chev-down" w={14}/></span>
    </div>
    <div className="sb-section">
      <div className="sb-section-h">Event</div>
      <div className="sb-link"><span className="ic"><Ic n="activity"/></span><span className="label">Dashboard</span></div>
      <div className="sb-link"><span className="ic"><Ic n="briefings"/></span><span className="label">Briefings</span><span className="badge">4</span></div>
    </div>
    <div className="sb-section">
      <div className="sb-section-h">Access</div>
      <div className="sb-link"><span className="ic"><Ic n="members"/></span><span className="label">Attendees</span><span className="badge">328</span><span className="chev"><Ic n="chev"/></span></div>
      <div className="sb-link"><span className="ic"><Ic n="items"/></span><span className="label">Credentials</span></div>
      <div className="sb-link"><span className="ic"><Ic n="car"/></span><span className="label">Parking</span></div>
      <div className="sb-link"><span className="ic"><Ic n="meal"/></span><span className="label">Meal vouchers</span></div>
    </div>
    <div className="sb-section">
      <div className="sb-section-h">Operations</div>
      <div className="sb-link active"><span className="ic"><Ic n="checkin"/></span><span className="label">Check-in</span></div>
      <div className="sb-link"><span className="ic"><Ic n="activity"/></span><span className="label">Activity log</span></div>
      <div className="sb-link"><span className="ic"><Ic n="settings"/></span><span className="label">Settings</span><span className="chev"><Ic n="chev"/></span></div>
    </div>
    <div className="sb-spacer"/>
    <div className="sb-foot"><span className="av">JR</span><span className="nm">Jules R.</span></div>
  </aside>
);

// ───────── Panel topbar (breadcrumb + actions) ─────────
const Topbar = ({ right }) => (
  <div className="ptop">
    <div className="crumbs">
      <span className="crumb">Northside Summer Festival</span>
      <span className="crumb-sep"><Ic n="chev" w={12}/></span>
      <span className="crumb active">Check-in</span>
    </div>
    <div className="grow"/>
    {right}
  </div>
);

// ───────── Day selector (single active operative date) ─────────
const DaySelector = ({ value, onChange }) => (
  <div className="c2-days ck1-days" role="tablist" aria-label="Active check-in date">
    {DAYS.map(d => (
      <button key={d.key} className={`c2-day ${d.key === value ? 'on' : ''} ${d.kind === 'build' ? 'build' : ''}`}
        role="tab" aria-selected={d.key === value} onClick={() => onChange(d.key)}>
        <span className="dow">{d.tag}</span>
        <span className="dnum">{d.short}</span>
      </button>
    ))}
  </div>
);

// ───────── Progress line ─────────
const ProgLine = ({ stats, dayLabel }) => {
  const pct = stats.total ? Math.round((stats.in / stats.total) * 100) : 0;
  return (
    <div className="c3-progline">
      <div className="r">
        <b>{stats.in}</b> / {stats.total} checked in
        <span className="grow"/>
        {stats.issues > 0 && <span className="iss"><b>{stats.issues}</b> issues</span>}
      </div>
      <div className="meter"><div className="f" style={{ width: `${pct}%` }}/></div>
    </div>
  );
};

// ───────── Search bar ─────────
const SearchBar = ({ value, onChange, focused, onFocus, onBlur, inputRef }) => (
  <div className={`c2-search ${focused ? 'focused' : ''}`}>
    <span className="ic-l"><svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.4"/><path d="m10.6 10.6 3 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg></span>
    <input ref={inputRef} value={value} placeholder="Search name, email, company, attendee ID…"
      onChange={e => onChange(e.target.value)} onFocus={onFocus} onBlur={onBlur}/>
    {value
      ? <button className="ic-r ck1-clear" onClick={() => onChange('')} title="Clear"><Ic n="x" w={13}/></button>
      : <span className="ic-r"><span className="kbd">/</span></span>}
  </div>
);

// ───────── Status segmented filter ─────────
const StatusSeg = ({ value, onChange, counts }) => {
  const opts = [
    ['all', 'All', counts.all, null],
    ['out', 'Not in', counts.out, '#F2C94C'],
    ['in', 'Checked in', counts.in, 'var(--accent-primary)'],
    ['issues', 'Issues', counts.issues, '#EB5757'],
  ];
  return (
    <div className="c2-seg">
      {opts.map(([k, l, ct, dot]) => (
        <button key={k} className={`s ${k === value ? 'on' : ''}`} onClick={() => onChange(k)}>
          {dot && <i className="dt" style={{ background: dot }}/>}{l}<span className="ct">{ct}</span>
        </button>
      ))}
    </div>
  );
};

// ───────── "Showing" filter — compact chip + popover (multi-date only) ─────────
const ScopeChipMenu = ({ value, onChange, counts, dayTag }) => {
  const [open, setOpen] = useS(false);
  const ref = useDismiss(open, () => setOpen(false));
  const label = { all: 'Everyone', in: `Attending ${dayTag}`, out: `Not attending ${dayTag}` };
  const opts = [['all', 'Everyone', counts.all], ['in', `Attending ${dayTag}`, counts.in], ['out', `Not attending ${dayTag}`, counts.out]];
  return (
    <div className="ck1-scopewrap" ref={ref}>
      <button className={`ck1-scopechip ${value !== 'all' ? 'on' : ''}`} onClick={() => setOpen(o => !o)}>
        <span className="k">Showing</span>{label[value]}<span className="ch"><Ic n="chev-down" w={11}/></span>
      </button>
      {open && (
        <div className="pop ck1-scopepop">
          {opts.map(([k, l, ct]) => (
            <div key={k} className={`pop-item ${k === value ? 'on' : ''}`} onClick={() => { onChange(k); setOpen(false); }}>
              <span className="pchk">{k === value && <Ic n="check" w={11}/>}</span><span>{l}</span><span className="ct">{ct}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ───────── Result row ─────────
const ResultRow = ({ pk, p, day, single, selected, onSelect }) => {
  const scoped = inScope(p, day, single);
  const ci = checkinRec(p, day, single);
  const denied = p.approval === 'declined';
  const { issued, total, hasIssue } = issueProgress(p, day, single);
  const cls = ['c2-row'];
  if (selected) cls.push('selected');
  if (!scoped || denied) cls.push('dimmed');
  return (
    <div className={cls.join(' ')} onClick={() => onSelect(pk)}>
      <div className="b">
        <div className="l1">
          <span className="nm">{p.name}</span>
          <span className="typ">{p.id}</span>
          {p.dupe && <span className="c2-tag req" style={{ textTransform: 'none', fontWeight: 600 }}>{p.dupe} matches</span>}
        </div>
        <div className="l2">
          <span className="sec">{p.list}</span>
          <span className="sep">·</span>
          <span className="sec">{p.approval === 'pending' ? 'Pending' : p.approval === 'declined' ? 'Declined' : 'Approved'}</span>
          {p.notes && p.notes.length > 0 && (
            <span className="ck1-noteflag" title={`${p.notes.length} remark${p.notes.length > 1 ? 's' : ''}`}>
              <Ic n="briefings" w={11}/>{p.notes.length}
            </span>
          )}
        </div>
      </div>
      <div className="end">
        {!scoped
          ? <span className="ck1-offscope">Not attending {DAY[day].tag}</span>
          : denied
          ? <span className="warnflag deny"><Ic n="warn" w={12}/> Revoked</span>
          : ci
          ? <span className="in-stamp" style={{ fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--accent-soft-fg)', fontWeight: 600 }}><span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent-primary)' }}/>In {ci.time}</span>
          : p.approval === 'pending'
          ? <span className="sbadge pending" style={{ fontSize: 10.5 }}>Pending</span>
          : <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Not checked in</span>}
        {scoped && !denied && total > 0 && (
          <span className={`c2-items-ind ${hasIssue ? 'miss' : ''}`}>
            <span className="bar"><span className="f" style={{ width: `${total ? (issued / total) * 100 : 0}%` }}/></span>
            {issued}/{total} items
          </span>
        )}
      </div>
    </div>
  );
};

// ───────── Warning bar ─────────
const WarnBar = ({ tone = 'warn', icon, title, sub, actions }) => (
  <div className={`c2-warnbar ${tone}`}>
    <span className="wic"><Ic n={icon || (tone === 'deny' ? 'x' : tone === 'ok' ? 'check' : tone === 'info' ? 'info' : 'warn')} w={16}/></span>
    <div className="wb">
      <div className="wt">{title}</div>
      {sub && <div className="ws">{sub}</div>}
      {actions && <div className="wa">{actions}</div>}
    </div>
  </div>
);

// ───────── Scope chip for an item ─────────
const ScopeChip = ({ it, day, single }) => {
  if (single) return null;
  if (it.scope === 'full') return <span className="c2-scope-chip full"><i className="cd"/>Event-level</span>;
  if (it.scope === day) return <span className="c2-scope-chip today"><i className="cd"/>{DAY[it.scope].tag} only</span>;
  return <span className="c2-scope-chip other"><i className="cd"/>{DAY[it.scope].tag} only</span>;
};

// ───────── Item row (issue / undo / quantity) ─────────
const ItemRow = ({ it, day, single, pending, onSetPending, onIssue, onUndo }) => {
  const st = itemState(it);
  const valid = itemValid(it, day, single);
  const cls = ['c2-item'];
  if (st === 'issued') cls.push('issued');
  if (st === 'revoked') cls.push('revoked');
  if (!valid) cls.push('unavail');
  const remaining = it.assigned - it.issued;
  const multi = it.assigned > 1;
  return (
    <div className={cls.join(' ')}>
      <span className="ic"><Ic n={ITEM_IC[it.icon] ? ITEM_IC[it.icon].replace('ic-', '') : 'items'} w={15}/></span>
      <div className="info">
        <div className="top">
          <span className="nm">{multi ? `${it.assigned}× ` : ''}{it.name}</span>
          {it.ret && <span className="c2-tag ret">Return</span>}
        </div>
        <div className="meta">
          <ScopeChip it={it} day={day} single={single}/>
          {st === 'issued' && it.code && <span className="id">#{it.code}</span>}
          {st === 'issued' && <span style={{ fontSize: 10.5, color: 'var(--c2-issued)', fontWeight: 600 }}>{multi ? `${it.issued} of ${it.assigned} issued` : 'Issued'}{it.at ? ` · ${it.at}` : ''}</span>}
          {st === 'partial' && <span style={{ fontSize: 10.5, color: 'var(--c2-warn)', fontWeight: 600 }}>{it.issued} of {it.assigned} issued{it.at ? ` · ${it.at}` : ''}</span>}
          {st === 'revoked' && <span style={{ fontSize: 10.5, color: 'var(--c2-deny)', fontWeight: 600 }}>Revoked</span>}
          {st === 'pending' && <span style={{ fontSize: 10.5, color: 'var(--c2-warn)', fontWeight: 600 }}>Pending approval</span>}
        </div>
      </div>
      <div className="ctrl">
        {st === 'revoked' ? <span className="sbadge revoked">Blocked</span>
          : st === 'pending' ? <span className="sbadge pending">Locked</span>
          : st === 'issued' ? <button className="c2-undo ck1-mini-undo" onClick={() => onUndo(it.id)}><Ic n="back" w={12}/> Undo</button>
          : multi ? (
            <>
              <div className="ck-stepper">
                <button className="st" onClick={() => onSetPending(it.id, Math.max(1, pending - 1))}><Ic n="x" w={11}/></button>
                <span className="qv">{pending}</span>
                <button className="st" onClick={() => onSetPending(it.id, Math.min(remaining, pending + 1))}><Ic n="plus" w={11}/></button>
              </div>
              <button className="c2-issue-btn" onClick={() => onIssue(it.id, pending)}>Issue {pending}</button>
              {st === 'partial' && <button className="c2-undo ck1-mini-undo" onClick={() => onUndo(it.id)} title="Undo issued"><Ic n="back" w={12}/></button>}
            </>
          ) : <button className="c2-issue-btn" onClick={() => onIssue(it.id, 1)}>Issue</button>}
      </div>
    </div>
  );
};

// ───────── Recent activity (compact, collapsible) ─────────
const ACT_IC = { checkin: 'checkin', undo: 'back', issue: 'items', undoissue: 'back', flag: 'warn', note: 'briefings' };
const RecentActivity = ({ items = [], open, onToggle }) => (
  <div className="ck1-recent">
    <button className="ck1-recent-h" onClick={onToggle}>
      <Ic n="activity" w={12}/><span className="t">Recent activity</span>
      <span className="grow"/>
      {items[0] && !open && <span className="peek">{items[0].time} · {items[0].text}</span>}
      <span className={`chev ${open ? 'open' : ''}`}><Ic n="chev-down" w={12}/></span>
    </button>
    {open && (
      <div className="ck1-recent-body">
        {items.length === 0 && <div className="ck1-recent-empty">Nothing yet today.</div>}
        {items.slice(0, 6).map((a, i) => (
          <div key={i} className="ck1-act">
            <span className={`d ${a.type}`}><Ic n={ACT_IC[a.type] || 'activity'} w={11}/></span>
            <span className="tm">{a.time}</span>
            <span className="tx">{a.text}</span>
          </div>
        ))}
      </div>
    )}
  </div>
);

// ───────── Notes feed (multi-author, add + quick-edit) ─────────
const NoteRow = ({ n, onEdit }) => {
  const [editing, setEditing] = useS(false);
  const [val, setVal] = useS(n.text);
  const save = () => { const t = val.trim(); if (t) { onEdit(t); setEditing(false); } };
  if (editing) {
    return (
      <div className="ck1-note-add">
        <textarea autoFocus value={val}
          onChange={e => setVal(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) save(); if (e.key === 'Escape') { setVal(n.text); setEditing(false); } }}/>
        <div className="row">
          <span className="hint">⌘↵ to save</span><span className="grow"/>
          <button className="ck1-note-cancel" onClick={() => { setVal(n.text); setEditing(false); }}>Cancel</button>
          <button className="ck1-note-save" onClick={save} disabled={!val.trim()}>Save</button>
        </div>
      </div>
    );
  }
  return (
    <div className="ck1-note">
      <div className="meta"><span className="by">{n.by}</span><span className="sep">·</span><span className="tm">{n.time}</span>
        <span className="grow"/>
        <button className="ck1-note-edit" title="Edit remark" onClick={() => { setVal(n.text); setEditing(true); }}><Ic n="edit" w={12}/></button>
      </div>
      <div className="tx">{n.text}</div>
    </div>
  );
};

const NotesBlock = ({ notes = [], onAdd, onEdit }) => {
  const [draft, setDraft] = useS('');
  const [adding, setAdding] = useS(false);
  const submit = () => { const t = draft.trim(); if (t && onAdd) { onAdd(t); setDraft(''); setAdding(false); } };
  return (
    <div className="c2-sec">
      <div className="c2-sec-h">Remarks <span className="grow"/>{notes.length > 3 && <a className="a">View all ({notes.length})</a>}</div>
      {notes.length > 0 && (
        <div className="ck1-note-feed">
          {notes.slice(0, 3).map((n, i) => (
            <NoteRow key={i} n={n} onEdit={(t) => onEdit && onEdit(i, t)}/>
          ))}
        </div>
      )}
      {adding ? (
        <div className="ck1-note-add">
          <textarea autoFocus value={draft} placeholder="Add a remark for the team…"
            onChange={e => setDraft(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit(); if (e.key === 'Escape') { setAdding(false); setDraft(''); } }}/>
          <div className="row">
            <span className="hint">⌘↵ to save</span><span className="grow"/>
            <button className="ck1-note-cancel" onClick={() => { setAdding(false); setDraft(''); }}>Cancel</button>
            <button className="ck1-note-save" onClick={submit} disabled={!draft.trim()}>Add remark</button>
          </div>
        </div>
      ) : (
        <button className="ck1-note-trigger" onClick={() => setAdding(true)}><Ic n="plus" w={12}/> Add remark</button>
      )}
    </div>
  );
};

// ───────── Related attendees (clickable, selects in-page) ─────────
const RelatedBlock = ({ related = [], people, day, single, onSelect }) => {
  if (!related.length) return null;
  return (
    <div className="c2-sec">
      <div className="c2-sec-h">Related attendees <span className="ct">{related.length}</span></div>
      <div className="ck1-related">
        {related.map(pk => {
          const r = people[pk];
          if (!r) return null;
          const ci = checkinRec(r, day, single);
          const scoped = inScope(r, day, single);
          return (
            <button key={pk} className="ck1-rel" onClick={() => onSelect(pk)}>
              <span className="b">
                <span className="nm">{r.name}</span>
                <span className="sub">{r.list} · {r.id}</span>
              </span>
              <span className="st">
                {!scoped && !single ? <span className="off">Not attending</span>
                  : ci ? <span className="in"><i className="d"/>In {ci.time}</span>
                  : <span className="not">Not in</span>}
              </span>
              <span className="go"><Ic n="chev" w={12}/></span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

Object.assign(window, {
  Sidebar, Topbar, DaySelector, ProgLine, SearchBar, StatusSeg, ScopeChipMenu,
  ResultRow, WarnBar, ScopeChip, ItemRow, NotesBlock, RelatedBlock, RecentActivity,
});
