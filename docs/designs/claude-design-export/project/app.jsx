// Attendoor — Create Event guided flow (v2)
// Composition. 10 deliverables across one design canvas.

const Note = ({ width = 540, children }) => (
  <div className="att-note" style={{ width }}>{children}</div>
);

// Data ─────────────────────────────────────────────
const dates3 = [
  { name: 'Build & soundcheck', type: 'build', date: 'Tue, Jun 2, 2026', start: '14:00', end: '19:00' },
  { name: 'Main event',         type: 'show',  date: 'Wed, Jun 3, 2026', start: '18:00', end: '00:30', overnight: true },
  { name: 'Strike',             type: 'break', date: 'Thu, Jun 4, 2026', start: '08:00', end: '11:00' },
];
const datesInvalid = [
  { name: 'Build & soundcheck', type: 'build', date: 'Tue, Jun 2, 2026', start: '14:00', end: '19:00' },
  { name: 'Main event',         type: 'show',  date: 'Wed, Jun 3, 2026', start: '18:00', end: '00:30', overnight: true },
  { name: 'Strike',             type: 'break', date: 'Thu, Jun 4, 2026', start: '11:00', end: '08:00',
    endErr: true, errorText: 'End time 08:00 is before start time 11:00. Mark as overnight if intended.' },
  { name: 'Late cleanup',       type: 'other', date: 'Wed, Jun 3, 2026', start: '15:00', end: '20:00',
    dateErr: true, errorText: 'Overlaps with Wed Jun 3 · 18:00–00:30 (Main event).' },
];

// Footer factories ─────────────────────────────────
const fBack       = <Btn size="sm" variant="ghost" icon={CeIc.ChevL(12)}>Back</Btn>;
const fContinue   = <Btn size="sm" variant="primary">Continue {CeIc.ChevR(12)}</Btn>;
const fContinueOff= <Btn size="sm" variant="primary" disabled>Continue</Btn>;
const fSave       = <span className="save-note"><span className="pulse"/>Draft saved 4s ago</span>;
const fSaveLong   = (txt) => <span className="save-note"><span className="pulse"/>{txt}</span>;
const fSaveNone   = null;

const Footer = ({
  hideBack, primary, save, secondary,
}) => (
  <div className="stp-foot">
    {hideBack ? <span/> : fBack}
    <span className="grow"/>
    {save}
    {secondary}
    {primary}
  </div>
);

// ════════════════════════════════════════════════════
// APP
// ════════════════════════════════════════════════════
const App = () => (
  <DesignCanvas>

    {/* ── OVERVIEW ── */}
    <DCSection
      id="overview"
      title="Create event · guided flow"
      subtitle="A page-based creation flow inside the existing Attendoor dashboard. One focused step at a time, compact horizontal progress, friendly card patterns. Discard of the previous setup-dashboard direction."
    >
      <DCArtboard id="why-lighter" label="Why this is lighter" width={560} height={680}>
        <Note width={528}>
          <h1>Why this version feels lighter</h1>
          <p>The previous direction crammed every section onto one page with a sticky right-rail checklist. It read like an admin <i>system setup</i> screen — dense, gray, and operational. This version moves to a polished, page-based creation flow.</p>

          <h2>What changes</h2>
          <ul>
            <li><b>One step visible at a time.</b> A single focused card per screen — no long scroll, no stacked summaries.</li>
            <li><b>Compact progress strip</b> instead of a sticky checklist. Six labelled steps near the page header. Click to jump back to any completed step.</li>
            <li><b>Card and chip selection</b> for Guestlists, Items, and Approvals — friendly, not table-shaped.</li>
            <li><b>Refined schedule editor</b> with type chips, soft inputs and inline validation. Looks like a schedule, not a database.</li>
            <li><b>Save draft is subtle</b> — page header + footer save-state — never a sticky bar.</li>
            <li><b>No big gray summary blocks</b>, no “Required / Optional” hierarchy in the chrome. Required is enforced at validation, not visual weight.</li>
            <li><b>Create event lives only on Review.</b> Earlier steps use <i>Back</i> / <i>Continue</i>.</li>
          </ul>

          <h2>What's kept</h2>
          <p>The Attendoor dashboard shell — sidebar, topbar, breadcrumb, page header chrome, buttons, badges, inputs, save-state pill. The route still reads as <code>Events / New event</code>.</p>

          <h2>Visual reuse map</h2>
          <ul>
            <li><b>Sidebar &amp; topbar</b> — lifted from <code>Events v6.html</code>.</li>
            <li><b>Page header</b> — same 22 / 600 / -0.018em title and 13px muted sub.</li>
            <li><b>Inputs, selects, buttons, badges</b> — same accent &amp; border tokens, just sized one notch larger (height 38px) inside the step card for the calmer feel.</li>
            <li><b>Type-chip palette</b> — extracted from the previous schedule's dot colors and re-skinned as soft chips.</li>
            <li><b>Selection cards</b> — distilled from the earlier card-based Guestlists/Items exploration: small icon tile, name, description, soft check pill, accent ring on selection.</li>
          </ul>
        </Note>
      </DCArtboard>

      <DCArtboard id="impl-notes" label="Implementation notes" width={520} height={680}>
        <Note width={488}>
          <h1>React + Tailwind + shadcn/ui</h1>

          <h2>Routing &amp; state</h2>
          <ul>
            <li>Page lives at <code>/events/new/[step]</code> in the Next.js app router. Steps are real URLs, so browser back/forward and deep links work.</li>
            <li>One <code>EventDraft</code> store (Zustand). Autosaves 400ms after blur via <code>PATCH /api/drafts/:id</code>.</li>
            <li>Same Zod schema as <i>Create</i>. <code>continueDisabled</code> = <code>!schema.step.safeParse(draft).success</code>.</li>
          </ul>

          <h2>Component map</h2>
          <ul>
            <li><code>&lt;PageHeader/&gt;</code> — reused from <code>events</code> route.</li>
            <li><code>&lt;ProgressStrip/&gt;</code> — new; renders <code>Link</code>s only for already-visited steps.</li>
            <li><code>&lt;StepCard/&gt;</code> — wraps shadcn <code>Card</code>. <code>data-state="active|done|errored|skipped"</code>.</li>
            <li><code>&lt;ScheduleEditor/&gt;</code> — TanStack Table v8 with virtualization above ~20 rows. Drag with <code>@dnd-kit/sortable</code>. Inline validation comes from <code>schema.dates.refine(…)</code>.</li>
            <li><code>&lt;SelectableCard/&gt;</code> — single primitive shared by guestlist cards, item cards, and approval mode cards.</li>
            <li><code>&lt;ReviewSection/&gt;</code> — section card with an <i>Edit</i> link that pushes <code>/events/new/&lt;step&gt;?return=review</code>.</li>
          </ul>

          <h2>Validation</h2>
          <ul>
            <li>Required to create: <code>name.length &gt; 0</code> AND <code>dates.some(d =&gt; d.type === 'show' &amp;&amp; valid)</code>.</li>
            <li>Optional steps surface as <i>Not configured</i> on Review without warning color.</li>
            <li>Time overlap and overnight-window checks live in the Zod schema and run client-side.</li>
          </ul>

          <h2>Responsive</h2>
          <ul>
            <li><code>≥ lg</code>: as shown.</li>
            <li><code>md</code>: progress strip wraps to two rows; step card has the same width as the page.</li>
            <li><code>sm</code>: progress collapses into pill row at top; date table becomes stacked cards; bottom action bar pins to keyboard.</li>
          </ul>
        </Note>
      </DCArtboard>
    </DCSection>

    {/* ── DESKTOP STEPS ── */}
    <DCSection
      id="desktop"
      title="Desktop · the guided flow"
      subtitle="Centered content area, max-width 880px. Subtle progress, one focused step card per screen. Save draft in the header and footer, Create event only on Review."
    >

      {/* 01 · Basics empty */}
      <DCArtboard id="basics-empty" label="01 · Basics — empty" width={1280} height={1080}>
        <FrameV2
          current="basics" done={[]} focusedEvent="Untitled draft" hasDraft={false}
          saveState="idle"
        >
          <BasicsStep mode="empty" startOn="blank" footer={
            <Footer hideBack save={null} primary={fContinueOff}/>
          }/>
        </FrameV2>
      </DCArtboard>

      {/* 02 · Basics filled */}
      <DCArtboard id="basics-filled" label="02 · Basics — filled" width={1280} height={1080}>
        <FrameV2
          current="basics" done={[]}
          focusedEvent="Product Launch Night"
          sub="Product Launch Night · Westergas, Amsterdam"
          saveState="saved"
        >
          <BasicsStep mode="filled" bannerUploaded showStartFrom={false} footer={
            <Footer hideBack save={fSave} primary={fContinue}/>
          }/>
        </FrameV2>
      </DCArtboard>

      {/* 03 · Dates empty */}
      <DCArtboard id="dates-empty" label="03 · Dates — empty" width={1280} height={800}>
        <FrameV2
          current="dates" done={['basics']}
          focusedEvent="Product Launch Night"
          sub="Product Launch Night · Westergas, Amsterdam"
          saveState="saved"
        >
          <DatesStep mode="empty" rows={[]} footer={
            <Footer save={fSaveLong('Draft saved 8s ago')} primary={fContinueOff}/>
          }/>
        </FrameV2>
      </DCArtboard>

      {/* 04 · Dates filled */}
      <DCArtboard id="dates-filled" label="04 · Dates — filled" width={1280} height={920}>
        <FrameV2
          current="dates" done={['basics']}
          focusedEvent="Product Launch Night"
          sub="Product Launch Night · Westergas, Amsterdam"
          saveState="saved"
        >
          <DatesStep mode="filled" rows={dates3} footer={
            <Footer save={fSaveLong('Draft saved 12s ago')} primary={fContinue}/>
          }/>
        </FrameV2>
      </DCArtboard>

      {/* 05 · Dates validation */}
      <DCArtboard id="dates-invalid" label="05 · Dates — validation" width={1280} height={1060}>
        <FrameV2
          current="dates" done={['basics']} errored={['dates']}
          focusedEvent="Product Launch Night"
          sub="Product Launch Night · Westergas, Amsterdam"
          saveState="saved"
        >
          <DatesStep
            mode="invalid"
            rows={datesInvalid}
            errors={[
              'Strike: End time 08:00 is before start time 11:00. Mark as overnight if intended.',
              'Late cleanup: Overlaps with Wed Jun 3 · 18:00–00:30 (Main event).',
            ]}
            footer={
              <Footer save={fSaveLong('Draft saved 12s ago')} primary={fContinueOff}/>
            }
          />
        </FrameV2>
      </DCArtboard>

      {/* 06 · Guestlists */}
      <DCArtboard id="guestlists" label="06 · Guestlists" width={1280} height={1080}>
        <FrameV2
          current="guestlists" done={['basics', 'dates']}
          focusedEvent="Product Launch Night"
          sub="Product Launch Night · Westergas, Amsterdam"
          saveState="saved"
        >
          <GuestlistsStep
            selected={['guests', 'crew', 'press', 'vip']}
            footer={<Footer save={fSaveLong('Draft saved 32s ago')} primary={fContinue}/>}
          />
        </FrameV2>
      </DCArtboard>

      {/* 07 · Items */}
      <DCArtboard id="items" label="07 · Items" width={1280} height={1180}>
        <FrameV2
          current="items" done={['basics', 'dates', 'guestlists']}
          focusedEvent="Product Launch Night"
          sub="Product Launch Night · Westergas, Amsterdam"
          saveState="saved"
        >
          <ItemsStep
            selected={['ticket', 'crew-wrist', 'backstage', 'meal', 'drink', 'parking']}
            footer={<Footer save={fSaveLong('Draft saved 1m ago')} primary={fContinue}/>}
          />
        </FrameV2>
      </DCArtboard>

      {/* 08 · Approvals */}
      <DCArtboard id="approvals" label="08 · Approvals" width={1280} height={1200}>
        <FrameV2
          current="approvals" done={['basics', 'dates', 'guestlists', 'items']}
          focusedEvent="Product Launch Night"
          sub="Product Launch Night · Westergas, Amsterdam"
          saveState="saved"
        >
          <ApprovalsStep
            mode="per"
            advancedOpen
            lists={['guests', 'crew', 'press', 'vip']}
            footer={<Footer save={fSaveLong('Draft saved 2m ago')} primary={fContinue}/>}
          />
        </FrameV2>
      </DCArtboard>

      {/* 09 · Review */}
      <DCArtboard id="review" label="09 · Review and create" width={1280} height={1380}>
        <FrameV2
          current="review" done={['basics', 'dates', 'guestlists', 'items', 'approvals']}
          focusedEvent="Product Launch Night"
          sub="Product Launch Night · Westergas, Amsterdam"
          saveState="saved"
        >
          <ReviewStep footer={
            <Footer
              save={fSaveLong('Draft saved 2m ago')}
              primary={<Btn size="sm" variant="primary">Create event {CeIc.ChevR(12)}</Btn>}
            />
          }/>
        </FrameV2>
      </DCArtboard>
    </DCSection>

    {/* ── MOBILE ── */}
    <DCSection
      id="mobile"
      title="Mobile · Dates step"
      subtitle="Same flow, stacked. Progress becomes a swipeable pill row at the top, dates collapse into cards. Sticky action bar at the bottom (keyboard-aware)."
    >
      <DCArtboard id="mobile-dates" label="Mobile · Dates with validation" width={440} height={820}>
        <div style={{ display: 'grid', placeItems: 'center', width: '100%', height: '100%' }}>
          <MobileDatesScreen/>
        </div>
      </DCArtboard>

      <DCArtboard id="mobile-notes" label="Mobile notes" width={420} height={820}>
        <Note width={388}>
          <h1>Mobile · what changes</h1>

          <h2>Chrome</h2>
          <ul>
            <li>Sidebar is dropped. Page becomes full-bleed.</li>
            <li>The page header is replaced by a slim topbar — back arrow, event name, and a one-tap <i>Save</i>.</li>
            <li>Progress strip becomes a horizontally-scrollable pill row. Current step is filled, completed steps glow green, errored steps glow red.</li>
          </ul>

          <h2>Dates step</h2>
          <ul>
            <li>Rows become cards. Each card stacks date, type, start, and end into a 2×2 grid.</li>
            <li>Validation appears inline at the bottom of the offending card, with a red top banner summarising the issue count.</li>
            <li>Overnight times keep the same <code>ends next day</code> helper.</li>
            <li>Presets and <i>Add date</i> sit below the list, never above it.</li>
          </ul>

          <h2>Action bar</h2>
          <p>Sticky to the keyboard. Three columns: <b>Back</b> · save state · <b>Continue</b>. Primary stays disabled while the step has errors.</p>

          <h2>This is still a page</h2>
          <p>Browser back behaves normally. No drawer, no bottom sheet, no dialog. The bottom bar is workspace chrome, not modal chrome — same primitive as the desktop step footer.</p>
        </Note>
      </DCArtboard>
    </DCSection>

  </DesignCanvas>
);

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App/>);
