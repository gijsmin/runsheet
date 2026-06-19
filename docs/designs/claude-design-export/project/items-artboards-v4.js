/* items-artboards-v4.js — v7. Simpler editing model. The row shows a plain
   "{qty}× {item} · {date}" summary with a quiet "category · description" line.
   Editing happens in a compact "Edit assignment" form under the row (Quantity ·
   Item · Date), saved with Save / Save & approve — no inline field swapping and
   no status dropdown. Depends on window.IR. Exposes window.ARTBOARDS. */
(function(){
const R = window.IR;
const { SVG, catIc, groupById, dotLabel, moreBtn, dateCombo, dateChips, dateFixed,
        statusLabel, groupState, downloadAction, infoBtn, detailPane, quickFields,
        relatedSection, recentActivity, groupSub, byLine, copiesOf } = R;

function pad(n){ return n < 10 ? '0' + n : '' + n; }
function copyHead(cat){ return 'Individual ' + (cat === 'Meal' ? 'vouchers' : cat === 'Ticket' ? 'tickets' : 'copies'); }

/* ───────── row title + quiet metadata ───────── */
function nameTitle(g){
  return '<span class="ix-qty">' + g.qty + '×</span> <span class="ix-name">' + g.name + '</span>' +
    (g.date ? ' <span class="ix-dot">·</span> <span class="ix-when">' + g.date + '</span>' : '');
}
function subLine(g){ return '<span class="cat">' + g.cat + '</span> · ' + g.desc; }
function subPlain(g){ return g.qty + '× ' + g.name + (g.date ? ' · ' + g.date : '') + ' — ' + g.cat + ' · ' + g.desc; }

/* ───────── grouped row (Overview + Items) ───────── */
function groupRow(g, o){
  o = o || {};
  const caret = o.caret ? '<span class="ix-caret' + (o.open ? ' open' : '') + '">' + SVG.caret + '</span>' : '';
  const right = '<div class="ix-right">' + groupState(g) + downloadAction(g) +
    ((o.overview || o.info) ? infoBtn() : '') + moreBtn() + '</div>';
  return '<div class="ix v2' + (o.caret ? ' has-caret' : '') +
    (o.attention && g.attention ? ' attention' : '') + (o.open ? ' open' : '') + '">' +
    caret + catIc(g.cat) +
    '<div class="ix-main"><div class="ix-name-line">' + nameTitle(g) + '</div>' +
      '<div class="ix-sub">' + subLine(g) + '</div></div>' +
    right + '</div>';
}

/* ═══════════════════════════════════════════════════════════════
   Compact details (does not repeat name / category / date)
   ═══════════════════════════════════════════════════════════════ */
function detailList(g){
  const rows = [
    ['Quantity', String(g.qty)],
    ['Status', dotLabel(g.status, statusLabel(g.status))],
    ['Assigned', byLine({ date: g.createdAt, who: g.createdBy })],
    ['Updated', g.updatedAt],
  ];
  if (g.dl) rows.push(['Download', g.qty > 1 ? g.qty + ' available' : 'Available']);
  return '<dl class="xdl">' + rows.map(function(r){ return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join('') + '</dl>';
}
function miniTable(copies, moreCount){
  const head = '<div class="mtab-h"><span>#</span><span>Status</span><span>Assigned</span><span>Updated</span><span class="ta-r">Download</span></div>';
  const rows = copies.map(function(c, i){
    return '<div class="mtab-r"><span class="cnum">' + pad(i + 1) + '</span>' +
      '<span>' + dotLabel(c.status, statusLabel(c.status)) + '</span>' +
      '<span class="tc"><span class="tc-d">' + c.assigned.date + '</span> <span class="tc-w">' + c.assigned.who + '</span></span>' +
      '<span class="tc-d">' + c.updated + '</span>' +
      '<span class="ta-r">' + (c.dl ? '<button class="tc-dl">' + SVG.download + 'Download</button>' : '<span class="tc-na">—</span>') + '</span></div>';
  }).join('');
  const more = moreCount ? '<button class="mtab-more">Show ' + moreCount + ' more ' + SVG.chev + '</button>' : '';
  return '<div class="mtab mtab5">' + head + rows + more + '</div>';
}
function copiesBlock(g){
  const copies = copiesOf(g);
  const hdr = '<div class="xd-label sub">' + copyHead(g.cat) + '<span class="ct">' + g.qty + '</span></div>';
  if (g.qty <= 5) return '<div class="xd-copies">' + hdr + miniTable(copies) + '</div>';
  return '<div class="xd-copies">' + hdr + miniTable(copies.slice(0, 5), g.qty - 5) + '</div>';
}
function xdFoot(g){
  const dl = g.dl ? '<button class="btn sm">' + SVG.download + ' ' + (g.qty > 1 ? 'Download all' : 'Download') + '</button>' : '';
  return '<div class="xd-foot"><button class="btn sm">' + SVG.edit + ' Edit assignment</button>' + dl + '<button class="btn sm ghost">More</button></div>';
}
function xDetail(g){
  return '<div class="xd compact">' +
    '<div class="xd-label">Details</div>' + detailList(g) +
    (g.qty > 1 ? copiesBlock(g) : '') + xdFoot(g) + '</div>';
}

/* ═══════════════════════════════════════════════════════════════
   Edit assignment form (under the row) — Quantity · Item · Date
   ═══════════════════════════════════════════════════════════════ */
function itemCombo(g){
  return '<button class="item-combo wide">' + catIc(g.cat) +
    '<span class="ic-main"><span class="ic-nm">' + g.name + '</span><span class="ic-sub">' + g.cat + ' · ' + g.desc + '</span></span>' +
    '<span class="ic-chev">' + SVG.search + '</span></button>';
}
function stepper(v, opts){
  opts = opts || {};
  const plus = opts.maxed ? '<button class="dis" disabled>' + SVG.plus + '</button>' : '<button>' + SVG.plus + '</button>';
  return '<span class="stepper' + (opts.sm ? ' sm' : '') + '"><button>' + SVG.minus + '</button><span class="val">' + v + '</span>' + plus + '</span>';
}
function dateControl(g){
  if (g.dateMode === 'fixed')  return dateFixed(g.date);
  if (g.dateMode === 'search') return dateCombo(g.date || 'Select a day…', false, true);
  return dateChips(['Weekend', 'Sat Jun 20', 'Sun Jun 21'], g.date);
}
function editForm(g, o){
  o = o || {};
  const qty = o.qtyVal || g.qty;
  let effect = '';
  if (o.effect){
    const warn = o.warn ? '<div class="ef-warn">' + SVG.info + ' Issued or downloaded items may require confirmation.</div>' : '';
    effect = '<div class="ef-effect"><b>' + o.effect.main + '</b>' + (o.effect.sub ? ' · ' + o.effect.sub : '') + '</div>' + warn;
  }
  const dateRow = g.dateMode === 'none' ? '' :
    '<div class="ef-row top"><span class="k">Date</span><div>' + dateControl(g) +
      (g.dateMode === 'chips' ? '<div class="cfg-hint">Only dates this item is valid on.</div>' : '') + '</div></div>';
  const approved = g.status === 'approved';
  const approveBtn = approved
    ? '<span class="ef-approved">Already approved</span>'
    : '<button class="btn sm">' + (o.mixed ? 'Save &amp; approve pending' : 'Save &amp; approve') + '</button>';
  return '<div class="editf">' +
    '<div class="ef-h">Edit assignment</div>' +
    '<div class="ef-row"><span class="k">Quantity</span><div class="qcol">' + stepper(qty, { sm: false, maxed: o.maxed }) + effect + '</div></div>' +
    '<div class="ef-row top"><span class="k">Item</span>' + itemCombo(g) + '</div>' +
    dateRow +
    '<div class="ef-foot"><span class="helper">' + SVG.info + ' Changes are logged to activity</span><div class="grow"></div>' +
      '<button class="btn sm ghost">Cancel</button>' + approveBtn + '<button class="btn sm primary">Save</button></div></div>';
}

/* ═══════════════════════════════════════════════════════════════
   Items tab scaffold
   ═══════════════════════════════════════════════════════════════ */
function itabTools(){
  return '<div class="itab-tools">' +
    '<div class="tb-search"><span class="ic-l">' + SVG.search + '</span><input placeholder="Search assigned items…" readonly></div>' +
    '<button class="btn primary sm">' + SVG.plus + ' Assign</button></div>';
}
function itabChips(){
  const chips = [['All', '', true], ['Pending review', '2'], ['Approved', '4'], ['Declined', ''], ['Downloadable', '3']];
  return '<div class="itab-chips">' + chips.map(function(c){
    return '<button class="fchip' + (c[2] ? ' on' : '') + '">' + c[0] + (c[1] ? '<span class="ct">' + c[1] + '</span>' : '') + '</button>';
  }).join('') +
  '<button class="fchip">Date<span class="ch" style="opacity:.6">' + SVG.chev + '</span></button>' +
  '<button class="fchip">More<span class="ch" style="opacity:.6">' + SVG.chev + '</span></button></div>';
}
function itabSummary(html){
  return '<div class="itab-sum">' + (html ||
    'Showing <b>5</b> assigned items · <b>6</b> total assigned · <b>2</b> pending review') + '</div>';
}
const STD = ['g_cred', 'g_vwr', 'g_bwr', 'g_park', 'g_wtix'];
function itabList(o){
  o = o || {};
  const ids = o.ids || STD;
  let html = '<div class="itab-list">';
  ids.forEach(function(id){
    const g = groupById(id);
    const open = o.openId === id;
    html += groupRow(g, { caret: true, attention: true, info: o.info, open: open });
    if (open && o.openType === 'detail') html += xDetail(g);
    if (open && o.openType === 'edit')   html += editForm(g, o.editOpts);
  });
  return html + '</div>';
}
function itemsTab(o, summaryHtml){
  return '<div class="itab">' + itabTools() + itabChips() + itabSummary(summaryHtml) + itabList(o) + '</div>';
}

/* ═══════════════════════════════════════════════════════════════
   Overview preview
   ═══════════════════════════════════════════════════════════════ */
function ovSummary(){
  return '<div class="isum">Showing <b>5 assigned items</b> · 6 total assigned · ' +
    '<span class="att-warn">2 pending review</span></div>';
}
function assignedPreview(){
  return '<div data-section="assigned-items">' +
    '<div class="dp-sec-h">Assigned items<span class="grow"></span>' +
      '<span class="actlink">' + SVG.plus + ' Assign item</span></div>' +
    ovSummary() +
    '<div class="aitems">' +
      groupRow(groupById('g_cred'), { overview: true, attention: true }) +
      groupRow(groupById('g_vwr'),  { overview: true, attention: true }) +
      groupRow(groupById('g_bwr'),  { overview: true }) +
      groupRow(groupById('g_park'), { overview: true }) +
      groupRow(groupById('g_wtix'), { overview: true }) +
      '<button class="aitems-foot">View all assigned items ' + SVG.caret + '</button>' +
    '</div></div>';
}

/* ═══════════════════════════════════════════════════════════════
   ARTBOARDS — Overview + Items
   ═══════════════════════════════════════════════════════════════ */
const ab1 = function(){
  return detailPane('Overview', '<div class="dp-body">' + quickFields() + assignedPreview() + relatedSection() + recentActivity() + '</div>');
};
const ab2 = function(){ return detailPane('Items', itemsTab({})); };
const ab3 = function(){ return detailPane('Items', itemsTab({ openId: 'g_park', openType: 'detail' })); };
const ab4 = function(){ return detailPane('Items', itemsTab({ openId: 'g_wtix', openType: 'detail' })); };
const ab5 = function(){
  const sum = 'Showing <b>6</b> assigned items · <b>26</b> total assigned · <b>2</b> pending review';
  return detailPane('Items', itemsTab({ ids: STD.concat(['g_meal']), openId: 'g_meal', openType: 'detail' }, sum));
};
const ab6 = function(){ return detailPane('Items', itemsTab({ openId: 'g_wtix', openType: 'edit' })); };
const ab7 = function(){ return detailPane('Items', itemsTab({ openId: 'g_cred', openType: 'edit' })); };
const ab8 = function(){
  return detailPane('Items', itemsTab({ openId: 'g_wtix', openType: 'edit',
    editOpts: { qtyVal: 3, effect: { main: 'Quantity will become 3', sub: 'Adds 1 Weekend Ticket' } } }));
};

/* ═══════════════════════════════════════════════════════════════
   Assign flow
   ═══════════════════════════════════════════════════════════════ */
const TEMPLATES = {
  wtix:  { name:'Weekend Ticket',         cat:'Ticket',     desc:'General Admission', dateMode:'chips',  hint:'Multi-day' },
  sat:   { name:'Saturday Ticket',        cat:'Ticket',     desc:'Single-day pass',   dateMode:'fixed',  dateVal:'Sat Jun 20', hint:'Sat Jun 20' },
  sun:   { name:'Sunday Ticket',          cat:'Ticket',     desc:'Single-day pass',   dateMode:'fixed',  dateVal:'Sun Jun 21', hint:'Sun Jun 21' },
  park:  { name:'Weekend Parking Ticket', cat:'Parking',    desc:'Lot A',             dateMode:'chips',  hint:'Multi-day' },
  meal:  { name:'Meal voucher',           cat:'Meal',       desc:'Catering deck',     dateMode:'search', hint:'20 dates' },
  crew:  { name:'Crew meal voucher',      cat:'Meal',       desc:'Crew canteen',      dateMode:'chips',  hint:'Max 2', limit:'Max 2 per attendee' },
};
function fchipS(label, ct, on){ return '<button class="fchip' + (on ? ' on' : '') + '">' + label + (ct ? '<span class="ct">' + ct + '</span>' : '') + '</button>'; }
function tmplRow(t, on){
  const meta = t.cat + ' · ' + t.desc + ' · ' + t.hint;
  const badge = t.limit ? '<span class="tbadge">' + t.limit + '</span>' : '';
  return '<div class="tmpl' + (on ? ' on' : '') + '">' + catIc(t.cat) +
    '<div class="tmain"><div class="tnm">' + t.name + '</div><div class="tsub">' + meta + '</div></div>' +
    (badge || '<span class="tcheck">' + SVG.check + '</span>') + '</div>';
}
function recentChip(name, cat){ return '<button class="recent-chip">' + catIc(cat) + name + '</button>'; }
function nounAssign(cat, n){ const m = { Ticket:'ticket', Meal:'voucher', Wristband:'wristband', Parking:'parking pass', Credential:'credential' }; const b = m[cat] || 'item'; return n + ' ' + b + (n > 1 ? 's' : ''); }

function assignPicker(o){
  o = o || {};
  const cat = (o.template && TEMPLATES[o.template]) ? TEMPLATES[o.template].cat : 'Ticket';
  const cats = cat === 'Meal'
    ? fchipS('All', '') + fchipS('Tickets', '5') + fchipS('Parking', '5') + fchipS('Wristbands', '5') + fchipS('Meals', '4', true)
    : fchipS('All', '', true) + fchipS('Credentials', '5') + fchipS('Tickets', '5') + fchipS('Parking', '5') + fchipS('Wristbands', '5');
  let list;
  if (cat === 'Meal'){
    list = '<div class="assign-grouplabel">Meals / vouchers</div><div class="tmpl-list">' +
      tmplRow(TEMPLATES.meal, o.template === 'meal') + tmplRow(TEMPLATES.crew, o.template === 'crew') + '</div>';
  } else {
    list = '<div class="assign-grouplabel">Tickets</div><div class="tmpl-list">' +
      tmplRow(TEMPLATES.wtix, o.template === 'wtix') + tmplRow(TEMPLATES.sat, o.template === 'sat') + tmplRow(TEMPLATES.sun, o.template === 'sun') + '</div>';
  }
  return '<div class="assign-pick">' +
    '<div class="assign-search tb-search"><span class="ic-l">' + SVG.search + '</span><input placeholder="Search active items…" readonly></div>' +
    '<div class="assign-cats">' + cats + '</div>' +
    (o.mode === 'select' ? '<div class="assign-grouplabel">Recently used</div><div class="recent-row" style="margin-bottom:4px">' +
      recentChip('Weekend Ticket', 'Ticket') + recentChip('VIP credential', 'Credential') + recentChip('Parking', 'Parking') + '</div>' : '') +
    list + '</div>';
}
function dateField(t, val){
  if (t.dateMode === 'none')  return '';
  if (t.dateMode === 'fixed') return '<div class="cfg-row"><span class="k">Date</span>' + dateFixed(t.dateVal) + '</div>';
  if (t.dateMode === 'chips') return '<div class="cfg-row top"><span class="k" style="padding-top:5px">Date</span><div>' + dateChips(['Weekend', 'Sat Jun 20', 'Sun Jun 21'], val) + '<div class="cfg-hint">Only dates this item is valid on.</div></div></div>';
  if (t.dateMode === 'search') return '<div class="cfg-row cfg-combo top"><span class="k" style="padding-top:6px">Date</span><div>' + dateCombo(val || 'Select a day…', true, true) + '<div class="cfg-hint">20 valid event days — search to pick one.</div></div></div>';
  return '';
}
function assignConfig(o){
  if (o.mode === 'select') return '<div class="assign-empty"><div class="ic">' + SVG.search + '</div>Pick an item above to configure it.</div>';
  const t = TEMPLATES[o.template];
  const sum = '<div class="assign-sum">' + SVG.check + o.qty + '× ' + t.name + (o.dateVal ? ' · ' + o.dateVal : '') + ' will be assigned</div>';
  const passive = '<div class="passive"><i class="d"></i>Will require review</div>';
  const limitHint = t.limit ? '<div class="limit-hint">' + t.limit + ' · <b>8 remaining</b> event-wide</div>' : '';
  const dateGap = t.dateMode === 'search' ? '<div style="height:150px"></div>' : '';
  return '<div class="assign-config v2">' +
    '<div class="assign-config-h">' + catIc(t.cat) + '<span class="nm">' + t.name + '</span><span class="grow"></span></div>' +
    '<div class="cfg-row"><span class="k">Quantity</span><div class="qty-wrap">' + stepper(o.qty, { maxed: o.maxed }) + limitHint + '</div></div>' +
    dateField(t, o.dateVal) +
    dateGap + sum + passive + '</div>';
}
function draftLine(qn, name, cat, meta){
  return '<div class="draft-line">' + catIc(cat) +
    '<div><div class="dl-nm"><span class="qn">' + qn + '× </span>' + name + '</div><div class="dl-meta">' + meta + '</div></div>' +
    '<div class="dl-acts"><button class="da" title="Edit">' + SVG.edit + '</button><button class="da" title="Remove">' + SVG.x + '</button></div></div>';
}
function draftBlock(){
  return '<div class="draft"><div class="draft-h">Assignments to add<span class="ct">4</span></div>' +
    draftLine(2, 'Weekend Ticket', 'Ticket', 'Weekend · General Admission') +
    draftLine(1, 'VIP Wristband', 'Wristband', 'Sun Jun 21 · VIP area') +
    draftLine(1, 'Weekend Parking Ticket', 'Parking', 'Weekend · Lot A') +
    '<button class="draft-add">' + SVG.plus + ' Add another item</button></div>';
}
function assignModal(o){
  o = o || {};
  const t = o.template ? TEMPLATES[o.template] : null;
  let foot;
  if (o.mode === 'select') foot = '<span class="af-note">Pick an item to begin</span><div class="grow"></div><button class="btn">Cancel</button><button class="btn primary disabled" disabled>Assign</button>';
  else if (o.mode === 'multi') foot = '<span class="af-note">4 items · will require review</span><div class="grow"></div><button class="btn">Cancel</button><button class="btn primary">Assign 4 items</button>';
  else foot = '<div class="grow"></div><button class="btn ghost">Add to draft</button><button class="btn">Cancel</button><button class="btn primary">Assign ' + nounAssign(t.cat, o.qty) + '</button>';
  const body = o.mode === 'multi'
    ? assignPicker({ mode: 'multi', template: o.template }) + draftBlock()
    : assignPicker(o) + assignConfig(o);
  return '<div class="assign-scrim"><div class="assign-modal">' +
    '<div class="assign-head"><div><div class="ttl">Assign item</div><div class="sub">to Lina Brandt · AT-1248</div></div>' +
      '<div class="grow"></div><button class="assign-x">' + SVG.x + '</button></div>' +
    '<div class="assign-body">' + body + '</div>' +
    '<div class="assign-foot">' + foot + '</div></div></div>';
}
const ab9  = function(){ return detailPane('Items', itemsTab({}), { overlay: assignModal({ mode: 'single', template: 'wtix', dateVal: 'Weekend', qty: 2 }), minH: 780 }); };
const ab10 = function(){ return detailPane('Items', itemsTab({}), { overlay: assignModal({ mode: 'multi', template: 'wtix' }), minH: 780 }); };
const ab11 = function(){ return detailPane('Items', itemsTab({}), { overlay: assignModal({ mode: 'single', template: 'crew', dateVal: 'Weekend', qty: 2, maxed: true }), minH: 760 }); };

/* ═══════════════════════════════════════════════════════════════
   Mobile
   ═══════════════════════════════════════════════════════════════ */
function mobileShell(opts){
  return '<div class="att" style="background:var(--panel-bg)"><div class="m-shell">' +
    '<div class="m-status"><span>9:41</span><span>●●●●● 5G</span></div>' +
    '<div class="m-topbar">' + (opts.left || '') +
      '<div style="display:flex;flex-direction:column;flex:1;min-width:0"><span class="ttl">' + opts.title + '</span>' +
        (opts.meta ? '<span class="meta">' + opts.meta + '</span>' : '') + '</div>' +
      (opts.right || '') + '</div>' + opts.body +
  '</div></div>';
}
const mBack = '<button class="back" style="width:32px;height:32px;display:grid;place-items:center;color:var(--text-secondary)">' + SVG.back + '</button>';

function miCard(g){
  const dl = g.dl ? '<button class="ix-dl wide">' + SVG.download + (g.qty > 1 ? 'Download all' : 'Download') + '</button>' : '';
  return '<div class="mi-card v2' + (g.attention ? ' attention' : '') + '">' +
    '<div class="mi-head">' + catIc(g.cat) +
      '<div class="mi-id"><div class="mi-name"><span class="ix-qty">' + g.qty + '×</span> ' + g.name + (g.date ? ' <span class="ix-dot">·</span> <span class="ix-when">' + g.date + '</span>' : '') + '</div>' +
        '<div class="mi-meta">' + g.cat + ' · ' + g.desc + '</div></div>' +
      '<button class="ix-more">' + SVG.more + '</button></div>' +
    '<div class="mi-state">' + dotLabel(g.status, statusLabel(g.status)) + '<span class="state-sub">· ' + groupSub(g) + '</span></div>' +
    '<div class="mi-actions"><div class="grow"></div>' + dl + '<button class="mini-link">Details ' + SVG.caret + '</button></div></div>';
}
function ab12(){
  const body =
    '<div class="m-search"><div class="tb-search" style="max-width:none"><span class="ic-l">' + SVG.search + '</span><input placeholder="Search assigned items" readonly></div></div>' +
    '<div class="m-chiprow"><span class="fchip on">All</span><span class="fchip">Pending<span class="ct">2</span></span><span class="fchip">Approved<span class="ct">4</span></span><span class="fchip">Downloadable<span class="ct">3</span></span></div>' +
    '<div class="m-scroll"><div class="mi-wrap">' + STD.map(function(id){ return miCard(groupById(id)); }).join('') + '</div></div>' +
    '<div class="m-actbar"><button class="btn primary block lg">' + SVG.plus + ' Assign item</button></div>';
  return mobileShell({ title: 'Assigned items', meta: 'Lina Brandt · 5 items · 6 total', left: mBack, right: '<button class="icon-btn">' + SVG.filter + '</button>', body: body });
}
function ab13(){
  const g = groupById('g_wtix');
  const body =
    '<div class="md-scroll">' +
      '<div class="md-hero">' + catIc(g.cat) +
        '<div><div class="md-nm"><span class="ix-qty">' + g.qty + '×</span> ' + g.name + '</div>' +
        '<div class="md-meta">' + g.cat + ' · ' + g.desc + ' · ' + g.date + '</div></div></div>' +
      '<div class="md-form">' +
        '<div class="ef-h" style="padding:0 0 4px">Edit assignment</div>' +
        '<div class="cfg-row mrow"><span class="k">Quantity</span>' + stepper(2) + '</div>' +
        '<div class="cfg-row mrow top"><span class="k" style="padding-top:6px">Item</span>' + itemCombo(g) + '</div>' +
        '<div class="cfg-row mrow top"><span class="k" style="padding-top:5px">Date</span><div>' + dateChips(['Weekend', 'Sat Jun 20', 'Sun Jun 21'], g.date) + '</div></div>' +
        '<div class="helper" style="margin-top:12px">' + SVG.info + ' Changes are logged to activity</div>' +
      '</div>' +
    '</div>' +
    '<div class="m-actbar col"><button class="btn primary block lg">Save</button><button class="btn block">Save &amp; approve</button></div>';
  return mobileShell({ title: 'Edit assignment', meta: g.name, left: mBack, body: body });
}
function ab14(){
  const body =
    '<div class="msheet-list" style="padding-top:8px">' +
      '<div class="assign-config-h" style="padding:6px 2px 8px"><button class="back" style="width:26px;height:26px;display:grid;place-items:center;color:var(--text-muted)">' + SVG.back + '</button>' + catIc('Ticket') + '<span class="nm">Weekend Ticket</span><span class="grow"></span></div>' +
      '<div class="cfg-row mrow"><span class="k">Quantity</span>' + stepper(2) + '</div>' +
      '<div class="cfg-row mrow top"><span class="k" style="padding-top:5px">Date</span><div>' + dateChips(['Weekend', 'Sat Jun 20', 'Sun Jun 21'], 'Weekend') + '</div></div>' +
      '<div class="assign-sum" style="margin-top:10px">' + SVG.check + '2× Weekend Ticket · Weekend will be assigned</div>' +
      '<div class="passive"><i class="d"></i>Will require review</div>' +
    '</div>' +
    '<div class="m-actbar"><button class="btn ghost">Add to draft</button><button class="btn primary mflex">Assign 2 tickets</button></div>';
  return mobileShell({ title: 'Assign item', meta: 'Weekend Ticket', left: mBack, body: body });
}
function ab15(){
  const body =
    '<div class="msheet-list" style="padding-top:12px">' +
      '<div class="draft-h" style="margin:0 2px 9px">Assignments to add<span class="ct">4</span></div>' +
      draftLine(2, 'Weekend Ticket', 'Ticket', 'Weekend · General Admission') +
      draftLine(1, 'VIP Wristband', 'Wristband', 'Sun Jun 21 · VIP area') +
      draftLine(1, 'Weekend Parking Ticket', 'Parking', 'Weekend · Lot A') +
      '<button class="draft-add" style="margin-top:10px">' + SVG.plus + ' Add another item</button>' +
      '<div class="passive" style="margin-top:12px"><i class="d"></i>All new assignments will require review</div>' +
    '</div>' +
    '<div class="m-actbar"><button class="btn primary block lg">Assign 4 items</button></div>';
  return mobileShell({ title: 'Assign items', meta: '4 items in draft', left: mBack, body: body });
}

window.ARTBOARDS = [
  { id:'a1',  group:'Overview',    w:714, label:'01 · Overview preview',          sub:'“{qty}× item · date” rows · capped to 5',         render:ab1 },
  { id:'a2',  group:'Items',       w:714, label:'02 · Items — Grouped default',   sub:'Plain summary rows · no Group control',           render:ab2 },
  { id:'a3',  group:'Items',       w:714, label:'03 · Items — Single details',    sub:'Compact list · no repeated header info',          render:ab3 },
  { id:'a4',  group:'Items',       w:714, label:'04 · Items — Grouped details',   sub:'Details + individual-copies table',               render:ab4 },
  { id:'a5',  group:'Items',       w:714, label:'05 · Items — High quantity',     sub:'First 5 copies · “Show 15 more”',                 render:ab5 },
  { id:'a6',  group:'Items',       w:714, label:'06 · Items — Edit assignment',   sub:'Quantity · Item · Date',                          render:ab6 },
  { id:'a7',  group:'Items',       w:714, label:'07 · Items — Save & approve',    sub:'Pending item · Save + Save & approve',            render:ab7 },
  { id:'a8',  group:'Items',       w:714, label:'08 · Items — Quantity change',   sub:'2 → 3 · “Adds 1 Weekend Ticket”',                 render:ab8 },
  { id:'a9',  group:'Assign flow', w:714, label:'09 · Assign — Single',           sub:'“2× Weekend Ticket · Weekend” · Assign 2',        render:ab9 },
  { id:'a10', group:'Assign flow', w:714, label:'10 · Assign — Multiple draft',   sub:'Several items · Edit / Remove · Assign 4',         render:ab10 },
  { id:'a11', group:'Assign flow', w:714, label:'11 · Assign — Quantity limit',   sub:'“Max 2 per attendee · 8 remaining”',              render:ab11 },
  { id:'a12', group:'Mobile',      w:390, label:'12 · Mobile items',              sub:'Grouped cards · one status line',                 render:ab12 },
  { id:'a13', group:'Mobile',      w:390, label:'13 · Mobile edit assignment',    sub:'Quantity · Item · Date · Save / approve',         render:ab13 },
  { id:'a14', group:'Mobile',      w:390, label:'14 · Mobile assign — Single',    sub:'Configure · “Assign 2 tickets”',                  render:ab14 },
  { id:'a15', group:'Mobile',      w:390, label:'15 · Mobile assign — Draft',     sub:'Multiple items · “Assign 4 items”',               render:ab15 },
];
})();
