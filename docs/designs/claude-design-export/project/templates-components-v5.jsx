// templates-components-v4.jsx
// Attendoor — Event Templates · v4 "smart content editor".
// The NEW systems layered on top of the v3 adaptive 2-pane editor:
//   · TplInsertMenu     — smart insert / slash popover (MVP-now vs future)
//   · TplAddButton      — between-block + affordance
//   · TplVarPicker      — context-aware variable picker
//   · TplBlock + bodies — smart-block node cards in the document
//   · TplBlockSettings  — the CONTEXTUAL right pane (block settings)
// Reuses catalogs from templates-catalog-v4.jsx and primitives from
// templates-components.jsx (TII / II / TPL_TYPES / badges).

// ════════════════════════════════════════════════════════════
//  SMART INSERT / SLASH MENU
// ════════════════════════════════════════════════════════════
// mvpOnly: basic content + media active; every future/render group disabled + labelled.
// full:    all groups active (future-ready demonstration), wrong-context items → Not available.
const TplInsertMenu = ({ type = 'briefing_page', mode = 'full', query = '', activeId, onlyGroups }) => {
  const ty = TPL_TYPES[type];
  const groups = onlyGroups ? INSERT_GROUPS.filter(g => onlyGroups.includes(g.id)) : INSERT_GROUPS;
  const nowGroups = ['basic', 'media'];
  return (
    <div className="tpl4-insert" data-component="TemplateInsertMenu" data-variant={mode === 'mvp' ? 'MVPSafe' : 'FutureReady'}>
      <div className="ins-search">
        <II.search/>
        <input value={query} placeholder="Search blocks, variables…" readOnly/>
        <span className="esc">esc</span>
      </div>
      <div className="ins-scroll">
        {groups.map(g => {
          // In MVP mode only basic content + media are enabled.
          const groupActive = mode === 'mvp' ? nowGroups.includes(g.id) : true;
          const headKind = nowGroups.includes(g.id) ? 'now' : (g.isVars ? 'future' : (mode === 'mvp' ? 'future' : 'render'));
          return (
            <div key={g.id} className="ins-group">
              <div className="ins-ghead">
                <span className="gt">{g.label}</span>
                <span className="gcount">{g.items.length}</span>
                <span className="grow"/>
                <TplAvailBadge kind={headKind} full/>
              </div>
              {g.items.map(it => {
                const ctxOk = !it.ctx || it.ctx.includes(type);
                const blocked = !groupActive || !ctxOk;
                const rowKind = !ctxOk ? 'na' : (it.avail || 'now');
                const showKbd = it.kbd && groupActive && ctxOk && rowKind === 'now';
                return (
                  <div key={it.id} className={`ins-item ${activeId === it.id ? 'on' : ''} ${blocked ? 'disabled' : ''}`}>
                    <span className={`ins-ico ${g.tone || ''}`}>{React.createElement(TII4[it.ic] || TII4.para)}</span>
                    <div className="ins-body">
                      <div className="ins-name">{it.name}</div>
                      <div className="ins-desc">{it.desc}</div>
                    </div>
                    {showKbd
                      ? <span className="ins-kbd">{it.kbd}</span>
                      : (rowKind !== 'now' && <span className="ins-avail"><TplAvailBadge kind={rowKind}/></span>)}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      <div className="ins-foot">
        <span className="ins-typechip" style={{ background:'color-mix(in oklab,'+ty.c+' 12%, #fff)', color:ty.c, border:'1px solid color-mix(in oklab,'+ty.c+' 24%, transparent)' }}>
          {React.createElement(TII[ty.glyph])}{ty.label}
        </span>
        <span className="note">{mode === 'mvp' ? TPL5_COPY.insertMvpNote : TPL5_COPY.insertFutureNote}</span>
      </div>
    </div>
  );
};

// between-block add affordance
const TplAddButton = ({ label = 'Add block' }) => (
  <div className="tpl4-addrow" contentEditable={false}>
    <span className="line"/>
    <button className="tpl4-addbtn"><TII4.plus/>{label}</button>
  </div>
);

// ════════════════════════════════════════════════════════════
//  VARIABLE PICKER (context-aware)
// ════════════════════════════════════════════════════════════
const TplVarPicker = ({ type = 'briefing_page', query = '' }) => {
  const cats = varCatsForType(type);
  const ctxNote = {
    briefing_page: 'Briefing pages can use event, guestlist, and attendee variables. Partner and order variables resolve only in order templates.',
    order_portal:  'Order portals can use event, partner, and order variables. Guestlist and attendee variables resolve only in briefing pages.',
    order_email:   'Order emails can use event, partner, and order variables — including the order portal link.',
  }[type];
  return (
    <div className="tpl4-varpick" data-component="TemplateVariablePicker">
      <div className="vp-search"><II.search/><input value={query} placeholder="Search variables…" readOnly/></div>
      <div className="vp-context"><II.info/><span>{ctxNote}</span></div>
      <div className="vp-scroll">
        {cats.map(({ cat, ok }) => {
          const c = VAR_CATS[cat];
          return (
            <div key={cat} className={`vp-group ${ok ? '' : 'locked'}`}>
              <div className="vp-ghead">
                <span className="gdot" style={{ background:c.color, opacity: ok ? 1 : 0.4 }}/>
                <span className="gt">{c.label}</span>
                <span className="grow"/>
                {!ok && <span className="tpl4-avail future" style={{ height:16, fontSize:9 }}>Not for this type</span>}
              </div>
              {VARIABLES[cat].map(v => (
                <div key={v.key} className={`vp-item ${ok ? '' : 'disabled'}`}>
                  <i className="gdot" style={{ width:6, height:6, borderRadius:2, transform:'rotate(45deg)', background:c.color, flex:'0 0 6px', opacity: ok ? 1 : 0.4 }}/>
                  <span className="vp-name">{v.label}</span>
                  <span className="vp-key">{`{{${v.key}}}`}</span>
                </div>
              ))}
            </div>
          );
        })}
      </div>
      <div className="vp-foot"><TII.eyeoff/><span>{TPL5_COPY.varStored}</span></div>
    </div>
  );
};

// ════════════════════════════════════════════════════════════
//  SMART BLOCK NODES (in the document)
// ════════════════════════════════════════════════════════════
const TplBlock = ({ id, selected, warn, configurable = true, children }) => {
  const b = BLOCKS[id];
  return (
    <div className={`tpl4-block ${selected ? 'selected' : ''} ${warn ? 'warn' : ''}`} style={{ '--blk-c': b.c }}
      contentEditable={false} data-component="TemplateSmartBlock" data-variant={id} data-avail={b.avail || 'now'}
      data-state={selected ? 'Selected' : warn ? 'Warning' : 'Default'}>
      <div className="blk-head">
        <span className="blk-ico">{React.createElement(TII4[b.ic])}</span>
        <div className="blk-meta">
          <div className="blk-title">{b.title}<span className="tpl4-ctx">{contextIcon(b.ctxCls)}{b.ctx}</span><span className="blk-avail"><TplAvailBadge kind={b.avail || 'now'} full/></span></div>
          <div className="blk-desc">{b.desc}</div>
        </div>
        <div className="blk-actions">
          {configurable && <button className="blk-cfgbtn"><TII4.cog/>Configure</button>}
          <button className="blk-rm" aria-label="Remove block"><II.x/></button>
        </div>
      </div>
      <div className="blk-body">{children}</div>
      {warn && <div className="tpl4-blk-warn"><TII.alert/><span>{warn}</span></div>}
    </div>
  );
};

const contextIcon = (cls) => {
  if (cls === 'guestlist') return <TII.users/>;
  if (cls === 'order') return <TII4.cart/>;
  if (cls === 'event') return <TII4.info/>;
  return <TII4.form/>;
};

// ── block bodies ──
const TplAttendeeTableBody = ({ empty }) => {
  if (empty) {
    return (
      <div className="tpl4-blk-empty">
        <span>No columns selected yet.</span>
        <button className="btn xs"><TII4.cog/>Select columns</button>
      </div>
    );
  }
  return (
    <div className="tpl4-blk-table">
      <div className="r h" style={{ gridTemplateColumns:'1.4fr 1.6fr 0.9fr' }}><span className="c">Name</span><span className="c">Email</span><span className="c">Status</span></div>
      <div className="r" style={{ gridTemplateColumns:'1.4fr 1.6fr 0.9fr' }}><span className="c">Lena Hart</span><span className="c">lena@crew.example</span><span className="c" style={{ color:'var(--success)' }}>Accredited</span></div>
      <div className="r" style={{ gridTemplateColumns:'1.4fr 1.6fr 0.9fr' }}><span className="c">Theo Adler</span><span className="c">theo@crew.example</span><span className="c" style={{ color:'var(--warn)' }}>Pending</span></div>
      <div className="r ph" style={{ gridTemplateColumns:'1fr' }}><span className="c">+ 94 more attendees resolve at render time</span></div>
    </div>
  );
};

const TplOrderItemsBody = () => (
  <div className="tpl4-blk-table">
    <div className="r h" style={{ gridTemplateColumns:'2fr 0.7fr 0.9fr' }}><span className="c">Item</span><span className="c num">Qty</span><span className="c num">Total</span></div>
    <div className="r" style={{ gridTemplateColumns:'2fr 0.7fr 0.9fr' }}><span className="c">Crew wristband</span><span className="c num">96</span><span className="c num">£0.00</span></div>
    <div className="r" style={{ gridTemplateColumns:'2fr 0.7fr 0.9fr' }}><span className="c">Production parking</span><span className="c num">12</span><span className="c num">£240.00</span></div>
    <div className="r" style={{ gridTemplateColumns:'2fr 0.7fr 0.9fr', background:'var(--panel-bg-2)', fontWeight:600 }}><span className="c">Order total</span><span className="c num"></span><span className="c num">£240.00</span></div>
  </div>
);

const TplPartnerFormBody = () => (
  <div>
    <div className="tpl4-blk-field"><span className="fl">Contact name <span className="req">*</span></span><div className="fctrl">Full name…</div></div>
    <div className="tpl4-blk-field"><span className="fl">Email <span className="req">*</span></span><div className="fctrl">name@company.example</div></div>
    <div className="tpl4-blk-field"><span className="fl">Phone</span><div className="fctrl">Phone number…</div></div>
    <div className="tpl4-blk-field"><span className="fl">Company</span><div className="fctrl">Company name…</div></div>
    <div className="tpl4-blk-field"><span className="fl">Notes</span><div className="fctrl area">Anything we should know…</div></div>
  </div>
);

const TplTextInputBody = ({ label = 'On-site contact', required }) => (
  <div className="tpl4-blk-field">
    <span className="fl">{label} {required && <span className="req">*</span>}</span>
    <div className="fctrl">Type your answer…</div>
    <span className="fh">Maps to field key <span className="tpl-mono">onsite_contact</span></span>
  </div>
);

const TplFileUploadBody = () => (
  <div className="tpl4-blk-field">
    <span className="fl">Public liability insurance <span className="req">*</span></span>
    <div className="fctrl upload"><TII4.upload/>Drag a file here or browse</div>
    <span className="fh">Accepted: PDF, JPG, PNG · max 10 MB</span>
  </div>
);

const TplCalloutBody = ({ tone = 'warning', children }) => (
  <div className={`tpl4-callout ${tone}`}>
    {tone === 'warning' ? <TII.alert/> : tone === 'success' ? <II.ok/> : tone === 'error' ? <II.err/> : <II.info/>}
    <span>{children || <><span className="ct">Bring photo ID.</span> Accreditation cannot release a credential without ID matching your name.</>}</span>
  </div>
);

// ════════════════════════════════════════════════════════════
//  CONTEXTUAL RIGHT PANE — SELECTED BLOCK SETTINGS
// ════════════════════════════════════════════════════════════
// Replaces the template-properties pane when a smart block is selected.
// Breadcrumb: Template settings ‹ back | <block name>.
const TplBlockSettings = ({ id = 'att-table', variant }) => {
  const b = BLOCKS[id];
  const isNow = (b.avail || 'now') === 'now';
  return (
    <aside className="tpl3-props" data-component="SelectedBlockPropertiesPanel" data-variant={id} style={{ '--blk-c': b.c }}>
      <div className="tpl4-bprops-head">
        <span className="bc">
          <button className="back"><II.back/>Template settings</button>
          <span className="sep"><II.caret/></span>
          <span className="cur">{b.title}</span>
        </span>
        <button className="close" aria-label="Close"><II.x/></button>
      </div>
      <div className="tpl3-props-body">
        <div className="tpl4-bprops-id">
          <span className="ico">{React.createElement(TII4[b.ic])}</span>
          <div className="m">
            <div className="t" style={{ display:'flex', alignItems:'center', gap:8 }}>{b.title}<TplAvailBadge kind={b.avail || 'now'} full/></div>
            <div className="d">{b.desc}</div>
          </div>
        </div>
        {React.createElement(BLOCK_SETTINGS[id] || (() => null))}
        <div className="tpl2-dsec">
          <div className={`tpl5-availbar ${isNow ? 'now' : 'render'}`}>
            {isNow ? <II.check/> : <TII4.render/>}
            <span>{isNow ? TPL5_COPY.blockNow : TPL5_COPY.blockRender}</span>
          </div>
          <div style={{ marginTop:12 }}>
            <button className="btn sm block" style={{ color:'var(--danger)', borderColor:'rgba(200,54,45,0.28)' }}><II.x/>Remove block</button>
          </div>
        </div>
      </div>
    </aside>
  );
};

// per-block config bodies for the pane
const BLOCK_SETTINGS = {
  'att-table': () => (
    <>
      <div className="tpl2-dsec">
        <div className="sh">Source</div>
        <div className="tpl4-mapkey"><span className="k">guestlist</span><span className="grow"/>Attendees on this guestlist</div>
        <div className="fhelp" style={{ marginTop:8, fontSize:11, color:'var(--text-muted)' }}>Rows are filled from the guestlist that selects this briefing.</div>
      </div>
      <div className="tpl2-dsec">
        <div className="sh">Columns</div>
        <div className="tpl4-cols">
          {[['Name','attendee.fullName',true],['Email','attendee.email',true],['Company','attendee.company',false],['Status','attendee.accreditationStatus',true],['Assigned items','attendee.assignedItems',false]].map(([n,k,on]) => (
            <div key={k} className={`tpl4-col ${on ? 'on' : ''}`}><span className="ck"><II.check/></span><span className="nm">{n}</span><span className="src">{k}</span><span className="grip"><TII4.grip/></span></div>
          ))}
        </div>
      </div>
    </>
  ),
  'ord-items': () => (
    <>
      <div className="tpl2-dsec">
        <div className="sh">Columns</div>
        <div className="tpl4-cols">
          {[['Item','item.name',true],['Quantity','item.qty',true],['Unit price','item.unitPrice',false],['Line total','item.lineTotal',true]].map(([n,k,on]) => (
            <div key={k} className={`tpl4-col ${on ? 'on' : ''}`}><span className="ck"><II.check/></span><span className="nm">{n}</span><span className="src">{k}</span><span className="grip"><TII4.grip/></span></div>
          ))}
        </div>
      </div>
      <div className="tpl2-dsec">
        <div className="sh">Options</div>
        <div className="tpl4-switch-row"><div className="sl"><div className="t">Group by category</div><div className="h">Cluster items under their category heading.</div></div><span className="tpl4-switch"/></div>
        <div className="tpl4-switch-row"><div className="sl"><div className="t">Show order total</div><div className="h">Append a totals row at the bottom.</div></div><span className="tpl4-switch on"/></div>
      </div>
    </>
  ),
  'partner-form': () => (
    <>
      <div className="tpl2-dsec">
        <div className="sh">Fields</div>
        <div className="tpl4-cols">
          {[['Contact name',true],['Email',true],['Phone',false],['Company',false],['Notes',false]].map(([n,on]) => (
            <div key={n} className={`tpl4-col ${on ? 'on' : ''}`}><span className="ck"><II.check/></span><span className="nm">{n}</span><span className="grip"><TII4.grip/></span></div>
          ))}
        </div>
        <button className="btn xs" style={{ marginTop:9 }}><TII4.plus/>Add custom question</button>
      </div>
      <div className="tpl2-dsec">
        <div className="sh">Submission</div>
        <div className="tpl4-switch-row"><div className="sl"><div className="t">Required to submit order</div><div className="h">Partner can't submit until this form is complete.</div></div><span className="tpl4-switch on"/></div>
      </div>
    </>
  ),
  'text-input': () => (
    <>
      <div className="tpl2-dsec">
        <div className="sh">Field</div>
        <div className="tpl2-field"><span className="flab">Label <span className="req">*</span></span><input className="tpl2-iinput" defaultValue="On-site contact" readOnly/></div>
        <div className="tpl2-field"><span className="flab">Placeholder</span><input className="tpl2-iinput" defaultValue="Type your answer…" readOnly/></div>
        <div className="tpl2-field"><span className="flab">Help text</span><input className="tpl2-iinput" defaultValue="Who we call on the day." readOnly/></div>
      </div>
      <div className="tpl2-dsec">
        <div className="sh">Behaviour</div>
        <div className="tpl4-switch-row"><div className="sl"><div className="t">Required</div></div><span className="tpl4-switch on"/></div>
        <div className="tpl2-field" style={{ marginTop:10 }}><span className="flab">Maps to field key</span><div className="tpl4-mapkey"><span className="k">field_key</span><span className="grow"/>onsite_contact</div><span className="fhelp" style={{ fontSize:11, color:'var(--text-muted)' }}>Stable key used when the response is later collected.</span></div>
      </div>
    </>
  ),
  'file-upload': () => (
    <>
      <div className="tpl2-dsec">
        <div className="sh">Request</div>
        <div className="tpl2-field"><span className="flab">Label <span className="req">*</span></span><input className="tpl2-iinput" defaultValue="Public liability insurance" readOnly/></div>
        <div className="tpl2-field"><span className="flab">Help text</span><input className="tpl2-iinput" defaultValue="Valid certificate, dated within 12 months." readOnly/></div>
      </div>
      <div className="tpl2-dsec">
        <div className="sh">Accepted files</div>
        <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
          {['PDF','JPG','PNG'].map(t => <span key={t} className="tpl4-avail now mono" style={{ background:'var(--panel-bg-3)', color:'var(--text-secondary)', border:'1px solid var(--border-2)' }}>{t}</span>)}
          <button className="btn xs"><TII4.plus/>Type</button>
        </div>
        <div className="tpl4-switch-row" style={{ marginTop:6 }}><div className="sl"><div className="t">Required</div></div><span className="tpl4-switch on"/></div>
      </div>
    </>
  ),
  'callout': () => (
    <>
      <div className="tpl2-dsec">
        <div className="sh">Tone</div>
        <div className="tpl4-tones">
          {[['info','Info'],['warning','Warning'],['success','Success'],['error','Error']].map(([t,l]) => (
            <div key={t} className={`tpl4-tone ${t === 'warning' ? 'on' : ''}`}><span className={`sw ${t}`}/>{l}</div>
          ))}
        </div>
      </div>
      <div className="tpl2-dsec">
        <div className="sh">Content</div>
        <div className="tpl2-field"><textarea className="tpl2-itextarea" defaultValue="Bring photo ID. Accreditation cannot release a credential without ID matching your name." readOnly/></div>
      </div>
    </>
  ),
};

Object.assign(window, {
  TplInsertMenu, TplAddButton, TplVarPicker,
  TplBlock, contextIcon, BLOCK_SETTINGS, TplBlockSettings,
  TplAttendeeTableBody, TplOrderItemsBody, TplPartnerFormBody,
  TplTextInputBody, TplFileUploadBody, TplCalloutBody,
});
