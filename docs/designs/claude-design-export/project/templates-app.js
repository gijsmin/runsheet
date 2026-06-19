/* ============================================================
   Attendoor — Event Templates module (design prototype)
   State-driven mock of the master-detail editor. The state
   switcher in the topbar is a designer-only affordance.
   ============================================================ */

const TYPES = {
  briefing_page: { label: 'Briefing page', color: 'var(--t-briefing)' },
  order_portal:  { label: 'Order portal',  color: 'var(--t-portal)' },
  order_email:   { label: 'Order email',   color: 'var(--t-email)' },
};

const TEMPLATES = [
  { id: 'tpl_3kf9', type: 'briefing_page', name: 'Standard briefing', status: 'active',
    desc: 'Arrival, parking and access information shown to crew and artists.',
    updated: '2 days ago', referenced: true, refCount: 2 },
  { id: 'tpl_7m2c', type: 'briefing_page', name: 'VIP briefing', status: 'active',
    desc: 'All-access concierge briefing with hospitality and backstage details.',
    updated: '5 days ago', referenced: false },
  { id: 'tpl_p0r1', type: 'order_portal', name: 'Order portal — default', status: 'active',
    desc: 'Layout buyers see while completing an order in the portal.',
    updated: '1 week ago', referenced: false },
  { id: 'tpl_e4ml', type: 'order_email', name: 'Order confirmation email', status: 'active',
    desc: 'Email body sent to buyers after an order is placed.',
    updated: '3 weeks ago', referenced: false },
  { id: 'tpl_old9', type: 'briefing_page', name: 'Old crew briefing', status: 'archived',
    desc: 'Superseded by Standard briefing. Kept for reference.',
    updated: '2 months ago', referenced: false },
];

/* Sample Tiptap-rendered content per template (display only — JSON is source of truth) */
const CONTENT = {
  tpl_3kf9: `
    <h1>Welcome to Summer Warehouse Festival</h1>
    <p>This briefing covers everything you need before arriving on site. Please read it in full and keep your accreditation handy at all times.</p>
    <h2>Arrival &amp; parking</h2>
    <p>Crew and artist vehicles enter via <strong>Gate C</strong> on Dockside Road. Follow signage to the production yard and present your pass at the barrier.</p>
    <ul>
      <li>Load-in opens at 07:00</li>
      <li>Parking is allocated per vehicle pass</li>
      <li>No vehicles on the floor after 11:00</li>
    </ul>
    <figure class="media-node" data-file="fil_8a31c7" contenteditable="false">
      <div class="media-canvas"><div class="mc-inner">
        <div class="mc-icon"><svg><use href="#ic-image"/></svg></div>
        <div class="mc-label">Template media</div>
      </div></div>
      <div class="media-foot">
        <span class="mf-name"><svg><use href="#ic-image"/></svg>site-map.png</span>
        <span class="mf-id">fil_8a31c7</span>
        <span class="grow"></span>
        <button class="mf-act danger" title="Remove media"><svg><use href="#ic-trash"/></svg></button>
      </div>
    </figure>
    <h2>On-site contacts</h2>
    <p>For production questions, contact the <a href="#">production office</a>. Security is reachable on channel 3 at all times.</p>
    <ol>
      <li>Check in at the accreditation desk</li>
      <li>Collect your wristband and lanyard</li>
      <li>Report to your department lead</li>
    </ol>`,
  tpl_7m2c: `
    <h1>VIP arrival &amp; hospitality</h1>
    <p>Your guests receive concierge support from arrival to departure. This briefing outlines the VIP journey.</p>
    <h2>Concierge</h2>
    <p>A dedicated host meets each party at the <strong>VIP entrance</strong> and escorts them to the lounge.</p>
    <ul><li>Welcome drinks on arrival</li><li>Reserved viewing deck</li><li>Backstage access by appointment</li></ul>`,
  tpl_p0r1: `
    <h1>Complete your order</h1>
    <p>Review your selection below and confirm payment to secure your tickets.</p>
    <p>Need help? Our team is available throughout the sale.</p>`,
  tpl_e4ml: `
    <h1>Thanks for your order</h1>
    <p>We’ve received your order and your tickets are confirmed. Keep this email for your records.</p>
    <p>You’ll receive entry details closer to the event date.</p>`,
  tpl_old9: `
    <h1>Crew briefing (archived)</h1>
    <p>This briefing has been superseded. Please refer to the Standard briefing template.</p>`,
};

const el = (id) => document.getElementById(id);
const esc = (s) => (s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/* ============================================================
   List rendering
   ============================================================ */
let activeId = 'tpl_3kf9';
let statusFilter = 'active';

function typeBadge(type) {
  const t = TYPES[type];
  return `<span class="type-badge" style="--t-color:${t.color}"><span class="tdot"></span>${t.label}</span>`;
}

function statusPill(status) {
  return status === 'archived'
    ? `<span class="status-pill archived"><span class="sw"></span>Archived</span>`
    : `<span class="status-pill"><span class="sw"></span>Active</span>`;
}

function renderList() {
  const list = el('tplList');
  let rows = TEMPLATES.slice();
  if (statusFilter === 'active') rows = rows.filter(t => t.status === 'active');
  else if (statusFilter === 'archived') rows = rows.filter(t => t.status === 'archived');

  list.innerHTML = rows.map(t => {
    const c = TYPES[t.type].color;
    return `
    <div class="tpl-row ${t.id === activeId ? 'active' : ''} ${t.status === 'archived' ? 'archived' : ''}"
         data-id="${t.id}" style="--t-color:${c}">
      <span class="tpl-stripe"></span>
      <div class="tpl-meta">
        <div class="tpl-name">${esc(t.name)}</div>
        <div class="tpl-desc">${esc(t.desc)}</div>
        <div class="tpl-sub">${typeBadge(t.type)}<span class="dotsep">·</span><span>Updated ${t.updated}</span></div>
      </div>
      <div class="tpl-right">${statusPill(t.status)}</div>
      <div class="row-act-wrap">
        <button class="row-act-btn" data-row-menu aria-label="Template actions"><svg><use href="#ic-dots"/></svg></button>
      </div>
    </div>`;
  }).join('');

  const active = TEMPLATES.filter(t => t.status === 'active').length;
  const archived = TEMPLATES.filter(t => t.status === 'archived').length;
  el('listHelper').textContent = `${active} active · ${archived} archived`;
  el('sbTplCount').textContent = active;

  list.querySelectorAll('.tpl-row').forEach(row => {
    row.addEventListener('click', (e) => {
      if (e.target.closest('.row-act-wrap')) return;
      const id = row.dataset.id;
      const t = TEMPLATES.find(x => x.id === id);
      activeId = id;
      renderList();
      applyState(t.status === 'archived' ? 'archived-tpl' : 'edit', { id });
    });
  });
}

/* ============================================================
   Editor (Tiptap-style) markup
   ============================================================ */
function editorHTML(contentHTML, mediaMode) {
  let docInner = contentHTML;
  if (mediaMode === 'uploading') {
    docInner = docInner.replace(/<figure class="media-node"[\s\S]*?<\/figure>/, `
      <figure class="media-node uploading" contenteditable="false">
        <div class="media-canvas"><div class="mc-progress">
          <div class="mc-bar"><i style="width:62%"></i></div>
          <div class="mc-pct">Uploading site-map.png — 62%</div>
        </div></div>
        <div class="media-foot">
          <span class="mf-name"><svg><use href="#ic-upload"/></svg>site-map.png</span>
          <span class="grow"></span>
          <button class="mf-act" title="Cancel upload"><svg><use href="#ic-x"/></svg></button>
        </div>
      </figure>`);
  } else if (mediaMode === 'error') {
    docInner = docInner.replace(/<figure class="media-node"[\s\S]*?<\/figure>/, `
      <figure class="media-node error" contenteditable="false">
        <div class="media-canvas"><div class="mc-inner">
          <div class="mc-icon"><svg><use href="#ic-warn"/></svg></div>
          <div class="mc-label" style="color:var(--danger)">Upload failed</div>
        </div></div>
        <div class="media-foot">
          <span class="mf-name"><svg><use href="#ic-warn"/></svg>site-map.png</span>
          <span class="grow"></span>
          <button class="mf-act" title="Retry upload"><svg><use href="#ic-refresh"/></svg></button>
          <button class="mf-act danger" title="Remove"><svg><use href="#ic-trash"/></svg></button>
        </div>
      </figure>`);
  }

  return `
  <div class="editor">
    <div class="editor-toolbar" id="editorToolbar">
      <span class="tb-block" id="blockSelect">
        <span class="grow" id="blockLabel">Paragraph</span>
        <svg class="ch"><use href="#ic-chev-down"/></svg>
        <select aria-label="Text style">
          <option value="p" selected>Paragraph</option>
          <option value="h1">Heading 1</option>
          <option value="h2">Heading 2</option>
          <option value="h3">Heading 3</option>
        </select>
      </span>
      <span class="tb-sep"></span>
      <button class="tb-btn" data-cmd="bold" title="Bold (⌘B)"><svg><use href="#ic-bold"/></svg></button>
      <button class="tb-btn" data-cmd="italic" title="Italic (⌘I)"><svg><use href="#ic-italic"/></svg></button>
      <button class="tb-btn" data-cmd="underline" title="Underline (⌘U)"><svg><use href="#ic-underline"/></svg></button>
      <span class="tb-sep"></span>
      <button class="tb-btn" data-cmd="insertUnorderedList" title="Bullet list"><svg><use href="#ic-list-ul"/></svg></button>
      <button class="tb-btn" data-cmd="insertOrderedList" title="Numbered list"><svg><use href="#ic-list-ol"/></svg></button>
      <span class="tb-sep"></span>
      <button class="tb-btn" id="linkBtn" title="Add link"><svg><use href="#ic-link"/></svg></button>
      <button class="tb-btn" id="mediaBtn" title="Insert media"><svg><use href="#ic-image"/></svg></button>
      <span class="spacer"></span>
      <button class="tb-btn" data-cmd="undo" title="Undo"><svg><use href="#ic-undo"/></svg></button>
      <button class="tb-btn" data-cmd="redo" title="Redo"><svg><use href="#ic-redo"/></svg></button>
    </div>
    <div class="editor-doc" id="editorDoc" contenteditable="true" spellcheck="true">${docInner}</div>
    <div class="editor-foot">
      <svg><use href="#ic-info"/></svg>
      <span class="grow">Stored as structured content. Media embeds reference a <span class="mono">file_id</span> only — no URLs are saved.</span>
    </div>
  </div>`;
}

/* ============================================================
   Detail editor (edit / create)
   ============================================================ */
function detailHTML(mode, t, opts = {}) {
  const isCreate = mode === 'create';
  const type = isCreate ? (opts.type || 'briefing_page') : t.type;
  const color = TYPES[type].color;
  const referenced = !isCreate && t.referenced;
  const archived = !isCreate && t.status === 'archived';
  const name = isCreate ? '' : t.name;

  const headStatus = archived
    ? `<span class="status-pill archived"><span class="sw"></span>Archived</span>`
    : `<span class="status-pill"><span class="sw"></span>Active</span>`;

  const refBadge = referenced
    ? `<span class="ref-badge"><svg><use href="#ic-link"/></svg>Used by ${t.refCount} guestlist${t.refCount === 1 ? '' : 's'}</span>` : '';

  const sub2 = isCreate
    ? `${typeBadge(type)}<span class="dotsep">·</span><span>Not saved yet</span>`
    : `${typeBadge(type)}<span class="dotsep">·</span><span>Updated ${t.updated}</span><span class="dotsep">·</span><span class="mono">${t.id}</span>${refBadge ? '<span class="dotsep">·</span>' + refBadge : ''}`;

  // type field: select (create or unreferenced) vs locked (referenced)
  const typeField = (referenced)
    ? `<button type="button" class="select-trigger disabled" disabled>
         <span class="val"><span class="tdot" style="background:${color}"></span>${TYPES[type].label}</span>
         <svg class="ch"><use href="#ic-lock"/></svg>
       </button>
       <span class="fwarn"><svg><use href="#ic-warn"/></svg><span>Type can’t be changed because this template is already used by a guestlist.</span></span>`
    : `<button type="button" class="select-trigger" id="typeSelectTrigger">
         <span class="val"><span class="tdot" style="background:${color}"></span><span id="typeSelVal">${TYPES[type].label}</span></span>
         <svg class="ch"><use href="#ic-chev-down"/></svg>
         <select id="typeSelect" style="position:absolute;inset:0;opacity:0;cursor:pointer">
           <option value="briefing_page" ${type === 'briefing_page' ? 'selected' : ''}>Briefing page</option>
           <option value="order_portal" ${type === 'order_portal' ? 'selected' : ''}>Order portal</option>
           <option value="order_email" ${type === 'order_email' ? 'selected' : ''}>Order email</option>
         </select>
       </button>
       <span class="fhelp">Choose where this template is used. Editable until the template is referenced.</span>`;

  const descVal = isCreate ? '' : esc(t.desc);
  const content = isCreate ? '<p class="ph">Start writing the template content…</p>' : (CONTENT[t.id] || '<p class="ph">Empty document</p>');

  // footer
  const archiveLink = archived
    ? `<button type="button" class="archive-link restore" id="footerArchive"><svg><use href="#ic-restore"/></svg>Restore template</button>`
    : (isCreate ? '' : `<button type="button" class="archive-link" id="footerArchive"><svg><use href="#ic-archive"/></svg>Archive template</button>`);
  const primaryLabel = isCreate ? 'Create template' : 'Save changes';

  return `
  <div class="card detail-card" id="detailCard">
    <div class="card-head" id="detailHead" style="--t-color:${color}">
      <span class="tpl-dot"></span>
      <div class="detail-head-meta">
        <div class="nm">
          <span id="dHeadName">${isCreate ? 'New template' : esc(name)}</span>
          ${headStatus}
        </div>
        <div class="sub2">${sub2}</div>
      </div>
      <div class="right" style="position:relative">
        <button class="row-act-btn" id="headMenuBtn" aria-label="Template actions" ${isCreate ? 'style="display:none"' : ''}><svg><use href="#ic-dots"/></svg></button>
        <div class="menu" id="headMenu">
          <div class="mi" data-act="copy-id"><svg><use href="#ic-copy"/></svg>Copy template ID</div>
          ${archived
            ? `<div class="mi sep-top ok" data-act="restore"><svg><use href="#ic-restore"/></svg>Restore template</div>`
            : `<div class="mi sep-top danger" data-act="archive"><svg><use href="#ic-archive"/></svg>Archive template</div>`}
        </div>
      </div>
    </div>

    ${archived ? `
    <div class="inline-notice warn" id="archivedTplNotice">
      <svg><use href="#ic-archive"/></svg>
      <div class="grow"><span class="lab">This template is archived.</span> Restore it to edit content or use it for new briefing pages.</div>
      <button class="btn xs" id="noticeRestore"><svg class="ic" style="width:11px;height:11px"><use href="#ic-restore"/></svg>Restore</button>
    </div>` : ''}

    <div class="tabbar" role="tablist" aria-label="Template sections">
      <button class="tab on" data-tab="details" role="tab" aria-selected="true">Details</button>
      <button class="tab" data-tab="content" role="tab" aria-selected="false">Content <span class="dirtydot"></span></button>
    </div>

    <div class="tab-body on" id="tabDetails">
      <div class="section" style="border-bottom:0">
        <div class="form-grid">
          <div class="field full" id="fieldName">
            <label class="flab" for="tplName">Name <span class="req">*</span><span class="count" id="nameCount">${name.length}/120</span></label>
            <input class="input" id="tplName" type="text" maxlength="120" value="${esc(name)}" placeholder="e.g. Standard briefing" data-dirty>
            <span class="fhelp">Required. Unique within this event and type.</span>
          </div>

          <div class="field">
            <label class="flab">Type <span class="req">*</span></label>
            ${typeField}
          </div>

          <div class="field">
            <label class="flab">Status</label>
            <div class="status-display">
              ${headStatus}
              <span class="grow"></span>
              ${archived
                ? `<button class="btn xs" id="statusToggle"><svg class="ic" style="width:11px;height:11px"><use href="#ic-restore"/></svg>Restore</button>`
                : (isCreate ? '<span class="fhelp" style="padding-right:8px">New templates start active.</span>'
                            : `<button class="btn xs" id="statusToggle"><svg class="ic" style="width:11px;height:11px"><use href="#ic-archive"/></svg>Archive</button>`)}
            </div>
            <span class="fhelp">Status changes through archive / restore — there is no hard delete.</span>
          </div>

          <div class="field full" id="fieldDesc">
            <label class="flab" for="tplDesc">Description<span class="count" id="descCount">${descVal.length}/500</span></label>
            <textarea class="textarea" id="tplDesc" rows="2" maxlength="500" placeholder="Optional. Helps your team recognise this template." data-dirty>${descVal}</textarea>
          </div>
        </div>

        <div class="advanced">
          <button type="button" class="adv-toggle" id="advToggle" aria-expanded="false" aria-controls="advBody">
            <svg class="chev"><use href="#ic-chev"/></svg>
            <span>Style configuration</span>
            <span style="color:var(--text-4);margin-left:6px">Optional JSON</span>
          </button>
          <div class="adv-body" id="advBody">
            <div class="field" id="fieldStyle">
              <label class="flab" for="tplStyle">styleConfiguration</label>
              <textarea class="textarea mono" id="tplStyle" rows="4" placeholder='{ "accent": "#5E6AD2" }' data-dirty>${isCreate ? '' : '{\n  "accent": "#5E6AD2",\n  "density": "comfortable"\n}'}</textarea>
              <span class="fhelp">Optional. Must be a JSON object. Consumed by future rendering — not interpreted here.</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="tab-body" id="tabContent">
      ${editorHTML(content, opts.mediaMode)}
    </div>

    <div class="form-actions" id="formActions">
      <span class="left-act">
        ${archiveLink}
        <span class="helper" id="formHelper">${isCreate ? 'Fill in the required fields to create.' : 'No unsaved changes.'}</span>
      </span>
      <button class="btn ghost" id="cancelBtn">Cancel</button>
      <button class="btn primary ${isCreate ? '' : 'is-disabled'}" id="saveBtn">${primaryLabel}</button>
    </div>
  </div>`;
}

/* ============================================================
   Detail "states": empty, not-found, error
   ============================================================ */
function detailStateHTML(kind) {
  if (kind === 'empty') {
    return `
    <div class="card">
      <div class="detail-state">
        <div class="ill"><svg><use href="#ic-templates"/></svg></div>
        <h3 class="et">No template selected</h3>
        <p class="ed">Select a template from the list to view or edit it, or create a new one.</p>
        <div class="acts"><button class="btn primary" id="emptyDetailNew"><svg class="ic"><use href="#ic-plus"/></svg>New template</button></div>
      </div>
    </div>`;
  }
  if (kind === 'not-found') {
    return `
    <div class="card">
      <div class="detail-state">
        <div class="ill"><svg><use href="#ic-doc"/></svg></div>
        <h3 class="et">Template not found</h3>
        <p class="ed">This template may have been removed, or the link is out of date. Pick another template from the list.</p>
        <div class="acts"><button class="btn" id="nfBack">Back to templates</button></div>
      </div>
    </div>`;
  }
  // error
  return `
  <div class="card">
    <div class="detail-state danger">
      <div class="ill"><svg><use href="#ic-warn"/></svg></div>
      <h3 class="et">Couldn’t load this template</h3>
      <p class="ed">Something went wrong fetching the template. Check your connection and try again.</p>
      <div class="acts"><button class="btn"><svg class="ic"><use href="#ic-refresh"/></svg>Retry</button></div>
    </div>
  </div>`;
}

/* ============================================================
   Guestlist briefing selector (integration)
   ============================================================ */
function glSelectorHTML(empty) {
  const briefingTemplates = TEMPLATES.filter(t => t.type === 'briefing_page' && t.status === 'active');
  const optionRows = briefingTemplates.map(t => `
    <div class="mi" data-tpl="${t.id}">
      <span class="tdot" style="width:8px;height:8px;border-radius:50%;background:${TYPES.briefing_page.color};flex:0 0 8px"></span>
      ${esc(t.name)}
    </div>`).join('');

  const selector = empty
    ? `<div class="empty-small">
         <h4 class="et">No briefing templates yet</h4>
         <p class="ed">Create a briefing page template for this event to attach it to a guestlist.</p>
         <button class="btn sm primary" id="glCreateTpl" style="margin-top:6px"><svg class="ic"><use href="#ic-plus"/></svg>New briefing template</button>
       </div>`
    : `<div style="display:flex;align-items:center;gap:8px">
         <button type="button" class="select-trigger" id="glTplTrigger" style="flex:1">
           <span class="val"><span class="tdot" style="background:${TYPES.briefing_page.color}"></span><span id="glTplVal">Standard briefing</span></span>
           <svg class="ch"><use href="#ic-chev-down"/></svg>
         </button>
         <button class="btn sm ghost" id="glTplClear" title="Clear selection"><svg class="ic"><use href="#ic-x"/></svg>Clear</button>
         <div class="menu" id="glTplMenu" style="left:18px;right:auto;top:auto;min-width:240px">
           <div class="menu-h">Active briefing templates</div>
           ${optionRows}
           <div class="mi sep-top" data-tpl=""><svg><use href="#ic-link-off"/></svg>No briefing template</div>
         </div>
       </div>
       <span class="fhelp" style="margin-top:8px;display:block">Only active briefing page templates from this event appear here. Writes <span style="font-family:var(--font-mono)">briefingTemplateId</span>.</span>`;

  return `
  <div class="card detail-card">
    <div class="card-head" style="--t-color:#7C5CE0">
      <span class="tpl-dot"></span>
      <div class="detail-head-meta">
        <div class="nm"><span>VIP Guests</span> <span class="status-pill"><span class="sw"></span>Active</span></div>
        <div class="sub2"><span>Guestlist detail</span><span class="dotsep">·</span><span>Showing the briefing template field</span></div>
      </div>
    </div>
    <div class="inline-notice"><svg><use href="#ic-info"/></svg><div class="grow">This field is added to the existing guestlist detail editor by the Templates module.</div></div>
    <div class="section" style="border-bottom:0">
      <div class="field">
        <label class="flab">Briefing template</label>
        ${selector}
      </div>
    </div>
  </div>`;
}

/* ============================================================
   Dirty tracking, tabs, editor wiring
   ============================================================ */
let dirty = false;
function setDirty(d) {
  dirty = d;
  document.body.dataset.mode = document.body.dataset.mode; // noop keep
  const helper = el('formHelper');
  const saveBtn = el('saveBtn');
  const contentTab = document.querySelector('.tab[data-tab="content"]');
  const isCreate = el('detailCard') && el('detailCard').querySelector('#saveBtn')?.textContent.includes('Create');
  if (!helper || !saveBtn) return;
  if (d) {
    helper.classList.add('dirty');
    helper.textContent = 'You have unsaved changes.';
    saveBtn.classList.remove('is-disabled');
    if (contentTab) contentTab.classList.add('has-dirty');
  } else {
    helper.classList.remove('dirty');
    helper.textContent = isCreate ? 'Fill in the required fields to create.' : 'No unsaved changes.';
    if (!isCreate) saveBtn.classList.add('is-disabled');
    if (contentTab) contentTab.classList.remove('has-dirty');
  }
}

function setActiveTab(name) {
  document.querySelectorAll('.tab').forEach(t => {
    const on = t.dataset.tab === name;
    t.classList.toggle('on', on);
    t.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  const td = el('tabDetails'), tc = el('tabContent');
  if (td) td.classList.toggle('on', name === 'details');
  if (tc) tc.classList.toggle('on', name === 'content');
}

function wireDetail() {
  // tabs
  document.querySelectorAll('.tab').forEach(t => {
    t.addEventListener('click', () => setActiveTab(t.dataset.tab));
  });
  // dirty inputs
  document.querySelectorAll('[data-dirty]').forEach(inp => {
    inp.addEventListener('input', () => setDirty(true));
  });
  // counters
  const nameInp = el('tplName'), nameCount = el('nameCount');
  if (nameInp && nameCount) nameInp.addEventListener('input', () => nameCount.textContent = `${nameInp.value.length}/120`);
  const descInp = el('tplDesc'), descCount = el('descCount');
  if (descInp && descCount) descInp.addEventListener('input', () => descCount.textContent = `${descInp.value.length}/500`);
  // advanced toggle
  const advT = el('advToggle'), advB = el('advBody');
  if (advT && advB) advT.addEventListener('click', () => {
    const open = advB.classList.toggle('open');
    advT.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  // type select
  const typeSel = el('typeSelect');
  if (typeSel) typeSel.addEventListener('change', () => {
    const val = typeSel.value;
    el('typeSelVal').textContent = TYPES[val].label;
    el('detailHead').style.setProperty('--t-color', TYPES[val].color);
    document.querySelector('#typeSelectTrigger .tdot').style.background = TYPES[val].color;
    setDirty(true);
  });
  // footer / header / notice actions
  ['footerArchive', 'statusToggle', 'noticeRestore'].forEach(id => {
    const b = el(id);
    if (b) b.addEventListener('click', () => {
      const t = TEMPLATES.find(x => x.id === activeId);
      if (!t) return;
      if (t.status === 'archived') { t.status = 'active'; toast('Template restored'); }
      else { t.status = 'archived'; toast('Template archived'); }
      renderList();
      applyState(t.status === 'archived' ? 'archived-tpl' : 'edit', { id: t.id });
    });
  });
  const headBtn = el('headMenuBtn'), headMenu = el('headMenu');
  if (headBtn && headMenu) headBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    closeAllMenus();
    headMenu.classList.toggle('show');
  });
  if (headMenu) headMenu.querySelectorAll('.mi').forEach(mi => {
    mi.addEventListener('click', () => {
      const act = mi.dataset.act;
      const t = TEMPLATES.find(x => x.id === activeId);
      closeAllMenus();
      if (act === 'copy-id') { toast('Template ID copied'); }
      else if (act === 'archive' && t) { t.status = 'archived'; renderList(); applyState('archived-tpl', { id: t.id }); toast('Template archived'); }
      else if (act === 'restore' && t) { t.status = 'active'; renderList(); applyState('edit', { id: t.id }); toast('Template restored'); }
    });
  });
  // cancel
  const cancel = el('cancelBtn');
  if (cancel) cancel.addEventListener('click', () => {
    if (dirty) { openDialog(); } else { toast('No changes'); }
  });
  const save = el('saveBtn');
  if (save) save.addEventListener('click', () => {
    if (save.classList.contains('is-disabled')) return;
    const isCreate = save.textContent.includes('Create');
    setDirty(false);
    toast(isCreate ? 'Template created' : 'Template updated');
  });

  wireEditor();
  wireGlSelector();
}

function wireEditor() {
  const doc = el('editorDoc');
  if (!doc) return;
  doc.addEventListener('input', () => setDirty(true));
  // toolbar commands (visual demo via execCommand)
  document.querySelectorAll('#editorToolbar .tb-btn[data-cmd]').forEach(b => {
    b.addEventListener('mousedown', (e) => e.preventDefault());
    b.addEventListener('click', () => {
      const cmd = b.dataset.cmd;
      try { document.execCommand(cmd, false, null); } catch (_) {}
      if (['bold', 'italic', 'underline'].includes(cmd)) {
        b.classList.toggle('on');
      }
      if (cmd !== 'undo' && cmd !== 'redo') setDirty(true);
      doc.focus();
    });
  });
  const blockSel = el('blockSelect');
  if (blockSel) {
    const sel = blockSel.querySelector('select');
    sel.addEventListener('change', () => {
      const tag = sel.value === 'p' ? 'P' : sel.value.toUpperCase();
      try { document.execCommand('formatBlock', false, tag); } catch (_) {}
      el('blockLabel').textContent = sel.options[sel.selectedIndex].text;
      setDirty(true);
      doc.focus();
    });
  }
  // link popover
  const linkBtn = el('linkBtn');
  if (linkBtn) linkBtn.addEventListener('click', () => {
    closeAllMenus();
    showLinkPop(linkBtn);
  });
  // media insert -> simulate uploading then resolve
  const mediaBtn = el('mediaBtn');
  if (mediaBtn) mediaBtn.addEventListener('click', () => {
    setActiveTab('content');
    insertUploadingMedia(doc);
    setDirty(true);
  });
  // media node actions (retry/remove/cancel)
  doc.querySelectorAll('.media-node .mf-act').forEach(b => {
    b.addEventListener('click', (e) => {
      e.preventDefault();
      const node = b.closest('.media-node');
      if (b.classList.contains('danger')) { node.remove(); setDirty(true); toast('Media removed'); }
      else if (b.title === 'Retry upload') { toast('Retrying upload…'); }
      else if (b.title === 'Cancel upload') { node.remove(); toast('Upload cancelled'); }
    });
  });
}

function insertUploadingMedia(doc) {
  const fig = document.createElement('figure');
  fig.className = 'media-node uploading';
  fig.setAttribute('contenteditable', 'false');
  fig.innerHTML = `
    <div class="media-canvas"><div class="mc-progress">
      <div class="mc-bar"><i style="width:8%"></i></div>
      <div class="mc-pct">Uploading photo.jpg — 8%</div>
    </div></div>
    <div class="media-foot">
      <span class="mf-name"><svg><use href="#ic-upload"/></svg>photo.jpg</span>
      <span class="grow"></span>
      <button class="mf-act" title="Cancel upload"><svg><use href="#ic-x"/></svg></button>
    </div>`;
  doc.appendChild(fig);
  let pct = 8;
  const bar = fig.querySelector('.mc-bar > i');
  const lab = fig.querySelector('.mc-pct');
  const iv = setInterval(() => {
    pct = Math.min(100, pct + 18);
    bar.style.width = pct + '%';
    lab.textContent = `Uploading photo.jpg — ${pct}%`;
    if (pct >= 100) {
      clearInterval(iv);
      fig.className = 'media-node';
      fig.innerHTML = `
        <div class="media-canvas"><div class="mc-inner">
          <div class="mc-icon"><svg><use href="#ic-image"/></svg></div>
          <div class="mc-label">Template media</div>
        </div></div>
        <div class="media-foot">
          <span class="mf-name"><svg><use href="#ic-image"/></svg>photo.jpg</span>
          <span class="mf-id">fil_${Math.random().toString(16).slice(2, 8)}</span>
          <span class="grow"></span>
          <button class="mf-act danger" title="Remove media"><svg><use href="#ic-trash"/></svg></button>
        </div>`;
      fig.querySelector('.mf-act').addEventListener('click', () => { fig.remove(); setDirty(true); toast('Media removed'); });
      toast('Media added');
    }
  }, 220);
}

let linkPop;
function showLinkPop(anchor) {
  if (!linkPop) {
    linkPop = document.createElement('div');
    linkPop.className = 'link-pop';
    linkPop.innerHTML = `<div class="lp-row"><input type="text" placeholder="Paste or type a URL"><button class="btn sm primary">Add</button></div>`;
    document.body.appendChild(linkPop);
    linkPop.querySelector('button').addEventListener('click', () => { linkPop.classList.remove('show'); toast('Link added'); setDirty(true); });
  }
  const r = anchor.getBoundingClientRect();
  linkPop.style.left = r.left + 'px';
  linkPop.style.top = (r.bottom + 6) + 'px';
  linkPop.classList.add('show');
  setTimeout(() => linkPop.querySelector('input').focus(), 0);
}

function wireGlSelector() {
  const trig = el('glTplTrigger'), menu = el('glTplMenu');
  if (trig && menu) {
    trig.addEventListener('click', (e) => { e.stopPropagation(); closeAllMenus(); menu.classList.toggle('show'); });
    menu.querySelectorAll('.mi').forEach(mi => mi.addEventListener('click', () => {
      const id = mi.dataset.tpl;
      const t = TEMPLATES.find(x => x.id === id);
      el('glTplVal').textContent = t ? t.name : 'No briefing template';
      closeAllMenus();
      toast(t ? 'Briefing template set' : 'Briefing template cleared');
    }));
  }
  const clear = el('glTplClear');
  if (clear) clear.addEventListener('click', () => { el('glTplVal').textContent = 'No briefing template'; toast('Briefing template cleared'); });
  const createTpl = el('glCreateTpl');
  if (createTpl) createTpl.addEventListener('click', () => applyState('create'));
}

/* ============================================================
   Menus + dialog + toast
   ============================================================ */
const rowMenu = el('rowMenu');
function closeAllMenus() {
  if (rowMenu) rowMenu.style.display = 'none';
  document.querySelectorAll('.menu.show').forEach(m => m.classList.remove('show'));
  document.querySelectorAll('[aria-expanded="true"].row-act-btn').forEach(b => b.setAttribute('aria-expanded', 'false'));
  if (linkPop) linkPop.classList.remove('show');
}
document.addEventListener('click', (e) => {
  if (e.target.closest('.menu') || e.target.closest('[data-row-menu]') || e.target.closest('#headMenuBtn') || e.target.closest('#glTplTrigger') || e.target.closest('.link-pop') || e.target.closest('#linkBtn')) return;
  closeAllMenus();
});
document.addEventListener('click', (e) => {
  const trigger = e.target.closest('[data-row-menu]');
  if (!trigger) return;
  const row = trigger.closest('.tpl-row');
  const t = TEMPLATES.find(x => x.id === row.dataset.id);
  closeAllMenus();
  const isArch = t.status === 'archived';
  el('rowArchiveMi').style.display = isArch ? 'none' : '';
  el('rowRestoreMi').style.display = isArch ? '' : 'none';
  const r = trigger.getBoundingClientRect();
  rowMenu.style.display = 'block';
  rowMenu.style.left = (r.right - rowMenu.offsetWidth) + 'px';
  rowMenu.style.top = (r.bottom + 4) + 'px';
  rowMenu.dataset.id = row.dataset.id;
});
rowMenu.querySelectorAll('.mi').forEach(mi => mi.addEventListener('click', () => {
  const id = rowMenu.dataset.id;
  const t = TEMPLATES.find(x => x.id === id);
  const act = mi.dataset.act;
  closeAllMenus();
  if (act === 'edit') { activeId = id; renderList(); applyState(t.status === 'archived' ? 'archived-tpl' : 'edit', { id }); }
  else if (act === 'copy-id') toast('Template ID copied');
  else if (act === 'archive') { t.status = 'archived'; activeId = id; renderList(); applyState('archived-tpl', { id }); toast('Template archived'); }
  else if (act === 'restore') { t.status = 'active'; activeId = id; renderList(); applyState('edit', { id }); toast('Template restored'); }
}));

function openDialog() { el('dlgScrim').classList.add('show'); }
function closeDialog() { el('dlgScrim').classList.remove('show'); }
el('dlgKeep').addEventListener('click', closeDialog);
el('dlgDiscard').addEventListener('click', () => { closeDialog(); setDirty(false); toast('Changes discarded'); });

let toastTimer;
function toast(msg) {
  const wrap = el('toastWrap');
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `<span class="tk"><svg><use href="#ic-check"/></svg></span>${esc(msg)}`;
  wrap.appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 220); }, 2200);
}

/* ============================================================
   State machine
   ============================================================ */
const STATE_LABELS = {
  edit: 'Edit · Standard briefing', dirty: 'Unsaved changes', content: 'Content editor',
  create: 'Create · /new', empty: 'Empty', 'not-found': 'Not found',
  'media-uploading': 'Media · uploading', 'media-error': 'Media · error',
  'list-empty': 'No templates', 'list-filtered': 'No results', loading: 'Loading', 'list-error': 'Load failed',
  referenced: 'Type locked', 'archived-tpl': 'Archived template', errors: 'Validation gallery',
  readonly: 'View-only', 'access-limited': 'Access limited', 'archived-event': 'Archived event',
  'gl-selector': 'Briefing selector', 'gl-selector-empty': 'Briefing selector · empty',
};

function show(node, on) { if (node) node.style.display = on ? '' : 'none'; }

function applyState(s, opts = {}) {
  el('stateLabel').textContent = STATE_LABELS[s] || s;
  if (el('stateSelect').value !== s) el('stateSelect').value = s;
  closeAllMenus();
  closeDialog();
  document.body.dataset.ro = '0';

  // reset chrome
  show(el('archivedBanner'), false);
  show(el('readonlyBanner'), false);
  show(el('errGallery'), false);
  show(el('listCard'), true);
  show(el('rightCol'), true);
  el('newTplBtn').classList.remove('is-disabled');

  // list visibility
  show(el('tplList'), true);
  show(el('tplListSkel'), false);
  show(el('tplListEmpty'), false);
  show(el('listToolbar'), true);

  const right = el('rightCol');

  // pick the active template
  const id = opts.id || activeId;
  const tpl = TEMPLATES.find(t => t.id === id) || TEMPLATES[0];

  switch (s) {
    case 'edit':
      activeId = tpl.id; renderList();
      right.innerHTML = detailHTML('edit', tpl);
      wireDetail(); setActiveTab('details'); setDirty(false);
      break;
    case 'dirty':
      right.innerHTML = detailHTML('edit', tpl);
      wireDetail(); setActiveTab('details'); setDirty(true);
      break;
    case 'content':
      right.innerHTML = detailHTML('edit', tpl);
      wireDetail(); setActiveTab('content'); setDirty(false);
      break;
    case 'create':
      activeId = null; renderList();
      right.innerHTML = detailHTML('create', null, { type: 'briefing_page' });
      wireDetail(); setActiveTab('details'); setDirty(false);
      break;
    case 'empty':
      activeId = null; renderList();
      right.innerHTML = detailStateHTML('empty');
      el('emptyDetailNew')?.addEventListener('click', () => applyState('create'));
      break;
    case 'not-found':
      activeId = null; renderList();
      right.innerHTML = detailStateHTML('not-found');
      el('nfBack')?.addEventListener('click', () => applyState('edit', { id: 'tpl_3kf9' }));
      break;
    case 'media-uploading':
      right.innerHTML = detailHTML('edit', tpl, { mediaMode: 'uploading' });
      wireDetail(); setActiveTab('content'); setDirty(true);
      break;
    case 'media-error':
      right.innerHTML = detailHTML('edit', tpl, { mediaMode: 'error' });
      wireDetail(); setActiveTab('content'); setDirty(true);
      break;
    case 'referenced': {
      const refTpl = TEMPLATES.find(t => t.referenced) || tpl;
      activeId = refTpl.id; renderList();
      right.innerHTML = detailHTML('edit', refTpl);
      wireDetail(); setActiveTab('details'); setDirty(false);
      break;
    }
    case 'archived-tpl': {
      const at = TEMPLATES.find(t => t.id === id && t.status === 'archived') || TEMPLATES.find(t => t.status === 'archived');
      activeId = at.id; renderList();
      right.innerHTML = detailHTML('edit', at);
      wireDetail(); setActiveTab('details'); setDirty(false);
      break;
    }
    case 'list-empty':
      show(el('tplList'), false); show(el('tplListEmpty'), true);
      el('listEmptyTitle').textContent = 'No templates yet';
      el('listEmptyDesc').textContent = 'Create your first template to store briefing page, order portal, or order email content for this event.';
      show(el('listEmptyBtnWrap'), true);
      right.innerHTML = detailStateHTML('empty');
      el('emptyDetailNew')?.addEventListener('click', () => applyState('create'));
      break;
    case 'list-filtered':
      show(el('tplList'), false); show(el('tplListEmpty'), true);
      el('listEmptyIll').innerHTML = '<svg><use href="#ic-search"/></svg>';
      el('listEmptyTitle').textContent = 'No templates found';
      el('listEmptyDesc').textContent = 'Try another search or change the status and type filters.';
      show(el('listEmptyBtnWrap'), false);
      right.innerHTML = detailStateHTML('empty');
      break;
    case 'loading':
      show(el('tplList'), false); show(el('tplListSkel'), true);
      right.innerHTML = `<div class="card"><div class="detail-state"><div class="ill sk" style="border:0"></div><span class="sk" style="height:14px;width:160px"></span><span class="sk" style="height:11px;width:240px;margin-top:4px"></span></div></div>`;
      break;
    case 'list-error':
      show(el('tplList'), false); show(el('tplListEmpty'), true);
      el('tplListEmpty').classList.add('danger');
      el('listEmptyIll').innerHTML = '<svg><use href="#ic-warn"/></svg>';
      el('listEmptyTitle').textContent = 'Couldn’t load templates';
      el('listEmptyDesc').textContent = 'Something went wrong. Check your connection and try again.';
      el('listEmptyBtnWrap').innerHTML = '<button class="btn"><svg class="ic"><use href="#ic-refresh"/></svg>Retry</button>';
      show(el('listEmptyBtnWrap'), true);
      right.innerHTML = detailStateHTML('error');
      break;
    case 'errors':
      activeId = tpl.id; renderList();
      right.innerHTML = detailHTML('edit', tpl);
      wireDetail(); setActiveTab('details'); setDirty(true);
      // surface a field error on name
      el('fieldName').classList.add('is-error');
      el('tplName').value = 'Standard briefing';
      el('fieldName').querySelector('.fhelp').insertAdjacentHTML('afterend',
        '<span class="ferr"><svg><use href="#ic-warn"/></svg>A briefing page template named “Standard briefing” already exists.</span>');
      show(el('errGallery'), true);
      break;
    case 'readonly':
      document.body.dataset.ro = '1';
      show(el('readonlyBanner'), true);
      right.innerHTML = detailHTML('edit', tpl);
      wireDetail(); setActiveTab('details'); setDirty(false);
      // strip mutating footer
      el('formActions').innerHTML = '<span class="left-act"><span class="helper" style="display:inline-flex;align-items:center;gap:6px"><svg width="12" height="12" style="color:var(--text-3)"><use href="#ic-eye"/></svg>View-only — you don’t have permission to manage templates.</span></span>';
      break;
    case 'access-limited':
      right.innerHTML = '';
      show(el('listCard'), false);
      show(el('rightCol'), false);
      el('newTplBtn').classList.add('is-disabled');
      el('mainGrid').innerHTML = `
        <div class="card" style="grid-column:1/-1">
          <div class="detail-state">
            <div class="ill"><svg><use href="#ic-lock"/></svg></div>
            <h3 class="et">You don’t have access to this event</h3>
            <p class="ed">Viewing templates requires the <b>event.view</b> permission. Ask an event manager to grant you access.</p>
          </div>
        </div>`;
      break;
    case 'archived-event':
      document.body.dataset.ro = '1';
      show(el('archivedBanner'), true);
      el('newTplBtn').classList.add('is-disabled');
      right.innerHTML = detailHTML('edit', tpl);
      wireDetail(); setActiveTab('details'); setDirty(false);
      el('formActions').innerHTML = '<span class="left-act"><span class="helper" style="display:inline-flex;align-items:center;gap:6px"><svg width="12" height="12" style="color:var(--warn)"><use href="#ic-archive"/></svg>Event archived — templates are read-only.</span></span>';
      break;
    case 'gl-selector':
      right.innerHTML = glSelectorHTML(false);
      wireGlSelector();
      break;
    case 'gl-selector-empty':
      right.innerHTML = glSelectorHTML(true);
      wireGlSelector();
      break;
  }

  // reset list-empty extras that some states mutate
  if (s !== 'list-filtered' && s !== 'list-error' && s !== 'list-empty') {
    el('tplListEmpty').classList.remove('danger');
    el('listEmptyIll').innerHTML = '<svg><use href="#ic-templates"/></svg>';
    el('listEmptyBtnWrap').innerHTML = '<button class="btn primary" id="emptyNewBtn"><svg class="ic"><use href="#ic-plus"/></svg>New template</button>';
  }
}

/* ============================================================
   Boot
   ============================================================ */
el('stateSelect').addEventListener('change', (e) => applyState(e.target.value));
el('newTplBtn').addEventListener('click', () => { if (!el('newTplBtn').classList.contains('is-disabled')) applyState('create'); });
document.addEventListener('click', (e) => {
  if (e.target.closest('#emptyNewBtn')) applyState('create');
});
// status filter segment
document.querySelectorAll('#listToolbar .seg button').forEach((b, i) => {
  b.addEventListener('click', () => {
    document.querySelectorAll('#listToolbar .seg button').forEach(x => { x.classList.remove('on'); x.setAttribute('aria-selected', 'false'); });
    b.classList.add('on'); b.setAttribute('aria-selected', 'true');
    statusFilter = ['active', 'archived', 'all'][i];
    renderList();
  });
});
// type filter
el('typeFilter').querySelector('select').addEventListener('change', (e) => {
  el('typeFilterLabel').textContent = e.target.options[e.target.selectedIndex].text;
});
// sidebar toggle (mobile)
el('sbToggle')?.addEventListener('click', () => { el('sb').classList.toggle('open'); el('sbScrim').classList.toggle('show'); });
el('sbScrim')?.addEventListener('click', () => { el('sb').classList.remove('open'); el('sbScrim').classList.remove('show'); });

renderList();
applyState('edit');
