/* items-artboards-v6.js — v9. Refines the editing/inspection split.
   Edit assignment = one connected control (stepper joined to item selector).
   Detail dialog = a header status summary + Assigned/Status/Issued/Updated
   facts (no inventory-count row) + per-entry rows carrying their own status,
   issued line and download. Depends on window.IR. Exposes window.ARTBOARDS. */
(function(){
const R = window.IR;
const { SVG, catIc, groupById, dotLabel, moreBtn, infoBtn, dateChips, dateFixed, dateCombo,
        statusLabel, statusSummaryLine, statusFact, issuedFact, groupState, downloadAction,
        detailPane, groupSub, copiesOf } = R;

function pad(n){ return n < 10 ? '0' + n : '' + n; }
function copyHead(cat){ return 'Individual ' + (cat === 'Meal' ? 'vouchers' : cat === 'Ticket' ? 'tickets' : 'copies'); }

/* ───────── row title + quiet metadata ───────── */
function nameTitle(g){
  return '<span class="ix-qty">' + g.qty + '×</span> <span class="ix-name">' + g.name + '</span>' +
    (g.date ? ' <span class="ix-dot">·</span> <span class="ix-when">' + g.date + '</span>' : '');
}
function subLine(g){ return '<span class="cat">' + g.cat + '</span> · ' + g.desc; }

/* ───────── grouped row ───────── */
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
   Edit assignment form — one connected Assignment control
   ═══════════════════════════════════════════════════════════════ */
function stepper(v){ return '<span class="stepper"><button>' + SVG.minus + '</button><span class="val">' + v + '</span><button>' + SVG.plus + '</button></span>'; }
function itemComboRow(g){
  return '<button class="item-combo row">' + catIc(g.cat) + '<span class="ic-nm">' + g.name + '</span><span class="grow"></span><span class="ic-chev">' + SVG.search + '</span></button>';
}
function assignControl(g, qty){ return '<div class="assign-ctl">' + stepper(qty) + itemComboRow(g) + '</div>'; }
function dateControl(g){
  if (g.dateMode === 'fixed')  return dateFixed(g.date);
  if (g.dateMode === 'search') return dateCombo(g.date || 'Select a day…', false, true);
  return dateChips(['Weekend', 'Sat Jun 20', 'Sun Jun 21'], g.date);
}
function editForm(g, o){
  o = o || {};
  const qty = o.qtyVal || g.qty;
  let helper = '';
  if (o.qtyVal && o.qtyVal !== g.qty){
    const warn = (o.qtyVal < g.qty && g.issuedCount) ? '<div class="ef-warn">' + SVG.info + ' Removing issued entries may require confirmation.</div>' : '';
    helper = '<div class="ef-effect"><b>Quantity will become ' + o.qtyVal + '</b></div>' + warn;
  }
  const dateRow = g.dateMode === 'none' ? '' :
    '<div class="ef-row top"><span class="k">Date</span><div>' + dateControl(g) +
      (g.dateMode === 'chips' ? '<div class="cfg-hint">Only dates this item is valid on.</div>' : '') + '</div></div>';
  const approveBtn = g.status === 'approved'
    ? '<span class="ef-approved">Already approved</span>'
    : '<button class="btn sm">Save &amp; approve</button>';
  return '<div class="editf">' +
    '<div class="ef-h">Edit assignment</div>' +
    '<div class="ef-row top"><span class="k">Assignment</span><div class="acol">' + assignControl(g, qty) + helper + '</div></div>' +
    dateRow +
    '<div class="ef-foot"><div class="grow"></div>' +
      '<button class="btn sm ghost">Cancel</button>' + approveBtn + '<button class="btn sm primary">Save</button></div></div>';
}

/* ═══════════════════════════════════════════════════════════════
   Detail dialog — status summary + facts + per-entry rows
   ═══════════════════════════════════════════════════════════════ */
function dlgFacts(g){
  const rows = [
    ['Assigned', g.createdAt + ' by ' + g.createdBy],
    ['Status', g.qty > 1 ? statusFact(g) : statusLabel(g.status)],
  ];
  if (g.qty > 1) rows.push(['Issued', issuedFact(g)]);
  else if (g.issued) rows.push(['Issued', g.issued.date + ' by ' + g.issued.who]);
  rows.push(['Updated', g.updatedAt]);
  return '<div class="dfacts">' + rows.map(function(r){
    return '<div class="dfact"><span class="df-k">' + r[0] + '</span><span class="df-v">' + r[1] + '</span></div>';
  }).join('') + '</div>';
}
function entryRow(i, c){
  const dl = c.dl ? '<button class="tc-dl">' + SVG.download + 'Download</button>' : '';
  const issued = c.issued ? 'Issued ' + c.issued.date + ' by ' + c.issued.who : 'Not issued';
  return '<div class="entry"><div class="en-main"><div class="en-top"><span class="en-n">' + pad(i) + '</span>' +
      '<span class="cm-sep">·</span>' + dotLabel(c.status, statusLabel(c.status)) + '</div>' +
      '<div class="en-sub">' + issued + '</div></div>' +
    '<div class="en-act">' + dl + '</div></div>';
}
function entriesBlock(g){
  const copies = copiesOf(g);
  const head = '<div class="entries-h">' + copyHead(g.cat) + '<span class="ct">' + g.qty + '</span></div>';
  if (g.qty <= 5){
    return '<div class="entries">' + head + copies.map(function(c, i){ return entryRow(i + 1, c); }).join('') + '</div>';
  }
  const notIssued = g.qty - (g.issuedCount || 0);
  const summary = '<div class="entries-sum">' + g.qty + ' assigned · ' + (g.issuedCount || 0) + ' issued · ' + notIssued + ' not issued</div>';
  const more = '<button class="cmini-more">Show ' + (g.qty - 5) + ' more ' + SVG.chev + '</button>';
  return '<div class="entries">' + head + summary + copies.slice(0, 5).map(function(c, i){ return entryRow(i + 1, c); }).join('') + more + '</div>';
}
function dlgActions(g){
  const dl = g.dl ? '<button class="btn sm dl">' + SVG.download + ' ' + (g.qty > 1 ? 'Download all' : 'Download') + '</button>' : '';
  return '<div class="dlg-actions"><button class="btn sm">' + SVG.edit + ' Edit assignment</button>' + dl +
    '<div class="grow"></div><button class="btn sm ghost">More</button></div>';
}
function statusDotClass(g){
  const ap = g.approvedCount != null ? g.approvedCount : (g.status === 'approved' ? g.qty : 0);
  return (g.qty > 1 && ap < g.qty) ? 'pending' : (g.status === 'approved' ? 'approved' : 'pending');
}
function detailDialog(g){
  return '<div class="dlg-scrim"><div class="dlg">' +
    '<div class="dlg-head">' + catIc(g.cat) +
      '<div class="dlg-tt"><div class="dlg-nm">' + nameTitle(g) + '</div><div class="dlg-meta">' + subLine(g) + '</div>' +
        '<div class="dlg-status"><i class="sdot ' + statusDotClass(g) + '"></i>' + statusSummaryLine(g) + '</div></div>' +
      '<button class="assign-x">' + SVG.x + '</button></div>' +
    '<div class="dlg-body">' + dlgFacts(g) + dlgActions(g) + (g.qty > 1 ? entriesBlock(g) : '') + '</div>' +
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
  let html = '<div class="itab-list">';
  STD.forEach(function(id){
    const g = groupById(id);
    const open = o.openId === id;
    html += groupRow(g, { caret: true, attention: true, open: open });
    if (open) html += editForm(g, o.editOpts);
  });
  return html + '</div>';
}
function itemsTab(o, summaryHtml){
  return '<div class="itab">' + itabTools() + itabChips() + itabSummary(summaryHtml) + itabList(o) + '</div>';
}

/* ═══════════════════════════════════════════════════════════════
   ARTBOARDS
   ═══════════════════════════════════════════════════════════════ */
const ab1 = function(){ return detailPane('Items', itemsTab({})); };
const ab2 = function(){ return detailPane('Items', itemsTab({ openId: 'g_wtix' })); };
const ab3 = function(){ return detailPane('Items', itemsTab({ openId: 'g_wtix', editOpts: { qtyVal: 3 } })); };
const ab4 = function(){ return detailPane('Items', itemsTab({}), { overlay: detailDialog(groupById('g_park')), minH: 620 }); };
const ab5 = function(){ return detailPane('Items', itemsTab({}), { overlay: detailDialog(groupById('g_wtix')), minH: 720 }); };
const ab6 = function(){ return detailPane('Items', itemsTab({}), { overlay: detailDialog(groupById('g_meal')), minH: 820 }); };
const ab7 = function(){ return detailPane('Items', itemsTab({}), { overlay: detailDialog(groupById('g_mealx')), minH: 840 }); };

/* ───────── Mobile ───────── */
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
function ab8(){
  const g = groupById('g_wtix');
  const body =
    '<div class="md-scroll">' +
      '<div class="md-hero">' + catIc(g.cat) +
        '<div><div class="md-nm"><span class="ix-qty">' + g.qty + '×</span> ' + g.name + '</div>' +
        '<div class="md-meta">' + g.cat + ' · ' + g.desc + ' · ' + g.date + '</div></div></div>' +
      '<div class="md-form">' +
        '<div class="ef-h" style="padding:0 0 8px">Edit assignment</div>' +
        '<div class="mfield"><span class="k">Assignment</span>' + assignControl(g, 2) + '</div>' +
        '<div class="mfield top"><span class="k">Date</span><div>' + dateChips(['Weekend', 'Sat Jun 20', 'Sun Jun 21'], g.date) + '</div></div>' +
      '</div></div>' +
    '<div class="m-actbar col"><button class="btn primary block lg">Save</button><button class="btn block">Save &amp; approve</button></div>';
  return mobileShell({ title: 'Edit assignment', meta: g.name, left: mBack, body: body });
}
function detailSheet(g){
  const dl = g.dl ? '<button class="btn primary mflex">' + SVG.download + ' ' + (g.qty > 1 ? 'Download all' : 'Download') + '</button>' : '';
  const sheet =
    '<div class="m-scrim"></div>' +
    '<div class="m-sheet detail-sheet">' +
      '<div class="handle"></div>' +
      '<div class="ms-head">' + catIc(g.cat) +
        '<div class="ms-tt"><div class="ms-nm"><span class="ix-qty">' + g.qty + '×</span> ' + g.name + (g.date ? ' <span class="ix-dot">·</span> <span class="ix-when">' + g.date + '</span>' : '') + '</div>' +
          '<div class="ms-meta">' + subLine(g) + '</div></div>' +
        '<button class="assign-x">' + SVG.x + '</button></div>' +
      '<div class="ms-status"><i class="sdot ' + statusDotClass(g) + '"></i>' + statusSummaryLine(g) + '</div>' +
      '<div class="ms-scrollbody">' + dlgFacts(g) + (g.qty > 1 ? entriesBlock(g) : '') + '</div>' +
      '<div class="ms-foot"><button class="btn">' + SVG.edit + ' Edit</button>' + dl + '<button class="btn ghost">More</button></div>' +
    '</div>';
  return '<div class="m-scroll" style="opacity:.5"><div class="mi-wrap">' + STD.map(function(id){ return miCard(groupById(id)); }).join('') + '</div></div>' + sheet;
}
function ab9(){
  return mobileShell({ title: 'Assigned items', meta: 'Lina Brandt', left: mBack, right: '<button class="icon-btn">' + SVG.filter + '</button>', rel: true, body: detailSheet(groupById('g_wtix')) });
}
/* compact half-page edit sheet (bottom-sheet variant) */
function editSheetHalf(g){
  const approveBtn = g.status === 'approved'
    ? '<span class="ef-approved">Already approved</span>'
    : '<button class="btn">Save &amp; approve</button>';
  const sheet =
    '<div class="m-scrim"></div>' +
    '<div class="m-sheet edit-sheet">' +
      '<div class="handle"></div>' +
      '<div class="ms-head simple"><div class="ms-tt"><div class="ms-nm">Edit assignment</div>' +
        '<div class="ms-meta">' + g.qty + '× ' + g.name + ' · ' + g.date + '</div></div>' +
        '<button class="assign-x">' + SVG.x + '</button></div>' +
      '<div class="es-body">' +
        '<div class="mfield"><span class="k">Assignment</span>' + assignControl(g, g.qty) + '</div>' +
        '<div class="mfield top"><span class="k">Date</span><div>' + dateChips(['Weekend', 'Sat Jun 20', 'Sun Jun 21'], g.date) + '</div></div>' +
      '</div>' +
      '<div class="es-foot"><button class="btn ghost">Cancel</button><div class="grow"></div>' + approveBtn + '<button class="btn primary">Save</button></div>' +
    '</div>';
  return '<div class="m-scroll" style="opacity:.5"><div class="mi-wrap">' + STD.map(function(id){ return miCard(groupById(id)); }).join('') + '</div></div>' + sheet;
}
function ab10(){
  return mobileShell({ title: 'Assigned items', meta: 'Lina Brandt', left: mBack, right: '<button class="icon-btn">' + SVG.filter + '</button>', rel: true, body: editSheetHalf(groupById('g_park')) });
}

window.ARTBOARDS = [
  { id:'a1',  group:'Items',         w:714, label:'01 · Items — Default list',        sub:'Clean rows · status · download · info · more',    render:ab1 },
  { id:'a2',  group:'Items',         w:714, label:'02 · Edit — Combined control',     sub:'Stepper + item selector as one Assignment row',   render:ab2 },
  { id:'a3',  group:'Items',         w:714, label:'03 · Edit — Quantity 2 → 3',       sub:'“Quantity will become 3”',                        render:ab3 },
  { id:'a4',  group:'Detail dialog', w:714, label:'04 · Dialog — Single (issued)',    sub:'Status summary · issued info',                    render:ab4 },
  { id:'a5',  group:'Detail dialog', w:714, label:'05 · Dialog — ×2 entries shown',   sub:'Both tickets inline · per-entry issued',          render:ab5 },
  { id:'a6',  group:'Detail dialog', w:714, label:'06 · Dialog — Meal ×20 first 5',   sub:'Summary + first 5 · “Show 15 more”',              render:ab6 },
  { id:'a7',  group:'Detail dialog', w:714, label:'07 · Dialog — Mixed statuses',     sub:'Per-entry status + issued, incl. Mara K.',        render:ab7 },
  { id:'a8',  group:'Mobile',        w:390, label:'08 · Mobile — Edit (full sheet)',  sub:'Combined Assignment control',                     render:ab8 },
  { id:'a9',  group:'Mobile',        w:390, label:'09 · Mobile — Detail sheet',       sub:'Per-entry status / issued / download',            render:ab9 },
  { id:'a10', group:'Mobile',        w:390, label:'10 · Mobile — Edit (half sheet)',  sub:'Compact bottom-sheet edit variant',               render:ab10 },
];
})();
