/* global React */
const { Ic } = window;

// ────────────────────────────────────────────
// Sidebar — re-uses Attendoor's workspace nav.
// "Events" is active, "New event" highlighted in recents.
// ────────────────────────────────────────────
function Sidebar() {
  return (
    <aside className="sb">
      <div className="sb-org">
        <div className="sb-mark">A</div>
        <div className="sb-org-name">Attendoor HQ</div>
        <Ic id="ic-chev-down" w={14} className="sb-org-chev" />
      </div>

      <div className="sb-section" style={{ marginTop: 6 }}>
        <a className="sb-link active"><Ic id="ic-events" className="ic" /><span className="label">Events</span><span className="badge">6</span></a>
        <a className="sb-link"><Ic id="ic-templates" className="ic" /><span className="label">Templates</span></a>
        <a className="sb-link"><Ic id="ic-reports" className="ic" /><span className="label">Reports</span></a>
      </div>

      <div className="sb-section">
        <div className="sb-section-h"><span className="caret">▾</span>Recent events</div>
        <div className="sb-recent">
          <a className="sb-link"><span className="dot active"></span><span className="label">Mainstage Fest 2026</span></a>
          <a className="sb-link"><span className="dot upcoming"></span><span className="label">Amsterdam Tech Summit</span></a>
          <a className="sb-link"><span className="dot upcoming"></span><span className="label">Partner Dinner Rotterdam</span></a>
          <a className="sb-link"><span className="dot draft"></span><span className="label">Product Launch Night</span></a>
        </div>
      </div>

      <div className="sb-section">
        <div className="sb-section-h"><span className="caret">▾</span>Workspace</div>
        <a className="sb-link"><Ic id="ic-members" className="ic" /><span className="label">Members</span><span className="badge">12</span></a>
        <a className="sb-link"><Ic id="ic-settings" className="ic" /><span className="label">Settings</span></a>
      </div>

      <div className="sb-spacer"></div>
      <div className="sb-foot">
        <div className="av">EM</div>
        <div className="nm">Ellen Maas</div>
        <button className="more"><Ic id="ic-dots" w={14} /></button>
      </div>
    </aside>
  );
}

// ────────────────────────────────────────────
// Topbar — breadcrumb only, calm.
// ────────────────────────────────────────────
function Topbar() {
  return (
    <div className="topbar">
      <div className="crumbs">
        <span className="crumb">
          <Ic id="ic-events" w={13} style={{ color: 'var(--text-3)' }} />
          Attendoor HQ
        </span>
        <Ic id="ic-chev" w={11} className="crumb-sep" />
        <span className="crumb">Events</span>
        <Ic id="ic-chev" w={11} className="crumb-sep" />
        <span className="crumb active">New event</span>
      </div>
      <div className="grow"></div>
      <button className="icon-btn" title="Help"><Ic id="ic-help" w={15} /></button>
      <button className="icon-btn" title="Notifications"><Ic id="ic-bell" w={15} /></button>
    </div>
  );
}

// ────────────────────────────────────────────
// PageHead — title, dynamic subtitle, draft badge, actions.
// ────────────────────────────────────────────
function PageHead({ eventName, subtitle, valid, hideSave }) {
  return (
    <div className="ph">
      <div className="titles">
        <h1>
          Create event
          <span className="draft-badge"><span className="d"></span>Draft</span>
        </h1>
        <div className="subtitle">
          {subtitle || <span style={{ color: 'var(--text-4)' }}>An event is what attendees, items and check-in plans hang off of.</span>}
        </div>
      </div>
      {!hideSave && (
        <div className="actions">
          <button className="btn ghost sm">Use template</button>
          <button className="btn sm">Save draft</button>
        </div>
      )}
    </div>
  );
}

// ────────────────────────────────────────────
// Shell wrapper — sidebar + main column + topbar.
// Children render inside the scrollable page area.
// ────────────────────────────────────────────
function Shell({ children }) {
  return (
    <div className="app">
      <Sidebar />
      <main className="main">
        <Topbar />
        <div className="page-scroll">
          {children}
        </div>
      </main>
    </div>
  );
}

Object.assign(window, { Sidebar, Topbar, PageHead, Shell });
