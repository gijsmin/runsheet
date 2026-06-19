// Direction B — Template Builder.
// One page. Sections are accordion blocks with inline editing. No forced order.
// Right rail shows live progress + jump-to-section. Saves continuously.

// Right rail: progress + jump navigation
const BuilderRail = ({ active = 'dates' }) => {
  const sections = [
    { id: 'basics',     label: 'Basic info',  status: 'done', meta: 'Festival Weekend' },
    { id: 'dates',      label: 'Dates',       status: 'progress', meta: '4 days · 2 show' },
    { id: 'guestlists', label: 'Guestlists',  status: 'done', meta: '4 lists' },
    { id: 'items',      label: 'Items',       status: 'done', meta: '4 items' },
    { id: 'approval',   label: 'Approval',    status: 'todo', meta: 'Not configured' },
  ];
  const done = sections.filter(s => s.status === 'done').length;
  return (
    <div className="builder-rail">
      <div className="rail-progress">
        <div className="rail-pct">
          <svg width="44" height="44" viewBox="0 0 44 44">
            <circle cx="22" cy="22" r="18" fill="none" stroke="var(--border-2)" strokeWidth="3" />
            <circle cx="22" cy="22" r="18" fill="none" stroke="var(--accent)" strokeWidth="3"
              strokeDasharray={113} strokeDashoffset={113 - (done / sections.length) * 113}
              strokeLinecap="round" transform="rotate(-90 22 22)" />
          </svg>
          <span className="rail-pct-num">{done}/{sections.length}</span>
        </div>
        <div className="rail-progress-text">
          <div className="rpt-t">Almost there</div>
          <div className="rpt-d">1 section left</div>
        </div>
      </div>
      <div className="rail-jump">
        {sections.map(s => (
          <a className={"rail-link" + (s.id === active ? ' active' : '')} key={s.id}>
            <span className={"rail-status status-" + s.status}>
              {s.status === 'done' && <Ic id="ic-check" w={9} h={9} />}
              {s.status === 'progress' && <span className="rail-dot"></span>}
            </span>
            <div className="rail-link-text">
              <div className="rl-t">{s.label}</div>
              <div className="rl-m">{s.meta}</div>
            </div>
          </a>
        ))}
      </div>
      <div className="rail-foot">
        <Btn kind="primary" icon="ic-check" style={{ width: '100%' }}>Create template</Btn>
        <button className="rail-link-small">Save as draft</button>
        <button className="rail-link-small">Create event from this</button>
      </div>
    </div>
  );
};

// Section header used inside the builder
const BuilderSection = ({ id, n, title, meta, status = 'editing', open = true, optional, children }) => (
  <section className="b-section" id={id}>
    <div className="b-sec-head">
      <div className="b-sec-num">{n}</div>
      <div className="b-sec-titles">
        <div className="b-sec-title-row">
          <h3 className="b-sec-title">{title}</h3>
          {optional && <span className="b-sec-opt">Optional</span>}
          {status === 'done' && <span className="b-sec-saved"><Ic id="ic-check" w={10} h={10} />Saved</span>}
        </div>
        {meta && <div className="b-sec-meta">{meta}</div>}
      </div>
      <div className="b-sec-actions">
        <button className="b-sec-action"><Ic id="ic-copy" w={12} h={12} />Import…</button>
        <button className="b-sec-collapse"><Ic id={open ? "ic-chev-down" : "ic-chev"} w={12} h={12} /></button>
      </div>
    </div>
    {open && <div className="b-sec-body">{children}</div>}
  </section>
);

// ─── Builder · Full page overview ─────────────────────────────────────
const B1_Builder = () => (
  <div className="app">
    <Sidebar active="templates" />
    <main className="main">
      <Topbar trail={['Templates']} current="Festival Weekend Template" />

      <div className="builder-head">
        <div className="bh-text">
          <div className="bh-eyebrow"><Ic id="ic-templates" w={11} h={11} />Template</div>
          <input className="bh-title-input" defaultValue="Festival Weekend Template" />
          <div className="bh-meta">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 6, height: 6, borderRadius: 3, background: 'var(--ok)' }}></span>
              Auto-saved · just now
            </span>
            <span className="sep">·</span>
            <span>Draft</span>
            <span className="sep">·</span>
            <span>Last edited by Ellen, 2 min ago</span>
          </div>
        </div>
        <div className="bh-actions">
          <Btn icon="ic-copy">Duplicate</Btn>
          <Btn icon="ic-archive">Discard</Btn>
        </div>
      </div>

      <div className="builder-body">
        <div className="builder-main">

          {/* Basic info — compact, inline */}
          <BuilderSection id="basics" n={1} title="Basic info" status="done" meta="Festival Weekend · Floriade Park · Europe/Amsterdam">
            <div className="b-basics-grid">
              <div className="b-basics-cover">
                <div className="cover-thumb img-mainstage">
                  <button className="cover-edit"><Ic id="ic-edit" w={11} h={11} />Replace</button>
                </div>
              </div>
              <div className="b-basics-fields">
                <Field label="Description" full>
                  <div className="textarea sm">
                    <textarea defaultValue="Multi-day festival with build-up, two show days and load-out. Includes crew, artists and VIP defaults." />
                  </div>
                </Field>
                <div className="form-grid-2">
                  <Field label="Default location" optional>
                    <TextInput icon="ic-pin" value="Floriade Park, Almere" />
                  </Field>
                  <Field label="Timezone">
                    <Select value="Europe/Amsterdam · CET" icon="ic-globe" />
                  </Field>
                </div>
              </div>
            </div>
          </BuilderSection>

          {/* Dates — currently editing */}
          <BuilderSection id="dates" n={2} title="Dates" status="editing" meta="4 days · Fri May 8 → Mon May 11">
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
              <div className="view-toggle">
                <button className="on"><Ic id="ic-layers" w={11} h={11} />Table</button>
                <button><Ic id="ic-cal" w={11} h={11} />Timeline</button>
              </div>
            </div>

            <div className="dates-timeline">
              {/* Mini timeline header */}
              <div className="tl-header">
                {['Fri 8', 'Sat 9', 'Sun 10', 'Mon 11'].map(d => <div key={d}>{d}</div>)}
              </div>
              <div className="tl-track">
                <div className="tl-block k-build" style={{ left: '0%', width: '23%' }}>Build-up</div>
                <div className="tl-block k-show" style={{ left: '25%', width: '24%' }}>Show 1</div>
                <div className="tl-block k-show" style={{ left: '50%', width: '24%' }}>Show 2</div>
                <div className="tl-block k-load" style={{ left: '76%', width: '22%' }}>Load-out</div>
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
                <div style={{ textAlign: 'center' }}>Show</div>
                <div></div>
              </div>
              {[
                { d: 'Fri May 8',  day: 'Friday',   name: 'Build-up',   type: 'Build-up', start: '08:00', end: '20:00',     show: false, k: 'build' },
                { d: 'Sat May 9',  day: 'Saturday', name: 'Show Day 1', type: 'Show day', start: '14:00', end: '02:00 +1d', show: true,  k: 'show' },
                { d: 'Sun May 10', day: 'Sunday',   name: 'Show Day 2', type: 'Show day', start: '14:00', end: '02:00 +1d', show: true,  k: 'show' },
                { d: 'Mon May 11', day: 'Monday',   name: 'Load-out',   type: 'Load-out', start: '06:00', end: '16:00',     show: false, k: 'load' },
              ].map((r, i) => (
                <div className="dt-row" key={i}>
                  <button className="dt-grip"><Ic id="ic-drag" w={12} h={12} /></button>
                  <div className="dt-date">
                    <div className="dt-d-main">{r.d}</div>
                    <div className="dt-d-sub">{r.day}</div>
                  </div>
                  <div className="dt-input"><input defaultValue={r.name} /></div>
                  <div className={"dt-type kind-" + r.k}>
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
          </BuilderSection>

          {/* Guestlists — compact chip row, click to edit */}
          <BuilderSection id="guestlists" n={3} title="Guestlists" status="done" meta="4 default lists">
            <div className="b-chips-row">
              {[
                ['Guests',  '#5E6AD2', 'ic-user',  'Auto-approve'],
                ['Crew',    '#15824B', 'ic-users', 'Manual'],
                ['Artists', '#9B4DCA', 'ic-mic',   'Manual'],
                ['VIP',     '#C45D2E', 'ic-star',  'Manual'],
              ].map((g, i) => (
                <div className="gl-chip-card" key={i}>
                  <div className="glcc-h">
                    <span className="glcc-swatch" style={{ background: g[1] }}><Ic id={g[2]} w={10} h={10} /></span>
                    <span className="glcc-name">{g[0]}</span>
                    <button className="glcc-x"><Ic id="ic-x" w={10} h={10} /></button>
                  </div>
                  <div className="glcc-meta">{g[3]}</div>
                </div>
              ))}
              <button className="gl-chip-add">
                <Ic id="ic-plus" w={12} h={12} />
                Add list
              </button>
            </div>
            <div className="b-sec-foot-row">
              <span className="b-sec-foot-mute">Quick add:</span>
              {['Volunteers', 'Press', 'Security'].map(t => (
                <button className="quick-add-chip" key={t}><Ic id="ic-plus" w={10} h={10} />{t}</button>
              ))}
            </div>
          </BuilderSection>

          {/* Items — compact list */}
          <BuilderSection id="items" n={4} title="Items" status="done" meta="4 items">
            <div className="b-items-list">
              {[
                ['Ticket',           '#5E6AD2', 'ic-ticket',  'Per attendee', 'Guests'],
                ['Crew Wristband',   '#15824B', 'ic-band',    'Per attendee', 'Crew'],
                ['Artist Wristband', '#9B4DCA', 'ic-band',    'Per attendee', 'Artists'],
                ['Meal Voucher',     '#C45D2E', 'ic-voucher', '× 2 per day',  'Crew, Artists'],
              ].map((it, i) => (
                <div className="b-item-row" key={i}>
                  <span className="b-item-icon" style={{ background: it[1] + '15', color: it[1] }}>
                    <Ic id={it[2]} w={12} h={12} />
                  </span>
                  <div className="b-item-text">
                    <div className="b-item-name">{it[0]}</div>
                  </div>
                  <div className="b-item-col mono">{it[3]}</div>
                  <div className="b-item-col">{it[4]}</div>
                  <button className="b-item-action"><Ic id="ic-edit" w={12} h={12} /></button>
                  <button className="b-item-action"><Ic id="ic-dots" w={12} h={12} /></button>
                </div>
              ))}
            </div>
            <div className="b-sec-foot-row">
              <button className="quick-add-chip primary"><Ic id="ic-plus" w={10} h={10} />Add item</button>
              <span className="b-sec-foot-mute">Quick add:</span>
              {['Parking Pass', 'Drink Tokens', 'Backstage Pass'].map(t => (
                <button className="quick-add-chip" key={t}><Ic id="ic-plus" w={10} h={10} />{t}</button>
              ))}
            </div>
          </BuilderSection>

          {/* Approval — collapsed for compactness */}
          <BuilderSection id="approval" n={5} title="Approval & defaults" status="todo" open={false} meta="Not configured — Defaults to no approval required" />
        </div>

        <BuilderRail active="dates" />
      </div>
    </main>
  </div>
);

// ─── Builder · Mobile adaptation ──────────────────────────────────────
const B_Mobile_Builder = () => (
  <MobileFrame height={760}>
    <div className="m-topbar">
      <button className="m-back"><Ic id="ic-arrow-l" w={14} h={14} /></button>
      <div className="m-title">
        <input className="m-title-input" defaultValue="Festival Weekend Template" />
      </div>
      <button className="m-x"><Ic id="ic-dots" w={14} h={14} /></button>
    </div>
    <div className="m-savebar">
      <span style={{ width: 6, height: 6, borderRadius: 3, background: 'var(--ok)' }}></span>
      Auto-saved
      <span className="grow"></span>
      <span><b>4</b>/5 sections</span>
    </div>
    <div className="m-body">
      {/* Sections as accordion cards */}
      <div className="m-acc-card done">
        <div className="m-acc-head">
          <span className="m-acc-num done"><Ic id="ic-check" w={10} h={10} /></span>
          <div className="m-acc-titles">
            <div className="m-acc-t">Basic info</div>
            <div className="m-acc-m">Festival Weekend</div>
          </div>
          <Ic id="ic-chev" w={12} h={12} style={{ color: 'var(--text-3)' }} />
        </div>
      </div>
      <div className="m-acc-card editing">
        <div className="m-acc-head">
          <span className="m-acc-num editing">2</span>
          <div className="m-acc-titles">
            <div className="m-acc-t">Dates</div>
            <div className="m-acc-m">4 days · 2 show days</div>
          </div>
          <Ic id="ic-chev-down" w={12} h={12} style={{ color: 'var(--text-3)' }} />
        </div>
        <div className="m-acc-body">
          {[
            { d: 'Fri May 8',  name: 'Build-up',   t: 'build', tm: '08:00–20:00' },
            { d: 'Sat May 9',  name: 'Show Day 1', t: 'show',  tm: '14:00–02:00 +1d' },
            { d: 'Sun May 10', name: 'Show Day 2', t: 'show',  tm: '14:00–02:00 +1d' },
            { d: 'Mon May 11', name: 'Load-out',   t: 'load',  tm: '06:00–16:00' },
          ].map((r, i) => (
            <div className="m-date-mini" key={i}>
              <div className="m-date-mini-l">
                <div className="m-dm-d">{r.d}</div>
                <span className={"dt-type-pill k-" + r.t}>{r.name}</span>
              </div>
              <div className="m-dm-t mono">{r.tm}</div>
            </div>
          ))}
          <button className="m-add-row"><Ic id="ic-plus" w={12} h={12} />Add date</button>
        </div>
      </div>
      <div className="m-acc-card done">
        <div className="m-acc-head">
          <span className="m-acc-num done"><Ic id="ic-check" w={10} h={10} /></span>
          <div className="m-acc-titles">
            <div className="m-acc-t">Guestlists</div>
            <div className="m-acc-m">Guests, Crew, Artists, VIP</div>
          </div>
          <Ic id="ic-chev" w={12} h={12} style={{ color: 'var(--text-3)' }} />
        </div>
      </div>
      <div className="m-acc-card done">
        <div className="m-acc-head">
          <span className="m-acc-num done"><Ic id="ic-check" w={10} h={10} /></span>
          <div className="m-acc-titles">
            <div className="m-acc-t">Items</div>
            <div className="m-acc-m">Ticket, Wristbands, Meal Voucher</div>
          </div>
          <Ic id="ic-chev" w={12} h={12} style={{ color: 'var(--text-3)' }} />
        </div>
      </div>
      <div className="m-acc-card todo">
        <div className="m-acc-head">
          <span className="m-acc-num todo">5</span>
          <div className="m-acc-titles">
            <div className="m-acc-t">Approval &amp; defaults</div>
            <div className="m-acc-m">Tap to configure</div>
          </div>
          <Ic id="ic-chev" w={12} h={12} style={{ color: 'var(--text-3)' }} />
        </div>
      </div>
    </div>
    <div className="m-footer">
      <button className="m-foot-secondary">Draft</button>
      <button className="m-foot-primary">Create <Ic id="ic-arrow-r" w={12} h={12} /></button>
    </div>
  </MobileFrame>
);

Object.assign(window, { B1_Builder, B_Mobile_Builder });
