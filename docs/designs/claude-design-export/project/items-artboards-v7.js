/* items-artboards-v7.js — v10. Honest approval semantics: changing quantity
   shows the delta and never extends existing approval to new copies. Newly
   added copies start Pending; Save keeps them pending, Save & approve new
   copy/copies approves them. Denser edit form; mixed-status rows ("Partly
   approved · 2 approved · 1 pending") and a mixed detail dialog. Depends on
   window.IR. Exposes window.ARTBOARDS. */
(function(){
const R = window.IR;
const { SVG, catIc, groupById, dotLabel, moreBtn, infoBtn, dateChips, dateFixed, dateCombo,
        statusLabel, statusSummaryLine, statusFact, issuedFact, groupState, downloadAction,
        detailPane, groupSub, copiesOf, approvedCount, statusPrimaryHTML } = R;

function pad(n){ return n < 10 ? '0' + n : '' + n; }
function copyHead(cat){ return 'Individual ' + (cat === 'Meal' ? 'vouchers' : cat === 'Ticket' ? 'tickets' : 'copies'); }

function nameTitle(g){
  return '<span class="ix-qty">' + g.qty + '×</span> <span class="ix-name">' + g.name + '</span>' +
    (g.date ? ' <span class="ix-dot">·</span> <span class="ix-when">' + g.date + '</span>' : '');
}
function subLine(g){ return '<span class="cat">' + g.cat + '</span> · ' + g.desc; }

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
   Edit assignment form — compact, delta-aware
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
/* returns { change, approveBtn } for a quantity delta */
function deltaParts(g, qty){
  const delta = qty - g.qty;
  if (delta > 0){
    const cop = delta > 1 ? 'copies' : 'copy';
    return {
      change: '<div class="ef-change">Adding ' + delta + ' ' + g.name + (delta > 1 ? 's' : '') +
        ' <span class="muted">· new ' + cop + ' will start as Pending review</span></div>',
      approveBtn: '<button class="btn sm">Save &amp; approve new ' + cop + '</button>',
    };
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
  const dp = deltaParts(g, qty);
  const dateRow = g.dateMode === 'none' ? '' :
    '<div class="ef-row top"><span class="k">Date</span><div>' + dateControl(g) + '</div></div>';
  return '<div class="editf compact">' +
    '<div class="ef-h">Edit assignment</div>' +
    '<div class="ef-row top"><span class="k">Assignment</span><div class="acol">' + assignControl(g, qty) + '</div></div>' +
    dateRow + dp.change +
    '<div class="ef-foot"><div class="grow"></div><button class="btn sm ghost">Cancel</button>' + dp.approveBtn + '<button class="btn sm primary">Save</button></div></div>';
}

/* ═══════════════════════════════════════════════════════════════
   Detail dialog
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
  let dl = '';
  if (g.dl){
    const ap = approvedCount(g);
    const label = g.qty > 1 ? (ap < g.qty ? 'Download approved' : 'Download all') : 'Download';
    dl = '<button class="btn sm dl">' + SVG.download + ' ' + label + '</button>';
  }
  return '<div class="dlg-actions"><button class="btn sm">' + SVG.edit + ' Edit assignment</button>' + dl +
    '<div class="grow"></div><button class="btn sm ghost">More</button></div>';
}
function statusDotClass(g){
  const ap = approvedCount(g);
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
function itemsTab(o, summaryHtml){
  return '<div class="itab">' + itabTools() + itabChips() + itabSummary(summaryHtml) + itabList(o) + '</div>';
}

/* ═══════════════════════════════════════════════════════════════
   ARTBOARDS
   ═══════════════════════════════════════════════════════════════ */
const ab1 = function(){ return detailPane('Items', itemsTab({ openId: 'g_wtix' })); };
const ab2 = function(){ return detailPane('Items', itemsTab({ openId: 'g_wtix', editOpts: { qtyVal: 3 } })); };
const ab3 = function(){ return detailPane('Items', itemsTab({ openId: 'g_wtix', editOpts: { qtyVal: 1 } })); };
const ab4 = function(){
  return detailPane('Items', itemsTab({ ids: ['g_cred', 'g_vwr', 'g_bwr', 'g_park', 'g_wtix3mix'] }));
};
const ab5 = function(){
  return detailPane('Items', itemsTab({ ids: ['g_cred', 'g_vwr', 'g_bwr', 'g_park', 'g_wtix3app'] }));
};
const ab6 = function(){ return detailPane('Items', itemsTab({ ids: ['g_cred', 'g_vwr', 'g_bwr', 'g_park', 'g_wtix3mix'] }), { overlay: detailDialog(groupById('g_wtix3mix')), minH: 760 }); };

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
    '<div class="mi-state">' + statusPrimaryHTML(g) + '<span class="state-sub">· ' + groupSub(g) + '</span></div>' +
    '<div class="mi-actions"><div class="grow"></div>' + dl + '<button class="mini-link">Tap to edit ' + SVG.caret + '</button></div></div>';
}
function ab7(){
  const g = groupById('g_wtix');
  const dp = deltaParts(g, 3);
  const body =
    '<div class="md-scroll">' +
      '<div class="md-hero">' + catIc(g.cat) +
        '<div><div class="md-nm"><span class="ix-qty">' + g.qty + '×</span> ' + g.name + '</div>' +
        '<div class="md-meta">' + g.cat + ' · ' + g.desc + ' · ' + g.date + '</div></div></div>' +
      '<div class="md-form">' +
        '<div class="ef-h" style="padding:0 0 8px">Edit assignment</div>' +
        '<div class="mfield"><span class="k">Assignment</span>' + assignControl(g, 3) + '</div>' +
        '<div class="mfield top"><span class="k">Date</span><div>' + dateChips(['Weekend', 'Sat Jun 20', 'Sun Jun 21'], g.date) + '</div></div>' +
        dp.change +
      '</div></div>' +
    '<div class="m-actbar col"><button class="btn primary block lg">Save</button><button class="btn block">Save &amp; approve new copy</button></div>';
  return mobileShell({ title: 'Edit assignment', meta: g.name, left: mBack, body: body });
}
function ab8(){
  const ids = ['g_cred', 'g_vwr', 'g_bwr', 'g_park', 'g_wtix3mix'];
  const body =
    '<div class="m-search"><div class="tb-search" style="max-width:none"><span class="ic-l">' + SVG.search + '</span><input placeholder="Search assigned items" readonly></div></div>' +
    '<div class="m-chiprow"><span class="fchip on">All</span><span class="fchip">Pending<span class="ct">3</span></span><span class="fchip">Approved<span class="ct">4</span></span><span class="fchip">Downloadable<span class="ct">3</span></span></div>' +
    '<div class="m-scroll"><div class="mi-wrap">' + ids.map(function(id){ return miCard(groupById(id)); }).join('') + '</div></div>' +
    '<div class="m-actbar"><button class="btn primary block lg">' + SVG.plus + ' Assign item</button></div>';
  return mobileShell({ title: 'Assigned items', meta: 'Lina Brandt · 5 items', left: mBack, right: '<button class="icon-btn">' + SVG.filter + '</button>', body: body });
}

window.ARTBOARDS = [
  { id:'a1', group:'Edit assignment', w:714, label:'01 · Edit — Compact, unchanged',  sub:'Approved group · Cancel · Save',                  render:ab1 },
  { id:'a2', group:'Edit assignment', w:714, label:'02 · Edit — Quantity 2 → 3',       sub:'Adding 1 · new copy starts Pending review',       render:ab2 },
  { id:'a3', group:'Edit assignment', w:714, label:'03 · Edit — Quantity 2 → 1',       sub:'Removing 1 · issued-copy warning',                render:ab3 },
  { id:'a4', group:'Mixed status',    w:714, label:'04 · Row — After Save (mixed)',    sub:'Partly approved · 2 approved · 1 pending',         render:ab4 },
  { id:'a5', group:'Mixed status',    w:714, label:'05 · Row — After Save & approve',  sub:'Approved · 3 assigned',                           render:ab5 },
  { id:'a6', group:'Mixed status',    w:714, label:'06 · Dialog — Mixed statuses',     sub:'Individual copies · Download approved',           render:ab6 },
  { id:'a7', group:'Mobile',          w:390, label:'07 · Mobile — Edit 2 → 3',         sub:'Delta summary · Save & approve new copy',         render:ab7 },
  { id:'a8', group:'Mobile',          w:390, label:'08 · Mobile — Mixed row',          sub:'Partly approved · 2 approved · 1 pending',         render:ab8 },
];
})();
