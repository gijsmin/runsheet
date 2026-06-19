// members-canvas-frames-product.jsx
// Product frames — desktop (A01–A05) + responsive (B01–B05).
// Desktop uses .shell.mbr with data-mode list | detail | invite.

// Shared main pane (full-width Members collection)
const MembersMainPane = ({ selected, count = 7, members, toolbarVariant, roleVal, statusVal, accessVal, variant, mobileTrigger }) => (
  <section className="panel" data-component="MembersView" data-variant={variant || 'ListOnly'}>
    <MembersTopbar count={count} mobileTrigger={mobileTrigger}/>
    <MembersToolbar variant={toolbarVariant || 'Default'} roleVal={roleVal} statusVal={statusVal} accessVal={accessVal} count={count}/>
    <div className="mbr-tablewrap">
      <MembersTable members={members} selected={selected}/>
    </div>
  </section>
);

// ───────── A01 · Desktop · Members list ─────────
const FrameA01_DesktopList = () => (
  <div className="att">
    <div className="shell mbr" data-mode="list">
      <WorkspaceSidebar/>
      <div className="main">
        <MembersMainPane variant="ListOnly"/>
      </div>
    </div>
  </div>
);

// ───────── A02 · Desktop · Member selected ─────────
const FrameA02_MemberSelected = () => {
  const sel = byMemberId('viewer');
  return (
    <div className="att">
      <div className="shell mbr" data-mode="detail">
        <WorkspaceSidebar/>
        <div className="main">
          <MembersMainPane variant="MemberSelected" selected="viewer"/>
          <MemberDetailPanel m={sel} variant="ActiveMember" tab="details"/>
        </div>
      </div>
    </div>
  );
};

// ───────── A03 · Desktop · Invite member ─────────
const FrameA03_InviteMember = () => (
  <div className="att">
    <div className="shell mbr" data-mode="invite">
      <WorkspaceSidebar/>
      <div className="main">
        <MembersMainPane variant="InviteMember"/>
        <InviteMemberPanel variant="Valid" role="Event Creator" accessMode="specific"
          emails={[{ value: 'noah@northlight.co' }]}/>
      </div>
    </div>
  </div>
);

// ───────── A04 · Desktop · Empty / no results ─────────
const FrameA04_Empty = () => (
  <div className="att">
    <div className="shell mbr" data-mode="list">
      <WorkspaceSidebar/>
      <div className="main">
        <section className="panel" data-component="MembersView" data-variant="NoResults">
          <MembersTopbar count={0}/>
          <MembersToolbar variant="WithFilters" search="prod@" roleVal="Admin" statusVal="Active" count={0}/>
          <div className="mbr-tablewrap" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <MembersEmptyState variant="NoSearchResults"/>
          </div>
        </section>
      </div>
    </div>
  </div>
);

// ───────── A05 · Desktop · Pending invite selected ─────────
const FrameA05_PendingSelected = () => {
  const sel = byMemberId('invitee');
  return (
    <div className="att">
      <div className="shell mbr" data-mode="detail">
        <WorkspaceSidebar/>
        <div className="main">
          <MembersMainPane variant="MemberSelected" selected="invitee"/>
          <MemberDetailPanel m={sel} variant="PendingInvite" tab="details"/>
        </div>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────
// Tablet — one pane at a time (834 wide)
// ─────────────────────────────────────────────

// B01 · Tablet · Members list
const FrameB01_TabletList = () => (
  <div className="att">
    <div className="shell mbr tablet" data-mode="list" style={{ gridTemplateColumns: '56px minmax(0,1fr)' }}>
      <WorkspaceSidebar collapsed/>
      <div className="main">
        <MembersMainPane variant="ListOnly"/>
      </div>
    </div>
  </div>
);

// B02 · Tablet · Member detail (single pane/page, back action)
const FrameB02_TabletDetail = () => {
  const sel = byMemberId('creator');
  return (
    <div className="att">
      <div className="shell mbr tablet" data-mode="list" style={{ gridTemplateColumns: '56px minmax(0,1fr)' }}>
        <WorkspaceSidebar collapsed/>
        <div className="main">
          <section className="panel" data-component="MemberDetailPanel" data-variant="TabletPage">
            <div className="ptop">
              <button className="icon-btn" style={{ display: 'grid' }} aria-label="Back"><MI.back/></button>
              <div className="crumbs">
                <span className="crumb">Members</span>
                <span className="crumb-sep"><MI.caret/></span>
                <span className="crumb active">Creator User</span>
              </div>
              <div className="grow"/>
              <button className="icon-btn" title="More"><MI.more/></button>
            </div>
            <MemberDetailHeader m={sel} variant="Desktop"/>
            <MemberDetailTabs active="details" activityCount={12}/>
            <div className="mbr-detail-body">
              <div style={{ maxWidth: 680 }}>
                <WorkspaceRoleSection m={sel} variant="Editable"/>
                <EventAccessSection m={sel}/>
                <div className="mbr-danger">
                  <div className="desc">Remove this member and revoke all workspace and event access.</div>
                  <button className="btn xs danger"><MI.trash/>Remove member</button>
                </div>
              </div>
            </div>
            <MemberActionBar variant="SaveDisabled"/>
          </section>
        </div>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────
// Mobile — single pane (390 wide)
// ─────────────────────────────────────────────

const MobileMemberRow = ({ m }) => (
  <div className="mbr-m-row" data-component="MemberRow" data-variant="Mobile">
    <Avatar m={m} dashed={m.status === 'pending'}/>
    <div className="txt">
      <div className="nm">{m.you ? 'You' : m.name}{m.you && <span className="you">You</span>}</div>
      <div className="em">{m.email}</div>
      <div className="meta">
        <MemberRoleBadge role={m.role}/>
        <MemberStatusBadge status={m.status}/>
      </div>
    </div>
    <span className="chev"><MI.caret/></span>
  </div>
);

// B03 · Mobile · Members list
const FrameB03_MobileList = () => (
  <div className="att">
    <div className="mbr-m" style={{ position: 'relative' }} data-component="MembersView" data-variant="MobileList">
      <div className="mbr-m-top">
        <button className="iconbtn" aria-label="Menu"><MI.menu/></button>
        <span className="mtt">Members</span>
        <button className="iconbtn" aria-label="Search"><MI.search/></button>
      </div>
      <div className="mbr-m-scroll">
        <div className="mbr-m-tools">
          <div className="mbr-search" style={{ flex: 'none' }}>
            <span className="ic-l"><MI.search/></span>
            <input placeholder="Search by name or email…" readOnly/>
          </div>
          <div className="mbr-m-chiprow">
            <button className="mbr-filter" style={{ height: 30 }}><span className="ic"><MI.shield/></span>Role<span className="ch"><MI.chev/></span></button>
            <button className="mbr-filter" style={{ height: 30 }}><span className="ic"><MI.filter/></span>Status<span className="ch"><MI.chev/></span></button>
            <button className="mbr-filter" style={{ height: 30 }}><span className="ic"><MI.events/></span>Access<span className="ch"><MI.chev/></span></button>
          </div>
        </div>
        {MEMBERS_DATA.map((m) => <MobileMemberRow key={m.id} m={m}/>)}
      </div>
      <button className="mbr-m-fab"><MI.userplus/>Invite</button>
    </div>
  </div>
);

// B04 · Mobile · Member detail (full screen)
const FrameB04_MobileDetail = () => {
  const sel = byMemberId('viewer');
  return (
    <div className="att">
      <div className="mbr-m" data-component="MemberDetailPanel" data-variant="Mobile">
        <div className="mbr-m-top">
          <button className="back" aria-label="Back"><MI.back/></button>
          <span className="mtt" style={{ fontSize: 15 }}>Member</span>
          <button className="iconbtn" aria-label="More"><MI.more/></button>
        </div>
        <div className="mbr-m-scroll">
          <MemberDetailHeader m={sel} variant="Mobile" mobile/>
          <div className="mbr-detail-tabs"><button className="tab on">Details</button><button className="tab">Activity <span className="ct">12</span></button></div>
          <div className="mbr-m-sec first">
            <h3>Workspace role</h3>
            <div className="mbr-role-card">
              <div className="text"><div className="nm">{sel.role}</div><div className="dc">{ROLE_DEFS[sel.role].desc}</div></div>
            </div>
            <button className="mbr-sel block" style={{ marginTop: 8 }}><span className="grow">{sel.role}</span><span className="ch"><MI.chev/></span></button>
          </div>
          <div className="mbr-m-sec">
            <h3>Event access</h3>
            <div className="mbr-acc-box">
              {sel.events.map((ev) => <EventAccessRow key={ev.id} ev={ev}/>)}
            </div>
            <button className="btn sm block" style={{ marginTop: 10, justifyContent: 'center' }}><MI.plus/>Grant access</button>
          </div>
          <div className="mbr-m-sec">
            <h3>Danger zone</h3>
            <div className="mbr-danger" style={{ padding: 0, borderTop: 0 }}>
              <div className="desc">Remove this member and revoke all workspace and event access.</div>
              <button className="btn sm danger block" style={{ justifyContent: 'center' }}><MI.trash/>Remove member</button>
            </div>
          </div>
        </div>
        <div className="mbr-m-sticky">
          <button className="btn">Cancel</button>
          <button className="btn primary disabled">Save changes</button>
        </div>
      </div>
    </div>
  );
};

// B05 · Mobile · Invite member (full screen)
const FrameB05_MobileInvite = () => (
  <div className="att">
    <div className="mbr-m" data-component="InviteMemberPanel" data-variant="Mobile">
      <div className="mbr-m-top">
        <button className="back" aria-label="Back"><MI.back/></button>
        <span className="mtt" style={{ fontSize: 15 }}>Invite member</span>
        <span style={{ width: 34 }}/>
      </div>
      <div className="mbr-m-scroll">
        <div className="mbr-invite-body">
          <div className="mbr-field">
            <label className="flab">Email address <span className="req">*</span></label>
            <div className="mbr-email-input">
              <span className="mbr-email-chip">noah@northlight.co<span className="x"><MI.x/></span></span>
              <input placeholder="Add another…" readOnly/>
            </div>
            <span className="fhelp">Separate emails with a comma to invite several people.</span>
          </div>
          <div className="mbr-field">
            <label className="flab">Workspace role</label>
            <div className="mbr-role-opts">
              {INVITE_ROLES.map((r) => (
                <div key={r} className={`mbr-role-opt ${r === 'Event Creator' ? 'on' : ''}`}>
                  <span className="radio"/>
                  <div className="body"><div className="lab"><MemberRoleBadge role={r}/></div><div className="h">{ROLE_DEFS[r].desc}</div></div>
                </div>
              ))}
            </div>
          </div>
          <div className="mbr-field">
            <label className="flab">Event access</label>
            <div className="mbr-seg" style={{ alignSelf: 'flex-start' }}>
              <button>No access</button>
              <button className="on">Specific events</button>
            </div>
            <div className="mbr-acc-box" style={{ marginTop: 4 }}>
              <EventAccessRow ev={{ id: 'summit', role: 'Event Creator' }}/>
            </div>
          </div>
        </div>
      </div>
      <div className="mbr-m-sticky">
        <button className="btn">Cancel</button>
        <button className="btn primary">Send invite</button>
      </div>
    </div>
  </div>
);

Object.assign(window, {
  MembersMainPane, MobileMemberRow,
  FrameA01_DesktopList, FrameA02_MemberSelected, FrameA03_InviteMember,
  FrameA04_Empty, FrameA05_PendingSelected,
  FrameB01_TabletList, FrameB02_TabletDetail,
  FrameB03_MobileList, FrameB04_MobileDetail, FrameB05_MobileInvite,
});
