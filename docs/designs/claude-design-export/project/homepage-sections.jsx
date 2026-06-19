/* ============================================================
   Attendoor — Page sections
   ============================================================ */

/* ─────────────── Header / mobile nav ─────────────── */
function SiteHeader() {
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  const navLinks = [
    { href: "#product", label: "Product" },
    { href: "#features", label: "Features" },
    { href: "#use-cases", label: "Use cases" },
    { href: "#pricing", label: "Pricing" },
    { href: "#contact", label: "Contact" },
  ];

  return (
    <>
      <header className="hdr">
        <div className="container hdr-inner">
          <a className="hdr-brand" href="#top" aria-label="Attendoor home">
            <IconLogo size={26} />
            <span className="hdr-brand-name">Attendoor</span>
          </a>
          <nav className="hdr-nav" aria-label="Primary">
            {navLinks.map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}
          </nav>
          <div className="hdr-cta">
            <a className="btn btn-ghost btn-sm" href="#login">Log in</a>
            <a className="btn btn-brand btn-sm" href="#demo">Request demo</a>
          </div>
          <button className="hdr-menu-btn" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}>
            <IconMenu size={18} />
          </button>
        </div>
      </header>

      <div className={`mob-sheet${open ? " is-open" : ""}`} aria-hidden={!open} onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
        <div className="mob-sheet-panel" role="dialog" aria-label="Mobile menu">
          <div className="mob-sheet-hdr">
            <a className="hdr-brand" href="#top" onClick={() => setOpen(false)}>
              <IconLogo size={26} />
              <span className="hdr-brand-name">Attendoor</span>
            </a>
            <button className="hdr-menu-btn" aria-label="Close menu" onClick={() => setOpen(false)}>
              <IconClose size={18} />
            </button>
          </div>
          <nav className="mob-sheet-nav" aria-label="Mobile">
            {navLinks.map((l) => (
              <a key={l.href} href={l.href} onClick={() => setOpen(false)}>
                {l.label}<IconChevRight size={16} />
              </a>
            ))}
          </nav>
          <div className="mob-sheet-cta">
            <a className="btn btn-outline btn-block" href="#login" onClick={() => setOpen(false)}>Log in</a>
            <a className="btn btn-brand btn-block" href="#demo" onClick={() => setOpen(false)}>Request demo</a>
          </div>
          <div className="mob-sheet-foot">
            Built for festivals, venues, agencies, and complex guest operations.
          </div>
        </div>
      </div>
    </>
  );
}

/* ─────────────── Hero ─────────────── */
function HeroSection() {
  return (
    <section className="hero" id="top">
      <div className="container">
        <div className="hero-grid">
          <div className="hero-copy">
            <span className="eyebrow"><span className="dot" />Event attendee operations</span>
            <h1 className="h-hero">
              Run every guestlist, briefing, and check-in from <span style={{ color: "var(--brand)" }}>one place</span>.
            </h1>
            <p className="h-sub">
              Attendoor gives event teams one clear workflow for guestlists, attendee details, role-based briefings, credentials, item issuing, and live check-in.
            </p>
            <div className="hero-cta">
              <a className="btn btn-brand btn-lg" href="#demo">Request demo<IconArrowRight size={16} /></a>
              <a className="btn btn-outline btn-lg" href="#product">View product</a>
            </div>
            <div className="hero-micro">
              <IconCheck size={14} />
              <span>Built for festivals, venues, agencies, production teams, and complex guest operations.</span>
            </div>
          </div>
          <div className="hero-visual">
            <HeroComposition />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────────── Problem ─────────────── */
function ProblemSection() {
  const cards = [
    { ic: <IconList size={16} />, title: "Last-minute list changes", body: "Names, roles, access, and plus-ones change until the event starts.", corner: "01" },
    { ic: <IconBell size={16} />, title: "Scattered communication", body: "Briefings, instructions, and updates spread across email, PDFs, chats, and docs.", corner: "02" },
    { ic: <IconTicket size={16} />, title: "Unclear item issuing", body: "Passes, meals, parking, wristbands, and credentials are hard to track manually.", corner: "03" },
    { ic: <IconQr size={16} />, title: "Slow check-in", body: "Entrance teams need fast answers, not another spreadsheet tab.", corner: "04" },
  ];
  return (
    <section className="section section-subtle" id="problem">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow"><span className="dot" />The reality</span>
          <h2 className="h-section">Event teams should not depend on spreadsheet versions.</h2>
          <p className="h-sub">
            Guestlists change constantly. Different teams need different information. Credentials need to be issued correctly. When doors open, there is no time for confusion.
          </p>
        </div>
        <div className="grid grid-4" style={{ marginTop: 40 }}>
          {cards.map((c, i) => (
            <article className="prob-card" key={i}>
              <span className="prob-card-corner">{c.corner}</span>
              <span className="prob-card-icon">{c.ic}</span>
              <h4>{c.title}</h4>
              <p>{c.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────────── Product overview / modules ─────────────── */
function ProductSection() {
  const modules = [
    { ic: <IconList size={14} />, name: "Guestlists", desc: "Structured lists with roles, access, and plus-ones." },
    { ic: <IconForm size={14} />, name: "Invitations", desc: "Controlled forms per attendee type." },
    { ic: <IconUser size={14} />, name: "Attendee data", desc: "One profile across every list and event." },
    { ic: <IconBriefcase size={14} />, name: "Briefings", desc: "Role-specific pages with view tracking." },
    { ic: <IconTicket size={14} />, name: "Items & credentials", desc: "Approve, assign, issue, revoke." },
    { ic: <IconQr size={14} />, name: "Check-in", desc: "Live entrance workflow with issuing." },
    { ic: <IconReport size={14} />, name: "Reports & logs", desc: "Audit trail of every change." },
  ];
  return (
    <section className="section" id="product">
      <div className="container">
        <div className="section-head center">
          <span className="eyebrow"><span className="dot" />Product overview</span>
          <h2 className="h-section">One system for attendee operations.</h2>
          <p className="h-sub">
            Attendoor connects the work that usually happens across spreadsheets, forms, briefing documents, email threads, and check-in lists.
          </p>
        </div>

        <div className="modules" style={{ marginTop: 48 }}>
          {modules.map((m, i) => (
            <div className="mod" key={i}>
              <span className="mod-icon">{m.ic}</span>
              <span className="mod-name">{m.name}</span>
              <span className="mod-desc">{m.desc}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────────── Features ─────────────── */
function FeaturesSection() {
  return (
    <section className="section section-subtle" id="features">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow"><span className="dot" />Features</span>
          <h2 className="h-section">Everything your team needs before doors open.</h2>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 72, marginTop: 56 }}>
          {/* F1 — full-width product panel */}
          <FeatureFull
            num="01"
            tag="Guestlist & attendee management"
            title="Manage every list without losing overview."
            body="Guests, crew, artists, volunteers, press, VIPs, suppliers, and security live in structured lists with filters for role, list, invitation status, and check-in state."
            bullets={[
              "One profile per attendee, across every list and event",
              "Role-based access controls for each team",
              "Bulk actions: invite, approve, assign, issue",
            ]}
            ui={<FeatureFullUI />}
          />

          {/* F2 — left text / right form builder */}
          <Feature
            num="02"
            tag="Custom fields & invitation forms"
            title="Collect the exact details each attendee type needs."
            body="Build invitation forms per role with required fields, conditional logic, and controlled inputs — phone number, company, license plate, dietary needs, arrival window."
            bullets={[
              "Required, optional, and conditional fields",
              "Per-role forms — only what that group needs",
              "Audit log of every submission and edit",
            ]}
            ui={<FormBuilderMock />}
          />

          {/* F3 — briefings, reversed */}
          <Feature
            reverse
            num="03"
            tag="Role-based briefings"
            title="Show different briefings to different groups."
            body="Artists, security, volunteers, and crew each see only what matters to them — call times, radio channels, conduct, shift schedules — with view tracking per attendee."
            bullets={[
              "Per-role briefing pages and per-attendee status",
              "Track who viewed, when, and from where",
              "Update once, reflected for every attendee",
            ]}
            ui={<BriefingsMock />}
          />

          {/* F4 — issuing */}
          <Feature
            num="04"
            tag="Credentials & item issuing"
            title="Approve, assign, issue, revoke, and track items."
            body="Wristbands, parking passes, meal vouchers, backstage access, artist credentials — every item has an owner, a state, and a clear history."
            bullets={[
              "Approval flows with role-based permissions",
              "Issuing at the gate or from production desk",
              "Revoke with full audit trail",
            ]}
            ui={<IssuingMock />}
          />

          {/* F5 — mobile check-in, reversed */}
          <Feature
            reverse
            num="05"
            tag="Fast live check-in"
            title="A focused interface for the entrance team."
            body="Search, validate access, and issue the right items on the spot. Works on phone and tablet, on Wi-Fi or 4G, with offline fallback for queues at the door."
            bullets={[
              "Sub-second search across name, email, phone, ID",
              "Issue items from the same screen",
              "Offline queue with later reconciliation",
            ]}
            ui={<MobileCheckInMock />}
          />

          {/* F6 — activity log */}
          <Feature
            num="06"
            tag="Reports & audit logs"
            title="Know what changed, who changed it, and when."
            body="Every list edit, item issued, briefing update, and check-in is recorded. Filter by attendee, member, event, or time window."
            bullets={[
              "Per-attendee history end to end",
              "Per-member activity for accountability",
              "Export for post-event review",
            ]}
            ui={<ActivityMock />}
          />
        </div>
      </div>
    </section>
  );
}

function Feature({ reverse, num, tag, title, body, bullets, ui }) {
  return (
    <article className={`feature${reverse ? " reverse" : ""}`}>
      <div className="feature-copy">
        <span className="feature-tag"><span className="num">{num}</span>{tag}</span>
        <h3>{title}</h3>
        <p>{body}</p>
        <ul className="feature-bullets">
          {bullets.map((b, i) => (
            <li key={i}><IconCheck size={14} />{b}</li>
          ))}
        </ul>
      </div>
      <div className="feature-ui">{ui}</div>
    </article>
  );
}

function FeatureFull({ num, tag, title, body, bullets, ui }) {
  return (
    <article>
      <div style={{ display: "grid", gap: 24, gridTemplateColumns: "1fr", maxWidth: 760, marginBottom: 28 }}>
        <span className="feature-tag"><span className="num">{num}</span>{tag}</span>
        <h3 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: "clamp(22px, 2.6vw, 30px)", lineHeight: 1.15, letterSpacing: "-0.02em", fontWeight: 600 }}>{title}</h3>
        <p style={{ margin: 0, color: "var(--fg-3)", fontSize: 15.5, lineHeight: 1.55 }}>{body}</p>
      </div>
      {ui}
    </article>
  );
}

function FeatureFullUI() {
  // A simplified attendees view, for the full-width feature
  return (
    <div className="mock">
      <div className="mock-window-bar">
        <div className="mock-dots"><span /><span /><span /></div>
        <span className="mock-window-title">attendees · all lists</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr", background: "var(--surface)" }}>
        <div className="app-toolbar" style={{ borderBottom: "1px solid var(--b-1)" }}>
          <div className="app-search"><IconSearch size={12} />Search attendees</div>
          <span className="app-filterchip active"><IconFilter size={11} />Role: 4</span>
          <span className="app-filterchip">Status: Confirmed</span>
          <span className="app-filterchip">List: Stage A</span>
          <span className="app-filterchip">Check-in: Pending</span>
          <span className="b b-mut" style={{ marginLeft: "auto" }}>1,284 attendees · 12 lists</span>
        </div>
        <div style={{ overflow: "auto" }}>
          <table className="tbl">
            <thead>
              <tr>
                <th style={{ width: 28 }}><span className="tbl-checkbox" /></th>
                <th>Attendee</th>
                <th>Role</th>
                <th>List</th>
                <th>Plus-ones</th>
                <th>Invitation</th>
                <th>Briefing</th>
                <th>Check-in</th>
              </tr>
            </thead>
            <tbody>
              <FFRow av="EM" c="b1" name="Esther Møller" role="Artist" rs="#7C3AED" list="Stage A" plus="+2" inv="Confirmed" invB="b-ok" brief="Viewed" briefB="b-brand" check="Checked in" checkB="b-ok" />
              <FFRow av="TL" c="b4" name="Tomás Llano" role="Artist" rs="#7C3AED" list="Stage B" plus="+1" inv="Confirmed" invB="b-ok" brief="Viewed" briefB="b-brand" check="Pending" checkB="b-mut" />
              <FFRow av="JR" c="b2" name="Jonas Rasmussen" role="Crew" rs="#0891B2" list="Production" plus="—" inv="Confirmed" invB="b-ok" brief="Viewed" briefB="b-brand" check="Checked in" checkB="b-ok" />
              <FFRow av="MV" c="b4" name="Marius van Dijk" role="VIP" rs="#B26A00" list="Hospitality" plus="+1" inv="Confirmed" invB="b-ok" brief="—" briefB="b-mut" check="Checked in" checkB="b-ok" />
              <FFRow av="AK" c="b3" name="Aliyah Kobayashi" role="Press" rs="#15824B" list="Day 2" plus="—" inv="Confirmed" invB="b-ok" brief="Pending" briefB="b-warn" check="Pending" checkB="b-mut" />
              <FFRow av="SL" c="b5" name="Sofia Lindqvist" role="Volunteer" rs="#5E6AD2" list="Gate B" plus="—" inv="Invited" invB="b-warn" brief="Pending" briefB="b-mut" check="Pending" checkB="b-mut" />
              <FFRow av="DK" c="b6" name="Demir Kaya" role="Security" rs="#B42318" list="Perimeter" plus="—" inv="Confirmed" invB="b-ok" brief="Viewed" briefB="b-brand" check="Checked in" checkB="b-ok" />
              <FFRow av="HB" c="b1" name="Henrik Børg" role="Crew" rs="#0891B2" list="Stage A" plus="—" inv="Confirmed" invB="b-ok" brief="Viewed" briefB="b-brand" check="Checked in" checkB="b-ok" />
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function FFRow({ av, c, name, role, rs, list, plus, inv, invB, brief, briefB, check, checkB }) {
  return (
    <tr>
      <td><span className="tbl-checkbox" /></td>
      <td>
        <div className="tbl-name">
          <span className={`tbl-av ${c}`}>{av}</span>
          <div>
            <div style={{ fontWeight: 500 }}>{name}</div>
            <div className="tbl-meta">ATT-{Math.floor(1000 + Math.random() * 9000)}</div>
          </div>
        </div>
      </td>
      <td><span className="role"><span className="swatch" style={{ background: rs }} />{role}</span></td>
      <td><span className="b b-mut">{list}</span></td>
      <td><span style={{ fontFamily: "var(--font-mono)", fontSize: 11.5, color: "var(--fg-3)" }}>{plus}</span></td>
      <td><span className={`b ${invB}`}><span className="dot" />{inv}</span></td>
      <td><span className={`b ${briefB}`}>{briefB === "b-brand" ? <IconCheck size={10} /> : <span className="dot" />}{brief}</span></td>
      <td><span className={`b ${checkB}`}>{checkB === "b-ok" ? <IconCheck size={10} /> : <span className="dot" />}{check}</span></td>
    </tr>
  );
}

/* ─────────────── Use cases ─────────────── */
function UseCasesSection() {
  const cards = [
    { ic: <IconMic size={16} />, title: "Festivals & live productions", body: "Coordinate artists, crew, volunteers, guests, press, security, and suppliers across multiple lists and access levels.", tags: ["Artists", "Crew", "Production", "Security"] },
    { ic: <IconBuilding size={16} />, title: "Conferences & business events", body: "Manage delegates, speakers, sponsors, and staff with structured invitations and clear check-in flow.", tags: ["Delegates", "Speakers", "Sponsors"] },
    { ic: <IconDoor size={16} />, title: "Venues & hospitality", body: "Run recurring guest operations with reusable lists, role-based briefings, and consistent door procedures.", tags: ["Hospitality", "Door", "VIP"] },
    { ic: <IconLayers size={16} />, title: "Agencies managing multiple events", body: "Reuse structures, attendee profiles, and briefings across clients while keeping data and access cleanly separated.", tags: ["Multi-event", "Clients"] },
    { ic: <IconStar size={16} />, title: "Artist & backstage operations", body: "Track artist parties, hospitality riders, transport windows, and backstage credentials in one place.", tags: ["Artists", "Backstage", "Tour"] },
    { ic: <IconHardHat size={16} />, title: "Volunteer & crew coordination", body: "Onboard, brief, schedule, and check in large volunteer pools with the right items at the right gate.", tags: ["Volunteers", "Crew", "Briefings"] },
  ];
  return (
    <section className="section" id="use-cases">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow"><span className="dot" />Use cases</span>
          <h2 className="h-section">Built for complex event operations.</h2>
          <p className="h-sub">Attendoor was shaped by teams running productions where the guestlist is only the beginning.</p>
        </div>

        <div className="grid grid-3" style={{ marginTop: 40 }}>
          {cards.map((c, i) => (
            <article className="uc" key={i}>
              <div className="uc-head">
                <span className="prob-card-icon" style={{ width: 32, height: 32 }}>{c.ic}</span>
                <IconChevRight size={14} style={{ color: "var(--fg-4)" }} />
              </div>
              <h4>{c.title}</h4>
              <p>{c.body}</p>
              <div className="uc-tags">
                {c.tags.map((t) => <span className="tag" key={t}>{t}</span>)}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────────── Workflow ─────────────── */
function WorkflowSection() {
  const steps = [
    { n: "01", title: "Build your event structure", body: "Create lists, attendee types, custom fields, and item rules." },
    { n: "02", title: "Invite or import attendees", body: "Import existing lists or let attendees submit their own details." },
    { n: "03", title: "Share the right briefing", body: "Give each group access to the information they need." },
    { n: "04", title: "Approve and assign access", body: "Manage credentials, passes, meals, parking, and other event items." },
    { n: "05", title: "Check people in live", body: "Search, validate, issue, and track everything at the door." },
  ];
  return (
    <section className="section section-subtle" id="workflow">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow"><span className="dot" />Workflow</span>
          <h2 className="h-section">From invitation to check-in.</h2>
          <p className="h-sub">A single flow your whole team follows, from event setup to the last person through the gate.</p>
        </div>

        <div className="flow" style={{ marginTop: 48 }}>
          {steps.map((s, i) => (
            <div className="flow-step" key={i}>
              <span className={`flow-num${i === 0 ? " brand" : ""}`}>{s.n}</span>
              <div>
                <h5>{s.title}</h5>
                <p>{s.body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────────── Differentiation / comparison ─────────────── */
function ComparisonSection() {
  const rows = [
    { label: "Guestlist structure", ss: "no", gt: "partial", at: "yes", ssT: "One sheet, many versions", gtT: "Generic tables", atT: "Per-role lists with rules" },
    { label: "Role-specific data", ss: "no", gt: "partial", at: "yes", ssT: "Same columns for everyone", gtT: "Manual workarounds", atT: "Per-role forms & fields" },
    { label: "Briefings", ss: "no", gt: "partial", at: "yes", ssT: "Email & PDFs", gtT: "Separate docs tool", atT: "Per-role pages, tracked" },
    { label: "Item & credential tracking", ss: "no", gt: "no", at: "yes", ssT: "Manual columns", gtT: "Not supported", atT: "Approve · issue · revoke" },
    { label: "Check-in workflow", ss: "no", gt: "no", at: "yes", ssT: "Search a tab", gtT: "Bolt-on", atT: "Built-in, mobile-first" },
    { label: "Audit logs", ss: "no", gt: "partial", at: "yes", ssT: "Cell history at best", gtT: "Generic activity", atT: "Per-attendee history" },
    { label: "Team visibility", ss: "no", gt: "partial", at: "yes", ssT: "Whoever opens it", gtT: "Role permissions", atT: "Same source of truth" },
  ];
  return (
    <section className="section" id="compare">
      <div className="container container-narrow">
        <div className="section-head">
          <span className="eyebrow"><span className="dot" />Why Attendoor</span>
          <h2 className="h-section">More focused than a CRM. More reliable than a spreadsheet.</h2>
          <p className="h-sub">A side-by-side view of where teams usually land before they switch.</p>
        </div>

        <div className="cmp" style={{ marginTop: 36 }}>
          <div className="cmp-row cmp-head">
            <div className="cmp-cell" />
            <div className="cmp-cell">Spreadsheets</div>
            <div className="cmp-cell">Generic tools</div>
            <div className="cmp-cell cmp-attendoor">Attendoor</div>
          </div>
          {rows.map((r, i) => (
            <div className="cmp-row" key={i}>
              <div className="cmp-cell cmp-label">{r.label}</div>
              <div className="cmp-cell" data-col="Spreadsheets"><CmpMark v={r.ss} />{r.ssT}</div>
              <div className="cmp-cell" data-col="Generic tools"><CmpMark v={r.gt} />{r.gtT}</div>
              <div className="cmp-cell cmp-attendoor" data-col="Attendoor"><CmpMark v={r.at} />{r.atT}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CmpMark({ v }) {
  if (v === "yes") return <span className="cmp-mark yes"><IconCheck size={11} /></span>;
  if (v === "partial") return <span className="cmp-mark partial"><IconDot size={10} /></span>;
  return <span className="cmp-mark no"><IconClose size={10} /></span>;
}

/* ─────────────── Live ops (dark) ─────────────── */
function LiveOpsSection() {
  return (
    <section className="section section-dark live" id="live">
      <div className="container">
        <div className="live-grid">
          <div className="live-copy">
            <span className="eyebrow"><span className="dot" />Event day</span>
            <h2 className="h-section">Designed for the reality of event days.</h2>
            <p className="h-sub">
              On event day, the question is never just "is this person on the list?" — it is also what they need, where they belong, which briefing they received, what has been approved, and what has already been issued.
            </p>
            <div className="live-stats">
              <div className="live-stat"><div className="live-stat-label">One source of truth</div><div className="live-stat-val">Gate · Production · Hospitality</div><div className="live-stat-meta">All teams seeing the same data, live.</div></div>
              <div className="live-stat"><div className="live-stat-label">No spreadsheet versions</div><div className="live-stat-val">v1 · v2 · final · final-FINAL</div><div className="live-stat-meta">One list, one history, one truth.</div></div>
            </div>
          </div>
          <div>
            <LiveOpsMock />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────────── Testimonials ─────────────── */
function TestimonialsSection() {
  const t = [
    { q: "Attendoor gives our team one place to manage who is coming, what they need, and what has already been issued.", who: "Event producer", initials: "EP" },
    { q: "We stopped chasing spreadsheet versions and started managing guest operations with a clear process.", who: "Venue operations lead", initials: "VO" },
    { q: "The check-in team finally had the same information as production, hospitality, and security.", who: "Festival production coordinator", initials: "FP" },
  ];
  return (
    <section className="section" id="testimonials">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow"><span className="dot" />Teams using Attendoor</span>
          <h2 className="h-section">Clearer guestlists. Calmer event days.</h2>
        </div>
        <div className="grid grid-3" style={{ marginTop: 40 }}>
          {t.map((it, i) => (
            <article className="tst" key={i}>
              <p className="tst-quote">{it.q}</p>
              <div className="tst-who">
                <span className="tst-av">{it.initials}</span>
                <div>
                  <div className="tst-name">{it.who}</div>
                  <div className="tst-role">Anonymous · verified team</div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────────── Final CTA ─────────────── */
function CtaSection() {
  return (
    <section className="section" id="demo">
      <div className="container">
        <div className="cta-final">
          <span className="eyebrow"><span className="dot" />Ready when you are</span>
          <h2 className="h-section">Ready to make event operations less chaotic?</h2>
          <p className="h-sub">Bring guestlists, briefings, credentials, and check-ins into one structured workflow.</p>
          <div className="cta-buttons">
            <a className="btn btn-brand btn-lg" href="#demo">Request demo<IconArrowRight size={16} /></a>
            <a className="btn btn-outline btn-lg" href="#contact">Contact us</a>
          </div>
          <div className="cta-foot">No hard sell. Just a focused walkthrough of how Attendoor fits your event workflow.</div>
        </div>
      </div>
    </section>
  );
}

/* ─────────────── Footer ─────────────── */
function SiteFooter() {
  const cols = [
    { h: "Product", links: ["Guestlists", "Invitations", "Briefings", "Check-in", "Reporting"] },
    { h: "Use cases", links: ["Festivals", "Venues", "Agencies", "Conferences", "Production teams"] },
    { h: "Company", links: ["About", "Contact", "Pricing"] },
    { h: "Legal", links: ["Privacy", "Terms"] },
  ];
  return (
    <footer className="foot" id="contact">
      <div className="container">
        <div className="foot-grid">
          <div className="foot-brand">
            <a className="hdr-brand" href="#top">
              <IconLogo size={28} />
              <span className="hdr-brand-name" style={{ fontSize: 17 }}>Attendoor</span>
            </a>
            <p className="foot-tag">Event attendee operations, from invitation to check-in.</p>
            <div className="foot-status"><span className="pulse" />All systems operational</div>
          </div>
          {cols.map((c) => (
            <div className="foot-col" key={c.h}>
              <h5>{c.h}</h5>
              <ul>{c.links.map((l) => <li key={l}><a href={`#${l.toLowerCase().replace(/\s+/g, "-")}`}>{l}</a></li>)}</ul>
            </div>
          ))}
        </div>
        <div className="foot-bot">
          <span>© 2026 Attendoor · v2.4.1</span>
          <span className="foot-bot-meta">Built in Europe · GDPR · ISO 27001</span>
        </div>
      </div>
    </footer>
  );
}

Object.assign(window, {
  SiteHeader, HeroSection, ProblemSection, ProductSection,
  FeaturesSection, UseCasesSection, WorkflowSection,
  ComparisonSection, LiveOpsSection, TestimonialsSection,
  CtaSection, SiteFooter,
});
