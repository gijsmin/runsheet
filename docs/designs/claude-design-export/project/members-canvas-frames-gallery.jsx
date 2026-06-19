// members-canvas-frames-gallery.jsx
// Storybook-ready component gallery — C01–C15.
// Members-specific components only (generic Workspace shell omitted).

// Scaled thumbnail of a full view
const MThumb = ({ w = 1200, h = 760, scale = 0.33, children }) => (
  <div style={{ width: Math.round(w * scale), height: Math.round(h * scale), overflow: 'hidden', borderRadius: 8, border: '1px solid var(--border-2)', background: 'var(--app-bg)', flex: '0 0 auto' }}>
    <div style={{ width: w, height: h, transform: `scale(${scale})`, transformOrigin: 'top left' }}>{children}</div>
  </div>
);

// Storybook spec block
const MSpec = ({ purpose, variants, responsive, interaction, a11y }) => (
  <dl className="mbr-story">
    {purpose && <><dt>Purpose</dt><dd>{purpose}</dd></>}
    {variants && <><dt>Variants</dt><dd>{variants}</dd></>}
    {responsive && <><dt>Responsive</dt><dd>{responsive}</dd></>}
    {interaction && <><dt>Interaction</dt><dd>{interaction}</dd></>}
    {a11y && <><dt>Accessibility</dt><dd>{a11y}</dd></>}
  </dl>
);

const GFrame = ({ code, title, lead, spec, children }) => (
  <div className="gallery-frame">
    <div className="ttl">{code}</div>
    <h3>{title}</h3>
    {lead && <p className="lead">{lead}</p>}
    {spec}
    <div style={{ height: 18 }}/>
    {children}
  </div>
);

// Helper: row inside a table context (gives .mbr-grid its track widths)
const RowStage = ({ children, w = 760 }) => (
  <div className="mbr-table" style={{ width: w, background: 'var(--panel-bg)', border: '1px solid var(--border-2)', borderRadius: 8, overflow: 'hidden' }}>{children}</div>
);

// ───────── C01 · MembersView ─────────
const FrameC01_MembersView = () => (
  <GFrame code="C01 · MembersView" title="MembersView"
    lead="The full Workspace Members surface. The main pane is full-width for the collection; a side pane is added (never an overlay) when a member is selected or invite is active."
    spec={<MSpec
      purpose="Top-level route container that composes the WorkspaceMain (and optional WorkspaceSide) panes for the workspace-level Members page."
      variants="ListOnly · MemberSelected · InviteMember · MobileList · MobileDetail"
      responsive="Desktop shows main + optional side pane. Tablet/mobile render exactly one pane at a time — list, detail, or invite — never a split view."
      interaction="Selecting a row opens the detail side pane; Invite member opens the invite side pane. Esc / close returns to ListOnly."
      a11y="Each pane is a landmark region; the side pane receives focus on open and returns focus to the originating row on close."/>}>
    <div className="gallery-row">
      {[['ListOnly', <FrameA01_DesktopList/>], ['MemberSelected', <FrameA02_MemberSelected/>], ['InviteMember', <FrameA03_InviteMember/>]].map(([l, el]) => (
        <div className="gvar" key={l} style={{ minWidth: 0 }} data-variant={l}>
          <div className="label"><span className="dot"/>{l}</div>
          <MThumb w={1340} h={820} scale={0.3}>{el}</MThumb>
        </div>
      ))}
      <div className="gvar" data-variant="MobileList"><div className="label"><span className="dot"/>MobileList</div><MThumb w={390} h={780} scale={0.42}><FrameB03_MobileList/></MThumb></div>
      <div className="gvar" data-variant="MobileDetail"><div className="label"><span className="dot"/>MobileDetail</div><MThumb w={390} h={780} scale={0.42}><FrameB04_MobileDetail/></MThumb></div>
    </div>
  </GFrame>
);

// ───────── C02 · MembersToolbar ─────────
const FrameC02_MembersToolbar = () => (
  <GFrame code="C02 · MembersToolbar" title="MembersToolbar"
    lead="Search, filters and the member count, pinned beneath the pane topbar."
    spec={<MSpec
      purpose="Lets staff narrow the members collection by name/email, workspace role, status and event access."
      variants="Default · WithFilters · SearchFocused · MobileCollapsed · Loading"
      responsive="On mobile the filters collapse into a horizontally-scrolling chip row beneath the search field."
      interaction="Each filter opens a popover; active filters tint accent and show their value. Count updates live."
      a11y="Search input is labelled; filter buttons expose aria-expanded and the active value in their accessible name."/>}>
    <div className="gallery-row col">
      {[['Default', { variant: 'Default' }], ['WithFilters', { variant: 'WithFilters', roleVal: 'Admin', statusVal: 'Active', accessVal: 'All events', count: 2 }], ['SearchFocused', { variant: 'SearchFocused', search: 'creator', searchFocused: true, count: 1 }], ['Loading', { variant: 'Loading', loading: true }]].map(([l, p]) => (
        <div className="gvar" key={l} style={{ width: '100%' }} data-variant={l}>
          <div className="label"><span className="dot"/>{l}</div>
          <div className="stage plain"><MembersToolbar {...p}/></div>
        </div>
      ))}
      <div className="gvar" style={{ width: 320 }} data-variant="MobileCollapsed">
        <div className="label"><span className="dot"/>MobileCollapsed</div>
        <div className="stage" style={{ background: 'var(--panel-bg-2)' }}>
          <div className="mbr-m-tools" style={{ width: '100%', border: 0 }}>
            <div className="mbr-search" style={{ flex: 'none' }}><span className="ic-l"><MI.search/></span><input placeholder="Search by name or email…" readOnly/></div>
            <div className="mbr-m-chiprow">
              <button className="mbr-filter" style={{ height: 30 }}><span className="ic"><MI.shield/></span>Role<span className="ch"><MI.chev/></span></button>
              <button className="mbr-filter" style={{ height: 30 }}><span className="ic"><MI.filter/></span>Status<span className="ch"><MI.chev/></span></button>
              <button className="mbr-filter" style={{ height: 30 }}><span className="ic"><MI.events/></span>Access<span className="ch"><MI.chev/></span></button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </GFrame>
);

// ───────── C03 · MemberRow ─────────
const FrameC03_MemberRow = () => (
  <GFrame code="C03 · MemberRow" title="MemberRow"
    lead="One row in the full-width members table: identity, workspace role, event access, status."
    spec={<MSpec
      purpose="Renders a single workspace member as a scannable table row across the full pane width."
      variants="Default · Hover · Selected · CurrentUser · PendingInvite · Active · NoEventAccess · Mobile"
      responsive="Below tablet, collapses into a stacked card (avatar + name/email + role & status chips + chevron)."
      interaction="Whole row is clickable to open detail; hover reveals the row-action menu; selected row keeps an accent left-bar and stays visible while the side pane is open."
      a11y="Row is a button with the member name as accessible label; status & role conveyed by text, not colour alone."/>}>
    <div className="gallery-row col tight">
      {[['Default', byMemberId('admin'), {}], ['Hover', byMemberId('creator'), { hover: true }], ['Selected', byMemberId('viewer'), { selected: true }], ['CurrentUser', byMemberId('owner'), {}], ['PendingInvite', byMemberId('invitee'), {}], ['Active · NoEventAccess', byMemberId('manager'), {}], ['Focused (keyboard)', byMemberId('admin'), { focused: true }]].map(([l, m, p]) => (
        <div className="gvar" key={l} style={{ width: '100%' }} data-variant={l.replace(/\s.*/, '')}>
          <div className="label"><span className="dot"/>{l}</div>
          <div className="stage plain" style={{ padding: 0 }}><RowStage w={900}><MemberRow m={m} {...p}/></RowStage></div>
        </div>
      ))}
      <div className="gvar" style={{ width: 360 }} data-variant="Mobile">
        <div className="label"><span className="dot"/>Mobile</div>
        <div className="stage plain" style={{ padding: 0 }}><div style={{ background: 'var(--panel-bg)', width: '100%' }}><MobileMemberRow m={byMemberId('viewer')}/></div></div>
      </div>
    </div>
  </GFrame>
);

// ───────── C04 · MemberRoleBadge ─────────
const FrameC04_RoleBadge = () => (
  <GFrame code="C04 · MemberRoleBadge" title="MemberRoleBadge"
    lead="The workspace role shown as a quiet outline chip with a role-tinted dot."
    spec={<MSpec
      purpose="Communicates a member’s workspace-level role at a glance."
      variants="Owner · Admin · EventCreator · Viewer (+ Custom)"
      interaction="Static in the table; becomes a dropdown trigger inside WorkspaceRoleSection."
      a11y="Role conveyed by the text label; the dot is decorative."/>}>
    <div className="gallery-row tight">
      {['Owner', 'Admin', 'Event Creator', 'Viewer', 'Finance'].map((r) => (
        <div className="gvar" key={r} style={{ minWidth: 0 }} data-variant={r}>
          <div className="label"><span className="dot"/>{r === 'Finance' ? 'Custom' : r}</div>
          <div className="stage tight"><MemberRoleBadge role={r}/></div>
        </div>
      ))}
    </div>
  </GFrame>
);

// ───────── C05 · MemberStatusBadge ─────────
const FrameC05_StatusBadge = () => (
  <GFrame code="C05 · MemberStatusBadge" title="MemberStatusBadge"
    lead="Lifecycle state of a workspace member."
    spec={<MSpec
      purpose="Shows whether a member is active, awaiting invite acceptance, or disabled."
      variants="Active · PendingInvite · Disabled"
      interaction="Static; pending rows also render a dashed avatar."
      a11y="State is in the text; the dot/ring are decorative reinforcement."/>}>
    <div className="gallery-row tight">
      {['active', 'pending', 'disabled'].map((s) => (
        <div className="gvar" key={s} style={{ minWidth: 0 }} data-variant={s}>
          <div className="label"><span className="dot"/>{s}</div>
          <div className="stage tight"><MemberStatusBadge status={s}/></div>
        </div>
      ))}
    </div>
  </GFrame>
);

// ───────── C06 · EventAccessSummary ─────────
const FrameC06_AccessSummary = () => (
  <GFrame code="C06 · EventAccessSummary" title="EventAccessSummary"
    lead="Compact summary of which events a member can reach — used in the table cell."
    spec={<MSpec
      purpose="Summarises effective event access: all events via role, a single event, several events, or none."
      variants="AllEvents · NoEventAccess · SpecificEvent · MultipleEvents"
      interaction="Static; the avatar-stack overlaps event cover chips with a +N overflow."
      a11y="Primary line is readable text (event name or count); chips are decorative."/>}>
    <div className="gallery-row">
      {[['AllEvents', byMemberId('admin')], ['NoEventAccess', byMemberId('manager')], ['SpecificEvent', byMemberId('viewer')], ['MultipleEvents', byMemberId('creator')]].map(([l, m]) => (
        <div className="gvar" key={l} data-variant={l}>
          <div className="label"><span className="dot"/>{l}</div>
          <div className="stage" style={{ justifyContent: 'flex-start' }}><EventAccessSummary m={m}/></div>
        </div>
      ))}
    </div>
  </GFrame>
);

// ───────── C07 · MemberDetailPanel ─────────
const FrameC07_DetailPanel = () => (
  <GFrame code="C07 · MemberDetailPanel" title="MemberDetailPanel"
    lead="The WorkspaceSide pane (a sibling pane, not a drawer) showing the selected member."
    spec={<MSpec
      purpose="Full member inspector — header, tabs, role, event access, and remove action — capped at a semantic side-pane width."
      variants="ActiveMember · PendingInvite · ReadOnly · Loading · Mobile"
      responsive="On desktop it is a sibling pane next to the list. On mobile it becomes a full-screen page with a back action and sticky footer."
      interaction="Owns its own close button; the underlying list and selected row remain visible with no dimming overlay."
      a11y="Region labelled by the member name; tab list is keyboard navigable; close returns focus to the row."/>}>
    <div className="gallery-row">
      {[['ActiveMember', byMemberId('viewer'), { variant: 'ActiveMember' }], ['PendingInvite', byMemberId('invitee'), { variant: 'PendingInvite' }], ['ReadOnly', byMemberId('admin'), { variant: 'ReadOnly' }]].map(([l, m, p]) => (
        <div className="gvar" key={l} style={{ minWidth: 0 }} data-variant={l}>
          <div className="label"><span className="dot"/>{l}</div>
          <div style={{ width: 470, height: 560, overflow: 'hidden', borderRadius: 8, border: '1px solid var(--border-2)' }}>
            <div style={{ width: 470, height: 700 }}><MemberDetailPanel m={m} {...p}/></div>
          </div>
        </div>
      ))}
      <div className="gvar" data-variant="Loading"><div className="label"><span className="dot"/>Loading</div><div style={{ width: 360, height: 360, overflow: 'hidden', borderRadius: 8, border: '1px solid var(--border-2)', background: 'var(--panel-bg)' }}><MembersSkeletonState variant="DetailLoading"/></div></div>
    </div>
  </GFrame>
);

// ───────── C08 · MemberDetailHeader ─────────
const FrameC08_DetailHeader = () => (
  <GFrame code="C08 · MemberDetailHeader" title="MemberDetailHeader"
    lead="Identity block at the top of the detail pane."
    spec={<MSpec
      purpose="Shows avatar, name, email, status and joined/last-active meta, plus pane actions."
      variants="Desktop · Mobile · PendingInvite · CurrentUser"
      interaction="More-actions menu and (desktop only) a close button live on the right."
      a11y="Heading level h2; close button has an explicit label."/>}>
    <div className="gallery-row col">
      {[['Desktop', byMemberId('viewer'), {}], ['CurrentUser', byMemberId('owner'), {}], ['PendingInvite', byMemberId('invitee'), {}]].map(([l, m]) => (
        <div className="gvar" key={l} style={{ width: 520 }} data-variant={l}>
          <div className="label"><span className="dot"/>{l}</div>
          <div className="stage plain" style={{ padding: 0 }}><div style={{ width: '100%', background: 'var(--panel-bg)' }}><MemberDetailHeader m={m}/></div></div>
        </div>
      ))}
      <div className="gvar" style={{ width: 360 }} data-variant="Mobile">
        <div className="label"><span className="dot"/>Mobile</div>
        <div className="stage plain" style={{ padding: 0 }}><div style={{ width: '100%', background: 'var(--panel-bg)' }}><MemberDetailHeader m={byMemberId('viewer')} mobile/></div></div>
      </div>
    </div>
  </GFrame>
);

// ───────── C09 · MemberDetailTabs ─────────
const FrameC09_DetailTabs = () => (
  <GFrame code="C09 · MemberDetailTabs" title="MemberDetailTabs"
    lead="Switches the detail pane between member settings and their activity log."
    spec={<MSpec
      purpose="Two-tab control inside the detail pane: Details and Activity."
      variants="DetailsActive · ActivityActive · WithCounts"
      interaction="Active tab carries an accent underline; Activity shows a count pill."
      a11y="role=tablist with aria-selected on the active tab."/>}>
    <div className="gallery-row col">
      {[['DetailsActive', { active: 'details' }], ['ActivityActive', { active: 'activity', activityCount: 12 }], ['WithCounts', { active: 'details', activityCount: 12 }]].map(([l, p]) => (
        <div className="gvar" key={l} style={{ width: 420 }} data-variant={l}>
          <div className="label"><span className="dot"/>{l}</div>
          <div className="stage plain" style={{ padding: 0 }}><div style={{ width: '100%', background: 'var(--panel-bg)' }}><MemberDetailTabs {...p}/></div></div>
        </div>
      ))}
    </div>
  </GFrame>
);

// ───────── C10 · WorkspaceRoleSection ─────────
const FrameC10_RoleSection = () => (
  <GFrame code="C10 · WorkspaceRoleSection" title="WorkspaceRoleSection"
    lead="Sets the member’s workspace-level role from inside the detail pane."
    spec={<MSpec
      purpose="Card showing the current role, its description, and a dropdown to change it."
      variants="Editable · ReadOnly · OwnerLocked · ViewerSelected"
      interaction="Selecting a new role arms the action bar; the sole Owner is locked until ownership is transferred."
      a11y="Dropdown is a labelled combobox; locked state explained in helper text, not by disabling alone."/>}>
    <div className="gallery-row col">
      {[['Editable', byMemberId('viewer'), { variant: 'Editable' }], ['ViewerSelected', byMemberId('viewer'), { variant: 'Editable', open: true }], ['OwnerLocked', byMemberId('owner'), { variant: 'OwnerLocked' }], ['ReadOnly', byMemberId('admin'), { variant: 'ReadOnly' }]].map(([l, m, p]) => (
        <div className="gvar" key={l} style={{ width: 540 }} data-variant={l}>
          <div className="label"><span className="dot"/>{l}</div>
          <div className="stage plain" style={{ padding: 0 }}><div style={{ width: '100%', background: 'var(--panel-bg)' }}><WorkspaceRoleSection m={m} {...p}/></div></div>
        </div>
      ))}
    </div>
  </GFrame>
);

// ───────── C11 · EventAccessSection ─────────
const FrameC11_AccessSection = () => (
  <GFrame code="C11 · EventAccessSection" title="EventAccessSection"
    lead="Lists and edits the specific events a scoped member can reach."
    spec={<MSpec
      purpose="Shows per-event grants with their event-role, plus a grant-access affordance. Collapses to an all-events note for Owner/Admin."
      variants="AllEvents · SpecificEvents · Empty · WithGrantAction · ReadOnly"
      interaction="Grant access reveals an inline event picker + role select; each row can be removed."
      a11y="List rows expose event name and role; remove buttons have explicit labels."/>}>
    <div className="gallery-row">
      {[['AllEvents', byMemberId('admin'), {}], ['SpecificEvents', byMemberId('creator'), {}], ['Empty', byMemberId('manager'), {}], ['WithGrantAction', byMemberId('creator'), { grantOpen: true }], ['ReadOnly', byMemberId('creator'), { variant: 'ReadOnly' }]].map(([l, m, p]) => (
        <div className="gvar" key={l} style={{ width: 460 }} data-variant={l}>
          <div className="label"><span className="dot"/>{l}</div>
          <div className="stage plain" style={{ padding: 0 }}><div style={{ width: '100%', background: 'var(--panel-bg)' }}><EventAccessSection m={m} {...p}/></div></div>
        </div>
      ))}
    </div>
  </GFrame>
);

// ───────── C12 · InviteMemberPanel ─────────
const FrameC12_InvitePanel = () => (
  <GFrame code="C12 · InviteMemberPanel" title="InviteMemberPanel"
    lead="The invite form rendered in the WorkspaceSide pane."
    spec={<MSpec
      purpose="Collects emails, a workspace role, event-access scope and an optional message, then sends invitations."
      variants="Empty · Valid · WithValidationErrors · Sending · Mobile"
      responsive="Desktop = side pane; mobile = full-screen page with sticky send bar."
      interaction="Emails enter as removable chips; selecting Owner/Admin hides the event-scope picker; Send disables while sending."
      a11y="Each field is labelled; validation errors are associated with their input via aria-describedby."/>}>
    <div className="gallery-row">
      {[['Empty', { variant: 'Empty' }], ['Valid', { variant: 'Valid', emails: [{ value: 'noah@northlight.co' }], accessMode: 'specific' }], ['WithValidationErrors', { variant: 'WithValidationErrors', emails: [{ value: 'noah@northlight.co' }, { value: 'not-an-email', invalid: true }] }]].map(([l, p]) => (
        <div className="gvar" key={l} style={{ minWidth: 0 }} data-variant={l}>
          <div className="label"><span className="dot"/>{l}</div>
          <div style={{ width: 460, height: 560, overflow: 'hidden', borderRadius: 8, border: '1px solid var(--border-2)' }}>
            <div style={{ width: 460, height: 720 }}><InviteMemberPanel {...p}/></div>
          </div>
        </div>
      ))}
      <div className="gvar" data-variant="Sending"><div className="label"><span className="dot"/>Sending</div><div style={{ width: 460, height: 560, overflow: 'hidden', borderRadius: 8, border: '1px solid var(--border-2)' }}><div style={{ width: 460, height: 720 }}><InviteMemberPanel variant="Sending" emails={[{ value: 'noah@northlight.co' }]} accessMode="specific"/></div></div></div>
    </div>
  </GFrame>
);

// ───────── C13 · MemberActionBar ─────────
const FrameC13_ActionBar = () => (
  <GFrame code="C13 · MemberActionBar" title="MemberActionBar"
    lead="The sticky footer of the detail / invite panes."
    spec={<MSpec
      purpose="Holds the primary commit action (Save / Send invite) plus Cancel and a dirty-state helper."
      variants="SaveDisabled · SaveEnabled · InviteEnabled · InviteSending · ReadOnly · MobileSticky"
      responsive="On mobile it pins to the bottom of the screen above the safe-area inset."
      interaction="Primary button enables only when there are valid unsaved changes; shows a spinner-label while sending."
      a11y="Disabled state is announced; the dirty helper text is a live region."/>}>
    <div className="gallery-row col">
      {[['SaveDisabled', { variant: 'SaveDisabled' }], ['SaveEnabled', { variant: 'SaveEnabled' }], ['InviteEnabled', { variant: 'InviteEnabled' }], ['InviteSending', { variant: 'InviteSending' }], ['ReadOnly', { variant: 'ReadOnly' }]].map(([l, p]) => (
        <div className="gvar" key={l} style={{ width: 520 }} data-variant={l}>
          <div className="label"><span className="dot"/>{l}</div>
          <div className="stage plain" style={{ padding: 0 }}><div style={{ width: '100%' }}><MemberActionBar {...p}/></div></div>
        </div>
      ))}
      <div className="gvar" style={{ width: 360 }} data-variant="MobileSticky">
        <div className="label"><span className="dot"/>MobileSticky</div>
        <div className="stage plain" style={{ padding: 0 }}><div style={{ width: '100%' }}><MemberActionBar variant="MobileSticky"/></div></div>
      </div>
    </div>
  </GFrame>
);

// ───────── C14 · MembersEmptyState ─────────
const FrameC14_EmptyState = () => (
  <GFrame code="C14 · MembersEmptyState" title="MembersEmptyState"
    lead="Shown when the collection (or a filtered/pending view) has nothing to display."
    spec={<MSpec
      purpose="Communicates an empty result and offers the most useful next action."
      variants="NoMembers · NoSearchResults · NoPendingInvites"
      interaction="Primary CTA invites a member or clears filters depending on the cause."
      a11y="Illustration is decorative; heading + body describe the state in text."/>}>
    <div className="gallery-row">
      {['NoMembers', 'NoSearchResults', 'NoPendingInvites'].map((v) => (
        <div className="gvar" key={v} style={{ minWidth: 0, flex: '1 1 300px' }} data-variant={v}>
          <div className="label"><span className="dot"/>{v}</div>
          <div className="stage" style={{ background: 'var(--panel-bg)' }}><MembersEmptyState variant={v}/></div>
        </div>
      ))}
    </div>
  </GFrame>
);

// ───────── C15 · MembersSkeletonState ─────────
const FrameC15_Skeleton = () => (
  <GFrame code="C15 · MembersSkeletonState" title="MembersSkeletonState"
    lead="Loading placeholders mirroring the real layouts to avoid layout shift."
    spec={<MSpec
      purpose="Animated shimmer placeholders for the table, the detail pane and the mobile list."
      variants="TableLoading · DetailLoading · MobileLoading"
      interaction="Pure presentation; replaced once data resolves."
      a11y="Marked aria-busy / aria-hidden so screen readers skip the placeholder."/>}>
    <div className="gallery-row">
      <div className="gvar" style={{ flex: '1 1 520px' }} data-variant="TableLoading">
        <div className="label"><span className="dot"/>TableLoading</div>
        <div className="stage plain" style={{ padding: 0 }}><div style={{ width: '100%', background: 'var(--panel-bg)' }}><MembersSkeletonState variant="TableLoading" rows={4}/></div></div>
      </div>
      <div className="gvar" style={{ width: 360 }} data-variant="DetailLoading">
        <div className="label"><span className="dot"/>DetailLoading</div>
        <div className="stage plain" style={{ padding: 0 }}><div style={{ width: '100%', background: 'var(--panel-bg)' }}><MembersSkeletonState variant="DetailLoading"/></div></div>
      </div>
      <div className="gvar" style={{ width: 320 }} data-variant="MobileLoading">
        <div className="label"><span className="dot"/>MobileLoading</div>
        <div className="stage plain" style={{ padding: 0 }}><div style={{ width: '100%', background: 'var(--panel-bg)' }}><MembersSkeletonState variant="MobileLoading" rows={4}/></div></div>
      </div>
    </div>
  </GFrame>
);

Object.assign(window, {
  MThumb, MSpec, GFrame, RowStage,
  FrameC01_MembersView, FrameC02_MembersToolbar, FrameC03_MemberRow, FrameC04_RoleBadge,
  FrameC05_StatusBadge, FrameC06_AccessSummary, FrameC07_DetailPanel, FrameC08_DetailHeader,
  FrameC09_DetailTabs, FrameC10_RoleSection, FrameC11_AccessSection, FrameC12_InvitePanel,
  FrameC13_ActionBar, FrameC14_EmptyState, FrameC15_Skeleton,
});
