// notes-canvas-anatomy.jsx
// Section 6 — component anatomy + Storybook spec for the Notes / Remarks feature.

const NGCard = ({ label, children, w, col }) => (
  <div className="gvar" style={{ minWidth: w || 240, flex: w ? `0 0 ${w}px` : '1 1 280px' }}>
    <div className="label"><span className="dot"/>{label}</div>
    <div className={`stage ${col ? 'col' : ''}`} style={{ background: 'var(--panel-bg-2)' }}>{children}</div>
  </div>
);

const FrameNotesAnatomy = () => (
  <div className="gallery-frame">
    <div className="ttl">SECTION 6</div>
    <h3>Anatomy &amp; component spec</h3>
    <p className="lead">Every new part the feature introduces, in isolation — plus the Storybook notes for the components an engineer would build. Nothing here invents a new visual system; it reuses Attendoor tokens, the detail-panel shell and the existing button / chip / empty-state primitives.</p>

    {/* ── Internal-only signals ── */}
    <div className="dp-sec-h" style={{ marginTop: 4 }}>The “Internal only” signal · one idea, four placements</div>
    <div className="gallery-row">
      <NGCard label="Tab · lock glyph" w={300}>
        <div className="dp-tabs" style={{ width: '100%', background: 'transparent', borderBottom: 0, padding: 0 }}>
          <span className="dp-tab active">Notes / Remarks<span className="lockmini"><NI.lockSm/></span><span className="ct">3</span></span>
        </div>
      </NGCard>
      <NGCard label="Section header pill" w={300}>
        <div className="nt-head" style={{ margin: 0, width: '100%' }}>
          <span className="ttl">Notes / Remarks</span>
          <InternalPill/>
        </div>
      </NGCard>
      <NGCard label="Composer footer hint" w={300}>
        <span className="hint" style={{ fontSize: 11, color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 6 }}><span style={{ color: '#75757C', display: 'inline-flex' }}><NI.lockSm/></span> Visible to your team only</span>
      </NGCard>
      <NGCard label="Pill · small + default" w={300}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><InternalPill/><InternalPill size="sm"/></div>
      </NGCard>
    </div>

    {/* ── Note card anatomy ── */}
    <div className="dp-sec-h" style={{ marginTop: 16 }}>NoteCard</div>
    <div className="gallery-row">
      <NGCard label="Default · author / role / timestamp / body" w={430}>
        <div style={{ width: '100%' }}><NoteCard note={LINA_NOTES[2]} mode="view"/></div>
      </NGCard>
      <NGCard label="With reference chip + edited indicator" w={430}>
        <div style={{ width: '100%' }}><NoteCard note={LINA_NOTES[1]} mode="view"/></div>
      </NGCard>
      <NGCard label="Overflow menu · open" w={300}>
        <div style={{ width: '100%', position: 'relative', minHeight: 150 }}>
          <NoteMenu/>
        </div>
      </NGCard>
    </div>
    <div className="gallery-row">
      <NGCard label="Edit-in-place · Save / Cancel / Delete" w={460}>
        <div style={{ width: '100%' }}><NoteCard note={LINA_NOTES[2]} mode="edit"/></div>
      </NGCard>
      <NGCard label="Read-only · controls removed" w={430}>
        <div style={{ width: '100%' }}><NoteCard note={LINA_NOTES[0]} mode="readonly"/></div>
      </NGCard>
      <NGCard label="Long note · clamped + show more" w={460}>
        <div style={{ width: '100%' }}><NoteCard note={LONG_NOTE} mode="view" clamp showMore/></div>
      </NGCard>
    </div>

    {/* ── Composer ── */}
    <div className="dp-sec-h" style={{ marginTop: 16 }}>NoteComposer</div>
    <div className="gallery-row">
      <NGCard label="Idle · placeholder, primary disabled" w={460}>
        <div style={{ width: '100%' }}><NoteComposer/></div>
      </NGCard>
      <NGCard label="Focused · text entered, primary active" w={460}>
        <div style={{ width: '100%' }}><NoteComposer focused value={'Walk her to stage-left before doors — she runs the headline set.'}/></div>
      </NGCard>
    </div>

    {/* ── Permission & exclusion ── */}
    <div className="dp-sec-h" style={{ marginTop: 16 }}>Permission &amp; exclusion states</div>
    <div className="gallery-row">
      <NGCard label="Excluded marker · briefings / exports" w={460}>
        <div style={{ width: '100%' }}>
          <div className="excluded">
            <span className="ic"><NI.lock/></span>
            <div className="t"><b>3 internal notes excluded.</b> Stripped before any briefing, email or export is generated.</div>
          </div>
        </div>
      </NGCard>
      <NGCard label="Empty state · edit permission" w={420}>
        <div style={{ width: '100%' }}>
          <div className="empty" style={{ padding: '22px 16px' }}>
            <div className="ic-wrap"><NI.lock/></div>
            <div className="ttl">No internal notes yet</div>
            <div className="sub">Add a private note to share context with the access team.</div>
            <div className="acts"><button className="btn sm primary"><I.plus/> Add the first note</button></div>
          </div>
        </div>
      </NGCard>
    </div>

    {/* ── Storybook spec ── */}
    <div className="dp-sec-h" style={{ marginTop: 22 }}>Storybook notes</div>
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
      <div className="sb-card" style={{ margin: 0 }}>
        <h4>NotesTab</h4>
        <dl className="grid">
          <dt>Props</dt><dd><code>attendeeId</code> <code>notes</code> <code>permission</code> <code>onAdd</code> <code>onEdit</code> <code>onDelete</code></dd>
          <dt>Variants</dt><dd>Editable · ReadOnly · Empty · Hidden(no-render)</dd>
          <dt>States</dt><dd>idle · composing · saving · error</dd>
          <dt>Privacy</dt><dd>Renders only when <code>permission ∈ &#123;edit, read&#125;</code>. On <code>none</code> the tab is absent from <code>DetailTabs</code> — never a disabled tab.</dd>
          <dt>A11y</dt><dd><code>role="tabpanel"</code>; lock glyph has <code>aria-label="Internal only"</code></dd>
        </dl>
      </div>
      <div className="sb-card" style={{ margin: 0 }}>
        <h4>NoteCard</h4>
        <dl className="grid">
          <dt>Props</dt><dd><code>note</code> <code>mode</code> <code>clamp</code> <code>canEdit</code></dd>
          <dt>Variants</dt><dd>View · Edit · ReadOnly · Clamped · WithReference</dd>
          <dt>States</dt><dd>default · hover · editing · saving · deleting</dd>
          <dt>Edited</dt><dd>Shows an <b>Edited</b> chip with the last-edit timestamp on hover/title; full history in Activity.</dd>
          <dt>Keyboard</dt><dd>E edits · ⌘↵ saves · Esc cancels · overflow via <code>aria-haspopup</code></dd>
        </dl>
      </div>
      <div className="sb-card" style={{ margin: 0 }}>
        <h4>NoteComposer</h4>
        <dl className="grid">
          <dt>Props</dt><dd><code>value</code> <code>onSubmit</code> <code>onCancel</code> <code>disabled</code></dd>
          <dt>Variants</dt><dd>Idle · Focused · Disabled(read-only never mounts it)</dd>
          <dt>Submit</dt><dd>⌘↵ adds the note; empty value keeps the primary disabled.</dd>
          <dt>A11y</dt><dd><code>&lt;textarea aria-label="Add internal note"&gt;</code>; footer hint is <code>aria-describedby</code></dd>
        </dl>
      </div>
      <div className="sb-card" style={{ margin: 0 }}>
        <h4>InternalPill / ExcludedMarker</h4>
        <dl className="grid">
          <dt>Props</dt><dd><code>size</code> · <code>count</code> · <code>surface</code> (marker)</dd>
          <dt>Usage</dt><dd>Pill on the tab + section head; marker wherever an outbound surface would otherwise render notes.</dd>
          <dt>Colour</dt><dd>Neutral graphite lock — deliberately <b>not</b> a status colour so “internal” never reads as pending/declined.</dd>
          <dt>A11y</dt><dd>Decorative lock is <code>aria-hidden</code>; the visible text carries the meaning.</dd>
        </dl>
      </div>
    </div>
  </div>
);

Object.assign(window, { FrameNotesAnatomy });
