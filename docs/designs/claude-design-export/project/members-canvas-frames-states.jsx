// members-canvas-frames-states.jsx
// D01 interaction states + design notes / tokens.

// Small popover mock (reuses .it-menu visual language)
const Pop = ({ children, w = 220 }) => (
  <div className="it-menu" style={{ width: w, position: 'static', boxShadow: '0 12px 32px rgba(20,20,30,0.14), 0 2px 6px rgba(20,20,30,0.06)' }}>{children}</div>
);
const PopOpt = ({ on, label, ct }) => (
  <span className="it-mi" style={{ justifyContent: 'flex-start' }}>
    <span className="ic" style={{ opacity: on ? 1 : 0, color: 'var(--accent-primary)' }}><MI.check/></span>
    <span style={{ flex: 1 }}>{label}</span>
    {ct != null && <span style={{ color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums', fontSize: 11.5 }}>{ct}</span>}
  </span>
);

const IStateCard = ({ label, children, wide }) => (
  <div className="istate-card" style={wide ? { flex: '1 1 460px' } : {}}>
    <div className="lbl">{label}</div>
    <div className="stage" style={{ background: 'var(--panel-bg)', borderStyle: 'solid', borderColor: 'var(--border-2)' }}>{children}</div>
  </div>
);

const RowMini = ({ m, ...p }) => (
  <div className="mbr-table" style={{ width: '100%', background: 'var(--panel-bg)' }}><MemberRow m={m} {...p}/></div>
);

const FrameD01_Interaction = () => (
  <div className="gallery-frame">
    <div className="ttl">D01 · Interaction states</div>
    <h3>Members interaction states</h3>
    <p className="lead">Hover, selection, keyboard focus, filter popovers, in-detail dropdowns, grant flow, confirmation, invite validation and the mobile filter sheet — the behaviours behind the static product frames.</p>

    <div className="istate-row">
      <IStateCard label="Row · hover" wide><RowMini m={byMemberId('creator')} hover/></IStateCard>
      <IStateCard label="Row · selected" wide><RowMini m={byMemberId('viewer')} selected/></IStateCard>
      <IStateCard label="Row · keyboard focus" wide><RowMini m={byMemberId('admin')} focused/></IStateCard>
    </div>

    <div className="istate-row" style={{ marginTop: 16 }}>
      <IStateCard label="Search · active">
        <div className="mbr-search" style={{ width: '100%' }}>
          <span className="ic-l"><MI.search/></span>
          <input className="focused" defaultValue="creator" readOnly/>
          <span className="ic-r"><button className="icon-btn" style={{ width: 18, height: 18 }}><MI.x/></button></span>
        </div>
      </IStateCard>
      <IStateCard label="Filter · Role open">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-start' }}>
          <button className="mbr-filter on"><span className="ic"><MI.shield/></span>Role <span className="val">Admin</span><span className="ch"><MI.chev/></span></button>
          <Pop w={210}>
            <PopOpt on label="All roles" ct={7}/>
            <PopOpt label="Owner" ct={1}/>
            <PopOpt on label="Admin" ct={2}/>
            <PopOpt label="Event Creator" ct={2}/>
            <PopOpt label="Viewer" ct={2}/>
          </Pop>
        </div>
      </IStateCard>
      <IStateCard label="Filter · Status open">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-start' }}>
          <button className="mbr-filter on"><span className="ic"><MI.filter/></span>Status <span className="val">Active</span><span className="ch"><MI.chev/></span></button>
          <Pop w={210}>
            <PopOpt label="All statuses" ct={7}/>
            <PopOpt on label="Active" ct={5}/>
            <PopOpt label="Pending invite" ct={1}/>
            <PopOpt label="Disabled" ct={1}/>
          </Pop>
        </div>
      </IStateCard>
      <IStateCard label="Filter · Event access open">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-start' }}>
          <button className="mbr-filter on"><span className="ic"><MI.events/></span>Event access <span className="val">Specific</span><span className="ch"><MI.chev/></span></button>
          <Pop w={230}>
            <PopOpt label="All members"/>
            <PopOpt label="All events (via role)" ct={3}/>
            <PopOpt on label="Specific events" ct={2}/>
            <PopOpt label="No event access" ct={2}/>
          </Pop>
        </div>
      </IStateCard>
    </div>

    <div className="istate-row" style={{ marginTop: 16 }}>
      <IStateCard label="Detail · role dropdown open" wide>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
          <button className="mbr-sel open block"><span className="grow">Viewer</span><span className="ch"><MI.chev/></span></button>
          <Pop w="100%">
            <span className="it-mi"><div><div style={{ fontWeight: 600 }}>Admin</div><div style={{ color: 'var(--text-muted)', fontSize: 11.5, lineHeight: 1.4 }}>Manage settings, members, and every event.</div></div></span>
            <span className="it-mi"><div><div style={{ fontWeight: 600 }}>Event Creator</div><div style={{ color: 'var(--text-muted)', fontSize: 11.5, lineHeight: 1.4 }}>Create and manage their own events.</div></div></span>
            <span className="it-mi" style={{ background: 'var(--accent-soft)' }}><div><div style={{ fontWeight: 600 }}>Viewer</div><div style={{ color: 'var(--text-muted)', fontSize: 11.5, lineHeight: 1.4 }}>Only events explicitly shared with them.</div></div></span>
          </Pop>
        </div>
      </IStateCard>
      <IStateCard label="Detail · grant access open" wide>
        <div style={{ width: '100%' }}>
          <div className="mbr-acc-box">
            <EventAccessRow ev={{ id: 'mainstage', role: 'Viewer' }}/>
            <div className="mbr-grant">
              <div className="fields">
                <div className="fsearch"><span className="sic"><MI.search/></span><input placeholder="Select event…" readOnly/></div>
                <button className="mbr-sel" style={{ height: 30, minWidth: 120 }}><span className="grow">Viewer</span><span className="ch"><MI.chev/></span></button>
              </div>
              <div className="gactions"><span className="help">Only the selected event will be accessible.</span><span className="grow"/><button className="btn xs">Cancel</button><button className="btn xs primary">Add access</button></div>
            </div>
          </div>
        </div>
      </IStateCard>
    </div>

    <div className="istate-row" style={{ marginTop: 16 }}>
      <IStateCard label="Remove member · confirmation" wide>
        <div style={{ width: '100%', maxWidth: 380, border: '1px solid var(--border-2)', borderRadius: 12, background: 'var(--panel-bg)', boxShadow: '0 12px 32px rgba(20,20,30,0.12)', overflow: 'hidden' }}>
          <div style={{ padding: '16px 18px 4px' }}><h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 600 }}>Remove member from workspace?</h3></div>
          <div style={{ padding: '8px 18px 14px', fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            This revokes their workspace role and event access. Historical activity remains visible.
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 12, padding: 10, background: 'var(--panel-bg-2)', border: '1px solid var(--border-1)', borderRadius: 8 }}>
              <Avatar m={byMemberId('viewer')}/>
              <div><div style={{ fontWeight: 600, fontSize: 12.5 }}>Viewer User</div><div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>viewer@attendoor.com</div></div>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '10px 16px', background: 'var(--panel-bg-2)', borderTop: '1px solid var(--border-1)' }}>
            <button className="btn sm">Cancel</button><button className="btn sm danger">Remove member</button>
          </div>
        </div>
      </IStateCard>
      <IStateCard label="Invite · validation error" wide>
        <div style={{ width: '100%', maxWidth: 360 }}>
          <div className="mbr-field">
            <label className="flab">Email address <span className="req">*</span></label>
            <div className="mbr-email-input">
              <span className="mbr-email-chip">noah@northlight.co<span className="x"><MI.x/></span></span>
              <span className="mbr-email-chip invalid">not-an-email<span className="x"><MI.x/></span></span>
              <input placeholder="Add another…" readOnly/>
            </div>
            <span className="ferr"><MI.err/>Remove or fix the invalid address to continue.</span>
          </div>
        </div>
      </IStateCard>
    </div>

    <div className="istate-row" style={{ marginTop: 16 }}>
      <IStateCard label="Pending invite · actions" wide>
        <div className="mbr-pending-banner" style={{ margin: 0, width: '100%' }}>
          <span className="ic"><MI.clock/></span>
          <div>
            <div><b>Invitation pending.</b> Sent to invitee-pending@attendoor.com 2 days ago by Owner User.</div>
            <div className="acts"><button className="btn xs"><MI.resend/>Resend invite</button><button className="btn xs danger"><MI.x/>Cancel invite</button></div>
          </div>
        </div>
      </IStateCard>
      <IStateCard label="Mobile · filter sheet" wide>
        <div style={{ width: 260, border: '1px solid var(--border-2)', borderRadius: '14px 14px 0 0', background: 'var(--panel-bg)', overflow: 'hidden', boxShadow: '0 -8px 24px rgba(0,0,0,0.10)' }}>
          <div style={{ width: 34, height: 4, background: 'rgba(0,0,0,0.18)', borderRadius: 999, margin: '8px auto 6px' }}/>
          <div style={{ padding: '4px 14px 8px', fontSize: 13, fontWeight: 600, borderBottom: '1px solid var(--border-1)' }}>Filter by role</div>
          <div style={{ padding: 6 }}>
            {['All roles', 'Owner', 'Admin', 'Event Creator', 'Viewer'].map((r, i) => (
              <div key={r} className="it-mi" style={{ justifyContent: 'flex-start', minHeight: 38 }}><span className="ic" style={{ opacity: i === 0 ? 1 : 0, color: 'var(--accent-primary)' }}><MI.check/></span>{r}</div>
            ))}
          </div>
        </div>
      </IStateCard>
    </div>
  </div>
);

// ───────── Design notes / tokens ─────────
const NoteCard = ({ h, children }) => (
  <div className="sb-card"><h4>{h}</h4>{children}</div>
);

const FrameNotes_Implementation = () => (
  <div className="gallery-frame">
    <div className="ttl">Notes · Layout contract</div>
    <h3>Design tokens &amp; implementation notes</h3>
    <p className="lead">How the Workspace Members canvas maps onto the same full-width Workspace pane model as Settings → Items.</p>

    <NoteCard h="Layout contract">
      <dl className="grid">
        <dt>Main pane</dt><dd>Full width for the members collection — <code>minmax(0, 1fr)</code>. No centered max-width wrapper, no nested card; the pane itself is the surface.</dd>
        <dt>Split mode</dt><dd>Selecting a member or opening invite adds a <b>WorkspaceSide</b> sibling pane: <code>minmax(440px, 560px)</code> (≈ max-w-2xl). The side pane is the bounded object.</dd>
        <dt>Not a drawer</dt><dd>Desktop detail is a sibling pane — no dark overlay, no dimmed main, selected row stays visible.</dd>
        <dt>Gutters</dt><dd>Visible <code>16px</code> gutter between sidebar↔main and main↔side; grey app background shows through.</dd>
        <dt>Mobile</dt><dd>One pane at a time: list → detail/invite as full-screen pages with a back action and sticky footer. No split view, no hidden duplicate panels.</dd>
        <dt>Ownership</dt><dd>Main-pane topbar owns the breadcrumb + <b>Invite member</b> action and the mobile trigger; the side pane owns its own close button.</dd>
      </dl>
    </NoteCard>

    <NoteCard h="Members tokens">
      <div className="tok-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        {[['--mbr-side-min', '440px'], ['--mbr-side-max', '560px'], ['--mbr-workspace-gap', '16px'], ['--sidebar-width', '260px'], ['--focus-ring', '0 0 0 3px accent-soft'], ['table cols', 'identity 2.2fr · role · access 1.3fr · status · ⋯']].map(([n, v]) => (
          <div className="tok-num" key={n}><div className="v" style={{ fontSize: 14 }}>{v}</div><div className="nm">{n}</div></div>
        ))}
      </div>
    </NoteCard>

    <NoteCard h="Roles & states represented">
      <dl className="grid">
        <dt>Workspace roles</dt><dd>Owner · Admin · Event Creator · Viewer (+ custom)</dd>
        <dt>Statuses</dt><dd>Active · Pending invite · Disabled</dd>
        <dt>Event access</dt><dd>All events (via role) · 1 specific event · multiple events · no event access</dd>
        <dt>Member badge</dt><dd>Current user marked “You”; pending invites use a dashed mail avatar</dd>
      </dl>
    </NoteCard>

    <NoteCard h="Data attributes (Storybook hooks)">
      <dl className="grid">
        <dt>Views</dt><dd><code>data-component="MembersView"</code> · <code>data-variant="MemberSelected"</code></dd>
        <dt>Rows</dt><dd><code>data-component="MemberRow"</code> · <code>data-state="pending"</code></dd>
        <dt>Panes</dt><dd><code>data-component="MemberDetailPanel|InviteMemberPanel"</code></dd>
        <dt>Atoms</dt><dd><code>MemberRoleBadge</code> · <code>MemberStatusBadge</code> · <code>EventAccessSummary</code></dd>
      </dl>
    </NoteCard>
  </div>
);

Object.assign(window, { Pop, PopOpt, IStateCard, RowMini, FrameD01_Interaction, NoteCard, FrameNotes_Implementation });
