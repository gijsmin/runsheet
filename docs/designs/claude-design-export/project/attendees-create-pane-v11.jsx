// attendees-create-pane-v11.jsx
// Canvas-native "Create attendee" — v11.
// Lighter item assignment: "Initial items" shown as compact summary rows,
// with ONE in-place edit state (no always-open add editor). Advanced
// per-date editing lives behind each row's Edit button. Add item is a
// collapsed row that opens a compact inline picker on demand.
//
// Reuses window globals from attendees-canvas-components.jsx:
//   I, byId, GROUPS, ATTENDEES, Av, StatusBadge, StatusIcon, Meta,
//   EventSidebar, FloatingPanel, PanelTopbar, AttendeesToolbar, AttendeeGroup.

const { useState, useRef, useEffect, Fragment } = React;

/* ───────── Local icons ───────── */
const Mail   = () => <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="1.5" y="2.8" width="11" height="8.4" rx="1.4"/><path d="M2 4l5 3.4L12 4" strokeLinejoin="round"/></svg>;
const Info   = () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="6" cy="6" r="4.6"/><path d="M6 5.4v3M6 3.8v.05" strokeLinecap="round"/></svg>;
const Warn   = () => <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="5.5" cy="5.5" r="4.4"/><path d="M5.5 3.4v2.8M5.5 7.7v.05" strokeLinecap="round"/></svg>;
const Shield = () => <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3"><path d="M6 1.2l3.6 1.3v3c0 2.3-1.6 4-3.6 4.6C4 9.5 2.4 7.8 2.4 5.5v-3L6 1.2z" strokeLinejoin="round"/></svg>;
const Cal    = () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3"><rect x="1.5" y="2.3" width="9" height="8.2" rx="1.3"/><path d="M1.5 4.6h9M3.6 1.3v2M8.4 1.3v2" strokeLinecap="round"/></svg>;
const Wrist  = () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3"><path d="M3 2.2A3.3 3.3 0 003 9.8M9 2.2a3.3 3.3 0 010 7.6" strokeLinecap="round"/><rect x="3.4" y="4.2" width="5.2" height="3.6" rx="0.9"/></svg>;
const Vouch  = () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3"><path d="M1.5 3.2a.7.7 0 01.7-.7h7.6a.7.7 0 01.7.7v1a1 1 0 000 1.9v.8a.7.7 0 01-.7.7H2.2a.7.7 0 01-.7-.7v-.8a1 1 0 000-1.9v-1z"/><path d="M6.2 3.6v4.8" strokeDasharray="0.6 1.1" strokeLinecap="round"/></svg>;

const ITEM_ICON = {
  vip: <I.vip/>, parking: <I.parking/>, meal: <I.meal/>, pass: <I.pass/>,
  cred: <I.cred/>, access: <Wrist/>, voucher: <Vouch/>, shuttle: <I.parking/>,
};

/* ───────── Outside-click hook ───────── */
function useOutside(onClose) {
  const ref = useRef(null);
  useEffect(() => {
    function h(e) { if (ref.current && !ref.current.contains(e.target)) onClose(); }
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  return ref;
}

/* ───────── Lightweight select ───────── */
const CFSelect = ({ value, options, onChange, placeholder = 'Not set' }) => {
  const [open, setOpen] = useState(false);
  const ref = useOutside(() => setOpen(false));
  const isPh = !value || value === placeholder;
  return (
    <div className="cf-selwrap" ref={ref}>
      <button type="button" className={`cf-select ${isPh ? 'ph' : ''} ${open ? 'open' : ''}`} onClick={() => setOpen(o => !o)}>
        <span className="v">{value || placeholder}</span>
        <span className="ch"><I.chev/></span>
      </button>
      {open && (
        <div className="cf-menu">
          {options.map(o => (
            <div key={o} className={`cf-mi ${o === value ? 'on' : ''}`} onClick={() => { onChange(o); setOpen(false); }}>
              <span className="ck"><I.check/></span><span className="lab">{o}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ───────── Compact quantity stepper ───────── */
const QStep = ({ value, onChange, min = 1, unit }) => (
  <div className="qstep">
    <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min}>−</button>
    <span className="v">{value}</span>
    <button type="button" onClick={() => onChange(value + 1)}>+</button>
    {unit && <span className="unit">{unit}</span>}
  </div>
);

/* ───────── Catalog & event data ───────── */
const EVENT_DATES = [
  { id: 'fri', dw: 'Fri', dd: 'Jun 19' },
  { id: 'sat', dw: 'Sat', dd: 'Jun 20' },
  { id: 'sun', dw: 'Sun', dd: 'Jun 21' },
];
const dateById = (id) => EVENT_DATES.find(d => d.id === id);
const dateLabel = (id) => { const d = dateById(id); return `${d.dw} · ${d.dd}`; };

const ITEM_CATALOG = [
  { kind: 'access',  name: 'Backstage Wristband', cat: 'Access',     scope: 'date' },
  { kind: 'voucher', name: 'Meal Voucher',        cat: 'Voucher',    scope: 'date' },
  { kind: 'shuttle', name: 'Shuttle Seat',        cat: 'Transport',  scope: 'date' },
  { kind: 'pass',    name: 'Day Pass',            cat: 'Ticket',     scope: 'date' },
  { kind: 'vip',     name: 'VIP credential',      cat: 'Credential', scope: 'general' },
  { kind: 'parking', name: 'Parking pass',        cat: 'Vehicle',    scope: 'general' },
  { kind: 'cred',    name: 'Crew pass',           cat: 'Credential', scope: 'general' },
];
const catalogByName = (n) => ITEM_CATALOG.find(c => c.name === n);

const RELATIONS = ['Plus-one', 'Manager', 'Driver', 'Assistant', 'Entourage', 'Family', 'Other'];
const ARRIVAL = ['Not set', 'Fri · Jun 19', 'Sat · Jun 20', 'Sun · Jun 21'];

/* stable initial ids so the default expanded row is deterministic */
const ID_VIP = 201, ID_BW = 202, ID_MV = 203;
let uid = 203;

/* ───────── Create pane ───────── */
const CreatePane = ({ onName }) => {
  // identity / quick fields (pre-filled per the brief)
  const [name, setName] = useState('Lina Brandt');
  const [email, setEmail] = useState('lina@harderagency.de');
  const [emailTouched, setEmailTouched] = useState(false);
  const [company, setCompany] = useState('Harder Agency');
  const [role, setRole] = useState('Artist manager');
  const [arrival, setArrival] = useState('Sat · Jun 20');
  const [dietary, setDietary] = useState('Vegetarian');

  const [glist, setGlist] = useState('Guests');
  const [glOpen, setGlOpen] = useState(false);
  const glRef = useOutside(() => setGlOpen(false));

  // attending dates — default Sat + Sun selected
  const [selDates, setSelDates] = useState(['sat', 'sun']);
  const isSel = (id) => selDates.includes(id);
  function toggleDate(id) {
    setSelDates(s => s.includes(id) ? s.filter(x => x !== id) : EVENT_DATES.map(d => d.id).filter(d => s.includes(d) || d === id));
  }

  // initial (staged) items
  const [items, setItems] = useState([
    { id: ID_VIP, kind: 'vip', name: 'VIP credential', cat: 'Credential', scope: 'general', qty: 1, status: 'pending' },
    { id: ID_BW, kind: 'access', name: 'Backstage Wristband', cat: 'Access', scope: 'date', perDate: { sat: 2, sun: 4 }, status: 'approved' },
    { id: ID_MV, kind: 'voucher', name: 'Meal Voucher', cat: 'Voucher', scope: 'date', perDate: { sat: 2, sun: 3 }, status: 'approved' },
  ]);

  // ONE in-place edit at a time — open Backstage Wristband by default (per brief)
  const [editId, setEditId] = useState(ID_BW);
  const [draft, setDraft] = useState({ perDate: { sat: 2, sun: 4 }, qty: 1 });

  // add editor — CLOSED by default (compact view)
  const [add, setAdd] = useState(null);
  const [menu, setMenu] = useState(null);
  const menuRef = useOutside(() => setMenu(null));

  const [related, setRelated] = useState([
    { id: 'AT-1247', name: 'Marcus Brandt', email: 'm.brandt@partners.fm', list: 'Crew', relation: 'Plus-one' },
  ]);
  const [relAdd, setRelAdd] = useState(null);

  const [note, setNote] = useState('');
  const [noteOpen, setNoteOpen] = useState(false);
  const noteRef = useRef(null);

  const [addAnother, setAddAnother] = useState(false);
  const [toast, setToast] = useState(false);
  const nameRef = useRef(null);

  useEffect(() => { onName(name.trim()); }, [name]);

  const emailValid = !email.trim() || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim());
  const canCreate = !!name.trim() && emailValid;

  const generalItems = items.filter(i => i.scope === 'general');
  const dateItems = items.filter(i => i.scope === 'date');
  const selDatesOrdered = EVENT_DATES.filter(d => isSel(d.id)).map(d => d.id);

  // staged totals
  function itemUnits(it) { return it.scope === 'general' ? it.qty : Object.values(it.perDate).reduce((a, b) => a + b, 0); }
  const totalUnits = items.reduce((s, it) => s + itemUnits(it), 0);

  // compact per-date summary: "Sat: 2 · Sun: 4"
  function dateSummary(it) {
    const present = EVENT_DATES.filter(d => it.perDate[d.id] != null);
    return present.map((d, i) => (
      <span key={d.id} className="seg">
        {d.dw}: <span className="qn">{it.perDate[d.id]}</span>
        {i < present.length - 1 && <span className="x">·</span>}
      </span>
    ));
  }

  /* ----- in-place edit ----- */
  function startEdit(it) {
    setMenu(null);
    setEditId(it.id);
    setDraft(it.scope === 'date' ? { perDate: { ...it.perDate }, qty: 1 } : { perDate: {}, qty: it.qty });
  }
  function cancelEdit() { setEditId(null); }
  function saveEdit(it) {
    setItems(list => list.map(x => x.id !== it.id ? x
      : it.scope === 'date' ? { ...x, perDate: { ...draft.perDate } } : { ...x, qty: draft.qty }));
    setEditId(null);
  }
  function setDraftDate(dateId, qty) { setDraft(d => ({ ...d, perDate: { ...d.perDate, [dateId]: qty } })); }
  function removeItem(id) { setItems(list => list.filter(i => i.id !== id)); setMenu(null); if (editId === id) setEditId(null); }

  /* ----- add editor ----- */
  const addCat = add && catalogByName(add.name);
  const addIsDate = addCat && addCat.scope === 'date';
  function openAdd() {
    setEditId(null);
    setAdd({ name: '', perDate: {}, qty: 1 });
  }
  function pickAddItem(n) {
    const c = catalogByName(n);
    if (c.scope === 'date') {
      const pd = {}; selDatesOrdered.forEach(id => { pd[id] = 1; });
      setAdd({ name: n, perDate: pd, qty: 1 });
    } else {
      setAdd({ name: n, perDate: {}, qty: 1 });
    }
  }
  function toggleAddDate(id) {
    setAdd(a => { const pd = { ...a.perDate }; if (pd[id] != null) delete pd[id]; else pd[id] = 1; return { ...a, perDate: pd }; });
  }
  function setAddDateQty(id, qty) { setAdd(a => ({ ...a, perDate: { ...a.perDate, [id]: qty } })); }
  const addValid = addCat && (addIsDate ? Object.keys(add.perDate).length > 0 : add.qty > 0);
  function commitAdd() {
    if (!addValid) return;
    if (addIsDate) setItems(l => [...l, { id: ++uid, kind: addCat.kind, name: addCat.name, cat: addCat.cat, scope: 'date', perDate: { ...add.perDate }, status: 'pending' }]);
    else setItems(l => [...l, { id: ++uid, kind: addCat.kind, name: addCat.name, cat: addCat.cat, scope: 'general', qty: add.qty, status: 'pending' }]);
    setAdd(null);
  }

  /* ----- relations ----- */
  function openRelAdd() { setRelAdd({ query: '', pick: null, relation: 'Plus-one' }); }
  const relTaken = new Set(related.map(r => r.id));
  const relMatches = relAdd && relAdd.query.trim()
    ? ATTENDEES.filter(a => !relTaken.has(a.id) &&
        (a.name.toLowerCase().includes(relAdd.query.toLowerCase()) ||
         (a.sec || '').toLowerCase().includes(relAdd.query.toLowerCase())))
    : [];
  function commitRelation() {
    if (!relAdd.pick) return;
    const a = relAdd.pick;
    setRelated(list => [...list, { id: a.id, name: a.name, email: `${a.name.toLowerCase().replace(/[^a-z]+/g,'.')}@mainstage.co`, list: a.sec.split('·')[0].trim(), relation: relAdd.relation }]);
    setRelAdd(null);
  }
  function cycleRelationFor(id) {
    setRelated(list => list.map(r => r.id === id ? { ...r, relation: RELATIONS[(RELATIONS.indexOf(r.relation) + 1) % RELATIONS.length] } : r));
  }

  function create() {
    if (!canCreate) return;
    setToast(true);
    setTimeout(() => setToast(false), 1700);
  }

  /* ----- row renderers ----- */
  function renderRow(it) {
    if (editId === it.id) {
      const isDate = it.scope === 'date';
      const editDates = EVENT_DATES.filter(d => draft.perDate[d.id] != null);
      return (
        <div key={it.id} className="ii-row editing" data-component="ItemInlineEdit">
          <div className="ii-edit-head">
            <span className={`ai-ic ${isDate ? 'date' : 'general'}`}>{ITEM_ICON[it.kind] || <I.ticket/>}</span>
            <div className="ii-main">
              <div className="eh-nm">{it.name}</div>
              <div className="eh-sub">{isDate ? 'Quantity per date' : 'Quantity'}</div>
            </div>
            <span className="eh-cat">{it.cat}</span>
          </div>
          {isDate ? (
            <div className="ii-edit-body">
              {editDates.map(d => (
                <div key={d.id} className="ii-qrow">
                  <span className="ii-qdate"><span className="dot"/><span className="dw">{d.dw}</span><span className="dd">{d.dd}</span></span>
                  <QStep value={draft.perDate[d.id]} onChange={q => setDraftDate(d.id, q)} unit={draft.perDate[d.id] === 1 ? 'unit' : 'units'}/>
                </div>
              ))}
            </div>
          ) : (
            <div className="ii-gqrow">
              <QStep value={draft.qty} onChange={q => setDraft(d => ({ ...d, qty: q }))} unit={draft.qty === 1 ? 'unit' : 'units'}/>
              <span className="lab">General item — not tied to a specific date.</span>
            </div>
          )}
          <div className="ii-edit-foot">
            <button className="btn ghost sm" onClick={cancelEdit}>Cancel</button>
            <span className="grow"/>
            <button className="btn primary sm" onClick={() => saveEdit(it)}>Save item</button>
          </div>
        </div>
      );
    }
    const isDate = it.scope === 'date';
    return (
      <div key={it.id} className="ii-row" data-component="InitialItemRow">
        <span className={`ai-ic ${isDate ? 'date' : 'general'}`}>{ITEM_ICON[it.kind] || <I.ticket/>}</span>
        <div className="ii-main">
          <div className="ii-nm">{it.name}</div>
          <div className="ii-sum">{isDate ? dateSummary(it) : <span>General<span className="x">·</span><span className="qn">{it.qty}</span> {it.qty === 1 ? 'unit' : 'units'}</span>}</div>
        </div>
        <button className="ii-edit-btn" onClick={() => startEdit(it)}>Edit</button>
        <button className="more" onClick={() => setMenu(menu === it.id ? null : it.id)}><I.more/></button>
        {menu === it.id && (
          <div className="row-menu" ref={menuRef}>
            <div className="mi" onClick={() => startEdit(it)}><I.pencil/> Edit quantities</div>
            <div className="sep"/>
            <div className="mi danger" onClick={() => removeItem(it.id)}><I.x/> Remove item</div>
          </div>
        )}
      </div>
    );
  }

  return (
    <FloatingPanel variant="CreateAttendeePane">
      {/* Header */}
      <header className="dp-head compact create-head" data-component="CreateAttendeeHeader">
        <span className="ch-av"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><circle cx="6.5" cy="5.5" r="2.4"/><path d="M2 13c.5-2 2.3-3 4.5-3 .7 0 1.3.1 1.9.3"/><path d="M11.5 9v4M9.5 11h4"/></svg></span>
        <div className="info">
          <div className="ch-nm">Create attendee</div>
          <div className="ch-ctx">
            <span className="gdot"/>
            <span className="evt">Mainstage Fest 2026</span>
            <span className="sepdot">·</span>
            <span className="gl-wrap" ref={glRef}>
              <button type="button" className={`gl-pill ${glOpen ? 'open' : ''}`} onClick={() => setGlOpen(o => !o)}>
                {glist}<span className="ch"><I.chev/></span>
              </button>
              {glOpen && (
                <div className="gl-menu">
                  <div className="gl-h">Add to guestlist</div>
                  {[['Guests', 124], ['Crew', 88], ['Artists', 36], ['Press', 12], ['Sponsors', 24], ['Volunteers', 56]].map(([nm, ct]) => (
                    <div key={nm} className={`gl-item ${nm === glist ? 'on' : ''}`} onClick={() => { setGlist(nm); setGlOpen(false); }}>
                      <span className="gck"><I.check/></span><span className="nm">{nm}</span><span className="ct">{ct}</span>
                    </div>
                  ))}
                </div>
              )}
            </span>
          </div>
        </div>
        <div className="acts">
          <button className="icon-btn bordered" title="Close (Esc)"><I.x/></button>
        </div>
      </header>

      {/* Body */}
      <div className="panel-body">
        <div className="dp-body create-body">

          {/* Identity */}
          <section data-section="identity">
            <div className="dp-sec-h">Identity<span className="grow"/></div>
            <div className="cf-grid">
              <div className="cf-field full">
                <label className="cf-lbl">Name <span className="req">*</span></label>
                <div className="cf-input"><input ref={nameRef} value={name} onChange={e => setName(e.target.value)} placeholder="Lina Brandt" autoComplete="off"/></div>
              </div>
              <div className="cf-field full">
                <label className="cf-lbl">Email</label>
                <div className={`cf-input ${email && !emailValid && emailTouched ? 'invalid' : ''}`}>
                  <span className="ic"><Mail/></span>
                  <input value={email} onChange={e => setEmail(e.target.value)} onBlur={() => setEmailTouched(true)} placeholder="lina@harderagency.de" type="email"/>
                </div>
                {email && !emailValid && emailTouched && <span className="cf-err"><Warn/> Enter a valid email address</span>}
              </div>
            </div>
          </section>

          {/* Quick fields */}
          <section data-section="quick-fields">
            <div className="dp-sec-h">Quick fields<span className="grow"/><span className="meta">Configured for {glist}</span></div>
            <div className="cf-grid">
              <div className="cf-field">
                <label className="cf-lbl">Company</label>
                <div className="cf-input"><input value={company} onChange={e => setCompany(e.target.value)} placeholder="—"/></div>
              </div>
              <div className="cf-field">
                <label className="cf-lbl">Role</label>
                <div className="cf-input"><input value={role} onChange={e => setRole(e.target.value)} placeholder="—"/></div>
              </div>
              <div className="cf-field">
                <label className="cf-lbl">Arrival day</label>
                <CFSelect value={arrival} options={ARRIVAL} onChange={setArrival} placeholder="Not set"/>
              </div>
              <div className="cf-field">
                <label className="cf-lbl">Dietary notes</label>
                <div className="cf-input"><input value={dietary} onChange={e => setDietary(e.target.value)} placeholder="—"/></div>
              </div>
            </div>
          </section>

          {/* Attending dates */}
          <section data-section="dates">
            <div className="dp-sec-h">Attending dates<span className="grow"/><span className="meta">Mainstage Fest 2026 · 3 event days</span></div>
            <div className="sec-help"><span className="ic"><Cal/></span><span>Items can only be assigned for selected dates.</span></div>
            <div className="date-bar">
              <div className="date-pills">
                {EVENT_DATES.map(d => (
                  <button key={d.id} type="button" className={`date-pill ${isSel(d.id) ? 'on' : ''}`} onClick={() => toggleDate(d.id)}>
                    <span className="tick"><I.check/></span>
                    <span className="dlab"><span className="dw">{d.dw}</span><span className="dd">{d.dd}</span></span>
                  </button>
                ))}
              </div>
              <div className="date-foot">
                <span className="date-count"><b>{selDates.length}</b> of 3 days selected</span>
                <span className="grow"/>
                <button type="button" className="date-link" onClick={() => setSelDates(EVENT_DATES.map(d => d.id))}>Select all days</button>
                <button type="button" className="date-link quiet" onClick={() => setSelDates([])}>Clear</button>
              </div>
            </div>
          </section>

          {/* Initial items */}
          <section data-section="items">
            <div className="dp-sec-h">Initial items<span className="grow"/><button className="a" onClick={openAdd}>+ Add item</button></div>
            <div className="sec-help"><span className="ic"><Info/></span><span>Add items now or manage them after the attendee is created.</span></div>

            {items.length === 0 && !add && (
              <button className="ii-add-row" onClick={openAdd}><span className="pl">+</span> Add item</button>
            )}

            {items.length > 0 && (
              <div className="ii-list">
                {generalItems.length > 0 && <div className="ii-grp-lbl">General <span className="ct">{generalItems.length}</span></div>}
                {generalItems.map(renderRow)}
                {dateItems.length > 0 && <div className="ii-grp-lbl">Date-specific <span className="ct">{dateItems.length}</span></div>}
                {dateItems.map(renderRow)}
              </div>
            )}

            {/* collapsed add launcher */}
            {items.length > 0 && !add && (
              <button className="ii-add-row" onClick={openAdd}><span className="pl">+</span> Add item</button>
            )}

            {/* compact inline add (only when opened) */}
            {add && (
              <div className="add-card" data-component="ItemAdd">
                {!add.name ? (
                  <div className="cf-field">
                    <label className="cf-lbl">Item</label>
                    <CFSelect value={add.name} options={ITEM_CATALOG.map(c => c.name)} onChange={pickAddItem} placeholder="Select an item…"/>
                  </div>
                ) : (
                  <div style={{ display: 'contents' }}>
                    <div className="ac-itemhead">
                      <span className={`ai-ic ${addIsDate ? 'date' : 'general'}`}>{ITEM_ICON[addCat.kind] || <I.ticket/>}</span>
                      <div>
                        <div className="ah-nm">{addCat.name}</div>
                        <div className="ah-meta">{addCat.cat}<span className={`scope-tag ${addIsDate ? 'date' : 'general'}`}>{addIsDate ? 'Date-specific' : 'General'}</span></div>
                      </div>
                      <button className="swap" onClick={() => setAdd(a => ({ ...a, name: '' }))}>Change</button>
                    </div>

                    {addIsDate ? (
                      selDatesOrdered.length === 0 ? (
                        <div className="ai-locked"><span className="ic"><Warn/></span><span>Select attending dates before adding date-specific items.</span></div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          <div className="ac-block-lbl">Assign for<span className="grow"/><span className="hint">Quantity per date</span></div>
                          <div className="assign-rows">
                            {selDatesOrdered.map(id => {
                              const on = add.perDate[id] != null;
                              return (
                                <div key={id} className={`assign-row ${on ? 'on' : 'off'}`}>
                                  <span className="ar-date" onClick={() => toggleAddDate(id)}>
                                    <span className="ar-check"><I.check/></span>
                                    <span className="ar-lab"><span className="dw">{dateById(id).dw}</span><span className="dd">{dateById(id).dd}</span></span>
                                  </span>
                                  {on
                                    ? <QStep value={add.perDate[id]} onChange={q => setAddDateQty(id, q)} unit={add.perDate[id] === 1 ? 'unit' : 'units'}/>
                                    : <button className="add-date" onClick={() => toggleAddDate(id)} style={{ height: 26 }}><span className="pl">+</span> Assign</button>}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )
                    ) : (
                      <div className="ii-gqrow" style={{ padding: 0 }}>
                        <QStep value={add.qty} onChange={q => setAdd(a => ({ ...a, qty: q }))} unit={add.qty === 1 ? 'unit' : 'units'}/>
                        <span className="lab">General item — not tied to a specific date.</span>
                      </div>
                    )}
                  </div>
                )}

                <div className="ac-foot">
                  <button className="btn ghost sm" onClick={() => setAdd(null)}>Cancel</button>
                  <span className="grow"/>
                  <button className={`btn primary sm ${addValid ? '' : 'disabled'}`} disabled={!addValid} onClick={commitAdd}>Add item</button>
                </div>
              </div>
            )}

            {items.length > 0 && (
              <div className="ii-sumline"><b>{items.length}</b> item{items.length === 1 ? '' : 's'}<span className="dot"/><b>{totalUnits}</b> unit{totalUnits === 1 ? '' : 's'} staged for creation</div>
            )}
          </section>

          {/* Related attendees */}
          <section data-section="related">
            <div className="dp-sec-h">Related attendees<span className="grow"/><button className="a" onClick={openRelAdd}>+ Add relation</button></div>
            {related.length === 0 && !relAdd && (
              <div className="ai-empty"><span className="grow">No related attendees linked yet.</span><button className="add-inline" onClick={openRelAdd}>+ Add relation</button></div>
            )}
            {related.length > 0 && (
              <div className="aitems">
                {related.map(r => (
                  <div key={r.id} className="aitem" data-component="RelatedRow" style={{ position: 'relative', gridTemplateColumns: '30px 1fr auto auto' }}>
                    <span className="rel-av"><Av name={r.name} size={28}/></span>
                    <div className="info">
                      <div className="nm">{r.name}</div>
                      <div className="meta">{r.email}<span style={{ color: 'var(--text-quiet)', padding: '0 4px' }}>·</span>{r.list}</div>
                    </div>
                    <button className="rel-relsel" onClick={() => cycleRelationFor(r.id)} title="Change relation">{r.relation}<span className="ch"><I.chev/></span></button>
                    <button className="more" onClick={() => setMenu(menu === `rel:${r.id}` ? null : `rel:${r.id}`)}><I.more/></button>
                    {menu === `rel:${r.id}` && (
                      <div className="row-menu" ref={menuRef}>
                        <div className="mi" onClick={() => { cycleRelationFor(r.id); setMenu(null); }}><I.user/> Change relation</div>
                        <div className="sep"/>
                        <div className="mi danger" onClick={() => { setRelated(l => l.filter(x => x.id !== r.id)); setMenu(null); }}><I.x/> Remove relation</div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
            {relAdd && (
              <div className="add-card" data-component="RelationAdd">
                <div className="ac-grid rel">
                  <div className="cf-field">
                    <label className="cf-lbl">Find attendee</label>
                    <div className="cf-input"><span className="ic"><I.search/></span><input autoFocus value={relAdd.query} onChange={e => setRelAdd(s => ({ ...s, query: e.target.value, pick: null }))} placeholder="Search by name or role…"/></div>
                  </div>
                  <div className="cf-field">
                    <label className="cf-lbl">Relation</label>
                    <CFSelect value={relAdd.relation} options={RELATIONS} onChange={v => setRelAdd(s => ({ ...s, relation: v }))}/>
                  </div>
                </div>
                {relAdd.query.trim() && !relAdd.pick && (
                  relMatches.length > 0 ? (
                    <div className="rel-results">
                      {relMatches.slice(0, 4).map(a => (
                        <button key={a.id} className="rel-result" onClick={() => setRelAdd(s => ({ ...s, pick: a }))}>
                          <Av name={a.name} size={28}/>
                          <div><div className="nm">{a.name}</div><div className="meta">{a.sec}<span className="sep">·</span>{a.id}</div></div>
                          <span style={{ color: 'var(--text-quiet)' }}><I.plus/></span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="rel-nomatch"><div className="t">No attendee found</div><div className="s">Create them first, then link the relation here.</div></div>
                  )
                )}
                {relAdd.pick && (
                  <div className="rel-result" style={{ cursor: 'default', borderColor: 'rgba(94,106,210,0.4)', background: 'var(--accent-soft)' }}>
                    <Av name={relAdd.pick.name} size={28}/>
                    <div><div className="nm">{relAdd.pick.name}</div><div className="meta">{relAdd.relation}<span className="sep">·</span>{relAdd.pick.sec}</div></div>
                    <button className="icon-btn" onClick={() => setRelAdd(s => ({ ...s, pick: null }))}><I.x/></button>
                  </div>
                )}
                <div className="ac-foot">
                  <button className="btn ghost sm" onClick={() => setRelAdd(null)}>Cancel</button>
                  <span className="grow"/>
                  <button className={`btn primary sm ${relAdd.pick ? '' : 'disabled'}`} disabled={!relAdd.pick} onClick={commitRelation}>Add relation</button>
                </div>
              </div>
            )}
          </section>

          {/* Internal note */}
          <section data-section="note" style={{ marginBottom: 4 }}>
            <div className="dp-sec-h">Internal note<span className="grow"/><span className="meta" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Shield/> Visible to your team only</span></div>
            {!noteOpen && !note ? (
              <button className="note-collapsed" onClick={() => { setNoteOpen(true); setTimeout(() => noteRef.current && noteRef.current.focus(), 0); }}>Add internal note…</button>
            ) : (
              <div>
                <textarea ref={noteRef} className="note-area" value={note} onChange={e => setNote(e.target.value)} onBlur={() => { if (!note.trim()) setNoteOpen(false); }} placeholder="Context for the access team — special handling, approvals, history…"/>
                <div className="note-foot"><Shield/> Only your workspace team can see internal notes.</div>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Footer */}
      <div className="actbar" data-component="CreateActionBar">
        <button className="btn ghost">Cancel</button>
        {items.length > 0 && <span className="staged-sum"><b>{items.length}</b> items · <b>{totalUnits}</b> units will be added</span>}
        <span className="grow"/>
        <label className="check-line"><input type="checkbox" checked={addAnother} onChange={e => setAddAnother(e.target.checked)}/> Create another after saving</label>
        <button className={`btn primary ${canCreate ? '' : 'disabled'}`} disabled={!canCreate} onClick={create}>{addAnother ? 'Create & add another' : 'Create attendee'}</button>
      </div>

      <div className={`toast ${toast ? 'show' : ''}`}><span className="tk"><I.check/></span><span><b>Attendee created.</b> Added to {glist}.</span></div>
    </FloatingPanel>
  );
};

/* ───────── Compact queue row ───────── */
const QueueRow = ({ a }) => (
  <div className="ar" data-component="AttendeeRow" data-variant="Default" style={{ gridTemplateColumns: '22px 14px minmax(0,1fr) auto' }}>
    <span className="chk"/>
    <StatusIcon status={a.status}/>
    <div className="title">
      <Av name={a.name}/>
      <span className="nm">{a.name}</span>
      <span className="sec" style={{ display: 'block', maxWidth: 130 }}>· {a.sec.split('·')[0].trim()}</span>
    </div>
    <div className="ar-end">
      {a.items.slice(0, 2).map(k => <Meta key={k} kind={k}/>)}
      <span className="date">{a.date}</span>
    </div>
  </div>
);

const DraftRow = ({ name, glist }) => (
  <div className="ar draft" data-component="AttendeeRow" data-variant="Draft" style={{ gridTemplateColumns: '22px 14px minmax(0,1fr) auto' }}>
    <span className="chk"/>
    <StatusIcon status="pending"/>
    <div className="title">
      <span className="av-dashed" style={{ width: 22, height: 22, fontSize: 9, fontWeight: 600, flex: '0 0 22px' }}><I.plus/></span>
      <span className="nm">{name || 'New attendee'}</span>
      <span className="sec" style={{ maxWidth: 120 }}>· {glist}</span>
    </div>
    <div className="ar-end">
      <span className="draft-tag">Draft · unsaved</span>
    </div>
  </div>
);

/* ───────── App shell ───────── */
const App = () => {
  const [draftName, setDraftName] = useState('Lina Brandt');
  return (
    <div className="att">
      <div className="shell split create-shell" data-component="AppShell" data-variant="CreateWorkspace">
        <EventSidebar variant="ActiveAttendees"/>
        <div className="main create-main" style={{ display: 'grid', gridTemplateColumns: 'var(--queue-width) 1fr', gap: 14 }}>
          <FloatingPanel variant="QueuePanel">
            <div className="queue-panel" style={{ display: 'flex', flexDirection: 'column', minHeight: 0, height: '100%' }}>
              <PanelTopbar
                variant="DesktopQueue"
                crumbs={[{ label: 'Attendees' }, { label: 'Guests', active: true }]}
                count={10}
                right={<button className="icon-btn" title="More"><I.more/></button>}
              />
              <AttendeesToolbar variant="DesktopWithActiveFilters" activeFilters={[{ k: 'Status', label: 'Pending', dot: 'pending' }]}/>
              <div className="panel-body">
                <div className="ag-list">
                  {GROUPS.map((g, gi) => (
                    <AttendeeGroup key={g.key} group={gi === 0 ? { ...g, count: g.count + 1 } : g} collapsed={g.key === 'issued' || g.key === 'checked-in'}>
                      {gi === 0 && <DraftRow name={draftName} glist="Guests"/>}
                      {g.ids.map(id => <QueueRow key={id} a={byId(id)}/>)}
                    </AttendeeGroup>
                  ))}
                </div>
              </div>
            </div>
          </FloatingPanel>

          <CreatePane onName={setDraftName}/>
        </div>
      </div>
    </div>
  );
};

ReactDOM.createRoot(document.getElementById('root')).render(<App/>);
