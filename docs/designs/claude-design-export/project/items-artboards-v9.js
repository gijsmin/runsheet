/* items-artboards-v9.js — v12. Final polish. Overview = info-only preview
   (no inline edit). Items = management (row click edits). Info dialog is
   inspection-only with a compact summary (no Quantity/Downloadable rows) and
   entries shown directly. Assign flow restored. Mobile stays the tabbed
   detail pane with compact rows and bottom sheets. Depends on window.IR. */
(function(){
const R = window.IR;
const { SVG, catIc, groupById, dotLabel, moreBtn, infoBtn, dateChips, dateFixed, dateCombo,
        statusLabel, statusSummaryLine, statusFact, issuedFact, groupState, downloadAction,
        detailPane, groupSub, copiesOf, approvedCount, statusPrimaryHTML,
        quickFields, relatedSection, recentActivity } = R;

function pad(n){ return n < 10 ? '0' + n : '' + n; }
function copyHead(cat){ return 'Individual ' + (cat === 'Meal' ? 'vouchers' : cat === 'Ticket' ? 'tickets' : 'copies'); }
function nameTitle(g){
  return '<span class="ix-qty">' + g.qty + '×</span> <span class="ix-name">' + g.name + '</span>' +
    (g.date ? ' <span class="ix-dot">·</span> <span class="ix-when">' + g.date + '</span>' : '');
}
function subLine(g){ return '<span class="cat">' + g.cat + '</span> · ' + g.desc; }

/* ───────── grouped row (Overview = no caret; Items = caret) ───────── */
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
   Edit assignment form (Items only)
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
function deltaParts(g, qty){
  const delta = qty - g.qty;
  if (delta > 0){
    const cop = delta > 1 ? 'copies' : 'copy';
    return { change: '<div class="ef-change">Adding ' + delta + ' ' + g.name + (delta > 1 ? 's' : '') +
        ' <span class="muted">· new ' + cop + ' will start as Pending review</span></div>',
      approveBtn: '<button class="btn sm">Save &amp; approve new ' + cop + '</button>' };
  }
  if (delta < 0){
    const n = -delta;
    const warn = g.issuedCount ? '<div class="ef-warn">' + SVG.info + ' Issued or downloaded copies may require confirmation.</div>' : '';
    return { change: '<div class="ef-change">Removing ' + n + ' ' + g.name + (n > 1 ? 's' : '') + '</div>' + warn, approveBtn: '' };
  }
  return { change: '', approveBtn: '' };
}
function editForm(g, o){
  o = o || {};
  const qty = o.qtyVal || g.qty;
  const dirty = qty !== g.qty;
  const dp = deltaParts(g, qty);
  const dateRow = g.dateMode === 'none' ? '' :
    '<div class="ef-row top"><span class="k">Date</span><div>' + dateControl(g) + '</div></div>';
  const saveBtn = dirty ? '<button class="btn sm primary">Save</button>' : '<button class="btn sm primary disabled" disabled>Save</button>';
  return '<div class="editf compact">' +
    '<div class="ef-row top"><span class="k">Assignment</span><div class="acol">' + assignControl(g, qty) + dp.change + '</div></div>' +
    dateRow +
    '<div class="ef-foot"><button class="btn sm rm">Remove assignment</button><div class="grow"></div><button class="btn sm ghost">Cancel</button>' + dp.approveBtn + saveBtn + '</div></div>';
}

/* ═══════════════════════════════════════════════════════════════
   Info dialog — inspection only
   ═══════════════════════════════════════════════════════════════ */
function dlgFacts(g){
  const rows = [['Assigned', g.createdAt + ' by ' + g.createdBy], ['Updated', g.updatedAt]];
  rows.push(['Status', g.qty > 1 ? statusFact(g) : statusLabel(g.status)]);
  if (g.qty > 1) rows.push(['Issued', issuedFact(g)]);
  else if (g.issued) rows.push(['Issued', g.issued.date + ' by ' + g.issued.who]);
  if (g.qty === 1 && g.dl) rows.push(['Downloadable', 'Available']);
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
function entriesBlock(g, scroll){
  const copies = copiesOf(g);
  const head = '<div class="entries-h">' + copyHead(g.cat) + '<span class="ct">' + g.qty + '</span></div>';
  if (g.qty <= 10){
    return '<div class="entries">' + head + copies.map(function(c, i){ return entryRow(i + 1, c); }).join('') + '</div>';
  }
  const notIssued = g.qty - (g.issuedCount || 0);
  const summary = '<div class="entries-sum">' + g.qty + ' assigned · ' + (g.issuedCount || 0) + ' issued · ' + notIssued + ' not issued</div>';
  const list = copies.slice(0, 10).map(function(c, i){ return entryRow(i + 1, c); }).join('');
  const more = '<button class="cmini-more">Show ' + (g.qty - 10) + ' more ' + SVG.chev + '</button>';
  return '<div class="entries">' + head + summary + '<div class="entries-scroll">' + list + '</div>' + more + '</div>';
}
function downloadLabel(g){
  if (!g.dl) return null;
  if (g.qty === 1) return 'Download';
  return approvedCount(g) < g.qty ? 'Download available' : 'Download all';
}
function dlgActions(g){
  if (g.qty === 1) return '';
  const label = downloadLabel(g);
  if (!label) return '';
  return '<div class="dlg-actions"><button class="btn sm dl">' + SVG.download + ' ' + label + '</button></div>';
}
function statusDotClass(g){
  const ap = approvedCount(g);
  return (g.qty > 1 && ap < g.qty) ? 'partial' : (g.status === 'approved' ? 'approved' : 'pending');
}
function detailDialog(g){
  return '<div class="dlg-scrim"><div class="dlg wide">' +
    '<div class="dlg-head">' + catIc(g.cat) +
      '<div class="dlg-tt"><div class="dlg-nm">' + nameTitle(g) + '</div><div class="dlg-meta">' + subLine(g) + '</div>' +
        '<div class="dlg-status"><i class="sdot ' + statusDotClass(g) + '"></i>' + statusSummaryLine(g) + '</div></div>' +
      '<button class="assign-x">' + SVG.x + '</button></div>' +
    '<div class="dlg-body">' + dlgFacts(g) + dlgActions(g) + (g.qty > 1 ? entriesBlock(g, true) : '') + '</div>' +
  '</div></div>';
}

/* ═══════════════════════════════════════════════════════════════
   Items tab + Overview
   ═══════════════════════════════════════════════════════════════ */
function itabTools(){
  return '<div class="itab-tools">' +
    '<div class="tb-search"><span class="ic-l">' + SVG.search + '</span><input placeholder="Search assigned items…" readonly></div>' +
    '<button class="btn primary sm">' + SVG.plus + ' Assign</button></div>';
}
function itabChips(){
  const chips = [['All', '', true], ['Pending review', '1'], ['Approved', '3'], ['Declined', ''], ['Downloadable', '2']];
  return '<div class="itab-chips">' + chips.map(function(c){
    return '<button class="fchip' + (c[2] ? ' on' : '') + '">' + c[0] + (c[1] ? '<span class="ct">' + c[1] + '</span>' : '') + '</button>';
  }).join('') +
  '<button class="fchip">Date<span class="ch" style="opacity:.6">' + SVG.chev + '</span></button>' +
  '<button class="fchip">More<span class="ch" style="opacity:.6">' + SVG.chev + '</span></button></div>';
}
function itabSummary(html){
  return '<div class="itab-sum">' + (html || 'Showing <b>4</b> assigned items · <b>5</b> total assigned · <b>1</b> pending review') + '</div>';
}
const STD = ['g_vwr', 'g_bwr', 'g_park', 'g_wtix'];
function itabList(o){
  o = o || {};
  const ids = o.ids || STD;
  let html = '<div class="itab-list">';
  ids.forEach(function(id){
    const g = groupById(id);
    const open = o.openId === id;
    html += groupRow(g, { caret: true, attention: true, open: open });
    if (open) html += editForm(g, o.editOpts);
  });
  return html + '</div>';
}
function itemsTab(o, summaryHtml){ return '<div class="itab">' + itabTools() + itabChips() + itabSummary(summaryHtml) + itabList(o) + '</div>'; }

function assignedPreview(){
  return '<div data-section="assigned-items">' +
    '<div class="dp-sec-h">Assigned items<span class="grow"></span><span class="actlink">' + SVG.plus + ' Assign item</span></div>' +
    '<div class="isum">Showing <b>4 assigned items</b> · 5 total assigned · <span class="att-warn">1 pending review</span></div>' +
    '<div class="aitems">' + STD.map(function(id){ return groupRow(groupById(id), { overview: true, attention: true }); }).join('') +
      '<button class="aitems-foot">View all assigned items ' + SVG.caret + '</button></div></div>';
}

/* ═══════════════════════════════════════════════════════════════
   Assign flow (desktop)
   ═══════════════════════════════════════════════════════════════ */
const TPL = { name:'Weekend Ticket', cat:'Ticket', desc:'General Admission', date:'Weekend', dateMode:'chips' };
function assignShell(body, foot){
  return '<div class="assign-scrim"><div class="assign-modal">' +
    '<div class="assign-head"><div><div class="ttl">Assign item</div><div class="sub">to Lina Brandt · AT-1248</div></div><div class="grow"></div><button class="assign-x">' + SVG.x + '</button></div>' +
    '<div class="assign-body">' + body + '</div>' +
    '<div class="assign-foot">' + foot + '</div></div></div>';
}
function assignSingleBody(qty){
  return '<div class="assign-config v2" style="border-top:0">' +
    '<div class="assign-config-h">' + catIc('Ticket') + '<span class="nm">Weekend Ticket</span><span class="grow"></span></div>' +
    '<div class="cfg-row top"><span class="k">Assignment</span><div>' + assignControl(TPL, qty) + '</div></div>' +
    '<div class="cfg-row top"><span class="k">Date</span><div>' + dateChips(['Weekend', 'Sat Jun 20', 'Sun Jun 21'], 'Weekend') + '</div></div>' +
    '<div class="assign-sum">' + SVG.check + qty + '× Weekend Ticket · Weekend will be assigned</div>' +
    '<div class="passive"><i class="d"></i>Will require review</div></div>';
}
function draftLine(qn, name, cat, meta){
  return '<div class="draft-line">' + catIc(cat) +
    '<div><div class="dl-nm"><span class="qn">' + qn + '× </span>' + name + '</div><div class="dl-meta">' + meta + '</div></div>' +
    '<div class="dl-acts"><button class="da" title="Edit">' + SVG.edit + '</button><button class="da" title="Remove">' + SVG.x + '</button></div></div>';
}
function draftBody(){
  return '<div class="assign-config v2" style="border-top:0;padding-bottom:6px">' +
    '<div class="assign-config-h">' + catIc('Ticket') + '<span class="nm">Weekend Ticket</span><span class="grow"></span></div>' +
    '<div class="cfg-row top"><span class="k">Assignment</span><div>' + assignControl(TPL, 2) + '</div></div>' +
    '<div class="cfg-row top"><span class="k">Date</span><div>' + dateChips(['Weekend', 'Sat Jun 20', 'Sun Jun 21'], 'Weekend') + '</div></div>' +
    '<button class="draft-add" style="margin-top:6px">' + SVG.plus + ' Add to draft</button></div>' +
    '<div class="draft"><div class="draft-h">Assignments to add<span class="ct">4</span></div>' +
      draftLine(2, 'Weekend Ticket', 'Ticket', 'Weekend · General Admission') +
      draftLine(1, 'VIP Wristband', 'Wristband', 'Sun Jun 21 · VIP area') +
      draftLine(1, 'Weekend Parking Ticket', 'Parking', 'Weekend · Lot A') + '</div>';
}

/* ═══════════════════════════════════════════════════════════════
   ARTBOARDS — desktop
   ═══════════════════════════════════════════════════════════════ */
const ab1 = function(){ return detailPane('Overview', '<div class="dp-body">' + quickFields() + assignedPreview() + relatedSection() + recentActivity() + '</div>'); };
const ab2 = function(){ return detailPane('Items', itemsTab({})); };
const ab3 = function(){ return detailPane('Items', itemsTab({ openId: 'g_wtix' })); };
const ab4 = function(){ return detailPane('Items', itemsTab({ openId: 'g_wtix', editOpts: { qtyVal: 3 } })); };
const ab5 = function(){ return detailPane('Items', itemsTab({}), { overlay: detailDialog(groupById('g_park')), minH: 600 }); };
const ab6 = function(){ return detailPane('Items', itemsTab({ ids: ['g_vwr', 'g_bwr', 'g_park', 'g_wtix3mix'] }), { overlay: detailDialog(groupById('g_wtix3mix')), minH: 720 }); };
const ab7 = function(){ return detailPane('Items', itemsTab({ ids: STD.concat(['g_meal']) }, 'Showing <b>5</b> assigned items · <b>25</b> total assigned · <b>1</b> pending review'), { overlay: detailDialog(groupById('g_meal')), minH: 860 }); };
const ab8 = function(){ return detailPane('Items', itemsTab({}), { overlay: assignShell(assignSingleBody(2), '<div class="grow"></div><button class="btn">Cancel</button><button class="btn primary">Assign 2 tickets</button>'), minH: 700 }); };
const ab9 = function(){ return detailPane('Items', itemsTab({}), { overlay: assignShell(draftBody(), '<span class="af-note">4 items · will require review</span><div class="grow"></div><button class="btn">Cancel</button><button class="btn primary">Assign 4 items</button>'), minH: 820 }); };

/* ═══════════════════════════════════════════════════════════════
   Mobile — tabbed attendee pane
   ═══════════════════════════════════════════════════════════════ */
function mobilePane(active, body, opts){
  opts = opts || {};
  const tabs = [['Overview', ''], ['Items', '4'], ['Notes', '1'], ['Activity', '6']];
  return '<div class="att" style="background:var(--panel-bg)"><div class="m-shell"' + (opts.rel ? ' style="position:relative"' : '') + '>' +
    '<div class="m-status"><span>9:41</span><span>●●●●● 5G</span></div>' +
    '<div class="m-dphead"><button class="back" style="width:30px;height:30px;display:grid;place-items:center;color:var(--text-secondary)">' + SVG.back + '</button>' +
      '<span class="av">LB</span><div class="m-dpinfo"><div class="nm">Lina Brandt</div><div class="sub">Stage Manager · AT-1248</div></div>' +
      '<button class="icon-btn bordered">' + SVG.more + '</button></div>' +
    '<div class="m-dptabs">' + tabs.map(function(t){ return '<span class="m-dptab' + (t[0] === active ? ' active' : '') + '">' + t[0] + (t[1] ? '<span class="ct">' + t[1] + '</span>' : '') + '</span>'; }).join('') + '</div>' +
    '<div class="m-dpbody">' + body + '</div>' + (opts.foot || '') + (opts.overlay || '') +
  '</div></div>';
}
function mrSecondary(g){
  if (g.qty > 1) return groupSub(g);
  if (g.issued) return 'Issued ' + g.issued.date;
  return 'Assigned ' + g.createdAt;
}
function mrow(g){
  const dl = g.dl ? '<button class="mr-dl" title="Download">' + SVG.download + '</button>' : '';
  return '<div class="mrow' + (g.attention ? ' attention' : '') + '">' + catIc(g.cat) +
    '<div class="mr-main"><div class="mr-title"><span class="ix-qty">' + g.qty + '×</span> ' + g.name + (g.date ? ' <span class="ix-dot">·</span> <span class="ix-when">' + g.date + '</span>' : '') + '</div>' +
      '<div class="mr-meta">' + g.cat + ' · ' + g.desc + '</div>' +
      '<div class="mr-status">' + statusPrimaryHTML(g) + '<span class="mr-sub"> · ' + mrSecondary(g) + '</span></div></div>' +
    '<div class="mr-right">' + dl + '<button class="mi-info" title="Details">' + SVG.info + '</button><button class="ix-more">' + SVG.more + '</button></div></div>';
}
function mFieldRow(k, v){ return '<div class="m-field"><span class="k">' + k + '</span><span class="v">' + v + '</span></div>'; }
function ab10(){
  const body =
    '<div class="m-ovsec"><div class="m-sec-h">Details</div><div class="m-fields">' + mFieldRow('Email', 'lina.brandt@mainstage.co') + mFieldRow('Role', 'Stage Manager') + mFieldRow('Arrival', 'Jun 18 · 09:00') + '</div></div>' +
    '<div class="m-ovsec"><div class="m-sec-h">Assigned items<span class="grow"></span><span class="actlink">' + SVG.plus + ' Assign</span></div>' +
      '<div class="isum" style="padding:0 0 8px">4 assigned · <span class="att-warn">1 pending review</span></div>' +
      '<div class="mrows">' + STD.map(function(id){ return mrow(groupById(id)); }).join('') + '</div>' +
      '<button class="aitems-foot" style="border:1px solid var(--border-2);border-radius:9px;margin-top:9px">View all assigned items ' + SVG.caret + '</button></div>';
  return mobilePane('Overview', body, { foot: '<div class="m-actbar"><button class="btn ghost">Request changes</button><div class="grow"></div><button class="btn primary">Approve →</button></div>' });
}
function itemsMobileBody(faded){
  return '<div class="m-itools"><div class="tb-search" style="max-width:none"><span class="ic-l">' + SVG.search + '</span><input placeholder="Search assigned items" readonly></div></div>' +
    '<div class="m-chiprow"><span class="fchip on">All</span><span class="fchip">Pending<span class="ct">1</span></span><span class="fchip">Approved<span class="ct">3</span></span><span class="fchip">Downloadable<span class="ct">2</span></span></div>' +
    '<div class="m-dpscroll"' + (faded ? ' style="opacity:.5"' : '') + '><div class="mrows">' + STD.map(function(id){ return mrow(groupById(id)); }).join('') + '</div></div>';
}
function ab11(){ return mobilePane('Items', itemsMobileBody(false), { foot: '<div class="m-actbar"><button class="btn primary block">' + SVG.plus + ' Assign item</button></div>' }); }
function ab12(){
  const g = groupById('g_wtix');
  const dp = deltaParts(g, 3);
  const sheet =
    '<div class="m-scrim"></div><div class="m-sheet edit-sheet">' +
      '<div class="handle"></div>' +
      '<div class="ms-head simple"><div class="ms-tt"><div class="ms-nm">Edit assignment</div><div class="ms-meta">3× ' + g.name + ' · ' + g.date + '</div></div><button class="assign-x">' + SVG.x + '</button></div>' +
      '<div class="es-body">' +
        '<div class="mfield"><span class="k">Assignment</span>' + assignControl(g, 3) + '</div>' +
        '<div class="mfield top"><span class="k">Date</span><div>' + dateChips(['Weekend', 'Sat Jun 20', 'Sun Jun 21'], g.date) + '</div></div>' + dp.change +
      '</div>' +
      '<div class="es-foot"><button class="btn rm sm">Remove</button><div class="grow"></div><button class="btn ghost">Cancel</button>' + dp.approveBtn + '<button class="btn primary">Save</button></div>' +
    '</div>';
  return mobilePane('Items', itemsMobileBody(true), { rel: true, overlay: sheet });
}
function detailSheet(g){
  const label = downloadLabel(g);
  const dl = label ? '<button class="btn primary mflex">' + SVG.download + ' ' + label + '</button>' : '';
  const sheet =
    '<div class="m-scrim"></div><div class="m-sheet detail-sheet">' +
      '<div class="handle"></div>' +
      '<div class="ms-head">' + catIc(g.cat) +
        '<div class="ms-tt"><div class="ms-nm"><span class="ix-qty">' + g.qty + '×</span> ' + g.name + (g.date ? ' <span class="ix-dot">·</span> <span class="ix-when">' + g.date + '</span>' : '') + '</div>' +
          '<div class="ms-meta">' + subLine(g) + '</div></div><button class="assign-x">' + SVG.x + '</button></div>' +
      '<div class="ms-status"><i class="sdot ' + statusDotClass(g) + '"></i>' + statusSummaryLine(g) + '</div>' +
      '<div class="ms-scrollbody">' + dlgFacts(g) + (g.qty > 1 ? entriesBlock(g, true) : '') + '</div>' +
      (dl ? '<div class="ms-foot">' + dl + '</div>' : '') +
    '</div>';
  return mobilePane('Items', itemsMobileBody(true), { rel: true, overlay: sheet });
}
function ab13(){ return detailSheet(groupById('g_wtix3mix')); }
function ab14(){
  const sheet =
    '<div class="m-scrim"></div><div class="m-sheet edit-sheet">' +
      '<div class="handle"></div>' +
      '<div class="ms-head simple"><div class="ms-tt"><div class="ms-nm">Assign item</div><div class="ms-meta">Weekend Ticket</div></div><button class="assign-x">' + SVG.x + '</button></div>' +
      '<div class="es-body">' +
        '<div class="mfield"><span class="k">Assignment</span>' + assignControl(TPL, 2) + '</div>' +
        '<div class="mfield top"><span class="k">Date</span><div>' + dateChips(['Weekend', 'Sat Jun 20', 'Sun Jun 21'], 'Weekend') + '</div></div>' +
        '<div class="assign-sum" style="margin-top:8px">' + SVG.check + '2× Weekend Ticket · Weekend will be assigned</div>' +
        '<div class="passive"><i class="d"></i>Will require review</div>' +
      '</div>' +
      '<div class="es-foot"><button class="btn ghost">Add to draft</button><div class="grow"></div><button class="btn primary">Assign 2 tickets</button></div>' +
    '</div>';
  return mobilePane('Items', itemsMobileBody(true), { rel: true, overlay: sheet });
}
function ab15(){
  const sheet =
    '<div class="m-scrim"></div><div class="m-sheet detail-sheet">' +
      '<div class="handle"></div>' +
      '<div class="ms-head simple"><div class="ms-tt"><div class="ms-nm">Assign items</div><div class="ms-meta">4 items in draft</div></div><button class="assign-x">' + SVG.x + '</button></div>' +
      '<div class="ms-scrollbody">' +
        '<div class="draft-h" style="margin:4px 0 9px">Assignments to add<span class="ct">4</span></div>' +
        draftLine(2, 'Weekend Ticket', 'Ticket', 'Weekend · General Admission') +
        draftLine(1, 'VIP Wristband', 'Wristband', 'Sun Jun 21 · VIP area') +
        draftLine(1, 'Weekend Parking Ticket', 'Parking', 'Weekend · Lot A') +
        '<button class="draft-add" style="margin-top:10px">' + SVG.plus + ' Add another item</button>' +
      '</div>' +
      '<div class="ms-foot"><button class="btn primary mflex">Assign 4 items</button></div>' +
    '</div>';
  return mobilePane('Items', itemsMobileBody(true), { rel: true, overlay: sheet });
}

window.ARTBOARDS = [
  { id:'a1',  group:'Overview',    w:714, label:'01 · Overview tab (preview)',      sub:'Info-only rows · no inline edit',                 render:ab1 },
  { id:'a2',  group:'Items',       w:714, label:'02 · Items — Default list',        sub:'Search · filters · grouped rows',                 render:ab2 },
  { id:'a3',  group:'Items',       w:714, label:'03 · Items — Edit (no change)',     sub:'Compact form · Save muted',                       render:ab3 },
  { id:'a4',  group:'Items',       w:714, label:'04 · Items — Quantity 2 → 3',       sub:'Adding 1 · Save & approve new copy',              render:ab4 },
  { id:'a5',  group:'Info dialog', w:714, label:'05 · Dialog — Single',             sub:'Compact summary · Download',                      render:ab5 },
  { id:'a6',  group:'Info dialog', w:714, label:'06 · Dialog — Mixed ×3',           sub:'Entries direct · Download available',             render:ab6 },
  { id:'a7',  group:'Info dialog', w:714, label:'07 · Dialog — High qty ×20',       sub:'First 10 · internal scroll',                      render:ab7 },
  { id:'a8',  group:'Assign flow', w:714, label:'08 · Assign — Single',             sub:'“2× Weekend Ticket · Weekend will be assigned”',  render:ab8 },
  { id:'a9',  group:'Assign flow', w:714, label:'09 · Assign — Multiple draft',     sub:'Compact draft rows · Assign 4 items',             render:ab9 },
  { id:'a10', group:'Mobile',      w:390, label:'10 · Mobile — Overview tab',       sub:'Compact rows · row tap → detail',                 render:ab10 },
  { id:'a11', group:'Mobile',      w:390, label:'11 · Mobile — Items tab',          sub:'Dense list rows',                                 render:ab11 },
  { id:'a12', group:'Mobile',      w:390, label:'12 · Mobile — Edit sheet',         sub:'Half-height bottom sheet',                        render:ab12 },
  { id:'a13', group:'Mobile',      w:390, label:'13 · Mobile — Detail sheet',       sub:'Entries direct · Download available',             render:ab13 },
  { id:'a14', group:'Mobile',      w:390, label:'14 · Mobile — Assign single',      sub:'Bottom sheet · Assign 2 tickets',                 render:ab14 },
  { id:'a15', group:'Mobile',      w:390, label:'15 · Mobile — Assign draft',       sub:'Multiple items · Assign 4 items',                 render:ab15 },
];
})();
