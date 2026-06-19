/* items-artboards-v11.js — ITEM-FIRST grouping redesign.
   The end user thinks "Meal voucher" first, then date / quantity / status /
   downloadable. Items group strictly by item name. A single-date item is a
   plain "{qty}× {item} · {date}" row; a multi-date item becomes a parent row
   ("2 dates · 4 assigned") that expands into date subrows. A category variant
   nests related item names (Wristbands) for comparison. Depends on window.IR.
   Exposes window.ARTBOARDS. No DB / barcode / tier / access / variant wording. */
(function(){
const R = window.IR;
const { SVG, catIc, dotLabel, moreBtn, infoBtn, detailPane,
        quickFields, relatedSection, recentActivity } = R;

const APPR = { pending:'Pending review', approved:'Approved', declined:'Declined', revoked:'Revoked' };
function apprLabel(s){ return APPR[s] || s; }

/* ═══════════════════════════════════════════════════════════════
   ITEM-FIRST MODEL — Lina Brandt · AT-1248
   Each entry = one ITEM (item.name/desc/category) with one or more date
   groups. A date group carries qty + approval status + assigned/issued audit.
   ═══════════════════════════════════════════════════════════════ */
const FITEMS = [
  { id:'bwrist', name:'Backstage Wristband', cat:'Wristband', desc:'Backstage A',
    groups:[ { date:'Sat Jun 20', qty:1, status:'approved', at:'Jun 14', by:'Jules R.', issued:1, issuedAt:'Jun 15', issuedBy:'Jules R.', dl:false } ] },
  { id:'vwrist', name:'VIP Wristband', cat:'Wristband', desc:'VIP area', attention:true,
    groups:[ { date:'Sun Jun 21', qty:1, status:'pending', at:'Jun 14', by:'D. Park', issued:0, dl:false } ] },
  { id:'wtix', name:'Weekend Ticket', cat:'Ticket', desc:'General Admission',
    groups:[ { date:'Weekend', qty:2, status:'approved', at:'Jun 14', by:'Jules R.', issued:2, issuedAt:'Jun 15', issuedBy:'Jules R.', dl:true } ] },
  { id:'park', name:'Weekend Parking Ticket', cat:'Parking', desc:'Lot A',
    groups:[ { date:'Weekend', qty:1, status:'approved', at:'Jun 14', by:'Jules R.', issued:1, issuedAt:'Jun 15', issuedBy:'Jules R.', dl:true } ] },
  { id:'meal', name:'Meal voucher', cat:'Meal', desc:'Catering deck',
    groups:[ { date:'Sat Jun 20', qty:2, status:'approved', at:'Jun 14', by:'Jules R.', issued:2, issuedAt:'Jun 15', issuedBy:'Jules R.', dl:true },
             { date:'Sun Jun 21', qty:2, status:'approved', at:'Jun 14', by:'Jules R.', issued:2, issuedAt:'Jun 15', issuedBy:'Jules R.', dl:true } ] },
];
function item(id){ return FITEMS.find(function(x){ return x.id===id; }); }
function totals(it){
  var assigned=0, approved=0, issued=0, dl=false;
  it.groups.forEach(function(g){ assigned+=g.qty; approved+=(g.status==='approved'?g.qty:0); issued+=(g.issued||0); if(g.dl) dl=true; });
  return { dates: it.groups.length, assigned: assigned, approved: approved, pending: assigned-approved, issued: issued, dl: dl };
}
function isParent(it){ return it.groups.length > 1; }

/* local detail-pane wrapper — consistent Items badge (= visible item groups)
   and footer count, without touching the shared render lib */
function tabsHtml(active){
  var tabs = [['Overview',''],['Items','6'],['Notes','1'],['Activity','6']];
  return '<nav class="dp-tabs">'+tabs.map(function(t){ var on=t[0]===active; return '<span class="dp-tab'+(on?' active':'')+'">'+t[0]+(t[1]?'<span class="ct">'+t[1]+'</span>':'')+'</span>'; }).join('')+'</nav>';
}
function footHtml(){
  return '<div class="actbar"><span style="color:var(--text-muted);font-size:11.5px;">1 item pending review · Submitted Jun 14</span><div class="grow"></div>'+
    '<button class="btn ghost">Request changes</button><button class="btn danger">Decline</button><button class="btn primary">Approve →</button></div>';
}
function pane(active, body, opts){
  opts = opts || {};
  var ph = opts.minH ? ('width:714px;min-height:'+opts.minH+'px;') : 'width:714px;';
  return '<div class="att att-board"><section class="panel" style="'+ph+'">'+R.detailHeader()+tabsHtml(active)+'<div class="panel-body">'+body+'</div>'+footHtml()+(opts.overlay||'')+'</section></div>';
}

/* a many-date item — used to demo the "show first 5 + Show N more dates" rule */
var MEAL_MANY = (function(){
  var g = [];
  for (var d=1; d<=20; d++){
    var approved = d<=19, issued = d<=14;
    g.push({ date:'Jun '+d, qty:1, status: approved?'approved':'pending', at:'Jun 14', by:'Jules R.', issued: issued?1:0, issuedAt:'Jun 15', issuedBy:'Jules R.', dl:true });
  }
  return { id:'mealMany', name:'Daily Meal voucher', cat:'Meal', desc:'Catering deck', groups:g };
})();

/* ═══════════════════════════════════════════════════════════════
   Shared cells
   ═══════════════════════════════════════════════════════════════ */
function dlWide(label){ return '<button class="ix-dl wide" title="'+label+'">'+SVG.download+label+'</button>'; }
function dlIconBtn(){ return '<button class="ix-dl" title="Download">'+SVG.download+'</button>'; }

function simpleState(g){
  var primary = dotLabel(g.status, apprLabel(g.status)), sub;
  if (g.qty>1 && g.issued===g.qty) sub = g.qty+' issued';
  else if (g.issued>0 && g.issuedAt) sub = 'Issued '+g.issuedAt;
  else sub = 'Assigned '+g.at;
  return '<div class="statecell">'+primary+'<span class="state-sub">'+sub+'</span></div>';
}
function simpleDownload(g){
  if (!g.dl || g.status!=='approved') return '';
  return g.qty>1 ? dlWide('Download all') : dlIconBtn();
}
function parentState(it){
  var t = totals(it), primary, sub;
  if (t.pending===0){ primary = dotLabel('approved','Approved'); sub = t.assigned+' assigned'; }
  else if (t.approved===0){ primary = dotLabel('pending','Pending review'); sub = t.assigned+' assigned'; }
  else { primary = dotLabel('partial','Partly approved'); sub = t.approved+' approved · '+t.pending+' pending'; }
  return '<div class="statecell">'+primary+'<span class="state-sub">'+sub+'</span></div>';
}
function parentDownload(it){ var t = totals(it); return (t.dl && t.approved>0) ? dlWide('Download all') : ''; }
function dateState(g){
  var primary = dotLabel(g.status, apprLabel(g.status));
  var sub = g.issued>0 ? g.issued+' issued' : 'Assigned '+g.at;
  return '<div class="statecell">'+primary+'<span class="state-sub">'+sub+'</span></div>';
}

/* ═══════════════════════════════════════════════════════════════
   Rows
   ═══════════════════════════════════════════════════════════════ */
function simpleRow(it, gi){
  var g = it.groups[gi||0];
  var dateHtml = g.date ? ' <span class="ix-dot">·</span> <span class="ix-when">'+g.date+'</span>' : '';
  var right = '<div class="ix-right">'+simpleState(g)+simpleDownload(g)+infoBtn()+moreBtn()+'</div>';
  return '<div class="ix v2 simple'+(it.attention?' attention':'')+'">'+
    '<span class="ix-caret-slot"></span>'+catIc(it.cat)+
    '<div class="ix-main"><div class="ix-name-line"><span class="ix-qty">'+g.qty+'×</span> <span class="ix-name">'+it.name+'</span>'+dateHtml+'</div>'+
    '<div class="ix-sub"><span class="cat">'+it.cat+'</span> · '+it.desc+'</div></div>'+right+'</div>';
}
/* flatten an item with N date groups into N item+date rows */
function flatRows(it){ return it.groups.map(function(g, i){ return simpleRow(it, i); }).join(''); }
/* date subrow under a same-item parent — quantity + date, ALWAYS visible */
function dateSubText(g){
  if (g.issued>0 && g.issued>=g.qty) return 'Issued '+g.issuedAt+' by '+g.issuedBy;
  if (g.issued>0) return g.issued+' of '+g.qty+' issued';
  return 'Assigned '+g.at+' by '+g.by;
}
function dateSubRow(it, g, o){
  o = o || {};
  var right = '<div class="ix-right"><div class="statecell"><span class="dotlabel '+g.status+'"><i class="d"></i>'+apprLabel(g.status)+'</span></div>'+(g.dl&&g.status==='approved'?dlIconBtn():'')+infoBtn()+moreBtn()+'</div>';
  return '<div class="igd'+(o.editing?' editing':'')+'">'+
    '<span class="igd-ic">'+SVG.calendar+'</span>'+
    '<div class="igd-main"><div class="igd-title"><span class="igd-date">'+g.date+'</span> <span class="ix-dot">·</span> <span class="igd-qty">'+g.qty+'×</span></div>'+
    '<div class="igd-sub">'+dateSubText(g)+'</div></div>'+right+'</div>';
}
/* multi-date parent summary row — NOT a collapsed container; date rows render below it */
function parentRow(it){
  var t = totals(it);
  var sub = '<span class="cat">'+it.cat+'</span> · '+it.desc+' <span class="dot-sep">·</span> <b>'+t.dates+' dates</b> · '+t.assigned+' assigned';
  var right = '<div class="ix-right">'+parentState(it)+parentDownload(it)+infoBtn()+moreBtn()+'</div>';
  return '<div class="ig-parent"><span class="ix-caret-slot"></span>'+catIc(it.cat)+
    '<div class="ig-main"><div class="ig-name"><span class="nm">'+it.name+'</span></div><div class="ig-sub">'+sub+'</div></div>'+right+'</div>';
}
/* compact inline date chip: "Sat Jun 20 · 2×" */
function dateChip(g){
  return '<button class="dchip-inline'+(g.status!=='approved'?' '+g.status:'')+'"><span class="dc-date">'+g.date+'</span> <span class="dc-x">'+g.qty+'×</span></button>';
}
function dateChips(it, maxChips){
  var groups = it.groups;
  var cap = (maxChips && maxChips < groups.length) ? maxChips : groups.length;
  var chips = '';
  for (var i=0;i<cap;i++) chips += dateChip(groups[i]);
  var rest = groups.length - cap;
  if (rest>0) chips += '<button class="dchip-more">+'+rest+' dates</button>';
  return '<div class="dchip-row">'+chips+'</div>';
}
function parentGroup(it, o){
  o = o || {};
  var inner = parentRow(it);
  if (o.editHtml){ inner += o.editHtml; }
  else if (o.subrows){
    /* full date subrows — only used in the edit/expanded comparison board */
    var rows = '';
    it.groups.forEach(function(g, i){
      rows += dateSubRow(it, g, { editing: o.editIndex===i });
      if (o.editIndex===i && o.editDateHtml) rows += o.editDateHtml;
    });
    inner += '<div class="ig-dates">'+rows+'</div>';
  } else {
    /* DEFAULT: compact inline date chips, capped */
    inner += dateChips(it, o.maxChips);
  }
  return '<div class="ig'+(it.attention?' attention':'')+'">'+inner+'</div>';
}
/* ═══════════════════════════════════════════════════════════════
   Items-tab scaffolding
   ═══════════════════════════════════════════════════════════════ */
function tools(){
  return '<div class="itab-tools"><div class="tb-search"><span class="ic-l">'+SVG.search+'</span><input placeholder="Search assigned items…" readonly></div>'+
    '<button class="btn primary sm">'+SVG.plus+' Assign</button></div>';
}
function chips(){
  var c = [['All','',true],['Pending review','1'],['Approved','5'],['Declined',''],['Downloadable','4']];
  return '<div class="itab-chips">'+c.map(function(x){ return '<button class="fchip'+(x[2]?' on':'')+'">'+x[0]+(x[1]?'<span class="ct">'+x[1]+'</span>':'')+'</button>'; }).join('')+
    '<button class="fchip">Date<span class="ch" style="opacity:.6">'+SVG.chev+'</span></button><button class="fchip">More<span class="ch" style="opacity:.6">'+SVG.chev+'</span></button></div>';
}
/* flat item+date list — the Items tab default */
function listFlat(items){
  return '<div class="itab-list">'+items.map(function(it){ return flatRows(it); }).join('')+'</div>';
}
function FLAT6(){ return listFlat([item('bwrist'),item('vwrist'),item('wtix'),item('park'),item('meal')]); }
/* compact non-expanding summary row — Overview preview only (never the Items tab) */
function summaryRow(it){
  var t = totals(it);
  var sub = '<span class="cat">'+it.cat+'</span> · '+it.desc+' <span class="dot-sep">·</span> <b>'+t.dates+' dates</b> · '+t.assigned+' assigned';
  var right = '<div class="ix-right">'+parentState(it)+parentDownload(it)+infoBtn()+moreBtn()+'</div>';
  return '<div class="ix v2 simple">'+
    '<span class="ix-caret-slot"></span>'+catIc(it.cat)+
    '<div class="ix-main"><div class="ix-name-line"><span class="ix-name">'+it.name+'</span></div>'+
    '<div class="ix-sub">'+sub+'</div></div>'+right+'</div>';
}
/* Model A — flat item + date rows (current) */
function itemsTab(listHtml, opts){
  opts = opts || {};
  var note = '';
  return '<div class="itab">'+tools()+chips()+
    '<div class="itab-sum">'+(opts.sum||'Showing <b>6</b> assigned items · <b>9</b> total assigned · <b>1</b> pending review')+'</div>'+note+listHtml+'</div>';
}

/* ═══════════════════════════════════════════════════════════════
   Overview tab — assigned-items preview (item-first, max 5)
   ═══════════════════════════════════════════════════════════════ */
function overviewBody(summarized){
  /* Overview = a preview. Pending first, then issued/downloadable. Max 5 rows.
     In summarized mode a multi-date item collapses to ONE summary row (allowed
     only here, never in the Items tab). */
  var rows = summarized
    ? simpleRow(item('vwrist'))+simpleRow(item('wtix'))+simpleRow(item('park'))+summaryRow(item('meal'))
    : simpleRow(item('vwrist'))+simpleRow(item('wtix'))+simpleRow(item('park'))+simpleRow(item('meal'),0)+simpleRow(item('meal'),1);
  var preview =
    '<div class="aitems">'+rows+
      '<button class="aitems-foot">View all assigned items '+SVG.caret+'</button>'+
    '</div>';
  return '' +
    quickFields() +
    '<div>'+
      '<div class="dp-sec-h">Assigned items<span class="grow"></span><span class="actlink">'+SVG.plus+' Assign item</span></div>'+
      '<div class="isum"><b>6 assigned items</b> · 9 total assigned · <span class="att-warn">1 pending review</span></div>'+
      preview+
    '</div>'+
    relatedSection()+
    recentActivity();
}

/* ═══════════════════════════════════════════════════════════════
   Edit forms
   ═══════════════════════════════════════════════════════════════ */
function stepper(v){ return '<span class="stepper"><button>'+SVG.minus+'</button><span class="val">'+v+'</span><button>'+SVG.plus+'</button></span>'; }
function itemComboRow(it){ return '<button class="item-combo row">'+catIc(it.cat,'s22')+'<span class="ic-nm">'+it.name+'</span><span class="grow"></span><span class="ic-chev">'+SVG.search+'</span></button>'; }
function assignControl(it, qty){ return '<div class="assign-ctl">'+stepper(qty)+itemComboRow(it)+'</div>'; }
function dateChipsSel(opts, sel, multi){
  return '<div class="dchips">'+opts.map(function(o){ var on=sel.indexOf(o)>=0; return '<button class="dchip'+(on?' on':'')+'">'+(multi&&on?'<span class="chk">'+SVG.check+'</span>':'')+o+'</button>'; }).join('')+(multi?'<span class="dchips-hint">Choose one or more</span>':'')+'</div>';
}
/* simple-row edit (under an expanded simple row) */
function editSimple(it, qtyVal){
  var g = it.groups[0];
  var delta = qtyVal - g.qty;
  var change = delta>0 ? '<div class="ef-change">Adding '+delta+' '+it.name+(delta>1?'s':'')+' <span class="muted">· new '+(delta>1?'copies':'copy')+' will start as Pending review</span></div>' : '';
  var approveBtn = delta>0 ? '<button class="btn sm">Save &amp; approve new '+(delta>1?'copies':'copy')+'</button>' : '';
  var foot = '<div class="ef-foot"><button class="btn sm rm">Remove assignment</button><div class="grow"></div><button class="btn sm ghost">Cancel</button>'+approveBtn+'<button class="btn sm primary">Save</button></div>';
  return '<div class="editf compact">'+
    '<div class="ef-row top"><span class="k">Assignment</span><div class="acol">'+assignControl(it, qtyVal)+change+'</div></div>'+
    '<div class="ef-row top"><span class="k">Date</span><div>'+dateChipsSel(['Weekend','Sat Jun 20','Sun Jun 21'], [g.date], false)+'</div></div>'+
    foot+'</div>';
}
/* parent date-groups compact editor */
function dgRow(it, g){
  return '<div class="dg-row"><span class="dg-ic">'+SVG.calendar+'</span>'+
    '<div class="dg-date">'+g.date+'</div>'+
    stepper(g.qty)+'<button class="dg-rm" title="Remove date">'+SVG.x+'</button></div>';
}
function editParent(it){
  var rows = it.groups.map(function(g){ return dgRow(it, g); }).join('');
  return '<div class="dgedit">'+
    '<div class="dg-h">Edit '+it.name+'</div>'+
    '<div class="dg-label">Date groups</div>'+
    rows+
    '<button class="dg-add">'+SVG.plus+' Add date</button>'+
    '<div class="dg-foot"><div class="grow"></div><button class="btn sm ghost">Cancel</button><button class="btn sm primary">Save</button></div>'+
  '</div>';
}
/* edit one specific date assignment (date subrow → edit) */
function editDateRow(it, g){
  return '<div class="editf compact indate">'+
    '<div class="ef-h">Edit '+it.name+' · '+g.date+'</div>'+
    '<div class="ef-row"><span class="k">Quantity</span><div>'+stepper(g.qty)+'</div></div>'+
    '<div class="ef-row top"><span class="k">Date</span><div>'+dateChipsSel(['Sat Jun 20','Sun Jun 21','Weekend'], [g.date], false)+'</div></div>'+
    '<div class="ef-foot"><button class="btn sm rm">Remove this date</button><div class="grow"></div><button class="btn sm ghost">Cancel</button><button class="btn sm primary">Save</button></div>'+
  '</div>';
}

/* ═══════════════════════════════════════════════════════════════
   Assign modal (desktop)
   ═══════════════════════════════════════════════════════════════ */
const EVENT_DATES = [['Jun 18','Load-in'],['Jun 19','Day 1'],['Jun 20','Saturday'],['Jun 21','Sunday'],['Jun 22','Breakdown']];
const RANGES = [['Full weekend','Jun 20 – 21'],['Full event','Jun 18 – 22']];
const T_TICKET = { name:'Weekend Ticket', cat:'Ticket', desc:'General Admission' };
const T_MEAL = { name:'Meal voucher', cat:'Meal', desc:'Catering deck' };
function assignShell(body, foot){
  return '<div class="assign-scrim"><div class="assign-modal">'+
    '<div class="assign-head"><div><div class="ttl">Assign item</div><div class="sub">to Lina Brandt · AT-1248</div></div><div class="grow"></div><button class="assign-x">'+SVG.x+'</button></div>'+
    '<div class="assign-body">'+body+'</div><div class="assign-foot">'+foot+'</div></div></div>';
}
function cfgHead(t){ return '<div class="assign-config-h">'+catIc(t.cat)+'<span class="nm">'+t.name+'</span><span class="grow"></span></div>'; }
function passive(){ return '<div class="passive"><i class="d"></i>Will require review</div>'; }
function nounPl(n,name){ return n>1 ? name.toLowerCase()+'s' : name.toLowerCase(); }
function perDateSummary(qty, name, dates){ return '<div class="assign-sum">'+SVG.check+qty+' '+nounPl(qty,name)+' per selected date · <b>'+(qty*dates.length)+' total</b></div>'; }
function perDateRows(qty, name, cat, dates){
  return '<div class="perdate">'+dates.map(function(d){ return '<div class="pd-row">'+catIc(cat,'s22')+'<span class="pd-nm">'+d+' <span class="ix-dot">·</span> <b>'+qty+'× </b>'+name+'</span></div>'; }).join('')+'</div>';
}
function assignSingle(qty){
  var body = '<div class="assign-config v2" style="border-top:0">'+cfgHead(T_TICKET)+
    '<div class="cfg-row top"><span class="k">Assignment</span><div>'+assignControl(T_TICKET, qty)+'</div></div>'+
    '<div class="cfg-row top"><span class="k">Date</span><div>'+dateChipsSel(['Weekend','Sat Jun 20','Sun Jun 21'], ['Weekend'], false)+'</div></div>'+
    '<div class="assign-sum">'+SVG.check+qty+'× Weekend Ticket · Weekend will be assigned</div>'+passive()+'</div>';
  return assignShell(body, '<div class="grow"></div><button class="btn">Cancel</button><button class="btn primary">Assign '+qty+' tickets</button>');
}
function assignMultiChips(qty, dates){
  var body = '<div class="assign-config v2" style="border-top:0">'+cfgHead(T_MEAL)+
    '<div class="cfg-row top"><span class="k">Assignment</span><div>'+assignControl(T_MEAL, qty)+'</div></div>'+
    '<div class="cfg-row top"><span class="k">Date</span><div>'+dateChipsSel(['Sat Jun 20','Sun Jun 21','Weekend'], dates, true)+'</div></div>'+
    perDateSummary(qty,'Meal voucher',dates)+perDateRows(qty,'Meal voucher','Meal',dates)+passive()+'</div>';
  return assignShell(body, '<div class="grow"></div><button class="btn">Cancel</button><button class="btn primary">Assign '+(qty*dates.length)+' items</button>');
}
function dateMany(sel){
  var opt = function(d,on){ return '<div class="dd-opt'+(on?' on':'')+'"><span class="dd-chk">'+(on?SVG.check:'')+'</span><span class="dd-d">'+d[0]+'</span><span class="dd-sub">'+d[1]+'</span></div>'; };
  var val = sel.length ? sel.join(' + ') : 'Select dates…';
  return '<div class="datedd open"><button class="combo-btn"><span class="cv-val">'+SVG.calendar+val+'</span><span class="chev">'+SVG.chev+'</span></button>'+
    '<div class="dd-pop"><div class="dd-search"><span class="ic">'+SVG.search+'</span><input placeholder="Search dates…" readonly></div>'+
      '<div class="dd-grp">Event dates</div>'+EVENT_DATES.map(function(d){ return opt(d, sel.indexOf(d[0])>=0); }).join('')+
      '<div class="dd-grp">Ranges</div>'+RANGES.map(function(d){ return opt(d,false); }).join('')+
      '<div class="dd-foot"><span class="dd-count">'+sel.length+' selected</span><span class="grow"></span><button class="dd-clear">Clear all</button><button class="btn sm primary">Apply</button></div>'+
    '</div></div>';
}
function assignMany(qty, dates){
  var body = '<div class="assign-config v2" style="border-top:0">'+cfgHead(T_MEAL)+
    '<div class="cfg-row top"><span class="k">Assignment</span><div>'+assignControl(T_MEAL, qty)+'</div></div>'+
    '<div class="cfg-row cfg-combo top"><span class="k" style="padding-top:6px">Date</span><div>'+dateMany(dates)+'<div style="height:380px"></div></div></div>'+
    perDateSummary(qty,'Meal voucher',dates)+passive()+'</div>';
  return assignShell(body, '<div class="grow"></div><button class="btn">Cancel</button><button class="btn primary">Assign '+(qty*dates.length)+' items</button>');
}
function draftLine(qn, name, cat, meta){
  return '<div class="draft-line">'+catIc(cat,'s22')+'<div><div class="dl-nm"><span class="qn">'+qn+'× </span>'+name+'</div><div class="dl-meta">'+meta+'</div></div>'+
    '<div class="dl-acts"><button class="da" title="Edit">'+SVG.edit+'</button><button class="da" title="Remove">'+SVG.x+'</button></div></div>';
}
function assignDraft(){
  var body = '<div class="assign-config v2" style="border-top:0;padding-bottom:6px">'+cfgHead(T_MEAL)+
    '<div class="cfg-row top"><span class="k">Assignment</span><div>'+assignControl(T_MEAL, 2)+'</div></div>'+
    '<div class="cfg-row top"><span class="k">Date</span><div>'+dateChipsSel(['Sat Jun 20','Sun Jun 21','Weekend'], ['Sat Jun 20','Sun Jun 21'], true)+'</div></div>'+
    '<button class="draft-add" style="margin-top:6px">'+SVG.plus+' Add to draft</button></div>'+
    '<div class="draft"><div class="draft-h">Assignments to add<span class="ct">7</span></div>'+
      draftLine(2,'Weekend Ticket','Ticket','Weekend · General Admission')+
      draftLine(1,'VIP Wristband','Wristband','Sun Jun 21 · VIP area')+
      draftLine(1,'Weekend Parking Ticket','Parking','Weekend · Lot A')+
      draftLine(2,'Meal voucher','Meal','Sat Jun 20 · Catering deck')+
      draftLine(2,'Meal voucher','Meal','Sun Jun 21 · Catering deck')+'</div>';
  return assignShell(body, '<span class="af-note">7 items · will require review</span><div class="grow"></div><button class="btn">Cancel</button><button class="btn primary">Assign 7 items</button>');
}

/* ═══════════════════════════════════════════════════════════════
   Info dialog (inspect-only)
   ═══════════════════════════════════════════════════════════════ */
function dlgWrap(inner){ return '<div class="dlg-scrim"><div class="dlg wide">'+inner+'</div></div>'; }
function dlgHead(it, titleQty, date, metaLine, statusLine, status){
  return '<div class="dlg-head">'+catIc(it.cat)+
    '<div class="dlg-tt"><div class="dlg-nm">'+(titleQty?'<span class="ix-qty">'+titleQty+'× </span>':'')+it.name+(date?' <span class="ix-dot">·</span> <span class="ix-when">'+date+'</span>':'')+'</div>'+
    '<div class="dlg-meta">'+metaLine+'</div>'+
    '<div class="dlg-status"><span class="sdot '+status+'"></span>'+statusLine+'</div></div></div>';
}
function dfact(k, v){ return '<div class="dfact"><span class="df-k">'+k+'</span><span class="df-v">'+v+'</span></div>'; }
function dlgSimple(){
  var it = item('park'), g = it.groups[0];
  var head = dlgHead(it, g.qty, g.date, it.cat+' · '+it.desc, 'Approved · Issued '+g.issuedAt+' by '+g.issuedBy, 'approved');
  var body = '<div class="dlg-body"><div class="dfacts">'+
      dfact('Assigned', g.at+' by '+g.by)+
      dfact('Updated', 'Jun 15')+
      dfact('Status', 'Approved')+
      dfact('Issued', g.issuedAt+' by '+g.issuedBy)+
    '</div>'+
    '<div class="dlg-actions"><button class="btn dl">'+SVG.download+'Download ticket</button><div class="grow"></div><button class="btn">Close</button></div></div>';
  return dlgWrap(head+body);
}
function entry(n, status, issuedAt, issuedBy, dl){
  var sub = issuedAt ? ('Issued '+issuedAt+' by '+issuedBy) : 'Not issued';
  return '<div class="entry"><div class="en-main"><div class="en-top"><span class="en-n">'+(n<10?'0'+n:n)+'</span><span class="cm-sep">·</span>'+dotLabel(status, apprLabel(status))+'</div><div class="en-sub">'+sub+'</div></div>'+
    (dl?'<div class="en-act"><button class="tc-dl">'+SVG.download+'Download</button></div>':'')+'</div>';
}
function dlgGrouped(){
  var it = item('meal'), g = it.groups[0];
  var head = dlgHead(it, g.qty, g.date, it.cat+' · '+it.desc, 'Approved · 2 issued', 'approved');
  var body = '<div class="dlg-body">'+
    '<div class="dfacts">'+dfact('Assigned', g.at+' by '+g.by)+dfact('Updated','Jun 15')+dfact('Status','Approved · 2 of 2 issued')+'</div>'+
    '<div class="entries"><div class="entries-h">Individual vouchers<span class="ct">2</span></div>'+
      entry(1,'approved','Jun 15','Jules R.',true)+entry(2,'approved','Jun 15','Jules R.',true)+
    '</div>'+
    '<div class="dlg-actions"><button class="btn dl">'+SVG.download+'Download all</button><div class="grow"></div><button class="btn">Close</button></div></div>';
  return dlgWrap(head+body);
}
function dgroupRow(g, open){
  return '<div class="dgroup"><span class="dg-cal">'+SVG.calendar+'</span>'+
    '<div class="dg-z"><div class="dg-d">'+g.date+'</div><div class="dg-m">'+g.qty+' assigned · '+g.issued+' issued · '+apprLabel(g.status)+'</div></div>'+
    '<div class="dg-r"><button class="tc-dl">'+SVG.download+'Download all</button></div></div>';
}
function dlgParent(){
  var it = item('meal'), t = totals(it);
  var head = dlgHead(it, '', '', it.cat+' · '+it.desc, t.dates+' dates · '+t.assigned+' assigned · Approved', 'approved');
  var body = '<div class="dlg-body">'+
    '<div class="dfacts">'+dfact('Assigned', it.groups[0].at+' by '+it.groups[0].by)+dfact('Status','Approved · 4 of 4 issued')+dfact('Downloadable','All 4')+'</div>'+
    '<div class="entries"><div class="entries-h">Date groups<span class="ct">'+t.dates+'</span></div>'+
      it.groups.map(function(g){ return dgroupRow(g); }).join('')+
    '</div>'+
    '<div class="dlg-actions"><button class="btn dl">'+SVG.download+'Download all 4</button><div class="grow"></div><button class="btn">Close</button></div></div>';
  return dlgWrap(head+body);
}

/* ═══════════════════════════════════════════════════════════════
   DESKTOP ARTBOARDS
   ═══════════════════════════════════════════════════════════════ */
var dOverview = function(){ return pane('Overview', '<div class="dp-body">'+overviewBody(false)+'</div>', { minH: 1180 }); };
var dOverviewSummary = function(){ return pane('Overview', '<div class="dp-body">'+overviewBody(true)+'</div>', { minH: 1180 }); };
var dFlat = function(){ return pane('Items', itemsTab(FLAT6(), { sum:'Showing <b>6</b> assigned items · <b>9</b> total assigned · <b>1</b> pending review' }), { minH: 640 }); };
var dManyDates = function(){
  return pane('Items', itemsTab(listFlat([item('wtix'), MEAL_MANY]), { sum:'Showing <b>21</b> assigned items · <b>22</b> total assigned · <b>1</b> pending review' }), { minH: 1120 });
};
var dEdit = function(){
  var it = item('meal');
  var editRow = '<div class="ix v2 simple editing"><span class="ix-caret-slot"></span>'+catIc(it.cat)+
    '<div class="ix-main"><div class="ix-name-line"><span class="ix-qty">2×</span> <span class="ix-name">'+it.name+'</span> <span class="ix-dot">·</span> <span class="ix-when">Sat Jun 20</span></div><div class="ix-sub"><span class="cat">'+it.cat+'</span> · '+it.desc+'</div></div>'+
    '<div class="ix-right">'+simpleState(it.groups[0])+'</div></div>'+editSimple(it, 3);
  var list = '<div class="itab-list">'+simpleRow(item('wtix'))+simpleRow(item('park'))+editRow+simpleRow(it,1)+'</div>';
  return pane('Items', '<div class="itab">'+tools()+chips()+'<div class="itab-sum">Editing <b>2× Meal voucher · Sat Jun 20</b></div>'+list+'</div>', { minH: 700 });
};
var dEditSimple = function(){
  var it = item('wtix');
  var list = '<div class="itab-list">'+
    simpleRow(item('bwrist'))+simpleRow(item('vwrist'))+
    '<div class="ix v2 simple editing"><span class="ix-caret-slot"></span>'+catIc(it.cat)+
      '<div class="ix-main"><div class="ix-name-line"><span class="ix-qty">2×</span> <span class="ix-name">'+it.name+'</span> <span class="ix-dot">·</span> <span class="ix-when">Weekend</span></div><div class="ix-sub"><span class="cat">'+it.cat+'</span> · '+it.desc+'</div></div>'+
      '<div class="ix-right">'+simpleState(it.groups[0])+'</div></div>'+editSimple(it, 3)+
    simpleRow(item('park'))+flatRows(item('meal'))+
  '</div>';
  return pane('Items', '<div class="itab">'+tools()+chips()+'<div class="itab-sum">Editing <b>2× Weekend Ticket · Weekend</b></div>'+list+'</div>', { minH: 660 });
};
var dAssignSingle = function(){ return pane('Items', itemsTab(FLAT6(), {}), { overlay: assignSingle(2), minH: 660 }); };
var dAssignMulti = function(){ return pane('Items', itemsTab(FLAT6(), {}), { overlay: assignMultiChips(2, ['Sat Jun 20','Sun Jun 21']), minH: 720 }); };
var dAssignMany = function(){ return pane('Items', itemsTab(FLAT6(), {}), { overlay: assignMany(2, ['Jun 20','Jun 21']), minH: 980 }); };
var dAssignDraft = function(){ return pane('Items', itemsTab(FLAT6(), {}), { overlay: assignDraft(), minH: 880 }); };
var dInfoSimple = function(){ return pane('Items', itemsTab(FLAT6(), {}), { overlay: dlgSimple(), minH: 620 }); };
var dInfoGrouped = function(){ return pane('Items', itemsTab(FLAT6(), {}), { overlay: dlgGrouped(), minH: 640 }); };

/* ═══════════════════════════════════════════════════════════════
   MOBILE
   ═══════════════════════════════════════════════════════════════ */
function mobilePane(active, body, opts){
  opts = opts || {};
  var tabs = [['Overview',''],['Items','6'],['Notes','1'],['Activity','6']];
  return '<div class="att" style="background:var(--panel-bg)"><div class="m-shell"'+(opts.rel?' style="position:relative"':'')+'>'+
    '<div class="m-status"><span>9:41</span><span>●●●●● 5G</span></div>'+
    '<div class="m-dphead"><button class="back" style="width:30px;height:30px;display:grid;place-items:center;color:var(--text-secondary)">'+SVG.back+'</button>'+
      '<span class="av">LB</span><div class="m-dpinfo"><div class="nm">Lina Brandt</div><div class="sub">Stage Manager · AT-1248</div></div><button class="icon-btn bordered">'+SVG.more+'</button></div>'+
    '<div class="m-dptabs">'+tabs.map(function(t){ return '<span class="m-dptab'+(t[0]===active?' active':'')+'">'+t[0]+(t[1]?'<span class="ct">'+t[1]+'</span>':'')+'</span>'; }).join('')+'</div>'+
    '<div class="m-dpbody">'+body+'</div>'+(opts.foot||'')+(opts.overlay||'')+'</div></div>';
}
function mSimpleRow(it, gi){
  var g = it.groups[gi||0];
  var dl = (g.dl&&g.status==='approved') ? '<button class="mr-dl" title="Download">'+SVG.download+'</button>' : '';
  var dateHtml = g.date ? ' <span class="ix-dot">·</span> <span class="ix-when">'+g.date+'</span>' : '';
  return '<div class="mrow'+(it.attention?' attention':'')+'">'+catIc(it.cat,'s26')+
    '<div class="mr-main"><div class="mr-title"><span class="ix-qty">'+g.qty+'×</span> '+it.name+dateHtml+'</div>'+
    '<div class="mr-meta">'+it.cat+' · '+it.desc+'</div>'+
    '<div class="mr-status">'+dotLabel(g.status, apprLabel(g.status))+'<span class="mr-sub"> · '+(g.issued>0?'Issued '+g.issuedAt:'Assigned '+g.at)+'</span></div></div>'+
    '<div class="mr-right">'+dl+'<button class="mi-info" title="Details">'+SVG.info+'</button><button class="ix-more">'+SVG.more+'</button></div></div>';
}
function mFlat(it){ return it.groups.map(function(g, i){ return mSimpleRow(it, i); }).join(''); }
/* compact summary row — Overview only */
function mSummaryRow(it){
  var t = totals(it);
  var primary = t.pending===0 ? dotLabel('approved','Approved') : (t.approved===0 ? dotLabel('pending','Pending review') : dotLabel('partial','Partly approved'));
  var dl = (t.dl&&t.approved>0) ? '<button class="mr-dl" title="Download all">'+SVG.download+'</button>' : '';
  return '<div class="mrow">'+catIc(it.cat,'s26')+
    '<div class="mr-main"><div class="mr-title">'+it.name+'</div>'+
    '<div class="mr-meta">'+it.cat+' · '+it.desc+'</div>'+
    '<div class="mr-status">'+primary+'<span class="mr-sub"> · '+t.dates+' dates · '+t.assigned+' assigned</span></div></div>'+
    '<div class="mr-right">'+dl+'<button class="mi-info">'+SVG.info+'</button><button class="ix-more">'+SVG.more+'</button></div></div>';
}
function mParentRow(it, maxChips){
  var t = totals(it);
  var primary;
  if (t.pending===0) primary=dotLabel('approved','Approved');
  else if (t.approved===0) primary=dotLabel('pending','Pending review');
  else primary=dotLabel('partial','Partly approved');
  var head = '<div class="mrow parent'+(it.attention?' attention':'')+'">'+catIc(it.cat,'s26')+
    '<div class="mr-main"><div class="mr-title">'+it.name+'</div>'+
    '<div class="mr-meta">'+t.dates+' dates · '+t.assigned+' assigned</div>'+
    '<div class="mr-status">'+primary+'</div>'+mDateChips(it, maxChips)+'</div>'+
    '<div class="mr-right">'+(t.dl&&t.approved>0?'<button class="mr-dl" title="Download all">'+SVG.download+'</button>':'')+'<button class="mi-info">'+SVG.info+'</button></div></div>';
  return head;
}
function mDateChips(it, maxChips){
  var groups = it.groups;
  var cap = (maxChips && maxChips < groups.length) ? maxChips : groups.length;
  var chips = '';
  for (var i=0;i<cap;i++){ var g = groups[i];
    chips += '<button class="dchip-inline'+(g.status!=='approved'?' '+g.status:'')+'"><span class="dc-date">'+g.date+'</span> <span class="dc-x">'+g.qty+'×</span></button>';
  }
  var rest = groups.length - cap;
  if (rest>0) chips += '<button class="dchip-more">+'+rest+' dates</button>';
  return '<div class="dchip-row mob">'+chips+'</div>';
}
function mItemsBody(opts){
  opts = opts || {};
  var rows = opts.many
    ? mSimpleRow(item('wtix'))+mFlat(MEAL_MANY)
    : mSimpleRow(item('bwrist'))+mSimpleRow(item('vwrist'))+mSimpleRow(item('wtix'))+mSimpleRow(item('park'))+mFlat(item('meal'));
  var sum = opts.many ? '21 assigned items · 22 total assigned' : '6 assigned items · 9 total assigned';
  return '<div class="m-itools"><div class="tb-search" style="max-width:none"><span class="ic-l">'+SVG.search+'</span><input placeholder="Search assigned items" readonly></div></div>'+
    '<div class="m-chiprow"><span class="fchip on">All</span><span class="fchip">Pending<span class="ct">1</span></span><span class="fchip">Approved<span class="ct">5</span></span><span class="fchip">Downloadable<span class="ct">4</span></span></div>'+
    '<div class="m-dpscroll"'+(opts.faded?' style="opacity:.5"':'')+'><div class="m-isum">'+sum+'</div><div class="mrows">'+rows+'</div></div>';
}
function mOverviewBody(){
  var fields = '<div class="m-ovsec"><div class="m-sec-h">Details<span class="grow"></span></div><div class="m-fields">'+
    '<div class="m-field"><span class="k">Email</span><span class="v">lina.brandt@mainstage.co</span></div>'+
    '<div class="m-field"><span class="k">Role</span><span class="v">Stage Manager</span></div>'+
    '<div class="m-field"><span class="k">Submitted</span><span class="v">Jun 14 · Jules R.</span></div></div></div>';
  var preview = '<div class="m-ovsec"><div class="m-sec-h">Assigned items<span class="grow"></span><span class="actlink">'+SVG.plus+' Assign</span></div></div>'+
    '<div class="mrows">'+mSimpleRow(item('vwrist'))+mSimpleRow(item('wtix'))+mSimpleRow(item('park'))+mSummaryRow(item('meal'))+'</div>'+
    '<button class="aitems-foot" style="border-top:1px solid var(--border-1)">View all 6 assigned items '+SVG.caret+'</button>';
  return '<div class="m-dpscroll">'+fields+preview+'</div>';
}
function sheetHead(title, meta){ return '<div class="ms-head simple"><div class="ms-tt"><div class="ms-nm">'+title+'</div><div class="ms-meta">'+meta+'</div></div><button class="assign-x">'+SVG.x+'</button></div>'; }
function mEditSimple(){
  var sheet = '<div class="m-scrim"></div><div class="m-sheet edit-sheet">'+'<div class="handle"></div>'+sheetHead('Edit assignment','Weekend Ticket · Weekend')+
    '<div class="es-body"><div class="mfield"><span class="k">Assignment</span>'+assignControl(T_TICKET, 3)+'</div>'+
      '<div class="mfield top"><span class="k">Date</span><div>'+dateChipsSel(['Weekend','Sat Jun 20','Sun Jun 21'], ['Weekend'], false)+'</div></div>'+
      '<div class="ef-change" style="margin-top:6px">Adding 1 Weekend Ticket <span class="muted">· new copy starts as Pending review</span></div></div>'+
    '<div class="es-foot"><button class="btn rm sm">Remove</button><div class="grow"></div><button class="btn ghost">Cancel</button><button class="btn primary">Save</button></div></div>';
  return mobilePane('Items', mItemsBody({ faded:true }), { rel:true, overlay:sheet });
}
function mEditDate(){
  var it = item('meal'), g = it.groups[0];
  var sheet = '<div class="m-scrim"></div><div class="m-sheet edit-sheet">'+'<div class="handle"></div>'+sheetHead('Edit assignment', g.qty+'× '+it.name+' · '+g.date)+
    '<div class="es-body"><div class="mfield"><span class="k">Assignment</span>'+assignControl(T_MEAL, g.qty)+'</div>'+
      '<div class="mfield top"><span class="k">Date</span><div>'+dateChipsSel(['Sat Jun 20','Sun Jun 21','Weekend'], [g.date], false)+'</div></div></div>'+
    '<div class="es-foot"><button class="btn rm sm">Remove</button><div class="grow"></div><button class="btn ghost">Cancel</button><button class="btn primary">Save</button></div></div>';
  return mobilePane('Items', mItemsBody({ faded:true }), { rel:true, overlay:sheet });
}
function mDetail(){
  var it = item('meal'), g = it.groups[0];
  var sheet = '<div class="m-scrim"></div><div class="m-sheet edit-sheet tall">'+'<div class="handle"></div>'+sheetHead(g.qty+'× '+it.name+' · '+g.date, it.cat+' · '+it.desc)+
    '<div class="es-body"><div class="dlg-status" style="margin:0 0 12px"><span class="sdot approved"></span>Approved · 2 issued</div>'+
      '<div class="dfacts">'+dfact('Assigned', g.at+' by '+g.by)+dfact('Updated','Jun 15')+dfact('Status','Approved · 2 of 2 issued')+'</div>'+
      '<div class="entries" style="margin-top:6px"><div class="entries-h">Individual vouchers<span class="ct">2</span></div>'+
        entry(1,'approved','Jun 15','Jules R.',true)+entry(2,'approved','Jun 15','Jules R.',true)+'</div></div>'+
    '<div class="es-foot"><button class="btn dl sm">'+SVG.download+'Download all</button><div class="grow"></div><button class="btn ghost">Close</button></div></div>';
  return mobilePane('Items', mItemsBody({ faded:true }), { rel:true, overlay:sheet });
}
function mEditGroups(){
  var it = item('meal'), t = totals(it);
  var rows = it.groups.map(function(g){ return dgRow(it, g); }).join('');
  var sheet = '<div class="m-scrim"></div><div class="m-sheet edit-sheet tall">'+'<div class="handle"></div>'+sheetHead('Edit date groups','Meal voucher · '+t.dates+' dates')+
    '<div class="es-body">'+rows+'<button class="dg-add">'+SVG.plus+' Add date</button>'+
      '<div class="dg-total" style="margin-top:12px">'+t.dates+' dates · <b>'+t.assigned+' total</b></div></div>'+
    '<div class="es-foot"><button class="btn rm sm">Remove all</button><div class="grow"></div><button class="btn ghost">Cancel</button><button class="btn primary">Save</button></div></div>';
  return mobilePane('Items', mItemsBody({ faded:true, mealOpen:false }), { rel:true, overlay:sheet });
}
function mAssignMulti(){
  var dates = ['Sat Jun 20','Sun Jun 21'];
  var sheet = '<div class="m-scrim"></div><div class="m-sheet edit-sheet tall">'+'<div class="handle"></div>'+sheetHead('Assign item','Meal voucher')+
    '<div class="es-body"><div class="mfield"><span class="k">Assignment</span>'+assignControl(T_MEAL, 2)+'</div>'+
      '<div class="mfield top"><span class="k">Date</span><div>'+dateChipsSel(['Sat Jun 20','Sun Jun 21','Weekend'], dates, true)+'</div></div>'+
      perDateSummary(2,'Meal voucher',dates)+perDateRows(2,'Meal voucher','Meal',dates)+'</div>'+
    '<div class="es-foot"><button class="btn ghost">Add to draft</button><div class="grow"></div><button class="btn primary">Assign 4 items</button></div></div>';
  return mobilePane('Items', mItemsBody({ faded:true }), { rel:true, overlay:sheet });
}
function mAssignMany(){
  var sheet = '<div class="m-scrim"></div><div class="m-sheet date-sheet">'+'<div class="handle"></div>'+sheetHead('Select dates','Meal voucher')+
    '<div class="ds-search"><span class="ic-l">'+SVG.search+'</span><input placeholder="Search dates" readonly></div>'+
    '<div class="ds-list"><div class="dd-grp">Event dates</div>'+
      EVENT_DATES.map(function(d){ var on=['Jun 20','Jun 21'].indexOf(d[0])>=0; return '<div class="ds-opt'+(on?' on':'')+'"><span class="dd-chk">'+(on?SVG.check:'')+'</span><span class="dd-d">'+d[0]+'</span><span class="dd-sub">'+d[1]+'</span></div>'; }).join('')+
      '<div class="dd-grp">Ranges</div>'+RANGES.map(function(d){ return '<div class="ds-opt"><span class="dd-chk"></span><span class="dd-d">'+d[0]+'</span><span class="dd-sub">'+d[1]+'</span></div>'; }).join('')+
    '</div>'+
    '<div class="ds-foot"><span class="dd-count">2 selected · 2 per date · 4 total</span><div class="grow"></div><button class="btn primary">Apply</button></div></div>';
  return mobilePane('Items', mItemsBody({ faded:true }), { rel:true, overlay:sheet });
}
function mDraft(){
  var sheet = '<div class="m-scrim"></div><div class="m-sheet edit-sheet tall">'+'<div class="handle"></div>'+sheetHead('Assign items','Draft · 7 items')+
    '<div class="es-body" style="padding-top:4px"><div class="draft" style="border-top:0;background:transparent;padding:0">'+
      '<div class="draft-h">Assignments to add<span class="ct">5</span></div>'+
      draftLine(2,'Weekend Ticket','Ticket','Weekend')+
      draftLine(1,'VIP Wristband','Wristband','Sun Jun 21')+
      draftLine(1,'Weekend Parking Ticket','Parking','Weekend')+
      draftLine(2,'Meal voucher','Meal','Sat Jun 20')+
      draftLine(2,'Meal voucher','Meal','Sun Jun 21')+
      '<button class="draft-add" style="margin-top:8px">'+SVG.plus+' Add another</button></div></div>'+
    '<div class="es-foot"><span class="af-note">Will require review</span><div class="grow"></div><button class="btn primary">Assign 7 items</button></div></div>';
  return mobilePane('Items', mItemsBody({ faded:true }), { rel:true, overlay:sheet });
}
var mOverview = function(){ return mobilePane('Overview', mOverviewBody(), { foot:'<div class="m-actbar"><button class="btn primary block">'+SVG.plus+' Assign item</button></div>' }); };
var mItems = function(){ return mobilePane('Items', mItemsBody({}), { foot:'<div class="m-actbar"><button class="btn primary block">'+SVG.plus+' Assign item</button></div>' }); };
var mManyDates = function(){ return mobilePane('Items', mItemsBody({ many:true }), { foot:'<div class="m-actbar"><button class="btn primary block">'+SVG.plus+' Assign item</button></div>' }); };

/* ═══════════════════════════════════════════════════════════════
   REGISTRY
   ═══════════════════════════════════════════════════════════════ */
window.ARTBOARDS = [
  { id:'b01', group:'Items list', w:714, label:'01 · Items tab — flat item+date list', sub:'One row per item · date · quantity', render:dFlat, rec:true },
  { id:'b02', group:'Items list', w:714, label:'02 · Items tab — 20-date item', sub:'20 compact rows · search & filters', render:dManyDates, rec:true },

  { id:'e01', group:'Edit', w:714, label:'03 · Edit — one item+date row', sub:'2× Meal voucher · Sat Jun 20', render:dEdit },
  { id:'e02', group:'Edit', w:714, label:'04 · Edit — quantity increase', sub:'2→3 · Save & approve new copy', render:dEditSimple },

  { id:'d01', group:'Assign', w:714, label:'05 · Assign — single-date item', sub:'Chips · Assign 2 tickets', render:dAssignSingle },
  { id:'d02', group:'Assign', w:714, label:'06 · Assign — multi-date item', sub:'2 dates · 2 per date · 4 total', render:dAssignMulti },
  { id:'d03', group:'Assign', w:714, label:'07 · Assign — many dates (search)', sub:'Searchable multi-select dropdown', render:dAssignMany },
  { id:'d04', group:'Assign', w:714, label:'08 · Assign — multiple items draft', sub:'Meal split Sat / Sun · Assign 7', render:dAssignDraft },

  { id:'f01', group:'Inspect', w:714, label:'09 · Info — quantity 1', sub:'Read-only facts · no edit', render:dInfoSimple },
  { id:'f02', group:'Inspect', w:714, label:'10 · Info — quantity > 1', sub:'Individual vouchers 01 / 02', render:dInfoGrouped },

  { id:'o01', group:'Overview', w:714, label:'11 · Overview — flat preview', sub:'Max 5 rows · pending first · View all', render:dOverview, rec:true },
  { id:'o02', group:'Overview', w:714, label:'12 · Overview — summarized multi-date', sub:'Summary row allowed only on Overview', render:dOverviewSummary },

  { id:'m01', group:'Mobile', w:390, label:'13 · Mobile — Items flat rows', sub:'One row per item+date', render:mItems },
  { id:'m02', group:'Mobile', w:390, label:'14 · Mobile — 20-date item', sub:'Compact flat rows', render:mManyDates },
  { id:'m03', group:'Mobile', w:390, label:'15 · Mobile — Overview preview', sub:'Max 5 · summary row · View all', render:mOverview },
  { id:'m04', group:'Mobile', w:390, label:'16 · Mobile — edit assignment', sub:'Quantity + date · bottom sheet', render:mEditDate },
  { id:'m05', group:'Mobile', w:390, label:'17 · Mobile — detail sheet', sub:'2× Meal voucher · Sat Jun 20', render:mDetail },
  { id:'m06', group:'Mobile', w:390, label:'18 · Mobile — assign multi-date', sub:'Chips · 2 per date · 4 total', render:mAssignMulti },
  { id:'m07', group:'Mobile', w:390, label:'19 · Mobile — many-date selector', sub:'Nested search + checkboxes', render:mAssignMany },
  { id:'m08', group:'Mobile', w:390, label:'20 · Mobile — multiple draft', sub:'Draft list · Assign 7 items', render:mDraft },
];
})();
