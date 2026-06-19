/* items-artboards-v2.js — v5. One consistent expanded-detail model
   (Assignment / Lifecycle / Individual copies mini-table) shared by every
   item type; info popover alternative; direct quick-inline-edit of a single
   field plus a compact edit-all state; template-driven assign with smart
   date controls and multi-item drafts; quantity-first language throughout.
   Depends on window.IR. Exposes window.ARTBOARDS. */
(function(){
const R = window.IR;
const { SVG, catIc, groupById, dateMini, qtyPill, dotLabel, moreBtn,
        dateCombo, dateChips, dateFixed, ISSUE_LABEL, APPR_LABEL, variantLabel,
        groupState, downloadAction, infoBtn, detailPane, quickFields,
        relatedSection, recentActivity, issueSummary, byLine, dlPhrase,
        copiesOf } = R;

function pad(n){ return n < 10 ? '0' + n : '' + n; }
function copyNoun(cat){ return cat === 'Meal' ? 'voucher' : cat === 'Ticket' ? 'ticket' : 'copy'; }
function copyHead(cat){ return 'Individual ' + copyNoun(cat) + 's'; }

/* ───────── compact metadata line (date lives inside it) ───────── */
function subLine(g, afford){
  const v = afford ? '<span class="ed">' + g.variant + '</span>' : g.variant;
  const d = afford ? '<span class="ed">' + dateMini(g.date) + '</span>' : dateMini(g.date);
  return '<span class="cat">' + g.cat + '</span> · ' + v + ' <span class="dot-sep">·</span> ' + d;
}

/* ───────── grouped row (Overview + Items) ───────── */
function groupRow(g, o){
  o = o || {};
  const caret = o.caret ? '<span class="ix-caret' + (o.open ? ' open' : '') + '">' + SVG.caret + '</span>' : '';
  const right = '<div class="ix-right">' + groupState(g) + downloadAction(g) +
    ((o.overview || o.info) ? infoBtn() : '') + moreBtn() + '</div>';
  return '<div class="ix v2' + (o.caret ? ' has-caret' : '') +
    (o.attention && g.attention ? ' attention' : '') + (o.open ? ' open' : '') + (o.hint ? ' hint' : '') + '">' +
    caret + catIc(g.cat) +
    '<div class="ix-main"><div class="ix-name-line"><span class="ix-name">' + g.name + '</span>' +
      (g.qty > 1 ? qtyPill(g.qty) : '') + '</div>' +
      '<div class="ix-sub">' + subLine(g, o.afford) + '</div></div>' +
    right + '</div>';
}

/* ═══════════════════════════════════════════════════════════════
   ONE consistent expanded detail: Assignment · Lifecycle · Copies
   ═══════════════════════════════════════════════════════════════ */
function kvDL(rows){
  return '<dl class="xd-kv">' + rows.map(function(r){
    return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>';
  }).join('') + '</dl>';
}
function zone(title, inner){ return '<div class="xd-z"><div class="xd-h">' + title + '</div>' + inner + '</div>'; }

function assignmentKV(g){
  const rows = [['Item', g.name], ['Quantity', String(g.qty)], ['Variant', g.variant]];
  if (g.date) rows.push(['Date', '<span class="ix-date">' + SVG.calendar + g.date + '</span>']);
  return kvDL(rows);
}
function issueDetail(g){
  if (g.qty > 1) return issueSummary(g);
  if (g.issue === 'issued' || g.issue === 'downloaded' || g.issue === 'scanned')
    return 'Issued ' + (g.issuedAt || '') + ' by ' + g.issuedBy;
  return ISSUE_LABEL[g.issue];
}
function lifecycleKV(g){
  return kvDL([
    ['Requested', byLine(g.lc && g.lc.requested)],
    ['Approved', g.appr === 'approved' ? byLine(g.lc && g.lc.approved) : dotLabel(g.appr, APPR_LABEL[g.appr])],
    ['Issue', issueDetail(g) + ' <span class="ro-pill">' + SVG.lock + 'read-only</span>'],
    ['Download', dlPhrase(g)],
  ]);
}

/* ── individual-copies mini-table ── */
function statusDot(issue){
  const cls = issue === 'issued' ? 'issued' : issue === 'ready' ? 'ready' : 'notissued';
  return '<span class="dotlabel ' + cls + '"><i class="d"></i>' + ISSUE_LABEL[issue] + '</span>';
}
function tcell(o){
  if (!o) return '<span class="tc-na">—</span>';
  return '<span class="tc"><span class="tc-d">' + o.date + '</span><span class="tc-w">' + o.who + '</span></span>';
}
function tdl(c){
  return c.dl === 'yes'
    ? '<button class="tc-dl">' + SVG.download + 'Download</button>'
    : '<span class="tc-na">—</span>';
}
function miniTableFull(copies){
  const head = '<div class="mtab-h"><span>#</span><span>Status</span><span>Requested</span><span>Approved</span><span>Issued</span><span class="ta-r">Download</span></div>';
  const rows = copies.map(function(c, i){
    return '<div class="mtab-r"><span class="cnum">' + pad(i + 1) + '</span><span>' + statusDot(c.issue) + '</span>' +
      tcell(c.requested) + tcell(c.approved) + tcell(c.issued) + '<span class="ta-r">' + tdl(c) + '</span></div>';
  }).join('');
  return '<div class="mtab mtab-full">' + head + rows + '</div>';
}
function miniTableMini(copies, moreCount){
  const head = '<div class="mtab-h"><span>#</span><span>Status</span><span>Issued</span><span class="ta-r">Download</span></div>';
  const rows = copies.map(function(c, i){
    return '<div class="mtab-r"><span class="cnum">' + pad(i + 1) + '</span><span>' + statusDot(c.issue) + '</span>' +
      tcell(c.issued) + '<span class="ta-r">' + tdl(c) + '</span></div>';
  }).join('');
  const more = moreCount ? '<button class="mtab-more">Show ' + moreCount + ' more ' + SVG.chev + '</button>' : '';
  return '<div class="mtab mtab-mini">' + head + rows + more + '</div>';
}
function copiesBlock(g, compact){
  const copies = copiesOf(g);
  const hdr = '<div class="xd-h">' + copyHead(g.cat) + '<span class="ct">' + g.qty + '</span></div>';
  if (g.qty <= 5){
    const tbl = compact ? miniTableMini(copies, 0) : miniTableFull(copies);
    return '<div class="xd-copies">' + hdr + tbl + '</div>';
  }
  const notIssued = g.qty - g.issuedCount;
  const counts = '<div class="qcounts">' +
    '<span class="qc"><b>' + g.qty + '</b> <span class="lab">assigned</span></span>' +
    '<span class="qc"><b>' + g.issuedCount + '</b> <span class="lab">issued</span></span>' +
    '<span class="qc"><b>' + notIssued + '</b> <span class="lab">not issued</span></span>' +
    '<span style="flex:1"></span><button class="ix-dl wide">' + SVG.download + 'Download all</button></div>';
  return '<div class="xd-copies">' + hdr + counts + miniTableMini(copies.slice(0, 5), g.qty - 5) + '</div>';
}
function xdFoot(g){
  const dl = g.dl === 'yes'
    ? '<button class="btn sm">' + SVG.download + ' ' + (g.qty > 1 ? 'Download all' : 'Download') + '</button>' : '';
  return '<div class="xd-foot"><button class="btn sm">' + SVG.edit + ' Edit assignment</button>' + dl +
    '<button class="btn sm ghost">More</button></div>';
}
function xDetail(g){
  return '<div class="xd">' +
    '<div class="xd-cols">' + zone('Assignment', assignmentKV(g)) + zone('Lifecycle', lifecycleKV(g)) + '</div>' +
    (g.qty > 1 ? copiesBlock(g) : '') +
    xdFoot(g) + '</div>';
}

/* ═══════════════════════════════════════════════════════════════
   Inline editing
   ═══════════════════════════════════════════════════════════════ */
function variantOptions(g){
  const map = {
    Credential: ['Tier 1 · Backstage A · Riser', 'Tier 1 · Backstage A', 'Tier 2 · Backstage B'],
    Ticket:     ['General Admission', 'Reserved Seating', 'Front of House'],
    Parking:    ['Lot A', 'Lot B', 'Lot C · Crew'],
    Wristband:  ['VIP Area', 'Backstage A', 'Backstage B'],
    Meal:       ['Catering deck', 'Hospitality', 'Crew canteen'],
  };
  const opts = map[g.cat] || [g.variant];
  return opts.map(function(o){ return '<option' + (o === g.variant ? ' selected' : '') + '>' + o + '</option>'; }).join('');
}
/* quick inline edit — ONE field swapped in-row, save/cancel on the row */
function quickEditRow(g){
  return '<div class="ix v2 has-caret qe">' +
    '<span class="ix-caret open">' + SVG.caret + '</span>' + catIc(g.cat) +
    '<div class="ix-main"><div class="ix-name-line"><span class="ix-name">' + g.name + '</span></div>' +
      '<div class="ix-sub qe-line"><span class="cat">' + g.cat + '</span> · ' +
        '<span class="qe-edit"><span class="qe-lab">' + variantLabel(g.cat) + '</span>' +
          '<select class="isel qe-sel">' + variantOptions(g) + '</select></span>' +
        ' <span class="dot-sep">·</span> ' + dateMini(g.date) + '</div></div>' +
    '<div class="ix-right qe-actions"><span class="qe-dirty"><i class="dirty-dot"></i>Unsaved</span>' +
      '<button class="btn xs ghost">Cancel</button><button class="btn xs primary">Save</button></div></div>';
}
/* compact edit-all assignment fields */
function editAll(g){
  return '<div class="editc">' +
    '<div class="ea-h">' + SVG.edit + ' Edit all assignment fields</div>' +
    '<div class="er"><span class="k">' + variantLabel(g.cat) + '</span><select class="isel">' + variantOptions(g) + '</select></div>' +
    '<div class="er top"><span class="k" style="padding-top:6px">Date</span>' + dateChips(['Weekend', 'Sat Jun 20', 'Sun Jun 21'], g.date) + '</div>' +
    '<div class="er"><span class="k">Approval</span><select class="isel"><option' + (g.appr === 'pending' ? ' selected' : '') + '>Pending review</option><option' + (g.appr === 'approved' ? ' selected' : '') + '>Approved</option><option>Declined</option></select></div>' +
    '<div class="er"><span class="k">Issue status</span><span class="er-ro">' + ISSUE_LABEL[g.issue] + '<span class="ro-pill">' + SVG.lock + 'read-only</span></span></div>' +
    '<div class="ef"><span class="helper">' + SVG.info + ' Changes are logged to activity</span><div class="grow"></div>' +
      '<button class="btn sm ghost">Cancel</button><button class="btn sm primary">Save changes</button></div></div>';
}

/* ═══════════════════════════════════════════════════════════════
   Info popover (detail alternative)
   ═══════════════════════════════════════════════════════════════ */
function detailPopover(g){
  return '<div class="xpop-scrim"><div class="xpop">' +
    '<div class="xpop-head">' + catIc(g.cat) +
      '<div class="xpop-tt"><div class="xpop-nm">' + g.name + (g.qty > 1 ? ' ' + qtyPill(g.qty) : '') + '</div>' +
        '<div class="xpop-meta">' + g.cat + ' · ' + g.variant + ' · ' + g.date + '</div></div>' +
      '<button class="assign-x">' + SVG.x + '</button></div>' +
    '<div class="xpop-body">' +
      zone('Assignment', assignmentKV(g)) +
      zone('Lifecycle', lifecycleKV(g)) +
      (g.qty > 1 ? '<div class="xpop-copies">' + copiesBlock(g, true) + '</div>' : '') +
    '</div>' +
    '<div class="xpop-foot"><button class="btn sm">' + SVG.edit + ' Edit assignment</button>' +
      (g.dl === 'yes' ? '<button class="btn sm">' + SVG.download + ' Download all</button>' : '') +
      '<div class="grow"></div><button class="btn sm ghost">More</button></div>' +
    '</div></div>';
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
  const chips = [['All', '', true], ['Needs review', '2'], ['Approved', '4'], ['Issued', '3'], ['Downloadable', '3']];
  return '<div class="itab-chips">' + chips.map(function(c){
    return '<button class="fchip' + (c[2] ? ' on' : '') + '">' + c[0] + (c[1] ? '<span class="ct">' + c[1] + '</span>' : '') + '</button>';
  }).join('') +
  '<button class="fchip">Date<span class="ch" style="opacity:.6">' + SVG.chev + '</span></button>' +
  '<button class="fchip">More<span class="ch" style="opacity:.6">' + SVG.chev + '</span></button></div>';
}
function itabSummary(html){
  return '<div class="itab-sum">' + (html ||
    'Showing <b>5</b> assigned items · <b>6</b> total assigned · <b>2</b> need review · <b>3</b> issued') + '</div>';
}
const STD = ['g_cred', 'g_vwr', 'g_bwr', 'g_park', 'g_wtix'];
function itabList(o){
  o = o || {};
  const ids = o.ids || STD;
  let html = '<div class="itab-list">';
  ids.forEach(function(id){
    const g = groupById(id);
    const open = o.openId === id;
    if (open && o.openType === 'quick'){ html += quickEditRow(g); return; }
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
   Overview preview (capped, functional rows)
   ═══════════════════════════════════════════════════════════════ */
function ovSummary(){
  return '<div class="isum">Showing <b>5 assigned items</b> · 6 total assigned · ' +
    '<span class="att-warn">2 need review</span> · 3 issued</div>';
}
function assignedPreview(){
  return '<div data-section="assigned-items">' +
    '<div class="dp-sec-h">Assigned items<span class="grow"></span>' +
      '<span class="actlink">' + SVG.plus + ' Assign item</span><span class="sep">·</span><span class="actlink">View all</span></div>' +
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
   ARTBOARD render fns
   ═══════════════════════════════════════════════════════════════ */
const ab1 = function(){
  return detailPane('Overview', '<div class="dp-body">' + quickFields() + assignedPreview() + relatedSection() + recentActivity() + '</div>');
};
const ab2 = function(){ return detailPane('Items', itemsTab({ afford: true })); };
const ab3 = function(){ return detailPane('Items', itemsTab({ afford: true, openId: 'g_wtix', openType: 'detail' })); };
const ab4 = function(){
  const sum = 'Showing <b>6</b> assigned items · <b>26</b> total assigned · <b>2</b> need review · <b>17</b> issued';
  return detailPane('Items', itemsTab({ ids: STD.concat(['g_meal']), afford: true, openId: 'g_meal', openType: 'detail' }, sum));
};
const ab5 = function(){ return detailPane('Items', itemsTab({ afford: true, openId: 'g_park', openType: 'detail' })); };
const ab6 = function(){
  return detailPane('Items', itemsTab({ info: true, afford: true }), { overlay: detailPopover(groupById('g_wtix')), minH: 760 });
};
const ab7 = function(){
  const sum = '<div class="itab-sum dirty">' + SVG.edit + ' Editing <b>VIP credential</b> · unsaved changes</div>';
  return detailPane('Items', '<div class="itab">' + itabTools() + itabChips() + sum +
    itabList({ afford: true, hintId: 'g_park', openId: 'g_cred', openType: 'quick' }) + '</div>');
};
const ab8 = function(){ return detailPane('Items', itemsTab({ afford: true, openId: 'g_cred', openType: 'editall' })); };

/* ───────── Assign modal ───────── */
function fchip(label, ct, on){ return '<button class="fchip' + (on ? ' on' : '') + '">' + label + (ct ? '<span class="ct">' + ct + '</span>' : '') + '</button>'; }
function tmplRow(name, cat, sub, on){
  return '<div class="tmpl' + (on ? ' on' : '') + '">' + catIc(cat) +
    '<div><div class="tnm">' + name + '</div>' + (sub ? '<div class="tsub">' + sub + '</div>' : '') + '</div>' +
    '<span class="tcheck">' + SVG.check + '</span></div>';
}
function recentChip(name, cat){ return '<button class="recent-chip">' + catIc(cat) + name + '</button>'; }
function stepper(v){ return '<span class="stepper"><button>' + SVG.minus + '</button><span class="val">' + v + '</span><button>' + SVG.plus + '</button></span>'; }
function pluralName(name, n){ return n > 1 ? name + 's' : name; }
function nounAssign(cat, n){ const m = { Ticket: 'ticket', Meal: 'voucher', Wristband: 'wristband', Parking: 'parking pass', Credential: 'credential' }; const b = m[cat] || 'item'; return n + ' ' + b + (n > 1 ? 's' : ''); }

function pickerList(group, selected){
  if (group === 'Meals') return '<div class="assign-grouplabel">Meals / vouchers</div><div class="tmpl-list">' +
    tmplRow('Meal voucher', 'Meal', 'Per-day · 20 event days', selected === 'Meal voucher') +
    tmplRow('Hospitality voucher', 'Meal', 'Hospitality deck', selected === 'Hospitality voucher') +
    tmplRow('Drink voucher', 'Meal', '', selected === 'Drink voucher') + '</div>';
  return '<div class="assign-grouplabel">Tickets</div><div class="tmpl-list">' +
    tmplRow('Weekend Ticket', 'Ticket', 'Multi-day · General Admission', selected === 'Weekend Ticket') +
    tmplRow('Saturday Ticket', 'Ticket', 'Single day · Sat Jun 20', selected === 'Saturday Ticket') +
    tmplRow('Sunday Ticket', 'Ticket', 'Single day · Sun Jun 21', selected === 'Sunday Ticket') + '</div>';
}
function assignPicker(o){
  const cats = o.cat === 'Meal'
    ? fchip('All', '') + fchip('Tickets', '5') + fchip('Parking', '5') + fchip('Wristbands', '5') + fchip('Meals', '4', true)
    : fchip('All', '', true) + fchip('Credentials', '5') + fchip('Tickets', '5') + fchip('Parking', '5') + fchip('Wristbands', '5');
  return '<div class="assign-pick">' +
    '<div class="assign-search tb-search"><span class="ic-l">' + SVG.search + '</span><input placeholder="Search item templates…" readonly></div>' +
    '<div class="assign-cats">' + cats + '</div>' +
    (o.mode === 'select' ? '<div class="assign-grouplabel">Recently used</div><div class="recent-row" style="margin-bottom:4px">' +
      recentChip('Weekend Ticket', 'Ticket') + recentChip('VIP credential', 'Credential') + recentChip('Weekend Parking Ticket', 'Parking') + '</div>' : '') +
    pickerList(o.cat === 'Meal' ? 'Meals' : 'Tickets', o.template) + '</div>';
}
function dateField(o){
  if (o.dateMode === 'fixed')  return '<div class="cfg-row"><span class="k">Date</span>' + dateFixed(o.dateVal) + '</div>';
  if (o.dateMode === 'chips')  return '<div class="cfg-row top"><span class="k" style="padding-top:5px">Date</span><div>' + dateChips(['Weekend', 'Sat Jun 20', 'Sun Jun 21'], o.dateVal) + '<div class="cfg-hint">This ticket is valid on these dates.</div></div></div>';
  if (o.dateMode === 'search') return '<div class="cfg-row cfg-combo top"><span class="k" style="padding-top:6px">Date</span><div>' + dateCombo(o.dateVal || 'Select a day…', true, true) + '<div class="cfg-hint">20 valid event days — search to pick one.</div></div></div>';
  return '';
}
function assignConfig(o){
  if (o.mode === 'select') return '<div class="assign-empty"><div class="ic">' + SVG.search + '</div>Pick an item above to configure it.</div>';
  const vlabel = variantLabel(o.cat);
  const variantOpts = o.cat === 'Meal' ? '<option>Catering deck</option><option>Hospitality</option>' : '<option>General Admission</option><option>Reserved Seating</option>';
  const sum = '<div class="assign-sum">' + SVG.check + o.qty + ' ' + pluralName(o.template, o.qty) + ' will be assigned</div>';
  const passive = '<div class="passive"><i class="d"></i>Will require review</div>';
  const dateGap = o.dateMode === 'search' ? '<div style="height:148px"></div>' : '';
  return '<div class="assign-config v2">' +
    '<div class="assign-config-h">' + catIc(o.cat) + '<span class="nm">' + o.template + '</span><span class="grow"></span></div>' +
    '<div class="cfg-row"><span class="k">' + vlabel + '</span><select class="isel">' + variantOpts + '</select></div>' +
    dateField(o) +
    '<div class="cfg-row"><span class="k">Quantity</span>' + stepper(o.qty) + '</div>' +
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
    draftLine(1, 'VIP Wristband', 'Wristband', 'VIP Area · Sun Jun 21') +
    draftLine(1, 'Weekend Parking Ticket', 'Parking', 'Lot A · Weekend') +
    '<button class="draft-add">' + SVG.plus + ' Add another item</button></div>';
}
function assignModal(o){
  o = o || {};
  let foot;
  if (o.mode === 'select') foot = '<span class="af-note">Pick an item to begin</span><div class="grow"></div><button class="btn">Cancel</button><button class="btn primary disabled" disabled>Assign</button>';
  else if (o.mode === 'multi') foot = '<span class="af-note">4 items · will require review</span><div class="grow"></div><button class="btn">Cancel</button><button class="btn primary">Assign 4 items</button>';
  else foot = '<div class="grow"></div><button class="btn ghost">Add another item</button><button class="btn primary">Assign ' + nounAssign(o.cat, o.qty) + '</button>';
  const body = o.mode === 'multi'
    ? assignPicker({ mode: 'multi', cat: o.cat }) + draftBlock()
    : assignPicker(o) + assignConfig(o);
  return '<div class="assign-scrim"><div class="assign-modal">' +
    '<div class="assign-head"><div><div class="ttl">Assign item</div><div class="sub">to Lina Brandt · AT-1248</div></div>' +
      '<div class="grow"></div><button class="assign-x">' + SVG.x + '</button></div>' +
    '<div class="assign-body">' + body + '</div>' +
    '<div class="assign-foot">' + foot + '</div></div></div>';
}
const ab9  = function(){ return detailPane('Items', itemsTab({}), { overlay: assignModal({ mode: 'select', cat: 'Ticket' }), minH: 760 }); };
const ab10 = function(){ return detailPane('Items', itemsTab({}), { overlay: assignModal({ mode: 'single', template: 'Weekend Ticket', cat: 'Ticket', dateMode: 'chips', dateVal: 'Weekend', qty: 2 }), minH: 820 }); };
const ab11 = function(){ return detailPane('Items', itemsTab({}), { overlay: assignModal({ mode: 'multi', cat: 'Ticket' }), minH: 780 }); };
const ab12 = function(){ return detailPane('Items', itemsTab({}), { overlay: assignModal({ mode: 'single', template: 'Saturday Ticket', cat: 'Ticket', dateMode: 'fixed', dateVal: 'Sat Jun 20', qty: 1 }), minH: 760 }); };
const ab13 = function(){ return detailPane('Items', itemsTab({}), { overlay: assignModal({ mode: 'single', template: 'Meal voucher', cat: 'Meal', dateMode: 'search', dateVal: '', qty: 20 }), minH: 900 }); };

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
  const dl = g.dl === 'yes' ? '<button class="ix-dl wide">' + SVG.download + (g.qty > 1 ? 'Download all' : 'Download') + '</button>' : '';
  return '<div class="mi-card v2' + (g.attention ? ' attention' : '') + '">' +
    '<div class="mi-head">' + catIc(g.cat) +
      '<div class="mi-id"><div class="mi-name">' + g.name + (g.qty > 1 ? ' ' + qtyPill(g.qty) : '') + '</div>' +
        '<div class="mi-meta">' + g.cat + ' · ' + g.variant + ' · ' + g.date + '</div></div>' +
      '<button class="ix-more">' + SVG.more + '</button></div>' +
    '<div class="mi-state">' + dotLabel(g.appr, APPR_LABEL[g.appr]) + '<span class="state-sub">· ' + issueSummary(g) + '</span></div>' +
    '<div class="mi-actions"><div class="grow"></div>' + dl + '<button class="mini-link">Details ' + SVG.caret + '</button></div></div>';
}
function ab14(){
  const body =
    '<div class="m-search"><div class="tb-search" style="max-width:none"><span class="ic-l">' + SVG.search + '</span><input placeholder="Search assigned items" readonly></div></div>' +
    '<div class="m-chiprow"><span class="fchip on">All</span><span class="fchip">Needs review<span class="ct">2</span></span><span class="fchip">Issued<span class="ct">3</span></span><span class="fchip">Downloadable<span class="ct">3</span></span></div>' +
    '<div class="m-scroll"><div class="mi-wrap">' + STD.map(function(id){ return miCard(groupById(id)); }).join('') + '</div></div>' +
    '<div class="m-actbar"><button class="btn primary block lg">' + SVG.plus + ' Assign item</button></div>';
  return mobileShell({ title: 'Assigned items', meta: 'Lina Brandt · 5 items · 6 total', left: mBack, right: '<button class="icon-btn">' + SVG.filter + '</button>', body: body });
}

/* mobile detail sheet — compact lifecycle + individual copies */
function mKV(rows){
  return '<div class="mkv">' + rows.map(function(r){
    return '<div class="mkv-r"><span class="mkv-k">' + r[0] + '</span><span class="mkv-v">' + r[1] + '</span></div>';
  }).join('') + '</div>';
}
function mCopy(i, c){
  return '<div class="mcopy"><span class="mc-n">' + pad(i) + '</span>' + statusDot(c.issue) + '<span class="grow"></span>' +
    (c.issued ? '<span class="mc-meta">' + c.issued.date + ' · ' + c.issued.who + '</span>' : '') +
    (c.dl === 'yes' ? '<button class="tc-dl ic">' + SVG.download + '</button>' : '') + '</div>';
}
function ab15(){
  const g = groupById('g_wtix');
  const copies = copiesOf(g);
  const body =
    '<div class="md-scroll">' +
      '<div class="md-hero">' + catIc(g.cat) +
        '<div><div class="md-nm">' + g.name + ' ' + qtyPill(g.qty) + '</div>' +
        '<div class="md-meta">' + g.cat + ' · ' + g.variant + ' · ' + g.date + '</div>' +
        '<div class="md-state">' + dotLabel(g.appr, APPR_LABEL[g.appr]) + '<span class="state-sub">· ' + issueSummary(g) + '</span></div></div></div>' +
      '<div class="md-sec"><div class="md-h">Assignment</div>' + mKV([['Item', g.name], ['Quantity', String(g.qty)], ['Variant', g.variant], ['Date', g.date]]) + '</div>' +
      '<div class="md-sec"><div class="md-h">Lifecycle</div>' + mKV([['Requested', byLine(g.lc.requested)], ['Approved', byLine(g.lc.approved)], ['Issue', issueSummary(g)], ['Download', dlPhrase(g)]]) + '</div>' +
      '<div class="md-sec"><div class="md-h">Individual tickets<span class="ct">' + g.qty + '</span></div>' +
        copies.map(function(c, i){ return mCopy(i + 1, c); }).join('') + '</div>' +
    '</div>' +
    '<div class="m-actbar"><button class="btn ghost">' + SVG.edit + ' Edit</button><button class="btn primary mflex">' + SVG.download + ' Download all</button></div>';
  return mobileShell({ title: g.name, meta: 'Assigned item', left: mBack, right: '<button class="icon-btn">' + SVG.more + '</button>', body: body });
}
function ab16(){
  const body =
    '<div class="msheet-list" style="padding-top:8px">' +
      '<div class="assign-config-h" style="padding:6px 2px 8px"><button class="back" style="width:26px;height:26px;display:grid;place-items:center;color:var(--text-muted)">' + SVG.back + '</button>' + catIc('Ticket') + '<span class="nm">Weekend Ticket</span><span class="grow"></span></div>' +
      '<div class="cfg-row mrow"><span class="k">Ticket type</span><select class="isel" style="width:100%"><option>General Admission</option></select></div>' +
      '<div class="cfg-row mrow top"><span class="k" style="padding-top:5px">Date</span><div>' + dateChips(['Weekend', 'Sat Jun 20', 'Sun Jun 21'], 'Weekend') + '</div></div>' +
      '<div class="cfg-row mrow"><span class="k">Quantity</span>' + stepper(2) + '</div>' +
      '<div class="assign-sum" style="margin-top:10px">' + SVG.check + '2 Weekend Tickets will be assigned</div>' +
      '<div class="passive"><i class="d"></i>Will require review</div>' +
    '</div>' +
    '<div class="m-actbar"><button class="btn ghost">Add another</button><button class="btn primary mflex">Assign 2 tickets</button></div>';
  return mobileShell({ title: 'Assign item', meta: 'Configure', left: mBack, body: body });
}
function ab17(){
  const body =
    '<div class="msheet-list" style="padding-top:12px">' +
      '<div class="draft-h" style="margin:0 2px 9px">Assignments to add<span class="ct">4</span></div>' +
      draftLine(2, 'Weekend Ticket', 'Ticket', 'General Admission · Weekend') +
      draftLine(1, 'VIP Wristband', 'Wristband', 'VIP Area · Sun Jun 21') +
      draftLine(1, 'Weekend Parking Ticket', 'Parking', 'Lot A · Weekend') +
      '<button class="draft-add" style="margin-top:10px">' + SVG.plus + ' Add another item</button>' +
      '<div class="passive" style="margin-top:12px"><i class="d"></i>All new items will require review</div>' +
    '</div>' +
    '<div class="m-actbar"><button class="btn primary block lg">Assign 4 items</button></div>';
  return mobileShell({ title: 'Assign items', meta: '4 items in draft', left: mBack, body: body });
}

window.ARTBOARDS = [
  { id:'a1',  group:'Overview',       w:714, label:'01 · Overview preview',           sub:'Capped to 5 · functional rows · view all',        render:ab1 },
  { id:'a2',  group:'Items',          w:714, label:'02 · Items — Grouped by default',  sub:'No group control · Weekend Ticket ×2 as one row', render:ab2 },
  { id:'a3',  group:'Items',          w:714, label:'03 · Items — ×2 detail',           sub:'Assignment · Lifecycle · individual-tickets table', render:ab3 },
  { id:'a4',  group:'Items',          w:714, label:'04 · Items — ×20 detail',          sub:'Counts + Download all + 5-row preview · show more', render:ab4 },
  { id:'a5',  group:'Items',          w:714, label:'05 · Items — Single detail',       sub:'Same model · no copies table for qty 1',          render:ab5 },
  { id:'a6',  group:'Items',          w:714, label:'06 · Items — Info popover',        sub:'Same facts in a compact popover alternative',     render:ab6 },
  { id:'a7',  group:'Items',          w:714, label:'07 · Items — Quick inline edit',   sub:'One field swapped in-row · save / cancel',        render:ab7 },
  { id:'a8',  group:'Items',          w:714, label:'08 · Items — Edit all fields',     sub:'Compact edit area · issue state read-only',       render:ab8 },
  { id:'a9',  group:'Assign flow',    w:714, label:'09 · Assign — Select item',        sub:'Picker only · config waits',                      render:ab9 },
  { id:'a10', group:'Assign flow',    w:714, label:'10 · Assign — Single (×2)',        sub:'“Assign 2 tickets” · will require review',        render:ab10 },
  { id:'a11', group:'Assign flow',    w:714, label:'11 · Assign — Multiple draft',     sub:'Several item types · Edit / Remove · Assign 4',   render:ab11 },
  { id:'a12', group:'Assign flow',    w:714, label:'12 · Assign — Date chips',         sub:'Few valid dates → fixed / toggle',                render:ab12 },
  { id:'a13', group:'Assign flow',    w:714, label:'13 · Assign — Date search',        sub:'Many valid dates → searchable dropdown',          render:ab13 },
  { id:'a14', group:'Mobile',         w:390, label:'14 · Mobile items',                sub:'Grouped cards · one status line · details',       render:ab14 },
  { id:'a15', group:'Mobile',         w:390, label:'15 · Mobile item detail',          sub:'Compact lifecycle + individual copies',           render:ab15 },
  { id:'a16', group:'Mobile',         w:390, label:'16 · Mobile assign — Single',      sub:'Configure · “Assign 2 tickets”',                  render:ab16 },
  { id:'a17', group:'Mobile',         w:390, label:'17 · Mobile assign — Draft',       sub:'Multiple items · “Assign 4 items”',               render:ab17 },
];
})();
