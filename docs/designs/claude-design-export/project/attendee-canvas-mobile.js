/* attendee-canvas-mobile.js — 6 mobile artboards (390px) */
window.ARTBOARDS = window.ARTBOARDS || [];
(function(){
  const SEC = { section:'mobile', sectionTitle:'Mobile · 390-wide detail pane',
    sectionSub:'Native mobile views — not a shrunken table. Fields stay high on Overview and are tap-to-edit. Compact item cards, summary text, filter chips and a searchable assign flow. No stat blocks, no tile grid.' };

  function statusbar(){
    return `<div class="m-status"><span>9:41</span><span class="dots">
      <svg width="16" height="11" viewBox="0 0 16 11" fill="currentColor"><rect x="0" y="7" width="2.5" height="4" rx="1"/><rect x="3.7" y="5" width="2.5" height="6" rx="1"/><rect x="7.4" y="3" width="2.5" height="8" rx="1"/><rect x="11.1" y="1" width="2.5" height="10" rx="1"/></svg>
      <svg width="22" height="11" viewBox="0 0 22 11" fill="none" stroke="currentColor" stroke-width="1"><rect x="0.5" y="0.5" width="18" height="10" rx="2.5"/><rect x="2" y="2" width="13" height="7" rx="1.2" fill="currentColor" stroke="none"/><rect x="20" y="3.5" width="1.5" height="4" rx="0.7" fill="currentColor" stroke="none"/></svg>
    </span></div>`;
  }
  function chipsStrip(){
    return `<div class="m-seg" style="border-bottom:0;padding-bottom:2px">
      <span class="chip amber"><span class="cd"></span>Pending review</span>
      <span class="chip indigo">VIP</span>
      <span class="chip">Parking</span>
      <span class="chip">Meal</span>
      <span class="chip ghost">Related · Marcus B.</span>
    </div>`;
  }
  function segTabs(active){
    return `<div class="m-seg">${['Overview','Items','Notes','Activity'].map(t=>`<span class="ms ${t===active?'on':''}">${t}</span>`).join('')}</div>`;
  }
  function phone(active, scroll, bottom){
    return `<div class="phone"><div class="phone-inner">
      ${statusbar()}
      <div class="m-head">
        <button class="mb">${SVG.back}</button>
        <div class="m-av">LB</div>
        <div class="m-name">Lina Brandt<div class="mh-sub">Mainstage Crew · AT-1248</div></div>
        <button class="mb">${SVG.more}</button>
      </div>
      ${chipsStrip()}
      ${segTabs(active)}
      <div class="m-scroll">${scroll}</div>
      ${bottom||''}
    </div></div>`;
  }

  /* mobile fields (single column) */
  function mFields(keys){
    const list = keys ? FIELDS.filter(f=>keys.includes(f.key)) : FIELDS;
    return `<div class="fields one">${list.map(f=>{
      const ro=f.type==='readonly';
      return `<div class="field" data-key="${f.key}" data-type="${f.type}" data-orig="${f.value}" ${ro?'data-readonly="1"':'tabindex="0"'}>
        <div class="lbl">${f.label}${ro?'':`<span class="pencil pencil-static">${SVG.pencil}</span>`}</div>
        <div class="val">${f.value}</div></div>`;
    }).join('')}</div>`;
  }

  function mItemCard(it){
    const dl = it.dl?`<button class="dlbtn" title="Download">${SVG.download}</button>`:`<button class="dlbtn" disabled>${SVG.nodl}</button>`;
    return `<div class="m-card ${it.attn?'attn':''}" data-item="${it.id}">
      <div class="m-ai-top"><div class="acat ${it.cat}">${CAT[it.cat]}</div><span class="nm">${it.name}${it.inst?` <span class="amini">· ${it.inst}</span>`:''}</span>${dl}</div>
      <div class="m-ai-meta"><span class="amini">${it.access}</span><span class="chip">${it.date}</span></div>
      <div class="m-ai-meta" style="margin-top:7px">${apprChip(it.appr)}${fulfChip(it.fulf)}</div>
    </div>`;
  }

  /* ── 8 · Mobile Overview — Fields First ── */
  window.ARTBOARDS.push(Object.assign({}, SEC, {
    id:'m1', label:'8 · Mobile Overview — Fields First', w:390, h:780, phone:true,
    html: phone('Overview', `
      <div>
        <div class="m-sub-h" style="margin-bottom:9px">Attendee details<span class="grow"></span><span class="audit-note">${SVG.lock} Logged</span></div>
        ${mFields(['email','phone','company','role','dietary','tshirt'])}
        <button class="sh-a" style="margin-top:8px">View all 12 details ${SVG.chevR}</button>
      </div>
      <div>
        <div class="m-sub-h" style="margin-bottom:9px">Assigned items<span class="grow"></span><button class="sh-a">${SVG.plus} Assign</button></div>
        <div class="summary" style="margin-bottom:9px"><b>6</b> instances · <b>2</b> pending · <b>1</b> ready · <b>4</b> downloadable</div>
        <div class="m-chips" style="margin-bottom:10px">
          <button class="fchip active">All <span class="n">6</span></button>
          <button class="fchip">Needs review <span class="n">2</span></button>
          <button class="fchip">Ready <span class="n">1</span></button>
        </div>
        <div style="display:flex;flex-direction:column;gap:9px">
          ${mItemCard(ITEMS[0])}
          ${mItemCard(ITEMS[3])}
          <div class="m-card" data-item="i5">
            <div class="m-ai-top"><div class="acat ticket">${CAT.ticket}</div><span class="nm">Weekend Ticket <span class="qty" style="font-size:10px;font-weight:600;color:var(--accent-fg);background:var(--accent-soft);padding:0 6px;border-radius:999px">×2</span></span><button class="dlbtn">${SVG.download}</button></div>
            <div class="m-ai-meta"><span class="amini">General Admission · 2 instances</span><span class="chip">Weekend</span></div>
            <div class="m-ai-meta" style="margin-top:7px">${apprChip('approved')}${fulfChip('issued')}</div>
          </div>
        </div>
      </div>
      <div>
        <div class="m-sub-h" style="margin-bottom:9px">Related attendee</div>
        <div class="related"><div class="rav">MB</div><div style="flex:1"><div class="rn">Marcus Brandt</div><div class="rm">Brother · Logistics</div></div><button class="iconbtn">${SVG.open}</button></div>
      </div>
      <div>
        <div class="m-sub-h" style="margin-bottom:9px">Recent activity<span class="grow"></span><button class="sh-a">All</button></div>
        <div class="mini-act">
          <div class="ev"><span class="dot green"></span><span class="et"><b>Jules R.</b> issued Weekend Parking Ticket</span><span class="ew">14:32</span></div>
          <div class="ev"><span class="dot indigo"></span><span class="et"><b>Jules R.</b> added 2 Weekend Ticket instances</span><span class="ew">13:04</span></div>
        </div>
      </div>`,
      `<div class="m-bottom"><button class="btn block">${SVG.download} Download all</button><button class="btn primary block">${SVG.plus} Assign item</button></div>`)
  }));

  /* ── 9 · Mobile Field Editing State ── */
  function mEditingFields(){
    return `<div class="fields one">${['email','phone','company','role','dietary','tshirt'].map(k=>{
      const f=FIELDS.find(x=>x.key===k);
      if(k==='email') return `<div class="field editing invalid dirty" data-key="email" data-type="email" data-orig="lina.brandt@mainstage.co" tabindex="0">
        <div class="lbl">Email<span class="pencil pencil-static">${SVG.pencil}</span></div>
        <div class="val" style="display:none">lina.brandt@mainstage</div>
        <div class="editrow"><input class="fin" type="email" value="lina.brandt@mainstage"><button class="fbtn ok">${SVG.check}</button><button class="fbtn">${SVG.x}</button></div>
        <div class="ferr">${SVG.warn}<span>Enter a valid email address</span></div>
      </div>`;
      return `<div class="field ${k==='role'?'dirty':''}" data-key="${k}" data-type="${f.type}" data-orig="${f.value}" tabindex="0">
        <div class="lbl">${f.label}<span class="pencil pencil-static">${SVG.pencil}</span></div>
        <div class="val">${k==='role'?'Production':f.value}</div></div>`;
    }).join('')}</div>`;
  }
  window.ARTBOARDS.push(Object.assign({}, SEC, {
    id:'m2', label:'9 · Mobile Field Editing State', w:390, h:780, phone:true,
    html: phone('Overview', `
      <div>
        <div class="m-sub-h" style="margin-bottom:9px">Attendee details<span class="grow"></span><span class="audit-note">${SVG.lock} Logged</span></div>
        <div class="unsaved" data-unsaved style="margin-bottom:11px">
          <span class="ut" data-uct>2 unsaved changes</span>
          <button class="btn sm" data-discard>Discard</button>
          <button class="btn sm primary" data-saveall>Save</button>
        </div>
        ${mEditingFields()}
        <div class="audit-note" style="margin-top:9px">${SVG.lock} Tap any field to edit inline. Email must be valid before saving.</div>
      </div>
      <div>
        <div class="m-sub-h" style="margin-bottom:9px">Assigned items<span class="grow"></span><button class="sh-a">${SVG.plus} Assign</button></div>
        <div style="display:flex;flex-direction:column;gap:9px">${mItemCard(ITEMS[0])}${mItemCard(ITEMS[3])}</div>
      </div>`,
      `<div class="m-bottom"><button class="btn block" data-discard>Discard</button><button class="btn primary block" data-saveall>Save changes</button></div>`)
  }));

  /* ── 10 · Mobile Items — Instance Cards ── */
  window.ARTBOARDS.push(Object.assign({}, SEC, {
    id:'m3', label:'10 · Mobile Items — Instance Cards', w:390, h:780, phone:true,
    html: phone('Items', `
      <div class="m-search"><div class="srch">${SVG.search}<input placeholder="Search assigned items"></div></div>
      <div class="m-chips">
        <button class="fchip active">All <span class="n">6</span></button>
        <button class="fchip">Needs review <span class="n">2</span></button>
        <button class="fchip">Ready <span class="n">1</span></button>
        <button class="fchip">Issued <span class="n">3</span></button>
        <button class="fchip">Downloadable <span class="n">4</span></button>
      </div>
      <div class="summary"><b>6</b> instances · <b>2</b> need review</div>
      <div style="display:flex;flex-direction:column;gap:9px">
        ${mItemCard(ITEMS[0])}
        ${mItemCard(ITEMS[3])}
        ${mItemCard(ITEMS[2])}
        ${mItemCard(ITEMS[1])}
        ${mItemCard(ITEMS[4])}
        ${mItemCard(ITEMS[5])}
      </div>`,
      `<div class="m-bottom"><button class="btn block">${SVG.download} Download all</button><button class="btn primary block">${SVG.plus} Assign item</button></div>`)
  }));

  /* ── 11 · Mobile Assign Item — Search + Configure ── */
  function mCatItem(it,g,sel){
    return `<div class="cat-item ${sel?'sel':''}" data-catalog style="border:1px solid ${sel?'transparent':'var(--border-1)'};margin-bottom:6px">
      <div class="ci-ic acat ${g.icon}">${CAT[g.icon]}</div>
      <div style="min-width:0"><div class="ci-name">${it.n}</div><div class="ci-d">${it.d}</div></div>
      <div class="ci-flags">${it.dateReq?'<span class="miniflag date">Date</span>':''}${it.dl?'<span class="miniflag dl">PDF</span>':''}</div>
    </div>`;
  }
  const wkt = CATALOG.groups[1].items[0], tg = CATALOG.groups[1];
  window.ARTBOARDS.push(Object.assign({}, SEC, {
    id:'m4', label:'11 · Mobile Assign Item — Search + Configure', w:390, h:780, phone:true,
    html:`<div class="phone"><div class="phone-inner" data-drawer>
      ${statusbar()}
      <div class="m-head"><button class="mb">${SVG.back}</button><div class="m-name">Assign item<div class="mh-sub">24 templates · to Lina Brandt</div></div><button class="mb">${SVG.x}</button></div>
      <div class="m-search" style="padding:10px 13px 8px"><div class="srch">${SVG.search}<input placeholder="Search item templates…"></div></div>
      <div class="m-chips" style="padding:0 13px 8px;border-bottom:1px solid var(--border-1)">
        <button class="fchip active">All</button><button class="fchip">Credentials</button><button class="fchip">Tickets</button><button class="fchip">Parking</button><button class="fchip">Wristbands</button><button class="fchip">Meals</button>
      </div>
      <div class="m-scroll" style="gap:0">
        <div class="dr-grouph recent" style="padding-top:0">${SVG.star} Recently used</div>
        ${mCatItem(wkt,tg,true)}
        ${mCatItem(CATALOG.groups[0].items[0],CATALOG.groups[0],false)}
        ${mCatItem(CATALOG.groups[2].items[0],CATALOG.groups[2],false)}
        <div style="border:1px solid var(--accent);border-radius:11px;padding:12px;margin-top:8px;background:var(--panel-bg-2)">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:11px"><div class="acat ticket">${CAT.ticket}</div><div style="flex:1"><div style="font-weight:600">Weekend Ticket</div><div style="font-size:11px;color:var(--tm)">Configure &amp; assign</div></div></div>
          <div class="cfg-field" style="margin-bottom:10px"><span class="cl">Date specificity</span><select><option>Weekend (all days)</option><option>Saturday only</option><option>Sunday only</option></select></div>
          <div class="cfg-field" style="margin-bottom:10px"><span class="cl">Quantity</span>
            <div data-qty><div class="stepper"><button data-step="down">−</button><span class="qv" data-qtyval>2</span><button data-step="up">+</button></div>
            <div class="helptext" style="margin-top:5px">Each quantity becomes its own item instance.</div></div>
          </div>
          <div class="cfg-field" style="margin-bottom:10px"><span class="cl">Approval on add</span><div class="seg"><button class="on">Request review</button><button>Pre-approve</button></div></div>
          <div class="cfg-field"><span class="cl">Preview</span>
            <div class="preview" data-preview><div class="pvrow"><span class="pvdot"></span>Weekend Ticket — Instance 1</div><div class="pvrow"><span class="pvdot"></span>Weekend Ticket — Instance 2</div></div>
            <div class="prevnote" data-prevnote style="margin-top:5px">Creates 2 separate item instances.</div>
          </div>
        </div>
      </div>
      <div class="m-bottom"><button class="btn block">Cancel</button><button class="btn primary block" data-confirm>Assign 2 item instances</button></div>
    </div></div>`
  }));

  /* ── 12 · Mobile Notes ── */
  function mNote(n){
    const tags = n.tags.map(t=>`<span class="ntag ${/pending|review/i.test(t)?'warn':''}">${t}</span>`).join('');
    const extra = (n.linked?`<span class="note-linked">${SVG.link} ${n.linked}</span>`:'') + (n.staff?`<span class="note-staff">${SVG.lock} Staff-only</span>`:'');
    return `<div class="m-card" style="${n.pinned?'background:#FCFBF4':''}">
      <div class="nhead"><div class="nav" style="background:${n.av};color:${n.avfg};width:24px;height:24px">${n.init}</div><span class="nwho">${n.who}</span><span class="nwhen">${n.when}</span>${n.pinned?`<span class="npin" style="margin-left:auto">${SVG.pin}</span>`:''}</div>
      <div class="nbody" style="margin-top:7px">${n.body}</div>
      <div class="ntags" style="margin-top:8px">${tags}${extra}</div>
    </div>`;
  }
  const NOTES_M = NOTES.map((n,i)=> i===0?Object.assign({pinned:true},n):n);
  window.ARTBOARDS.push(Object.assign({}, SEC, {
    id:'m5', label:'12 · Mobile Notes', w:390, h:780, phone:true,
    html: phone('Notes', `
      <div class="composer">
        <textarea placeholder="Add a note about Lina…"></textarea>
        <div class="cm-bar"><button class="cm-tool">${SVG.at}</button><button class="cm-tool">${SVG.tag}</button><button class="cm-tool toggle">${SVG.lock}</button><button class="cm-tool toggle">${SVG.pin}</button><span class="grow"></span><button class="btn sm primary">Post</button></div>
      </div>
      <div class="m-chips">
        <button class="fchip active">All <span class="n">3</span></button><button class="fchip">Pinned <span class="n">1</span></button><button class="fchip">Staff-only <span class="n">1</span></button><button class="fchip">Item-linked <span class="n">1</span></button><button class="fchip">System <span class="n">1</span></button>
      </div>
      <div style="display:flex;flex-direction:column;gap:9px">${NOTES_M.map(mNote).join('')}</div>`)
  }));

  /* ── 13 · Mobile Activity ── */
  window.ARTBOARDS.push(Object.assign({}, SEC, {
    id:'m6', label:'13 · Mobile Activity', w:390, h:780, phone:true,
    html: phone('Activity', `
      <div class="m-search"><div class="srch">${SVG.search}<input placeholder="Search activity"></div></div>
      <div class="m-chips">
        <button class="fchip active">All</button><button class="fchip">Field edits</button><button class="fchip">Items</button><button class="fchip">Approvals</button><button class="fchip">Downloads</button><button class="fchip">System</button>
      </div>
      <div>${ACTIVITY.map(d=>`<div class="act-day">
        <div class="act-dh">${d.day}</div>
        <div class="act-line">${d.events.map(e=>`<div class="act-ev"><span class="adot ${e.dot}"></span><span class="atime">${e.t}</span><span class="atxt"><span class="awho">${e.who}</span> ${e.txt}</span></div>`).join('')}</div>
      </div>`).join('')}</div>`)
  }));
})();
