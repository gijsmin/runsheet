// notes-canvas-frames.jsx
// Canvas frames for the Notes / Remarks feature.
// Sections: Overview · Detail-with-tab · Tab states · Privacy & external · Scale · Anatomy.

// ───────── Shared: a detail panel wired for Notes ─────────
const NotesPanel = ({ a, bodyVariant, active = 'Notes', counts, footer, hideNotes, ghostNotes, compact, children }) => (
  <FloatingPanel variant="DetailPanel">
    <AttendeeDetailHeader a={a} variant="DesktopPending" compact={compact} related actions={true}/>
    <NotesTabBar active={active} counts={counts} hideNotes={hideNotes} ghostNotes={ghostNotes}/>
    <div className="panel-body">
      {children || <NotesTabBody variant={bodyVariant}/>}
    </div>
    {footer}
  </FloatingPanel>
);

const NOTE_COUNTS = { items: 3, notes: 3, activity: 6 };

// ═════════════════════════════════════════════════════════════
// SECTION 1 · Overview
// ═════════════════════════════════════════════════════════════
const FrameNotesCover = () => (
  <div className="att">
    <div className="cover" style={{ width: '100%', overflow: 'auto' }}>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--accent-soft-fg)', background: 'var(--accent-soft)', padding: '3px 10px', borderRadius: 999, fontWeight: 600, letterSpacing: '0.05em', marginBottom: 14 }}>ATTENDOOR · ATTENDEE · NOTES / REMARKS</div>
      <h2>Internal notes, attached to the attendee</h2>
      <p className="lead">A dedicated <b style={{ color: 'var(--text-primary)' }}>Notes / Remarks</b> tab inside the attendee detail view — for the access team only. Built entirely from the existing attendee workspace vocabulary: same panel, tabs, cards, buttons and empty states. The one new idea is a calm, consistent <b style={{ color: 'var(--text-primary)' }}>“Internal only”</b> signal that makes these notes feel un-shareable by accident.</p>

      <div className="summary">
        <b>Privacy model.</b> Notes live on the attendee entity but are scoped to workspace members with attendee access. They are never rendered on attendee-facing pages and are stripped from every outbound surface — briefings, email previews, shared documents, CSV/PDF exports and public links. For external or attendee-facing contexts the tab does not render at all; there is no empty “you don’t have access” shell to probe.
      </div>

      {/* permission matrix */}
      <div className="dp-sec-h" style={{ marginTop: 4, marginBottom: 10 }}>Who sees what</div>
      <table className="perm-table" style={{ maxWidth: 760 }}>
        <thead>
          <tr><th style={{ width: '42%' }}>Role / context</th><th>Notes tab</th><th>Capability</th></tr>
        </thead>
        <tbody>
          <tr>
            <td><div className="role">Access Lead · Credentials · Production<div className="sub">Workspace members with <code style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>notes:edit</code></div></div></td>
            <td>Visible</td>
            <td><span className="perm-cap edit"><NI.pencil/> Add · Edit · Delete</span></td>
          </tr>
          <tr>
            <td><div className="role">Viewer · Volunteer · Vendor staff<div className="sub">Attendee access, <code style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>notes:read</code></div></div></td>
            <td>Visible</td>
            <td><span className="perm-cap read"><NI.lockSm/> Read-only</span></td>
          </tr>
          <tr>
            <td><div className="role">Attendee · External · Briefing recipient<div className="sub">Any attendee-facing or outbound surface</div></div></td>
            <td>Hidden</td>
            <td><span className="perm-cap none"><NI.eyeOff/> No access</span></td>
          </tr>
        </tbody>
      </table>

      {/* principles */}
      <div style={{ marginTop: 26, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, maxWidth: 980 }}>
        {[
          [<NI.lock/>, 'Privacy-first', 'A persistent lock + “Internal only” marker on the tab, the composer and the section header. Never feels shareable by accident.'],
          [<I.plus/>, 'Low friction', 'A note is a textbox and one button. Read takes no clicks — the newest notes are right there under the composer.'],
          [<NI.shield/>, 'Clear permissions', 'Editable, read-only and hidden are visually distinct states — not a disabled-button afterthought.'],
          [<I.brief/>, 'Excluded by default', 'Briefings and exports show an explicit “notes excluded” marker, so the rule is legible to whoever builds them.'],
        ].map(([ic, t, d]) => (
          <div key={t} className="principle-card">
            <div className="ic">{ic}</div>
            <div className="h">{t}</div>
            <div className="d">{d}</div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

// ═════════════════════════════════════════════════════════════
// SECTION 2 · Attendee detail with the new tab (hero, full screen)
// ═════════════════════════════════════════════════════════════
const FrameNotesHero = () => {
  const selected = byId('AT-1248');
  return (
    <div className="att">
      <div className="shell split" data-component="AppShell" data-variant="DesktopSplitWorkspace">
        <EventSidebar variant="ActiveAttendees"/>
        <div className="main" style={{ display: 'grid', gridTemplateColumns: 'var(--queue-width) 1fr', gap: 14 }}>
          {/* Queue */}
          <FloatingPanel variant="QueuePanel">
            <PanelTopbar
              variant="DesktopQueue"
              crumbs={[{ label: 'Attendees' }, { label: 'Guests', active: true }]}
              count={10}
              right={<button className="icon-btn" title="More"><I.more/></button>}
            />
            <AttendeesToolbar variant="DesktopWithActiveFilters" activeFilters={[{ k: 'Status', label: 'Pending', dot: 'pending' }]}/>
            <div className="panel-body">
              <div className="ag-list">
                {GROUPS.map(g => (
                  <AttendeeGroup key={g.key} group={g} collapsed={g.key === 'issued' || g.key === 'checked-in'}>
                    {g.ids.map(id => <AttendeeRowQueue key={id} a={byId(id)} selected={id === 'AT-1248'}/>)}
                  </AttendeeGroup>
                ))}
              </div>
            </div>
          </FloatingPanel>

          {/* Detail · Notes tab active */}
          <NotesPanel
            a={selected}
            active="Notes"
            counts={NOTE_COUNTS}
            bodyVariant="editable"
            footer={<DetailActionBar variant="PendingReviewDesktop"/>}
          />
        </div>
      </div>
    </div>
  );
};

// ═════════════════════════════════════════════════════════════
// SECTION 3 · Tab states
// ═════════════════════════════════════════════════════════════
const FrameNotesEditable = () => (
  <div className="att" style={{ background: 'var(--canvas-bg)', padding: 16 }}>
    <NotesPanel a={byId('AT-1248')} active="Notes" counts={NOTE_COUNTS} bodyVariant="editable"/>
  </div>
);

const FrameNotesEmpty = () => (
  <div className="att" style={{ background: 'var(--canvas-bg)', padding: 16 }}>
    <NotesPanel a={byId('AT-1244')} active="Notes" counts={{ items: 1, activity: 2 }} bodyVariant="empty"/>
  </div>
);

const FrameNotesReadOnly = () => (
  <div className="att" style={{ background: 'var(--canvas-bg)', padding: 16 }}>
    <NotesPanel a={byId('AT-1248')} active="Notes" counts={NOTE_COUNTS} bodyVariant="readonly"/>
  </div>
);

// Edit-in-progress: middle note is in edit mode
const FrameNotesEditing = () => {
  const a = byId('AT-1248');
  return (
    <div className="att" style={{ background: 'var(--canvas-bg)', padding: 16 }}>
      <FloatingPanel variant="DetailPanel">
        <AttendeeDetailHeader a={a} variant="DesktopPending" related/>
        <NotesTabBar active="Notes" counts={NOTE_COUNTS}/>
        <div className="panel-body">
          <div className="dp-body nt-surface">
            <div>
              <div className="nt-head">
                <span className="ttl">Notes / Remarks</span>
                <InternalPill/>
                <span className="grow"/>
                <span className="ct">3 notes</span>
              </div>
              <NoteComposer/>
              <div className="notes-list" style={{ marginTop: 14 }}>
                <NoteCard note={LINA_NOTES[0]} mode="view"/>
                <NoteCard note={LINA_NOTES[1]} mode="edit"/>
                <NoteCard note={LINA_NOTES[2]} mode="view"/>
              </div>
            </div>
          </div>
        </div>
      </FloatingPanel>
    </div>
  );
};

// ═════════════════════════════════════════════════════════════
// SECTION 4 · Privacy & external visibility
// ═════════════════════════════════════════════════════════════

// X1 · External context — the tab is simply not rendered.
const FrameNotesExternal = () => {
  const a = byId('AT-1248');
  return (
    <div className="att" style={{ background: 'var(--canvas-bg)', padding: 16 }}>
      <FloatingPanel variant="DetailPanel">
        <AttendeeDetailHeader a={a} variant="DesktopPending" related actions={true}/>
        {/* Ghost annotation strip: shows the Notes tab struck out so the diff is legible */}
        <NotesTabBar active="Overview" counts={{ items: 3, activity: 6 }} ghostNotes/>
        <div className="panel-body">
          <div className="dp-body">
            <QuickFields variant="CompleteData"/>
            <div className="excluded" style={{ marginTop: 4 }}>
              <span className="ic"><NI.eyeOff/></span>
              <div className="t"><b>Notes / Remarks is hidden in this context.</b> For external or attendee-facing sessions the tab is not rendered at all — there is no disabled shell or “request access” state to probe.</div>
            </div>
          </div>
        </div>
      </FloatingPanel>
    </div>
  );
};

// X2 · Briefing / communication preview — notes explicitly absent.
const FrameNotesBriefing = () => (
  <div className="att" style={{ background: 'var(--canvas-bg)', padding: 18, display: 'block', overflow: 'auto' }}>
    <div className="brief-doc">
      <div className="brief-bar">
        <span className="dot3"><i/><i/><i/></span>
        <span className="url"><I.brief/> Briefing preview · Lina Brandt</span>
        <span className="grow" style={{ flex: 1 }}/>
        <span className="internal-pill" style={{ background: 'var(--status-approved-bg)', color: 'var(--status-approved)', borderColor: 'rgba(21,130,75,0.2)' }}><span className="ic" style={{ color: 'var(--status-approved)' }}><NI.shield/></span>Safe to send</span>
      </div>
      <div className="brief-page">
        <div className="brief-logo">
          <span className="mk">M</span>
          <div><div className="nm">Mainstage Fest 2026</div><div className="sub">Crew access briefing</div></div>
        </div>
        <h1 className="brief-h1">Lina Brandt</h1>
        <p className="brief-lead">Mainstage Crew · Stage Manager · AT-1248</p>

        <div className="brief-sec">
          <h5>Access &amp; credentials</h5>
          <dl className="brief-kv">
            <dt>Credential</dt><dd>VIP · Tier 1 · Backstage A</dd>
            <dt>Zones</dt><dd>Stage-left · Riser · Catering deck</dd>
            <dt>Status</dt><dd><StatusBadge status="pending"/></dd>
          </dl>
        </div>
        <div className="brief-sec">
          <h5>Arrival &amp; parking</h5>
          <dl className="brief-kv">
            <dt>Arrival</dt><dd>Jun 18 · 09:00 · Ground entrance</dd>
            <dt>Parking</dt><dd>Lot A · Sat + Sun</dd>
          </dl>
        </div>
        <div className="brief-sec">
          <h5>Dietary</h5>
          <dl className="brief-kv">
            <dt>Requirements</dt><dd>Vegetarian · No nuts</dd>
          </dl>
        </div>

        {/* The notes section is deliberately replaced with an exclusion marker */}
        <div className="brief-sec" style={{ marginBottom: 0 }}>
          <h5>Internal notes</h5>
          <div className="excluded">
            <span className="ic"><NI.lock/></span>
            <div className="t"><b>3 internal notes excluded.</b> Notes / Remarks are internal-only and never appear in briefings, attendee communication or exports — they are stripped before any preview is generated.</div>
          </div>
        </div>
      </div>
    </div>
  </div>
);

// ═════════════════════════════════════════════════════════════
// SECTION 5 · Scale — long note + multiple notes
// ═════════════════════════════════════════════════════════════
const FrameNotesScale = () => {
  const a = byId('AT-1248');
  return (
    <div className="att" style={{ background: 'var(--canvas-bg)', padding: 16 }}>
      <FloatingPanel variant="DetailPanel">
        <AttendeeDetailHeader a={a} variant="DesktopPending" related/>
        <NotesTabBar active="Notes" counts={{ items: 3, notes: 4, activity: 6 }}/>
        <div className="panel-body">
          <div className="dp-body nt-surface">
            <div>
              <div className="nt-head">
                <span className="ttl">Notes / Remarks</span>
                <InternalPill/>
                <span className="grow"/>
                <span className="ct">4 notes</span>
              </div>
              <NoteComposer/>
              <div className="notes-list" style={{ marginTop: 14 }}>
                {/* long note — clamped with show more */}
                <NoteCard note={LONG_NOTE} mode="view" clamp showMore/>
                <NoteCard note={LINA_NOTES[0]} mode="view"/>
                <NoteCard note={LINA_NOTES[1]} mode="view"/>
                <NoteCard note={LINA_NOTES[2]} mode="view"/>
              </div>
            </div>
          </div>
        </div>
      </FloatingPanel>
    </div>
  );
};

Object.assign(window, {
  NotesPanel,
  FrameNotesCover, FrameNotesHero,
  FrameNotesEditable, FrameNotesEmpty, FrameNotesReadOnly, FrameNotesEditing,
  FrameNotesExternal, FrameNotesBriefing, FrameNotesScale,
});
