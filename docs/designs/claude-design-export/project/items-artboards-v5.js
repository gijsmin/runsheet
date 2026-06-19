/* items-artboards-v5.js — v8. The list is an EDITING surface: clicking a row
   opens the inline Edit assignment form. Details no longer render inline — the
   info icon opens a calm detail dialog (desktop) / sheet (mobile) with natural
   labels and a collapsible individual-copies list. Downloads are direct row
   actions. Depends on window.IR. Exposes window.ARTBOARDS. */
(function(){
const R = window.IR;
const { SVG, catIc, groupById, dotLabel, moreBtn, infoBtn, dateChips, dateFixed, dateCombo,
        statusLabel, groupState, downloadAction, detailPane, quickFields,
        relatedSection, recentActivity, groupSub, byLine, copiesOf } = R;

function pad(n){ return n < 10 ? '0' + n : '' + n; }
function copyHead(cat){ return 'Individual ' + (cat === 'Meal' ? 'vouchers' : cat === 'Ticket' ? 'tickets' : 'copies'); }

/* ───────── row title + quiet metadata ───────── */
function nameTitle(g){
  return '<span class="ix-qty">' + g.qty + '×</span> <span class="ix-name">' + g.name + '</span>' +
    (g.date ? ' <span class="ix-dot">·</span> <span class="ix-when">' + g.date + '</span>' : '');
}
function subLine(g){ return '<span class="cat">' + g.cat + '</span> · ' + g.desc; }

/* ───────── grouped row (Overview + Items) ───────── */
function groupRow(g, o){
  o = o || {};
  const caret = o.caret ? '<span class="ix-caret' + (o.open ? ' open' : '') + '">' + SVG.caret + '</span>' : '';
  const right = '<div class="ix-right">' + groupState(g) + downloadAction(g) + infoBtn() + moreBtn() + '</div>';
  return '<div class="ix v2' + (o.caret ? ' has-caret' : '') +
    (o.attention && g.attention ? ' attention' : '') + (o.open ? ' editing' : '') + '">' +
    caret + catIc(g.cat) +
    '<div class="ix-main"><div class="ix-name-line">' + nameTitle(g) + '</div>' +
      '<div class="ix-sub">' + subLine(g) + '</div></div>' +
    right + '</div>';
}

/* ═══════════════════════════════════════════════════════════════
   Edit assignment form (inline, opened by row click)
   ═══════════════════════════════════════════════════════════════ */
function itemCombo(g){
  return '<button class="item-combo wide">' + catIc(g.cat) +
    '<span class="ic-main"><span class="ic-nm">' + g.name + '</span><span class="ic-sub">' + g.cat + ' · ' + g.desc + '</span></span>' +
    '<span class="ic-chev">' + SVG.search + '</span></button>';
}
function stepper(v){ return '<span class="stepper"><button>' + SVG.minus + '</button><span class="val">' + v + '</span><button>' + SVG.plus + '</button></span>'; }
function dateControl(g){
  if (g.dateMode === 'fixed')  return dateFixed(g.date);
  if (g.dateMode === 'search') return dateCombo(g.date || 'Select a day…', false, true);
  return dateChips(['Weekend', 'Sat Jun 20', 'Sun Jun 21'], g.date);
}
function editForm(g){
  const dateRow = g.dateMode === 'none' ? '' :
    '<div class="ef-row top"><span class="k">Date</span><div>' + dateControl(g) +
      (g.dateMode === 'chips' ? '<div class="cfg-hint">Only dates this item is valid on.</div>' : '') + '</div></div>';
  const approveBtn = g.status === 'approved'
    ? '<span class="ef-approved">Already approved</span>'
    : '<button class="btn sm">Save &amp; approve</button>';
  return '<div class="editf">' +
    '<div class="ef-h">Edit assignment</div>' +
    '<div class="ef-row"><span class="k">Quantity</span><div class="qcol">' + stepper(g.qty) + '</div></div>' +
    '<div class="ef-row top"><span class="k">Item</span>' + itemCombo(g) + '</div>' +
    dateRow +
    '<div class="ef-foot"><span class="helper">' + SVG.info + ' Changes are logged to activity</span><div class="grow"></div>' +
      '<button class="btn sm ghost">Cancel</button>' + approveBtn + '<button class="btn sm primary">Save</button></div></div>';
}

/* ═══════════════════════════════════════════════════════════════
   Detail dialog (inspection only) — desktop
   ═══════════════════════════════════════════════════════════════ */
function dlgFacts(g){
  const rows = [];
  if (g.qty > 1) rows.push(['Quantity', String(g.qty)]);
  rows.push(['Assigned', g.createdAt + ' by ' + g.createdBy]);
  rows.push(['Updated', g.updatedAt]);
  if (g.dl) rows.push(['Download', g.qty > 1 ? g.qty + ' available' : 'Available']);
  else if (g.status !== 'approved') rows.push(['Download', 'Available after approval']);
  if (g.issued) rows.push(['Issued', g.issued.date + ' by ' + g.issued.who]);
  return '<div class="dfacts">' + rows.map(function(r){
    return '<div class="dfact"><span class="df-k">' + r[0] + '</span><span class="df-v">' + r[1] + '</span></div>';
  }).join('') + '</div>';
}
function copyMiniRow(i, c){
  const dl = c.dl ? '<button class="tc-dl">' + SVG.download + 'Download</button>' : '<span class="cm-na">Not downloadable</span>';
  return '<div class="cmini"><span class="cm-n">' + pad(i) + '</span><span class="cm-sep">·</span>' +
    dotLabel(c.status, statusLabel(c.status)) + '<span class="grow"></span>' + dl + '</div>';
}
function copiesMini(g){
  const copies = copiesOf(g);
  const rows = copies.slice(0, 5).map(function(c, i){ return copyMiniRow(i + 1, c); }).join('');
  const more = g.qty > 5 ? '<button class="cmini-more">Show ' + (g.qty - 5) + ' more ' + SVG.chev + '</button>' : '';
  return '<div class="copies-mini">' + rows + more + '</div>';
}
function dlgDisclosure(g, open){
  return '<div class="dlg-disc">' +
    '<button class="disc-row' + (open ? ' open' : '') + '"><span class="disc-caret">' + SVG.caret + '</span>' +
      copyHead(g.cat) + '<span class="ct">' + g.qty + '</span><span class="grow"></span>' +
      (open ? '' : '<span class="disc-hint">' + (g.dl ? 'Download individually' : 'View') + '</span>') + '</button>' +
    (open ? copiesMini(g) : '') + '</div>';
}
function dlgActions(g){
  const dl = g.dl ? '<button class="btn sm dl">' + SVG.download + ' ' + (g.qty > 1 ? 'Download all' : 'Download') + '</button>' : '';
  return '<div class="dlg-actions"><button class="btn sm">' + SVG.edit + ' Edit assignment</button>' + dl +
    '<div class="grow"></div><button class="btn sm ghost">More</button></div>';
}
function detailDialog(g, o){
  o = o || {};
  return '<div class="dlg-scrim"><div class="dlg">' +
    '<div class="dlg-head">' + catIc(g.cat) +
      '<div class="dlg-tt"><div class="dlg-nm">' + nameTitle(g) + '</div><div class="dlg-meta">' + subLine(g) + '</div>' +
        '<div class="dlg-status">' + dotLabel(g.status, statusLabel(g.status)) + '</div></div>' +
      '<button class="assign-x">' + SVG.x + '</button></div>' +
    '<div class="dlg-body">' + dlgFacts(g) + dlgActions(g) + (g.qty > 1 ? dlgDisclosure(g, o.copiesOpen) : '') + '</div>' +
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
    html += groupRow(g, { caret: true, attention: true, open: open });
    if (open) html += editForm(g);
  });
  return html + '</div>';
}
function itemsTab(o, summaryHtml){
  return '<div class="itab">' + itabTools() + itabChips() + itabSummary(summaryHtml) + itabList(o) + '</div>';
}

/* ═══════════════════════════════════════════════════════════════
   Overview preview — info opens details (preview, never inline edit)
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
   ARTBOARDS
   ═══════════════════════════════════════════════════════════════ */
const ab1 = function(){ return detailPane('Items', itemsTab({})); };
const ab2 = function(){ return detailPane('Items', itemsTab({ openId: 'g_wtix' })); };
const ab3 = function(){ return detailPane('Items', itemsTab({}), { overlay: detailDialog(groupById('g_park')), minH: 640 }); };
const ab4 = function(){ return detailPane('Items', itemsTab({}), { overlay: detailDialog(groupById('g_wtix')), minH: 640 }); };
const ab5 = function(){ return detailPane('Items', itemsTab({}), { overlay: detailDialog(groupById('g_wtix'), { copiesOpen: true }), minH: 680 }); };
const ab6 = function(){
  const sum = 'Showing <b>6</b> assigned items · <b>26</b> total assigned · <b>2</b> pending review';
  return detailPane('Items', itemsTab({ ids: STD.concat(['g_meal']) }, sum), { overlay: detailDialog(groupById('g_meal')), minH: 700 });
};
const ab7 = function(){
  const sum = 'Showing <b>6</b> assigned items · <b>26</b> total assigned · <b>2</b> pending review';
  return detailPane('Items', itemsTab({ ids: STD.concat(['g_meal']) }, sum), { overlay: detailDialog(groupById('g_meal'), { copiesOpen: true }), minH: 760 });
};
const ab8 = function(){
  return detailPane('Overview', '<div class="dp-body">' + quickFields() + assignedPreview() + relatedSection() + recentActivity() + '</div>',
    { overlay: detailDialog(groupById('g_park')), minH: 640 });
};

/* ═══════════════════════════════════════════════════════════════
   Mobile
   ═══════════════════════════════════════════════════════════════ */
function mobileShell(opts){
  return '<div class="att" style="background:var(--panel-bg)"><div class="m-shell"' + (opts.rel ? ' style="position:relative"' : '') + '>' +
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
      '<button class="mi-info" title="Details">' + SVG.info + '</button><button class="ix-more">' + SVG.more + '</button></div>' +
    '<div class="mi-state">' + dotLabel(g.status, statusLabel(g.status)) + '<span class="state-sub">· ' + groupSub(g) + '</span></div>' +
    '<div class="mi-actions"><div class="grow"></div>' + dl + '<button class="mini-link">Tap to edit ' + SVG.caret + '</button></div></div>';
}
function listBody(){
  return '<div class="m-search"><div class="tb-search" style="max-width:none"><span class="ic-l">' + SVG.search + '</span><input placeholder="Search assigned items" readonly></div></div>' +
    '<div class="m-chiprow"><span class="fchip on">All</span><span class="fchip">Pending<span class="ct">2</span></span><span class="fchip">Approved<span class="ct">4</span></span><span class="fchip">Downloadable<span class="ct">3</span></span></div>' +
    '<div class="m-scroll"><div class="mi-wrap">' + STD.map(function(id){ return miCard(groupById(id)); }).join('') + '</div></div>';
}
function ab9(){
  const body = listBody() + '<div class="m-actbar"><button class="btn primary block lg">' + SVG.plus + ' Assign item</button></div>';
  return mobileShell({ title: 'Assigned items', meta: 'Lina Brandt · 5 items · 6 total', left: mBack, right: '<button class="icon-btn">' + SVG.filter + '</button>', body: body });
}
function ab10(){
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
      '</div></div>' +
    '<div class="m-actbar col"><button class="btn primary block lg">Save</button><button class="btn block">Save &amp; approve</button></div>';
  return mobileShell({ title: 'Edit assignment', meta: g.name, left: mBack, body: body });
}
function detailSheet(g, open){
  const dl = g.dl ? '<button class="btn primary mflex">' + SVG.download + ' ' + (g.qty > 1 ? 'Download all' : 'Download') + '</button>' : '';
  const sheet =
    '<div class="m-scrim"></div>' +
    '<div class="m-sheet detail-sheet">' +
      '<div class="handle"></div>' +
      '<div class="ms-head">' + catIc(g.cat) +
        '<div class="ms-tt"><div class="ms-nm"><span class="ix-qty">' + g.qty + '×</span> ' + g.name + (g.date ? ' <span class="ix-dot">·</span> <span class="ix-when">' + g.date + '</span>' : '') + '</div>' +
          '<div class="ms-meta">' + subLine(g) + '</div></div>' +
        '<button class="assign-x">' + SVG.x + '</button></div>' +
      '<div class="ms-status">' + dotLabel(g.status, statusLabel(g.status)) + '</div>' +
      '<div class="ms-body">' + dlgFacts(g) + '</div>' +
      (g.qty > 1 ? dlgDisclosure(g, open) : '') +
      '<div class="ms-foot"><button class="btn">' + SVG.edit + ' Edit</button>' + dl + '<button class="btn ghost">More</button></div>' +
    '</div>';
  return '<div class="m-scroll" style="opacity:.5"><div class="mi-wrap">' + STD.map(function(id){ return miCard(groupById(id)); }).join('') + '</div></div>' + sheet;
}
function ab11(){
  return mobileShell({ title: 'Assigned items', meta: 'Lina Brandt', left: mBack, right: '<button class="icon-btn">' + SVG.filter + '</button>', rel: true, body: detailSheet(groupById('g_park'), false) });
}
function ab12(){
  return mobileShell({ title: 'Assigned items', meta: 'Lina Brandt', left: mBack, right: '<button class="icon-btn">' + SVG.filter + '</button>', rel: true, body: detailSheet(groupById('g_wtix'), true) });
}

window.ARTBOARDS = [
  { id:'a1',  group:'Items',         w:714, label:'01 · Items — Default list',        sub:'Info icons · no inline details',                  render:ab1 },
  { id:'a2',  group:'Items',         w:714, label:'02 · Items — Row → inline edit',   sub:'Row click opens Edit assignment',                 render:ab2 },
  { id:'a3',  group:'Detail dialog', w:714, label:'03 · Dialog — Single item',        sub:'Info icon · Assigned · Updated · Download',        render:ab3 },
  { id:'a4',  group:'Detail dialog', w:714, label:'04 · Dialog — Grouped item',       sub:'Quantity · individual list collapsed',            render:ab4 },
  { id:'a5',  group:'Detail dialog', w:714, label:'05 · Dialog — Individual tickets', sub:'Disclosure expanded · 01 · Approved · Download',   render:ab5 },
  { id:'a6',  group:'Detail dialog', w:714, label:'06 · Dialog — Meal ×20 collapsed', sub:'Summary only · vouchers collapsed',               render:ab6 },
  { id:'a7',  group:'Detail dialog', w:714, label:'07 · Dialog — Meal ×20 first 5',   sub:'First 5 vouchers · “Show 15 more”',               render:ab7 },
  { id:'a8',  group:'Overview',      w:714, label:'08 · Overview — Info → dialog',     sub:'Preview rows · info opens details',               render:ab8 },
  { id:'a9',  group:'Mobile',        w:390, label:'09 · Mobile — Items list',         sub:'Tap to edit · info · download',                   render:ab9 },
  { id:'a10', group:'Mobile',        w:390, label:'10 · Mobile — Row → edit sheet',   sub:'Quantity · Item · Date · Save',                   render:ab10 },
  { id:'a11', group:'Mobile',        w:390, label:'11 · Mobile — Info → detail sheet',sub:'Single item · collapsed copies',                  render:ab11 },
  { id:'a12', group:'Mobile',        w:390, label:'12 · Mobile — Grouped detail',     sub:'Individual downloads expanded',                   render:ab12 },
];
})();
