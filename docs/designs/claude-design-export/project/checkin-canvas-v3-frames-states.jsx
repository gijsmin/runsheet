// checkin-canvas-v3-frames-states.jsx
// v3 interaction-state flow board + handoff notes.

const V3Tile = ({ n, title, children }) => (
  <div className="istate-card">
    <div className="lbl">{n} · {title}</div>
    <div className="stage" style={{ background: 'var(--panel-bg-2)' }}>{children}</div>
  </div>
);
const V3_Interactions = () => (
  <div className="att">
    <div className="gallery-frame">
      <div className="ttl">SCREEN STATES</div>
      <h3>Find → verify → check in → issue</h3>
      <p className="lead">The states a door operator moves through, including the date-aware ones: an attendee in on another day, items scoped to the selected date, and the screen re-scoping when the day changes.</p>
      <div className="istate-row">
        <V3Tile n="01" title="No attendee selected"><div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 8 }}><div style={{ width: 38, height: 38, borderRadius: 10, background: '#fff', border: '1px solid var(--border-2)', display: 'grid', placeItems: 'center', margin: '0 auto 6px', color: 'var(--accent-soft-fg)' }}><I.users/></div><div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>Pick from the queue</div></div></V3Tile>
        <V3Tile n="02" title="Search with results"><div style={{ background: '#fff', border: '1px solid var(--border-2)', borderRadius: 8, overflow: 'hidden' }}><ResultRow p={C2.noah} day="sat"/><ResultRow p={C2.daan} day="sat"/></div></V3Tile>
        <V3Tile n="03" title="Exact match selected"><div style={{ background: '#fff', border: '1px solid var(--border-2)', borderRadius: 8, overflow: 'hidden' }}><ResultRow p={C2.noah} day="sat" selected/></div></V3Tile>
        <V3Tile n="04" title="Not checked in"><C2Action variant="ready" day="sat"/></V3Tile>
        <V3Tile n="05" title="Checked in"><C2Action variant="done" at="14:02"/></V3Tile>
        <V3Tile n="06" title="Checked in another date"><DayStrip p={C2.mei} sel="sat"/></V3Tile>
        <V3Tile n="07" title="Selected date changed"><div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}><div style={{ width: '100%' }}><DaySelector value="sun"/></div><div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Status & items re-scope to Sun 15</div></div></V3Tile>
        <V3Tile n="08" title="Date-specific items"><div className="c2-items"><C2ItemRow it={{ name: 'Meal voucher', icon: 'meal', scope: 'sat', qty: 2, st: 'none' }} day="sat"/></div></V3Tile>
        <V3Tile n="09" title="Item unavailable for date"><div className="c2-items"><C2ItemRow it={{ name: 'Parking pass', icon: 'parking', scope: 'fri', st: 'none' }} day="sat"/></div></V3Tile>
        <V3Tile n="10" title="Duplicate match"><WarnBar tone="warn" title="Duplicate name" sub="Confirm company + ticket before check-in."/></V3Tile>
        <V3Tile n="11" title="Revoked access"><WarnBar tone="deny" title="Access revoked — do not admit" sub="Revoked by D. Park · Jun 16."/></V3Tile>
        <V3Tile n="12" title="Missing briefing"><WarnBar tone="warn" title="Briefing not confirmed" sub="Required before stage access." actions={<button className="btn sm">Send briefing</button>}/></V3Tile>
        <V3Tile n="13" title="Item issuing · loading"><AssignedItems p={C2.noah} day="sat" variant="loading"/></V3Tile>
        <V3Tile n="14" title="Successful check-in"><WarnBar tone="ok" title="Checked in at 14:06 · Gate A" sub="By Jules R."/></V3Tile>
        <V3Tile n="15" title="Undo check-in"><div className="c2-done-row"><div className="c2-go done" style={{ fontSize: 12 }}><span className="ring"><CI.check/></span>14:06</div><button className="c2-undo" style={{ height: 44 }}><CI.undo/> Undo</button></div></V3Tile>
      </div>
    </div>
  </div>
);

// ───────── Notes ─────────
const V3NoteCard = ({ title, children }) => <div className="sb-card"><h4>{title}</h4>{children}</div>;
const V3Dl = ({ rows }) => <div className="grid">{rows.map(([k, v]) => <React.Fragment key={k}><dt>{k}</dt><dd>{v}</dd></React.Fragment>)}</div>;
const V3_Notes = () => (
  <div className="att">
    <div className="gallery-frame" style={{ background: '#F7F6F2' }}>
      <div className="ttl">HANDOFF</div>
      <h3>Layout, date behaviour, filters & implementation</h3>
      <p className="lead">Why v3 is a two-pane command layout, and how to build it with React + Tailwind + shadcn/ui. Reuses the attendees component contracts and the v2 date model.</p>

      <V3NoteCard title="Why two panes">
        <V3Dl rows={[
          ['Problem with v2', 'Three panes (filters · results · detail) read like a database browser. Filters had their own column and pushed results down the screen.'],
          ['v3 layout', 'A single left queue pane (≈468px: breadcrumb · day · search · light filters · results) beside a flexible right workspace. Task hierarchy is “find → verify → check in → issue”, not “browse”.'],
          ['Filters integrated', 'A status segmented control + a Filters popover live in the queue; no third pane. Results appear directly under a short header so the list is the focus.'],
        ]}/>
      </V3NoteCard>

      <V3NoteCard title="Stat treatment">
        <V3Dl rows={[
          ['Chosen', <>A single <b>subtle progress line</b> under the date selector (<code>42 / 128 checked in · 3 issues</code> + a 3px meter) — the least-distracting of the three options.</>],
          ['Rejected', 'Large stat cards (v1/v2 heavy) and standalone header chips. The progress line is scoped to the selected day and stays out of the way.'],
        ]}/>
      </V3NoteCard>

      <V3NoteCard title="Date-specific behaviour">
        <V3Dl rows={[
          ['Day selector', 'Fri 13 / Sat 14 / Sun 15 / All. Selecting a day re-scopes the progress line, every row\'s status, item validity and the primary action label.'],
          ['Item scope', <>Each item shows a scope chip (<code>Full event</code> or a single day). Items not valid for the selected day are dimmed, locked and labelled, and listed under an “Other dates” divider so they aren\'t mistaken for issuable.</>],
          ['Per-day check-in', 'The day strip shows tick + time on checked-in days; “Checked in Fri 13, not Sat 14” is obvious and the action reads “Check in for Sat 14”.'],
        ]}/>
      </V3NoteCard>

      <V3NoteCard title="Workspace zones (right pane)">
        <V3Dl rows={[
          ['Order', 'Header (avatar · name · type · company · ticket · access · per-day strip) → warning area (only when relevant) → date-scoped items → details · activity · quick actions.'],
          ['Action', 'Indigo, explicit state, pinned in a sticky bottom zone with check-in metadata (time · gate · by) when done. Undo is secondary beside it.'],
          ['Calm warnings', 'Slim left-accent bars (amber soft / red hard / indigo info / green ok), never large blocks.'],
        ]}/>
      </V3NoteCard>

      <V3NoteCard title="Responsive">
        <V3Dl rows={[
          ['Tablet', 'Same two panes; sidebar collapses to icons, queue narrows to ~396px, tap targets grow. No third pane.'],
          ['Mobile', 'Queue is full-screen (sticky search + compact day selector + progress line + horizontal filter chips + result cards). The attendee opens as a bottom sheet with a sticky check-in action and compact items. No scanner.'],
          ['Touch', 'Controls ≥44px; check-in action 44–48px; steppers grow on touch.'],
        ]}/>
      </V3NoteCard>

      <V3NoteCard title="Accessibility & implementation">
        <V3Dl rows={[
          ['Status not colour-only', 'Every status pairs colour with a dot/icon + label; the day strip uses tick + time.'],
          ['Keyboard', <><code>/</code> focus search · <code>↑↓</code> move queue · <code>Enter</code> open/check in · <code>1–4</code> switch day · <code>Esc</code> clear selection.</>],
          ['Components', <code>CheckInTwoPaneLayout · CheckInSearchHeader · EventDateSelector · CompactFilterBar · FilterPopover · AttendeeResultQueue/Row · SelectedAttendeeWorkspace · AttendeeStatusSummary · CheckInPrimaryAction · DateScopedItemsPanel · AssignedItemRow · ItemQuantityControl · WarningBanner · QuickActions · ActivityTimeline</code>],
          ['shadcn mapping', 'Day & status → ToggleGroup · Filters → Popover + Command · search → Input · queue → ScrollArea · items → custom rows · warnings → Alert · sheet → Sheet · badges → Badge.'],
          ['State', <>Top-level <code>day</code> + <code>query</code> + <code>filters</code> derive the queue, progress and workspace. Per-attendee: <code>idle → matched → (warn?) → checking-in → checked-in(day) → undo-window</code>.</>],
        ]}/>
      </V3NoteCard>
    </div>
  </div>
);

Object.assign(window, { V3_Interactions, V3_Notes });
