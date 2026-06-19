/* ============================================================
   Attendoor — Assign dialog · shared controls
   Lower-level pieces the dialog composes. Exported to window.
   ============================================================ */
const { useState, useRef, useEffect, useMemo } = React;

function Icon({ id, className, style }) {
  return (
    <svg className={className} style={style} aria-hidden="true">
      <use href={'#' + id} />
    </svg>
  );
}

/* ---------- ItemSelector (searchable combobox) ---------- */
function ItemSelector({ items, value, onChange }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [pos, setPos] = useState(null);
  const wrapRef = useRef(null);
  const triggerRef = useRef(null);
  const inputRef = useRef(null);

  // Anchor the popover with fixed positioning so the dialog body's
  // overflow:auto can't clip it. Flip above the trigger when there
  // isn't enough room below.
  const place = () => {
    const el = triggerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const gap = 6, margin = 12, desired = 340;
    const below = window.innerHeight - r.bottom - margin;
    const above = r.top - margin;
    const flip = below < 240 && above > below;
    const maxHeight = Math.max(180, Math.min(desired, flip ? above : below));
    setPos({ left: r.left, width: r.width, flip,
      top: flip ? undefined : r.bottom + gap,
      bottom: flip ? (window.innerHeight - r.top + gap) : undefined,
      maxHeight });
  };

  useEffect(() => {
    if (!open) { setPos(null); return; }
    place();
    const onDoc = (e) => {
      if (wrapRef.current && wrapRef.current.contains(e.target)) return;
      const pop = document.getElementById('isel-pop');
      if (pop && pop.contains(e.target)) return;
      setOpen(false);
    };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    const onScroll = () => place();
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onScroll);
    window.addEventListener('scroll', onScroll, true);
    const t = setTimeout(() => inputRef.current && inputRef.current.focus(), 30);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('scroll', onScroll, true);
      clearTimeout(t);
    };
  }, [open]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return items.filter((it) =>
      !s || it.name.toLowerCase().includes(s) || CATS[it.cat].label.toLowerCase().includes(s));
  }, [items, q]);

  const groups = useMemo(() => {
    const order = ['access', 'voucher', 'logistics', 'merch'];
    const by = {};
    filtered.forEach((it) => { (by[it.cat] = by[it.cat] || []).push(it); });
    return order.filter((c) => by[c]).map((c) => ({ cat: c, label: CATS[c].label, items: by[c] }));
  }, [filtered]);

  const dateTag = (it) =>
    it.dateMode === 'none' ? 'No date'
      : it.dateMode === 'single' ? 'Single date'
      : 'Per date';

  return (
    <div className="isel" ref={wrapRef}>
      <button
        className={'isel-trigger' + (open ? ' open' : '')}
        ref={triggerRef}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox" aria-expanded={open}
      >
        {value ? (
          <>
            <span className="it-ico" style={{ '--c': value.color }}><Icon id={value.glyph} /></span>
            <span className="isel-val">
              <span className="nm">
                {value.name}
                <span className="cat-pill" style={{ '--cc': CATS[value.cat].color }}>{CATS[value.cat].label}</span>
              </span>
              <span className="meta">{dateTag(value)}{value.review ? ' · Requires review' : ''}</span>
            </span>
          </>
        ) : (
          <span className="placeholder">Select an item to assign…</span>
        )}
        <Icon id="ic-chev-down" className="chev" />
      </button>

      {open && pos && (
        <div
          id="isel-pop"
          className="isel-pop"
          role="listbox"
          style={{
            position: 'fixed', left: pos.left, width: pos.width,
            top: pos.top, bottom: pos.bottom, maxHeight: pos.maxHeight,
          }}
        >
          <div className="isel-search">
            <Icon id="ic-search" />
            <input
              ref={inputRef} value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search items…"
            />
          </div>
          <div className="isel-list">
            {groups.length === 0 && <div className="isel-empty">No items match “{q}”.</div>}
            {groups.map((g) => (
              <div key={g.cat}>
                <div className="isel-group-h">{g.label}</div>
                {g.items.map((it) => (
                  <button
                    key={it.id}
                    className={'isel-opt' + (value && value.id === it.id ? ' sel' : '')}
                    onClick={() => { onChange(it); setOpen(false); setQ(''); }}
                    role="option" aria-selected={value && value.id === it.id}
                  >
                    <span className="it-ico sm" style={{ '--c': it.color }}><Icon id={it.glyph} /></span>
                    <span className="nm">
                      <span className="txt">{it.name}</span>
                    </span>
                    <span className="tag">
                      {it.review && <span style={{ color: 'var(--warn)' }}>review</span>}
                      {dateTag(it)}
                    </span>
                    <Icon id="ic-check" className="check" />
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- QuantityStepper ---------- */
function QuantityStepper({ value, onChange, min = 1, max = 99, size, ariaLabel }) {
  const clamp = (n) => Math.max(min, Math.min(max, n));
  return (
    <div className={'stepper' + (size === 'sm' ? ' sm' : '')}>
      <button onClick={() => onChange(clamp(value - 1))} disabled={value <= min} aria-label="Decrease">
        <Icon id="ic-minus" />
      </button>
      <input
        type="number" value={value} min={min} max={max}
        aria-label={ariaLabel || 'Quantity'}
        onChange={(e) => {
          const n = parseInt(e.target.value, 10);
          onChange(Number.isNaN(n) ? min : clamp(n));
        }}
      />
      <button onClick={() => onChange(clamp(value + 1))} disabled={value >= max} aria-label="Increase">
        <Icon id="ic-plus" />
      </button>
    </div>
  );
}

/* ---------- DateSelector ---------- */
function DateSelector({ dates, selected, mode, onChange }) {
  const [q, setQ] = useState('');
  const compact = dates.length > 6;
  const hasShowDays = dates.some((d) => d.showDay);

  const visible = useMemo(() => {
    const s = q.trim().toLowerCase();
    return dates.filter((d) => !s || d.dt.toLowerCase().includes(s) || d.dow.toLowerCase().includes(s));
  }, [dates, q]);

  const toggle = (id) => {
    if (mode === 'single') { onChange([id]); return; }
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  };
  const selectAll = () => onChange(dates.map((d) => d.id));
  const selectShowDays = () => onChange(dates.filter((d) => d.showDay).map((d) => d.id));
  const clear = () => onChange([]);

  return (
    <div className="dsel">
      {compact && (
        <div className="dsel-toolbar">
          <span className="dsel-search">
            <Icon id="ic-search" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a date…" />
          </span>
          {mode === 'multi' && (
            <span className="dsel-quick">
              <button onClick={selectAll}>All</button>
              {hasShowDays && <button onClick={selectShowDays}>Show days</button>}
              <button onClick={clear}>Clear</button>
            </span>
          )}
          <span className="dsel-count">
            {mode === 'single'
              ? (selected.length ? '1 selected' : 'Pick a date')
              : `${selected.length} of ${dates.length} selected`}
          </span>
        </div>
      )}
      <div className={'date-chips' + (compact ? ' scroll' : '')}>
        {visible.map((d) => {
          const on = selected.includes(d.id);
          return (
            <button
              key={d.id}
              className={'date-chip' + (on ? ' on' : '') + (mode === 'single' ? ' radio' : '')}
              onClick={() => toggle(d.id)}
              role={mode === 'single' ? 'radio' : 'checkbox'} aria-checked={on}
            >
              <span className="ck"><Icon id="ic-check" /></span>
              <span className="dow">{d.dow}</span>
              <span className="dt">{d.dt}</span>
            </button>
          );
        })}
        {visible.length === 0 && <div className="isel-empty" style={{ width: '100%' }}>No dates match “{q}”.</div>}
      </div>
    </div>
  );
}

/* ---------- PerDateRows ---------- */
function PerDateRows({ dateObjs, perDate, onChange }) {
  const total = dateObjs.reduce((a, d) => a + Math.max(0, perDate[d.id] | 0), 0);
  return (
    <div className="pd-wrap">
      <div className="pd-scroll">
        {dateObjs.map((d) => (
          <div className="pd-row" key={d.id}>
            <span className="lab">
              <span className="dow">{d.dow}</span>
              <span className="dt">{d.dt}</span>
            </span>
            <QuantityStepper
              size="sm" min={0} max={99}
              value={perDate[d.id] | 0}
              ariaLabel={'Quantity for ' + d.dt}
              onChange={(v) => onChange({ ...perDate, [d.id]: v })}
            />
          </div>
        ))}
      </div>
      <div className="pd-foot">
        <span>{dateObjs.length} {dateObjs.length === 1 ? 'date' : 'dates'}</span>
        <span className="total">{total} total</span>
      </div>
    </div>
  );
}

Object.assign(window, { Icon, ItemSelector, QuantityStepper, DateSelector, PerDateRows });
