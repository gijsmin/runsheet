// members-canvas-components-detail.jsx
// Composite Members components: detail side pane, invite panel,
// role section, event-access section, action bar.

// ───────── MemberDetailHeader ─────────
const MemberDetailHeader = ({ m, variant, mobile, onClose }) => {
  const isPending = m.status === 'pending';
  return (
    <div className="mbr-detail-head" data-component="MemberDetailHeader"
      data-variant={variant || (mobile ? 'Mobile' : isPending ? 'PendingInvite' : m.you ? 'CurrentUser' : 'Desktop')}>
      <Avatar m={m} size="md" dashed={isPending}/>
      <div className="txt">
        <div className="top">
          <h2>{m.you ? 'You' : m.name}</h2>
          {m.you && <span className="mbr-id"><span className="you">You</span></span>}
          <MemberStatusBadge status={m.status}/>
        </div>
        {!m.you && <div className="em">{m.email}</div>}
        {m.you && <div className="em">{m.email}</div>}
        <div className="meta">
          {isPending ? (
            <span className="item"><span className="ic"><MI.clock/></span>Invited {m.inviteSent}</span>
          ) : (
            <>
              <span className="item"><span className="ic"><MI.clock/></span>Last active {m.last}</span>
              <span className="sep">·</span>
              <span className="item">Joined {m.joined}</span>
            </>
          )}
        </div>
      </div>
      <div className="hactions">
        <button className="icon-btn" title="More actions" style={{ width: 28, height: 28 }}><MI.more/></button>
        {!mobile && <button className="icon-btn" title="Close" style={{ width: 28, height: 28 }} onClick={onClose}><MI.x/></button>}
      </div>
    </div>
  );
};

// ───────── MemberDetailTabs ─────────
const MemberDetailTabs = ({ active = 'details', activityCount, variant }) => (
  <div className="mbr-detail-tabs" data-component="MemberDetailTabs"
    data-variant={variant || (active === 'activity' ? 'ActivityActive' : 'DetailsActive')}>
    <button className={`tab ${active === 'details' ? 'on' : ''}`}>Details</button>
    <button className={`tab ${active === 'activity' ? 'on' : ''}`}>
      Activity {activityCount != null && <span className="ct">{activityCount}</span>}
    </button>
  </div>
);

// ───────── WorkspaceRoleSection ─────────
const WorkspaceRoleSection = ({ m, variant, open }) => {
  const role = m.role;
  const readOnly = variant === 'ReadOnly';
  const ownerLocked = variant === 'OwnerLocked' || (role === 'Owner' && m.you);
  const def = ROLE_DEFS[role] || { desc: 'Custom role.' };
  return (
    <div className="mbr-sec" data-component="WorkspaceRoleSection"
      data-variant={variant || (ownerLocked ? 'OwnerLocked' : readOnly ? 'ReadOnly' : 'Editable')}>
      <div className="sh"><h3>Workspace role</h3></div>
      <div className={`mbr-role-card ${ownerLocked ? 'locked' : ''}`}>
        <div className="text">
          <div className="nm">{role}</div>
          <div className="dc">{def.desc}</div>
        </div>
        {ownerLocked ? (
          <button className="mbr-sel disabled"><span className="lock"><MI.lock/></span><span>Owner</span></button>
        ) : readOnly ? (
          <button className="mbr-sel disabled"><span className="grow">{role}</span></button>
        ) : (
          <button className={`mbr-sel ${open ? 'open' : ''}`}><span className="grow">{role}</span><span className="ch"><MI.chev/></span></button>
        )}
      </div>
      {ownerLocked && (
        <div className="mbr-eff"><span className="ic"><MI.info/></span><span>Workspaces must always have at least one <b>Owner</b>. Transfer ownership before changing this role.</span></div>
      )}
    </div>
  );
};

// ───────── EventAccessSection ─────────
const EVROLE_TINT = { 'Event Creator': '#2B7FBF', Viewer: 'var(--text-quiet)' };
const EventAccessRow = ({ ev, readOnly }) => {
  const e = EVENT_LIBRARY[ev.id];
  return (
    <div className="mbr-ev-row">
      <span className={`th mbr-acc-chip ${e?.cls || ''}`} style={{ marginLeft: 0, boxShadow: 'none' }}/>
      <div className="evtxt"><div className="n">{e?.name}</div><div className="d">{e?.date}</div></div>
      {readOnly
        ? <span className="mbr-role" style={{ height: 24 }}><span className="d" style={{ background: EVROLE_TINT[ev.role] }}/>{ev.role}</span>
        : <button className="mbr-sel block" style={{ height: 28 }}><span className="grow" style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}><span className="d" style={{ width: 6, height: 6, borderRadius: '50%', background: EVROLE_TINT[ev.role], display: 'inline-block' }}/>{ev.role}</span><span className="ch"><MI.chev/></span></button>}
      {readOnly ? <span/> : <button className="rmv" title="Remove access"><MI.x/></button>}
    </div>
  );
};

const EventAccessSection = ({ m, variant, grantOpen }) => {
  const all = roleGrantsAll(m.role);
  const evs = m.events || [];
  const readOnly = variant === 'ReadOnly';
  const v = variant || (all ? 'AllEvents' : evs.length === 0 ? 'Empty' : grantOpen ? 'WithGrantAction' : 'SpecificEvents');
  return (
    <div className="mbr-sec" data-component="EventAccessSection" data-variant={v}>
      <div className="sh">
        <h3>Event access</h3>
        {!all && !readOnly && <button className="ghost-btn"><span className="ic"><MI.plus/></span>Grant access</button>}
      </div>
      {all ? (
        <>
          <p className="sd">This member can access every event in the workspace through their <b style={{ color: 'var(--text-secondary)' }}>{m.role}</b> role.</p>
          <div className="mbr-eff"><span className="ic"><MI.globe/></span><span><b>All events</b> · {Object.keys(EVENT_LIBRARY).length} events in this workspace, including events created later.</span></div>
        </>
      ) : evs.length === 0 ? (
        <div className="mbr-acc-box">
          <div className="mbr-acc-empty">
            <div className="t">No event access</div>
            <div className="d">This member can’t see any events until access is granted.</div>
            {!readOnly && <button className="btn xs"><MI.plus/>Grant event access</button>}
          </div>
        </div>
      ) : (
        <>
          <p className="sd">This member only sees the events listed here.</p>
          <div className="mbr-acc-box">
            {evs.map((ev) => <EventAccessRow key={ev.id} ev={ev} readOnly={readOnly}/>)}
            {grantOpen && (
              <div className="mbr-grant">
                <div className="fields">
                  <div className="fsearch">
                    <span className="sic"><MI.search/></span>
                    <input placeholder="Select event…" readOnly/>
                  </div>
                  <button className="mbr-sel" style={{ height: 30, minWidth: 132 }}><span className="grow">Viewer</span><span className="ch"><MI.chev/></span></button>
                </div>
                <div className="gactions">
                  <span className="help">Only the selected event will be accessible through this grant.</span>
                  <span className="grow"/>
                  <button className="btn xs">Cancel</button>
                  <button className="btn xs primary disabled">Add access</button>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

// ───────── MemberActionBar ─────────
const MemberActionBar = ({ variant = 'SaveDisabled', mobile }) => {
  const dirty = variant === 'SaveEnabled';
  const inviteEnabled = variant === 'InviteEnabled';
  const sending = variant === 'InviteSending';
  const isInvite = inviteEnabled || sending || variant === 'InviteDisabled';
  const enabled = dirty || inviteEnabled;
  const primaryLabel = isInvite ? (sending ? 'Sending…' : 'Send invite') : 'Save changes';

  if (mobile || variant === 'MobileSticky') {
    return (
      <div className="mbr-m-sticky" data-component="MemberActionBar" data-variant={variant === 'MobileSticky' ? 'MobileSticky' : variant + 'Mobile'}>
        <button className="btn">Cancel</button>
        <button className={`btn primary ${enabled || sending ? '' : 'disabled'}`}>{primaryLabel}</button>
      </div>
    );
  }
  return (
    <div className="mbr-actbar" data-component="MemberActionBar" data-variant={variant}>
      <div className="left">
        {variant === 'ReadOnly'
          ? <span className="helper">View-only</span>
          : <span className={`helper ${enabled ? 'dirty' : ''}`}>{enabled ? 'Unsaved changes' : 'No unsaved changes'}</span>}
      </div>
      <div className="right">
        <button className="btn ghost">Cancel</button>
        <button className={`btn primary ${(enabled || sending) ? '' : 'disabled'}`}>{primaryLabel}</button>
      </div>
    </div>
  );
};

// ───────── Activity list (Activity tab) ─────────
const MemberActivityList = () => (
  <div data-component="MemberActivityList" style={{ padding: '4px 0 12px' }}>
    {[
      { day: 'Today', rows: [
        { ic: <MI.shield/>, t: <>Granted access to <b>Mainstage Fest 2026</b> as <b>Viewer</b></>, c: 'Workspace · Members', ts: '11:42' },
        { ic: <MI.settings/>, t: <>Updated check-in window</>, c: 'Amsterdam Tech Summit · 07:30 → 08:00', ts: '10:14' },
      ]},
      { day: 'Earlier', rows: [
        { ic: <MI.mail/>, t: <>Accepted workspace invite</>, c: 'Invited by Owner User', ts: 'Jan 14' },
      ]},
    ].map((g) => (
      <div key={g.day}>
        <div style={{ padding: '8px 18px 4px', fontSize: 10.5, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{g.day}</div>
        {g.rows.map((r, i) => (
          <div key={i} style={{ display: 'flex', gap: 11, padding: '9px 18px', alignItems: 'flex-start' }}>
            <span style={{ width: 24, height: 24, borderRadius: 7, background: 'var(--panel-bg-2)', border: '1px solid var(--border-2)', display: 'grid', placeItems: 'center', color: 'var(--text-muted)', flex: '0 0 24px' }}>{r.ic}</span>
            <div style={{ flex: 1, minWidth: 0, lineHeight: 1.4 }}>
              <div style={{ fontSize: 12.5, color: 'var(--text-primary)' }}>{r.t}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{r.c}</div>
            </div>
            <span style={{ fontSize: 11, color: 'var(--text-quiet)', fontVariantNumeric: 'tabular-nums', flex: '0 0 auto' }}>{r.ts}</span>
          </div>
        ))}
      </div>
    ))}
  </div>
);

// ───────── MemberDetailPanel (WorkspaceSide pane) ─────────
const MemberDetailPanel = ({ m, variant, tab = 'details', roleOpen, grantOpen, onClose, mobile }) => {
  const isPending = m.status === 'pending';
  const isReadOnly = variant === 'ReadOnly';
  const isLoading = variant === 'Loading';
  const roleVariant = isReadOnly ? 'ReadOnly' : (m.role === 'Owner' && m.you ? 'OwnerLocked' : 'Editable');
  const accVariant = isReadOnly ? 'ReadOnly' : undefined;
  const dirty = roleOpen ? false : variant === 'Dirty';

  if (isLoading) {
    return (
      <section className="panel mbr-side" data-component="MemberDetailPanel" data-variant="Loading">
        <MembersSkeletonState variant="DetailLoading"/>
      </section>
    );
  }

  return (
    <section className="panel mbr-side" data-component="MemberDetailPanel"
      data-variant={variant || (isPending ? 'PendingInvite' : isReadOnly ? 'ReadOnly' : 'ActiveMember')}
      data-state={m.status}>
      <MemberDetailHeader m={m} mobile={mobile} onClose={onClose}/>
      <MemberDetailTabs active={tab} activityCount={isPending ? null : 12}/>
      <div className="mbr-detail-body">
        {tab === 'activity' ? (
          <MemberActivityList/>
        ) : (
          <>
            {isPending && (
              <div className="mbr-pending-banner">
                <span className="ic"><MI.clock/></span>
                <div>
                  <div><b>Invitation pending.</b> Sent to {m.email} {m.inviteSent} by {m.invitedBy}. Access begins once they accept.</div>
                  <div className="acts">
                    <button className="btn xs"><MI.resend/>Resend invite</button>
                    <button className="btn xs danger"><MI.x/>Cancel invite</button>
                  </div>
                </div>
              </div>
            )}
            {m.status === 'disabled' && (
              <div className="mbr-props" style={{ paddingTop: 12, paddingBottom: 0 }}>
                <div className="p"><span className="lab">Disabled</span><span className="val muted">{m.disabledReason}</span></div>
              </div>
            )}
            <WorkspaceRoleSection m={m} variant={roleVariant} open={roleOpen}/>
            <EventAccessSection m={m} variant={accVariant} grantOpen={grantOpen}/>
            {!isReadOnly && (
              <div className="mbr-danger">
                <div className="desc">{isPending ? 'Cancel this invitation and revoke the pending access.' : 'Remove this member and revoke all workspace and event access. Historical activity remains visible.'}</div>
                <button className="btn xs danger">{isPending ? <><MI.x/>Cancel invite</> : <><MI.trash/>Remove member</>}</button>
              </div>
            )}
          </>
        )}
      </div>
      <MemberActionBar variant={isReadOnly ? 'ReadOnly' : dirty || roleOpen ? 'SaveEnabled' : 'SaveDisabled'}/>
    </section>
  );
};

// ───────── InviteMemberPanel (WorkspaceSide pane) ─────────
const INVITE_ROLES = ['Admin', 'Event Creator', 'Viewer'];
const InviteMemberPanel = ({ variant = 'Empty', role = 'Event Creator', emails = [], accessMode = 'role', onClose, mobile, withMessage = true }) => {
  const sending = variant === 'Sending';
  const errors = variant === 'WithValidationErrors';
  const valid = variant === 'Valid' || variant === 'Sending';
  const scoped = role === 'Viewer' || role === 'Event Creator';

  return (
    <section className="panel mbr-side" data-component="InviteMemberPanel" data-variant={variant}>
      <div className="mbr-detail-head" style={{ alignItems: 'center' }}>
        <span className="av md dashed"><MI.userplus/></span>
        <div className="txt">
          <div className="top"><h2>Invite member</h2></div>
          <div className="em">Send a workspace invitation by email.</div>
        </div>
        <div className="hactions">
          {!mobile && <button className="icon-btn" title="Close" style={{ width: 28, height: 28 }} onClick={onClose}><MI.x/></button>}
        </div>
      </div>

      <div className="mbr-detail-body">
        <div className="mbr-invite-body">
          {/* Email */}
          <div className="mbr-field" data-component="InviteEmailField">
            <label className="flab">Email address <span className="req">*</span></label>
            {emails.length ? (
              <div className={`mbr-email-input ${errors ? '' : ''}`}>
                {emails.map((e, i) => (
                  <span key={i} className={`mbr-email-chip ${e.invalid ? 'invalid' : ''}`}>{e.value}<span className="x"><MI.x/></span></span>
                ))}
                <input placeholder={emails.length ? 'Add another…' : 'name@company.com'} readOnly/>
              </div>
            ) : (
              <input className={`mbr-input ${errors ? 'error' : ''}`} placeholder="name@company.com" readOnly/>
            )}
            {errors
              ? <span className="ferr"><MI.err/>Enter at least one valid email address.</span>
              : <span className="fhelp">Invite several people at once — separate emails with a comma.</span>}
          </div>

          {/* Workspace role */}
          <div className="mbr-field" data-component="InviteRoleField">
            <label className="flab">Workspace role</label>
            <div className="mbr-role-opts">
              {INVITE_ROLES.map((r) => (
                <div key={r} className={`mbr-role-opt ${r === role ? 'on' : ''}`}>
                  <span className="radio"/>
                  <div className="body">
                    <div className="lab"><MemberRoleBadge role={r}/></div>
                    <div className="h">{ROLE_DEFS[r]?.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Event access */}
          <div className="mbr-field" data-component="InviteEventAccessField">
            <label className="flab">Event access</label>
            {roleGrantsAll(role) ? (
              <div className="mbr-eff"><span className="ic"><MI.globe/></span><span><b>All events</b> · {role}s reach every event through their workspace role.</span></div>
            ) : (
              <>
                <div className="mbr-seg">
                  <button className={accessMode === 'none' ? 'on' : ''}>No event access</button>
                  <button className={accessMode === 'role' || accessMode === 'specific' ? 'on' : ''}>Specific events</button>
                </div>
                {(accessMode === 'role' || accessMode === 'specific') && (
                  <div className="mbr-acc-box" style={{ marginTop: 4 }}>
                    {valid ? (
                      <EventAccessRow ev={{ id: 'summit', role: 'Event Creator' }}/>
                    ) : (
                      <div className="mbr-grant" style={{ borderTop: 0, background: 'var(--panel-bg)' }}>
                        <div className="fields">
                          <div className="fsearch"><span className="sic"><MI.search/></span><input placeholder="Add an event…" readOnly/></div>
                          <button className="mbr-sel" style={{ height: 30, minWidth: 120 }}><span className="grow">Viewer</span><span className="ch"><MI.chev/></span></button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
                <span className="fhelp">{scoped ? 'Choose which events this person can reach. You can change this later.' : ''}</span>
              </>
            )}
          </div>

          {/* Optional message */}
          {withMessage && (
            <div className="mbr-field" data-component="InviteMessageField">
              <label className="flab">Message <span style={{ color: 'var(--text-quiet)', fontWeight: 400 }}>(optional)</span></label>
              <textarea className="mbr-textarea" rows={3} placeholder="Add a short note to the invitation email…" readOnly defaultValue={valid ? 'Welcome to the team! Ping me if you need anything getting set up.' : ''}/>
            </div>
          )}
        </div>
      </div>

      <MemberActionBar variant={sending ? 'InviteSending' : valid ? 'InviteEnabled' : 'InviteDisabled'} mobile={mobile}/>
    </section>
  );
};

Object.assign(window, {
  MemberDetailHeader, MemberDetailTabs, WorkspaceRoleSection, EventAccessSection,
  EventAccessRow, MemberActionBar, MemberActivityList, MemberDetailPanel,
  InviteMemberPanel, INVITE_ROLES,
});
