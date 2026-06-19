/* global React */
const { Ic } = window;

// ─────────────────────────────────────────────
// SECTION 1 — Basics
// Simple inline form rows. Title input has no border (feels native).
// "Use template" / "Copy from existing" sit as small ghost actions.
// ─────────────────────────────────────────────
function BasicsSection({ name, desc, location, tz, bannerFilled }) {
  return (
    <section className="sec first">
      <div className="sec-head">
        <h2>Basics</h2>
        <span className="sub">Required name and what this is.</span>
        <span className="grow"></span>
        <span className="aux">
          <button className="link">Use template</button>
          <span style={{ color: 'var(--text-4)', fontSize: 11 }}>·</span>
          <button className="link">Copy from existing</button>
        </span>
      </div>

      <div className="sec-body">
        {/* Event name — big inline title input */}
        <div className="row">
          <input
            className="title-input"
            placeholder="Event name"
            defaultValue={name || ''}
            readOnly
          />
        </div>

        {/* Internal description */}
        <div className="row layout">
          <div className="lbl-col">
            <span className="lbl">Description</span>
            <span className="help">Internal only. Visible to your team.</span>
          </div>
          <div>
            <div className="tarea">
              <textarea
                rows={2}
                placeholder="What is this event for? Add context for your team."
                defaultValue={desc || ''}
                readOnly
              />
            </div>
          </div>
        </div>

        {/* Banner */}
        <div className="row layout">
          <div className="lbl-col">
            <span className="lbl">Banner</span>
            <span className="help">Shown to attendees on invites and check-in.</span>
          </div>
          <div className={`banner-slot ${bannerFilled ? 'filled' : ''}`}>
            {bannerFilled ? (
              <span className="replace"><Ic id="ic-image" w={11} /> launch-night-banner.jpg · Replace</span>
            ) : (
              <>
                <Ic id="ic-image" w={14} className="ic" />
                <span>Drop an image, or <b style={{ color: 'var(--text-2)' }}>browse</b></span>
                <span className="hint">· 1600×600 recommended</span>
              </>
            )}
          </div>
        </div>

        {/* Location */}
        <div className="row layout">
          <div className="lbl-col">
            <span className="lbl">Location</span>
          </div>
          <div>
            <div className="input">
              <Ic id="ic-pin" w={13} className="ic" />
              <input placeholder="Search a venue or paste an address" defaultValue={location || ''} readOnly />
            </div>
          </div>
        </div>

        {/* Timezone */}
        <div className="row layout">
          <div className="lbl-col">
            <span className="lbl">Timezone</span>
            <span className="help">All times below use this timezone.</span>
          </div>
          <div>
            <div className="select">
              <Ic id="ic-globe" w={13} className="ic" />
              <span>{tz || 'GMT+2 · Europe / Amsterdam'}</span>
              <span className="grow" style={{ flex: 1 }}></span>
              <Ic id="ic-chev-down" w={11} className="ch" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────
// SECTION 2 — Dates
// Compact schedule editor, not a spreadsheet.
// Inline-edit cells, quiet chip type, row meta for overnight / warnings.
// ─────────────────────────────────────────────
const TYPE_META = {
  show:  { label: 'Show day',  cls: 'show' },
  build: { label: 'Build-up',  cls: 'build' },
  break: { label: 'Breakdown', cls: 'break' },
  reh:   { label: 'Rehearsal', cls: 'reh' },
  travel:{ label: 'Travel',    cls: 'tra' },
  other: { label: 'Other',     cls: '' },
};

function TypeChip({ kind }) {
  const t = TYPE_META[kind] ?? TYPE_META.other;
  return (
    <span className={`type-chip ${t.cls}`}>
      <span className="d"></span>{t.label}<Ic id="ic-chev-down" w={9} style={{ color: 'var(--text-4)' }} />
    </span>
  );
}

function DateRow({ row }) {
  const meta = (() => {
    if (row.overnight) return { cls: 'warn', icon: 'ic-info', text: `Ends next day · 18:00 → 00:30 (${row.duration || '6h 30m'})` };
    if (row.overlap)   return { cls: 'err',  icon: 'ic-warn', text: 'Overlaps with another entry' };
    if (row.endBefore) return { cls: 'err',  icon: 'ic-warn', text: 'End time is before start' };
    return null;
  })();

  return (
    <>
      <div className="date-row">
        <div className={`cell-input ${row.nameInvalid ? 'invalid' : ''}`}>
          <input placeholder="Name" defaultValue={row.name || ''} readOnly />
        </div>
        <TypeChip kind={row.type} />
        <div className={`cell-input ${row.dateInvalid ? 'invalid' : ''}`}>
          <Ic id="ic-cal" w={12} className="ic" />
          {row.date
            ? <span style={{ fontVariantNumeric: 'tabular-nums' }}>{row.date}</span>
            : <span className="placeholder" style={{ color: 'var(--text-4)' }}>Date</span>}
        </div>
        <div className={`cell-input ${row.timeInvalid ? 'invalid' : ''}`}>
          <Ic id="ic-clock" w={12} className="ic" />
          {row.time
            ? <span style={{ fontVariantNumeric: 'tabular-nums' }}>{row.time}</span>
            : <span className="placeholder" style={{ color: 'var(--text-4)' }}>00:00–00:00</span>}
        </div>
        <button className="x" aria-label="Remove"><Ic id="ic-x" w={11} /></button>
      </div>
      {meta && (
        <div className={`row-meta ${meta.cls}`}>
          <Ic id={meta.icon} w={11} />{meta.text}
        </div>
      )}
    </>
  );
}

function DatesSection({ state }) {
  // state: 'empty' | 'filled' | 'invalid'
  const empty = state === 'empty';
  const invalid = state === 'invalid';

  const rows = empty ? [] : (invalid ? [
    { name: 'Build & soundcheck', type: 'build', date: 'Tue Jun 2',  time: '14:00 – 19:00' },
    { name: 'Main event',        type: 'show',   date: 'Wed Jun 3',  time: '18:00 – 17:00', endBefore: true },
    { name: '',                  type: 'other',  date: '',           time: '',              nameInvalid: true, dateInvalid: true, timeInvalid: true },
    { name: 'Strike',            type: 'break',  date: 'Thu Jun 4',  time: '08:00 – 11:00' },
  ] : [
    { name: 'Build & soundcheck', type: 'build', date: 'Tue Jun 2',  time: '14:00 – 19:00' },
    { name: 'Main event',        type: 'show',   date: 'Wed Jun 3',  time: '18:00 – 00:30', overnight: true, duration: '6h 30m' },
    { name: 'Strike',            type: 'break',  date: 'Thu Jun 4',  time: '08:00 – 11:00' },
  ]);

  return (
    <section className="sec">
      <div className="sec-head">
        <h2>Dates <span style={{ color: 'var(--err)', fontWeight: 500 }}>*</span></h2>
        <span className="sub">At least one show day is required.</span>
      </div>

      <div className="sec-body">
        <div className="dates">
          {rows.length === 0 ? (
            <div className="dates-empty">
              <div className="t">No dates yet</div>
              <div>Add at least one show day. Build-up and breakdown can come after.</div>
            </div>
          ) : (
            <>
              <div className="dates-head">
                <div>Name</div>
                <div>Type</div>
                <div>Date</div>
                <div>Time</div>
                <div></div>
              </div>
              {rows.map((r, i) => <DateRow key={i} row={r} />)}
            </>
          )}

          <div className="dates-foot">
            <button className="chip-btn primary"><Ic id="ic-plus" className="ic" />Add show day</button>
            <button className="chip-btn"><Ic id="ic-plus" className="ic" />Build-up</button>
            <button className="chip-btn"><Ic id="ic-plus" className="ic" />Breakdown</button>
            <span className="grow"></span>
            <button className="chip-btn"><Ic id="ic-sparkles" className="ic" />One-day event</button>
            <button className="chip-btn"><Ic id="ic-sparkles" className="ic" />Two-day</button>
            <button className="chip-btn"><Ic id="ic-sparkles" className="ic" />Festival weekend</button>
          </div>
        </div>

        <div className="dates-tz">
          Times shown in <a>GMT+2 · Europe / Amsterdam</a>
        </div>

        {invalid && (
          <div className="dates-banner">
            <Ic id="ic-warn" w={13} />
            2 issues to resolve: end time before start on <b style={{ marginLeft: 4 }}>Main event</b>, and a row is missing date and time.
          </div>
        )}
        {state === 'filled' && (
          <div className="dates-banner warn">
            <Ic id="ic-info" w={13} />
            <b style={{ marginRight: 4 }}>Main event</b> runs overnight into Thu Jun 4. Strike starts after — looks good.
          </div>
        )}
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────
// SECTION 3 — Guestlists (optional)
// Quiet selectable rows. Selected rows expose lightweight config.
// ─────────────────────────────────────────────
const GL_DEFAULTS = [
  { id: 'guests',     name: 'Guests',     cap: 280, mode: 'manual' },
  { id: 'crew',       name: 'Crew',       cap: 24,  mode: 'auto' },
  { id: 'artists',    name: 'Artists',    cap: 0,   mode: 'manual' },
  { id: 'volunteers', name: 'Volunteers', cap: 0,   mode: 'manual' },
  { id: 'security',   name: 'Security',   cap: 0,   mode: 'manual' },
  { id: 'press',      name: 'Press',      cap: 18,  mode: 'manual' },
  { id: 'vip',        name: 'VIP',        cap: 30,  mode: 'manual' },
];

function GLRow({ on, name, cap, mode, suggest }) {
  return (
    <div className={`list-row ${on ? 'on' : ''}`}>
      <div className="check">{on && <Ic id="ic-check" w={11} />}</div>
      <div className="label-text">
        {name}
        {!on && suggest && <span className="sub">· suggested</span>}
      </div>
      {on ? (
        <div className="meta">
          <span className="qty">{cap > 0 ? `cap ${cap}` : 'no cap'}</span>
        </div>
      ) : <div></div>}
      {on ? (
        <div className="row-config">
          <div className="seg-mini">
            <button className={mode === 'auto' ? 'on' : ''}>Auto</button>
            <button className={mode === 'manual' ? 'on' : ''}>Manual</button>
          </div>
        </div>
      ) : <div></div>}
    </div>
  );
}

function GuestlistsSection({ open, selected }) {
  // selected: ids array
  const sel = new Set(selected || []);
  const rows = GL_DEFAULTS.map((g) => {
    const on = sel.has(g.id);
    let cap = g.cap, mode = g.mode;
    if (g.id === 'guests' && on) { cap = 280; mode = 'manual'; }
    if (g.id === 'crew' && on)   { cap = 24;  mode = 'auto'; }
    if (g.id === 'press' && on)  { cap = 18;  mode = 'manual'; }
    if (g.id === 'vip' && on)    { cap = 30;  mode = 'manual'; }
    return { ...g, on, cap, mode };
  });

  return (
    <section className={`sec opt ${open ? 'open' : ''}`}>
      <div className="sec-head">
        <Ic id="ic-chev" w={11} className="chev" />
        <h2>Guestlists</h2>
        <span className="sub">Who gets in, and how they're approved.</span>
        <span className="opt-meta">
          {open ? (
            <span className="pill">{rows.filter(r => r.on).length} selected · cap {rows.filter(r => r.on).reduce((s, r) => s + r.cap, 0)}</span>
          ) : (
            <span className="pill empty">Optional · skip if not ready</span>
          )}
        </span>
      </div>

      {open && (
        <div className="sec-body">
          <div className="list-card">
            {rows.map((r) => (
              <GLRow key={r.id} on={r.on} name={r.name} cap={r.cap} mode={r.mode} suggest={r.id === 'guests'} />
            ))}
            <div className="list-foot">
              <button className="chip-btn"><Ic id="ic-plus" className="ic" />Add custom list</button>
              <span className="grow"></span>
              <button className="chip-btn"><Ic id="ic-copy" className="ic" />Copy from existing event</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

// ─────────────────────────────────────────────
// SECTION 4 — Items (optional)
// Same row pattern as guestlists, grouped by category.
// Quantity surfaces only on selected items.
// ─────────────────────────────────────────────
const ITEM_GROUPS = [
  { cat: 'Access',      items: [
    { id: 'ticket',     name: 'Ticket',           qty: 280 },
    { id: 'backstage',  name: 'Backstage Pass',   qty: 18 },
  ]},
  { cat: 'Wristbands',  items: [
    { id: 'crew-band',  name: 'Crew Wristband',   qty: 24 },
    { id: 'artist-band',name: 'Artist Wristband', qty: 0 },
  ]},
  { cat: 'Vouchers',    items: [
    { id: 'meal',       name: 'Meal Voucher',     qty: 24 },
    { id: 'drink',      name: 'Drink Tokens',     qty: 280 },
  ]},
  { cat: 'Logistics',   items: [
    { id: 'parking',    name: 'Parking Pass',     qty: 30 },
  ]},
];

function ItemRow({ on, name, cat, qty }) {
  return (
    <div className={`list-row ${on ? 'on' : ''}`}>
      <div className="check">{on && <Ic id="ic-check" w={11} />}</div>
      <div className="label-text">
        {name}
        <span className="cat">· {cat}</span>
      </div>
      {on ? (
        <div className="meta">
          <span className="qty">qty {qty}</span>
        </div>
      ) : <div></div>}
      <div></div>
    </div>
  );
}

function ItemsSection({ open, selected }) {
  const sel = new Set(selected || []);
  const selCount = ITEM_GROUPS.flatMap(g => g.items).filter(i => sel.has(i.id)).length;
  const totalQty = ITEM_GROUPS.flatMap(g => g.items).filter(i => sel.has(i.id)).reduce((s, i) => s + i.qty, 0);

  return (
    <section className={`sec opt ${open ? 'open' : ''}`}>
      <div className="sec-head">
        <Ic id="ic-chev" w={11} className="chev" />
        <h2>Items</h2>
        <span className="sub">Tickets, wristbands, vouchers, passes.</span>
        <span className="opt-meta">
          {open ? <span className="pill">{selCount} items · {totalQty} total</span> : <span className="pill empty">Optional</span>}
        </span>
      </div>

      {open && (
        <div className="sec-body">
          <div className="list-card">
            {ITEM_GROUPS.map((g, gi) => (
              <React.Fragment key={g.cat}>
                <div className={`cat-head ${gi > 0 ? 'under' : ''}`}>{g.cat}</div>
                {g.items.map(it => (
                  <ItemRow key={it.id} on={sel.has(it.id)} name={it.name} cat={g.cat} qty={it.qty} />
                ))}
              </React.Fragment>
            ))}
            <div className="list-foot">
              <button className="chip-btn"><Ic id="ic-plus" className="ic" />Add custom item</button>
              <span className="grow"></span>
              <button className="chip-btn"><Ic id="ic-copy" className="ic" />Copy from existing event</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

// ─────────────────────────────────────────────
// SECTION 5 — Approval (optional)
// Three quiet options. Per-guestlist list appears only if chosen.
// ─────────────────────────────────────────────
function OptRadio({ on, title, desc, onClick }) {
  return (
    <div className={`opt-radio ${on ? 'on' : ''}`}>
      <span className="r"></span>
      <div>
        <div className="t">{title}</div>
        <div className="d">{desc}</div>
      </div>
    </div>
  );
}

function ApprovalSection({ open, mode }) {
  // mode: 'none' | 'all' | 'per'
  const m = mode || 'none';
  return (
    <section className={`sec opt ${open ? 'open' : ''}`}>
      <div className="sec-head">
        <Ic id="ic-chev" w={11} className="chev" />
        <h2>Approval</h2>
        <span className="sub">How attendees get confirmed.</span>
        <span className="opt-meta">
          {open ? (
            <span className="pill">
              {m === 'none' && 'No approval'}
              {m === 'all'  && 'All require approval'}
              {m === 'per'  && 'Per guestlist'}
            </span>
          ) : <span className="pill empty">Defaults to no approval</span>}
        </span>
      </div>

      {open && (
        <div className="sec-body">
          <div className="opt-list">
            <OptRadio on={m === 'none'} title="No approval required" desc="Anyone on a guestlist is confirmed." />
            <OptRadio on={m === 'all'}  title="All attendees require approval" desc="Submissions land in a queue until a host approves." />
            <OptRadio on={m === 'per'}  title="Configure per guestlist" desc="Crew auto-approves, press/VIP land in your queue." />
          </div>

          {m === 'per' && (
            <div className="approval-list">
              <div className="approval-row">
                <div className="n">Guests <span className="cap">cap 280</span></div>
                <div className="seg-mini">
                  <button>Auto</button>
                  <button className="on">Manual</button>
                </div>
              </div>
              <div className="approval-row">
                <div className="n">Crew <span className="cap">cap 24</span></div>
                <div className="seg-mini">
                  <button className="on">Auto</button>
                  <button>Manual</button>
                </div>
              </div>
              <div className="approval-row">
                <div className="n">Press <span className="cap">cap 18</span></div>
                <div className="seg-mini">
                  <button>Auto</button>
                  <button className="on">Manual</button>
                </div>
              </div>
              <div className="approval-row">
                <div className="n">VIP <span className="cap">cap 30</span></div>
                <div className="seg-mini">
                  <button>Auto</button>
                  <button className="on">Manual</button>
                </div>
              </div>
            </div>
          )}

          <button className="adv-toggle">
            <Ic id="ic-chev" w={10} className="chev" />
            Advanced · submission and change deadlines
          </button>
        </div>
      )}
    </section>
  );
}

// ─────────────────────────────────────────────
// Summary footer — calm, inline, not a separate review step.
// ─────────────────────────────────────────────
function SummaryRow({ status, label, value }) {
  const ic = status === 'ok' ? { id: 'ic-circle-check', cls: 'ok' }
           : status === 'req' ? { id: 'ic-circle',      cls: 'req' }
           : status === 'warn' ? { id: 'ic-circle-dash',cls: 'warn' }
           : { id: 'ic-circle-dash', cls: '' };
  return (
    <div className="s-row">
      <Ic id={ic.id} w={14} className={`ic ${ic.cls}`} />
      <span className="lbl">{label}</span>
      <span className={`v ${status === 'req' ? 'req' : status === 'warn' ? 'warn' : ''} ${!value ? 'muted' : ''}`}>
        {value || '— not set'}
      </span>
    </div>
  );
}

function FinalSummary({ ready }) {
  return (
    <section className="sec">
      <div className="sec-head">
        <h2>Ready to create</h2>
        <span className="sub">A quick read of where things stand.</span>
      </div>
      <div className="summary">
        <SummaryRow status="ok"   label="Name"         value="Product Launch Night" />
        <SummaryRow status="ok"   label="Dates"        value="Jun 2 – Jun 4 · 3 entries · 1 show day" />
        <SummaryRow status="ok"   label="Location"     value="Westergas, Amsterdam · GMT+2" />
        <SummaryRow status={ready ? 'ok' : 'warn'} label="Guestlists" value={ready ? '4 lists · cap 352' : 'Not configured'} />
        <SummaryRow status={ready ? 'ok' : 'warn'} label="Items"      value={ready ? '6 items · 656 total' : 'Not configured'} />
        <SummaryRow status={ready ? 'ok' : 'warn'} label="Approval"   value={ready ? 'Per guestlist' : 'Defaults to no approval'} />

        <div className="summary-foot">
          <span className="msg">Optional sections can be filled in after creation — they won't block.</span>
          <button className="btn ghost sm">Save draft</button>
          <button className="btn primary sm with-kbd">Create event<span className="kbd kbd-on-dark">⌘↵</span></button>
        </div>
      </div>
    </section>
  );
}

Object.assign(window, {
  BasicsSection,
  DatesSection,
  GuestlistsSection,
  ItemsSection,
  ApprovalSection,
  FinalSummary,
});
