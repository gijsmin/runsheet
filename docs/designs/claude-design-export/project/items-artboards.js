/* items-artboards.js — v4. Quantity-first operational model: duplicate
   quantities always grouped, no "instance" language, individual copies are
   progressive disclosure, multi-assignment drafts, smart date controls.
   Depends on window.IR. Exposes window.ARTBOARDS. */
(function(){
const R = window.IR;
const { SVG, catIc, GROUPS, groupById, dateMini, qtyPill, dotLabel, moreBtn,
        dateCombo, dateChips, dateFixed, ISSUE_LABEL, APPR_LABEL, variantLabel,
        groupState, downloadAction, infoBtn, detailPane, quickFields, relatedSection, recentActivity } = R;

/* ───────── grouped row (Overview + Items) ───────── */
function groupRow(g, o){
  o = o || {};
  const caret = o.caret ? '<span class="ix-caret' + (o.open ? ' open' : '') + '">' + SVG.caret + '</span>' : '';
  const right = '<div class="ix-right">' + groupState(g) + downloadAction(g) + (o.overview ? infoBtn() : '') + moreBtn() + '</div>';
  return '<div class="ix v2' + (o.caret ? ' has-caret' : '') + (o.attention && g.attention ? ' attention' : '') + (o.open ? ' open' : '') + '">' +
    caret + catIc(g.cat) +
    '<div class="ix-main"><div class="ix-name-line"><span class="ix-name">' + g.name + '</span>' + (g.qty>1 ? qtyPill(g.qty) : '') + '</div>' +
      '<div class="ix-sub">' + g.cat + ' · ' + g.variant + ' <span class="dot-sep">·</span> ' + dateMini(g.date) + '</div></div>' +
    right + '</div>';
}

/* ───────── individual copies (disclosure only) ───────── */
function copyState(c){
  if (c.issue==='issued' || c.issue==='downloaded' || c.issue==='scanned')
    return '<span class="ok">Issued ' + (c.issuedAt ? c.issuedAt.split(',')[0] : '') + ' by ' + c.issuedBy + '</span>';
  return ISSUE_LABEL[c.issue];
}
function copyRow(label, c){
  return '<div class="copy-row"><span class="copy-lab">' + label + '</span><span class="copy-state">' + copyState(c) + '</span>' +
    (c.dl==='yes' ? '<button class="ix-dl" title="Download">' + SVG.download + '</button>' : '') + '</div>';
}
function indivList(g){
  const noun = g.cat==='Meal' ? 'voucher' : g.cat==='Ticket' ? 'ticket' : 'copy';
  const Head = g.cat==='Meal' ? 'Individual vouchers' : g.cat==='Ticket' ? 'Individual tickets' : 'Individual copies';
  const Noun = noun.charAt(0).toUpperCase() + noun.slice(1);
  const rows = g.copies.map(function(c,i){ return copyRow(Noun + ' ' + (i+1), c); }).join('');
  return '<div class="indiv-h">' + Head + '</div>' + rows;
}

/* ───────── Overview preview ───────── */
function ovSummary(){
  return '<div class="isum"><b>5 assigned items</b> · 6 quantities · <span class="att-warn">2 need review</span> · 3 issued · 3 downloadable</div>';
}
function assignedPreview(){
  return '<div data-section="assigned-items">' +
    '<div class="dp-sec-h">Assigned items<span class="grow"></span>' +
      '<span class="actlink">' + SVG.plus + ' Assign item</span><span class="sep">·</span><span class="actlink">View all</span></div>' +
    ovSummary() +
    '<div class="aitems">' +
      groupRow(groupById('g_cred'), { overview:true, attention:true }) +
      groupRow(groupById('g_vwr'),  { overview:true, attention:true }) +
      groupRow(groupById('g_park'), { overview:true }) +
      groupRow(groupById('g_wtix'), { overview:true }) +
      '<button class="aitems-foot">View all assigned items ' + SVG.caret + '</button>' +
    '</div></div>';
}
const ab1 = function(){
  return detailPane('Overview', '<div class="dp-body">' + quickFields() + assignedPreview() + relatedSection() + recentActivity() + '</div>');
};

/* ───────── Items tab scaffold ───────── */
function itabTools(){
  return '<div class="itab-tools">' +
    '<div class="tb-search"><span class="ic-l">' + SVG.search + '</span><input placeholder="Search assigned items…" readonly></div>' +
    '<button class="btn primary sm">' + SVG.plus + ' Assign</button></div>';
}
function itabChips(){
  const chips = [['All','',true],['Needs review','2'],['Approved','4'],['Issued','3'],['Downloadable','3']];
  return '<div class="itab-chips">' + chips.map(function(c){
    return '<button class="fchip' + (c[2] ? ' on' : '') + '">' + c[0] + (c[1] ? '<span class="ct">' + c[1] + '</span>' : '') + '</button>';
  }).join('') +
  '<button class="fchip">Date<span class="ch" style="opacity:.6">' + SVG.chev + '</span></button>' +
  '<button class="fchip">More<span class="ch" style="opacity:.6">' + SVG.chev + '</span></button></div>';
}
function itabSummary(html){
  return '<div class="itab-sum">' + (html || 'Showing <b>5</b> assigned items · <b>6</b> total quantities · <b>2</b> need review · <b>3</b> issued') + '</div>';
}
const STD = ['g_cred','g_vwr','g_bwr','g_park','g_wtix'];
function itabList(o){
  o = o || {};
  let html = '<div class="itab-list">';
  STD.forEach(function(id){
    const g = groupById(id);
    const open = o.openId === id;
    html += groupRow(g, { caret:true, attention:true, open:open });
    if (open && o.openType === 'expand') html += '<div class="indiv">' + indivList(g) + '</div>';
    if (open && o.openType === 'detail') html += (g.qty>1 ? groupDetail(g) : singleDetail(g));
    if (open && o.openType === 'edit')   html += inlineEdit(g);
  });
  return html + '</div>';
}
function itemsTab(o, summaryHtml){
  return '<div class="itab">' + itabTools() + itabChips() + itabSummary(summaryHtml) + itabList(o) + '</div>';
}
const ab2 = function(){ return detailPane('Items', itemsTab({})); };
const ab3 = function(){ return detailPane('Items', itemsTab({ openId:'g_wtix', openType:'expand' })); };

/* ───────── Items — high quantity (Meal voucher ×20) ───────── */
function mealExpand(g){
  const notIssued = g.qty - g.issuedCount;
  let rows = '';
  for (let i=1; i<=5; i++) rows += copyRow('Voucher ' + i, { issue:'issued', issuedAt:'Jun 15', issuedBy:'Jules R.', dl:'yes' });
  return '<div class="indiv">' +
    '<div class="qcounts">' +
      '<span class="qc"><b>' + g.qty + '</b> <span class="lab">assigned</span></span>' +
      '<span class="qc"><b>' + g.issuedCount + '</b> <span class="lab">issued</span></span>' +
      '<span class="qc"><b>' + notIssued + '</b> <span class="lab">not issued</span></span>' +
      '<span style="flex:1"></span><button class="ix-dl wide">' + SVG.download + 'Download all</button>' +
    '</div>' +
    '<div class="indiv-h">Individual vouchers</div>' + rows +
    '<div class="indiv-more">Show 15 more ' + SVG.chev + '</div></div>';
}
const ab4 = function(){
  const sum = 'Showing <b>6</b> assigned items · <b>26</b> total quantities · <b>2</b> need review · <b>17</b> issued';
  let html = '<div class="itab">' + itabTools() + itabChips() + itabSummary(sum) + '<div class="itab-list">';
  STD.forEach(function(id){ html += groupRow(groupById(id), { caret:true, attention:true }); });
  const meal = groupById('g_meal');
  html += groupRow(meal, { caret:true, open:true }) + mealExpand(meal);
  html += '</div></div>';
  return detailPane('Items', html);
};

/* ───────── Items — detail (single + grouped) ───────── */
function singleDetail(g){
  const issued = g.issue==='issued' ? 'Issued · ' + g.issuedAt + ' by ' + g.issuedBy : ISSUE_LABEL[g.issue];
  const dl = g.dl==='yes' ? 'Available <span class="dl-link">' + SVG.download + 'Download</span>'
           : g.dl==='after' ? '<span style="color:var(--text-muted)">Available after approval</span>'
           : '<span style="color:var(--text-muted)">Not downloadable</span>';
  return '<div class="detl"><dl>' +
    '<dt>Item</dt><dd>' + g.name + '</dd>' +
    '<dt>Quantity</dt><dd>' + g.qty + '</dd>' +
    '<dt>Category</dt><dd>' + g.cat + '</dd>' +
    '<dt>Variant</dt><dd>' + g.variant + '</dd>' +
    '<dt>Date</dt><dd>' + g.date + '</dd>' +
    '<dt>Approval</dt><dd>' + dotLabel(g.appr, APPR_LABEL[g.appr]) + (g.approvedBy ? ' <span style="color:var(--text-muted)">· ' + g.approvedBy + '</span>' : '') + '</dd>' +
    (g.requested ? '<dt>Requested</dt><dd>' + g.requested + '</dd>' : '') +
    '<dt>Issue status</dt><dd>' + issued + ' <span class="ro-tag">read-only</span></dd>' +
    '<dt>Download</dt><dd>' + dl + '</dd></dl>' +
    '<div class="detl-foot"><button class="btn sm">' + SVG.edit + ' Edit assignment</button>' +
      (g.dl==='yes' ? '<button class="btn sm">' + SVG.download + ' Download</button>' : '') +
      '<button class="btn sm ghost">More</button></div></div>';
}
function groupDetail(g){
  return '<div class="detl"><dl>' +
    '<dt>Item</dt><dd>' + g.name + '</dd>' +
    '<dt>Quantity</dt><dd>' + g.qty + '</dd>' +
    '<dt>Category</dt><dd>' + g.cat + '</dd>' +
    '<dt>Variant</dt><dd>' + g.variant + '</dd>' +
    '<dt>Date</dt><dd>' + g.date + '</dd>' +
    '<dt>Approval</dt><dd>' + dotLabel(g.appr, APPR_LABEL[g.appr]) + '</dd>' +
    '<dt>Issue status</dt><dd>' + g.issuedCount + ' issued <span class="ro-tag">read-only</span></dd>' +
    '<dt>Download</dt><dd>' + g.qty + ' available</dd></dl>' +
    '<div style="margin-top:4px">' + indivList(g) + '</div>' +
    '<div class="detl-foot"><button class="btn sm">' + SVG.edit + ' Edit assignment</button>' +
      '<button class="btn sm">' + SVG.download + ' Download all</button>' +
      '<button class="btn sm ghost">More</button></div></div>';
}
const ab5 = function(){ return detailPane('Items', itemsTab({ openId:'g_park', openType:'detail' })); };
const ab6 = function(){ return detailPane('Items', itemsTab({ openId:'g_wtix', openType:'detail' })); };

/* ───────── Items — compact inline edit ───────── */
function inlineEdit(g){
  return '<div class="editc">' +
    '<div class="er"><span class="k">' + variantLabel(g.cat) + '</span><select class="isel"><option>Tier 1 · Backstage A · Riser</option><option>Tier 1 · Backstage A</option><option>Tier 2 · Backstage B</option></select></div>' +
    '<div class="er top"><span class="k" style="padding-top:5px">Date</span>' + dateChips(['Weekend','Sat Jun 20','Sun Jun 21'], g.date) + '</div>' +
    '<div class="er"><span class="k">Approval</span><select class="isel"><option>Pending review</option><option>Approved</option><option>Declined</option><option>Revoked</option></select></div>' +
    '<div class="er"><span class="k">Issue status</span><span class="er-ro">' + ISSUE_LABEL[g.issue] + '<span class="ro-tag">read-only</span></span></div>' +
    '<div class="ef"><span class="helper">' + SVG.info + ' Changes will be logged</span><div class="grow"></div>' +
      '<button class="btn sm ghost">Cancel</button><button class="btn sm primary">Save changes</button></div></div>';
}
const ab7 = function(){
  const sum = '<div class="itab-sum" style="color:var(--status-pending)">' + SVG.edit + ' Editing VIP credential — unsaved changes</div>';
  return detailPane('Items', '<div class="itab">' + itabTools() + itabChips() + sum + itabList({ openId:'g_cred', openType:'edit' }) + '</div>');
};

/* ───────── Assign modal ───────── */
function fchip(label, ct, on){ return '<button class="fchip' + (on?' on':'') + '">' + label + (ct?'<span class="ct">'+ct+'</span>':'') + '</button>'; }
function tmplRow(name, cat, sub, on){
  return '<div class="tmpl' + (on?' on':'') + '">' + catIc(cat) +
    '<div><div class="tnm">' + name + '</div>' + (sub ? '<div class="tsub">' + sub + '</div>' : '') + '</div>' +
    '<span class="tcheck">' + SVG.check + '</span></div>';
}
function recentChip(name, cat){ return '<button class="recent-chip">' + catIc(cat) + name + '</button>'; }
function stepper(v){ return '<span class="stepper"><button>' + SVG.minus + '</button><span class="val">' + v + '</span><button>' + SVG.plus + '</button></span>'; }
function pluralName(name, n){ return n>1 ? name + 's' : name; }
function nounAssign(cat, n){ const m={Ticket:'ticket',Meal:'voucher',Wristband:'wristband',Parking:'parking pass',Credential:'credential'}; const b=m[cat]||'item'; return n + ' ' + b + (n>1?'s':''); }

function pickerList(group, selected){
  if (group === 'Meals') return '<div class="assign-grouplabel">Meals / vouchers</div><div class="tmpl-list">' +
    tmplRow('Meal voucher','Meal','Per-day · 20 event days', selected==='Meal voucher') +
    tmplRow('Hospitality voucher','Meal','Hospitality deck', selected==='Hospitality voucher') +
    tmplRow('Drink voucher','Meal','', selected==='Drink voucher') + '</div>';
  return '<div class="assign-grouplabel">Tickets</div><div class="tmpl-list">' +
    tmplRow('Weekend Ticket','Ticket','Multi-day · General Admission', selected==='Weekend Ticket') +
    tmplRow('Saturday Ticket','Ticket','Single day · Sat Jun 20', selected==='Saturday Ticket') +
    tmplRow('Sunday Ticket','Ticket','Single day · Sun Jun 21', selected==='Sunday Ticket') + '</div>';
}
function assignPicker(o){
  const cats = o.cat==='Meal'
    ? fchip('All','') + fchip('Tickets','5') + fchip('Parking','5') + fchip('Wristbands','5') + fchip('Meals','4', true)
    : fchip('All','',true) + fchip('Credentials','5') + fchip('Tickets','5') + fchip('Parking','5') + fchip('Wristbands','5');
  return '<div class="assign-pick">' +
    '<div class="assign-search tb-search"><span class="ic-l">' + SVG.search + '</span><input placeholder="Search 24 item templates…" readonly></div>' +
    '<div class="assign-cats">' + cats + '</div>' +
    (o.mode==='select' ? '<div class="assign-grouplabel">Recently used</div><div class="recent-row" style="margin-bottom:4px">' +
      recentChip('Weekend Ticket','Ticket') + recentChip('VIP credential','Credential') + recentChip('Weekend Parking Ticket','Parking') + '</div>' : '') +
    pickerList(o.cat==='Meal' ? 'Meals' : 'Tickets', o.template) + '</div>';
}
function dateField(o){
  if (o.dateMode === 'fixed')  return '<div class="cfg-row"><span class="k">Date</span>' + dateFixed(o.dateVal) + '</div>';
  if (o.dateMode === 'chips')  return '<div class="cfg-row top"><span class="k" style="padding-top:5px">Date</span><div>' + dateChips(['Weekend','Sat Jun 20','Sun Jun 21','Custom…'], o.dateVal) + '<div style="font-size:10.5px;color:var(--text-quiet);margin-top:7px">Only this item’s valid dates are shown.</div></div></div>';
  if (o.dateMode === 'search') return '<div class="cfg-row cfg-combo top"><span class="k" style="padding-top:6px">Date</span><div>' + dateCombo(o.dateVal || 'Select a day…', true, true) + '</div></div>';
  return '';
}
function assignConfig(o){
  if (o.mode === 'select') return '<div class="assign-empty"><div class="ic">' + SVG.search + '</div>Select an item template above to configure it.</div>';
  const vlabel = variantLabel(o.cat);
  const variantOpts = o.cat==='Meal' ? '<option>Catering deck</option><option>Hospitality</option>' : '<option>General Admission</option><option>Reserved Seating</option>';
  const sum = '<div class="assign-sum">' + SVG.check + o.qty + ' ' + pluralName(o.template, o.qty) + ' will be assigned</div>';
  const passive = '<div class="passive"><i class="d"></i>New items will be pending review (event default)</div>';
  const dateGap = o.dateMode==='search' ? '<div style="height:150px"></div>' : '';
  return '<div class="assign-config v2">' +
    '<div class="assign-config-h">' + catIc(o.cat) + '<span class="nm">' + o.template + '</span><span class="grow"></span></div>' +
    '<div class="cfg-row"><span class="k">' + vlabel + '</span><select class="isel">' + variantOpts + '</select></div>' +
    dateField(o) +
    '<div class="cfg-row"><span class="k">Quantity</span>' + stepper(o.qty) + '</div>' +
    dateGap + sum + passive + '</div>';
}
function draftBlock(){
  const line = function(qn, name, cat, meta){
    return '<div class="draft-line">' + catIc(cat) +
      '<div><div class="dl-nm"><span class="qn">' + qn + '× </span>' + name + '</div><div class="dl-meta">' + meta + '</div></div>' +
      '<div class="dl-acts"><button class="da" title="Edit">' + SVG.edit + '</button><button class="da" title="Remove">' + SVG.x + '</button></div></div>';
  };
  return '<div class="draft"><div class="draft-h">Assignments to add<span class="ct">4</span></div>' +
    line(2,'Weekend Ticket','Ticket','Weekend · General Admission') +
    line(1,'VIP Wristband','Wristband','Sun Jun 21 · VIP Area') +
    line(1,'Weekend Parking Ticket','Parking','Weekend · Lot A') +
    '<button class="draft-add">' + SVG.plus + ' Add another item</button></div>';
}
function assignModal(o){
  o = o || {};
  let foot;
  if (o.mode === 'select') foot = '<span style="font-size:11.5px;color:var(--text-muted)">Pick an item to begin</span><div class="grow"></div><button class="btn">Cancel</button><button class="btn primary disabled" disabled>Assign</button>';
  else if (o.mode === 'multi') foot = '<span style="font-size:11.5px;color:var(--text-muted)">4 items · will be pending review</span><div class="grow"></div><button class="btn">Cancel</button><button class="btn primary">Assign 4 items</button>';
  else foot = '<div class="grow"></div><button class="btn ghost">Add another item</button><button class="btn primary">Assign ' + nounAssign(o.cat, o.qty) + '</button>';
  const body = o.mode === 'multi'
    ? assignPicker({ mode:'multi', cat:o.cat }) + draftBlock()
    : assignPicker(o) + assignConfig(o);
  return '<div class="assign-scrim"><div class="assign-modal">' +
    '<div class="assign-head"><div><div class="ttl">Assign item</div><div class="sub">to Lina Brandt · AT-1248</div></div>' +
      '<div class="grow"></div><button class="assign-x">' + SVG.x + '</button></div>' +
    '<div class="assign-body">' + body + '</div>' +
    '<div class="assign-foot">' + foot + '</div></div></div>';
}
const ab8  = function(){ return detailPane('Items', itemsTab({}), { overlay: assignModal({ mode:'select', cat:'Ticket' }), minH: 860 }); };
const ab9  = function(){ return detailPane('Items', itemsTab({}), { overlay: assignModal({ mode:'single', template:'Weekend Ticket', cat:'Ticket', dateMode:'chips', dateVal:'Weekend', qty:2 }), minH: 960 }); };
const ab10 = function(){ return detailPane('Items', itemsTab({}), { overlay: assignModal({ mode:'multi', cat:'Ticket' }), minH: 880 }); };
const ab11 = function(){ return detailPane('Items', itemsTab({}), { overlay: assignModal({ mode:'single', template:'Weekend Ticket', cat:'Ticket', dateMode:'chips', dateVal:'Sat Jun 20', qty:1 }), minH: 940 }); };
const ab12 = function(){ return detailPane('Items', itemsTab({}), { overlay: assignModal({ mode:'single', template:'Meal voucher', cat:'Meal', dateMode:'search', dateVal:'', qty:20 }), minH: 1020 }); };

/* ───────── Mobile ───────── */
function mobileShell(opts){
  return '<div class="att" style="background:var(--panel-bg)"><div class="m-shell">' +
    '<div class="m-status"><span>9:41</span><span>●●●●● 5G</span></div>' +
    '<div class="m-topbar">' + (opts.left||'') +
      '<div style="display:flex;flex-direction:column;flex:1;min-width:0"><span class="ttl">' + opts.title + '</span>' +
        (opts.meta ? '<span class="meta">' + opts.meta + '</span>' : '') + '</div>' +
      (opts.right||'') + '</div>' + opts.body +
  '</div></div>';
}
const mBack = '<button class="back" style="width:32px;height:32px;display:grid;place-items:center;color:var(--text-secondary)">' + SVG.back + '</button>';

function miCard(g){
  const dl = g.dl==='yes' ? '<button class="ix-dl wide" title="' + (g.qty>1?'Download all':'Download') + '">' + SVG.download + (g.qty>1?'Download all':'Download') + '</button>' : '';
  return '<div class="mi-card v2' + (g.attention ? ' attention' : '') + '">' +
    '<div class="mi-head">' + catIc(g.cat) +
      '<div class="mi-id"><div class="mi-name">' + g.name + (g.qty>1 ? ' ' + qtyPill(g.qty) : '') + '</div><div class="mi-meta">' + g.cat + ' · ' + g.variant + '</div></div>' +
      '<button class="ix-more">' + SVG.more + '</button></div>' +
    '<div class="mi-state"><span class="datechip">' + SVG.calendar + g.date + '</span><span class="sep">·</span>' +
      dotLabel(g.appr, APPR_LABEL[g.appr]) + '<span class="state-sub">· ' + R.issueSummary(g) + '</span></div>' +
    '<div class="mi-actions"><div class="grow"></div>' + dl + '<button class="mini-link">Details ' + SVG.caret + '</button></div></div>';
}
function ab13(){
  const body =
    '<div class="m-search"><div class="tb-search" style="max-width:none"><span class="ic-l">' + SVG.search + '</span><input placeholder="Search assigned items" readonly></div></div>' +
    '<div class="m-chiprow"><span class="fchip on">All</span><span class="fchip">Needs review<span class="ct">2</span></span><span class="fchip">Issued<span class="ct">3</span></span><span class="fchip">Downloadable<span class="ct">3</span></span></div>' +
    '<div class="m-scroll"><div class="mi-wrap">' + STD.map(function(id){ return miCard(groupById(id)); }).join('') + '</div></div>' +
    '<div class="m-actbar"><button class="btn primary block lg">' + SVG.plus + ' Assign item</button></div>';
  return mobileShell({ title:'Assigned items', meta:'Lina Brandt · 5 items · 6 quantities', left:mBack, right:'<button class="icon-btn">' + SVG.filter + '</button>', body:body });
}
function ab14(){
  const body =
    '<div class="msheet-search"><div class="tb-search" style="max-width:none"><span class="ic-l">' + SVG.search + '</span><input placeholder="Search item templates…" readonly></div></div>' +
    '<div class="msheet-list" style="padding-top:6px">' +
      '<div class="assign-config-h" style="padding:0 2px 4px"><button class="back" style="width:26px;height:26px;display:grid;place-items:center;color:var(--text-muted)">' + SVG.back + '</button>' + catIc('Ticket') + '<span class="nm">Weekend Ticket</span><span class="grow"></span></div>' +
      '<div class="cfg-row" style="grid-template-columns:74px 1fr;align-items:center;padding:9px 2px"><span class="k">Ticket type</span><select class="isel" style="width:100%"><option>General Admission</option></select></div>' +
      '<div class="cfg-row top" style="grid-template-columns:74px 1fr;padding:9px 2px"><span class="k" style="padding-top:5px">Date</span><div>' + dateChips(['Weekend','Sat Jun 20','Sun Jun 21'], 'Weekend') + '</div></div>' +
      '<div class="cfg-row" style="grid-template-columns:74px 1fr;align-items:center;padding:9px 2px"><span class="k">Quantity</span>' + stepper(2) + '</div>' +
      '<div class="assign-sum" style="margin-top:8px">' + SVG.check + '2 Weekend Tickets will be assigned</div>' +
      '<div class="passive"><i class="d"></i>New items will be pending review</div>' +
    '</div>' +
    '<div class="m-actbar"><button class="btn primary block lg">Assign 2 tickets</button></div>';
  return mobileShell({ title:'Assign item', meta:'Configure', left:mBack, body:body });
}
function ab15(){
  const line = function(qn, name, cat, meta){
    return '<div class="draft-line">' + catIc(cat) +
      '<div><div class="dl-nm"><span class="qn">' + qn + '× </span>' + name + '</div><div class="dl-meta">' + meta + '</div></div>' +
      '<div class="dl-acts"><button class="da">' + SVG.edit + '</button><button class="da">' + SVG.x + '</button></div></div>';
  };
  const body =
    '<div class="msheet-list" style="padding-top:12px">' +
      '<div class="draft-h" style="margin:0 2px 9px">Assignments to add<span class="ct">4</span></div>' +
      line(2,'Weekend Ticket','Ticket','Weekend · General Admission') +
      line(1,'VIP Wristband','Wristband','Sun Jun 21 · VIP Area') +
      line(1,'Weekend Parking Ticket','Parking','Weekend · Lot A') +
      '<button class="draft-add" style="margin-top:10px">' + SVG.plus + ' Add another item</button>' +
      '<div class="passive" style="margin-top:12px"><i class="d"></i>All new items will be pending review</div>' +
    '</div>' +
    '<div class="m-actbar"><button class="btn primary block lg">Assign 4 items</button></div>';
  return mobileShell({ title:'Assign items', meta:'4 items in draft', left:mBack, body:body });
}

window.ARTBOARDS = [
  { id:'a1',  group:'Overview preview', w:714, label:'01 · Overview preview',                sub:'Capped grouped rows · quick actions · view all', render:ab1 },
  { id:'a2',  group:'Items tab',        w:714, label:'02 · Items — Grouped by default',      sub:'No group control · Weekend Ticket ×2 as one row', render:ab2 },
  { id:'a3',  group:'Items tab',        w:714, label:'03 · Items — ×2 expanded',             sub:'“Individual tickets” · not instances',           render:ab3 },
  { id:'a4',  group:'Items tab',        w:714, label:'04 · Items — High quantity ×20',       sub:'Meal voucher · counts + progressive reveal',     render:ab4 },
  { id:'a5',  group:'Items tab',        w:714, label:'05 · Items — Detail (single)',         sub:'Compact list · read-only issue · no IDs',        render:ab5 },
  { id:'a6',  group:'Items tab',        w:714, label:'06 · Items — Detail (grouped)',        sub:'Quantity summary + individual tickets',          render:ab6 },
  { id:'a7',  group:'Items tab',        w:714, label:'07 · Items — Inline edit',             sub:'Variant · smart date chips · approval',          render:ab7 },
  { id:'a8',  group:'Assign flow',      w:714, label:'08 · Assign — Select template',        sub:'Picker only · config waits',                     render:ab8 },
  { id:'a9',  group:'Assign flow',      w:714, label:'09 · Assign — Single (×2)',            sub:'“Assign 2 tickets” · pending-review hint',       render:ab9 },
  { id:'a10', group:'Assign flow',      w:714, label:'10 · Assign — Multiple (draft)',       sub:'Draft list · Edit / Remove · “Assign 4 items”',  render:ab10 },
  { id:'a11', group:'Assign flow',      w:714, label:'11 · Assign — Date as chips',          sub:'Few valid dates → toggle',                       render:ab11 },
  { id:'a12', group:'Assign flow',      w:714, label:'12 · Assign — Date as search',         sub:'Many valid dates → searchable dropdown',         render:ab12 },
  { id:'a13', group:'Mobile',           w:390, label:'13 · Mobile items — Grouped cards',    sub:'Quantity-first · one status line',               render:ab13 },
  { id:'a14', group:'Mobile',           w:390, label:'14 · Mobile assign — Single',          sub:'Configure · “Assign 2 tickets”',                 render:ab14 },
  { id:'a15', group:'Mobile',           w:390, label:'15 · Mobile assign — Draft',           sub:'Multiple items · “Assign 4 items”',              render:ab15 },
];
})();
