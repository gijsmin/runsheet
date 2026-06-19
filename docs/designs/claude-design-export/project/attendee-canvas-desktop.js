/* attendee-canvas-desktop.js — 7 desktop artboards */
window.ARTBOARDS = window.ARTBOARDS || [];
(function(){
  const SEC = { section:'desktop', sectionTitle:'Desktop · 1440-wide detail pane',
    sectionSub:'Field-first Overview, inline editing, a scalable items workspace and a searchable assign flow. Calm, dense, operational — no stat-block dashboard.' };

  /* shared overview assigned-items section (needs-action first, duplicates grouped) */
  function overviewItems(){
    return `
    <div>
      <div class="sh">
        <span class="sh-t">Assigned items</span><span class="grow"></span>
        <button class="sh-a muted">Open items workspace ${SVG.chevR}</button>
        <button class="sh-a">${SVG.plus} Assign item</button>
      </div>
      <div class="summary" style="margin-bottom:11px"><b>6</b> item instances · <b>2</b> pending review · <b>1</b> ready to issue · <b>4</b> downloadable</div>
      <div class="fchips" style="margin-bottom:11px">
        <button class="fchip active">All <span class="n">6</span></button>
        <button class="fchip">Needs review <span class="n">2</span></button>
        <button class="fchip">Ready to issue <span class="n">1</span></button>
        <button class="fchip">Issued <span class="n">3</span></button>
      </div>
      <div class="alist">
        ${arow(ITEMS[0])}
        ${arow(ITEMS[3])}
        <div class="arow" data-item="i5">
          <div class="acat ticket">${CAT.ticket}</div>
          <div class="amain">
            <div class="aname">Weekend Ticket <span class="qty">×2</span></div>
            <div class="ameta"><span class="amini">General Admission</span><span class="chip">Weekend</span>${apprChip('approved')}${fulfChip('issued')}<span class="amini">· 2 instances</span></div>
          </div>
          <div class="aend"><button class="dlbtn" title="Download">${SVG.download}</button><button class="moreb">${SVG.more}</button></div>
        </div>
        ${arow(ITEMS[1])}
      </div>
    </div>`;
  }

  function related(){
    return `<div>
      <div class="sh"><span class="sh-t">Related attendee</span></div>
      <div class="related">
        <div class="rav">MB</div>
        <div style="flex:1">
          <div class="rn">Marcus Brandt</div>
          <div class="rm">Brother · Logistics · Mainstage Crew</div>
        </div>
        <span class="chip ghost">${SVG.link} Linked</span>
        <button class="iconbtn">${SVG.open}</button>
      </div>
    </div>`;
  }

  function miniActivity(){
    return `<div>
      <div class="sh"><span class="sh-t">Recent activity</span><span class="grow"></span><button class="sh-a muted">View all ${SVG.chevR}</button></div>
      <div class="mini-act">
        <div class="ev"><span class="dot green"></span><span class="et"><b>Jules R.</b> issued Weekend Parking Ticket</span><span class="ew">14:32</span></div>
        <div class="ev"><span class="dot indigo"></span><span class="et"><b>Jules R.</b> added 2 Weekend Ticket instances</span><span class="ew">13:04</span></div>
        <div class="ev"><span class="dot amber"></span><span class="et"><b>Mara K.</b> set VIP Wristband · Sunday to Pending review</span><span class="ew">11:20</span></div>
      </div>
    </div>`;
  }

  /* ── 1 · Overview — Fields First ── */
  window.ARTBOARDS.push(Object.assign({}, SEC, {
    id:'d1', label:'1 · Desktop Overview — Fields First', w:680, h:'auto',
    html:`<div class="pane">
      ${headerHTML('Overview')}
      <div class="pbody">
        <div>
          <div class="sh"><span class="sh-t">Attendee details</span><span class="grow"></span><span class="audit-note">${SVG.lock} Changes will be logged</span></div>
          ${fieldsHTML()}
        </div>
        ${overviewItems()}
        ${related()}
        ${miniActivity()}
      </div>
    </div>`
  }));

  /* ── 2 · Overview — Inline Field Editing ── */
  function editingFields(){
    return `<div class="fields">${FIELDS.map(f=>{
      if(f.key==='email') return `<div class="field editing invalid dirty" data-key="email" data-type="email" data-orig="lina.brandt@mainstage.co" tabindex="0">
        <div class="lbl">Email<span class="pencil pencil-static">${SVG.pencil}</span></div>
        <div class="val" style="display:none">lina.brandt@mainstage</div>
        <div class="editrow"><input class="fin" type="email" value="lina.brandt@mainstage"><button class="fbtn ok" title="Save">${SVG.check}</button><button class="fbtn" title="Cancel">${SVG.x}</button></div>
        <div class="ferr">${SVG.warn}<span>Enter a valid email address</span></div>
      </div>`;
      if(f.key==='role') return `<div class="field dirty" data-key="role" data-type="select" data-orig="Stage Manager" tabindex="0">
        <div class="lbl">Role<span class="pencil">${SVG.pencil}</span></div>
        <div class="val">Production</div>
      </div>`;
      const ro=f.type==='readonly';
      return `<div class="field" data-key="${f.key}" data-type="${f.type}" data-orig="${f.value}" ${ro?'data-readonly="1"':'tabindex="0"'}>
        <div class="lbl">${f.label}${ro?'':`<span class="pencil">${SVG.pencil}</span>`}</div>
        <div class="val">${f.value}</div></div>`;
    }).join('')}</div>`;
  }

  window.ARTBOARDS.push(Object.assign({}, SEC, {
    id:'d2', label:'2 · Desktop Overview — Inline Field Editing', w:680, h:'auto',
    html:`<div class="pane">
      ${headerHTML('Overview')}
      <div class="pbody">
        <div>
          <div class="sh"><span class="sh-t">Attendee details</span><span class="grow"></span><span class="audit-note">${SVG.lock} Changes will be logged</span></div>
          <div class="unsaved" data-unsaved style="margin-bottom:11px">
            <span class="ut" data-uct>2 unsaved changes</span>
            <button class="btn sm" data-discard>Discard</button>
            <button class="btn sm primary" data-saveall>Save changes</button>
          </div>
          ${editingFields()}
          <div class="audit-note" style="margin-top:9px">${SVG.lock} Edits are logged to this attendee's activity. Email must be valid before saving.</div>
        </div>
        ${overviewItems()}
      </div>
    </div>`
  }));

  /* ── 3 · Items — Compact Instance Table ── */
  function tableRow(it, opts){
    opts = opts || {};
    const dl = it.dl ? `<button class="dlbtn" title="Download">${SVG.download}</button>` : `<button class="dlbtn" disabled>${SVG.nodl}</button>`;
    if(opts.editing){
      return `<div class="itr editing">
        <span class="ck on">${SVG.check}</span>
        <div class="it-name"><div class="acat ${it.cat}">${CAT[it.cat]}</div><span class="nm">${it.name}</span></div>
        <select class="miniselect"><option>Weekend</option><option>Saturday</option><option>Sunday</option></select>
        <select class="miniselect"><option>Pending review</option><option selected>Approved</option><option>Declined</option></select>
        <select class="miniselect"><option>Not issued</option><option selected>Ready to issue</option><option>Issued</option></select>
        <span></span>
        <div class="row-acts"><button class="fbtn ok" title="Save" style="width:24px;height:24px">${SVG.check}</button><button class="fbtn" title="Cancel" style="width:24px;height:24px">${SVG.x}</button></div>
      </div>`;
    }
    return `<div class="itr ${opts.sel?'sel':''}">
      <span class="ck ${opts.sel?'on':''}">${opts.sel?SVG.check:''}</span>
      <div class="it-name"><div class="acat ${it.cat}">${CAT[it.cat]}</div><span class="nm">${it.name}${it.inst?` <span class="sub">· ${it.inst}</span>`:''}</span></div>
      <span class="cellmuted">${it.date}</span>
      <span>${apprChip(it.appr)}</span>
      <span>${fulfChip(it.fulf)}</span>
      <span style="text-align:center">${dl}</span>
      <div class="row-acts"><button class="moreb" title="Edit · approve · issue · more">${SVG.more}</button></div>
    </div>`;
  }

  window.ARTBOARDS.push(Object.assign({}, SEC, {
    id:'d3', label:'3 · Desktop Items — Compact Instance Table', w:920, h:'auto',
    html:`<div class="pane wide">
      ${headerHTML('Items')}
      <div class="pbody">
        <div class="toolbar">
          <div class="srch">${SVG.search}<input placeholder="Search assigned items"></div>
          <button class="btn sm">${SVG.filter} Date-specific</button>
          <button class="btn sm">Group</button>
        </div>
        <div class="fchips">
          <button class="fchip active">All <span class="n">6</span></button>
          <button class="fchip">Needs review <span class="n">2</span></button>
          <button class="fchip">Approved <span class="n">4</span></button>
          <button class="fchip">Ready to issue <span class="n">1</span></button>
          <button class="fchip">Issued <span class="n">3</span></button>
          <button class="fchip">Downloadable <span class="n">4</span></button>
          <button class="fchip">Date-specific <span class="n">2</span></button>
        </div>
        <div class="bulkbar">
          <span class="ck on" style="background:var(--accent);border-color:var(--accent);color:#fff">${SVG.check}</span>
          <span class="bt">2 selected</span>
          <span class="grow"></span>
          <button class="ba">${SVG.check} Approve</button>
          <button class="ba">${SVG.issued} Issue</button>
          <button class="ba">${SVG.download} Download</button>
          <button class="ba">${SVG.edit2} Edit</button>
          <button class="ba">Void</button>
        </div>
        <div class="itbl">
          <div class="itr head"><span></span><span>Item</span><span>Date</span><span>Approval</span><span>Fulfillment</span><span style="text-align:center">DL</span><span></span></div>
          ${tableRow(ITEMS[0], {editing:true})}
          ${tableRow(ITEMS[3], {sel:true})}
          ${tableRow(ITEMS[2])}
          ${tableRow(ITEMS[1], {sel:true})}
          ${tableRow(ITEMS[4])}
          ${tableRow(ITEMS[5])}
        </div>
        <div class="summary">Showing <b>6</b> instances · internal IDs &amp; barcodes hidden — open a row's <b>More ▸ Details</b> to view.</div>
      </div>
    </div>`
  }));

  /* ── 4 · Items — Grouped Item Instances ── */
  function groupBlock(g){
    return `<div class="grp ${g.open?'open':''}">
      <div class="grp-parent" data-grp>
        <span class="gcaret">${SVG.chevR}</span>
        <div class="acat ${g.cat}">${CAT[g.cat]}</div>
        <div style="min-width:0">
          <div class="gname">${g.name} <span class="gcount">×${g.count}</span></div>
          <div class="gsum">${g.summary}</div>
        </div>
        <div class="row-acts"><button class="btn sm">Approve all</button><button class="moreb">${SVG.more}</button></div>
      </div>
      <div class="grp-children">
        ${g.children.map((c,i)=>`<div class="grp-child">
          <span class="ck"></span>
          <div style="min-width:0">
            <div class="gc-name">${g.name} — Instance ${i+1}</div>
            <div class="gc-meta"><span class="amini">${c.access}</span><span class="chip">${c.date}</span>${apprChip(c.appr)}${fulfChip(c.fulf)}</div>
          </div>
          <div class="row-acts">${c.dl?`<button class="dlbtn">${SVG.download}</button>`:`<button class="dlbtn" disabled>${SVG.nodl}</button>`}<button class="moreb">${SVG.more}</button></div>
        </div>`).join('')}
      </div>
    </div>`;
  }
  const GROUPS_D = [
    { name:'Weekend Ticket', cat:'ticket', count:2, open:true, summary:'2 approved · 2 issued', children:[ITEMS[4],ITEMS[5]] },
    { name:'Wristbands', cat:'band', count:2, open:false, summary:'1 approved · 1 pending · 1 blocked', children:[ITEMS[2],ITEMS[3]] },
    { name:'Parking', cat:'parking', count:1, open:false, summary:'1 approved · 1 issued', children:[ITEMS[1]] },
    { name:'Credential', cat:'cred', count:1, open:false, summary:'1 pending review', children:[ITEMS[0]] },
  ];
  window.ARTBOARDS.push(Object.assign({}, SEC, {
    id:'d4', label:'4 · Desktop Items — Grouped Item Instances', w:760, h:'auto',
    html:`<div class="pane">
      ${headerHTML('Items')}
      <div class="pbody">
        <div class="toolbar">
          <div class="srch">${SVG.search}<input placeholder="Search assigned items"></div>
          <button class="btn sm" style="border-color:var(--accent);color:var(--accent-fg);background:var(--accent-soft)">Grouped</button>
          <button class="btn sm">List</button>
        </div>
        <div class="summary"><b>6</b> instances across <b>4</b> item types · grouped by template. Each quantity is its own instance.</div>
        <div>
          ${GROUPS_D.map(groupBlock).join('')}
        </div>
      </div>
    </div>`
  }));

  /* ── 5 · Assign Item — Searchable Catalog Drawer ── */
  function catalogList(){
    const recent = `<div class="dr-grouph recent">${SVG.star} Recently used</div>` +
      CATALOG.recent.map(n=>{
        // find item
        let found, cat;
        CATALOG.groups.forEach(g=>g.items.forEach(it=>{ if(it.n===n){found=it;cat=g;} }));
        return catItem(found, cat, n==='Weekend Ticket');
      }).join('');
    const groups = CATALOG.groups.map(g=>`<div class="dr-grouph">${g.cat}</div>` + g.items.map(it=>catItem(it,g,false)).join('')).join('');
    return recent + groups;
  }
  function catItem(it, g, sel){
    return `<div class="cat-item ${sel?'sel':''}" data-catalog>
      <div class="ci-ic acat ${g.icon}">${CAT[g.icon]}</div>
      <div style="min-width:0">
        <div class="ci-name">${it.n}</div>
        <div class="ci-d">${it.d}</div>
      </div>
      <div class="ci-flags">${it.dateReq?'<span class="miniflag date">Date</span>':''}${it.dl?'<span class="miniflag dl">PDF</span>':''}</div>
    </div>`;
  }
  window.ARTBOARDS.push(Object.assign({}, SEC, {
    id:'d5', label:'5 · Desktop Assign Item — Searchable Catalog Drawer', w:780, h:'auto',
    html:`<div class="drawer" data-drawer>
      <div class="dr-head">
        <div style="flex:1">
          <div class="dt">Assign item to Lina Brandt</div>
          <div class="ds">Search 24 item templates · each quantity becomes its own instance</div>
        </div>
        <button class="iconbtn bd">${SVG.x}</button>
      </div>
      <div class="dr-split">
        <div class="dr-left">
          <div class="dr-srchrow">
            <div class="srch">${SVG.search}<input placeholder="Search item templates…"></div>
            <div class="dr-cats">
              <button class="fchip active">All</button>
              <button class="fchip">Credentials</button>
              <button class="fchip">Tickets</button>
              <button class="fchip">Parking</button>
              <button class="fchip">Wristbands</button>
              <button class="fchip">Meals</button>
              <button class="fchip">Vouchers</button>
              <button class="fchip">Passes</button>
            </div>
          </div>
          <div class="dr-list">${catalogList()}</div>
        </div>
        <div class="dr-cfg">
          <div class="cfg-body">
            <div class="cfg-sel">
              <div class="acat ticket">${CAT.ticket}</div>
              <div style="flex:1"><div style="font-weight:600" data-selname>Weekend Ticket</div><div style="font-size:11px;color:var(--tm)">General admission · all days</div></div>
            </div>
            <div class="cfg-field"><span class="cl">Date specificity</span><select><option>Weekend (all days)</option><option>Saturday only</option><option>Sunday only</option></select></div>
            <div class="cfg-field"><span class="cl">Access / variant</span><select><option>General Admission</option><option>GA + Early entry</option></select></div>
            <div class="cfg-field"><span class="cl">Quantity</span>
              <div data-qty>
                <div class="stepper"><button data-step="down">−</button><span class="qv" data-qtyval>2</span><button data-step="up">+</button></div>
                <div class="helptext" style="margin-top:5px">Each quantity becomes its own item instance.</div>
              </div>
            </div>
            <div class="cfg-field"><span class="cl">Approval on add</span><div class="seg"><button class="on">Request review</button><button>Pre-approve</button></div></div>
            <div class="cfg-field"><span class="cl">Fulfillment if approved</span><div class="seg"><button class="on">Leave unissued</button><button>Ready to issue</button><button>Issue now</button></div></div>
            <div class="cfg-field"><span class="cl">Preview</span>
              <div class="preview" data-preview>
                <div class="pvrow"><span class="pvdot"></span>Weekend Ticket — Instance 1</div>
                <div class="pvrow"><span class="pvdot"></span>Weekend Ticket — Instance 2</div>
              </div>
              <div class="prevnote" data-prevnote style="margin-top:5px">Creates 2 separate item instances.</div>
            </div>
          </div>
          <div class="dr-foot">
            <button class="btn ghost">Cancel</button>
            <span class="grow"></span>
            <button class="btn primary" data-confirm>Assign 2 item instances</button>
          </div>
        </div>
      </div>
    </div>`
  }));

  /* ── 6 · Notes — Compact Notes ── */
  function noteHTML(n){
    const tags = n.tags.map(t=>`<span class="ntag ${/pending|review/i.test(t)?'warn':''}">${t}</span>`).join('');
    const extra = (n.linked?`<span class="note-linked">${SVG.link} ${n.linked}</span>`:'') + (n.staff?`<span class="note-staff">${SVG.lock} Staff-only</span>`:'');
    return `<div class="note ${n.pinned?'pinned':''}">
      <div class="nav" style="background:${n.av};color:${n.avfg}">${n.init}</div>
      <div style="min-width:0">
        <div class="nhead"><span class="nwho">${n.who}</span><span class="nwhen">${n.when}</span>${n.system?'<span class="akind">System</span>':''}${n.pinned?`<span class="npin">${SVG.pin}</span>`:''}</div>
        <div class="nbody">${n.body}</div>
        <div class="ntags">${tags}${extra}</div>
      </div>
    </div>`;
  }
  const NOTES_D = NOTES.map((n,i)=> i===0?Object.assign({pinned:true},n):n);
  window.ARTBOARDS.push(Object.assign({}, SEC, {
    id:'d6', label:'6 · Desktop Notes — Compact Notes', w:680, h:'auto',
    html:`<div class="pane">
      ${headerHTML('Notes')}
      <div class="pbody">
        <div class="composer">
          <textarea placeholder="Add a note about Lina…">Confirmed backstage access for Saturday with production. </textarea>
          <div class="cm-bar">
            <button class="cm-tool">${SVG.at} Mention</button>
            <button class="cm-tool">${SVG.tag} Tag</button>
            <button class="cm-tool toggle">${SVG.lock} Staff-only</button>
            <button class="cm-tool toggle">${SVG.pin} Pin</button>
            <span class="grow"></span>
            <button class="btn sm primary">Post note</button>
          </div>
        </div>
        <div class="fchips">
          <button class="fchip active">All <span class="n">3</span></button>
          <button class="fchip">Pinned <span class="n">1</span></button>
          <button class="fchip">Staff-only <span class="n">1</span></button>
          <button class="fchip">Item-linked <span class="n">1</span></button>
          <button class="fchip">System <span class="n">1</span></button>
        </div>
        <div>${NOTES_D.map(noteHTML).join('')}</div>
      </div>
    </div>`
  }));

  /* ── 7 · Activity — Audit Timeline ── */
  window.ARTBOARDS.push(Object.assign({}, SEC, {
    id:'d7', label:'7 · Desktop Activity — Audit Timeline', w:680, h:'auto',
    html:`<div class="pane">
      ${headerHTML('Activity')}
      <div class="pbody">
        <div class="toolbar"><div class="srch">${SVG.search}<input placeholder="Search activity"></div></div>
        <div class="fchips">
          <button class="fchip active">All</button>
          <button class="fchip">Field edits</button>
          <button class="fchip">Items</button>
          <button class="fchip">Approvals</button>
          <button class="fchip">Downloads</button>
          <button class="fchip">System</button>
        </div>
        <div>
          ${ACTIVITY.map(d=>`<div class="act-day">
            <div class="act-dh">${d.day}</div>
            <div class="act-line">
              ${d.events.map(e=>`<div class="act-ev">
                <span class="adot ${e.dot}"></span>
                <span class="atime">${e.t}</span>
                <span class="atxt"><span class="awho">${e.who}</span> ${e.txt}</span>
                <span class="akind">${e.kind}</span>
              </div>`).join('')}
            </div>
          </div>`).join('')}
        </div>
        <div class="summary">Internal IDs are kept out of the default timeline — expand an event to view the full audit record.</div>
      </div>
    </div>`
  }));
})();
