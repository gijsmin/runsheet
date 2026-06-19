// Direction A — Guided stepper.
// Horizontal stepper at the top, single-step content centered in a 760px column.
// Each screen is a self-contained component that gets dropped into an Artboard.

const STEPS = [
  { n: 1, label: 'Start' },
  { n: 2, label: 'Basics' },
  { n: 3, label: 'Dates' },
  { n: 4, label: 'Guestlists' },
  { n: 5, label: 'Items' },
  { n: 6, label: 'Approval' },
  { n: 7, label: 'Review' },
];

const Stepper = ({ current }) => (
  <div className="stepper">
    {STEPS.map((s, i) => {
      const state = s.n === current ? 'active' : (s.n < current ? 'done' : 'todo');
      return (
        <React.Fragment key={s.n}>
          <div className={"step " + state}>
            <span className="step-num">{state === 'done' ? <Ic id="ic-check" w={11} h={11} /> : s.n}</span>
            <span className="step-label">{s.label}</span>
          </div>
          {i < STEPS.length - 1 && <span className={"step-bar " + (s.n < current ? 'done' : '')}></span>}
        </React.Fragment>
      );
    })}
  </div>
);

const StepShell = ({ current, title, intro, children, primary = 'Continue', primaryKbd = '↵', secondary = 'Skip for now', back = true, footnote }) => (
  <div className="step-shell">
    <Stepper current={current} />
    <div className="step-body">
      <div className="step-head">
        <div className="step-eyebrow">Step {current} of 7</div>
        <h2 className="step-title">{title}</h2>
        {intro && <p className="step-intro">{intro}</p>}
      </div>
      <div className="step-content">{children}</div>
    </div>
    <div className="step-footer">
      <div className="step-foot-left">
        {back && <Btn icon="ic-arrow-l">Back</Btn>}
        {footnote && <span className="step-foot-note">{footnote}</span>}
      </div>
      <div className="step-foot-right">
        <Btn kind="subtle">{secondary}</Btn>
        <Btn kind="primary" iconRight="ic-arrow-r" kbd={primaryKbd}>{primary}</Btn>
      </div>
    </div>
  </div>
);

// Wrap the step shell in the standard app chrome (sidebar + topbar + page head)
const StepPage = ({ children, breadcrumbs = ['Templates'], stepHead }) => (
  <div className="app">
    <Sidebar active="templates" />
    <main className="main">
      <Topbar trail={breadcrumbs} current="New template" />
      <div className="page-head" style={{ paddingBottom: 4 }}>
        <div className="titles">
          <h1 style={{ fontSize: 18 }}>New template</h1>
          <div className="subtitle">{stepHead || 'Set up a reusable event template'}</div>
        </div>
        <div className="actions" style={{ display: 'flex', gap: 8 }}>
          <Btn>Save as draft</Btn>
          <Btn kind="subtle">Exit</Btn>
        </div>
      </div>
      {children}
    </main>
  </div>
);

// ─── Step 1 · Start choice ──────────────────────────────────────────────────
const A1_Start = () => (
  <StepPage stepHead="How would you like to start?">
    <StepShell current={1} title="How do you want to start?" intro="Pick a starting point. You can change anything in the next steps." back={false} secondary="Skip and use defaults">
      <div className="start-grid">
        <button className="start-card recommended">
          <div className="start-icon"><Ic id="ic-sparkles" w={18} h={18} /></div>
          <div className="start-card-h">
            <div className="start-title">Suggested defaults<span className="rec-pill">Recommended</span></div>
            <div className="start-desc">Pre-fills common guestlists (Guests, Crew, Artists) and items (Ticket, Wristband). Best for most events.</div>
          </div>
          <ul className="start-bullets">
            <li><Ic id="ic-check" w={10} h={10} /> 4 guestlists</li>
            <li><Ic id="ic-check" w={10} h={10} /> 3 items</li>
            <li><Ic id="ic-check" w={10} h={10} /> Standard approval</li>
          </ul>
        </button>
        <button className="start-card">
          <div className="start-icon"><Ic id="ic-plus" w={16} h={16} /></div>
          <div className="start-card-h">
            <div className="start-title">Start from scratch</div>
            <div className="start-desc">An empty template. Add only what you need. Best when your event doesn't match anything else.</div>
          </div>
        </button>
        <button className="start-card">
          <div className="start-icon"><Ic id="ic-copy" w={15} h={15} /></div>
          <div className="start-card-h">
            <div className="start-title">Import from event or template</div>
            <div className="start-desc">Copy dates, guestlists, items and approval settings from anything in your workspace.</div>
          </div>
          <div className="start-foot-row">
            <span className="start-foot-meta">Suggested</span>
            <span className="import-chip"><span className="ev-thumb img-mainstage" style={{ width: 18, height: 18, borderRadius: 4 }}></span>Mainstage Fest 2026</span>
            <span className="import-chip"><span className="ev-thumb img-summit" style={{ width: 18, height: 18, borderRadius: 4 }}></span>Tech Summit</span>
          </div>
        </button>
      </div>
    </StepShell>
  </StepPage>
);

// ─── Step 2 · Basics ──────────────────────────────────────────────────
const A2_Basics = () => (
  <StepPage stepHead="Name, description and a few optional details">
    <StepShell current={2} title="Basic info" intro="Just the name to keep moving. Everything else is optional and can be edited later.">
      <div className="form-grid">
        <Field label="Template name" full>
          <TextInput value="Festival Weekend Template" />
        </Field>
        <Field label="Description" optional full hint="Helps your team know when to use this template.">
          <div className="textarea">
            <textarea defaultValue="Multi-day festival with build-up, two show days and load-out. Includes crew, artists and VIP defaults." />
          </div>
        </Field>
        <Field label="Cover image" optional full>
          <div className="cover-drop">
            <div className="cover-drop-icon"><Ic id="ic-image" w={18} h={18} /></div>
            <div className="cover-drop-text">
              <div className="cdt-title">Drop a cover image or <span className="lnk">browse</span></div>
              <div className="cdt-sub">PNG, JPG up to 4 MB · Recommended 1600×900</div>
            </div>
          </div>
        </Field>
        <Field label="Default location" optional hint="Used as the default for events created from this template.">
          <TextInput icon="ic-pin" placeholder="Add a venue or address" />
        </Field>
        <Field label="Timezone" hint="Detected from your workspace.">
          <Select value="Europe/Amsterdam · CET (UTC+1)" icon="ic-globe" />
        </Field>
      </div>
    </StepShell>
  </StepPage>
);

// ─── Step 3 · Dates (the most carefully designed) ─────────────────────
const A3_Dates = () => (
  <StepPage stepHead="Schedule the days of your event">
    <StepShell current={3} title="Event dates" intro="Add one day for a simple event, or many days for build-up, show days and load-out. You can reorder anytime.">
      <div className="dates-bulk-row">
        <div className="bulk-group">
          <Btn icon="ic-plus" kind="primary" size="sm">Add date</Btn>
          <div className="seg-btn">
            <button>Add range</button>
            <button>Duplicate last</button>
            <button>Generate show days…</button>
          </div>
        </div>
        <div style={{ flex: 1 }}></div>
        <div className="dates-summary">
          <span><b>4</b> days</span>
          <span className="sep">·</span>
          <span><b>2</b> show days</span>
          <span className="sep">·</span>
          <span>Fri May 8 → Mon May 11</span>
        </div>
      </div>

      <div className="dates-table">
        <div className="dt-head">
          <div></div>
          <div>Date</div>
          <div>Name</div>
          <div>Type</div>
          <div>Start</div>
          <div>End</div>
          <div style={{ textAlign: 'center' }}>Show day</div>
          <div></div>
        </div>
        {[
          { d: 'Fri May 8', day: 'Friday', name: 'Build-up', type: 'Build-up', start: '08:00', end: '20:00', show: false, kind: 'build' },
          { d: 'Sat May 9', day: 'Saturday', name: 'Show Day 1', type: 'Show day', start: '14:00', end: '02:00 +1d', show: true, kind: 'show' },
          { d: 'Sun May 10', day: 'Sunday', name: 'Show Day 2', type: 'Show day', start: '14:00', end: '02:00 +1d', show: true, kind: 'show' },
          { d: 'Mon May 11', day: 'Monday', name: 'Load-out', type: 'Load-out', start: '06:00', end: '16:00', show: false, kind: 'load' },
        ].map((r, i) => (
          <div className="dt-row" key={i}>
            <button className="dt-grip"><Ic id="ic-drag" w={12} h={12} /></button>
            <div className="dt-date">
              <div className="dt-d-main">{r.d}</div>
              <div className="dt-d-sub">{r.day}</div>
            </div>
            <div className="dt-input"><input defaultValue={r.name} /></div>
            <div className={"dt-type kind-" + r.kind}>
              <span className="dt-type-pill">{r.type}</span>
              <Ic id="ic-chev-down" w={10} h={10} className="dt-type-ch" />
            </div>
            <div className="dt-input mono"><input defaultValue={r.start} /></div>
            <div className="dt-input mono"><input defaultValue={r.end} /></div>
            <div className="dt-show"><Toggle on={r.show} sm /></div>
            <div className="dt-actions">
              <button className="dt-act"><Ic id="ic-copy" w={12} h={12} /></button>
              <button className="dt-act"><Ic id="ic-trash" w={12} h={12} /></button>
            </div>
          </div>
        ))}
      </div>

      <div className="dates-add-row">
        <button className="dates-add">
          <Ic id="ic-plus" w={12} h={12} />
          Add a date
        </button>
        <span className="dates-help">
          <Ic id="ic-info" w={12} h={12} />
          Tip: drag rows to reorder. Times can cross midnight (use "+1d" suffix).
        </span>
      </div>
    </StepShell>
  </StepPage>
);

// ─── Step 4 · Guestlists ──────────────────────────────────────────────
const A4_Guestlists = () => {
  const sugg = [
    { name: 'Guests',     desc: 'General attendees',         color: '#5E6AD2', icon: 'ic-user',   approval: 'auto',    on: true },
    { name: 'Crew',       desc: 'Production and operations', color: '#15824B', icon: 'ic-users',  approval: 'manual',  on: true },
    { name: 'Artists',    desc: 'Performers, talent',        color: '#9B4DCA', icon: 'ic-mic',    approval: 'manual',  on: true },
    { name: 'VIP',        desc: 'Sponsors, hosted guests',   color: '#C45D2E', icon: 'ic-star',   approval: 'manual',  on: true },
    { name: 'Volunteers', desc: 'Day-of helpers',            color: '#0E7C8C', icon: 'ic-users',  approval: 'auto',    on: false },
    { name: 'Press',      desc: 'Media and content teams',   color: '#4A6FAF', icon: 'ic-press',  approval: 'manual',  on: false },
    { name: 'Security',   desc: 'Stewards and security',     color: '#3D3D45', icon: 'ic-shield', approval: 'manual',  on: false },
  ];
  return (
    <StepPage stepHead="Add the default lists this template should create">
      <StepShell current={4} title="Guestlists" intro="Pick the lists every event from this template should have. You can tweak settings per list.">
        <div className="gl-grid">
          {sugg.map((g, i) => (
            <div className={"gl-card" + (g.on ? ' on' : '')} key={i}>
              <div className="gl-card-h">
                <div className="gl-swatch" style={{ background: g.color }}>
                  <Ic id={g.icon} w={13} h={13} />
                </div>
                <div className="gl-card-text">
                  <div className="gl-name">{g.name}</div>
                  <div className="gl-desc">{g.desc}</div>
                </div>
                <Toggle on={g.on} sm />
              </div>
              {g.on && (
                <div className="gl-card-foot">
                  <span className="gl-meta">Approval: <b>{g.approval === 'auto' ? 'Auto-approve' : 'Manual'}</b></span>
                  <span className="gl-meta">Visible to <b>members</b></span>
                  <button className="gl-edit"><Ic id="ic-edit" w={10} h={10} />Edit</button>
                </div>
              )}
            </div>
          ))}
          <button className="gl-add-card">
            <Ic id="ic-plus" w={14} h={14} />
            <div>
              <div className="gl-add-title">Custom guestlist</div>
              <div className="gl-add-desc">Name, color and approval behavior</div>
            </div>
          </button>
        </div>
        <div className="step-import-row">
          <Ic id="ic-copy" w={13} h={13} style={{ color: 'var(--text-3)' }} />
          <span style={{ color: 'var(--text-2)' }}>Have a list you reuse? <button className="link">Import guestlists from another event</button></span>
        </div>
      </StepShell>
    </StepPage>
  );
};

// ─── Step 5 · Items ───────────────────────────────────────────────────
const A5_Items = () => {
  const items = [
    { name: 'Ticket',           cat: 'Ticket',     icon: 'ic-ticket',   color: '#5E6AD2', on: true, qty: 'Per attendee', assign: 'Guests' },
    { name: 'Crew Wristband',   cat: 'Wristband',  icon: 'ic-band',     color: '#15824B', on: true, qty: 'Per attendee', assign: 'Crew' },
    { name: 'Artist Wristband', cat: 'Wristband',  icon: 'ic-band',     color: '#9B4DCA', on: true, qty: 'Per attendee', assign: 'Artists' },
    { name: 'Meal Voucher',     cat: 'Voucher',    icon: 'ic-voucher',  color: '#C45D2E', on: true, qty: '× 2 per day',  assign: 'Crew, Artists' },
    { name: 'Parking Pass',     cat: 'Pass',       icon: 'ic-parking',  color: '#4A6FAF', on: false, qty: 'On request',  assign: '—' },
    { name: 'Drink Tokens',     cat: 'Token',      icon: 'ic-drink',    color: '#0E7C8C', on: false, qty: '× 4 per day', assign: '—' },
    { name: 'Backstage Pass',   cat: 'Pass',       icon: 'ic-star',     color: '#8A5A12', on: false, qty: 'On request',  assign: '—' },
  ];
  return (
    <StepPage stepHead="Pick the items this template should include">
      <StepShell current={5} title="Template items" intro="Items become available to all attendees of events created from this template. Toggle what you need.">
        <div className="items-grid">
          {items.map((it, i) => (
            <div className={"item-card" + (it.on ? ' on' : '')} key={i}>
              <div className="item-row">
                <div className="item-icon" style={{ background: it.color + '15', color: it.color }}>
                  <Ic id={it.icon} w={14} h={14} />
                </div>
                <div className="item-text">
                  <div className="item-name">{it.name}</div>
                  <div className="item-cat">{it.cat}</div>
                </div>
                <Toggle on={it.on} sm />
              </div>
              {it.on && (
                <div className="item-foot">
                  <div className="item-meta-row">
                    <span className="item-meta-lbl">Quantity</span>
                    <span className="item-meta-val">{it.qty}</span>
                  </div>
                  <div className="item-meta-row">
                    <span className="item-meta-lbl">Assigned to</span>
                    <span className="item-meta-val">{it.assign}</span>
                  </div>
                  <div className="item-meta-row">
                    <span className="item-meta-lbl">Approval</span>
                    <span className="item-meta-val mute">Not required</span>
                  </div>
                </div>
              )}
            </div>
          ))}
          <button className="item-add-card">
            <Ic id="ic-plus" w={16} h={16} />
            <div className="item-add-title">Create item</div>
            <div className="item-add-desc">Define a new item inline</div>
          </button>
        </div>
        <div className="step-import-row">
          <Ic id="ic-copy" w={13} h={13} style={{ color: 'var(--text-3)' }} />
          <span style={{ color: 'var(--text-2)' }}>Reuse items? <button className="link">Import items from another event</button></span>
        </div>
      </StepShell>
    </StepPage>
  );
};

// ─── Step 6 · Approval ────────────────────────────────────────────────
const A6_Approval = () => (
  <StepPage stepHead="Decide who needs approval before they're confirmed">
    <StepShell current={6} title="Approval & defaults" intro="Keep it simple. You can fine-tune per guestlist later.">
      <div className="approval-section">
        <div className="approval-h">Default approval behavior</div>
        <div className="radio-list">
          {[
            { v: 'none', t: 'No approval required', d: 'Anyone added is confirmed instantly.', on: false },
            { v: 'sel',  t: 'Approval required for selected guestlists', d: 'Pick which lists. Most teams pick this.', on: true },
            { v: 'all',  t: 'Approval required for everyone', d: 'Every attendee starts as pending until reviewed.', on: false },
            { v: 'item', t: 'Approval required for selected items', d: 'Trigger approval based on item, not list.', on: false },
          ].map((o, i) => (
            <label className={"radio-card" + (o.on ? ' on' : '')} key={i}>
              <span className="radio-dot">{o.on && <span className="radio-fill"></span>}</span>
              <div>
                <div className="radio-t">{o.t}</div>
                <div className="radio-d">{o.d}</div>
              </div>
            </label>
          ))}
        </div>
      </div>
      <div className="approval-section">
        <div className="approval-h">Per-guestlist defaults</div>
        <div className="approval-table">
          {[
            { name: 'Guests',  c: '#5E6AD2', a: 'Auto-approve' },
            { name: 'Crew',    c: '#15824B', a: 'Manual' },
            { name: 'Artists', c: '#9B4DCA', a: 'Manual' },
            { name: 'VIP',     c: '#C45D2E', a: 'Manual' },
          ].map((g, i) => (
            <div className="approval-row" key={i}>
              <span className="gl-dot" style={{ background: g.c }}></span>
              <span className="ap-name">{g.name}</span>
              <div className="seg-radio">
                <button className={g.a === 'Auto-approve' ? 'on' : ''}>Auto-approve</button>
                <button className={g.a === 'Manual' ? 'on' : ''}>Manual</button>
                <button>Hidden</button>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="approval-section">
        <div className="approval-h">Other defaults</div>
        <div className="toggle-list">
          <div className="toggle-row"><div className="tr-text"><div className="tr-t">New attendees start as pending</div><div className="tr-d">When approval is required, new attendees enter a review queue.</div></div><Toggle on sm /></div>
          <div className="toggle-row"><div className="tr-text"><div className="tr-t">Allow attendee self-service changes</div><div className="tr-d">Attendees can update their name and contact details after registering.</div></div><Toggle sm /></div>
          <div className="toggle-row"><div className="tr-text"><div className="tr-t">Notify managers on pending</div><div className="tr-d">Email when an attendee needs review.</div></div><Toggle on sm /></div>
        </div>
      </div>
    </StepShell>
  </StepPage>
);

// ─── Step 7 · Review ──────────────────────────────────────────────────
const A7_Review = () => (
  <StepPage stepHead="Review and create your template">
    <StepShell
      current={7}
      title="Review & create"
      intro="Everything looks good? You can come back and edit any section."
      primary="Create template"
      primaryKbd="⌘↵"
      secondary="Save as draft"
    >
      <div className="review-grid">
        <ReviewBlock title="Basic info" step={2} note="Cover image not set">
          <div className="rv-pair"><span>Name</span><b>Festival Weekend Template</b></div>
          <div className="rv-pair"><span>Description</span><b>Multi-day festival with build-up, two show days and load-out.</b></div>
          <div className="rv-pair"><span>Location</span><b>Floriade Park, Almere</b></div>
          <div className="rv-pair"><span>Timezone</span><b>Europe/Amsterdam · CET</b></div>
        </ReviewBlock>
        <ReviewBlock title="Dates" step={3} note="4 days · 2 show days">
          <div className="rv-dates">
            {[
              ['Fri May 8',  'Build-up',   'build', '08:00–20:00'],
              ['Sat May 9',  'Show Day 1', 'show',  '14:00–02:00 +1d'],
              ['Sun May 10', 'Show Day 2', 'show',  '14:00–02:00 +1d'],
              ['Mon May 11', 'Load-out',   'load',  '06:00–16:00'],
            ].map((r, i) => (
              <div className="rv-date-row" key={i}>
                <div className="rv-d-date">{r[0]}</div>
                <div className={"dt-type-pill k-" + r[2]}>{r[1]}</div>
                <div className="rv-d-time mono">{r[3]}</div>
              </div>
            ))}
          </div>
        </ReviewBlock>
        <ReviewBlock title="Guestlists" step={4} note="4 lists">
          <div className="rv-chips">
            {[
              ['Guests',  '#5E6AD2', 'ic-user'],
              ['Crew',    '#15824B', 'ic-users'],
              ['Artists', '#9B4DCA', 'ic-mic'],
              ['VIP',     '#C45D2E', 'ic-star'],
            ].map((g, i) => (
              <span className="rv-chip" key={i}>
                <span className="rv-swatch" style={{ background: g[1] }}><Ic id={g[2]} w={9} h={9} /></span>
                {g[0]}
              </span>
            ))}
          </div>
        </ReviewBlock>
        <ReviewBlock title="Items" step={5} note="4 items">
          <div className="rv-chips">
            {[
              ['Ticket',           '#5E6AD2', 'ic-ticket'],
              ['Crew Wristband',   '#15824B', 'ic-band'],
              ['Artist Wristband', '#9B4DCA', 'ic-band'],
              ['Meal Voucher',     '#C45D2E', 'ic-voucher'],
            ].map((it, i) => (
              <span className="rv-chip" key={i}>
                <span className="rv-swatch" style={{ background: it[1] }}><Ic id={it[2]} w={9} h={9} /></span>
                {it[0]}
              </span>
            ))}
          </div>
        </ReviewBlock>
        <ReviewBlock title="Approval" step={6} note="Custom per list" full>
          <div className="rv-pair"><span>Default</span><b>Approval required for selected guestlists</b></div>
          <div className="rv-pair"><span>Auto-approve</span><b>Guests</b></div>
          <div className="rv-pair"><span>Manual</span><b>Crew, Artists, VIP</b></div>
        </ReviewBlock>
      </div>
      <div className="review-cta">
        <div className="review-cta-text">
          <div className="rcc-t">Ready to create</div>
          <div className="rcc-d">You can also create an event from this template right away.</div>
        </div>
        <Btn>Create event from template</Btn>
      </div>
    </StepShell>
  </StepPage>
);

const ReviewBlock = ({ title, step, note, full, children }) => (
  <div className={"review-block" + (full ? ' full' : '')}>
    <div className="rv-head">
      <div className="rv-title">{title}</div>
      <span className="rv-note">{note}</span>
      <button className="rv-edit"><Ic id="ic-edit" w={11} h={11} />Edit</button>
    </div>
    <div className="rv-body">{children}</div>
  </div>
);

// ─── Mobile · Dates (A) ───────────────────────────────────────────────
const A_Mobile_Dates = () => (
  <MobileFrame>
    <div className="m-topbar">
      <button className="m-back"><Ic id="ic-arrow-l" w={14} h={14} /></button>
      <div className="m-title">New template</div>
      <button className="m-x"><Ic id="ic-x" w={14} h={14} /></button>
    </div>
    <div className="m-stepper">
      <div className="m-step-text">Step 3 of 7 · Dates</div>
      <div className="m-step-bar"><span style={{ width: '43%' }}></span></div>
    </div>
    <div className="m-body">
      <h3 className="m-h">Event dates</h3>
      <p className="m-p">Add one day or several. Drag to reorder.</p>

      <div className="m-quick">
        <button className="m-quick-btn primary"><Ic id="ic-plus" w={12} h={12} /> Add date</button>
        <button className="m-quick-btn">Generate show days</button>
      </div>

      <div className="m-date-list">
        {[
          { d: 'Fri May 8',  name: 'Build-up',   t: 'build', tm: '08:00 → 20:00', show: false },
          { d: 'Sat May 9',  name: 'Show Day 1', t: 'show',  tm: '14:00 → 02:00 +1d', show: true },
          { d: 'Sun May 10', name: 'Show Day 2', t: 'show',  tm: '14:00 → 02:00 +1d', show: true },
          { d: 'Mon May 11', name: 'Load-out',   t: 'load',  tm: '06:00 → 16:00', show: false },
        ].map((r, i) => (
          <div className="m-date-card" key={i}>
            <div className="m-date-top">
              <div className="m-date-d">{r.d}</div>
              <span className={"dt-type-pill k-" + r.t}>{r.name}</span>
              {r.show && <span className="m-show-pip">Show day</span>}
            </div>
            <div className="m-date-time mono">{r.tm}</div>
            <div className="m-date-actions">
              <button><Ic id="ic-copy" w={12} h={12} /> Duplicate</button>
              <button><Ic id="ic-edit" w={12} h={12} /> Edit</button>
              <button className="danger"><Ic id="ic-trash" w={12} h={12} /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
    <div className="m-footer">
      <button className="m-foot-secondary">Skip</button>
      <button className="m-foot-primary">Continue <Ic id="ic-arrow-r" w={12} h={12} /></button>
    </div>
  </MobileFrame>
);

Object.assign(window, { A1_Start, A2_Basics, A3_Dates, A4_Guestlists, A5_Items, A6_Approval, A7_Review, A_Mobile_Dates });
