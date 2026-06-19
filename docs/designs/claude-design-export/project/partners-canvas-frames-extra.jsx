// partners-canvas-frames-extra.jsx
// Forms · empty/error/access states · permission-aware comparison ·
// interaction states · component gallery.

// ───────── helpers ─────────
// Side-pane form shown in isolation (gives the panel a height + app bg).
const FormStage = ({ children }) => (
  <div className="att" style={{ height: '100%' }}>
    <div style={{ height: '100%', width: '100%', background: 'var(--app-bg)', padding: 12, display: 'grid' }}>
      {children}
    </div>
  </div>
);

// scaled thumbnail of a full app frame
const Thumb = ({ w = 1340, h = 840, scale = 0.3, children }) => (
  <div style={{ width: Math.round(w * scale), height: Math.round(h * scale), overflow: 'hidden', borderRadius: 8, border: '1px solid var(--border-2)', background: 'var(--app-bg)', flex: '0 0 auto' }}>
    <div style={{ width: w, height: h, transform: `scale(${scale})`, transformOrigin: 'top left' }}>{children}</div>
  </div>
);

const PMenu = ({ children, w = 200 }) => (
  <div className="it-menu" style={{ width: w, position: 'static', boxShadow: '0 12px 32px rgba(20,20,30,0.14), 0 2px 6px rgba(20,20,30,0.06)' }}>{children}</div>
);
const MItem = ({ icon, label, danger, disabled, ct, on }) => (
  <span className={`it-mi ${danger ? 'danger' : ''} ${disabled ? 'disabled' : ''}`} style={{ justifyContent: 'flex-start' }}>
    {icon && <span className="ic">{icon}</span>}
    <span style={{ flex: 1 }}>{label}</span>
    {on && <span className="ic" style={{ color: 'var(--accent-primary)' }}><PI.check/></span>}
    {ct != null && <span style={{ color: 'var(--text-muted)', fontVariantNumeric: 'tabular-nums', fontSize: 11.5 }}>{ct}</span>}
  </span>
);
const IStateCard = ({ label, children, wide, grow }) => (
  <div className="istate-card" style={{ ...(wide ? { flex: '1 1 460px' } : {}), ...(grow ? { flex: '1 1 600px' } : {}) }}>
    <div className="lbl">{label}</div>
    <div className="stage" style={{ background: 'var(--panel-bg)', borderStyle: 'solid', borderColor: 'var(--border-2)' }}>{children}</div>
  </div>
);
const RowStage = ({ children, w = 880 }) => (
  <div className="mbr-table" style={{ width: w, background: 'var(--panel-bg)', border: '1px solid var(--border-2)', borderRadius: 8, overflow: 'hidden' }}>{children}</div>
);

// ════════════ FORMS ════════════

// F01 · Create partner — type dropdown open
const FrameF01_CreateType = () => (
  <FormStage>
    <PartnerFormPanel mode="create" variant="Empty" typeOpen/>
  </FormStage>
);

// F02 · Create partner — name validation error
const FrameF02_CreateError = () => (
  <FormStage>
    <PartnerFormPanel mode="create" variant="Errors"
      p={{ name: '', type: 'agency', website: '', domain: '', phone: '', notes: '' }}/>
  </FormStage>
);

// F03 · Add contact — primary checked
const FrameF03_AddContact = () => (
  <FormStage>
    <ContactFormPanel mode="add" variant="Dirty" primaryChecked/>
  </FormStage>
);

// F04 · Edit contact — first-name + email validation errors
const FrameF04_EditContactError = () => (
  <FormStage>
    <ContactFormPanel mode="edit" variant="Errors"
      c={{ first: '', last: 'Lind', role: 'Talent Lead', email: '', phone: '+44 20 7946 0110', status: 'active' }}/>
  </FormStage>
);

// ════════════ STATES ════════════

const StateShell = ({ children, count = 0, search, tab = 'active', typeVal = 'All', canCreate = true, createDisabled }) => (
  <div className="att">
    <div className="shell ptn" data-mode="list">
      <WorkspaceSidebar/>
      <div className="main">
        <section className="panel" data-component="PartnersView">
          <PartnersTopbar count={count} canCreate={canCreate} createDisabled={createDisabled}/>
          <PartnersToolbar tab={tab} search={search} typeVal={typeVal} count={count} counts={{ active: 0, archived: 0, all: 0 }}/>
          <div className="mbr-tablewrap" style={{ display: 'flex', flexDirection: 'column' }}>{children}</div>
        </section>
      </div>
    </div>
  </div>
);

// S01 · Empty active list
const FrameS01_Empty = () => (
  <StateShell count={0}>
    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <PartnersEmptyState variant="NoPartners"/>
    </div>
  </StateShell>
);

// S02 · Filtered-empty (search has no results)
const FrameS02_FilteredEmpty = () => (
  <StateShell count={0} search="festival legal" typeVal="All">
    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <PartnersEmptyState variant="NoSearchResults"/>
    </div>
  </StateShell>
);

// S03 · Table-level error
const FrameS03_Error = () => (
  <StateShell count={0}>
    <div className="ptn-error" data-component="PartnersErrorState">
      <div className="inner">
        <span className="glyph"><PI.warn/></span>
        <h2>Couldn’t load partners</h2>
        <p>Something went wrong fetching this workspace’s partners. Your data is safe — try again in a moment.</p>
        <div className="acts"><button className="btn primary sm"><PI.refresh/>Retry</button></div>
        <div className="code">Error · WS-PARTNERS-503</div>
      </div>
    </div>
  </StateShell>
);

// S04 · Access-limited (lacks partner.view)
const FrameS04_AccessLimited = () => (
  <div className="att">
    <div className="shell ptn" data-mode="list">
      <WorkspaceSidebar/>
      <div className="main">
        <section className="panel" data-component="PartnersView" data-variant="AccessLimited">
          <PartnersTopbar canCreate={false}/>
          <div className="ptn-locked" data-component="PartnersAccessLimited">
            <div className="inner">
              <span className="glyph"><PI.lock/></span>
              <h2>You don’t have access to Partners</h2>
              <p>Managing partners requires the <b>partner.view</b> permission in this workspace. Nothing was loaded.</p>
              <div className="who"><span className="ic"><PI.info/></span>Ask an Owner or Admin to grant Partners access.</div>
              <div className="acts"><button className="btn sm"><PI.mail/>Request access</button></div>
            </div>
          </div>
        </section>
      </div>
    </div>
  </div>
);

// S05 · Loading skeleton
const FrameS05_Loading = () => (
  <div className="att">
    <div className="shell ptn" data-mode="list">
      <WorkspaceSidebar/>
      <div className="main">
        <section className="panel" data-component="PartnersView" data-variant="Loading">
          <PartnersTopbar/>
          <PartnersToolbar loading/>
          <div className="mbr-tablewrap"><PartnersSkeletonState rows={6}/></div>
        </section>
      </div>
    </div>
  </div>
);

// ════════════ PERMISSION-AWARE EXAMPLES ════════════

const PermFull = () => {
  const list = partnersByStatus('active').slice(0, 4);
  return (
    <div className="att">
      <div className="shell ptn" data-mode="list"><WorkspaceSidebar/>
        <div className="main">
          <section className="panel">
            <PartnersTopbar count={list.length} canCreate/>
            <PartnersToolbar tab="active" count={list.length}/>
            <div className="mbr-tablewrap"><PartnersTable partners={list}/></div>
          </section>
        </div>
      </div>
    </div>
  );
};
const PermView = () => {
  const list = partnersByStatus('active').slice(0, 4);
  return (
    <div className="att">
      <div className="shell ptn" data-mode="list"><WorkspaceSidebar/>
        <div className="main">
          <section className="panel">
            <PartnersTopbar count={list.length} canCreate={false}/>
            <PartnersToolbar tab="active" count={list.length}/>
            <div className="mbr-tablewrap"><PartnersTable partners={list} rowActLocked/></div>
          </section>
        </div>
      </div>
    </div>
  );
};

const FramePM_Permissions = () => (
  <div className="gallery-frame">
    <div className="ttl">PM · Permission-aware affordances</div>
    <h3>Three access levels, one surface</h3>
    <p className="lead">The same Partners page adapts to what the viewer can do. Affordances appear, disable, or disappear — and with no access, the data is never queried.</p>
    <div className="ptn-perm-row">
      <div className="ptn-perm-card" data-variant="FullAccess">
        <div className="ph"><span className="badge full"><PI.check/>Full access</span><span className="perm">partner.manage</span></div>
        <div className="pstage"><Thumb w={1340} h={840} scale={0.32}><PermFull/></Thumb></div>
        <div className="pnote"><b>Create</b>, <b>edit</b> and <b>archive</b> all visible. Row <b>⋯</b> menus active.</div>
      </div>
      <div className="ptn-perm-card" data-variant="ViewOnly">
        <div className="ph"><span className="badge view"><PI.globe/>View-only</span><span className="perm">partner.view</span></div>
        <div className="pstage"><Thumb w={1340} h={840} scale={0.32}><PermView/></Thumb></div>
        <div className="pnote">Table is fully visible. <b>Create partner</b> hidden; row <b>⋯</b> actions disabled.</div>
      </div>
      <div className="ptn-perm-card" data-variant="NoAccess">
        <div className="ph"><span className="badge none"><PI.lock/>No access</span><span className="perm">—</span></div>
        <div className="pstage"><Thumb w={1340} h={840} scale={0.32}><FrameS04_AccessLimited/></Thumb></div>
        <div className="pnote">Clear <b>access-limited</b> message — never an empty list, and no partner query runs.</div>
      </div>
    </div>
  </div>
);

// ════════════ INTERACTION STATES ════════════

const FrameIX_Interaction = () => (
  <div className="gallery-frame">
    <div className="ttl">IX · Interaction states</div>
    <h3>Partners interaction states</h3>
    <p className="lead">Row states, status tabs, the type filter, row + contact action menus, the archive confirmation, and primary-contact behaviour — the moments behind the static frames.</p>

    <div className="istate-row">
      <IStateCard label="Row · hover" grow><RowStage><PartnersTableHead/><PartnerRow p={byPartnerId('stagegrid')} hover/></RowStage></IStateCard>
      <IStateCard label="Row · selected" grow><RowStage><PartnersTableHead/><PartnerRow p={byPartnerId('northstar')} selected/></RowStage></IStateCard>
    </div>
    <div className="istate-row" style={{ marginTop: 16 }}>
      <IStateCard label="Row · keyboard focus" grow><RowStage><PartnersTableHead/><PartnerRow p={byPartnerId('brightline')} focused/></RowStage></IStateCard>
      <IStateCard label="Row · archived (muted)" grow><RowStage><PartnersTableHead/><PartnerRow p={byPartnerId('voltline')}/></RowStage></IStateCard>
    </div>

    <div className="istate-row" style={{ marginTop: 16 }}>
      <IStateCard label="Status tabs · Active / Archived / All">
        <div className="mbr-seg"><button className="on">Active</button><button>Archived</button><button>All</button></div>
      </IStateCard>
      <IStateCard label="Type filter · open">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-start' }}>
          <button className="mbr-filter on"><span className="ic"><PI.building/></span>Type <span className="val">Agency</span><span className="ch"><PI.chev/></span></button>
          <PMenu w={210}>
            <MItem label="All types" ct={6} on/>
            <MItem label="Agency" ct={1}/>
            <MItem label="Crew company" ct={1}/>
            <MItem label="Security" ct={1}/>
            <MItem label="Press" ct={1}/>
            <MItem label="Hospitality" ct={1}/>
          </PMenu>
        </div>
      </IStateCard>
      <IStateCard label="Search · active">
        <div className="mbr-search" style={{ width: '100%' }}>
          <span className="ic-l"><PI.search/></span>
          <input className="focused" defaultValue="stage" readOnly/>
          <span className="ic-r"><button className="icon-btn" style={{ width: 18, height: 18 }}><PI.x/></button></span>
        </div>
      </IStateCard>
    </div>

    <div className="istate-row" style={{ marginTop: 16 }}>
      <IStateCard label="Row actions · active partner">
        <PMenu w={184}>
          <MItem icon={<PI.partners/>} label="View details"/>
          <MItem icon={<PI.edit/>} label="Edit"/>
          <div className="it-mi-sep"/>
          <MItem icon={<PI.archive/>} label="Archive" danger/>
        </PMenu>
      </IStateCard>
      <IStateCard label="Row actions · archived partner">
        <PMenu w={184}>
          <MItem icon={<PI.partners/>} label="View details"/>
          <MItem icon={<PI.restore/>} label="Restore"/>
        </PMenu>
      </IStateCard>
      <IStateCard label="Contact actions · non-primary">
        <PMenu w={184}>
          <MItem icon={<PI.edit/>} label="Edit contact"/>
          <MItem icon={<PI.star/>} label="Set as primary"/>
          <div className="it-mi-sep"/>
          <MItem icon={<PI.archive/>} label="Archive contact" danger/>
        </PMenu>
      </IStateCard>
      <IStateCard label="Contact actions · archived (no Set as primary)">
        <PMenu w={184}>
          <MItem icon={<PI.restore/>} label="Restore contact"/>
        </PMenu>
      </IStateCard>
    </div>

    <div className="istate-row" style={{ marginTop: 16 }}>
      <IStateCard label="Archive partner · confirmation (destructive)" wide>
        <div style={{ width: '100%', maxWidth: 400, border: '1px solid var(--border-2)', borderRadius: 12, background: 'var(--panel-bg)', boxShadow: '0 12px 32px rgba(20,20,30,0.12)', overflow: 'hidden' }}>
          <div style={{ padding: '16px 18px 4px' }}><h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 600 }}>Archive this partner?</h3></div>
          <div style={{ padding: '8px 18px 14px', fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            It’s removed from the Active list. <b style={{ color: 'var(--text-primary)' }}>Not deleted</b> — restore it anytime; contacts and history are kept.
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 12, padding: 10, background: 'var(--panel-bg-2)', border: '1px solid var(--border-1)', borderRadius: 8 }}>
              <PartnerLogo p={byPartnerId('stagegrid')} size="sm"/>
              <div><div style={{ fontWeight: 600, fontSize: 12.5 }}>StageGrid Crew</div><div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>stagegrid.io · 4 contacts</div></div>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '10px 16px', background: 'var(--panel-bg-2)', borderTop: '1px solid var(--border-1)' }}>
            <button className="btn sm">Cancel</button><button className="btn sm danger"><PI.archive/>Archive partner</button>
          </div>
        </div>
      </IStateCard>
      <IStateCard label="Restore partner · confirmation (neutral)" wide>
        <div style={{ width: '100%', maxWidth: 400, border: '1px solid var(--border-2)', borderRadius: 12, background: 'var(--panel-bg)', boxShadow: '0 12px 32px rgba(20,20,30,0.12)', overflow: 'hidden' }}>
          <div style={{ padding: '16px 18px 4px' }}><h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 600 }}>Restore this partner?</h3></div>
          <div style={{ padding: '8px 18px 14px', fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            It moves back to the <b style={{ color: 'var(--text-primary)' }}>Active</b> list. Its contacts and history are kept.
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 12, padding: 10, background: 'var(--panel-bg-2)', border: '1px solid var(--border-1)', borderRadius: 8 }}>
              <PartnerLogo p={byPartnerId('voltline')} size="sm"/>
              <div><div style={{ fontWeight: 600, fontSize: 12.5 }}>Voltline Suppliers</div><div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>voltline.supply · archived Feb 14</div></div>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '10px 16px', background: 'var(--panel-bg-2)', borderTop: '1px solid var(--border-1)' }}>
            <button className="btn sm">Cancel</button><button className="btn sm primary"><PI.restore/>Restore partner</button>
          </div>
        </div>
      </IStateCard>
    </div>

    <div className="istate-row" style={{ marginTop: 16 }}>
      <IStateCard label="Contact · primary" wide>
        <div style={{ width: '100%' }}><ContactCard c={byPartnerId('northstar').contacts[0]}/></div>
      </IStateCard>
      <IStateCard label="Contact · non-primary (Set as primary available)" wide>
        <div style={{ width: '100%' }}><ContactCard c={byPartnerId('northstar').contacts[1]}/></div>
      </IStateCard>
    </div>
    <div className="istate-row" style={{ marginTop: 16 }}>
      <IStateCard label="Contact · archived (muted, no primary)" wide>
        <div style={{ width: '100%' }}><ContactCard c={byPartnerId('northstar').contacts[2]}/></div>
      </IStateCard>
      <IStateCard label="No primary contact · partner header & note" wide>
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="ptn-head-pc none" style={{ alignSelf: 'flex-start' }}><PI.staro/>No primary contact</div>
          <div className="ptn-noprimary-note" style={{ margin: 0 }}>
            <span className="ic"><PI.info/></span>
            <span>No primary set. Choose <b>Set as primary</b> on any active contact — a partner can also have none.</span>
          </div>
        </div>
      </IStateCard>
    </div>
  </div>
);

// ════════════ COMPONENT GALLERY ════════════

const GBlock = ({ label, children }) => (
  <div className="gvar" style={{ minWidth: 220 }}><div className="label"><span className="dot"/>{label}</div><div className="stage" style={{ background: 'var(--panel-bg)', borderStyle: 'solid' }}>{children}</div></div>
);

const FrameGAL_Atoms = () => (
  <div className="gallery-frame">
    <div className="ttl">GAL · Component gallery</div>
    <h3>Partners atoms</h3>
    <p className="lead">The Partners-specific building blocks: type pills, status badges, the partner logo tile, primary marker, and the contact card in each of its states.</p>

    <div className="gallery-row tight">
      <GBlock label="PartnerTypeBadge · 8 variants">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {Object.keys(PTYPES).map((t) => <PartnerTypeBadge key={t} type={t}/>)}
        </div>
      </GBlock>
    </div>
    <div className="gallery-row tight">
      <GBlock label="PartnerStatusBadge"><div style={{ display: 'flex', gap: 8 }}><PStatusBadge status="active"/><PStatusBadge status="archived"/></div></GBlock>
      <GBlock label="PartnerLogo · per type">
        <div style={{ display: 'flex', gap: 8 }}>
          {['agency','crew','security','press','hospitality','supplier'].map((t,i) => <PartnerLogo key={t} p={{ type: t, initials: ['NA','SG','BS','EP','GR','VS'][i] }}/>)}
        </div>
      </GBlock>
      <GBlock label="Primary marker / contacts count">
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <span className="ptn-primary-badge"><span className="ic"><PI.star/></span>Primary</span>
          <span className="ptn-count">4</span>
        </div>
      </GBlock>
    </div>
    <div className="gallery-row col">
      <GBlock label="ContactCard · Primary / Active / Archived">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
          <ContactCard c={byPartnerId('northstar').contacts[0]}/>
          <ContactCard c={byPartnerId('northstar').contacts[1]}/>
          <ContactCard c={byPartnerId('northstar').contacts[2]}/>
        </div>
      </GBlock>
    </div>
    <div className="gallery-row col">
      <GBlock label="PartnerRow · Default / Selected / Archived">
        <RowStage w="100%">
          <PartnersTableHead/>
          <PartnerRow p={byPartnerId('greenroom')}/>
          <PartnerRow p={byPartnerId('northstar')} selected/>
          <PartnerRow p={byPartnerId('voltline')}/>
        </RowStage>
      </GBlock>
    </div>
  </div>
);

Object.assign(window, {
  FormStage, Thumb, PMenu, MItem, IStateCard, RowStage,
  FrameF01_CreateType, FrameF02_CreateError, FrameF03_AddContact, FrameF04_EditContactError,
  StateShell, FrameS01_Empty, FrameS02_FilteredEmpty, FrameS03_Error, FrameS04_AccessLimited, FrameS05_Loading,
  PermFull, PermView, FramePM_Permissions, FrameIX_Interaction, GBlock, FrameGAL_Atoms,
});
