// attendees-create-pane.jsx
// Canvas-native "Create attendee" experience.
// Reuses primitives from attendees-canvas-components.jsx (I, byId, GROUPS,
// ATTENDEES, Av, StatusBadge, StatusIcon, Meta, EventSidebar, FloatingPanel,
// PanelTopbar, AttendeesToolbar, AttendeeGroup, META) via window globals.
// The create pane replaces the detail pane in the split workspace.

const { useState, useRef, useEffect, Fragment } = React;

// ───────── Local icons not in the canvas set ─────────
const Mail  = () => <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="1.5" y="2.8" width="11" height="8.4" rx="1.4"/><path d="M2 4l5 3.4L12 4" strokeLinejoin="round"/></svg>;
const Phone = () => <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"><path d="M2.5 3.2c0-.5.4-.9.9-.9h1.5c.4 0 .7.3.8.6l.6 1.9c.1.3 0 .7-.3.9l-.9.7c.6 1.2 1.6 2.2 2.8 2.8l.7-.9c.2-.3.6-.4.9-.3l1.9.6c.3.1.6.4.6.8v1.5c0 .5-.4.9-.9.9C6.4 12.6 2 8.2 2 3.2z"/></svg>;
const Info  = () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="6" cy="6" r="4.6"/><path d="M6 5.4v3M6 3.8v.05" strokeLinecap="round"/></svg>;
const Warn  = () => <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="5.5" cy="5.5" r="4.4"/><path d="M5.5 3.4v2.8M5.5 7.7v.05" strokeLinecap="round"/></svg>;
const Shield= () => <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3"><path d="M6 1.2l3.6 1.3v3c0 2.3-1.6 4-3.6 4.6C4 9.5 2.4 7.8 2.4 5.5v-3L6 1.2z" strokeLinejoin="round"/></svg>;

// ───────── Outside-click hook ─────────
function useOutside(onClose) {
  const ref = useRef(null);
  useEffect(() => {
    function h(e) { if (ref.current && !ref.current.contains(e.target)) onClose(); }
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  return ref;
}

// ───────── Lightweight select (canvas-styled) ─────────
const CFSelect = ({ value, options, onChange, placeholder = 'Not set', icon }) => {
  const [open, setOpen] = useState(false);
  const ref = useOutside(() => setOpen(false));
  const isPh = !value || value === placeholder;
  return (
    <div className="cf-selwrap" ref={ref}>
      <button type="button" className={`cf-select ${isPh ? 'ph' : ''} ${open ? 'open' : ''}`} onClick={() => setOpen(o => !o)}>
        <span className="v">{icon && <span className="ic">{icon}</span>}{value || placeholder}</span>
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

// ───────── Field catalog ─────────
const ARRIVAL = ['Not set', 'Thu · Jun 18', 'Fri · Jun 19', 'Sat · Jun 20', 'Sun · Jun 21'];
const SHIFT   = ['Not set', 'Morning', 'Afternoon', 'Evening', 'Overnight'];

// Base quick fields per guestlist — demonstrates "configurable per type/list".
const BASE_QF = {
  Guests:     [f('company', 'Company'), f('role', 'Role'), sel('arrival', 'Arrival day', ARRIVAL), f('dietary', 'Dietary notes', { full: true })],
  Crew:       [f('dept', 'Department'), f('role', 'Role'), sel('arrival', 'Arrival day', ARRIVAL), sel('shift', 'Shift', SHIFT)],
  Artists:    [f('project', 'Project / act'), f('role', 'Role'), sel('arrival', 'Arrival day', ARRIVAL), f('dietary', 'Dietary notes', { full: true })],
  Press:      [f('outlet', 'Outlet'), f('role', 'Role'), sel('arrival', 'Arrival day', ARRIVAL), f('dietary', 'Dietary notes', { full: true })],
  Sponsors:   [f('company', 'Company'), f('role', 'Role'), sel('arrival', 'Arrival day', ARRIVAL), f('dietary', 'Dietary notes', { full: true })],
  Volunteers: [f('team', 'Team'), f('role', 'Role'), sel('arrival', 'Arrival day', ARRIVAL), sel('shift', 'Shift', SHIFT)],
};

// Optional fields that can be added via chips.
const OPTIONAL = {
  phone:     { label: 'Phone', icon: <Phone/>, ph: '+49 30 …' },
  pronouns:  { label: 'Pronouns', ph: 'they / them' },
  tshirt:    { label: 'T-shirt size', type: 'select', options: ['XS', 'S', 'M', 'L', 'XL', 'XXL'] },
  emergency: { label: 'Emergency contact', ph: 'Name · phone', full: true },
  booking:   { label: 'Booking ref', icon: <I.cred/>, ph: 'BKG-0000' },
  plate:     { label: 'License plate', ph: 'B-MS 1234' },
  allergies: { label: 'Allergies', ph: 'Nuts, shellfish …', full: true },
};
const PRIMARY_CHIPS = ['phone', 'pronouns', 'tshirt', 'emergency', 'booking'];
const EXTRA_CHIPS   = ['plate', 'allergies'];

function f(key, label, opts = {})  { return { key, label, type: 'text', ...opts }; }
function sel(key, label, options)  { return { key, label, type: 'select', options }; }

// ───────── Item catalog ─────────
const ITEM_CATALOG = [
  { kind: 'vip',     name: 'VIP credential', cat: 'Credential', detail: 'Tier 1 · Backstage A' },
  { kind: 'parking', name: 'Parking pass',   cat: 'Vehicle',    detail: 'Lot A' },
  { kind: 'meal',    name: 'Meal voucher',   cat: 'Catering',   detail: 'Catering deck' },
  { kind: 'cred',    name: 'Crew pass',      cat: 'Credential', detail: 'All zones' },
  { kind: 'pass',    name: 'Day pass',       cat: 'Ticket',     detail: 'Single day' },
];
const SCOPES = ['Whole event', 'Sat · Jun 20', 'Sun · Jun 21'];
const RELATIONS = ['Plus-one', 'Manager', 'Driver', 'Assistant', 'Entourage', 'Family', 'Other'];

let uid = 100;

// ───────── Create pane ─────────
const CreatePane = ({ onName }) => {
  const [glist, setGlist] = useState('Guests');
  const [glOpen, setGlOpen] = useState(false);
  const glRef = useOutside(() => setGlOpen(false));

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);

  const [vals, setVals] = useState({});                 // quick-field values
  const [extra, setExtra] = useState([]);               // added optional field keys
  const [showAll, setShowAll] = useState(false);

  const [items, setItems] = useState([
    { id: ++uid, kind: 'vip', name: 'VIP credential', cat: 'Credential', qty: 1, scope: 'Whole event', status: 'pending' },
  ]);
  const [itemAdd, setItemAdd] = useState(null);         // { name, qty, scope } | null

  const [related, setRelated] = useState([
    { id: 'AT-1247', name: 'Marcus Brandt', email: 'm.brandt@partners.fm', list: 'Crew', status: 'pending', relation: 'Plus-one' },
  ]);
  const [relAdd, setRelAdd] = useState(null);           // { query, pick, relation } | null

  const [menu, setMenu] = useState(null);               // 'item:ID' | 'rel:ID'
  const menuRef = useOutside(() => setMenu(null));

  const [note, setNote] = useState('');
  const [noteOpen, setNoteOpen] = useState(false);
  const noteRef = useRef(null);

  const [addAnother, setAddAnother] = useState(false);
  const [toast, setToast] = useState(false);
  const nameRef = useRef(null);

  // Push the live name up to the queue draft row
  useEffect(() => { onName(name.trim()); }, [name]);

  const baseFields = BASE_QF[glist] || BASE_QF.Guests;
  const baseKeys = new Set(baseFields.map(b => b.key));
  const extraFields = extra
    .filter(k => !baseKeys.has(k))
    .map(k => ({ key: k, label: OPTIONAL[k].label, type: OPTIONAL[k].type || 'text', options: OPTIONAL[k].options, icon: OPTIONAL[k].icon, ph: OPTIONAL[k].ph, full: OPTIONAL[k].full, removable: true }));
  const fields = [...baseFields, ...extraFields];

  const availableChips = [...PRIMARY_CHIPS, ...(showAll ? EXTRA_CHIPS : [])].filter(k => !extra.includes(k) && !baseKeys.has(k));
  const hiddenCount = EXTRA_CHIPS.filter(k => !extra.includes(k) && !baseKeys.has(k)).length;

  const emailValid = !email.trim() || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim());
  const canCreate = !!name.trim() && emailValid;

  function setVal(k, v) { setVals(s => ({ ...s, [k]: v })); }
  function addField(k) { setExtra(e => [...e, k]); }
  function removeField(k) { setExtra(e => e.filter(x => x !== k)); setVals(s => { const n = { ...s }; delete n[k]; return n; }); }

  function reset() {
    setName(''); setEmail(''); setEmailTouched(false);
    setVals({}); setExtra([]); setShowAll(false);
    setItems([]); setItemAdd(null);
    setRelated([]); setRelAdd(null);
    setNote(''); setNoteOpen(false);
    setMenu(null);
    setTimeout(() => nameRef.current && nameRef.current.focus(), 0);
  }

  function create() {
    if (!canCreate) return;
    setToast(true);
    setTimeout(() => setToast(false), 1700);
    if (addAnother) reset();
  }

  // ----- item add helpers -----
  function openItemAdd() { setItemAdd({ name: '', qty: 1, scope: 'Whole event' }); }
  function commitItem() {
    const sel = ITEM_CATALOG.find(c => c.name === itemAdd.name);
    if (!sel) return;
    setItems(list => [...list, { id: ++uid, kind: sel.kind, name: sel.name, cat: sel.cat, qty: itemAdd.qty, scope: itemAdd.scope, status: 'pending' }]);
    setItemAdd(null);
  }

  // ----- relation add helpers -----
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
    setRelated(list => [...list, { id: a.id, name: a.name, email: emailFor(a), list: a.sec.split('·')[0].trim(), status: a.status, relation: relAdd.relation }]);
    setRelAdd(null);
  }
  function cycleRelationFor(id) {
    setRelated(list => list.map(r => {
      if (r.id !== id) return r;
      const i = RELATIONS.indexOf(r.relation);
      return { ...r, relation: RELATIONS[(i + 1) % RELATIONS.length] };
    }));
  }

  const itemValid = itemAdd && itemAdd.name && itemAdd.qty > 0 && itemAdd.scope;

  return (
    <FloatingPanel variant="CreateAttendeePane">
      {/* Header — mirrors AttendeeDetailHeader / dp-head */}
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
                  {[['Guests', 124], ['Crew', 88], ['Artists', 36], ['Press', 12], ['Sponsors', 24], ['Volunteers', 56]].map(([name, ct]) => (
                    <div key={name} className={`gl-item ${name === glist ? 'on' : ''}`} onClick={() => { setGlist(name); setGlOpen(false); }}>
                      <span className="gck"><I.check/></span><span className="nm">{name}</span><span className="ct">{ct}</span>
                    </div>
                  ))}
                </div>
              )}
            </span>
          </div>
        </div>
        <div className="acts">
          <button className="icon-btn bordered" title="Close (Esc)" onClick={reset}><I.x/></button>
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
              {fields.map(fl => (
                <div key={fl.key} className={`cf-field ${fl.full ? 'full' : ''}`}>
                  <label className="cf-lbl">
                    {fl.label}
                    <span className="grow"/>
                    {fl.removable && <span className="rm" onClick={() => removeField(fl.key)}><I.x/> Remove</span>}
                  </label>
                  {fl.type === 'select'
                    ? <CFSelect value={vals[fl.key]} options={fl.options} onChange={v => setVal(fl.key, v)} placeholder="Not set"/>
                    : <div className="cf-input">{fl.icon && <span className="ic">{fl.icon}</span>}<input value={vals[fl.key] || ''} onChange={e => setVal(fl.key, e.target.value)} placeholder={fl.ph || '—'}/></div>}
                </div>
              ))}
            </div>
            <div className="cf-addrow">
              <span className="lab">Add field</span>
              {availableChips.map(k => (
                <button key={k} className="cf-chip" onClick={() => addField(k)}><span className="pl">+</span> {OPTIONAL[k].label}</button>
              ))}
              {hiddenCount > 0 && !showAll && <button className="cf-showall" onClick={() => setShowAll(true)}>Show all fields</button>}
            </div>
          </section>

          {/* Assigned items */}
          <section data-section="items">
            <div className="dp-sec-h">Assigned items<span className="grow"/><button className="a" onClick={openItemAdd}>+ Add item</button></div>
            {items.length === 0 && !itemAdd && (
              <div className="soft-empty"><span className="grow">No items assigned yet.</span><button className="add-inline" onClick={openItemAdd}>+ Add item</button></div>
            )}
            {items.length > 0 && (
              <div className="aitems">
                {items.map(it => (
                  <div key={it.id} className="aitem" data-component="AssignedItemRow" style={{ position: 'relative' }}>
                    <span className="ic">{(META[it.kind] && META[it.kind].ic) || <I.ticket/>}</span>
                    <div className="info">
                      <div className="nm"><span className="q">{it.qty}×</span> {it.name}</div>
                      <div className="meta">{it.cat}<b style={{ fontWeight: 400 }}> · </b>{it.scope}<b style={{ fontWeight: 400 }}> · </b>Not issued</div>
                    </div>
                    <StatusBadge status={it.status}/>
                    <button className="more" onClick={() => setMenu(menu === `item:${it.id}` ? null : `item:${it.id}`)}><I.more/></button>
                    {menu === `item:${it.id}` && (
                      <div className="row-menu" ref={menuRef}>
                        <div className="mi" onClick={() => setMenu(null)}><I.edit/> Edit item</div>
                        <div className="sep"/>
                        <div className="mi danger" onClick={() => { setItems(l => l.filter(x => x.id !== it.id)); setMenu(null); }}><I.x/> Remove</div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
            {itemAdd && (
              <div className="add-card" data-component="ItemAdd">
                <div className="ac-grid items">
                  <div className="cf-field">
                    <label className="cf-lbl">Item</label>
                    <CFSelect value={itemAdd.name} options={ITEM_CATALOG.map(c => c.name)} onChange={v => setItemAdd(s => ({ ...s, name: v }))} placeholder="Select item"/>
                  </div>
                  <div className="cf-field">
                    <label className="cf-lbl">Quantity</label>
                    <div className="stepper">
                      <button onClick={() => setItemAdd(s => ({ ...s, qty: Math.max(1, s.qty - 1) }))} disabled={itemAdd.qty <= 1}>−</button>
                      <span className="v">{itemAdd.qty}</span>
                      <button onClick={() => setItemAdd(s => ({ ...s, qty: s.qty + 1 }))}>+</button>
                    </div>
                  </div>
                </div>
                <div className="cf-field">
                  <label className="cf-lbl">Scope</label>
                  <div className="scope-pills">
                    {SCOPES.map(s => <button key={s} className={`scope-pill ${itemAdd.scope === s ? 'on' : ''}`} onClick={() => setItemAdd(st => ({ ...st, scope: s }))}>{s}</button>)}
                  </div>
                </div>
                <div className="ac-helper"><span className="ic"><Info/></span><span>Creates <b>{itemAdd.qty} {itemAdd.name || 'item'}{itemAdd.qty > 1 ? 's' : ''}</b> for <b>{itemAdd.scope}</b>. Items added here are approved with the attendee.</span></div>
                <div className="ac-foot">
                  <button className="btn ghost sm" onClick={() => setItemAdd(null)}>Cancel</button>
                  <span className="grow"/>
                  <button className={`btn primary sm ${itemValid ? '' : 'disabled'}`} disabled={!itemValid} onClick={commitItem}>Add item</button>
                </div>
              </div>
            )}
          </section>

          {/* Related attendees */}
          <section data-section="related">
            <div className="dp-sec-h">Related attendees<span className="grow"/><button className="a" onClick={openRelAdd}>+ Add relation</button></div>
            {related.length === 0 && !relAdd && (
              <div className="soft-empty"><span className="grow">No related attendees linked yet.</span><button className="add-inline" onClick={openRelAdd}>+ Add relation</button></div>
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
                <div className="ac-helper"><span className="ic"><Info/></span><span>Related attendees stay separate records and are linked to this one.</span></div>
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
              <Fragment>
                <textarea ref={noteRef} className="note-area" value={note} onChange={e => setNote(e.target.value)} onBlur={() => { if (!note.trim()) setNoteOpen(false); }} placeholder="Context for the access team — special handling, approvals, history…"/>
                <div className="note-foot"><Shield/> Only your workspace team can see internal notes.</div>
              </Fragment>
            )}
          </section>
        </div>
      </div>

      {/* Footer — mirrors DetailActionBar */}
      <div className="actbar" data-component="CreateActionBar">
        <button className="btn ghost" onClick={reset}>Cancel</button>
        <span className="grow"/>
        <label className="check-line"><input type="checkbox" checked={addAnother} onChange={e => setAddAnother(e.target.checked)}/> Create another after saving</label>
        <button className={`btn primary ${canCreate ? '' : 'disabled'}`} disabled={!canCreate} onClick={create}>{addAnother ? 'Create & add another' : 'Create attendee'}</button>
      </div>

      {toast && <div className="toast show"><span className="tk"><I.check/></span><span><b>Attendee created.</b> Added to {glist}.</span></div>}
      {!toast && <div className="toast"><span className="tk"><I.check/></span><span><b>Attendee created.</b></span></div>}
    </FloatingPanel>
  );
};

function emailFor(a) {
  const slug = a.name.toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.|\.$/g, '');
  return `${slug}@mainstage.co`;
}

// ───────── Compact queue row (matches AttendeeRowQueue from product frames) ─────────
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

// ───────── App shell ─────────
const App = () => {
  const [draftName, setDraftName] = useState('');
  const [glistName] = useState('Guests');

  return (
    <div className="att">
      <div className="shell split create-shell" data-component="AppShell" data-variant="CreateWorkspace">
        <EventSidebar variant="ActiveAttendees"/>
        <div className="main create-main" style={{ display: 'grid', gridTemplateColumns: 'var(--queue-width) 1fr', gap: 14 }}>

          {/* Queue — live context, fully visible (no modal scrim) */}
          <FloatingPanel variant="QueuePanel" style={{}}>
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
                      {gi === 0 && <DraftRow name={draftName} glist={glistName}/>}
                      {g.ids.map(id => <QueueRow key={id} a={byId(id)}/>)}
                    </AttendeeGroup>
                  ))}
                </div>
              </div>
            </div>
          </FloatingPanel>

          {/* Create pane — the detail pane's twin */}
          <CreatePane onName={setDraftName}/>
        </div>
      </div>
    </div>
  );
};

ReactDOM.createRoot(document.getElementById('root')).render(<App/>);
