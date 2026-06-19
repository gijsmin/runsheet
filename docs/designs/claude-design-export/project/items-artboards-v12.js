/* items-artboards-v12.js — GROUPED BY ITEM / ACCREDITATION.
   The list shows ONE row per item, not per date. A collapsed group row
   carries name + category/location + total quantity + date-span + a single
   status + download + info + more, plus a row of compact allocation preview
   chips. Expanding reveals allocations as compact nested rows attached to the
   parent. Editing is scoped to one group (per-allocation steppers, saving
   state, issued-quantity guard). Depends on window.IR. Exposes window.ARTBOARDS. */
(function(){
const R = window.IR;
const { SVG, catIc, dotLabel, detailHeader } = R;

/* local category icon — extends the shared set with Apparel (merch) */
var APPAREL_SVG = '<svg width="13" height="13" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"><path d="M4 1.7 1.7 3.3l1 1.4 1-.65V10.3h4.6V4.05l1 .65 1-1.4L8 1.7a2 2 0 0 1-4 0Z"/></svg>';
function catIcon(cat, cls){
  if (cat === 'Apparel') return '<span class="catic apparel'+(cls?' '+cls:'')+'">'+APPAREL_SVG+'</span>';
  return catIc(cat, cls);
}

/* ═══════════════════════════════════════════════════════════════
   ITEM-FIRST MODEL — Lina Brandt · AT-1248
   item = { name, cat, desc, dl, attention, allocs:[ {ctx, qty, status,
   issued, issuedAt, assignedAt, by} ] }. An allocation is one date / context.
   ═══════════════════════════════════════════════════════════════ */
function mkDaily(n, pendingIdx){
  var a = [];
  for (var d=1; d<=n; d++){
    var pending = (pendingIdx != null && d === pendingIdx);
    var issued = !pending && d <= 14;
    a.push({ ctx:'Jun '+d, qty:1, status: pending?'pending':'approved',
      issued: issued?1:0, issuedAt:'Jun 15', assignedAt:'Jun 14', by:'Jules R.' });
  }
  return a;
}
var ITEMS = {
  daily: { id:'daily', name:'Meal voucher', cat:'Meal', desc:'Catering deck', dl:true, unit:'dates',
    allocs: mkDaily(17) },
  wknTix: { id:'wknTix', name:'Weekend Ticket', cat:'Ticket', desc:'General Admission', dl:true,
    allocs:[ { ctx:'Weekend', qty:2, status:'approved', issued:2, issuedAt:'Jun 15', assignedAt:'Jun 14', by:'Jules R.' } ] },
  parking: { id:'parking', name:'Weekend Parking Ticket', cat:'Parking', desc:'Lot A', dl:true,
    allocs:[ { ctx:'Weekend', qty:1, status:'approved', issued:1, issuedAt:'Jun 15', assignedAt:'Jun 14', by:'Jules R.' } ] },
  /* non-date item: no date restriction → no date chip; the area is the meaningful label */
  vip: { id:'vip', name:'VIP Wristband', cat:'Wristband', desc:'VIP Area', dl:false, noDate:true,
    allocs:[ { ctx:'VIP Area', qty:1, status:'approved', issued:0, assignedAt:'Jun 14', by:'Jules R.' } ] },
  /* non-date quantity */
  crew: { id:'crew', name:'Crew T-shirt', cat:'Apparel', desc:'Size M', dl:false, noDate:true,
    allocs:[ { ctx:'Size M', qty:2, status:'approved', issued:0, assignedAt:'Jun 14', by:'Jules R.' } ] },
  /* the single pending entitlement */
  backstage: { id:'backstage', name:'Backstage Wristband', cat:'Wristband', desc:'Backstage A', dl:false, attention:true,
    allocs:[ { ctx:'Sun Jun 21', qty:1, status:'pending', issued:0, assignedAt:'Jun 14', by:'D. Park' } ] },
  /* demo entitlements used in focused artboards */
  mealSplit: { id:'mealSplit', name:'Meal voucher', cat:'Meal', desc:'Catering deck', dl:true, unit:'dates',
    allocs:[ { ctx:'Sat Jun 20', qty:2, status:'approved', issued:2, issuedAt:'Jun 15', assignedAt:'Jun 14', by:'Jules R.' },
             { ctx:'Sun Jun 21', qty:2, status:'approved', issued:2, issuedAt:'Jun 15', assignedAt:'Jun 14', by:'Jules R.' } ] },
  mealMixed: { id:'mealMixed', name:'Meal voucher', cat:'Meal', desc:'Catering deck', dl:true, unit:'dates', attention:true,
    allocs:[ { ctx:'Jun 19', qty:1, status:'approved', issued:1, issuedAt:'Jun 15', assignedAt:'Jun 14', by:'Jules R.' },
             { ctx:'Jun 20', qty:1, status:'approved', issued:1, issuedAt:'Jun 15', assignedAt:'Jun 14', by:'Jules R.' },
             { ctx:'Jun 21', qty:1, status:'pending', issued:0, assignedAt:'Jun 14', by:'Jules R.' },
             { ctx:'Jun 22', qty:1, status:'approved', issued:1, issuedAt:'Jun 15', assignedAt:'Jun 14', by:'Jules R.' },
             { ctx:'Jun 23', qty:1, status:'approved', issued:0, assignedAt:'Jun 14', by:'Jules R.' },
             { ctx:'Jun 24', qty:1, status:'approved', issued:0, assignedAt:'Jun 14', by:'Jules R.' } ] },
  mealEdit: { id:'mealEdit', name:'Meal voucher', cat:'Meal', desc:'Catering deck', dl:true, unit:'dates',
    allocs:[ { ctx:'Sat Jun 20', qty:2, status:'approved', issued:2, issuedAt:'Jun 15', assignedAt:'Jun 14', by:'Jules R.' },
             { ctx:'Sun Jun 21', qty:3, status:'approved', issued:2, issuedAt:'Jun 15', assignedAt:'Jun 14', by:'Jules R.' },
             { ctx:'Mon Jun 22', qty:2, status:'approved', issued:0, assignedAt:'Jun 14', by:'Jules R.' } ] },
  /* a group whose allocations are all issued — nothing left to edit */
  locked: { id:'locked', name:'Weekend Ticket', cat:'Ticket', desc:'General Admission', dl:true,
    allocs:[ { ctx:'Weekend', qty:2, status:'approved', issued:2, issuedAt:'Jun 15', assignedAt:'Jun 14', by:'Jules R.' } ] },
};
/* shallow clone with a subset of allocations (for filtered demos) */
function subset(it, k){ var c = Object.assign({}, it); c.allocs = it.allocs.slice(0, k); return c; }

/* ═══════════════════════════════════════════════════════════════
   Derived helpers
   ═══════════════════════════════════════════════════════════════ */
function totalQty(it){ return it.allocs.reduce(function(s,a){ return s+a.qty; }, 0); }
function approvedQty(it){ return it.allocs.reduce(function(s,a){ return s+(a.status==='approved'?a.qty:0); }, 0); }
function issuedQty(it){ return it.allocs.reduce(function(s,a){ return s+(a.issued||0); }, 0); }
function anyPending(it){ return it.allocs.some(function(a){ return a.status==='pending'; }); }
function isMixed(it){ return anyPending(it) && approvedQty(it) > 0; }

/* single group status token (rule 7) */
function statusToken(it){
  var pend = totalQty(it) - approvedQty(it);
  if (pend === 0) return { cls:'approved', label:'Approved' };
  if (approvedQty(it) === 0) return { cls:'pending', label: totalQty(it)===1 ? 'Pending review' : pend+' pending review' };
  return { cls:'pending', label: pend+' pending review' };
}
/* quiet secondary line under the group status — now fulfilment-focused
   (assignment count moves to the summary line; “assigned by” moves to info) */
function statusSub(it){
  var iss = issuedQty(it), tot = totalQty(it);
  if (isMixed(it)) return approvedQty(it)+' approved · '+(tot-approvedQty(it))+' pending';
  if (iss === 0) return 'Not issued';
  if (iss === tot) return 'All issued';
  return iss+' of '+tot+' issued';
}

/* ── allocation preview chips (qty bold, ctx normal; pending = amber + · pending) ── */
function chip(a){
  var st = (a.status !== 'approved') ? '<span class="ac-st">'+a.status+'</span>' : '';
  return '<span class="achip'+(a.status!=='approved'?' pending':'')+'">'+
    '<span class="ac-x">'+a.qty+'×</span> <span class="ac-ctx">'+a.ctx+'</span>'+st+'</span>';
}
/* terminology: date-based items count “dates”; mixed/context items count “allocations” */
function unitWord(it){ return it.unit || 'dates'; }
function metaCount(it){ return it.allocs.length > 1 ? ' <span class="sep">·</span> '+it.allocs.length+' '+unitWord(it) : ''; }
function qtyBadge(it){ return totalQty(it) > 1 ? '<span class="grp-qty">'+totalQty(it)+'</span>' : ''; }
/* collapsed summary line (#17) — only for multi-allocation groups */
function summaryLine(it){
  if (it.allocs.length <= 1) return '';
  var tot = totalQty(it), n = it.allocs.length;
  if (it.unit === 'allocations') return '<div class="grp-span">'+tot+' assigned · '+n+' allocations</div>';
  return '<div class="grp-span">'+tot+' assigned across '+n+' dates</div>';
}
/* desktop: chips only for date-restricted items. 1–3 → all; ≥4 → first 3 + “+N more”.
   Non-date items show no chip — the absence already says “no date restriction”. */
function chipsHTML(it){
  if (it.noDate) return '';
  var a = it.allocs, n = a.length;
  var show = n, more = 0;
  if (n >= 4){ show = 3; more = n - 3; }
  var chips = '';
  for (var i=0;i<show;i++) chips += chip(a[i]);
  if (more) chips += '<span class="achip-more">+'+more+' more</span>';
  return '<div class="grp-chips">'+chips+'</div>';
}

/* collapsed download = icon only (“Download all” text lives in the expanded foot) */
function canDl(it){ return it.dl && approvedQty(it) > 0; }
function multiDl(it){ return it.dl && approvedQty(it) > 1; }
function dlIcon(it){ return canDl(it) ? '<button class="ix-dl" title="Download">'+SVG.download+'</button>' : ''; }

/* ═══════════════════════════════════════════════════════════════
   Collapsed group head
   ═══════════════════════════════════════════════════════════════ */
function groupHead(it){
  var t = statusToken(it);
  return '<div class="grp-head">'+
      '<span class="grp-caret">'+SVG.caret+'</span>'+
      catIcon(it.cat)+
      '<div class="grp-main">'+
        '<div class="grp-name"><span class="nm">'+it.name+'</span>'+qtyBadge(it)+'</div>'+
        '<div class="grp-meta"><span class="cat">'+it.cat+'</span> · '+it.desc+'</div>'+
        chipsHTML(it)+
      '</div>'+
      '<div class="grp-status"><span class="dotlabel '+t.cls+'"><i class="d"></i>'+t.label+'</span><span class="sub">'+statusSub(it)+'</span></div>'+
      '<div class="grp-actions">'+dlIcon(it)+'<button class="ix-info" title="Details">'+SVG.info+'</button><button class="ix-more" title="More">'+SVG.more+'</button></div>'+
    '</div>';
}

/* ═══════════════════════════════════════════════════════════════
   Expanded = EDIT. There is no read-only allocation view: expanding a
   group reveals editable allocation rows immediately. Informational
   content (assigned by, activity, raw records) lives in the info dialog.
   ═══════════════════════════════════════════════════════════════ */
function statusFull(s){ return s === 'pending' ? 'pending review' : s; }
function auditText(a){
  if (a.status !== 'approved') return 'assigned '+a.assignedAt;
  if (a.issued >= a.qty) return 'issued '+a.issuedAt;
  if (a.issued > 0) return a.issued+' of '+a.qty+' issued';
  return 'assigned '+a.assignedAt;
}
/* row sub-line: status only when it differs (pending); else issued state (#13/#14) */
function allocSub(a){
  if (a.status !== 'approved') return '<span class="alloc-st pending"><i class="dt"></i>Pending review</span>';
  if (a.issued >= a.qty && a.issued > 0) return a.issued+' issued';
  if (a.issued > 0) return a.issued+' of '+a.qty+' issued';
  return 'Not issued';
}

/* allocation label: real date/context only; non-date items use the generic “Quantity” */
function allocLabel(a, it){ return it.noDate ? 'Quantity' : a.ctx; }
/* ── editable allocation row: “label · fulfilment” inline | stepper right ── */
function editRow(a, it, mode, was){
  var minusDis = (a.qty <= a.issued) || mode === 'invalid';
  var stepper = '<span class="stepper sm">'+
    '<button class="'+(minusDis?'dis':'')+'">'+SVG.minus+'</button>'+
    '<span class="val">'+a.qty+'</span>'+
    '<button>'+SVG.plus+'</button></span>';
  var state = '';
  if (mode === 'saving') state = '<span class="alloc-saving"><span class="alloc-spin"></span>Saving…</span>';
  else if (mode === 'saved') state = '<span class="alloc-saved">'+SVG.check+'Saved</span>';
  else if (mode === 'dirty') state = '<span class="alloc-dirty"><span class="dot"></span>Unsaved'+(was!=null?' <span class="alloc-was">· was '+was+'</span>':'')+'</span>';
  else if (mode === 'invalid') state = '<span class="alloc-revert">Revert row</span>';
  var err = mode === 'invalid'
    ? '<div class="alloc-error">'+SVG.info+'<span><b>Cannot reduce below '+a.issued+'</b> because '+a.issued+' are already issued.</span></div>'
    : '';
  return '<div class="alloc-row edit'+(mode==='invalid'?' invalid':'')+(mode==='dirty'?' dirty':'')+(a.status!=='approved'?' pending':'')+'">'+
    '<div class="alloc-line"><span class="alloc-date">'+allocLabel(a, it)+'</span><span class="alloc-mid">·</span><span class="alloc-ful">'+allocSub(a)+'</span></div>'+
    '<div class="alloc-ctrl">'+(state?'<span class="alloc-state">'+state+'</span>':'')+stepper+'</div>'+
    err+'</div>';
}
function editZone(it, opts){
  opts = opts || {};
  var a = it.allocs;
  var cap = opts.showAll ? a.length : Math.min(a.length, 8);
  var changes = (opts.dirtyIndex != null) || (opts.savingIndex != null);
  var rows = '';
  for (var i=0;i<cap;i++){
    var mode = 'normal';
    if (i === opts.savingIndex) mode = 'saving';
    if (i === opts.savedIndex) mode = 'saved';
    if (i === opts.invalidIndex) mode = 'invalid';
    if (i === opts.dirtyIndex) mode = 'dirty';
    rows += editRow(a[i], it, mode, (i === opts.dirtyIndex ? opts.was : null));
  }
  var unit = unitWord(it);
  var more = '';
  if (cap < a.length) more = '<button class="alloc-more">Show <b>'+(a.length-cap)+'</b> more '+unit+' <span class="ct">· '+a.length+' total</span></button>';
  else if (opts.showAll && a.length > 8) more = '<button class="alloc-more up">'+SVG.chev+' Collapse '+unit+'</button>';
  var left = changes
    ? '<span class="helper warn"><span class="d"></span>Unsaved changes · new quantities may require review</span>'
    : (opts.invalidIndex != null
        ? '<span class="helper warn"><span class="d"></span>Resolve the issue above to save</span>'
        : '<span class="helper quiet">No unsaved changes</span>');
  var cancel = (changes || opts.invalidIndex != null) ? '<button class="btn sm ghost">Cancel changes</button>' : '';
  var done = changes ? '<button class="btn sm primary">Done</button>' : '<button class="btn sm disabled" disabled>Done</button>';
  /* group-level Remove all — acts on eligible (unissued) allocations only */
  var removable = a.filter(function(x){ return x.issued === 0; }).length;
  var removeAll = '<button class="btn sm rmall'+(removable===0?' disabled':'')+'"'+(removable===0?' disabled':'')+'>Remove all</button>';
  var foot = '<div class="alloc-edit-foot">'+removeAll+left+'<div class="grow"></div>'+cancel+done+'</div>';
  return '<div class="alloc editing">'+rows+more+foot+'</div>';
}

/* ── group wrapper: collapsed = summary, expanded = editable allocations ── */
function group(it, opts){
  opts = opts || {};
  var open = opts.open || opts.edit;
  var inner = groupHead(it);
  if (open) inner += editZone(it, opts);
  return '<div class="grp'+(it.attention?' attention':'')+(open?' open':'')+'">'+inner+'</div>';
}

/* ═══════════════════════════════════════════════════════════════
   Items-tab scaffolding (toolbar / filter chips / summary)
   ═══════════════════════════════════════════════════════════════ */
function tools(){
  return '<div class="itab-tools"><div class="tb-search"><span class="ic-l">'+SVG.search+'</span>'+
    '<input placeholder="Search assigned items…" readonly></div>'+
    '<button class="btn primary sm">'+SVG.plus+' Assign</button></div>';
}
function chips(active, dateFilter){
  var c = [['All', '', active==='all'],['Pending review','1', active==='pending'],['Approved','4', active==='approved'],['Downloadable','3', active==='dl']];
  var html = c.map(function(x){ return '<button class="fchip'+(x[2]?' on':'')+'">'+x[0]+(x[1]?'<span class="ct">'+x[1]+'</span>':'')+'</button>'; }).join('');
  if (dateFilter){
    html += '<button class="fchip on">'+SVG.calendar+' '+dateFilter+' <span class="ch" style="opacity:.7">'+SVG.x+'</span></button>';
  } else {
    html += '<button class="fchip">Date<span class="ch" style="opacity:.6">'+SVG.chev+'</span></button>';
  }
  html += '<button class="fchip">More<span class="ch" style="opacity:.6">'+SVG.chev+'</span></button>';
  return '<div class="itab-chips">'+html+'</div>';
}
function list(groupsHtml){ return '<div class="itab-list">'+groupsHtml+'</div>'; }
function itemsTab(listHtml, sumHtml, opts){
  opts = opts || {};
  return '<div class="itab">'+tools()+chips(opts.active||'all', opts.dateFilter)+
    '<div class="itab-sum">'+sumHtml+'</div>'+listHtml+'</div>';
}

/* ═══════════════════════════════════════════════════════════════
   Detail-pane shell (header / tabs / footer preserved from v11)
   ═══════════════════════════════════════════════════════════════ */
function tabsHtml(active){
  var tabs = [['Overview',''],['Items','6'],['Notes','1'],['Activity','6']];
  return '<nav class="dp-tabs">'+tabs.map(function(t){ var on=t[0]===active;
    return '<span class="dp-tab'+(on?' active':'')+'">'+t[0]+(t[1]?'<span class="ct">'+t[1]+'</span>':'')+'</span>'; }).join('')+'</nav>';
}
function footHtml(){
  return '<div class="actbar"><span style="color:var(--text-muted);font-size:11.5px;">1 item pending review · Submitted Jun 14</span>'+
    '<div class="grow"></div><button class="btn ghost">Request changes</button>'+
    '<button class="btn danger">Decline</button><button class="btn primary">Approve →</button></div>';
}
function pane(active, body, opts){
  opts = opts || {};
  var ph = opts.minH ? ('width:714px;min-height:'+opts.minH+'px;') : 'width:714px;';
  return '<div class="att att-board"><section class="panel" style="'+ph+'">'+
    detailHeader()+tabsHtml(active)+'<div class="panel-body">'+body+'</div>'+footHtml()+(opts.overlay||'')+'</section></div>';
}

/* ═══════════════════════════════════════════════════════════════
   More menu · details dialog (secondary) · empty states
   ═══════════════════════════════════════════════════════════════ */
function moreMenu(style){
  return '<div class="row-menu-scrim"><div class="row-menu" style="'+(style||'')+'">'+
      '<div class="rm-item">'+SVG.info+'<span class="rm-k">View details</span></div>'+
      '<div class="rm-item">'+SVG.note+'<span class="rm-k">View activity</span></div>'+
      '<div class="rm-sep"></div>'+
      '<div class="rm-item danger">'+SVG.x+'<span class="rm-k">Revoke unissued</span></div>'+
    '</div></div>';
}
function dfact(k, v){ return '<div class="dfact"><span class="df-k">'+k+'</span><span class="df-v">'+v+'</span></div>'; }
function detailRecord(a, i){
  var n = (i+1 < 10 ? '0'+(i+1) : ''+(i+1));
  var sub = (a.issued > 0 ? 'Issued '+a.issuedAt : 'Not issued')+' · assigned '+a.assignedAt+' by '+a.by;
  return '<div class="entry"><div class="en-main"><div class="en-top"><span class="en-n">'+n+'</span>'+
    '<span class="cm-sep">·</span><span class="alloc-rec-ctx">'+a.ctx+'</span>'+
    '<span class="dotlabel '+a.status+'"><i class="d"></i><span class="aq">'+a.qty+'</span> '+statusFull(a.status)+'</span></div>'+
    '<div class="en-sub">'+sub+'</div></div></div>';
}
function detailsDialog(it){
  var t = statusToken(it);
  var head = '<div class="dlg-head">'+catIcon(it.cat)+
    '<div class="dlg-tt"><div class="dlg-nm">'+it.name+qtyBadge(it)+'</div>'+
      '<div class="dlg-meta">'+it.cat+' · '+it.desc+'</div>'+
      '<div class="dlg-status"><span class="sdot '+t.cls+'"></span>'+t.label+'</div></div>'+
    '<button class="assign-x">'+SVG.x+'</button></div>';
  var span = it.allocs.length > 1 ? it.allocs.length+' '+unitWord(it)+' · '+totalQty(it)+' assigned' : totalQty(it)+' assigned';
  var desc = '<p class="dlg-desc">'+it.name+' for '+it.desc+'. '+(it.dl ? 'Downloadable once approved.' : 'Collected on site, no download.')+'</p>';
  var facts = '<div class="dfacts">'+
      dfact('Category', it.cat)+
      dfact('Location / context', it.desc)+
      dfact('Allocations', span)+
      dfact('Assigned', it.allocs[0].assignedAt+' by '+it.allocs[0].by)+
      dfact('Last updated', 'Jun 15 by Jules R.')+
      dfact('Status', t.label)+
      dfact('Downloadable', it.dl ? (multiDl(it) ? 'All '+approvedQty(it) : 'Yes') : 'No')+
    '</div>';
  var recRows = it.allocs.map(detailRecord).join('');
  var records = '<div class="entries"><div class="entries-h">Allocation records<span class="ct">'+it.allocs.length+'</span></div>'+
    (it.allocs.length > 6 ? '<div class="entries-scroll">'+recRows+'</div>' : recRows)+'</div>';
  var activity = '<div class="entries"><div class="entries-h">Activity</div>'+
    '<div class="dlg-activity">'+
      '<div>· Jules R. issued '+issuedQty(it)+' of '+totalQty(it)+' <span class="aw">· Jun 15</span></div>'+
      '<div>· Jules R. assigned '+totalQty(it)+'× '+it.name+' <span class="aw">· Jun 14</span></div>'+
      '<div>· Lina submitted access request <span class="aw">· Jun 14</span></div>'+
    '</div></div>';
  var body = '<div class="dlg-body">'+desc+facts+records+activity+
    '<div class="dlg-actions"><button class="btn primary">'+SVG.edit+' Edit allocations</button><div class="grow"></div><button class="btn">Close</button></div></div>';
  return '<div class="dlg-scrim"><div class="dlg wide">'+head+body+'</div></div>';
}
function toolsV(searchVal){
  return '<div class="itab-tools"><div class="tb-search"><span class="ic-l">'+SVG.search+'</span>'+
    '<input value="'+(searchVal||'')+'" placeholder="Search assigned items…" readonly></div>'+
    '<button class="btn primary sm">'+SVG.plus+' Assign</button></div>';
}
/* Remove-all confirmation (allocation edit mode only) */
function removeAllConfirm(it, opts){
  opts = opts || {};
  var removable = it.allocs.filter(function(a){ return a.issued === 0; }).length;
  var remaining = it.allocs.filter(function(a){ return a.issued > 0; }).length;
  var aw = function(n){ return n === 1 ? 'allocation' : 'allocations'; };
  var body = remaining > 0
    ? '<b>'+removable+'</b> '+aw(removable)+' will be removed.<br><span class="cf-muted">'+remaining+' issued '+aw(remaining)+' will remain.</span>'
    : '<b>All '+it.allocs.length+'</b> '+aw(it.allocs.length)+' will be removed.';
  var discard = opts.unsaved ? '<div class="cf-note">'+SVG.info+'<span>Unsaved quantity changes will be discarded.</span></div>' : '';
  return '<div class="dlg-scrim"><div class="confirm-dlg">'+
    '<div class="cf-head">Remove all '+it.name+'s?</div>'+
    '<div class="cf-body">'+body+discard+'</div>'+
    '<div class="cf-acts"><button class="btn">Cancel</button><button class="btn danger">Remove all</button></div>'+
  '</div></div>';
}
function emptyBody(o){
  return '<div class="list-empty"><div class="le-ic">'+(o.icon||SVG.search)+'</div>'+
    '<div class="le-t">'+o.title+'</div><div class="le-s">'+o.sub+'</div>'+
    (o.actions ? '<div class="le-acts">'+o.actions+'</div>' : '')+'</div>';
}
function emptyTab(o){
  return '<div class="itab">'+(o.tools || tools())+chips(o.active||'all', o.dateFilter)+
    (o.sum ? '<div class="itab-sum">'+o.sum+'</div>' : '')+
    '<div class="itab-list">'+emptyBody(o)+'</div></div>';
}

/* ═══════════════════════════════════════════════════════════════
   DESKTOP ARTBOARDS
   ═══════════════════════════════════════════════════════════════ */
var DEFAULT_SUM = '<b>6</b> item types · <b>24</b> assigned · <span class="att-warn">1 pending review</span>';

function defaultGroups(){
  return group(ITEMS.daily) + group(ITEMS.wknTix) + group(ITEMS.parking) +
         group(ITEMS.vip) + group(ITEMS.crew) + group(ITEMS.backstage);
}
var dDefault = function(){
  return pane('Items', itemsTab(list(defaultGroups()), DEFAULT_SUM), { minH: 600 });
};
var dFiltered = function(){
  var dailyF = subset(ITEMS.daily, 6);
  var g = group(dailyF) + group(ITEMS.wknTix) + group(ITEMS.parking);
  var sum = 'Showing <b>3 of 6</b> item types · <b>9 of 24</b> assigned';
  return pane('Items', itemsTab(list(g), sum, { active:'dl', dateFilter:'Jun 19 – 21' }), { minH: 470 });
};
var dMoreMenu = function(){
  return pane('Items', itemsTab(list(defaultGroups()), DEFAULT_SUM),
    { minH: 600, overlay: moreMenu('top:300px; right:13px;') });
};
var dExpandSplit = function(){
  var g = group(ITEMS.wknTix) + group(ITEMS.mealSplit, { open:true }) + group(ITEMS.backstage);
  return pane('Items', itemsTab(list(g), DEFAULT_SUM), { minH: 560 });
};
var dExpandMany = function(){
  var g = group(ITEMS.wknTix) + group(ITEMS.daily, { open:true }) + group(ITEMS.parking);
  return pane('Items', itemsTab(list(g), DEFAULT_SUM), { minH: 730 });
};
var dMixed = function(){
  var g = group(ITEMS.wknTix) + group(ITEMS.mealMixed, { open:true }) + group(ITEMS.backstage);
  return pane('Items', itemsTab(list(g), DEFAULT_SUM), { minH: 640 });
};
var dEventWide = function(){
  var g = group(ITEMS.wknTix) + group(ITEMS.vip, { open:true }) + group(ITEMS.crew, { open:true });
  return pane('Items', itemsTab(list(g), DEFAULT_SUM), { minH: 520 });
};
var dDetails = function(){
  return pane('Items', itemsTab(list(defaultGroups()), DEFAULT_SUM),
    { minH: 600, overlay: detailsDialog(ITEMS.daily) });
};
var dEdit = function(){
  /* Sun Jun 21 raised 3 → 4 (dirty / Unsaved) */
  var ed = Object.assign({}, ITEMS.mealEdit);
  ed.allocs = ITEMS.mealEdit.allocs.map(function(a){ return Object.assign({}, a); });
  ed.allocs[1].qty = 4;
  var g = group(ITEMS.wknTix) + group(ed, { edit:true, dirtyIndex:1, was:3 }) + group(ITEMS.backstage);
  return pane('Items', itemsTab(list(g), 'Editing allocations for <b>Meal voucher</b>'), { minH: 610 });
};
var dEditSaving = function(){
  var g = group(ITEMS.wknTix) + group(ITEMS.mealEdit, { edit:true, savingIndex:1 }) + group(ITEMS.backstage);
  return pane('Items', itemsTab(list(g), 'Editing allocations for <b>Meal voucher</b>'), { minH: 600 });
};
var dEditGuard = function(){
  var g = group(ITEMS.wknTix) + group(ITEMS.mealEdit, { edit:true, invalidIndex:0 }) + group(ITEMS.backstage);
  return pane('Items', itemsTab(list(g), 'Editing allocations for <b>Meal voucher</b>'), { minH: 620 });
};
var dRemoveAll = function(){
  var g = group(ITEMS.wknTix) + group(ITEMS.mealEdit, { edit:true }) + group(ITEMS.backstage);
  return pane('Items', itemsTab(list(g), 'Editing allocations for <b>Meal voucher</b>'), { minH: 620, overlay: removeAllConfirm(ITEMS.mealEdit) });
};

/* ── empty states ── */
var dEmptyNone = function(){
  return pane('Items', emptyTab({
    icon: SVG.group, title: 'No items assigned yet',
    sub: 'Assign tickets, passes, meals or parking and they’ll appear here grouped by item.',
    actions: '<button class="btn primary sm">'+SVG.plus+' Assign item</button>',
    sum: '<b>0</b> item types · <b>0</b> assigned'
  }), { minH: 480 });
};
var dEmptySearch = function(){
  return pane('Items', emptyTab({
    tools: toolsV('vip parking'),
    icon: SVG.search, title: 'No items match “vip parking”',
    sub: 'Try a different term, or clear the search to see all assigned items.',
    actions: '<button class="btn sm linklike">Clear search</button>'
  }), { minH: 460 });
};
var dEmptyFiltered = function(){
  return pane('Items', emptyTab({
    active: 'pending',
    icon: SVG.filter, title: 'No items in this filter',
    sub: 'No assigned items are awaiting review. Clear the filter to see all 24 assigned items.',
    actions: '<button class="btn sm linklike">Clear filters</button>',
    sum: 'Showing <b>0 of 6</b> item types'
  }), { minH: 460 });
};
var dEmptyNoEdit = function(){
  return pane('Items', emptyTab({
    icon: SVG.lock, title: 'No editable allocations',
    sub: 'Every allocation for this item is already issued — issued quantities can’t be reduced or removed.',
    actions: '<button class="btn sm">Back to allocations</button>',
    sum: 'Editing allocations for <b>Weekend Ticket</b>'
  }), { minH: 440 });
};

/* ═══════════════════════════════════════════════════════════════
   MOBILE
   ═══════════════════════════════════════════════════════════════ */
function mobilePane(active, body, opts){
  opts = opts || {};
  var tabs = [['Overview',''],['Items','6'],['Notes','1'],['Activity','6']];
  return '<div class="att" style="background:var(--panel-bg)"><div class="m-shell"'+(opts.rel?' style="position:relative"':'')+'>'+
    '<div class="m-status"><span>9:41</span><span>●●●●● 5G</span></div>'+
    '<div class="m-dphead"><button class="back" style="width:30px;height:30px;display:grid;place-items:center;color:var(--text-secondary)">'+SVG.back+'</button>'+
      '<span class="av">LB</span><div class="m-dpinfo"><div class="nm">Lina Brandt</div><div class="sub">Stage Manager · AT-1248</div></div>'+
      '<button class="icon-btn bordered">'+SVG.more+'</button></div>'+
    '<div class="m-dptabs">'+tabs.map(function(t){ return '<span class="m-dptab'+(t[0]===active?' active':'')+'">'+t[0]+(t[1]?'<span class="ct">'+t[1]+'</span>':'')+'</span>'; }).join('')+'</div>'+
    '<div class="m-dpbody">'+body+'</div>'+(opts.foot||'')+(opts.overlay||'')+'</div></div>';
}
function fulfilText(a){
  if (a.issued >= a.qty && a.issued > 0) return a.issued+' issued';
  if (a.issued > 0) return a.issued+' of '+a.qty+' issued';
  return 'Not issued';
}
function mAllocRow(a, it, mode, was){
  var pending = a.status !== 'approved';
  var minusDis = (a.qty <= a.issued) || mode === 'invalid';
  var stepper = '<span class="stepper sm"><button class="'+(minusDis?'dis':'')+'">'+SVG.minus+'</button><span class="val">'+a.qty+'</span><button>'+SVG.plus+'</button></span>';
  var topRight = pending ? '<span class="alloc-st pending"><i class="dt"></i>Pending review</span>' : '';
  var state = '';
  if (mode === 'saving') state = '<span class="alloc-saving"><span class="alloc-spin"></span>Saving…</span>';
  else if (mode === 'dirty') state = '<span class="alloc-dirty"><span class="dot"></span>Unsaved</span>';
  else if (mode === 'invalid') state = '<span class="alloc-revert">Revert</span>';
  var err = mode === 'invalid' ? '<div class="alloc-error" style="grid-column:1/-1">'+SVG.info+'<span><b>Cannot reduce below '+a.issued+'</b> because '+a.issued+' are already issued.</span></div>' : '';
  return '<div class="malloc-row'+(pending?' pending':'')+(mode==='invalid'?' invalid':'')+(mode==='dirty'?' dirty':'')+'">'+
    '<div class="malloc-z"><div class="malloc-top"><span class="malloc-date">'+allocLabel(a, it)+'</span>'+topRight+'</div>'+
      '<div class="malloc-sub">'+fulfilText(a)+(mode==='dirty'&&was!=null?' · was '+was:'')+'</div></div>'+
    '<div class="malloc-acts">'+(state?'<span class="alloc-state">'+state+'</span>':'')+stepper+'</div>'+err+'</div>';
}
function mGroupClean(it, opts){
  opts = opts || {};
  var t = statusToken(it);
  var open = opts.open || opts.edit;
  var chipsBlock = open ? '' : '<div class="mgrp-chips">'+chipInner(it)+'</div>';
  var head = '<div class="mgrp-head">'+
      '<span class="mgrp-caret">'+SVG.caret+'</span>'+catIcon(it.cat,'s26')+
      '<div class="mgrp-main">'+
        '<div class="mgrp-name"><span class="nm">'+it.name+'</span>'+qtyBadge(it)+'</div>'+
        '<div class="mgrp-meta">'+it.cat+' · '+it.desc+'</div>'+
        '<div class="mgrp-status"><span class="dotlabel '+t.cls+'"><i class="d"></i>'+t.label+'</span><span class="mr-sub"> · '+statusSub(it)+'</span></div>'+
        chipsBlock+
      '</div>'+
      '<div class="mgrp-right">'+(open?'':(canDl(it)?'<button class="ix-dl" title="Download">'+SVG.download+'</button>':'')+'<button class="mi-info">'+SVG.info+'</button><button class="ix-more">'+SVG.more+'</button>')+'</div>'+
    '</div>';
  var body = '';
  if (open){
    var a = it.allocs, cap = Math.min(a.length, 6);
    var changes = (opts.dirtyIndex != null) || (opts.savingIndex != null);
    var rows = '';
    for (var i=0;i<cap;i++){
      var mode = 'normal';
      if (i === opts.savingIndex) mode = 'saving';
      if (i === opts.invalidIndex) mode = 'invalid';
      if (i === opts.dirtyIndex) mode = 'dirty';
      rows += mAllocRow(a[i], it, mode, (i === opts.dirtyIndex ? opts.was : null));
    }
    if (cap < a.length) rows += '<button class="malloc-more">Show '+(a.length-cap)+' more '+unitWord(it)+'</button>';
    var left = changes ? '<span class="helper warn"><span class="d"></span>Unsaved changes</span>' : (opts.invalidIndex != null ? '<span class="helper warn"><span class="d"></span>Resolve the issue above</span>' : '<span class="helper quiet">No unsaved changes</span>');
    var cancel = (changes || opts.invalidIndex != null) ? '<button class="btn sm ghost">Cancel</button>' : '';
    var done = changes ? '<button class="btn sm primary">Done</button>' : '<button class="btn sm disabled" disabled>Done</button>';
    var removable = a.filter(function(x){ return x.issued === 0; }).length;
    var removeAll = '<button class="btn sm rmall'+(removable===0?' disabled':'')+'"'+(removable===0?' disabled':'')+'>Remove all</button>';
    rows += '<div class="alloc-edit-foot" style="padding-left:36px">'+removeAll+left+'<div class="grow"></div>'+cancel+done+'</div>';
    body = '<div class="malloc">'+rows+'</div>';
  }
  return '<div class="mgrp'+(it.attention?' attention':'')+(open?' open':'')+'">'+head+body+'</div>';
}
/* chip inner without the grp wrapper class (mobile uses mgrp-chips wrapper) */
function chipInner(it){
  if (it.noDate) return '';
  var a = it.allocs, n = a.length;
  var show = n, more = 0;
  if (n >= 4){ show = 3; more = n - 3; }
  var chips = '';
  for (var i=0;i<show;i++) chips += chip(a[i]);
  if (more) chips += '<span class="achip-more">+'+more+' more</span>';
  return chips;
}
function mItemsBody(groupsHtml, sum){
  return '<div class="m-itools"><div class="tb-search" style="max-width:none"><span class="ic-l">'+SVG.search+'</span><input placeholder="Search assigned items" readonly></div></div>'+
    '<div class="m-chiprow" style="display:flex;gap:6px;padding:0 12px 8px;flex-wrap:wrap"><span class="fchip on">All</span><span class="fchip">Pending<span class="ct">1</span></span><span class="fchip">Downloadable<span class="ct">3</span></span></div>'+
    '<div class="m-dpscroll"><div class="m-isum">'+sum+'</div><div class="mrows">'+groupsHtml+'</div></div>';
}
var mList = function(){
  var g = mGroupClean(ITEMS.daily) + mGroupClean(ITEMS.wknTix) + mGroupClean(ITEMS.parking) + mGroupClean(ITEMS.vip) + mGroupClean(ITEMS.crew) + mGroupClean(ITEMS.backstage);
  return mobilePane('Items', mItemsBody(g, '<b>6</b> item types · 24 assigned · 1 pending review'), { foot:'<div class="m-actbar"><button class="btn primary block">'+SVG.plus+' Assign item</button></div>' });
};
var mExpand = function(){
  var g = mGroupClean(ITEMS.wknTix) + mGroupClean(ITEMS.mealMixed, { open:true }) + mGroupClean(ITEMS.backstage);
  return mobilePane('Items', mItemsBody(g, '<b>6</b> item types · 24 assigned · 1 pending review'), { foot:'<div class="m-actbar"><button class="btn primary block">'+SVG.plus+' Assign item</button></div>' });
};
var mEdit = function(){
  var ed = Object.assign({}, ITEMS.mealEdit);
  ed.allocs = ITEMS.mealEdit.allocs.map(function(a){ return Object.assign({}, a); });
  ed.allocs[1].qty = 4;
  var g = mGroupClean(ITEMS.wknTix) + mGroupClean(ed, { open:true, dirtyIndex:1, was:3 }) + mGroupClean(ITEMS.backstage);
  return mobilePane('Items', mItemsBody(g, 'Editing <b>Meal voucher</b>'), { foot:'<div class="m-actbar"><button class="btn primary block disabled" disabled>'+SVG.plus+' Assign item</button></div>' });
};

/* ═══════════════════════════════════════════════════════════════
   REGISTRY
   ═══════════════════════════════════════════════════════════════ */
window.ARTBOARDS = [
  { id:'g01', group:'Grouped list', w:714, label:'01 · Grouped Items list — default', sub:'6 item types · preview chips · 1 pending', render:dDefault, rec:true },
  { id:'g02', group:'Grouped list', w:714, label:'02 · Filtered list', sub:'3 of 6 item types · 9 of 24 assigned', render:dFiltered },
  { id:'g03', group:'Grouped list', w:714, label:'03 · Row more menu', sub:'Edit · details · activity · revoke', render:dMoreMenu },
  { id:'g04', group:'Grouped list', w:714, label:'04 · Details dialog (info)', sub:'All informational content lives here', render:dDetails },

  { id:'g05', group:'Expand to edit', w:714, label:'05 · Expand → editable allocations', sub:'No read-only view · steppers immediately', render:dExpandSplit, rec:true },
  { id:'g06', group:'Expand to edit', w:714, label:'06 · Many-date group', sub:'17 dates · first 8 + Show more', render:dExpandMany },
  { id:'g07', group:'Expand to edit', w:714, label:'07 · Mixed-status group', sub:'Status shown only on the pending row', render:dMixed },
  { id:'g08', group:'Expand to edit', w:714, label:'08 · Non-date items', sub:'No date restriction · single quantity row', render:dEventWide },

  { id:'g09', group:'Edit states', w:714, label:'09 · Unsaved change', sub:'Dirty marker · Done enabled', render:dEdit, rec:true },
  { id:'g10', group:'Edit states', w:714, label:'10 · Saving one allocation', sub:'In-row saving state', render:dEditSaving },
  { id:'g11', group:'Edit states', w:714, label:'11 · Issued-quantity guard', sub:'Cannot reduce below issued count', render:dEditGuard },
  { id:'g12', group:'Edit states', w:714, label:'12 · Remove all — confirm', sub:'Issued allocations protected', render:dRemoveAll },

  { id:'e01', group:'Empty states', w:714, label:'13 · No assigned items', sub:'Nothing assigned yet', render:dEmptyNone },
  { id:'e02', group:'Empty states', w:714, label:'14 · No search results', sub:'Query matches nothing', render:dEmptySearch },
  { id:'e03', group:'Empty states', w:714, label:'15 · All filtered out', sub:'Filter excludes everything', render:dEmptyFiltered },
  { id:'e04', group:'Empty states', w:714, label:'16 · No editable allocations', sub:'All issued · nothing to edit', render:dEmptyNoEdit },

  { id:'m01', group:'Mobile', w:390, label:'17 · Mobile — grouped list', sub:'Collapsed groups · status + chips', render:mList },
  { id:'m02', group:'Mobile', w:390, label:'18 · Mobile — expand to edit', sub:'Editable rows · mixed status', render:mExpand },
  { id:'m03', group:'Mobile', w:390, label:'19 · Mobile — unsaved + guard', sub:'Steppers · dirty · Assign disabled', render:mEdit },
];
})();
