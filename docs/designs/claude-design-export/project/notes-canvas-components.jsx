// notes-canvas-components.jsx
// Notes / Remarks primitives for the Attendoor attendee detail view.
// Depends on attendees-canvas-components.jsx (Av, I) + attendees-canvas.css
// + notes-canvas.css. Everything is exposed on window for the frame files.

// ───────── Notes-specific icons ─────────
const NI = {
  lock:   () => <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="2.5" y="5.5" width="7" height="5" rx="1.2"/><path d="M4 5.5V4a2 2 0 014 0v1.5"/></svg>,
  lockSm: () => <svg width="9" height="9" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="2.5" y="5.5" width="7" height="5" rx="1.2"/><path d="M4 5.5V4a2 2 0 014 0v1.5"/></svg>,
  eyeOff: () => <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"><path d="M2 7s1.8-3.2 5-3.2c.7 0 1.3.1 1.9.3M11.4 5.2c.4.7.6 1.2.6 1.2s-1.8 3.2-5 3.2c-.8 0-1.5-.2-2.1-.5"/><path d="M5.6 5.6a2 2 0 002.8 2.8"/><path d="M2 2l8 8"/></svg>,
  trash:  () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"><path d="M2.5 3.5h7M4.5 3.5V2.5h3v1M3.3 3.5l.4 6a1 1 0 001 .9h2.6a1 1 0 001-.9l.4-6"/></svg>,
  pencil: () => <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"><path d="M2 8.5V10h1.5l5-5L7 3.5l-5 5z"/><path d="M6.5 4L8 5.5"/></svg>,
  shield: () => <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3"><path d="M7 1.6l4 1.4v3.2c0 2.7-1.8 4.4-4 5.2-2.2-.8-4-2.5-4-5.2V3l4-1.4z"/><path d="M5.3 7l1.2 1.2L9 5.7"/></svg>,
  info:   () => <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3"><circle cx="7" cy="7" r="5.2"/><path d="M7 6.2v3.2M7 4.6v.1" strokeLinecap="round"/></svg>,
  at:     () => <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.2"><circle cx="6" cy="6" r="2"/><path d="M8 6v.8a1.3 1.3 0 002.3.8M8 4.4A4 4 0 102 9.6"/></svg>,
  chevDown:() => <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M2.5 4l2.5 2.5L7.5 4"/></svg>,
  chevUp: () => <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M2.5 6L5 3.5L7.5 6"/></svg>,
};

// ───────── Sample internal note authors ─────────
const NOTE_TEAM = {
  jules:  { name: 'Jules Renner',  role: 'Access Lead' },
  dpark:  { name: 'Daniel Park',   role: 'Credentials' },
  areyes: { name: 'Ana Reyes',     role: 'Production' },
  mchen:  { name: 'Mia Chen',      role: 'Safety & Ops' },
};

// Notes attached to Lina Brandt (AT-1248). Ordered newest-first.
const LINA_NOTES = [
  {
    id: 'NR-04', who: 'areyes', time: 'Today · 14:08',
    body: 'Dietary confirmed: vegetarian, no nuts. Catering deck notified for all three days — voucher batch already reflects this.',
  },
  {
    id: 'NR-03', who: 'dpark', time: 'Jun 13 · 16:47', edited: 'Edited Jun 13 · 17:02',
    body: 'Keep her parking together with her brother Marcus (AT-1247) in Lot A — they\u2019re arriving in one vehicle on Jun 18 at 09:00.',
    ref: { kind: 'related', label: 'Marcus Brandt · AT-1247' },
  },
  {
    id: 'NR-02', who: 'jules', time: 'Jun 14 · 10:32',
    body: 'Tier-1 backstage is required — production confirmed she runs stage-left for the headline set. Do not issue a standard crew pass; she needs the VIP credential with riser access.',
  },
];

// A long, sensitive remark used in the "scale" frame.
const LONG_NOTE = {
  id: 'NR-05', who: 'mchen', time: 'Today · 09:12',
  body: 'Heads up for the on-site team: Lina raised a safety concern about last year\u2019s stage-left riser. Production has rebuilt it to spec and walked her through the changes during the site visit, so this is resolved — but she asked that only the core crew be briefed and that it stays off any shared runsheet. Please don\u2019t forward this in attendee-facing comms. If she flags anything during load-in, escalate to me directly and I\u2019ll coordinate with the build team.',
};

// ───────── Internal-only pill ─────────
const InternalPill = ({ size, label = 'Internal only' }) => (
  <span className={`internal-pill ${size === 'sm' ? 'sm' : ''} ${size === 'tab' ? 'tab' : ''}`} data-component="InternalPill" data-variant={size || 'default'}>
    <span className="ic"><NI.lockSm/></span>{label}
  </span>
);

// ───────── Privacy banner ─────────
const PrivacyBanner = ({ variant = 'default' }) => (
  <div className="privacy-banner" data-component="PrivacyBanner" data-variant={variant}>
    <span className="ic"><NI.lock/></span>
    <div className="txt">
      <b>Internal only.</b> Visible to workspace members with attendee access. Notes are never shown to the attendee and are excluded from briefings, email, exports and shared links.
    </div>
  </div>
);

// ───────── Notes tab strip (Overview · Items · Notes/Remarks · Activity) ─────────
// `hideNotes` renders the external-facing strip with no Notes tab.
const NotesTabBar = ({ active = 'Notes', counts = {}, hideNotes = false, ghostNotes = false }) => (
  <nav className="dp-tabs" data-component="DetailTabs" data-variant={hideNotes ? 'ExternalNoNotes' : `${active}Active`}>
    <span className={`dp-tab ${active === 'Overview' ? 'active' : ''}`}>Overview</span>
    <span className={`dp-tab ${active === 'Items' ? 'active' : ''}`}>Items{counts.items ? <span className="ct">{counts.items}</span> : null}</span>
    {!hideNotes && !ghostNotes && (
      <span className={`dp-tab ${active === 'Notes' ? 'active' : ''}`}>
        Notes / Remarks
        <span className="lockmini"><NI.lockSm/></span>
        {counts.notes ? <span className="ct">{counts.notes}</span> : null}
      </span>
    )}
    {ghostNotes && (
      <span className="tab-ghost" title="Hidden in external context">
        Notes / Remarks<span className="lockmini"><NI.lockSm/></span>
        <span className="strike"/>
      </span>
    )}
    <span className={`dp-tab ${active === 'Activity' ? 'active' : ''}`}>Activity{counts.activity ? <span className="ct">{counts.activity}</span> : null}</span>
  </nav>
);

// ───────── Composer ─────────
const NoteComposer = ({ focused = false, value, placeholder = 'Add an internal note for the access team…', disabled = false }) => (
  <div className={`note-composer ${focused ? 'focused' : ''}`} data-component="NoteComposer" data-state={focused ? 'focused' : 'idle'}>
    <div className={`editor ${value ? '' : 'placeholder'}`}>{value || placeholder}</div>
    <div className="foot">
      <span className="hint"><span className="lock"><NI.lockSm/></span> Visible to your team only</span>
      <span className="grow"/>
      <button className="btn sm ghost">Cancel</button>
      <button className={`btn sm primary ${value ? '' : 'disabled'}`} disabled={!value}>Add note</button>
    </div>
  </div>
);

// ───────── Note overflow menu (for interaction-state frames) ─────────
const NoteMenu = () => (
  <div className="pop note-pop" data-component="NoteMenu">
    <div className="pop-item"><span className="pchk" style={{ border: 0 }}><NI.pencil/></span><span className="nm">Edit note</span></div>
    <div className="pop-item"><span className="pchk" style={{ border: 0 }}><I.link/></span><span className="nm">Copy text</span></div>
    <div className="pop-divider"/>
    <div className="pop-item" style={{ color: 'var(--status-declined)' }}><span className="pchk" style={{ border: 0 }}><NI.trash/></span><span className="nm">Delete note</span></div>
  </div>
);

// ───────── Note card ─────────
// mode: 'view' | 'edit' | 'readonly'
const NoteCard = ({ note, mode = 'view', clamp = false, showMore = false, menuOpen = false }) => {
  const author = NOTE_TEAM[note.who] || { name: note.who, role: '' };

  if (mode === 'edit') {
    return (
      <div className="note editing" data-component="NoteCard" data-state="editing">
        <div className="note-top">
          <Av name={author.name} size={28}/>
          <div className="note-id">
            <span className="note-author">{author.name}</span>
            <span className="note-role">{author.role}</span>
          </div>
          <div className="note-meta"><span className="note-time">{note.time}</span></div>
        </div>
        <div className="edit-area">
          <div className="editor" contentEditable suppressContentEditableWarning>{note.body}</div>
        </div>
        <div className="edit-foot">
          <button className="del"><NI.trash/> Delete</button>
          <span className="grow"/>
          <button className="btn sm ghost">Cancel</button>
          <button className="btn sm primary">Save</button>
        </div>
      </div>
    );
  }

  const ro = mode === 'readonly';
  return (
    <div className={`note ${ro ? 'readonly' : ''}`} data-component="NoteCard" data-state={ro ? 'readonly' : 'view'}>
      <div className="note-top">
        <Av name={author.name} size={28}/>
        <div className="note-id">
          <span className="note-author">{author.name}</span>
          <span className="note-role">{author.role}</span>
        </div>
        <div className="note-meta">
          {note.edited && <span className="note-edited" title={note.edited}>Edited</span>}
          <span className="note-time">{note.time}</span>
          {!ro && (
            <div className="note-actions">
              <button className="btn-mini" title="Edit"><NI.pencil/></button>
              <button className="btn-mini" title="More"><I.more/></button>
            </div>
          )}
        </div>
      </div>
      <div className={`note-body ${clamp ? 'clamp' : ''}`}>{note.body}</div>
      {showMore && <span className="note-more">Show more <NI.chevDown/></span>}
      {note.ref && (
        <div className="note-foot-tags">
          <span className="note-ref"><span className="ic"><I.users/></span>{note.ref.label}</span>
        </div>
      )}
      {menuOpen && <NoteMenu/>}
    </div>
  );
};

// ───────── Read-only notice ─────────
const ReadOnlyNotice = () => (
  <div className="ro-notice" data-component="ReadOnlyNotice">
    <span className="ic"><NI.lock/></span>
    <div className="t">
      <b>You have read-only access to attendee notes.</b>
      <div className="sub">Ask an event admin for the <b style={{ fontWeight: 600 }}>Notes: edit</b> permission to add or change notes.</div>
    </div>
  </div>
);

// ───────── Notes tab body (the whole tab content) ─────────
// variant: 'editable' | 'empty' | 'readonly'
const NotesTabBody = ({ variant = 'editable', notes = LINA_NOTES }) => {
  if (variant === 'empty') {
    return (
      <div className="dp-body nt-surface" data-component="NotesTabBody" data-variant="empty">
        <div>
          <div className="nt-head">
            <span className="ttl">Notes / Remarks</span>
            <InternalPill/>
            <span className="grow"/>
          </div>
          <div className="empty" style={{ padding: '34px 20px' }}>
            <div className="ic-wrap"><NI.lock/></div>
            <div className="ttl">No internal notes yet</div>
            <div className="sub">Add a private note to share context with the rest of the access team — arrival quirks, special handling, things that shouldn\u2019t reach the attendee.</div>
            <div className="acts"><button className="btn sm primary"><I.plus/> Add the first note</button></div>
          </div>
        </div>
      </div>
    );
  }

  const ro = variant === 'readonly';
  return (
    <div className="dp-body nt-surface" data-component="NotesTabBody" data-variant={variant}>
      <div>
        <div className="nt-head">
          <span className="ttl">Notes / Remarks</span>
          <InternalPill/>
          {ro && <span className="internal-pill" style={{ background: 'var(--panel-bg-3)', color: 'var(--text-muted)', borderColor: 'var(--border-2)' }}><span className="ic" style={{ color: 'var(--text-muted)' }}><NI.eyeOff/></span>Read-only</span>}
          <span className="grow"/>
          <span className="ct">{notes.length} notes</span>
        </div>
        {!ro && <NoteComposer/>}
        <div className="notes-list" style={{ marginTop: ro ? 4 : 14 }}>
          {notes.map((n, i) => <NoteCard key={n.id} note={n} mode={ro ? 'readonly' : 'view'}/>)}
        </div>
      </div>
    </div>
  );
};

Object.assign(window, {
  NI, NOTE_TEAM, LINA_NOTES, LONG_NOTE,
  InternalPill, PrivacyBanner, NotesTabBar, NoteComposer, NoteMenu,
  NoteCard, ReadOnlyNotice, NotesTabBody,
});
