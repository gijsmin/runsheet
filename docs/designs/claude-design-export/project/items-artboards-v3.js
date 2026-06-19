/* items-artboards-v3.js — v6. Schema-true assigned-items module.
   A group = same itemId + same eventDateId (active). The model exposes
   only what the schema stores: item {name, category, description}, a date
   label, and assignedItem {status, createdAt/by, updatedAt}. No invented
   tier / access / variant; no issue/fulfilment status in the core. Direct
   in-row editing of item · date · status · quantity. Depends on window.IR.
   Exposes window.ARTBOARDS. */
(function(){
const R = window.IR;
const { SVG, catIc, groupById, dateMini, qtyPill, dotLabel, moreBtn,
        dateCombo, dateChips, dateFixed, APPR_LABEL, statusLabel,
        groupState, downloadAction, infoBtn, detailPane, quickFields,
        relatedSection, recentActivity, groupSub, byLine, dlPhrase, copiesOf } = R;

function pad(n){ return n < 10 ? '0' + n : '' + n; }
function copyHead(cat){ return 'Individual ' + (cat === 'Meal' ? 'vouchers' : cat === 'Ticket' ? 'tickets' : 'copies'); }

/* ───────── metadata line: category · description · date ───────── */
function subLine(g, afford){
  const d = g.date ? ' <span class="dot-sep">·</span> ' + (afford ? '<span class="ed">' + dateMini(g.date) + '</span>' : dateMini(g.date)) : '';
  return '<span class="cat">' + g.cat + '</span> · ' + g.desc + d;
}
function subPlain(g){ return g.cat + ' · ' + g.desc + (g.date ? ' · ' + g.date : ''); }

/* ───────── grouped row (Overview + Items) ───────── */
function groupRow(g, o){
  o = o || {};
  const caret = o.caret ? '<span class="ix-caret' + (o.open ? ' open' : '') + '">' + SVG.caret + '</span>' : '';
  const right = '<div class="ix-right">' + groupState(g) + downloadAction(g) +
    ((o.overview || o.info) ? infoBtn() : '') + moreBtn() + '</div>';
  const nm = '<span class="ix-name' + (o.afford ? ' ed' : '') + '">' + g.name + '</span>';
  return '<div class="ix v2' + (o.caret ? ' has-caret' : '') +
    (o.attention && g.attention ? ' attention' : '') + (o.open ? ' open' : '') + (o.hint ? ' hint' : '') + '">' +
    caret + catIc(g.cat) +
    '<div class="ix-main"><div class="ix-name-line">' + nm + (g.qty > 1 ? qtyPill(g.qty) : '') + '</div>' +
      '<div class="ix-sub">' + subLine(g, o.afford) + '</div></div>' +
    right + '</div>';
}

/* ═══════════════════════════════════════════════════════════════
   Compact expanded detail — a short Details list (+ copies table)
   ═══════════════════════════════════════════════════════════════ */
function detailList(g){
  const rows = [
    ['Quantity', String(g.qty)],
    ['Status', dotLabel(g.status, statusLabel(g.status))],
    ['Assigned', byLine({ date: g.createdAt, who: g.createdBy })],
    ['Updated', g.updatedAt],
  ];
  if (g.date) rows.push(['Date', '<span class="ix-date">' + SVG.calendar + g.date + '</span>']);
  rows.push(['Item description', g.desc]);
  if (g.dl && g.qty > 5) rows.push(['Download', g.qty + ' available']);
  return '<dl class="xdl">' + rows.map(function(r){ return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join('') + '</dl>';
}
/* dense individual-copies mini-table: # · Status · Assigned · Updated · Download */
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
  return '<div class="xd-foot"><button class="btn sm">' + SVG.edit + ' Edit</button>' + dl + '<button class="btn sm ghost">More</button></div>';
}
function xDetail(g){
  return '<div class="xd compact">' +
    '<div class="xd-label">Details</div>' + detailList(g) +
    (g.qty > 1 ? copiesBlock(g) : '') + xdFoot(g) + '</div>';
}

/* ═══════════════════════════════════════════════════════════════
   Info popover (compact detail alternative)
   ═══════════════════════════════════════════════════════════════ */
function detailPopover(g){
  return '<div class="xpop-scrim"><div class="xpop">' +
    '<div class="xpop-head">' + catIc(g.cat) +
      '<div class="xpop-tt"><div class="xpop-nm">' + g.name + (g.qty > 1 ? ' ' + qtyPill(g.qty) : '') + '</div>' +
        '<div class="xpop-meta">' + subPlain(g) + '</div></div>' +
      '<button class="assign-x">' + SVG.x + '</button></div>' +
    '<div class="xpop-body"><div class="xd-label">Details</div>' + detailList(g) +
      (g.qty > 1 ? copiesBlock(g) : '') + '</div>' +
    '<div class="xpop-foot"><button class="btn sm">' + SVG.edit + ' Edit</button>' +
      (g.dl ? '<button class="btn sm">' + SVG.download + ' ' + (g.qty > 1 ? 'Download all' : 'Download') + '</button>' : '') +
      '<div class="grow"></div><button class="btn sm ghost">More</button></div></div></div>';
}

/* ═══════════════════════════════════════════════════════════════
   Inline editing — direct on the row
   ═══════════════════════════════════════════════════════════════ */
function itemCombo(g){
  return '<button class="item-combo">' + catIc(g.cat) + '<span class="ic-nm">' + g.name + '</span><span class="ic-chev">' + SVG.search + '</span></button>';
}
function stepper(v, opts){
  opts = opts || {};
  const plus = opts.maxed ? '<button class="dis" disabled>' + SVG.plus + '</button>' : '<button>' + SVG.plus + '</button>';
  return '<span class="stepper' + (opts.sm ? ' sm' : '') + '"><button>' + SVG.minus + '</button><span class="val">' + v + '</span>' + plus + '</span>';
}
function rowShell(g, mainHtml, rightHtml){
  return '<div class="ix v2 has-caret qe">' +
    '<span class="ix-caret open">' + SVG.caret + '</span>' + catIc(g.cat) +
    '<div class="ix-main">' + mainHtml + '</div>' +
    '<div class="ix-right qe-actions">' + rightHtml + '</div></div>';
}
const saveCancel = '<span class="qe-dirty"><i class="dirty-dot"></i>Unsaved</span><button class="btn xs ghost">Cancel</button><button class="btn xs primary">Save</button>';

/* quick edit — DATE in the metadata line */
function quickEditDate(g){
  const main = '<div class="ix-name-line"><span class="ix-name">' + g.name + '</span>' + (g.qty > 1 ? qtyPill(g.qty) : '') + '</div>' +
    '<div class="ix-sub qe-line"><span class="cat">' + g.cat + '</span> · ' + g.desc + ' <span class="dot-sep">·</span> ' +
      '<span class="qe-edit"><span class="qe-lab">Date</span><div class="dchips sm">' +
        ['Weekend', 'Sat Jun 20', 'Sun Jun 21'].map(function(o){ return '<button class="dchip' + (o === g.date ? ' on' : '') + '">' + o + '</button>'; }).join('') +
      '</div></span></div>';
  return rowShell(g, main, saveCancel);
}
/* quick edit — STATUS in the right cluster */
function quickEditStatus(g){
  const main = '<div class="ix-name-line"><span class="ix-name">' + g.name + '</span>' + (g.qty > 1 ? qtyPill(g.qty) : '') + '</div>' +
    '<div class="ix-sub">' + subLine(g, false) + '</div>';
  const right = '<span class="qe-edit"><span class="qe-lab">Status</span><select class="isel qe-sel">' +
    '<option' + (g.status === 'pending' ? ' selected' : '') + '>Pending review</option>' +
    '<option' + (g.status === 'approved' ? ' selected' : '') + '>Approved</option>' +
    '<option>Declined</option></select></span>' +
    '<button class="btn xs ghost">Cancel</button><button class="btn xs primary">Save</button>';
  return rowShell(g, main, right);
}
/* quick edit — QUANTITY badge → stepper */
function quickEditQty(g){
  const main = '<div class="ix-name-line"><span class="ix-name">' + g.name + '</span>' +
      '<span class="qe-edit qty"><span class="qe-lab">Qty</span>' + stepper(3, { sm: true }) + '</span></div>' +
    '<div class="ix-sub">' + subLine(g, false) + ' <span class="qe-note">· 3 Weekend Tickets will be assigned</span></div>';
  return '<div class="ix v2 has-caret qe">' +
    '<span class="ix-caret open">' + SVG.caret + '</span>' + catIc(g.cat) +
    '<div class="ix-main">' + main + '</div>' +
    '<div class="ix-right qe-actions">' + saveCancel + '</div></div>' +
    '<div class="qe-help">Increasing adds one copy · reducing removes the latest copy.</div>';
}
/* compact edit-all — Item · Date · Status · Quantity only */
function editAll(g){
  return '<div class="editc">' +
    '<div class="ea-h">Edit assignment</div>' +
    '<div class="er"><span class="k">Item</span>' + itemCombo(g) + '</div>' +
    '<div class="er top"><span class="k" style="padding-top:6px">Date</span><div class="dchips">' +
      ['Weekend', 'Sat Jun 20', 'Sun Jun 21'].map(function(o){ return '<button class="dchip' + (o === g.date ? ' on' : '') + '">' + o + '</button>'; }).join('') + '</div></div>' +
    '<div class="er"><span class="k">Status</span><select class="isel"><option' + (g.status === 'pending' ? ' selected' : '') + '>Pending review</option><option' + (g.status === 'approved' ? ' selected' : '') + '>Approved</option><option>Declined</option></select></div>' +
    '<div class="er"><span class="k">Quantity</span>' + stepper(g.qty) + '</div>' +
    '<div class="ef"><span class="helper">' + SVG.info + ' Changes are logged to activity</span><div class="grow"></div>' +
      '<button class="btn sm ghost">Cancel</button><button class="btn sm primary">Save changes</button></div></div>';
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
    if (open && o.editFn){ html += o.editFn(g); return; }
    html += groupRow(g, { caret: true, attention: true, afford: o.afford, info: o.info,
      open: open, hint: o.hintId === id });
    if (open && o.openType === 'detail')  html += xDetail(g);
    if (open && o.openType === 'editall') html += editAll(g);
  });
  return html + '</div>';
}
function itemsTab(o, summaryHtml){
  return '<div class="itab">' + itabTools() + itabChips() + itabSummary(summaryHtml) + itabList(o) + '</div>';
}

/* ═══════════════════════════════════════════════════════════════
   Overview preview (capped, functional, calm)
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
   ARTBOARD render fns — Overview + Items
   ═══════════════════════════════════════════════════════════════ */
const ab1 = function(){
  return detailPane('Overview', '<div class="dp-body">' + quickFields() + assignedPreview() + relatedSection() + recentActivity() + '</div>');
};
const ab2 = function(){ return detailPane('Items', itemsTab({ afford: true })); };
const ab3 = function(){ return detailPane('Items', itemsTab({ afford: true, openId: 'g_park', openType: 'detail' })); };
const ab4 = function(){ return detailPane('Items', itemsTab({ afford: true, openId: 'g_wtix', openType: 'detail' })); };
const ab5 = function(){
  const sum = 'Showing <b>6</b> assigned items · <b>26</b> total assigned · <b>2</b> pending review';
  return detailPane('Items', itemsTab({ ids: STD.concat(['g_meal']), afford: true, openId: 'g_meal', openType: 'detail' }, sum));
};
const ab6 = function(){
  return detailPane('Items', itemsTab({ info: true, afford: true }), { overlay: detailPopover(groupById('g_wtix')), minH: 700 });
};
const ab7 = function(){
  const sum = '<div class="itab-sum dirty">' + SVG.edit + ' Editing <b>Weekend Ticket</b> date · unsaved changes</div>';
  return detailPane('Items', '<div class="itab">' + itabTools() + itabChips() + sum +
    itabList({ afford: true, openId: 'g_wtix', editFn: quickEditDate }) + '</div>');
};
const ab8 = function(){
  const sum = '<div class="itab-sum dirty">' + SVG.edit + ' Editing <b>VIP credential</b> status · unsaved changes</div>';
  return detailPane('Items', '<div class="itab">' + itabTools() + itabChips() + sum +
    itabList({ afford: true, openId: 'g_cred', editFn: quickEditStatus }) + '</div>');
};
const ab9 = function(){
  const sum = '<div class="itab-sum dirty">' + SVG.edit + ' Editing <b>Weekend Ticket</b> quantity · unsaved changes</div>';
  return detailPane('Items', '<div class="itab">' + itabTools() + itabChips() + sum +
    itabList({ afford: true, openId: 'g_wtix', editFn: quickEditQty }) + '</div>');
};
const ab10 = function(){ return detailPane('Items', itemsTab({ afford: true, openId: 'g_wtix', openType: 'editall' })); };

/* ═══════════════════════════════════════════════════════════════
   Assign flow — real item records
   ═══════════════════════════════════════════════════════════════ */
const TEMPLATES = {
  wtix:  { name:'Weekend Ticket',         cat:'Ticket',     desc:'General Admission', dateMode:'chips',  hint:'Multi-day' },
  sat:   { name:'Saturday Ticket',        cat:'Ticket',     desc:'Single-day pass',   dateMode:'fixed',  dateVal:'Sat Jun 20', hint:'Sat Jun 20' },
  sun:   { name:'Sunday Ticket',          cat:'Ticket',     desc:'Single-day pass',   dateMode:'fixed',  dateVal:'Sun Jun 21', hint:'Sun Jun 21' },
  cred:  { name:'VIP credential',         cat:'Credential', desc:'Backstage access',  dateMode:'none',   hint:'No date' },
  vwr:   { name:'VIP Wristband',          cat:'Wristband',  desc:'VIP area',          dateMode:'fixed',  dateVal:'Sun Jun 21', hint:'Sun Jun 21' },
  park:  { name:'Weekend Parking Ticket', cat:'Parking',    desc:'Lot A',             dateMode:'chips',  hint:'Multi-day' },
  meal:  { name:'Meal voucher',           cat:'Meal',       desc:'Catering deck',     dateMode:'search', hint:'20 dates' },
  crew:  { name:'Crew meal voucher',      cat:'Meal',       desc:'Crew canteen',      dateMode:'chips',  hint:'Max 2', limit:'Max 2 per attendee' },
};
function fchipS(label, ct, on){ return '<button class="fchip' + (on ? ' on' : '') + '">' + label + (ct ? '<span class="ct">' + ct + '</span>' : '') + '</button>'; }
function tmplRow(t, on){
  const meta = t.cat + ' · ' + t.desc + ' · ' + t.hint;
  const badge = t.limit ? '<span class="tbadge">' + t.limit + '</span>' : (t.disabled ? '<span class="tbadge warn">Not available for Guests</span>' : '');
  return '<div class="tmpl' + (on ? ' on' : '') + (t.disabled ? ' disabled' : '') + '">' + catIc(t.cat) +
    '<div class="tmain"><div class="tnm">' + t.name + '</div><div class="tsub">' + meta + '</div></div>' +
    (badge || '<span class="tcheck">' + SVG.check + '</span>') + '</div>';
}
function recentChip(name, cat){ return '<button class="recent-chip">' + catIc(cat) + name + '</button>'; }
function pluralName(name, n){ return n > 1 ? name + 's' : name; }
function nounAssign(cat, n){ const m = { Ticket:'ticket', Meal:'voucher', Wristband:'wristband', Parking:'parking pass', Credential:'credential' }; const b = m[cat] || 'item'; return n + ' ' + b + (n > 1 ? 's' : ''); }

function assignPicker(o){
  o = o || {};
  const cat = (o.template && TEMPLATES[o.template]) ? TEMPLATES[o.template].cat : 'Ticket';
  const cats = cat === 'Meal'
    ? fchipS('All', '') + fchipS('Tickets', '5') + fchipS('Parking', '5') + fchipS('Wristbands', '5') + fchipS('Meals', '4', true)
    : fchipS('All', '', true) + fchipS('Credentials', '5') + fchipS('Tickets', '5') + fchipS('Parking', '5') + fchipS('Wristbands', '5');
  let list;
  if (o.guestlist){
    list = '<div class="assign-grouplabel">Tickets</div><div class="tmpl-list">' +
      tmplRow(TEMPLATES.wtix, o.template === 'wtix') +
      tmplRow(Object.assign({}, TEMPLATES.sat, { disabled: true })) +
      tmplRow(Object.assign({}, TEMPLATES.cred, { disabled: true })) +
      tmplRow(TEMPLATES.park) + '</div>' +
      '<div class="guestlist-note">' + SVG.info + ' Some items are limited to specific guestlists. Lina is on <b>Crew</b>.</div>';
  } else if (cat === 'Meal'){
    list = '<div class="assign-grouplabel">Meals / vouchers</div><div class="tmpl-list">' +
      tmplRow(TEMPLATES.meal, o.template === 'meal') +
      tmplRow(TEMPLATES.crew, o.template === 'crew') + '</div>';
  } else {
    list = '<div class="assign-grouplabel">Tickets</div><div class="tmpl-list">' +
      tmplRow(TEMPLATES.wtix, o.template === 'wtix') +
      tmplRow(TEMPLATES.sat, o.template === 'sat') +
      tmplRow(TEMPLATES.sun, o.template === 'sun') + '</div>';
  }
  return '<div class="assign-pick">' +
    '<div class="assign-search tb-search"><span class="ic-l">' + SVG.search + '</span><input placeholder="Search active items…" readonly></div>' +
    '<div class="assign-cats">' + cats + '</div>' +
    (o.mode === 'select' && !o.guestlist ? '<div class="assign-grouplabel">Recently used</div><div class="recent-row" style="margin-bottom:4px">' +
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
  const sum = '<div class="assign-sum">' + SVG.check + o.qty + ' ' + pluralName(t.name, o.qty) + ' will be assigned</div>';
  const passive = '<div class="passive"><i class="d"></i>New assignments will require review</div>';
  const limitHint = t.limit ? '<div class="limit-hint">' + t.limit + ' · <b>8 remaining</b> event-wide</div>' : '';
  const dateGap = t.dateMode === 'search' ? '<div style="height:150px"></div>' : '';
  return '<div class="assign-config v2">' +
    '<div class="assign-config-h">' + catIc(t.cat) + '<span class="nm">' + t.name + '</span><span class="grow"></span></div>' +
    dateField(t, o.dateVal) +
    '<div class="cfg-row"><span class="k">Quantity</span><div class="qty-wrap">' + stepper(o.qty, { sm: false, maxed: o.maxed }) + limitHint + '</div></div>' +
    dateGap + sum + passive + '</div>';
}
function draftLine(qn, name, cat, meta){
  return '<div class="draft-line">' + catIc(cat) +
    '<div><div class="dl-nm"><span class="qn">' + qn + '× </span>' + name + '</div><div class="dl-meta">' + meta + '</div></div>' +
    '<div class="dl-acts"><button class="da" title="Edit">' + SVG.edit + '</button><button class="da" title="Remove">' + SVG.x + '</button></div></div>';
}
function draftBlock(){
  return '<div class="draft"><div class="draft-h">Assignments to add<span class="ct">4</span></div>' +
    draftLine(2, 'Weekend Ticket', 'Ticket', 'General Admission · Weekend') +
    draftLine(1, 'VIP Wristband', 'Wristband', 'VIP area · Sun Jun 21') +
    draftLine(1, 'Weekend Parking Ticket', 'Parking', 'Lot A · Weekend') +
    '<button class="draft-add">' + SVG.plus + ' Add another item</button></div>';
}
function assignModal(o){
  o = o || {};
  const t = o.template ? TEMPLATES[o.template] : null;
  let foot;
  if (o.mode === 'select') foot = '<span class="af-note">Pick an item to begin</span><div class="grow"></div><button class="btn">Cancel</button><button class="btn primary disabled" disabled>Assign</button>';
  else if (o.mode === 'multi') foot = '<span class="af-note">4 items · will require review</span><div class="grow"></div><button class="btn">Cancel</button><button class="btn primary">Assign 4 items</button>';
  else foot = '<div class="grow"></div><button class="btn ghost">Add to draft</button><button class="btn primary">Assign ' + nounAssign(t.cat, o.qty) + '</button>';
  const body = o.mode === 'multi'
    ? assignPicker({ mode: 'multi', template: o.template }) + draftBlock()
    : assignPicker(o) + assignConfig(o);
  return '<div class="assign-scrim"><div class="assign-modal">' +
    '<div class="assign-head"><div><div class="ttl">Assign item</div><div class="sub">to Lina Brandt · AT-1248</div></div>' +
      '<div class="grow"></div><button class="assign-x">' + SVG.x + '</button></div>' +
    '<div class="assign-body">' + body + '</div>' +
    '<div class="assign-foot">' + foot + '</div></div></div>';
}
const ab11 = function(){ return detailPane('Items', itemsTab({}), { overlay: assignModal({ mode: 'select' }), minH: 760 }); };
const ab12 = function(){ return detailPane('Items', itemsTab({}), { overlay: assignModal({ mode: 'single', template: 'wtix', dateVal: 'Weekend', qty: 2 }), minH: 780 }); };
const ab13 = function(){ return detailPane('Items', itemsTab({}), { overlay: assignModal({ mode: 'multi', template: 'wtix' }), minH: 780 }); };
const ab14 = function(){ return detailPane('Items', itemsTab({}), { overlay: assignModal({ mode: 'single', template: 'crew', dateVal: 'Weekend', qty: 2, maxed: true }), minH: 760 }); };
const ab15 = function(){ return detailPane('Items', itemsTab({}), { overlay: assignModal({ mode: 'select', guestlist: true }), minH: 760 }); };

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
      '<div class="mi-id"><div class="mi-name">' + g.name + (g.qty > 1 ? ' ' + qtyPill(g.qty) : '') + '</div>' +
        '<div class="mi-meta">' + subPlain(g) + '</div></div>' +
      '<button class="ix-more">' + SVG.more + '</button></div>' +
    '<div class="mi-state">' + dotLabel(g.status, statusLabel(g.status)) + '<span class="state-sub">· ' + groupSub(g) + '</span></div>' +
    '<div class="mi-actions"><div class="grow"></div>' + dl + '<button class="mini-link">Details ' + SVG.caret + '</button></div></div>';
}
function ab16(){
  const body =
    '<div class="m-search"><div class="tb-search" style="max-width:none"><span class="ic-l">' + SVG.search + '</span><input placeholder="Search assigned items" readonly></div></div>' +
    '<div class="m-chiprow"><span class="fchip on">All</span><span class="fchip">Pending<span class="ct">2</span></span><span class="fchip">Approved<span class="ct">4</span></span><span class="fchip">Downloadable<span class="ct">3</span></span></div>' +
    '<div class="m-scroll"><div class="mi-wrap">' + STD.map(function(id){ return miCard(groupById(id)); }).join('') + '</div></div>' +
    '<div class="m-actbar"><button class="btn primary block lg">' + SVG.plus + ' Assign item</button></div>';
  return mobileShell({ title: 'Assigned items', meta: 'Lina Brandt · 5 items · 6 total', left: mBack, right: '<button class="icon-btn">' + SVG.filter + '</button>', body: body });
}
function mKV(rows){
  return '<div class="mkv">' + rows.map(function(r){
    return '<div class="mkv-r"><span class="mkv-k">' + r[0] + '</span><span class="mkv-v">' + r[1] + '</span></div>';
  }).join('') + '</div>';
}
function mCopy(i, c){
  return '<div class="mcopy"><span class="mc-n">' + pad(i) + '</span>' + dotLabel(c.status, statusLabel(c.status)) + '<span class="grow"></span>' +
    '<span class="mc-meta">' + c.assigned.date + ' · ' + c.updated + '</span>' +
    (c.dl ? '<button class="tc-dl ic">' + SVG.download + '</button>' : '') + '</div>';
}
function ab17(){
  const g = groupById('g_wtix');
  const copies = copiesOf(g);
  const body =
    '<div class="md-scroll">' +
      '<div class="md-hero">' + catIc(g.cat) +
        '<div><div class="md-nm">' + g.name + ' ' + qtyPill(g.qty) + '</div>' +
        '<div class="md-meta">' + subPlain(g) + '</div>' +
        '<div class="md-state">' + dotLabel(g.status, statusLabel(g.status)) + '<span class="state-sub">· ' + groupSub(g) + '</span></div></div></div>' +
      '<div class="md-sec"><div class="md-h">Details</div>' + mKV([['Quantity', String(g.qty)], ['Status', statusLabel(g.status)], ['Assigned', byLine({ date: g.createdAt, who: g.createdBy })], ['Updated', g.updatedAt], ['Date', g.date], ['Description', g.desc]]) + '</div>' +
      '<div class="md-sec"><div class="md-h">Individual tickets<span class="ct">' + g.qty + '</span></div>' +
        copies.map(function(c, i){ return mCopy(i + 1, c); }).join('') + '</div>' +
    '</div>' +
    '<div class="m-actbar"><button class="btn ghost">' + SVG.edit + ' Edit</button><button class="btn primary mflex">' + SVG.download + ' Download all</button></div>';
  return mobileShell({ title: g.name, meta: 'Assigned item', left: mBack, right: '<button class="icon-btn">' + SVG.more + '</button>', body: body });
}
function ab18(){
  const body =
    '<div class="msheet-list" style="padding-top:8px">' +
      '<div class="assign-config-h" style="padding:6px 2px 8px"><button class="back" style="width:26px;height:26px;display:grid;place-items:center;color:var(--text-muted)">' + SVG.back + '</button>' + catIc('Ticket') + '<span class="nm">Weekend Ticket</span><span class="grow"></span></div>' +
      '<div class="cfg-row mrow top"><span class="k" style="padding-top:5px">Date</span><div>' + dateChips(['Weekend', 'Sat Jun 20', 'Sun Jun 21'], 'Weekend') + '</div></div>' +
      '<div class="cfg-row mrow"><span class="k">Quantity</span>' + stepper(2) + '</div>' +
      '<div class="assign-sum" style="margin-top:10px">' + SVG.check + '2 Weekend Tickets will be assigned</div>' +
      '<div class="passive"><i class="d"></i>New assignments will require review</div>' +
    '</div>' +
    '<div class="m-actbar"><button class="btn ghost">Add to draft</button><button class="btn primary mflex">Assign 2 tickets</button></div>';
  return mobileShell({ title: 'Assign item', meta: 'Weekend Ticket', left: mBack, body: body });
}
function ab19(){
  const body =
    '<div class="msheet-list" style="padding-top:12px">' +
      '<div class="draft-h" style="margin:0 2px 9px">Assignments to add<span class="ct">4</span></div>' +
      draftLine(2, 'Weekend Ticket', 'Ticket', 'General Admission · Weekend') +
      draftLine(1, 'VIP Wristband', 'Wristband', 'VIP area · Sun Jun 21') +
      draftLine(1, 'Weekend Parking Ticket', 'Parking', 'Lot A · Weekend') +
      '<button class="draft-add" style="margin-top:10px">' + SVG.plus + ' Add another item</button>' +
      '<div class="passive" style="margin-top:12px"><i class="d"></i>All new assignments will require review</div>' +
    '</div>' +
    '<div class="m-actbar"><button class="btn primary block lg">Assign 4 items</button></div>';
  return mobileShell({ title: 'Assign items', meta: '4 items in draft', left: mBack, body: body });
}

window.ARTBOARDS = [
  { id:'a1',  group:'Overview',    w:714, label:'01 · Overview preview',          sub:'Capped to 5 · functional rows · view all',       render:ab1 },
  { id:'a2',  group:'Items',       w:714, label:'02 · Items — Grouped default',   sub:'item · description · date · status',             render:ab2 },
  { id:'a3',  group:'Items',       w:714, label:'03 · Items — Single detail',     sub:'Compact Details list · schema fields only',      render:ab3 },
  { id:'a4',  group:'Items',       w:714, label:'04 · Items — ×2 detail',         sub:'Details + dense individual-copies table',        render:ab4 },
  { id:'a5',  group:'Items',       w:714, label:'05 · Items — ×20 detail',        sub:'Details + 5-row preview · show more',             render:ab5 },
  { id:'a6',  group:'Items',       w:714, label:'06 · Items — Info popover',      sub:'Same facts, lighter than the modal',             render:ab6 },
  { id:'a7',  group:'Items',       w:714, label:'07 · Items — Edit date in row',  sub:'Date chips inline · save / cancel',              render:ab7 },
  { id:'a8',  group:'Items',       w:714, label:'08 · Items — Edit status in row',sub:'Status select inline · save / cancel',           render:ab8 },
  { id:'a9',  group:'Items',       w:714, label:'09 · Items — Edit quantity',     sub:'×2 → ×3 · “3 Weekend Tickets will be assigned”', render:ab9 },
  { id:'a10', group:'Items',       w:714, label:'10 · Items — Edit all',          sub:'Item · Date · Status · Quantity only',           render:ab10 },
  { id:'a11', group:'Assign flow', w:714, label:'11 · Assign — Select item',      sub:'Real item records · active only',                render:ab11 },
  { id:'a12', group:'Assign flow', w:714, label:'12 · Assign — Single (×2)',      sub:'“Assign 2 tickets” · will require review',       render:ab12 },
  { id:'a13', group:'Assign flow', w:714, label:'13 · Assign — Multiple draft',   sub:'Several items · Edit / Remove · Assign 4',        render:ab13 },
  { id:'a14', group:'Assign flow', w:714, label:'14 · Assign — Quantity limit',   sub:'“Max 2 per attendee · 8 remaining”',             render:ab14 },
  { id:'a15', group:'Assign flow', w:714, label:'15 · Assign — Guestlist limit',  sub:'Unavailable items shown disabled with reason',   render:ab15 },
  { id:'a16', group:'Mobile',      w:390, label:'16 · Mobile items',              sub:'Grouped cards · one status line',                render:ab16 },
  { id:'a17', group:'Mobile',      w:390, label:'17 · Mobile item detail',        sub:'Compact details + individual copies',            render:ab17 },
  { id:'a18', group:'Mobile',      w:390, label:'18 · Mobile assign — Single',    sub:'Configure · “Assign 2 tickets”',                 render:ab18 },
  { id:'a19', group:'Mobile',      w:390, label:'19 · Mobile assign — Draft',     sub:'Multiple items · “Assign 4 items”',              render:ab19 },
];
})();
