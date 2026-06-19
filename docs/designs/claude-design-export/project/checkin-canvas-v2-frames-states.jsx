// checkin-canvas-v2-frames-states.jsx
// Stat-treatment comparison, interaction-state flow board, handoff notes.

// ───────── Stat treatment · 3 options compared ───────── 
const StatOpt = ({ n, title, chosen, children, note }) => (
  <div style={{ flex: '1 1 300px', minWidth: 300, border: `1px solid ${chosen ? 'var(--accent-primary)' : 'var(--border-2)'}`, borderRadius: 12, background: '#fff', overflow: 'hidden', boxShadow: chosen ? '0 0 0 3px var(--accent-soft)' : 'none' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '11px 14px', borderBottom: '1px solid var(--border-1)', background: chosen ? 'var(--accent-soft)' : 'var(--panel-bg-2)' }}>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 600, color: chosen ? 'var(--accent-soft-fg)' : 'var(--text-muted)' }}>OPTION {n}</span>
      <span style={{ fontSize: 12.5, fontWeight: 600 }}>{title}</span>
      <span style={{ flex: 1 }}/>
      {chosen && <span className="sbadge checked-in"><i className="ds"/>Chosen</span>}
    </div>
    <div style={{ padding: 16, minHeight: 120, background: 'var(--app-bg)' }}>{children}</div>
    <div style={{ padding: '11px 14px', borderTop: '1px solid var(--border-1)', fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{note}</div>
  </div>
);
const C2_StatOptions = () => (
  <div className="att">
    <div className="gallery-frame c2-g-frame">
      <div className="ttl">DECISION</div>
      <h3>Top stats — three treatments compared</h3>
      <p className="lead">The v1 design used five large green/orange/blue stat cards that dominated the screen. For a focused operations tool that felt heavy and generic. Three lighter options were explored; the per-date progress strip won.</p>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'stretch' }}>
        <StatOpt n="1" title="No stats" note="Cleanest, but operators lose the “how are we tracking?” signal they check constantly during a shift. Rejected — too little context.">
          <div style={{ background: '#fff', border: '1px solid var(--border-2)', borderRadius: 10, padding: 14 }}>
            <div style={{ fontSize: 15, fontWeight: 600 }}>Check-in</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Sat 14 Jun · just the title, date & search</div>
            <div className="c2-search" style={{ marginTop: 12 }}><span className="ic-l"><I.search/></span><input style={{ height: 36 }} value="" placeholder="Search…" readOnly/></div>
          </div>
        </StatOpt>
        <StatOpt n="2" title="Header chips" note="Tiny inline chips in the page header. Compact and always visible — kept as a SECONDARY readout in the results pane header, but not date-scoped enough to lead on its own.">
          <div style={{ background: '#fff', border: '1px solid var(--border-2)', borderRadius: 10, padding: '12px 14px', display: 'flex', alignItems: 'center' }}>
            <span style={{ fontSize: 13, fontWeight: 600, marginRight: 12 }}>Check-in</span>
            <HeaderChips/>
          </div>
        </StatOpt>
        <StatOpt n="3" title="Per-date progress strip" chosen note="Lives inside the search pane and is fully scoped to the selected day — checked/total, a thin meter, issues and last check-in time. Operationally richest, visually calm. Chosen, with Option 2's chips kept as a secondary glance.">
          <div style={{ background: '#fff', border: '1px solid var(--border-2)', borderRadius: 10, padding: 12 }}><ProgressStrip day="sat"/></div>
        </StatOpt>
      </div>
    </div>
  </div>
);

// ───────── Interaction states ─────────
const C2Tile = ({ n, title, children }) => (
  <div className="istate-card">
    <div className="lbl">{n} · {title}</div>
    <div className="stage" style={{ background: 'var(--panel-bg-2)' }}>{children}</div>
  </div>
);
const C2_Interactions = () => (
  <div className="att">
    <div className="gallery-frame">
      <div className="ttl">INTERACTION STATES</div>
      <h3>Search → verify → check in → issue</h3>
      <p className="lead">Every moment of a shift, including the date-aware ones: an attendee checked in for another day, date-specific items, and the screen re-scoping when the operator changes the day.</p>
      <div className="istate-row">
        <C2Tile n="01" title="Empty · before search"><div className="c2-presearch" style={{ padding: '14px 8px' }}><div className="ic" style={{ width: 40, height: 40 }}><I.search/></div><div className="t" style={{ fontSize: 13 }}>Search to begin</div></div></C2Tile>
        <C2Tile n="02" title="No results"><div className="c2-search"><span className="ic-l"><I.search/></span><input style={{ height: 34, fontSize: 12 }} value="zzx-9931" readOnly/></div><div style={{ fontSize: 11.5, color: 'var(--c2-warn)', textAlign: 'center', padding: 6 }}>No match found</div></C2Tile>
        <C2Tile n="03" title="One exact result"><div style={{ background: '#fff', border: '1px solid var(--go-line, var(--border-2))', borderRadius: 8, overflow: 'hidden' }}><ResultRow p={C2.noah} day="sat" selected/></div></C2Tile>
        <C2Tile n="04" title="Multiple results"><div style={{ background: '#fff', border: '1px solid var(--border-2)', borderRadius: 8, overflow: 'hidden' }}><ResultRow p={C2.lisa} day="sat" selected/><ResultRow p={C2.lisa2} day="sat"/></div></C2Tile>
        <C2Tile n="05" title="Not checked in"><C2Action variant="ready" day="sat"/></C2Tile>
        <C2Tile n="06" title="Checked in"><C2Action variant="done" at="14:02"/></C2Tile>
        <C2Tile n="07" title="Checked in another date"><DayStrip p={C2.mei} sel="sat"/></C2Tile>
        <C2Tile n="08" title="Date-specific items"><div className="c2-items"><C2ItemRow it={{ name: 'Meal voucher', icon: 'meal', scope: 'sat', qty: 2, st: 'none' }} day="sat"/></div></C2Tile>
        <C2Tile n="09" title="Missing required item"><WarnBar tone="warn" title="Required item not issued" sub="Crew wristband must be issued before access."/></C2Tile>
        <C2Tile n="10" title="Revoked access"><WarnBar tone="deny" title="Access revoked — do not admit" sub="Revoked by D. Park · Jun 16."/></C2Tile>
        <C2Tile n="11" title="Duplicate match"><WarnBar tone="warn" title="Duplicate name" sub="Confirm company + ticket before check-in."/></C2Tile>
        <C2Tile n="12" title="Issuing in progress"><AssignedItems p={C2.noah} day="sat" variant="loading"/></C2Tile>
        <C2Tile n="13" title="Issue success"><div className="c2-items"><C2ItemRow it={{ name: 'Crew wristband', icon: 'crew', scope: 'full', req: true, st: 'issued', id: 'CRW-3390' }} day="sat"/></div></C2Tile>
        <C2Tile n="14" title="Undo check-in"><div className="c2-done-row"><div className="c2-go done" style={{ fontSize: 12 }}><span className="ring"><CI.check/></span>14:06</div><button className="c2-undo" style={{ height: 44 }}><CI.undo/> Undo</button></div></C2Tile>
        <C2Tile n="15" title="Filtered result set"><div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}><span className="chip"><span className="k">Type:</span>Crew<span className="x"><I.x/></span></span><span className="chip"><i className="dot pending"/>Not in<span className="x"><I.x/></span></span></div></C2Tile>
        <C2Tile n="16" title="Date changed while selected"><div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}><div style={{ width: '100%' }}><DaySelector value="sun"/></div><div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>Items & status re-scope to Sun 15 Jun</div></div></C2Tile>
      </div>
    </div>
  </div>
);

// ───────── Handoff notes ─────────
const C2NoteCard = ({ title, children }) => <div className="sb-card"><h4>{title}</h4>{children}</div>;
const C2Dl = ({ rows }) => <div className="grid">{rows.map(([k, v]) => <React.Fragment key={k}><dt>{k}</dt><dd>{v}</dd></React.Fragment>)}</div>;
const C2_Notes = () => (
  <div className="att">
    <div className="gallery-frame c2-g-frame">
      <div className="ttl">HANDOFF</div>
      <h3>Layout, date behaviour, filters & implementation notes</h3>
      <p className="lead">Why the redesign is shaped the way it is, and how to build it with React + Tailwind + shadcn/ui primitives. Reuses the attendees component contracts throughout.</p>

      <C2NoteCard title="Layout decisions">
        <C2Dl rows={[
          ['Three panes', 'Search/filters (286px) · results (396px) · detail (fluid). The detail pane is the widest and densest — it is where the operator works, so it earns the space.'],
          ['Search-first', 'No camera. One auto-focused search bar; hardware scanners type into it and send Enter, so scanning still works with zero scanner-specific UI.'],
          ['No empty space', 'The left pane is fully used by day selector, search, progress and filters; the detail pane stacks day-strip, warnings, items, facts, activity and quick actions.'],
        ]}/>
      </C2NoteCard>

      <C2NoteCard title="Why the stat blocks changed">
        <C2Dl rows={[
          ['Problem', 'v1 used five large green/orange/blue cards across the top — heavy, generic, and not tied to the day being worked.'],
          ['Chosen', <>A slim <b>per-date progress strip</b> inside the search pane (checked/total + meter + issues + last check-in), re-scoped whenever the day changes. See the comparison frame.</>],
          ['Secondary', 'Tiny header chips (Option 2) kept in the results pane header for an always-visible glance. “No stats” (Option 1) was rejected — operators rely on the running count.'],
        ]}/>
      </C2NoteCard>

      <C2NoteCard title="Date-specific behaviour">
        <C2Dl rows={[
          ['Day selector', 'Fri 13 / Sat 14 / Sun 15 / All. Selecting a day re-scopes results, the progress strip, check-in state and assigned items.'],
          ['Item scope', <>Each item carries a scope chip: <code>Full event</code> or a single day (e.g. <code>Sat 14 only</code>). Items not valid for the selected day are dimmed, locked and labelled “Not valid for {`{day}`}”.</>],
          ['Per-day check-in', 'The day strip shows a tick + time on days the attendee is in, a dash on days they\'re not attending. Checked-in-for-another-date is therefore obvious, and the action reads “Check in for Sat 14 Jun”.'],
          ['Already issued elsewhere', 'Items issued on another date show their issued state under an “Other dates” divider so they don\'t look re-issuable or get double-counted.'],
        ]}/>
      </C2NoteCard>

      <C2NoteCard title="Filter behaviour">
        <C2Dl rows={[
          ['Status', 'A segmented control (All / Not in / Checked in / Issues) with live counts — the most-used cut, one click.'],
          ['Secondary', 'List, Type, Access area, Item status, Warnings, VIP/flagged as a tidy 2-column dropdown grid. Active filters surface as removable chips with a Clear.'],
          ['Calm', 'Filters live in the left pane only; they never overlay the results or detail. Counts update against the selected day.'],
        ]}/>
      </C2NoteCard>

      <C2NoteCard title="Visual & accessibility">
        <C2Dl rows={[
          ['Indigo action', 'Primary check-in uses the system accent (not green) — answers “reduce the heavy green feeling”. Green survives only as the subtle issued-item confirmation.'],
          ['Calm warnings', 'Slim left-accent bars (amber soft / red hard / indigo info / green ok) instead of large tinted blocks. Visible, not loud.'],
          ['Status not colour-only', 'Every status pairs colour with a dot/icon and text. Day strip uses tick + time, not colour alone.'],
          ['Keyboard', <><code>/</code> focus search · <code>Enter</code> check in · <code>Esc</code> clear · <code>1–4</code> switch day · arrows move the result list. Targets ≥44px on touch.</>],
        ]}/>
      </C2NoteCard>

      <C2NoteCard title="Implementation (React / Tailwind / shadcn)">
        <C2Dl rows={[
          ['Components', <code>CheckInPageLayout · CheckInSearchBar · CheckInDateSelector · CheckInFilterBar · CheckInResultList/Row · AttendeeStatusHeader · CheckInAction · DateScopedAssignedItems · AssignedItemRow · QuantityIssueControl · WarningBanner · ActivityTimeline</code>],
          ['shadcn mapping', 'Day selector & status → Tabs/ToggleGroup · filters → Popover + Command · search → Input · result list → ScrollArea · items → custom rows · warnings → Alert · sheet → Sheet · badges → Badge.'],
          ['State', <>Selected <code>day</code> is top-level state; results, progress, header and detail all derive from <code>(query, day, filters)</code>. Per-attendee: <code>idle → matched → (warn?) → checking-in → checked-in(day) → undo-window</code>.</>],
          ['Data', 'Items model: { id, name, scope: "full"|dayKey, required, returnable, quantity, status }. itemValid(item, day) and issuedCount(p, day) drive every date-scoped view.'],
        ]}/>
      </C2NoteCard>
    </div>
  </div>
);

Object.assign(window, { C2_StatOptions, C2_Interactions, C2_Notes });
