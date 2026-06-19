/* ============================================================
   Attendoor — Assign Item dialog (Direction A)
   Single-item, progressive-disclosure composer.
   ============================================================ */
const { useState: useS, useMemo: useM, useEffect: useE, useRef: useR } = React;

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "eventDates": 3
}/*EDITMODE-END*/;

/* ---------- the dialog body (progressive disclosure) ---------- */
function AssignDialogBody({ draft, dates, set, enterPerDate, exitPerDate, setDates }) {
  const { item } = draft;

  const selObjs = useM(
    () => dates.filter((d) => draft.dates.includes(d.id)),
    [dates, draft.dates]
  );

  return (
    <div className="dlg-body">
      {/* ITEM ─ always present, the dominant first choice */}
      <div className="fld">
        <span className="fld-lab">Item</span>
        <ItemSelector items={ITEMS} value={item} onChange={(it) => set.item(it)} />
        {item && item.note && (
          <span className="fld-quiet muted" style={{ cursor: 'default', pointerEvents: 'none' }}>
            <Icon id="ic-info" /> {item.note}
          </span>
        )}
      </div>

      {!item && (
        <div className="note">
          <Icon id="ic-info" />
          <span>Choose an item to set its quantity{` `}— date options appear only when the item is tied to specific days.</span>
        </div>
      )}

      {/* NO-DATE ─ quantity only */}
      {item && item.dateMode === 'none' && (
        <div className="fld">
          <span className="fld-lab">Quantity</span>
          <QuantityStepper value={draft.qty} onChange={(v) => set.qty(v)} />
        </div>
      )}

      {/* SINGLE-DATE ─ quantity + one date */}
      {item && item.dateMode === 'single' && (
        <>
          <div className="fld">
            <span className="fld-lab">Quantity</span>
            <QuantityStepper value={draft.qty} onChange={(v) => set.qty(v)} />
          </div>
          <div className="fld">
            <span className="fld-lab">Date</span>
            <DateSelector dates={dates} selected={draft.dates} mode="single" onChange={setDates} />
          </div>
        </>
      )}

      {/* MULTI-DATE ─ uniform (default) */}
      {item && item.dateMode === 'multi' && !draft.perDateMode && (
        <>
          <div className="fld">
            <span className="fld-lab">Quantity <span className="opt">· applied to each date</span></span>
            <QuantityStepper value={draft.qty} onChange={(v) => set.qty(v)} />
          </div>
          <div className="fld">
            <span className="fld-lab">Dates</span>
            <DateSelector dates={dates} selected={draft.dates} mode="multi" onChange={setDates} />
          </div>
          {draft.dates.length > 0 && (
            <div className="fld" style={{ gap: 10 }}>
              <span className="helper-line">
                <strong>{draft.qty}</strong> each
                <span className="dot" />
                <strong>{draft.dates.length}</strong> {draft.dates.length === 1 ? 'date' : 'dates'}
                <span className="eq">=</span>
                <strong>{draft.qty * draft.dates.length}</strong> total
              </span>
              <span className="fld-quiet" onClick={enterPerDate}>
                <Icon id="ic-sliders" /> Set quantity per date
              </span>
            </div>
          )}
        </>
      )}

      {/* MULTI-DATE ─ per-date quantities */}
      {item && item.dateMode === 'multi' && draft.perDateMode && (
        <>
          <div className="fld">
            <span className="fld-lab">Dates</span>
            <DateSelector dates={dates} selected={draft.dates} mode="multi" onChange={setDates} />
          </div>
          <div className="fld">
            <span className="fld-lab">Quantity per date</span>
            {selObjs.length > 0 ? (
              <PerDateRows
                dateObjs={selObjs}
                perDate={draft.perDate}
                onChange={(pd) => set.perDate(pd)}
              />
            ) : (
              <div className="note">
                <Icon id="ic-info" />
                <span>Select one or more dates above to set a quantity for each.</span>
              </div>
            )}
            <span className="fld-quiet muted" onClick={exitPerDate}>
              <Icon id="ic-undo" /> Use the same quantity for all dates
            </span>
          </div>
        </>
      )}
    </div>
  );
}

/* ---------- the dialog shell ---------- */
function AssignDialog({ dates, onClose }) {
  const [draft, setDraft] = useS({ item: null, qty: 1, dates: [], perDateMode: false, perDate: {} });

  // reset selections if the event date catalogue changes underneath us
  const datesKey = dates.map((d) => d.id).join(',');
  useE(() => {
    setDraft((d) => ({ ...d, dates: [], perDateMode: false, perDate: {} }));
  }, [datesKey]);

  // expose a hook so Tweak presets can drive the draft
  useE(() => {
    window.__setAssignDraft = (next) => setDraft((d) => ({ ...d, ...next }));
    return () => { delete window.__setAssignDraft; };
  }, []);

  const set = {
    item: (it) => setDraft({ item: it, qty: 1, dates: [], perDateMode: false, perDate: {} }),
    qty: (v) => setDraft((d) => ({ ...d, qty: v })),
    perDate: (pd) => setDraft((d) => ({ ...d, perDate: pd })),
  };

  const setDates = (ids) =>
    setDraft((d) => {
      const perDate = { ...d.perDate };
      if (d.perDateMode) ids.forEach((id) => { if (perDate[id] == null) perDate[id] = d.qty; });
      return { ...d, dates: ids, perDate };
    });

  const enterPerDate = () =>
    setDraft((d) => {
      const perDate = {};
      d.dates.forEach((id) => { perDate[id] = d.qty; });
      return { ...d, perDateMode: true, perDate };
    });
  const exitPerDate = () => setDraft((d) => ({ ...d, perDateMode: false }));

  useE(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const foot = footerLabel(draft);
  const showReview = draft.item && draft.item.review && !foot.disabled;

  return (
    <div className="scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="dialog" role="dialog" aria-modal="true" aria-label="Assign item">
        <span className="sheet-grip" />
        <div className="dlg-head">
          <div className="ht">
            <div className="title">Assign item</div>
            <div className="subtitle">
              <span className="mini-av">LB</span>
              <span className="who">Lina Brandt <span className="mono">· AT-1248</span></span>
            </div>
          </div>
          <button className="dlg-close" onClick={onClose} aria-label="Close"><Icon id="ic-x" /></button>
        </div>

        <AssignDialogBody
          draft={draft} dates={dates} set={set}
          enterPerDate={enterPerDate} exitPerDate={exitPerDate} setDates={setDates}
        />

        <div className="dlg-foot">
          {showReview ? (
            <span className="review-hint"><Icon id="ic-clock" /> Needs review before granting</span>
          ) : <span />}
          <span className="spacer" />
          <button className="btn ghost" onClick={onClose}>Cancel</button>
          <button
            className={'btn primary' + (foot.disabled ? ' is-disabled' : '')}
            disabled={foot.disabled}
          >
            {foot.text}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- backdrop context (attendee detail) ---------- */
function Backdrop({ onAssign }) {
  return (
    <div className="ctx" aria-hidden="true">
      <div className="ctx-card">
        <div className="ctx-head">
          <span className="ctx-av">LB</span>
          <div className="ctx-id">
            <div className="nm">Lina Brandt</div>
            <div className="sub">VIP guestlist · <span className="mono">AT-1248</span></div>
          </div>
          <span className="grow" />
          <button className="btn primary sm" onClick={onAssign}><Icon id="ic-plus" className="ic" /> Assign item</button>
        </div>
        <div className="ctx-sec">
          <div className="ctx-sec-h">
            <span className="t">Assigned items</span>
            <span className="grow" />
            <span className="c">{ASSIGNED.length}</span>
          </div>
          <div className="assigned">
            {ASSIGNED.map((a, i) => (
              <div className="ass-row" key={i}>
                <span className="ass-ico" style={{ '--c': a.color }}><Icon id={a.glyph} /></span>
                <span className="ass-main">
                  <span className="ass-name"><span className="qty">{a.qty}× </span>{a.name}</span>
                  <span className="ass-meta">{a.meta}</span>
                </span>
                <span className={'ass-pill' + (a.review ? ' review' : '')}>{a.review ? 'In review' : 'Assigned'}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- App ---------- */
function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [open, setOpen] = useS(true);
  const dates = useM(() => makeDates(t.eventDates), [t.eventDates]);

  // demo presets — drive the live dialog draft so reviewers can jump to each state
  const preset = (kind) => {
    if (!open) setOpen(true);
    const ds = makeDates(t.eventDates);
    setTimeout(() => {
      const fn = window.__setAssignDraft;
      if (!fn) return;
      if (kind === 'empty') fn({ item: null, qty: 1, dates: [], perDateMode: false, perDate: {} });
      if (kind === 'none') fn({ item: ITEMS.find((i) => i.id === 'merch'), qty: 2, dates: [], perDateMode: false, perDate: {} });
      if (kind === 'uniform') {
        const pick = ds.filter((d) => d.showDay).slice(0, 2).map((d) => d.id);
        const use = pick.length ? pick : ds.slice(0, 2).map((d) => d.id);
        fn({ item: ITEMS.find((i) => i.id === 'meal'), qty: 2, dates: use, perDateMode: false, perDate: {} });
      }
      if (kind === 'perdate') {
        const use = ds.slice(0, Math.min(3, ds.length)).map((d) => d.id);
        const pd = {}; use.forEach((id, i) => { pd[id] = [2, 3, 1][i] ?? 2; });
        fn({ item: ITEMS.find((i) => i.id === 'meal'), dates: use, qty: 2, perDateMode: true, perDate: pd });
      }
    }, open ? 0 : 40);
  };

  return (
    <div className="stage">
      <Backdrop onAssign={() => setOpen(true)} />
      {open && <AssignDialog dates={dates} onClose={() => setOpen(false)} />}
      {!open && (
        <button className="btn primary reopen" onClick={() => setOpen(true)}>
          <Icon id="ic-plus" className="ic" /> Assign item
        </button>
      )}

      <TweaksPanel title="Tweaks">
        <TweakSection label="Scenario" />
        <TweakRadio
          label="Event dates"
          value={t.eventDates}
          options={[{ value: 3, label: '3' }, { value: 14, label: '14' }, { value: 20, label: '20' }]}
          onChange={(v) => setTweak('eventDates', v)}
        />
        <TweakSection label="Jump to a state" />
        <TweakButton label="Empty — pick an item" onClick={() => preset('empty')} secondary />
        <TweakButton label="No-date item" onClick={() => preset('none')} secondary />
        <TweakButton label="Multi-date · uniform qty" onClick={() => preset('uniform')} secondary />
        <TweakButton label="Multi-date · per-date qty" onClick={() => preset('perdate')} secondary />
      </TweaksPanel>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
