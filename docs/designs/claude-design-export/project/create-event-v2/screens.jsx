/* global React */
const {
  Ic, Shell, PageHead,
  BasicsSection, DatesSection, GuestlistsSection,
  ItemsSection, ApprovalSection, FinalSummary,
  DesignCanvas, DCSection, DCArtboard,
} = window;

// ────────────────────────────────────────────────
// One page, many states.
// We compose the same page from props — keeps every screen visually
// consistent and easier to compare side by side.
// ────────────────────────────────────────────────
const STATE_CONFIG = {
  // 1. Empty create event page
  empty: {
    label: 'Empty form',
    name: '', desc: '', loc: '', banner: false,
    subtitle: '',
    dates: 'empty',
    glOpen: false, glSel: [],
    itemsOpen: false, itemsSel: [],
    approvalOpen: false, approvalMode: 'none',
    showSummary: false,
    actionState: 'disabled',
    actionHint: 'A name and at least one show day are needed.',
  },

  // 2. Basics filled
  basics: {
    label: 'Basics filled',
    name: 'Product Launch Night',
    desc: 'Product reveal for the autumn lineup. Press preview at 17:30, doors at 18:00.',
    loc: 'Westergas, Klönneplein 1, Amsterdam',
    banner: true,
    subtitle: <><b>Product Launch Night</b> · Westergas, Amsterdam</>,
    dates: 'empty',
    glOpen: false, glSel: [],
    itemsOpen: false, itemsSel: [],
    approvalOpen: false, approvalMode: 'none',
    showSummary: false,
    actionState: 'disabled',
    actionHint: 'Add at least one show day to create.',
  },

  // 3. Dates empty (focused state)
  datesEmpty: {
    label: 'Dates — empty',
    name: 'Product Launch Night',
    desc: 'Product reveal for the autumn lineup. Press preview at 17:30, doors at 18:00.',
    loc: 'Westergas, Klönneplein 1, Amsterdam',
    banner: true,
    subtitle: <><b>Product Launch Night</b> · Westergas, Amsterdam</>,
    dates: 'empty',
    glOpen: false, glSel: [],
    itemsOpen: false, itemsSel: [],
    approvalOpen: false, approvalMode: 'none',
    showSummary: false,
    actionState: 'disabled',
    actionHint: 'Add at least one show day to create.',
  },

  // 4. Dates filled
  datesFilled: {
    label: 'Dates — filled',
    name: 'Product Launch Night',
    desc: 'Product reveal for the autumn lineup. Press preview at 17:30, doors at 18:00.',
    loc: 'Westergas, Klönneplein 1, Amsterdam',
    banner: true,
    subtitle: <><b>Product Launch Night</b> · Westergas, Amsterdam · Jun 2 – 4</>,
    dates: 'filled',
    glOpen: false, glSel: [],
    itemsOpen: false, itemsSel: [],
    approvalOpen: false, approvalMode: 'none',
    showSummary: false,
    actionState: 'enabled',
    actionHint: 'Ready to create. Optional sections can be added later.',
  },

  // 5. Dates validation
  datesInvalid: {
    label: 'Dates — validation',
    name: 'Product Launch Night',
    desc: 'Product reveal for the autumn lineup. Press preview at 17:30, doors at 18:00.',
    loc: 'Westergas, Klönneplein 1, Amsterdam',
    banner: true,
    subtitle: <><b>Product Launch Night</b> · Westergas, Amsterdam</>,
    dates: 'invalid',
    glOpen: false, glSel: [],
    itemsOpen: false, itemsSel: [],
    approvalOpen: false, approvalMode: 'none',
    showSummary: false,
    actionState: 'disabled',
    actionHint: 'Resolve 2 date issues to create.',
    actionHintTone: 'err',
  },

  // 6. Guestlists expanded
  guestlists: {
    label: 'Guestlists open',
    name: 'Product Launch Night',
    desc: 'Product reveal for the autumn lineup. Press preview at 17:30, doors at 18:00.',
    loc: 'Westergas, Klönneplein 1, Amsterdam',
    banner: true,
    subtitle: <><b>Product Launch Night</b> · Westergas, Amsterdam · Jun 2 – 4</>,
    dates: 'filled',
    glOpen: true, glSel: ['guests', 'crew', 'press', 'vip'],
    itemsOpen: false, itemsSel: [],
    approvalOpen: false, approvalMode: 'none',
    showSummary: false,
    actionState: 'enabled',
    actionHint: 'Ready to create.',
    scrollTo: 'guestlists',
  },

  // 7. Items expanded
  items: {
    label: 'Items open',
    name: 'Product Launch Night',
    desc: 'Product reveal for the autumn lineup. Press preview at 17:30, doors at 18:00.',
    loc: 'Westergas, Klönneplein 1, Amsterdam',
    banner: true,
    subtitle: <><b>Product Launch Night</b> · Westergas, Amsterdam · Jun 2 – 4</>,
    dates: 'filled',
    glOpen: false, glSel: ['guests', 'crew', 'press', 'vip'],
    itemsOpen: true,  itemsSel: ['ticket', 'crew-band', 'backstage', 'meal', 'drink', 'parking'],
    approvalOpen: false, approvalMode: 'none',
    showSummary: false,
    actionState: 'enabled',
    actionHint: 'Ready to create.',
    scrollTo: 'items',
  },

  // 8. Approvals expanded
  approval: {
    label: 'Approval open',
    name: 'Product Launch Night',
    desc: 'Product reveal for the autumn lineup. Press preview at 17:30, doors at 18:00.',
    loc: 'Westergas, Klönneplein 1, Amsterdam',
    banner: true,
    subtitle: <><b>Product Launch Night</b> · Westergas, Amsterdam · Jun 2 – 4</>,
    dates: 'filled',
    glOpen: false, glSel: ['guests', 'crew', 'press', 'vip'],
    itemsOpen: false, itemsSel: ['ticket', 'crew-band', 'backstage', 'meal', 'drink', 'parking'],
    approvalOpen: true, approvalMode: 'per',
    showSummary: false,
    actionState: 'enabled',
    actionHint: 'Ready to create.',
    scrollTo: 'approval',
  },

  // 9. Ready to create — with summary
  ready: {
    label: 'Ready to create',
    name: 'Product Launch Night',
    desc: 'Product reveal for the autumn lineup. Press preview at 17:30, doors at 18:00.',
    loc: 'Westergas, Klönneplein 1, Amsterdam',
    banner: true,
    subtitle: <><b>Product Launch Night</b> · Westergas, Amsterdam · Jun 2 – 4</>,
    dates: 'filled',
    glOpen: false, glSel: ['guests', 'crew', 'press', 'vip'],
    itemsOpen: false, itemsSel: ['ticket', 'crew-band', 'backstage', 'meal', 'drink', 'parking'],
    approvalOpen: false, approvalMode: 'per',
    showSummary: true,
    actionState: 'enabled',
    actionHint: 'Ready to create. Optional sections look good.',
    actionHintTone: 'ok',
    scrollTo: 'summary',
  },
};

function CreateEventPage({ stateKey }) {
  const c = STATE_CONFIG[stateKey];
  if (!c) return null;

  // Build action bar
  const disabled = c.actionState !== 'enabled';
  const hintCls = c.actionHintTone === 'err' ? 'err'
              : c.actionHintTone === 'warn' ? 'warn'
              : c.actionHintTone === 'ok'   ? '' : '';

  return (
    <Shell>
      <div className="page">
        <PageHead subtitle={c.subtitle} />

        <BasicsSection
          name={c.name}
          desc={c.desc}
          location={c.loc}
          bannerFilled={c.banner}
        />

        <DatesSection state={c.dates} />

        <GuestlistsSection open={c.glOpen} selected={c.glSel} />
        <ItemsSection     open={c.itemsOpen} selected={c.itemsSel} />
        <ApprovalSection  open={c.approvalOpen} mode={c.approvalMode} />

        {c.showSummary && <FinalSummary ready={true} />}

        <div className="action-bar">
          <span className={`hint ${hintCls}`}>{c.actionHint}</span>
          <span className="grow"></span>
          <button className="btn ghost sm">Save draft</button>
          <button className="btn primary sm with-kbd" disabled={disabled}>
            Create event<span className="kbd kbd-on-dark">⌘↵</span>
          </button>
        </div>
      </div>
    </Shell>
  );
}

// ────────────────────────────────────────────────
// Mobile dates state — same logic, condensed
// ────────────────────────────────────────────────
function MobileDates() {
  return (
    <div style={{ display: 'grid', placeItems: 'center', height: '100%', padding: 20, background: '#EDEDF0' }}>
      <div className="mob">
        <div className="stat-bar">
          <span>9:41</span>
          <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center', fontSize: 11 }}>
            <span>5G</span>
            <svg width="14" height="10" viewBox="0 0 14 10"><rect x="0.5" y="0.5" width="11" height="9" rx="1.5" fill="none" stroke="currentColor" strokeWidth="0.8" /><rect x="2" y="2" width="8" height="6" fill="currentColor" /><rect x="12" y="3" width="1.5" height="4" rx="0.5" fill="currentColor" /></svg>
          </span>
        </div>
        <div className="mhead">
          <button className="back"><Ic id="ic-back" w={14} /></button>
          <div className="t">Create event</div>
          <span className="draft-badge"><span className="d"></span>Draft</span>
        </div>
        <div className="mscroll">
          <div style={{ fontSize: 19, fontWeight: 600, letterSpacing: '-0.012em', marginBottom: 2 }}>Product Launch Night</div>
          <div style={{ color: 'var(--text-3)', fontSize: 12.5, marginBottom: 16 }}>Westergas, Amsterdam</div>

          <div className="mh2">
            Dates <span style={{ color: 'var(--err)', marginLeft: 2 }}>*</span>
            <span className="grow"></span>
            <span className="add"><Ic id="ic-plus" w={10} />Add</span>
          </div>

          <div className="mdate">
            <div className="top">
              <div className="nm">Build & soundcheck</div>
              <span className="type-chip build"><span className="d"></span>Build-up</span>
            </div>
            <div className="time">14:00 – 19:00</div>
            <div className="date">Tue Jun 2</div>
          </div>

          <div className="mdate">
            <div className="top">
              <div className="nm">Main event</div>
              <span className="type-chip show"><span className="d"></span>Show day</span>
            </div>
            <div className="time">18:00 – 00:30</div>
            <div className="date">Wed Jun 3</div>
            <div className="overnight"><Ic id="ic-info" w={11} />Ends next day · 6h 30m</div>
          </div>

          <div className="mdate">
            <div className="top">
              <div className="nm">Strike</div>
              <span className="type-chip break"><span className="d"></span>Breakdown</span>
            </div>
            <div className="time">08:00 – 11:00</div>
            <div className="date">Thu Jun 4</div>
          </div>

          <div className="qa-row">
            <span className="qa"><Ic id="ic-plus" w={10} />Show day</span>
            <span className="qa"><Ic id="ic-plus" w={10} />Build-up</span>
            <span className="qa"><Ic id="ic-plus" w={10} />Breakdown</span>
            <span className="qa"><Ic id="ic-sparkles" w={10} />One-day</span>
          </div>

          <div className="dates-tz" style={{ marginTop: 4 }}>
            Times in <a>GMT+2 · Europe / Amsterdam</a>
          </div>
        </div>
        <div className="mfoot">
          <button className="btn ghost sm">Save</button>
          <span className="grow"></span>
          <button className="btn primary sm">Create event</button>
        </div>
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────
// UX + Implementation notes — printed as artboards too
// ────────────────────────────────────────────────
function UXNotes() {
  return (
    <div style={{ padding: 28, background: '#FCFCFD', height: '100%' }}>
      <div className="note">
        <h3>UX rationale — why this feels lighter than a wizard</h3>
        <ul>
          <li><b>One page, not five steps.</b> Required basics (name + at least one show day) live at the top. Everything else is optional and collapsible. The user always sees the whole shape of what they're creating.</li>
          <li><b>Quiet section headers, no card grids.</b> Sections are dividers, not boxes. Optional sections collapse to a single row with a state pill — so a user who wants to skip them sees a clean form, not skipped steps.</li>
          <li><b>Dates as a compact schedule editor.</b> Inline-edit cells (no spreadsheet borders, no separate row drawer). Quick-add chips at the bottom replace a wizard's "What kind of event?" step.</li>
          <li><b>Overnight, overlap and ordering are surfaced as row meta</b> — calm by default, red only when blocking. End-time-before-start is the only hard validation we surface inline.</li>
          <li><b>Approval starts as three options.</b> Per-guestlist expands inline, no nested modal. Submission/change deadlines live behind "Advanced".</li>
          <li><b>Final summary, not a review step.</b> The bottom of the page is a quiet read of what's been set, with create + save draft. Optional sections never block — they show a warn dot, not an error.</li>
          <li><b>Subtitle becomes the breadcrumb proof.</b> As soon as the name is typed, the subtitle on the page head reflects "Product Launch Night · Westergas, Amsterdam" — same line as a breadcrumb but for the form itself.</li>
        </ul>
      </div>
    </div>
  );
}

function ImplNotes() {
  return (
    <div style={{ padding: 28, background: '#FCFCFD', height: '100%' }}>
      <div className="note">
        <h3>Implementation notes — React / Tailwind / shadcn/ui</h3>
        <ul>
          <li><b>Page shell.</b> Existing <code>{'<AppShell>'}</code> wraps everything — sidebar + topbar + scroll area come for free. The page itself is a single <code>{'<main>'}</code> with <code>max-w-[720px] mx-auto py-10 px-7</code>.</li>
          <li><b>State.</b> Single <code>useReducer</code> for the event draft. Fields are uncontrolled-friendly via <code>react-hook-form</code> with zod schema; dates is a field array (<code>useFieldArray</code>) keyed by uuid.</li>
          <li><b>Inputs.</b> shadcn <code>Input</code>, <code>Textarea</code>, <code>Select</code>, <code>Popover</code> for the timezone and date pickers. The big name field is a <code>Heading</code>-styled <code>Input</code> with <code>border-0 shadow-none px-0</code>.</li>
          <li><b>Dates editor.</b> Native CSS grid (<code>grid-cols-[1.6fr_110px_110px_144px_28px]</code>), each cell wraps a controlled <code>Input</code> with <code>variant="ghost"</code>; row meta is a second row inside the same grid using <code>col-span-full</code>. Type uses a <code>DropdownMenu</code> instead of a select for the chip styling.</li>
          <li><b>Optional sections.</b> shadcn <code>Collapsible</code> with controlled <code>open</code> bound to the draft state. The pill summary in the closed header is derived state (<code>useMemo</code>).</li>
          <li><b>Guestlists / items.</b> Each row is a <code>label</code> wrapping a hidden checkbox — keeps native a11y. The auto/manual toggle is a shadcn <code>ToggleGroup type="single"</code> shown only on selected rows.</li>
          <li><b>Validation.</b> Zod schema with <code>superRefine</code> for cross-row checks (overlap, end-before-start). The action bar reads the form's <code>formState.isValid</code> + a <code>hasShowDay</code> selector to enable create.</li>
          <li><b>Action bar.</b> <code>sticky bottom-0</code> with a top fade so it sits over the form without a hard border. The summary block above it is just one more section — no separate "review" route.</li>
          <li><b>Routing.</b> Single page at <code>/events/new</code>. <code>Save draft</code> calls <code>POST /events</code> with <code>status: draft</code>; <code>Create event</code> requires required-fields and flips to <code>status: scheduled</code>.</li>
        </ul>
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────
// Mount the design canvas
// ────────────────────────────────────────────────
const W = 1280, H = 900;
const STATES_DESKTOP = [
  ['empty',        '1 · Empty form'],
  ['basics',       '2 · Basics filled'],
  ['datesEmpty',   '3 · Dates empty'],
  ['datesFilled',  '4 · Dates filled'],
  ['datesInvalid', '5 · Dates validation'],
  ['guestlists',   '6 · Guestlists open'],
  ['items',        '7 · Items open'],
  ['approval',     '8 · Approval open'],
  ['ready',        '9 · Ready to create'],
];

function App() {
  return (
    <DesignCanvas
      title="Create event — v2"
      subtitle="Centered single-page form inside the Attendoor workspace. Quiet sections, progressive optional setup, calm validation."
    >
      <DCSection
        id="desktop"
        title="Desktop · 1280 wide"
        subtitle="The complete page across its states. Scroll inside each artboard."
      >
        {STATES_DESKTOP.map(([k, label]) => (
          <DCArtboard key={k} id={k} label={label} width={W} height={H}>
            <CreateEventPage stateKey={k} />
          </DCArtboard>
        ))}
      </DCSection>

      <DCSection
        id="mobile"
        title="Mobile · dates screen"
        subtitle="Each section becomes its own screen on mobile, with the dates editor as compact cards."
      >
        <DCArtboard id="mob-dates" label="10 · Mobile dates" width={460} height={840}>
          <MobileDates />
        </DCArtboard>
      </DCSection>

      <DCSection
        id="notes"
        title="Notes"
        subtitle="Why this is simpler than a wizard, and how to build it."
      >
        <DCArtboard id="ux-notes" label="UX rationale" width={840} height={520}>
          <UXNotes />
        </DCArtboard>
        <DCArtboard id="impl-notes" label="Implementation notes" width={840} height={620}>
          <ImplNotes />
        </DCArtboard>
      </DCSection>
    </DesignCanvas>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <>
    <window.IconSprite />
    <App />
  </>
);
