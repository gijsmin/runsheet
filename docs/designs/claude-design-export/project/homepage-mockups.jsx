/* ============================================================
   Attendoor — Product UI mockups embedded in marketing page
   These are static React components that render believable
   product fragments. Visual vocabulary matches the in-app screens.
   ============================================================ */

/* ─────────────── Hero product composition ─────────────── */
function HeroComposition() {
  return (
    <div className="hero-comp">
      <div className="mock mock-lg" role="img" aria-label="Attendoor dashboard preview showing the Northside Festival 2026 attendee list">
        <div className="mock-window-bar">
          <div className="mock-dots"><span /><span /><span /></div>
          <span className="mock-window-title">app.attendoor.com / northside-festival-2026 / attendees</span>
        </div>
        <div className="app-frame">
          <HeroSidebar />
          <HeroMain />
        </div>
      </div>

      <div className="hero-overlay">
        <CheckInPanel />
      </div>
      <div className="hero-overlay right">
        <ItemsPanel compact />
      </div>
    </div>
  );
}

function HeroSidebar() {
  return (
    <aside className="app-sb">
      <div className="app-sb-org">
        <div className="app-sb-mark">NF</div>
        <div className="app-sb-name">Northside Festival</div>
        <IconChevDown size={14} className="app-sb-chev" />
      </div>
      <div className="app-sb-section">Event</div>
      <div className="app-sb-item"><span className="app-sb-ic"><IconHome size={14} /></span>Overview</div>
      <div className="app-sb-item"><span className="app-sb-ic"><IconList size={14} /></span>Lists<span className="app-sb-count">12</span></div>
      <div className="app-sb-item active"><span className="app-sb-ic"><IconUsers size={14} /></span>Attendees<span className="app-sb-count">1,284</span></div>
      <div className="app-sb-item"><span className="app-sb-ic"><IconBriefcase size={14} /></span>Briefings<span className="app-sb-count">7</span></div>
      <div className="app-sb-item"><span className="app-sb-ic"><IconTicket size={14} /></span>Items<span className="app-sb-count">9</span></div>
      <div className="app-sb-item"><span className="app-sb-ic"><IconQr size={14} /></span>Check-in</div>
      <div className="app-sb-item"><span className="app-sb-ic"><IconReport size={14} /></span>Reports</div>
      <div className="app-sb-section" style={{ marginTop: 12 }}>Workspace</div>
      <div className="app-sb-item"><span className="app-sb-ic"><IconCalendar size={14} /></span>All events</div>
      <div className="app-sb-item"><span className="app-sb-ic"><IconUser size={14} /></span>Team</div>
    </aside>
  );
}

function HeroMain() {
  const rows = [
    { initials: "EM", color: "b1", name: "Esther Møller", role: "Artist", roleSwatch: "#7C3AED", list: "Stage A", inv: "confirmed", brief: "viewed", item: "Artist pass · Backstage", checkin: "checked" },
    { initials: "JR", color: "b2", name: "Jonas Rasmussen", role: "Crew", roleSwatch: "#0891B2", list: "Production", inv: "confirmed", brief: "viewed", item: "Crew pass · Meal", checkin: "checked" },
    { initials: "AK", color: "b3", name: "Aliyah Kobayashi", role: "Press", roleSwatch: "#15824B", list: "Day 2", inv: "confirmed", brief: "pending", item: "Press pass", checkin: "pending" },
    { initials: "MV", color: "b4", name: "Marius van Dijk", role: "VIP", roleSwatch: "#B26A00", list: "Hospitality", inv: "confirmed", brief: "viewed", item: "Wristband · Parking", checkin: "checked" },
    { initials: "SL", color: "b5", name: "Sofia Lindqvist", role: "Volunteer", roleSwatch: "#5E6AD2", list: "Gate B", inv: "invited", brief: "pending", item: "Wristband", checkin: "pending" },
    { initials: "DK", color: "b6", name: "Demir Kaya", role: "Security", roleSwatch: "#B42318", list: "Perimeter", inv: "confirmed", brief: "viewed", item: "Crew pass", checkin: "checked" },
    { initials: "FN", color: "b2", name: "Freja Nilsson", role: "Guest +1", roleSwatch: "#3F3F46", list: "Friends & family", inv: "confirmed", brief: "—", item: "Wristband", checkin: "pending" },
  ];

  return (
    <div className="app-main">
      <div className="app-topbar">
        <div className="app-crumbs">
          <span>Northside Festival 2026</span>
          <span className="sep">/</span>
          <span className="cur">Attendees</span>
        </div>
        <div className="app-topbar-spacer" />
        <span className="b b-mut"><IconCalendar size={11} />Jun 12–14</span>
        <button className="btn btn-outline btn-sm" tabIndex={-1}><IconPlus size={12} />Add</button>
      </div>

      <div className="app-tabs">
        <div className="app-tab active">All <span className="ct">1,284</span></div>
        <div className="app-tab">Guests <span className="ct">412</span></div>
        <div className="app-tab">Crew <span className="ct">186</span></div>
        <div className="app-tab">Artists <span className="ct">94</span></div>
        <div className="app-tab">Volunteers <span className="ct">203</span></div>
        <div className="app-tab">Press <span className="ct">68</span></div>
        <div className="app-tab">Security <span className="ct">71</span></div>
      </div>

      <div className="app-toolbar">
        <div className="app-search"><IconSearch size={12} />Search by name, email, phone…</div>
        <span className="app-filterchip active"><IconFilter size={11} />Role: Artist, Crew</span>
        <span className="app-filterchip"><IconDot size={10} />Status</span>
        <span className="app-filterchip">List</span>
        <span className="app-filterchip" style={{ marginLeft: "auto" }}>⌘K</span>
      </div>

      <div style={{ overflow: "auto" }}>
        <table className="tbl">
          <thead>
            <tr>
              <th style={{ width: 28 }}><span className="tbl-checkbox" /></th>
              <th>Attendee</th>
              <th>Role</th>
              <th>List</th>
              <th>Invitation</th>
              <th>Briefing</th>
              <th>Items</th>
              <th>Check-in</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td><span className={`tbl-checkbox${i < 2 ? " on" : ""}`} /></td>
                <td>
                  <div className="tbl-name">
                    <span className={`tbl-av ${r.color}`}>{r.initials}</span>
                    <div>
                      <div style={{ fontWeight: 500 }}>{r.name}</div>
                      <div className="tbl-meta">ATT-{1000 + i * 7}</div>
                    </div>
                  </div>
                </td>
                <td><span className="role"><span className="swatch" style={{ background: r.roleSwatch }} />{r.role}</span></td>
                <td><span className="b b-mut">{r.list}</span></td>
                <td>
                  {r.inv === "confirmed" ? <span className="b b-ok"><span className="dot" />Confirmed</span> : <span className="b b-warn"><span className="dot" />Invited</span>}
                </td>
                <td>
                  {r.brief === "viewed" ? <span className="b b-brand"><IconCheck size={10} />Viewed</span>
                   : r.brief === "pending" ? <span className="b b-mut">Pending</span>
                   : <span className="b b-mut">—</span>}
                </td>
                <td><span style={{ fontSize: 12, color: "var(--fg-3)" }}>{r.item}</span></td>
                <td>
                  {r.checkin === "checked"
                    ? <span className="b b-ok"><IconCheck size={10} />Checked in</span>
                    : <span className="b b-mut"><span className="dot" />Pending</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ─────────────── Check-in floating panel ─────────────── */
function CheckInPanel() {
  return (
    <div className="float-panel">
      <div className="fp-head">
        <span style={{ width: 24, height: 24, display: "grid", placeItems: "center", borderRadius: 6, background: "var(--brand-soft)", color: "var(--brand-fg)" }}>
          <IconQr size={14} />
        </span>
        <div>
          <div className="fp-title">Live check-in</div>
          <div style={{ fontSize: 11, color: "var(--fg-4)" }}>Gate A · 4 staff online</div>
        </div>
        <span className="fp-meta">15:42</span>
      </div>
      <div className="fp-body">
        <div className="ci-progress">
          <div className="ci-progress-head">
            <span>Total checked in</span>
            <span><b>847</b> / 1,284</span>
          </div>
          <div className="ci-bar"><i className="brand" style={{ width: "66%" }} /></div>
        </div>
        <div className="ci-stat-row">
          <div className="ci-stat"><div className="v">412</div><div className="l">Guests</div></div>
          <div className="ci-stat brand"><div className="v">186</div><div className="l">Crew</div></div>
          <div className="ci-stat"><div className="v">94</div><div className="l">Artists</div></div>
          <div className="ci-stat"><div className="v">155</div><div className="l">Other</div></div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────── Items / credentials panel ─────────────── */
function ItemsPanel({ compact }) {
  const items = [
    { icon: <IconTicket size={12} />, name: "Wristband — 3-day", meta: "Issued · 847", b: "b1" },
    { icon: <IconCar size={12} />, name: "Parking — Lot C", meta: "Issued · 142", b: "b2" },
    { icon: <IconFork size={12} />, name: "Meal voucher", meta: "Issued · 318", b: "b3" },
    { icon: <IconStar size={12} />, name: "Artist pass", meta: "Approved · 64 / 94", b: "b4" },
    { icon: <IconShield size={12} />, name: "Crew pass — Backstage", meta: "Pending · 12", b: "b5" },
  ];
  return (
    <div className="float-panel">
      <div className="fp-head">
        <span style={{ width: 24, height: 24, display: "grid", placeItems: "center", borderRadius: 6, background: "var(--brand-soft)", color: "var(--brand-fg)" }}>
          <IconTicket size={14} />
        </span>
        <div>
          <div className="fp-title">Items & credentials</div>
          <div style={{ fontSize: 11, color: "var(--fg-4)" }}>9 types · today</div>
        </div>
        <span className="fp-meta">SYNCED</span>
      </div>
      <div className="fp-body" style={{ padding: 12 }}>
        <div className="items-list">
          {items.slice(0, compact ? 4 : 5).map((it, i) => (
            <div className="item-row" key={i}>
              <span className={`it-ic`} style={{ background: `var(--brand-soft)`, color: `var(--brand-fg)` }}>{it.icon}</span>
              <div>
                <div className="it-name">{it.name}</div>
                <div className="it-meta">{it.meta}</div>
              </div>
              <span className="b b-ok"><IconCheck size={10} />OK</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─────────────── Feature: Custom fields / form builder ─────────────── */
function FormBuilderMock() {
  return (
    <div className="mock">
      <div className="mock-window-bar">
        <div className="mock-dots"><span /><span /><span /></div>
        <span className="mock-window-title">Invitation form · Artists & Crew</span>
      </div>
      <div className="fb-frame">
        <div className="fb-form">
          <div className="fb-form-head">
            <span className="fb-form-title">Crew arrival form</span>
            <span className="b b-brand"><IconDot size={10} />Required</span>
          </div>
          <div className="fb-field">
            <span className="fb-field-label">Full name <span className="req">*</span></span>
            <div className="fb-field-input">Jonas Rasmussen</div>
          </div>
          <div className="fb-field">
            <span className="fb-field-label">Phone number <span className="req">*</span></span>
            <div className="fb-field-input brand">+45 20 31 98 14</div>
          </div>
          <div className="fb-field">
            <span className="fb-field-label">Company / supplier</span>
            <div className="fb-field-input">Northsound Audio ApS</div>
          </div>
          <div className="fb-field">
            <span className="fb-field-label">License plate (vehicle access)</span>
            <div className="fb-field-input">CV 41 832</div>
          </div>
          <div className="fb-field">
            <span className="fb-field-label">Dietary needs</span>
            <div className="fb-field-input fb-field-select">Vegetarian <IconChevDown size={12} /></div>
          </div>
          <div className="fb-field">
            <span className="fb-field-label">Arrival window <span className="req">*</span></span>
            <div className="fb-field-input fb-field-select">Jun 11 · 14:00 – 16:00 <IconChevDown size={12} /></div>
          </div>
        </div>
        <div className="fb-side">
          <div className="fb-side-head">Field library</div>
          <div className="fb-side-item"><span className="grip">⋮⋮</span><span className="ic"><IconUser size={12} /></span>Short text</div>
          <div className="fb-side-item"><span className="grip">⋮⋮</span><span className="ic"><IconList size={12} /></span>Single select</div>
          <div className="fb-side-item"><span className="grip">⋮⋮</span><span className="ic"><IconCalendar size={12} /></span>Date / window</div>
          <div className="fb-side-item"><span className="grip">⋮⋮</span><span className="ic"><IconCar size={12} /></span>Vehicle plate</div>
          <div className="fb-side-item"><span className="grip">⋮⋮</span><span className="ic"><IconFile size={12} /></span>File upload</div>
          <div className="fb-side-item"><span className="grip">⋮⋮</span><span className="ic"><IconLink size={12} /></span>Webhook</div>
          <div className="fb-side-head" style={{ marginTop: 10 }}>Visibility</div>
          <div className="fb-side-item"><span className="ic"><IconUsers size={12} /></span>Crew only</div>
          <div className="fb-side-item"><span className="ic"><IconShield size={12} /></span>Security review</div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────── Feature: Briefings ─────────────── */
function BriefingsMock() {
  const briefings = [
    { swatch: "#7C3AED", name: "Artists", title: "Stage call times, hospitality, transport", pct: 86, viewed: 81, total: 94 },
    { swatch: "#0891B2", name: "Crew", title: "Load-in plan, radio channels, parking", pct: 92, viewed: 171, total: 186 },
    { swatch: "#15824B", name: "Volunteers", title: "Shift schedule, conduct, meal vouchers", pct: 74, viewed: 150, total: 203 },
    { swatch: "#B42318", name: "Security", title: "Perimeter zones, escalation, radio map", pct: 100, viewed: 71, total: 71 },
  ];
  return (
    <div className="mock">
      <div className="mock-window-bar">
        <div className="mock-dots"><span /><span /><span /></div>
        <span className="mock-window-title">Briefings · role-based</span>
      </div>
      <div className="br-frame">
        {briefings.map((b, i) => (
          <div className="br-card" key={i}>
            <div className="br-role">
              <span className="br-role-swatch" style={{ background: b.swatch }} />
              <span className="br-role-name">{b.name}</span>
              <span style={{ marginLeft: "auto" }} className={`b ${b.pct === 100 ? "b-ok" : "b-brand"}`}>{b.pct === 100 ? "All viewed" : `${b.pct}% viewed`}</span>
            </div>
            <div className="br-title">{b.title}</div>
            <div className="br-progress"><i style={{ width: `${b.pct}%`, background: b.pct === 100 ? "var(--ok)" : "var(--brand)" }} /></div>
            <div className="br-stats">
              <span>{b.viewed} / {b.total} viewed</span>
              <span>Updated 2h ago</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─────────────── Feature: Item issuing ─────────────── */
function IssuingMock() {
  return (
    <div className="mock">
      <div className="mock-window-bar">
        <div className="mock-dots"><span /><span /><span /></div>
        <span className="mock-window-title">Items · approval & issuing</span>
      </div>
      <div className="iss-frame">
        <div className="iss-col">
          <div className="iss-head"><span className="iss-title">Approved</span><span className="b b-ok">312</span></div>
          <div className="iss-list">
            <IssRow icon={<IconTicket size={12} />} name="Wristband · 3-day" sub="Stage A · Esther Møller" badge={<span className="b b-ok">Issued</span>} b="b1" />
            <IssRow icon={<IconStar size={12} />} name="Artist pass · Backstage" sub="Stage B · Tomás Llano" badge={<span className="b b-ok">Issued</span>} b="b4" />
            <IssRow icon={<IconCar size={12} />} name="Parking · Lot C" sub="Crew van · plate CV 41 832" badge={<span className="b b-brand">Ready</span>} b="b2" />
            <IssRow icon={<IconFork size={12} />} name="Meal voucher · Day 2" sub="Volunteer batch — 48 issued" badge={<span className="b b-ok">Issued</span>} b="b3" />
          </div>
        </div>
        <div className="iss-col">
          <div className="iss-head"><span className="iss-title">Awaiting approval</span><span className="b b-warn">12</span></div>
          <div className="iss-list">
            <IssRow icon={<IconShield size={12} />} name="Crew pass · Backstage" sub="Requested by Production" badge={<span className="b b-warn">Pending</span>} b="b5" />
            <IssRow icon={<IconStar size={12} />} name="Artist +1 pass" sub="Requested by Esther M." badge={<span className="b b-warn">Pending</span>} b="b4" />
            <IssRow icon={<IconCar size={12} />} name="Parking · Artist lot" sub="Requested by Tour Mgr" badge={<span className="b b-warn">Pending</span>} b="b2" />
            <IssRow icon={<IconTicket size={12} />} name="Day pass · Press" sub="Late accreditation" badge={<span className="b b-danger">Revoked</span>} b="b1" />
          </div>
        </div>
      </div>
    </div>
  );
}

function IssRow({ icon, name, sub, badge, b }) {
  return (
    <div className="iss-row">
      <span className={`iss-ic ${b}`}>{icon}</span>
      <div>
        <div className="iss-name">{name}</div>
        <div className="iss-sub">{sub}</div>
      </div>
      {badge}
    </div>
  );
}

/* ─────────────── Feature: Mobile check-in ─────────────── */
function MobileCheckInMock() {
  return (
    <div style={{ display: "flex", justifyContent: "center", padding: "24px 0" }}>
      <div className="phone">
        <div className="phone-screen">
          <div className="ph-statusbar">
            <span>15:42</span>
            <span className="right"><span>●</span><span>●</span><span>●</span></span>
          </div>
          <div className="ph-top">
            <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: "var(--fg-3)" }}>
              <IconDoor size={12} />Gate A
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <span className="b b-ok" style={{ height: 18, fontSize: 10 }}><span className="dot" />Online</span>
            </span>
          </div>
          <div className="ph-search"><IconSearch size={12} />Search attendee…</div>
          <div className="ph-results">
            <div className="ph-row active">
              <span className="ph-av" style={{ background: "#FEE4D6", color: "#8A3F12" }}>EM</span>
              <div>
                <div className="ph-name">Esther Møller</div>
                <div className="ph-meta">Artist · Stage A</div>
              </div>
              <span className="b b-brand" style={{ marginLeft: "auto" }}>Match</span>
            </div>
            <div className="ph-row">
              <span className="ph-av" style={{ background: "#DDE4F8", color: "#2E3D78" }}>EL</span>
              <div>
                <div className="ph-name">Esther Lindgren</div>
                <div className="ph-meta">Guest · Day 1</div>
              </div>
            </div>
          </div>
          <div style={{ padding: "10px 12px 0", fontSize: 10.5, color: "var(--fg-4)", textTransform: "uppercase", letterSpacing: "0.06em" }}>To issue</div>
          <div style={{ padding: "6px 12px", display: "flex", flexDirection: "column", gap: 6 }}>
            <div className="item-row" style={{ padding: "7px 9px" }}>
              <span className="it-ic" style={{ background: "var(--brand-soft)", color: "var(--brand-fg)" }}><IconTicket size={11} /></span>
              <div><div className="it-name" style={{ fontSize: 11.5 }}>Artist pass</div><div className="it-meta" style={{ fontSize: 10 }}>Approved</div></div>
              <span className="b b-brand">Issue</span>
            </div>
            <div className="item-row" style={{ padding: "7px 9px" }}>
              <span className="it-ic" style={{ background: "#E2F3DC", color: "#2A6021" }}><IconFork size={11} /></span>
              <div><div className="it-name" style={{ fontSize: 11.5 }}>Meal · Day 1</div><div className="it-meta" style={{ fontSize: 10 }}>Approved</div></div>
              <span className="b b-mut">Skip</span>
            </div>
          </div>
          <div className="ph-actions">
            <div className="ph-btn ph-btn-brand"><IconCheck size={14} />Check in & issue</div>
            <div className="ph-btn ph-btn-out">Cancel</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────── Feature: Activity log ─────────────── */
function ActivityMock() {
  const rows = [
    { av: "JR", color: "#DDE4F8;#2E3D78", text: <>Jonas R. issued <b>3 × Crew pass</b> · Backstage to <b>Stage B</b></>, time: "15:42" },
    { av: "AL", color: "#E7E4F8;#4A3B8A", text: <>Anna L. changed list <b>Friends & family</b> capacity <span className="change">120 → 180</span></>, time: "15:31" },
    { av: "DK", color: "#FEE4D6;#8A3F12", text: <>Demir K. checked in <b>Esther Møller</b> at <b>Gate A</b></>, time: "15:28" },
    { av: "MV", color: "#F7E1F0;#843764", text: <>Marius V. approved <b>Artist +1 pass</b> for <b>Tomás Llano</b></>, time: "15:14" },
    { av: "SY", color: "#E2F3DC;#2A6021", text: <>Sara Y. revoked <b>Day pass · Press</b> for <b>2 attendees</b></>, time: "14:52" },
    { av: "FN", color: "#FBE8C1;#7A4F09", text: <>Freja N. updated briefing <b>Volunteers — Day 2</b></>, time: "14:41" },
  ];
  return (
    <div className="mock">
      <div className="mock-window-bar">
        <div className="mock-dots"><span /><span /><span /></div>
        <span className="mock-window-title">Activity · audit log</span>
      </div>
      <div className="act-frame">
        <div className="act-list">
          {rows.map((r, i) => {
            const [bg, fg] = r.color.split(";");
            return (
              <div className="act-row" key={i}>
                <span className="act-av" style={{ background: bg, color: fg }}>{r.av}</span>
                <div className="act-text">{r.text}</div>
                <span className="act-time">{r.time}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ─────────────── Live ops big mockup (dark) ─────────────── */
function LiveOpsMock() {
  return (
    <div className="live-mock">
      <div className="lm-bar">
        <div className="mock-dots dots"><span /><span /><span /></div>
        <span className="lm-bar-title">northside-festival-2026 · live ops</span>
        <span className="lm-bar-status"><span className="p" />LIVE · Day 1 · 15:42</span>
      </div>
      <div className="lm-grid">
        <div className="lm-cell">
          <div className="lm-kpis">
            <div className="lm-kpi brand"><div className="l">Checked in</div><div className="v">847</div><div className="d">of 1,284 (66%)</div></div>
            <div className="lm-kpi"><div className="l">At door now</div><div className="v">23</div><div className="d">avg 38s / check</div></div>
            <div className="lm-kpi"><div className="l">Issued today</div><div className="v">1,124</div><div className="d">items & credentials</div></div>
            <div className="lm-kpi"><div className="l">Open issues</div><div className="v">3</div><div className="d">2 access · 1 list</div></div>
          </div>

          <div className="lm-bigprog">
            <div className="lm-bigprog-head">
              <span>Gate progress — all gates</span>
              <span><b>847</b> / 1,284</span>
            </div>
            <div className="lm-bar2">
              <i className="seg-ok" style={{ width: "44%" }} />
              <i className="seg-brand" style={{ width: "22%" }} />
              <i className="seg-warn" style={{ width: "6%" }} />
            </div>
            <div className="lm-legend">
              <span><i style={{ background: "#4ED38B" }} />Gate A · 564</span>
              <span><i style={{ background: "var(--brand)" }} />Gate B · 283</span>
              <span><i style={{ background: "#E6A23A" }} />Gate C · 76</span>
              <span style={{ marginLeft: "auto", color: "#8A8A90" }}>Updated 2s ago</span>
            </div>
          </div>

          <div className="lm-bigprog" style={{ marginTop: 12 }}>
            <div className="lm-bigprog-head">
              <span>Briefings viewed by role</span>
              <span><b>89%</b> overall</span>
            </div>
            <div style={{ marginTop: 10, display: "grid", gap: 6, fontSize: 11.5, color: "#C9C9CF" }}>
              <RoleBar label="Artists" pct={86} />
              <RoleBar label="Crew" pct={92} />
              <RoleBar label="Volunteers" pct={74} />
              <RoleBar label="Security" pct={100} />
            </div>
          </div>
        </div>

        <div className="lm-cell">
          <div className="lm-list-head">
            <span className="lm-list-title">Recent activity</span>
            <span className="lm-bar-title">last 5 min</span>
          </div>
          <div className="lm-list">
            <LmRow av="DK" cls="brand" name="Demir K." meta="Checked in Esther Møller · Artist" time="15:42" />
            <LmRow av="JR" cls="ok" name="Jonas R." meta="Issued 3 × Crew pass · Backstage" time="15:41" />
            <LmRow av="AL" cls="" name="Anna L." meta="Updated list Friends & family · 120 → 180" time="15:38" />
            <LmRow av="MV" cls="brand" name="Marius V." meta="Approved Artist +1 pass" time="15:34" />
            <LmRow av="SY" cls="warn" name="Sara Y." meta="Revoked Day pass · Press · 2 attendees" time="15:28" />
            <LmRow av="FN" cls="" name="Freja N." meta="Edited briefing Volunteers · Day 2" time="15:24" />
            <LmRow av="DK" cls="brand" name="Demir K." meta="Checked in Tomás Llano · Artist" time="15:21" />
          </div>

          <div style={{ marginTop: 14, padding: 12, border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, background: "rgba(94,106,210,0.08)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11.5, color: "#C9CDEF" }}>
              <IconAlert size={14} />
              <span style={{ fontWeight: 600 }}>2 attendees blocked at Gate B</span>
              <span style={{ marginLeft: "auto", fontFamily: "var(--font-mono)", fontSize: 10.5, color: "#8A8A90" }}>15:39</span>
            </div>
            <div style={{ fontSize: 11.5, color: "#B2B2B7", marginTop: 6 }}>
              Missing artist pass — assign now from approved batch, or escalate to Production.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function RoleBar({ label, pct }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "70px 1fr 36px", gap: 10, alignItems: "center" }}>
      <span>{label}</span>
      <div style={{ height: 6, borderRadius: 999, background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
        <i style={{ display: "block", height: "100%", width: `${pct}%`, background: pct === 100 ? "#4ED38B" : "var(--brand)" }} />
      </div>
      <span style={{ fontFamily: "var(--font-mono)", textAlign: "right" }}>{pct}%</span>
    </div>
  );
}

function LmRow({ av, cls, name, meta, time }) {
  return (
    <div className="lm-row">
      <span className={`av ${cls}`}>{av}</span>
      <div className="col">
        <span className="nm">{name}</span>
        <span className="mt">{meta}</span>
      </div>
      <span className="time">{time}</span>
    </div>
  );
}

Object.assign(window, {
  HeroComposition, CheckInPanel, ItemsPanel,
  FormBuilderMock, BriefingsMock, IssuingMock,
  MobileCheckInMock, ActivityMock, LiveOpsMock,
});
