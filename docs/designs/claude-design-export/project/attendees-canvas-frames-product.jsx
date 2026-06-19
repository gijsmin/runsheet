// attendees-canvas-frames-product.jsx
// Sections 1–3: Cover/overview, Desktop product screens, Responsive screens.

// ───────── Section 1: Cover ─────────
const FrameCover = () => (
  <div className="att">
    <div className="cover" style={{ width: '100%', overflow: 'auto' }}>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--accent-soft-fg)', background: 'var(--accent-soft)', padding: '3px 10px', borderRadius: 999, fontWeight: 600, letterSpacing: '0.05em', marginBottom: 14 }}>ATTENDOOR · ATTENDEES · v26</div>
      <h2>Attendees floating workspace</h2>
      <p className="lead">One-panel list state, split workspace when an attendee is selected, mobile full-screen detail. A canvas-style design board built to translate directly into Storybook components.</p>

      <div className="summary">
        <b>Layout principle.</b> Desktop is two columns inside a calm, padded floating canvas: the event sidebar (fixed) and a content area that holds <b>one</b> panel when nothing is selected, or <b>two side-by-side floating panels</b> (queue + detail) when an attendee is open. There is no empty placeholder panel, no modal overlay, no drawer. On tablet the queue narrows and detail acts as the primary working surface; on mobile the list and detail are separate full-screen views with a back action.
      </div>

      <div className="diag-row">
        <div className="diag">
          <div className="lbl">STATE · LIST ONLY</div>
          <div className="ttl">Desktop · no attendee selected</div>
          <div className="stack">
            <div className="box sb">Sidebar</div>
            <div className="box list">List Panel</div>
          </div>
        </div>
        <div className="diag">
          <div className="lbl">STATE · SELECTED</div>
          <div className="ttl">Desktop · split workspace</div>
          <div className="stack">
            <div className="box sb">Sidebar</div>
            <div className="box q">Queue</div>
            <div className="box d">Detail Workspace</div>
          </div>
        </div>
        <div className="diag">
          <div className="lbl">RESPONSIVE</div>
          <div className="ttl">Mobile · full-screen detail</div>
          <div className="stack" style={{ justifyContent:'center' }}>
            <div className="box phone">List</div>
            <span className="arrow">→</span>
            <div className="box phone">Detail</div>
          </div>
        </div>
      </div>

      <div style={{ marginTop: 28, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        {[
          ['One panel, never empty', 'Show one wide list when nothing is selected — no fake placeholder right panel.'],
          ['Persistent workspace', 'Selected attendee opens beside the queue, not on top of it. Detail is a working surface.'],
          ['Operational vocabulary', 'Credentials, parking, meal vouchers, briefings, check-in — language stays event-ops.'],
          ['Status owns colour', 'Pending / Approved / Issued / Checked-in drive the entire colour system. No accent decoration.'],
        ].map(([t,d]) => (
          <div key={t} style={{ background:'#fff', border:'1px solid var(--border-2)', borderRadius: 10, padding: '14px 16px' }}>
            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>{t}</div>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{d}</div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

// ───────── A01: Desktop list only ─────────
const FrameA01_ListOnly = () => {
  const activeFilters = [
    { k: 'Status',  label: 'Pending review',   dot: 'pending' },
    { k: 'Item',    label: 'VIP credential',   dot: 'checked-in' },
    { k: 'Window',  label: 'This week' },
  ];
  return (
    <div className="att">
      <div className="shell" data-component="AppShell" data-variant="DesktopListOnly">
        <EventSidebar variant="ActiveAttendees"/>
        <div className="main">
          <FloatingPanel variant="FullWidthPanel">
            <PanelTopbar
              variant="DesktopListOnly"
              crumbs={[{ label: 'Mainstage Fest 2026' }, { label: 'Attendees' }, { label: 'Guests', active: true }]}
              count={10}
              right={<>
                <button className="icon-btn" title="Export"><I.download/></button>
                <button className="icon-btn" title="More"><I.more/></button>
                <button className="create-btn">New attendee <span className="kbd">N</span></button>
              </>}
            />
            <AttendeesToolbar variant="DesktopWithActiveFilters" activeFilters={activeFilters}/>
            <div className="panel-body">
              <div className="ag-list">
                {GROUPS.map(g => (
                  <AttendeeGroup key={g.key} group={g} collapsed={g.key === 'issued'}>
                    {g.ids.map(id => <AttendeeRow key={id} a={byId(id)}/>)}
                  </AttendeeGroup>
                ))}
              </div>
            </div>
          </FloatingPanel>
        </div>
      </div>
    </div>
  );
};

// ───────── A02: Desktop split workspace ─────────
const FrameA02_Split = () => {
  const selected = byId('AT-1248');
  return (
    <div className="att">
      <div className="shell split" data-component="AppShell" data-variant="DesktopSplitWorkspace">
        <EventSidebar variant="ActiveAttendees"/>
        <div className="main" style={{ display: 'grid', gridTemplateColumns: 'var(--queue-width) 1fr', gap: 14 }}>
          {/* Queue */}
          <FloatingPanel variant="QueuePanel">
            <PanelTopbar
              variant="DesktopQueue"
              crumbs={[{ label: 'Attendees' }, { label: 'Guests', active: true }]}
              count={10}
              right={<button className="icon-btn" title="More"><I.more/></button>}
            />
            <AttendeesToolbar variant="DesktopWithActiveFilters" activeFilters={[{ k: 'Status', label: 'Pending', dot: 'pending' }]}/>
            <div className="panel-body">
              <div className="ag-list">
                {GROUPS.map(g => (
                  <AttendeeGroup key={g.key} group={g} collapsed={g.key === 'issued' || g.key === 'checked-in'}>
                    {g.ids.map(id => {
                      const a = byId(id);
                      return <AttendeeRowQueue key={id} a={a} selected={id === 'AT-1248'}/>;
                    })}
                  </AttendeeGroup>
                ))}
              </div>
            </div>
          </FloatingPanel>

          {/* Detail */}
          <FloatingPanel variant="DetailPanel">
            <AttendeeDetailHeader a={selected} variant="DesktopPending" related/>
            <DetailTabs active="Overview" counts={{ items: 3, notes: 1, activity: 6 }}/>
            <div className="panel-body">
              <div className="dp-body">
                <QuickFields variant="CompleteData"/>
                <AssignedItemsSection variant="PendingItems"/>
                <div>
                  <div className="dp-sec-h">Related attendees<span className="grow"/></div>
                  <div className="aitems">
                    <div className="aitem">
                      <span className="ic"><I.user/></span>
                      <div className="info"><div className="nm">Marcus Brandt</div><div className="meta">Brother · Mainstage Crew · Logistics</div></div>
                      <StatusBadge status="pending"/>
                      <button className="more"><I.more/></button>
                    </div>
                  </div>
                </div>
                <div>
                  <div className="dp-sec-h">Recent activity<span className="grow"/><button className="a">View all</button></div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                    <div>· Jules R. added VIP credential <span style={{ color:'var(--text-muted)' }}>· 2h ago</span></div>
                    <div>· Jules R. assigned parking pass <span style={{ color:'var(--text-muted)' }}>· 2h ago</span></div>
                    <div>· Lina submitted access request <span style={{ color:'var(--text-muted)' }}>· Jun 14</span></div>
                  </div>
                </div>
              </div>
            </div>
            <DetailActionBar variant="PendingReviewDesktop"/>
          </FloatingPanel>
        </div>
      </div>
    </div>
  );
};

// Queue-row variant: compact, no metadata cluster (saves horizontal room)
const AttendeeRowQueue = ({ a, selected }) => (
  <div className={`ar ${selected ? 'selected' : ''}`} data-component="AttendeeRow" data-variant={selected ? 'Selected' : 'Default'}
    style={{ gridTemplateColumns: '22px 14px minmax(0,1fr) auto' }}>
    <span className="chk"/>
    <StatusIcon status={a.status}/>
    <div className="title">
      <Av name={a.name}/>
      <span className="nm">{a.name}</span>
      <span className="sec" style={{ display: 'block', maxWidth: 140 }}>· {a.sec.split('·')[0].trim()}</span>
    </div>
    <div className="ar-end">
      {a.items.slice(0,2).map(k => <Meta key={k} kind={k}/>)}
      <span className="date">{a.date}</span>
    </div>
  </div>
);

// ───────── A03: Desktop batch selection ─────────
const FrameA03_Batch = () => (
  <div className="att">
    <div className="shell" data-component="AppShell" data-variant="DesktopListOnly">
      <EventSidebar variant="ActiveAttendees"/>
      <div className="main">
        <FloatingPanel variant="FullWidthPanel">
          <PanelTopbar
            variant="DesktopListOnly"
            crumbs={[{ label: 'Attendees' }, { label: 'Guests', active: true }]}
            count={10}
            right={<button className="create-btn">New attendee <span className="kbd">N</span></button>}
          />
          {/* Batch action surface — replaces the chips row while rows are selected */}
          <div className="tbar" data-component="AttendeesToolbar" data-variant="DesktopBatch">
            <div className="tbar-row" style={{ background: 'rgba(94,106,210,0.06)', borderBottom: '1px solid rgba(94,106,210,0.18)' }}>
              <span className="chip" style={{ background: 'var(--accent-primary)', color: '#fff', borderColor: 'var(--accent-primary)', paddingLeft: 9 }}>
                <span className="chk on" style={{ width: 12, height: 12, background: 'rgba(255,255,255,0.25)', border:'1.5px solid rgba(255,255,255,0.6)', color: '#fff' }}><I.check/></span>
                <b style={{ marginLeft: 2 }}>4 selected</b>
              </span>
              <button className="tb-btn has-value">Clear</button>
              <div className="grow"/>
              <button className="tb-btn outlined"><I.check/> Approve</button>
              <button className="tb-btn outlined"><I.x/> Decline</button>
              <button className="tb-btn outlined"><I.cred/> Assign item</button>
              <button className="tb-btn outlined"><I.brief/> Send briefing</button>
              <button className="tb-btn outlined"><I.download/> Export</button>
              <button className="tb-btn outlined"><I.more/></button>
            </div>
          </div>
          <div className="panel-body">
            <div className="ag-list">
              <AttendeeGroup group={GROUPS[0]}>
                {GROUPS[0].ids.map((id, i) => <AttendeeRow key={id} a={byId(id)} checked={i < 3}/>)}
              </AttendeeGroup>
              <AttendeeGroup group={GROUPS[1]}>
                {GROUPS[1].ids.map((id, i) => <AttendeeRow key={id} a={byId(id)} checked={i === 0}/>)}
              </AttendeeGroup>
              <AttendeeGroup group={GROUPS[2]} collapsed/>
              <AttendeeGroup group={GROUPS[3]}>
                {GROUPS[3].ids.map(id => <AttendeeRow key={id} a={byId(id)}/>)}
              </AttendeeGroup>
            </div>
          </div>
        </FloatingPanel>
      </div>
    </div>
  </div>
);

// ───────── A04: Empty search ─────────
const FrameA04_EmptySearch = () => (
  <div className="att">
    <div className="shell" data-component="AppShell" data-variant="DesktopListOnly">
      <EventSidebar variant="ActiveAttendees"/>
      <div className="main">
        <FloatingPanel variant="FullWidthPanel">
          <PanelTopbar
            variant="DesktopListOnly"
            crumbs={[{ label: 'Attendees' }, { label: 'Guests', active: true }]}
            count={0}
            right={<button className="create-btn">New attendee <span className="kbd">N</span></button>}
          />
          <div className="tbar">
            <div className="tbar-row">
              <div className="tb-search" style={{ maxWidth: 520 }}>
                <span className="ic-l"><I.search/></span>
                <input className="focused" defaultValue="northwind sponsor 2025" readOnly/>
                <span className="ic-r"><span className="kbd">/</span></span>
              </div>
              <div className="tb-grp">
                <button className="tb-btn has-value outlined"><I.filter/>Filter<span className="v-count">2</span><span className="ch"><I.chev/></span></button>
                <button className="tb-btn"><I.sort/>Sort</button>
                <button className="tb-btn has-value"><I.group/>Group <span className="group-val">Status</span></button>
              </div>
              <div className="grow"/>
            </div>
            <div className="tbar-row row-chips">
              <div className="chips-row">
                <span className="chip"><i className="dot approved"/><span className="k">Status:</span>Approved<span className="x"><I.x/></span></span>
                <span className="chip"><span className="k">Window:</span>This week<span className="x"><I.x/></span></span>
                <span className="summary"><b>0</b> of <b>128</b> attendees</span>
                <button className="clear-all">Clear all</button>
              </div>
            </div>
          </div>
          <div className="panel-body" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40 }}>
            <div style={{ maxWidth: 480, width: '100%' }}>
              <EmptyState variant="NoAttendeesFound" actions={<>
                <button className="btn primary sm">Clear filters</button>
                <button className="btn sm ghost">Adjust search</button>
              </>}/>
            </div>
          </div>
        </FloatingPanel>
      </div>
    </div>
  </div>
);

// ───────── B01: Tablet list ─────────
const FrameB01_TabletList = () => (
  <div className="att">
    <div className="shell tablet" data-component="AppShell" data-variant="Tablet">
      <EventSidebar variant="Collapsed"/>
      <div className="main">
        <FloatingPanel variant="FullWidthPanel">
          <PanelTopbar
            variant="DesktopListOnly"
            crumbs={[{ label: 'Attendees' }, { label: 'Guests', active: true }]}
            count={10}
            right={<button className="create-btn">New <span className="kbd">N</span></button>}
          />
          <AttendeesToolbar variant="DesktopWithActiveFilters" activeFilters={[{ k: 'Status', label: 'Pending', dot: 'pending' }]}/>
          <div className="panel-body">
            <div className="ag-list">
              {GROUPS.map(g => (
                <AttendeeGroup key={g.key} group={g} collapsed={g.key === 'issued' || g.key === 'checked-in'}>
                  {g.ids.map(id => <AttendeeRow key={id} a={byId(id)}/>)}
                </AttendeeGroup>
              ))}
            </div>
          </div>
        </FloatingPanel>
      </div>
    </div>
  </div>
);

// ───────── B02: Tablet detail sheet (queue narrows, detail dominates) ─────────
const FrameB02_TabletDetail = () => {
  const a = byId('AT-1248');
  return (
    <div className="att">
      <div className="shell tablet" data-component="AppShell" data-variant="Tablet">
        <EventSidebar variant="Collapsed"/>
        <div className="main" style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 12 }}>
          <FloatingPanel variant="QueuePanel">
            <div className="ptop">
              <button className="icon-btn" title="Back"><I.back/></button>
              <span className="crumb active">Guests <span className="crumb-count">10</span></span>
              <div className="grow"/>
              <button className="icon-btn"><I.filter/></button>
            </div>
            <div className="panel-body">
              <div className="ag-list">
                {GROUPS.slice(0, 2).map(g => (
                  <AttendeeGroup key={g.key} group={g} collapsed={false}>
                    {g.ids.map(id => <AttendeeRowQueue key={id} a={byId(id)} selected={id === 'AT-1248'}/>)}
                  </AttendeeGroup>
                ))}
                <AttendeeGroup group={GROUPS[2]} collapsed/>
                <AttendeeGroup group={GROUPS[3]} collapsed/>
              </div>
            </div>
          </FloatingPanel>
          <FloatingPanel variant="DetailPanel">
            <AttendeeDetailHeader a={a} variant="DesktopPending" compact related/>
            <DetailTabs active="Overview" counts={{ items: 3, notes: 1, activity: 6 }}/>
            <div className="panel-body">
              <div className="dp-body">
                <QuickFields variant="CompleteData"/>
                <AssignedItemsSection variant="PendingItems"/>
              </div>
            </div>
            <DetailActionBar variant="PendingReviewDesktop"/>
          </FloatingPanel>
        </div>
      </div>
    </div>
  );
};

// ───────── B03: Mobile list ─────────
const MobileChrome = ({ title, meta, left, right, children, sheet }) => (
  <div className="att" style={{ background: 'var(--panel-bg)' }}>
    <div className="m-shell">
      <div className="m-status"><span>9:41</span><span>●●●●● 5G</span></div>
      <div className="m-topbar">
        {left}
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
          <span className="ttl">{title}</span>
          {meta && <span className="meta">{meta}</span>}
        </div>
        {right}
      </div>
      {children}
    </div>
    {sheet}
  </div>
);

const FrameB03_MobileList = () => (
  <MobileChrome
    title="Guests"
    meta="Mainstage Fest 2026"
    left={<button className="back"><I.back/></button>}
    right={<><button className="icon-btn"><I.search/></button><button className="icon-btn"><I.filter/></button></>}
  >
    <div className="m-search">
      <div className="tb-search" style={{ maxWidth: 'none' }}>
        <span className="ic-l"><I.search/></span>
        <input placeholder="Search guests" readOnly/>
      </div>
    </div>
    <div className="m-chiprow">
      <span className="chip" style={{ background:'var(--accent-soft)', color:'var(--accent-soft-fg)', borderColor:'rgba(94,106,210,0.2)' }}><i className="dot pending"/>Pending<span className="ct">3</span></span>
      <span className="chip"><i className="dot approved"/>Approved<span className="ct">2</span></span>
      <span className="chip"><i className="dot checked-in"/>Checked in<span className="ct">3</span></span>
      <span className="chip"><I.vip/> VIP</span>
      <span className="chip"><I.parking/> Parking</span>
      <span className="chip"><I.meal/> Meal</span>
    </div>
    <div className="m-scroll">
      <div className="ag-list" style={{ padding: '4px 0 12px' }}>
        <AttendeeGroup group={GROUPS[0]}>
          {GROUPS[0].ids.map(id => <AttendeeRow key={id} a={byId(id)} mobile/>)}
        </AttendeeGroup>
        <AttendeeGroup group={GROUPS[1]}>
          {GROUPS[1].ids.map(id => <AttendeeRow key={id} a={byId(id)} mobile/>)}
        </AttendeeGroup>
        <AttendeeGroup group={GROUPS[3]}>
          {GROUPS[3].ids.slice(0,2).map(id => <AttendeeRow key={id} a={byId(id)} mobile/>)}
        </AttendeeGroup>
      </div>
    </div>
    <nav className="m-bnav">
      <div className="item active"><I.users/><span>Attendees</span></div>
      <div className="item"><I.gate/><span>Check-in</span></div>
      <div className="item"><I.brief/><span>Briefings</span></div>
      <div className="item"><I.activity/><span>Activity</span></div>
      <div className="item"><I.gear/><span>More</span></div>
    </nav>
  </MobileChrome>
);

// ───────── B04: Mobile detail ─────────
const FrameB04_MobileDetail = () => {
  const a = byId('AT-1248');
  return (
    <MobileChrome
      title={a.name}
      meta={a.id}
      left={<button className="back"><I.back/></button>}
      right={<><button className="icon-btn"><I.brief/></button><button className="icon-btn"><I.more/></button></>}
    >
      <div className="m-detail" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        <AttendeeDetailHeader a={a} variant="MobilePending" compact related actions={false}/>
        <DetailTabs active="Overview" counts={{ items: 3, notes: 1 }}/>
        <div className="panel-body" style={{ background: '#fff' }}>
          <div className="dp-body">
            <QuickFields variant="MobileStacked"/>
            <AssignedItemsSection variant="MobileStacked"/>
          </div>
        </div>
        <DetailActionBar variant="PendingReviewMobileSticky"/>
      </div>
    </MobileChrome>
  );
};

// ───────── B05: Mobile filters open ─────────
const FrameB05_MobileFilters = () => (
  <MobileChrome
    title="Guests"
    meta="Filters"
    left={<button className="back"><I.back/></button>}
    right={<button className="icon-btn"><I.search/></button>}
    sheet={
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(15,15,30,0.32)', display: 'flex', alignItems: 'flex-end' }}>
        <div className="m-sheet" style={{ position: 'relative', width: '100%' }}>
          <div className="handle"/>
          <div className="head">
            <span className="ttl">Filters</span>
            <button className="clear-all">Clear</button>
          </div>
          <div className="body">
            <h5>Status</h5>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              <span className="chip" style={{ background:'var(--accent-soft)', color:'var(--accent-soft-fg)', borderColor:'rgba(94,106,210,0.2)' }}><i className="dot pending"/>Pending review<span className="ct">3</span></span>
              <span className="chip"><i className="dot approved"/>Approved<span className="ct">2</span></span>
              <span className="chip"><i className="dot issued"/>Issued<span className="ct">2</span></span>
              <span className="chip" style={{ background:'var(--accent-soft)', color:'var(--accent-soft-fg)', borderColor:'rgba(94,106,210,0.2)' }}><i className="dot checked-in"/>Checked in<span className="ct">3</span></span>
              <span className="chip"><i className="dot declined"/>Declined<span className="ct">1</span></span>
            </div>
            <h5>Items</h5>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              <span className="chip" style={{ background:'var(--accent-soft)', color:'var(--accent-soft-fg)', borderColor:'rgba(94,106,210,0.2)' }}><I.vip/>VIP credential<span className="ct">14</span></span>
              <span className="chip"><I.parking/>Parking pass<span className="ct">22</span></span>
              <span className="chip"><I.meal/>Meal voucher<span className="ct">38</span></span>
              <span className="chip"><I.cred/>Crew pass<span className="ct">74</span></span>
              <span className="chip"><I.pass/>Day pass<span className="ct">8</span></span>
            </div>
            <h5>Submitted by</h5>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              <span className="chip"><Av name="Jules R." size={14}/> Jules R.<span className="ct">52</span></span>
              <span className="chip"><Av name="D Park" size={14}/> D. Park<span className="ct">36</span></span>
              <span className="chip"><Av name="A Reyes" size={14}/> A. Reyes<span className="ct">22</span></span>
            </div>
            <h5>Window</h5>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              <span className="chip">All time</span>
              <span className="chip" style={{ background:'var(--accent-soft)', color:'var(--accent-soft-fg)', borderColor:'rgba(94,106,210,0.2)' }}>This week</span>
              <span className="chip">Today</span>
              <span className="chip">Custom…</span>
            </div>
          </div>
          <div className="foot">
            <button className="btn" style={{ flex: 1 }}>Reset</button>
            <button className="btn primary" style={{ flex: 2 }}>Apply (2)</button>
          </div>
        </div>
      </div>
    }
  >
    <div style={{ filter: 'blur(0.5px) brightness(0.96)', flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <div className="m-search">
        <div className="tb-search" style={{ maxWidth: 'none' }}>
          <span className="ic-l"><I.search/></span>
          <input placeholder="Search guests" readOnly/>
        </div>
      </div>
      <div className="m-chiprow">
        <span className="chip"><i className="dot pending"/>Pending</span>
        <span className="chip"><I.vip/> VIP</span>
      </div>
      <div className="m-scroll">
        <div className="ag-list" style={{ padding: '4px 0' }}>
          <AttendeeGroup group={GROUPS[0]}>
            {GROUPS[0].ids.slice(0,2).map(id => <AttendeeRow key={id} a={byId(id)} mobile/>)}
          </AttendeeGroup>
        </div>
      </div>
    </div>
  </MobileChrome>
);

Object.assign(window, {
  FrameCover,
  FrameA01_ListOnly, FrameA02_Split, FrameA03_Batch, FrameA04_EmptySearch,
  FrameB01_TabletList, FrameB02_TabletDetail,
  FrameB03_MobileList, FrameB04_MobileDetail, FrameB05_MobileFilters,
  AttendeeRowQueue,
});
