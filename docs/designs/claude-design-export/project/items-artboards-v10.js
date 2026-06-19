/* items-artboards-v10.js — v13. Date-aware assign & edit. Items carry real
   date behaviour (none / one / few chips / many searchable) and some support
   multi-date: quantity then applies per selected date ("2 per selected date ·
   4 total") and the draft splits into one grouped row per date. Depends on
   window.IR. Exposes window.ARTBOARDS. */
(function(){
const R = window.IR;
const { SVG, catIc, groupById, dotLabel, moreBtn, infoBtn, dateChips, dateFixed,
        statusLabel, groupState, downloadAction, detailPane, groupSub, statusPrimaryHTML } = R;

/* ───────── row + items scaffold (context behind the modals) ───────── */
function nameTitle(g){
  return '<span class="ix-qty">' + g.qty + '×</span> <span class="ix-name">' + g.name + '</span>' +
    (g.date ? ' <span class="ix-dot">·</span> <span class="ix-when">' + g.date + '</span>' : '');
}
function subLine(g){ return '<span class="cat">' + g.cat + '</span> · ' + g.desc; }
function groupRow(g, o){
  o = o || {};
  const caret = o.caret ? '<span class="ix-caret' + (o.open ? ' open' : '') + '">' + SVG.caret + '</span>' : '';
  const right = '<div class="ix-right">' + groupState(g) + downloadAction(g) + infoBtn() + moreBtn() + '</div>';
  return '<div class="ix v2' + (o.caret ? ' has-caret' : '') + (o.attention && g.attention ? ' attention' : '') + (o.open ? ' editing' : '') + '">' +
    caret + catIc(g.cat) + '<div class="ix-main"><div class="ix-name-line">' + nameTitle(g) + '</div>' +
      '<div class="ix-sub">' + subLine(g) + '</div></div>' + right + '</div>';
}
const STD = ['g_vwr', 'g_bwr', 'g_park', 'g_wtix'];
function itabTools(){
  return '<div class="itab-tools"><div class="tb-search"><span class="ic-l">' + SVG.search + '</span><input placeholder="Search assigned items…" readonly></div>' +
    '<button class="btn primary sm">' + SVG.plus + ' Assign</button></div>';
}
function itabChips(){
  const chips = [['All', '', true], ['Pending review', '1'], ['Approved', '3'], ['Declined', ''], ['Downloadable', '2']];
  return '<div class="itab-chips">' + chips.map(function(c){ return '<button class="fchip' + (c[2] ? ' on' : '') + '">' + c[0] + (c[1] ? '<span class="ct">' + c[1] + '</span>' : '') + '</button>'; }).join('') +
    '<button class="fchip">Date<span class="ch" style="opacity:.6">' + SVG.chev + '</span></button><button class="fchip">More<span class="ch" style="opacity:.6">' + SVG.chev + '</span></button></div>';
}
function itabList(o){
  o = o || {};
  const ids = o.ids || STD;
  let html = '<div class="itab-list">';
  ids.forEach(function(id){ const g = groupById(id); const open = o.openId === id; html += groupRow(g, { caret: true, attention: true, open: open }); if (open && o.editHtml) html += o.editHtml; });
  return html + '</div>';
}
function itemsTab(o){
  o = o || {};
  return '<div class="itab">' + itabTools() + itabChips() +
    '<div class="itab-sum">' + (o.sum || 'Showing <b>4</b> assigned items · <b>5</b> total assigned · <b>1</b> pending review') + '</div>' + itabList(o) + '</div>';
}

/* ═══════════════════════════════════════════════════════════════
   Date controls
   ═══════════════════════════════════════════════════════════════ */
const EVENT_DATES = [['Jun 18', 'Load-in'], ['Jun 19', 'Day 1'], ['Jun 20', 'Saturday'], ['Jun 21', 'Sunday'], ['Jun 22', 'Breakdown']];
const RANGES = [['Full weekend', 'Jun 20 – 21'], ['Full event', 'Jun 18 – 22']];
function stepper(v){ return '<span class="stepper"><button>' + SVG.minus + '</button><span class="val">' + v + '</span><button>' + SVG.plus + '</button></span>'; }
function itemComboRow(t){ return '<button class="item-combo row">' + catIc(t.cat) + '<span class="ic-nm">' + t.name + '</span><span class="grow"></span><span class="ic-chev">' + SVG.search + '</span></button>'; }
function assignControl(t, qty){ return '<div class="assign-ctl">' + stepper(qty) + itemComboRow(t) + '</div>'; }

/* single- or multi-select chips */
function dateChipsSel(opts, sel, multi){
  return '<div class="dchips">' + opts.map(function(o){
    const on = sel.indexOf(o) >= 0;
    return '<button class="dchip' + (on ? ' on' : '') + '">' + (multi && on ? '<span class="chk">' + SVG.check + '</span>' : '') + o + '</button>';
  }).join('') + (multi ? '<span class="dchips-hint">Choose one or more</span>' : '') + '</div>';
}
/* searchable multi-select dropdown (open) */
function dateMany(sel){
  const opt = function(d, on){ return '<div class="dd-opt' + (on ? ' on' : '') + '"><span class="dd-chk">' + (on ? SVG.check : '') + '</span><span class="dd-d">' + d[0] + '</span><span class="dd-sub">' + d[1] + '</span></div>'; };
  const val = sel.length ? sel.join(' + ') : 'Select dates…';
  return '<div class="datedd open"><button class="combo-btn"><span class="cv-val">' + SVG.calendar + val + '</span><span class="chev">' + SVG.chev + '</span></button>' +
    '<div class="dd-pop"><div class="dd-search"><span class="ic">' + SVG.search + '</span><input placeholder="Search dates…" readonly></div>' +
      '<div class="dd-grp">Event dates</div>' + EVENT_DATES.map(function(d){ return opt(d, sel.indexOf(d[0]) >= 0); }).join('') +
      '<div class="dd-grp">Ranges</div>' + RANGES.map(function(d){ return opt(d, false); }).join('') +
      '<div class="dd-foot"><span class="dd-count">' + sel.length + ' selected</span><span class="grow"></span><button class="dd-clear">Clear all</button><button class="btn sm primary">Apply</button></div>' +
    '</div></div>';
}
/* collapsed multi-date value (after Apply) */
function dateManyValue(sel){
  const txt = sel.length > 2 ? sel.length + ' dates selected' : sel.join(' + ');
  return '<div class="datedd"><button class="combo-btn"><span class="cv-val">' + SVG.calendar + txt + '</span><span class="chev">' + SVG.chev + '</span></button></div>';
}

/* multi-date summary + per-date preview rows */
function nounPl(name, n){ return n > 1 ? name.toLowerCase() + 's' : name.toLowerCase(); }
function perDateSummary(qty, name, dates){
  const total = qty * dates.length;
  return '<div class="assign-sum">' + SVG.check + qty + ' ' + nounPl(name, qty) + ' per selected date · <b>' + total + ' total</b></div>';
}
function perDateRows(qty, name, cat, dates){
  return '<div class="perdate">' + dates.map(function(d){
    return '<div class="pd-row">' + catIc(cat) + '<span class="pd-nm"><b>' + qty + '× </b>' + name + ' <span class="ix-dot">·</span> ' + d + '</span></div>';
  }).join('') + '</div>';
}

/* ═══════════════════════════════════════════════════════════════
   Assign modal (desktop)
   ═══════════════════════════════════════════════════════════════ */
const T_TICKET = { name: 'Weekend Ticket', cat: 'Ticket', desc: 'General Admission' };
const T_MEAL = { name: 'Meal voucher', cat: 'Meal', desc: 'Catering deck' };
function assignShell(body, foot){
  return '<div class="assign-scrim"><div class="assign-modal">' +
    '<div class="assign-head"><div><div class="ttl">Assign item</div><div class="sub">to Lina Brandt · AT-1248</div></div><div class="grow"></div><button class="assign-x">' + SVG.x + '</button></div>' +
    '<div class="assign-body">' + body + '</div><div class="assign-foot">' + foot + '</div></div></div>';
}
function cfgHead(t){ return '<div class="assign-config-h">' + catIc(t.cat) + '<span class="nm">' + t.name + '</span><span class="grow"></span></div>'; }
function passive(){ return '<div class="passive"><i class="d"></i>Will require review</div>'; }
function dateFieldRow(inner){ return '<div class="cfg-row top"><span class="k">Date</span><div>' + inner + '</div></div>'; }

function assignSingle(qty){
  const body = '<div class="assign-config v2" style="border-top:0">' + cfgHead(T_TICKET) +
    '<div class="cfg-row top"><span class="k">Assignment</span><div>' + assignControl(T_TICKET, qty) + '</div></div>' +
    dateFieldRow(dateChipsSel(['Weekend', 'Sat Jun 20', 'Sun Jun 21'], ['Weekend'], false)) +
    '<div class="assign-sum">' + SVG.check + qty + '× Weekend Ticket · Weekend will be assigned</div>' + passive() + '</div>';
  return assignShell(body, '<div class="grow"></div><button class="btn">Cancel</button><button class="btn primary">Assign ' + qty + ' tickets</button>');
}
function assignMultiChips(qty, dates){
  const body = '<div class="assign-config v2" style="border-top:0">' + cfgHead(T_MEAL) +
    '<div class="cfg-row top"><span class="k">Assignment</span><div>' + assignControl(T_MEAL, qty) + '</div></div>' +
    dateFieldRow(dateChipsSel(['Sat Jun 20', 'Sun Jun 21', 'Weekend'], dates, true)) +
    perDateSummary(qty, 'Meal voucher', dates) + perDateRows(qty, 'Meal voucher', 'Meal', dates) + passive() + '</div>';
  return assignShell(body, '<div class="grow"></div><button class="btn">Cancel</button><button class="btn primary">Assign ' + (qty * dates.length) + ' items</button>');
}
function assignMany(qty, dates){
  const body = '<div class="assign-config v2" style="border-top:0">' + cfgHead(T_MEAL) +
    '<div class="cfg-row top"><span class="k">Assignment</span><div>' + assignControl(T_MEAL, qty) + '</div></div>' +
    '<div class="cfg-row cfg-combo top"><span class="k" style="padding-top:6px">Date</span><div>' + dateMany(dates) + '<div style="height:160px"></div></div></div>' +
    perDateSummary(qty, 'Meal voucher', dates) + passive() + '</div>';
  return assignShell(body, '<div class="grow"></div><button class="btn">Cancel</button><button class="btn primary">Assign ' + (qty * dates.length) + ' items</button>');
}
function assignSummary(qty, dates){
  const body = '<div class="assign-config v2" style="border-top:0">' + cfgHead(T_MEAL) +
    '<div class="cfg-row top"><span class="k">Assignment</span><div>' + assignControl(T_MEAL, qty) + '</div></div>' +
    '<div class="cfg-row top"><span class="k" style="padding-top:6px">Date</span><div>' + dateManyValue(dates) + '</div></div>' +
    perDateSummary(qty, 'Meal voucher', dates) + perDateRows(qty, 'Meal voucher', 'Meal', dates) + passive() + '</div>';
  return assignShell(body, '<div class="grow"></div><button class="btn">Cancel</button><button class="btn primary">Assign ' + (qty * dates.length) + ' items</button>');
}
function draftLine(qn, name, cat, meta){
  return '<div class="draft-line">' + catIc(cat) + '<div><div class="dl-nm"><span class="qn">' + qn + '× </span>' + name + '</div><div class="dl-meta">' + meta + '</div></div>' +
    '<div class="dl-acts"><button class="da" title="Edit">' + SVG.edit + '</button><button class="da" title="Remove">' + SVG.x + '</button></div></div>';
}
function assignDraft(){
  const body = '<div class="assign-config v2" style="border-top:0;padding-bottom:6px">' + cfgHead(T_MEAL) +
    '<div class="cfg-row top"><span class="k">Assignment</span><div>' + assignControl(T_MEAL, 2) + '</div></div>' +
    dateFieldRow(dateChipsSel(['Sat Jun 20', 'Sun Jun 21', 'Weekend'], ['Sat Jun 20', 'Sun Jun 21'], true)) +
    '<button class="draft-add" style="margin-top:6px">' + SVG.plus + ' Add to draft</button></div>' +
    '<div class="draft"><div class="draft-h">Assignments to add<span class="ct">6</span></div>' +
      draftLine(2, 'Weekend Ticket', 'Ticket', 'Weekend · General Admission') +
      draftLine(1, 'VIP Wristband', 'Wristband', 'Sun Jun 21 · VIP area') +
      draftLine(1, 'Weekend Parking Ticket', 'Parking', 'Weekend · Lot A') +
      draftLine(2, 'Meal voucher', 'Meal', 'Sat Jun 20 · Catering deck') +
      draftLine(2, 'Meal voucher', 'Meal', 'Sun Jun 21 · Catering deck') + '</div>';
  return assignShell(body, '<span class="af-note">6 items · will require review</span><div class="grow"></div><button class="btn">Cancel</button><button class="btn primary">Assign 6 items</button>');
}

/* ═══════════════════════════════════════════════════════════════
   Edit assignment (date-aware)
   ═══════════════════════════════════════════════════════════════ */
function editFoot(approveBtn){ return '<div class="ef-foot"><button class="btn sm rm">Remove assignment</button><div class="grow"></div><button class="btn sm ghost">Cancel</button>' + approveBtn + '<button class="btn sm primary">Save</button></div>'; }
function editQty(g, qtyVal){
  const delta = qtyVal - g.qty;
  const change = delta > 0 ? '<div class="ef-change">Adding ' + delta + ' ' + g.name + (delta > 1 ? 's' : '') + ' <span class="muted">· new ' + (delta > 1 ? 'copies' : 'copy') + ' will start as Pending review</span></div>' : '';
  const approveBtn = delta > 0 ? '<button class="btn sm">Save &amp; approve new ' + (delta > 1 ? 'copies' : 'copy') + '</button>' : '';
  return '<div class="editf compact"><div class="ef-row top"><span class="k">Assignment</span><div class="acol">' + assignControl(g, qtyVal) + change + '</div></div>' +
    '<div class="ef-row top"><span class="k">Date</span><div>' + dateChipsSel(['Weekend', 'Sat Jun 20', 'Sun Jun 21'], [g.date], false) + '</div></div>' + editFoot(approveBtn) + '</div>';
}
function editDateChange(g, newDate){
  return '<div class="editf compact"><div class="ef-row top"><span class="k">Assignment</span><div class="acol">' + assignControl(g, g.qty) + '</div></div>' +
    '<div class="ef-row top"><span class="k">Date</span><div>' + dateChipsSel(['Weekend', 'Sat Jun 20', 'Sun Jun 21'], [newDate], false) +
      '<div class="ef-change">Date will change to <b>' + newDate + '</b></div></div></div>' + editFoot('') + '</div>';
}
function editAddDate(g, dates){
  return '<div class="editf compact"><div class="ef-row top"><span class="k">Assignment</span><div class="acol">' + assignControl(g, g.qty) + '</div></div>' +
    '<div class="ef-row top"><span class="k">Date</span><div>' + dateChipsSel(['Sat Jun 20', 'Sun Jun 21', 'Weekend'], dates, true) +
      '<div class="ef-change">This will create a separate assignment group for each date</div>' +
      perDateRows(g.qty, g.name, g.cat, dates) + '</div></div>' + editFoot('') + '</div>';
}
const MEAL_SAT = { id: 'g_mealsat', name: 'Meal voucher', cat: 'Meal', desc: 'Catering deck', date: 'Sat Jun 20', qty: 2, status: 'approved', createdAt: 'Jun 14', createdBy: 'Jules R.', updatedAt: 'Jun 15', dl: true, approvedCount: 2, issuedCount: 0, attention: false };

/* ═══════════════════════════════════════════════════════════════
   ARTBOARDS — desktop
   ═══════════════════════════════════════════════════════════════ */
const ab1 = function(){ return detailPane('Items', itemsTab({}), { overlay: assignSingle(2), minH: 660 }); };
const ab2 = function(){ return detailPane('Items', itemsTab({}), { overlay: assignMultiChips(2, ['Sat Jun 20', 'Sun Jun 21']), minH: 720 }); };
const ab3 = function(){ return detailPane('Items', itemsTab({}), { overlay: assignMany(2, ['Jun 20', 'Jun 21']), minH: 820 }); };
const ab4 = function(){ return detailPane('Items', itemsTab({}), { overlay: assignSummary(2, ['Sat Jun 20', 'Sun Jun 21']), minH: 700 }); };
const ab5 = function(){ return detailPane('Items', itemsTab({}), { overlay: assignDraft(), minH: 860 }); };
const ab6 = function(){ return detailPane('Items', itemsTab({ openId: 'g_wtix', editHtml: editQty(groupById('g_wtix'), 3) })); };
const ab7 = function(){
  const html = editAddDate(MEAL_SAT, ['Sat Jun 20', 'Sun Jun 21']);
  return detailPane('Items', '<div class="itab">' + itabTools() + itabChips() + '<div class="itab-sum">Showing <b>1</b> assigned item</div>' +
    '<div class="itab-list">' + groupRow(MEAL_SAT, { caret: true, open: true }) + html + '</div></div>');
};
const ab8 = function(){ return detailPane('Items', itemsTab({ openId: 'g_wtix', editHtml: editDateChange(groupById('g_wtix'), 'Sat Jun 20') })); };

/* ═══════════════════════════════════════════════════════════════
   Mobile
   ═══════════════════════════════════════════════════════════════ */
function mobilePane(active, body, opts){
  opts = opts || {};
  const tabs = [['Overview', ''], ['Items', '4'], ['Notes', '1'], ['Activity', '6']];
  return '<div class="att" style="background:var(--panel-bg)"><div class="m-shell"' + (opts.rel ? ' style="position:relative"' : '') + '>' +
    '<div class="m-status"><span>9:41</span><span>●●●●● 5G</span></div>' +
    '<div class="m-dphead"><button class="back" style="width:30px;height:30px;display:grid;place-items:center;color:var(--text-secondary)">' + SVG.back + '</button>' +
      '<span class="av">LB</span><div class="m-dpinfo"><div class="nm">Lina Brandt</div><div class="sub">Stage Manager · AT-1248</div></div><button class="icon-btn bordered">' + SVG.more + '</button></div>' +
    '<div class="m-dptabs">' + tabs.map(function(t){ return '<span class="m-dptab' + (t[0] === active ? ' active' : '') + '">' + t[0] + (t[1] ? '<span class="ct">' + t[1] + '</span>' : '') + '</span>'; }).join('') + '</div>' +
    '<div class="m-dpbody">' + body + '</div>' + (opts.foot || '') + (opts.overlay || '') + '</div></div>';
}
function mrSecondary(g){ if (g.qty > 1) return groupSub(g); if (g.issued) return 'Issued ' + g.issued.date; return 'Assigned ' + g.createdAt; }
function mrow(g){
  const dl = g.dl ? '<button class="mr-dl" title="Download">' + SVG.download + '</button>' : '';
  return '<div class="mrow' + (g.attention ? ' attention' : '') + '">' + catIc(g.cat) +
    '<div class="mr-main"><div class="mr-title"><span class="ix-qty">' + g.qty + '×</span> ' + g.name + (g.date ? ' <span class="ix-dot">·</span> <span class="ix-when">' + g.date + '</span>' : '') + '</div>' +
      '<div class="mr-meta">' + g.cat + ' · ' + g.desc + '</div>' +
      '<div class="mr-status">' + statusPrimaryHTML(g) + '<span class="mr-sub"> · ' + mrSecondary(g) + '</span></div></div>' +
    '<div class="mr-right">' + dl + '<button class="mi-info" title="Details">' + SVG.info + '</button><button class="ix-more">' + SVG.more + '</button></div></div>';
}
function itemsMobileBody(faded, ids){
  ids = ids || STD;
  return '<div class="m-itools"><div class="tb-search" style="max-width:none"><span class="ic-l">' + SVG.search + '</span><input placeholder="Search assigned items" readonly></div></div>' +
    '<div class="m-chiprow"><span class="fchip on">All</span><span class="fchip">Pending<span class="ct">1</span></span><span class="fchip">Approved<span class="ct">3</span></span><span class="fchip">Downloadable<span class="ct">2</span></span></div>' +
    '<div class="m-dpscroll"' + (faded ? ' style="opacity:.5"' : '') + '><div class="mrows">' + ids.map(function(id){ const g = typeof id === 'string' ? groupById(id) : id; return mrow(g); }).join('') + '</div></div>';
}
function sheetHead(title, meta){ return '<div class="ms-head simple"><div class="ms-tt"><div class="ms-nm">' + title + '</div><div class="ms-meta">' + meta + '</div></div><button class="assign-x">' + SVG.x + '</button></div>'; }
function ab9(){
  const sheet = '<div class="m-scrim"></div><div class="m-sheet edit-sheet">' + '<div class="handle"></div>' + sheetHead('Assign item', 'Weekend Ticket') +
    '<div class="es-body"><div class="mfield"><span class="k">Assignment</span>' + assignControl(T_TICKET, 2) + '</div>' +
      '<div class="mfield top"><span class="k">Date</span><div>' + dateChipsSel(['Weekend', 'Sat Jun 20', 'Sun Jun 21'], ['Weekend'], false) + '</div></div>' +
      '<div class="assign-sum" style="margin-top:8px">' + SVG.check + '2× Weekend Ticket · Weekend will be assigned</div><div class="passive"><i class="d"></i>Will require review</div></div>' +
    '<div class="es-foot"><button class="btn ghost">Add to draft</button><div class="grow"></div><button class="btn primary">Assign 2 tickets</button></div></div>';
  return mobilePane('Items', itemsMobileBody(true), { rel: true, overlay: sheet });
}
function ab10(){
  const datesheet = '<div class="m-scrim"></div><div class="m-sheet date-sheet">' + '<div class="handle"></div>' + sheetHead('Select dates', 'Meal voucher') +
    '<div class="ds-search"><span class="ic-l">' + SVG.search + '</span><input placeholder="Search dates" readonly></div>' +
    '<div class="ds-list">' +
      '<div class="dd-grp">Event dates</div>' +
      EVENT_DATES.map(function(d){ const on = ['Jun 20', 'Jun 21'].indexOf(d[0]) >= 0; return '<div class="ds-opt' + (on ? ' on' : '') + '"><span class="dd-chk">' + (on ? SVG.check : '') + '</span><span class="dd-d">' + d[0] + '</span><span class="dd-sub">' + d[1] + '</span></div>'; }).join('') +
      '<div class="dd-grp">Ranges</div>' + RANGES.map(function(d){ return '<div class="ds-opt"><span class="dd-chk"></span><span class="dd-d">' + d[0] + '</span><span class="dd-sub">' + d[1] + '</span></div>'; }).join('') +
    '</div>' +
    '<div class="ds-foot"><span class="dd-count">2 selected</span><div class="grow"></div><button class="btn ghost">Clear all</button><button class="btn primary">Apply</button></div></div>';
  return mobilePane('Items', itemsMobileBody(true), { rel: true, overlay: datesheet });
}
function ab11(){
  const dates = ['Sat Jun 20', 'Sun Jun 21'];
  const sheet = '<div class="m-scrim"></div><div class="m-sheet edit-sheet tall">' + '<div class="handle"></div>' + sheetHead('Edit assignment', '2× Meal voucher · Sat Jun 20') +
    '<div class="es-body"><div class="mfield"><span class="k">Assignment</span>' + assignControl(T_MEAL, 2) + '</div>' +
      '<div class="mfield top"><span class="k">Date</span><div>' + dateChipsSel(['Sat Jun 20', 'Sun Jun 21', 'Weekend'], dates, true) + '</div></div>' +
      perDateSummary(2, 'Meal voucher', dates) + perDateRows(2, 'Meal voucher', 'Meal', dates) + '</div>' +
    '<div class="es-foot"><button class="btn rm sm">Remove</button><div class="grow"></div><button class="btn ghost">Cancel</button><button class="btn primary">Save</button></div></div>';
  return mobilePane('Items', itemsMobileBody(true), { rel: true, overlay: sheet });
}
function ab12(){
  const mealSat = { name: 'Meal voucher', cat: 'Meal', desc: 'Catering deck', date: 'Sat Jun 20', qty: 2, status: 'approved', createdAt: 'Jun 14', createdBy: 'Jules R.', updatedAt: 'Jun 15', dl: true, approvedCount: 2, issuedCount: 0 };
  const mealSun = { name: 'Meal voucher', cat: 'Meal', desc: 'Catering deck', date: 'Sun Jun 21', qty: 2, status: 'approved', createdAt: 'Jun 14', createdBy: 'Jules R.', updatedAt: 'Jun 15', dl: true, approvedCount: 2, issuedCount: 0 };
  const body = itemsMobileBody(false, [groupById('g_wtix'), mealSat, mealSun]);
  return mobilePane('Items', body, { foot: '<div class="m-actbar"><button class="btn primary block">' + SVG.plus + ' Assign item</button></div>' });
}

window.ARTBOARDS = [
  { id:'a1',  group:'Assign · date', w:714, label:'01 · Assign — Single date (chips)',  sub:'One date · single-select chips',                  render:ab1 },
  { id:'a2',  group:'Assign · date', w:714, label:'02 · Assign — Multi-date (chips)',   sub:'Quantity per date · split preview',               render:ab2 },
  { id:'a3',  group:'Assign · date', w:714, label:'03 · Assign — Many dates (search)',  sub:'Searchable multi-select dropdown',                render:ab3 },
  { id:'a4',  group:'Assign · date', w:714, label:'04 · Assign — “2 per date · 4 total”',sub:'Summary + per-date rows',                        render:ab4 },
  { id:'a5',  group:'Assign · date', w:714, label:'05 · Assign — Multi-item draft',     sub:'Meal split into Sat / Sun rows · Assign 6',       render:ab5 },
  { id:'a6',  group:'Edit · date',   w:714, label:'06 · Edit — Quantity only',          sub:'Adding 1 · new copy Pending review',              render:ab6 },
  { id:'a7',  group:'Edit · date',   w:714, label:'07 · Edit — Add another date',       sub:'Creates a second assignment group',               render:ab7 },
  { id:'a8',  group:'Edit · date',   w:714, label:'08 · Edit — Change Weekend → Sat',   sub:'Date will change to Sat Jun 20',                  render:ab8 },
  { id:'a9',  group:'Mobile',        w:390, label:'09 · Mobile — Assign single',        sub:'Date chips · Assign 2 tickets',                   render:ab9 },
  { id:'a10', group:'Mobile',        w:390, label:'10 · Mobile — Date selector sheet',  sub:'Nested search + checkboxes · Apply',              render:ab10 },
  { id:'a11', group:'Mobile',        w:390, label:'11 · Mobile — Edit multi-date',      sub:'Chips multi · 2 per date · 4 total',              render:ab11 },
  { id:'a12', group:'Mobile',        w:390, label:'12 · Mobile — After multi-date',     sub:'Split rows: Sat Jun 20 · Sun Jun 21',             render:ab12 },
];
})();
