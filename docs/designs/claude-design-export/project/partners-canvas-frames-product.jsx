// partners-canvas-frames-product.jsx
// Product frames — the actual designed Partners screens, desktop 1440×900.
// Uses .shell.ptn with data-mode list | detail | create.

// Shared main pane (full-width Partners collection)
const PartnersMainPane = ({ selected, tab = 'active', search, typeVal, count, counts, partners, canCreate = true, createDisabled, rowActLocked, variant, mobileTrigger }) => (
  <section className="panel" data-component="PartnersView" data-variant={variant || 'ListOnly'}>
    <PartnersTopbar count={count} canCreate={canCreate} createDisabled={createDisabled} mobileTrigger={mobileTrigger}/>
    <PartnersToolbar tab={tab} search={search} typeVal={typeVal} count={count} counts={counts}/>
    <div className="mbr-tablewrap">
      <PartnersTable partners={partners} selected={selected} rowActLocked={rowActLocked}/>
    </div>
  </section>
);

// ───────── P01 · Partners list (Active, default) ─────────
const FrameP01_List = () => {
  const list = partnersByStatus('active');
  return (
    <div className="att">
      <div className="shell ptn" data-mode="list">
        <WorkspaceSidebar/>
        <div className="main">
          <PartnersMainPane variant="ListOnly" tab="active" count={list.length} partners={list}/>
        </div>
      </div>
    </div>
  );
};

// ───────── P02 · Partner detail · Details tab ─────────
const FrameP02_Details = () => {
  const sel = byPartnerId('northstar');
  const list = partnersByStatus('active');
  return (
    <div className="att">
      <div className="shell ptn" data-mode="detail">
        <WorkspaceSidebar/>
        <div className="main">
          <PartnersMainPane variant="PartnerSelected" tab="active" count={list.length} partners={list} selected="northstar"/>
          <PartnerDetailPanel p={sel} tab="details"/>
        </div>
      </div>
    </div>
  );
};

// ───────── P03 · Partner detail · Contacts tab ─────────
const FrameP03_Contacts = () => {
  const sel = byPartnerId('northstar');
  const list = partnersByStatus('active');
  return (
    <div className="att">
      <div className="shell ptn" data-mode="detail">
        <WorkspaceSidebar/>
        <div className="main">
          <PartnersMainPane variant="PartnerSelected" tab="active" count={list.length} partners={list} selected="northstar"/>
          <PartnerDetailPanel p={sel} tab="contacts"/>
        </div>
      </div>
    </div>
  );
};

// ───────── P04 · Partner detail · Activity tab ─────────
const FrameP04_Activity = () => {
  const sel = byPartnerId('northstar');
  const list = partnersByStatus('active');
  return (
    <div className="att">
      <div className="shell ptn" data-mode="detail">
        <WorkspaceSidebar/>
        <div className="main">
          <PartnersMainPane variant="PartnerSelected" tab="active" count={list.length} partners={list} selected="northstar"/>
          <PartnerDetailPanel p={sel} tab="activity"/>
        </div>
      </div>
    </div>
  );
};

// ───────── P05 · Create partner ─────────
const FrameP05_Create = () => {
  const list = partnersByStatus('active');
  return (
    <div className="att">
      <div className="shell ptn" data-mode="create">
        <WorkspaceSidebar/>
        <div className="main">
          <PartnersMainPane variant="CreatePartner" tab="active" count={list.length} partners={list}/>
          <PartnerFormPanel mode="create" variant="Dirty"
            p={{ name: 'BrightLine Security', type: 'security', website: 'https://brightline-sec.com', domain: 'brightline-sec.com', phone: '', notes: '' }}/>
        </div>
      </div>
    </div>
  );
};

// ───────── P06 · Edit partner ─────────
const FrameP06_Edit = () => {
  const sel = byPartnerId('greenroom');
  const list = partnersByStatus('active');
  return (
    <div className="att">
      <div className="shell ptn" data-mode="create">
        <WorkspaceSidebar/>
        <div className="main">
          <PartnersMainPane variant="EditPartner" tab="active" count={list.length} partners={list} selected="greenroom"/>
          <PartnerFormPanel mode="edit" variant="Dirty" p={sel}/>
        </div>
      </div>
    </div>
  );
};

// ───────── P07 · Archived filter + archived partner detail (restore) ─────────
const FrameP07_Archived = () => {
  const sel = byPartnerId('voltline');
  const list = partnersByStatus('archived');
  return (
    <div className="att">
      <div className="shell ptn" data-mode="detail">
        <WorkspaceSidebar/>
        <div className="main">
          <PartnersMainPane variant="ArchivedTab" tab="archived" count={list.length} partners={list} selected="voltline"/>
          <PartnerDetailPanel p={sel} tab="details"/>
        </div>
      </div>
    </div>
  );
};

// ───────── P08 · Partner with contacts but NO primary (Contacts tab) ─────────
const FrameP08_NoPrimary = () => {
  const sel = byPartnerId('echopress');
  const list = partnersByStatus('active');
  return (
    <div className="att">
      <div className="shell ptn" data-mode="detail">
        <WorkspaceSidebar/>
        <div className="main">
          <PartnersMainPane variant="PartnerSelected" tab="active" count={list.length} partners={list} selected="echopress"/>
          <PartnerDetailPanel p={sel} tab="contacts"/>
        </div>
      </div>
    </div>
  );
};

Object.assign(window, {
  PartnersMainPane,
  FrameP01_List, FrameP02_Details, FrameP03_Contacts, FrameP04_Activity,
  FrameP05_Create, FrameP06_Edit, FrameP07_Archived, FrameP08_NoPrimary,
});
