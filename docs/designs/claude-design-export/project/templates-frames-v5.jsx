// templates-frames-v4.jsx
// Attendoor — Event Templates · v4 product artboards.
// The focused 2-pane editor with the smart-insert, variable and smart-block
// systems, plus the contextual right pane. Overview / media / selector /
// overview-states are reused from templates-frames-v2.jsx in the HTML.

const Tpl4Shell = ({ children }) => (
  <div className="att" style={{ position:'relative' }}>
    <div className="shell tpl3">
      <TemplatesSidebar/>
      <div className="main">{children}</div>
    </div>
  </div>
);

// ════════ FOCUSED EDITOR — 2-pane, contextual pane ════════

// E01 · Editor only — properties closed, document owns the width
const Tpl4F_EditorClosed = () => {
  const t = byTplId('arrival');
  return (
    <Tpl4Shell>
      <Tpl4Editor t={t} save="saved" doc="briefing"
        toolbar={<Tpl4Toolbar block="Heading 1" type="briefing_page"/>}/>
    </Tpl4Shell>
  );
};

// E02 · Properties open — TEMPLATE settings (default pane mode), type locked
const Tpl4F_EditorTemplate = () => {
  const t = byTplId('arrival');
  return (
    <Tpl4Shell>
      <Tpl4Editor t={t} save="unsaved" doc="briefing" withCaret propsOpen propsMode="template" locked styleOpen
        toolbar={<Tpl4Toolbar block="Paragraph" active={['bold']} type="briefing_page" canRedo/>}/>
    </Tpl4Shell>
  );
};

// E03 · Smart block SELECTED → pane switches to BLOCK settings (attendee table)
const Tpl4F_EditorBlockAttendee = () => {
  const t = byTplId('arrival');
  return (
    <Tpl4Shell>
      <Tpl4Editor t={t} save="unsaved" doc="briefing" selectedBlock="att-table"
        propsOpen propsMode="block" blockId="att-table"
        toolbar={<Tpl4Toolbar block="Block" type="briefing_page"/>}/>
    </Tpl4Shell>
  );
};

// E04 · Order-portal editor, ORDER ITEMS block selected → block settings pane
const Tpl4F_EditorBlockOrder = () => {
  const t = byTplId('orderportal');
  return (
    <Tpl4Shell>
      <Tpl4Editor t={t} save="unsaved" doc="portal" type="order_portal" selectedBlock="ord-items"
        propsOpen propsMode="block" blockId="ord-items"
        toolbar={<Tpl4Toolbar block="Block" type="order_portal"/>}/>
    </Tpl4Shell>
  );
};

// E05 · Partner form block selected (order portal) → block settings pane
const Tpl4F_EditorBlockForm = () => {
  const t = byTplId('orderportal');
  return (
    <Tpl4Shell>
      <Tpl4Editor t={t} save="saved" doc="portal" type="order_portal" selectedBlock="partner-form"
        propsOpen propsMode="block" blockId="partner-form"
        toolbar={<Tpl4Toolbar block="Block" type="order_portal"/>}/>
    </Tpl4Shell>
  );
};

// ════════ SMART INSERT ════════

// I01 · Insert menu open — MVP-safe (basic content active, rest future)
const Tpl4F_InsertMVP = () => {
  const t = byTplId('arrival');
  return (
    <Tpl4Shell>
      <Tpl4Editor t={t} save="saved" doc="briefing"
        toolbar={<Tpl4Toolbar block="Paragraph" active={['insert']} type="briefing_page"/>}
        docOverlay={<TplInsertMenu type="briefing_page" mode="mvp" activeId="callout"/>}
        overlayPos={{ top:96, right:24 }}/>
    </Tpl4Shell>
  );
};

// I02 · Insert menu open — future-ready (all groups, order-portal filtered)
const Tpl4F_InsertFuture = () => {
  const t = byTplId('orderportal');
  return (
    <Tpl4Shell>
      <Tpl4Editor t={t} save="saved" doc="portal" type="order_portal"
        toolbar={<Tpl4Toolbar block="Paragraph" active={['insert']} type="order_portal"/>}
        docOverlay={<TplInsertMenu type="order_portal" mode="full" activeId="ord-items"/>}
        overlayPos={{ top:96, right:24 }}/>
    </Tpl4Shell>
  );
};

// I03 · Slash command inline in the document
const Tpl4F_Slash = () => {
  const t = byTplId('accred');
  return (
    <Tpl4Shell>
      <section className="tpl3-editor">
        <Tpl3EditorTopbar t={t} save="unsaved"/>
        <div className="tpl3-split">
          <div className="tpl3-doc-col" style={{ position:'relative' }}>
            <Tpl3IdHeader t={t} save="unsaved"/>
            <Tpl4Toolbar block="Paragraph" type="briefing_page"/>
            <div className="tpl-doc-scroll">
              <div className="tpl-doc tpl-doc-wide">
                <h1>Accreditation instructions</h1>
                <p>Collect your credential at the North Gate cabin. Bring photo ID that matches your accreditation name.</p>
                <div style={{ position:'relative' }}>
                  <p style={{ margin:0 }}><span className="tpl4-slash">/cont</span><span className="tpl-caret"/></p>
                  <div style={{ position:'absolute', top:'calc(100% + 6px)', left:0, zIndex:30 }} contentEditable={false}>
                    <TplInsertMenu type="briefing_page" mode="full" query="cont" activeId="contact" onlyGroups={['basic','event','attendee']}/>
                  </div>
                </div>
              </div>
            </div>
            <Tpl2SaveBar save="unsaved"/>
          </div>
        </div>
      </section>
    </Tpl4Shell>
  );
};

// I04 · Between-block + affordance shown inline
const Tpl4F_AddButton = () => {
  const t = byTplId('arrival');
  return (
    <Tpl4Shell>
      <Tpl4Editor t={t} save="unsaved" doc="briefing" showAdd
        toolbar={<Tpl4Toolbar block="Paragraph" type="briefing_page"/>}/>
    </Tpl4Shell>
  );
};

// ════════ VARIABLES ════════

// V01 · Variable picker — briefing (event/guestlist/attendee available)
const Tpl4F_VarBriefing = () => {
  const t = byTplId('arrival');
  return (
    <Tpl4Shell>
      <Tpl4Editor t={t} save="unsaved" doc="briefing"
        toolbar={<Tpl4Toolbar block="Paragraph" active={['var']} type="briefing_page"/>}
        docOverlay={<TplVarPicker type="briefing_page"/>}
        overlayPos={{ top:96, right:120 }}/>
    </Tpl4Shell>
  );
};

// V02 · Variable picker — order portal (event/partner/order; guestlist+attendee locked)
const Tpl4F_VarPortal = () => {
  const t = byTplId('orderportal');
  return (
    <Tpl4Shell>
      <Tpl4Editor t={t} save="unsaved" doc="portal" type="order_portal"
        toolbar={<Tpl4Toolbar block="Paragraph" active={['var']} type="order_portal"/>}
        docOverlay={<TplVarPicker type="order_portal"/>}
        overlayPos={{ top:96, right:120 }}/>
    </Tpl4Shell>
  );
};

// V03 · Variable token states (gallery)
const Tpl4F_VarTokens = () => (
  <div className="att">
    <div className="tpl2-spec">
      <div className="eyebrow">Variables · inline tokens</div>
      <h3>Variable token design</h3>
      <p className="lead">Tokens read like words, not raw handlebars. A small diamond carries the category colour. The technical key shows in the picker and on hover. Unavailable variables degrade to a dashed warning chip. Resolution is part of the later rendering layer — the editor only inserts and stores them.</p>

      <div className="tpl2-card">
        <h4>Categories</h4>
        <div style={{ display:'flex', gap:20, flexWrap:'wrap' }}>
          {[['event','Event name'],['guestlist','Guestlist name'],['attendee','First name'],['partner','Partner name'],['order','Order number']].map(([c,l]) => (
            <div key={c} style={{ display:'flex', flexDirection:'column', gap:8, alignItems:'flex-start' }}>
              <TplVarToken cat={c} label={l}/>
              <span style={{ fontFamily:'var(--font-mono)', fontSize:10.5, color:'var(--text-muted)' }}>{VAR_CATS[c].label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="tpl2-card">
        <h4>Token states</h4>
        <div className="tpl5-tokrow">
          <div className="tk"><TplVarToken cat="event" label="Event name"/></div>
          <div className="tx"><b>Valid &amp; available</b> — a compact inline token in its category colour. Resolves in this template type. Key <span className="key">event.name</span> shows on hover.</div>

          <div className="tk"><TplVarToken cat="order" label="Order deadline" selected/></div>
          <div className="tx"><b>Selected / editing</b> — focus ring while the caret is on the token or its details popover is open.</div>

          <div className="tk"><TplVarToken cat="guestlist" label="Guestlist name" state="future"/></div>
          <div className="tx"><b>Future / unresolved</b> — neutral future marker, not an error. The token is stored; resolution arrives with the rendering layer.</div>

          <div className="tk"><TplVarToken state="invalid" label="Order number"/></div>
          <div className="tx"><b>Invalid for this template type</b> — warning, not destructive. Order variables can’t resolve inside a briefing page.</div>

          <div className="tk"><TplVarToken state="missing" label="Attendee company"/></div>
          <div className="tx"><b>Missing context</b> — neutral grey: no source is connected yet for this variable.</div>

          <div className="tk"><TplVarToken state="unknown" label="legacy.field"/></div>
          <div className="tx"><b>Deleted / unknown</b> — the only severe state: a key no longer in the catalog, shown struck-through so it’s caught before save.</div>
        </div>
        <div className="tpl5-varhelp"><TII.eyeoff/><span>{TPL5_COPY.varStored}</span></div>
      </div>

      <div className="tpl2-card">
        <h4>In context</h4>
        <div style={{ fontSize:15, lineHeight:1.8, color:'#2C2C2E', maxWidth:620 }}>
          Hi {' '}<TplVarToken cat="attendee" label="First name"/>, your order {' '}<TplVarToken cat="order" label="Order number"/>{' '} for {' '}<TplVarToken cat="event" label="Event name"/>{' '} is ready. Track it any time at {' '}<TplVarToken cat="order" label="Order portal link"/>.
        </div>
      </div>
    </div>
  </div>
);

// ════════ SMART BLOCKS ════════

// B01 · Smart-block gallery — anatomy + every block type
const Tpl4F_BlockGallery = () => (
  <div className="att">
    <div className="tpl2-spec">
      <div className="eyebrow">Smart blocks · Tiptap nodes</div>
      <h3>Smart block system</h3>
      <p className="lead">Each smart block is a non-text node: a titled card with a context badge, a short explanation, a configure affordance, and a remove action. Selecting one swaps the right pane to its settings. Blocks are stored in the document now; the data they show resolves with the rendering layer.</p>

      <div style={{ display:'flex', flexDirection:'column', gap:18, maxWidth:680 }}>
        <div>
          <div style={{ fontFamily:'var(--font-mono)', fontSize:10.5, color:'var(--text-muted)', marginBottom:8 }}>ATTENDEE TABLE · CONTEXT: GUESTLIST · CONFIGURED</div>
          <TplBlock id="att-table"><TplAttendeeTableBody/></TplBlock>
        </div>
        <div>
          <div style={{ fontFamily:'var(--font-mono)', fontSize:10.5, color:'var(--text-muted)', marginBottom:8 }}>ATTENDEE TABLE · EMPTY / NEEDS CONFIG</div>
          <TplBlock id="att-table"><TplAttendeeTableBody empty/></TplBlock>
        </div>
        <div>
          <div style={{ fontFamily:'var(--font-mono)', fontSize:10.5, color:'var(--text-muted)', marginBottom:8 }}>ORDER ITEMS TABLE · CONTEXT: ORDER</div>
          <TplBlock id="ord-items"><TplOrderItemsBody/></TplBlock>
        </div>
        <div>
          <div style={{ fontFamily:'var(--font-mono)', fontSize:10.5, color:'var(--text-muted)', marginBottom:8 }}>PARTNER FORM · CONTEXT: ORDER</div>
          <TplBlock id="partner-form"><TplPartnerFormBody/></TplBlock>
        </div>
        <div>
          <div style={{ fontFamily:'var(--font-mono)', fontSize:10.5, color:'var(--text-muted)', marginBottom:8 }}>TEXT INPUT + FILE UPLOAD · FORM BLOCKS</div>
          <TplBlock id="text-input"><TplTextInputBody required/></TplBlock>
          <div style={{ height:14 }}/>
          <TplBlock id="file-upload"><TplFileUploadBody/></TplBlock>
        </div>
        <div>
          <div style={{ fontFamily:'var(--font-mono)', fontSize:10.5, color:'var(--text-muted)', marginBottom:8 }}>CALLOUT · SELECTED (ACCENT RING MATCHES PANE)</div>
          <TplBlock id="callout" selected><TplCalloutBody tone="warning"/></TplBlock>
        </div>
        <div>
          <div style={{ fontFamily:'var(--font-mono)', fontSize:10.5, color:'var(--text-muted)', marginBottom:8 }}>ORDER ITEMS · WARNING · WRONG TEMPLATE TYPE</div>
          <TplBlock id="ord-items" warn="This block needs Order context. Add it to an order portal or order email template — it won’t resolve in a briefing page.">
            <TplOrderItemsBody/>
          </TplBlock>
        </div>
      </div>
    </div>
  </div>
);

// ════════ CONTEXTUAL PANE — template vs block settings ════════
const Tpl4F_PaneSwitch = () => {
  const t = byTplId('arrival');
  const PaneCard = ({ label, children, blkC }) => (
    <div style={{ display:'flex', flexDirection:'column', gap:9 }}>
      <div style={{ fontFamily:'var(--font-mono)', fontSize:10.5, color:'var(--text-muted)' }}>{label}</div>
      <div style={{ position:'relative', height:620, width:384, borderRadius:12, overflow:'hidden', border:'1px solid var(--border-2)', boxShadow:'0 1px 2px rgba(20,20,30,0.05), 0 8px 24px -14px rgba(20,20,30,0.14)' }}>
        <div className="att" style={{ position:'absolute', inset:0, display:'block' }}>
          <div style={{ position:'absolute', inset:0, '--blk-c': blkC || 'var(--accent-primary)' }}>{children}</div>
        </div>
      </div>
    </div>
  );
  return (
    <div className="att">
      <div className="tpl2-spec">
        <div className="eyebrow">Right pane · contextual</div>
        <h3>The right pane is contextual, not a static form</h3>
        <p className="lead">With nothing selected, the pane shows <b>template settings</b> — properties, usage, style configuration, actions. Select a smart block and the same pane becomes <b>block settings</b>, with a breadcrumb back to template settings. That is what makes the 2-pane layout earn its place over a fixed properties sidebar.</p>
        <div style={{ display:'flex', gap:22, flexWrap:'wrap', alignItems:'flex-start' }}>
          <PaneCard label="DEFAULT · TEMPLATE SETTINGS">
            <Tpl3PropertiesPane t={t} locked/>
          </PaneCard>
          <PaneCard label="BLOCK SELECTED · ATTENDEE TABLE" blkC="var(--var-guestlist)">
            <TplBlockSettings id="att-table"/>
          </PaneCard>
          <PaneCard label="BLOCK SELECTED · ORDER ITEMS" blkC="var(--var-order)">
            <TplBlockSettings id="ord-items"/>
          </PaneCard>
          <PaneCard label="BLOCK SELECTED · TEXT INPUT" blkC="var(--var-attendee)">
            <TplBlockSettings id="text-input"/>
          </PaneCard>
          <PaneCard label="BLOCK SELECTED · FILE UPLOAD" blkC="var(--var-attendee)">
            <TplBlockSettings id="file-upload"/>
          </PaneCard>
          <PaneCard label="BLOCK SELECTED · CALLOUT" blkC="var(--var-event)">
            <TplBlockSettings id="callout"/>
          </PaneCard>
        </div>
      </div>
    </div>
  );
};

// ════════ MOBILE — insert sheet + block-settings sheet ════════
const Tpl4MobileEditorFrame = ({ t, sheet, type = 'briefing_page' }) => {
  const ty = TPL_TYPES[t.type];
  return (
    <div className="att" style={{ position:'relative' }}>
      <div className="m-shell" style={{ position:'relative' }}>
        <Tpl3MobileStatus/>
        <div className="m-topbar">
          <button className="back"><II.back/></button>
          <span className="ttl" style={{ fontSize:13.5, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{t.name}</span>
          <button className="tpl3-m-propbtn"><II.sb_settings/>Properties</button>
        </div>
        <div className="tpl3-m-idhead" style={{ '--tpl-c': ty.c }}>
          <span className="tpl-ico">{React.createElement(TII[ty.glyph])}</span>
          <div className="meta">
            <div className="nm">{t.name}</div>
            <div className="state-strip"><TplTypeBadge type={t.type}/><span className="dot">·</span><span className="tpl-savedot unsaved"><i className="d"/>Unsaved changes</span></div>
          </div>
        </div>
        <div className="tpl3-m-toolbar">
          <button className="tpl-block-select"><span>Paragraph</span><span className="ch"><II.chev/></span></button>
          <span className="tpl-tb-divider"/>
          <button className="tpl-tb-btn"><TII.bold/></button>
          <button className="tpl-tb-btn"><TII.italic/></button>
          <span className="tpl-tb-divider"/>
          <button className="tpl-tb-btn"><TII.bullet/></button>
          <button className="tpl-tb-btn"><TII.link/></button>
          <button className="tpl4-insert-btn" style={{ flex:'0 0 auto', height:34 }}><TII4.insert/>Insert</button>
        </div>
        <div className="tpl3-m-doc">
          <div className="tpl-doc">
            <h1>Arrival &amp; access</h1>
            <p>Welcome to <TplVarToken cat="event" label="Event name"/>. This briefing covers everything <TplVarToken cat="guestlist" label="Guestlist name"/> need on site.</p>
            <TplBlock id="att-table"><TplAttendeeTableBody/></TplBlock>
          </div>
        </div>
        <div className="m-actbar-sticky">
          <button className="btn ghost">Cancel</button>
          <button className="btn primary" style={{ flex:2 }}>Save changes</button>
        </div>
        {sheet}
      </div>
    </div>
  );
};

const Tpl4F_MobileInsert = () => <Tpl4MobileEditorFrame t={byTplId('arrival')} sheet={<Tpl4MobileInsertSheet type="briefing_page"/>}/>;
const Tpl4F_MobileBlock = () => <Tpl4MobileEditorFrame t={byTplId('arrival')} sheet={<Tpl4MobileBlockSheet id="att-table"/>}/>;

Object.assign(window, {
  Tpl4Shell,
  Tpl4F_EditorClosed, Tpl4F_EditorTemplate, Tpl4F_EditorBlockAttendee, Tpl4F_EditorBlockOrder, Tpl4F_EditorBlockForm,
  Tpl4F_InsertMVP, Tpl4F_InsertFuture, Tpl4F_Slash, Tpl4F_AddButton,
  Tpl4F_VarBriefing, Tpl4F_VarPortal, Tpl4F_VarTokens,
  Tpl4F_BlockGallery, Tpl4F_PaneSwitch,
  Tpl4MobileEditorFrame, Tpl4F_MobileInsert, Tpl4F_MobileBlock,
});
