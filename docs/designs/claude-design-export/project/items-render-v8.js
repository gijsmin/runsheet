/* items-render.js — vanilla render helpers for the Items redesign canvas.
   Every function returns an HTML string. No framework. Globals only. */

/* ───────── Icons (SVG strings) ───────── */
const SVG = {
  more:    '<svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor"><circle cx="2.5" cy="6" r="1.1"/><circle cx="6" cy="6" r="1.1"/><circle cx="9.5" cy="6" r="1.1"/></svg>',
  plus:    '<svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M5.5 2v7M2 5.5h7"/></svg>',
  minus:   '<svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M2 5.5h7"/></svg>',
  search:  '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="6" cy="6" r="4"/><path d="M9 9l3.5 3.5"/></svg>',
  caret:   '<svg width="9" height="9" viewBox="0 0 9 9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 1.5L6 4.5L3 7.5"/></svg>',
  chev:    '<svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 4l2 2 2-2"/></svg>',
  download:'<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M6 1.5v6.5M3.4 6L6 8.5 8.6 6M2.5 10h7"/></svg>',
  edit:    '<svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9V7.5L7 2.5L8.5 4L3.5 9H2z"/></svg>',
  check:   '<svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5.5l2.2 2.2L8.2 2.6"/></svg>',
  x:       '<svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M2 2l6 6M8 2l-6 6"/></svg>',
  lock:    '<svg width="9" height="9" viewBox="0 0 9 9" fill="none" stroke="currentColor" stroke-width="1.2"><rect x="1.8" y="4" width="5.4" height="4" rx="1"/><path d="M3 4V3a1.5 1.5 0 013 0v1"/></svg>',
  user:    '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="6" cy="4" r="2"/><path d="M2 10c0-2 1.8-3 4-3s4 1 4 3"/></svg>',
  open:    '<svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M5.5 1H9v3.5M9 1L5 5M4 2H2v6h6V6"/></svg>',
  filter:  '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M1.5 2.5h9l-3.4 4v3.4l-2.2-1.1V6.5L1.5 2.5z"/></svg>',
  group:   '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="1.5" y="1.5" width="4" height="4" rx="1"/><rect x="6.5" y="1.5" width="4" height="4" rx="1"/><rect x="1.5" y="6.5" width="4" height="4" rx="1"/><rect x="6.5" y="6.5" width="4" height="4" rx="1"/></svg>',
  back:    '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3l-4 4 4 4"/></svg>',
  info:    '<svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" stroke-width="1.3"><circle cx="5.5" cy="5.5" r="4.2"/><path d="M5.5 5v2.6M5.5 3.4v.1" stroke-linecap="round"/></svg>',
  note:    '<svg width="10" height="10" viewBox="0 0 11 11" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"><path d="M2 2.2h7v4.5L6.3 9.4H2z"/><path d="M9 6.4H6.2v2.8"/></svg>',
  calendar:'<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="1.5" y="2.5" width="9" height="8" rx="1.4"/><path d="M1.5 4.6h9M3.6 1.5v2M8.4 1.5v2"/></svg>',
  png:     '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="1.5" y="2" width="9" height="8" rx="1.4"/><circle cx="4" cy="4.6" r="0.9"/><path d="M1.8 8.2L4 6l2 1.8L8 5.5l2.2 2.4"/></svg>',
  code:    '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 3.5L1.5 6 4 8.5M8 3.5L10.5 6 8 8.5"/></svg>',
};

const CAT_SVG = {
  Credential: '<svg width="13" height="13" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="1.5" y="1.5" width="9" height="9" rx="1.4"/><circle cx="4.5" cy="5" r="1.2"/><path d="M3 8h3M7 4.5h2M7 6.5h1.5"/></svg>',
  Ticket:     '<svg width="13" height="13" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M1.5 4.5V3a1 1 0 011-1h7a1 1 0 011 1v1.5a1.2 1.2 0 000 2.5V9a1 1 0 01-1 1h-7a1 1 0 01-1-1V7a1.2 1.2 0 000-2.5z"/><path d="M6 2.4v7" stroke-dasharray="1 1"/></svg>',
  Parking:    '<svg width="13" height="13" viewBox="0 0 11 11" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="1.5" y="1.5" width="8" height="8" rx="1.6"/><path d="M4 8V3.2h2.1c.9 0 1.5.6 1.5 1.45S7 6.1 6.1 6.1H4"/></svg>',
  Wristband:  '<svg width="13" height="13" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="2" y="2" width="8" height="8" rx="4"/><rect x="4.4" y="4.4" width="3.2" height="3.2" rx="0.9"/></svg>',
  Meal:       '<svg width="13" height="13" viewBox="0 0 11 11" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M2.5 1v3.2c0 .7.5 1.2 1.2 1.3V10"/><path d="M3.7 1v3.4"/><path d="M8 1v4.2c-.9 0-1.4.5-1.4 1.4V10"/></svg>',
};
const CAT_CLASS = { Credential:'credential', Ticket:'ticket', Parking:'parking', Wristband:'wristband', Meal:'meal' };

function catIc(cat, cls) {
  return '<span class="catic ' + (CAT_CLASS[cat] || '') + (cls ? ' ' + cls : '') + '">' + (CAT_SVG[cat] || CAT_SVG.Ticket) + '</span>';
}

/* ───────── Item model — Lina Brandt's 6 instances ───────── */
const ITEMS = [
  { id:'i1', name:'VIP credential',          cat:'Credential', access:'Tier 1 · Backstage A · Riser', date:'Full weekend', dateShort:'Weekend',    appr:'pending',  issue:'notissued', dl:'after', attention:true,
    notes:[ { who:'Jules R.', when:'Jun 14, 10:26', text:'Requires stage manager approval before download is available.' } ] },
  { id:'i4', name:'VIP Wristband',           cat:'Wristband',  access:'VIP Area',                    date:'Sun Jun 21',   dateShort:'Sun Jun 21',  appr:'pending',  issue:'blocked',   dl:'none',  attention:true,
    notes:[ { who:'D. Park', when:'Jun 14, 16:02', text:'Production lead must confirm Sunday access.' } ] },
  { id:'i3', name:'Backstage Wristband',     cat:'Wristband',  access:'Backstage A',                 date:'Sat Jun 20',   dateShort:'Sat Jun 20',  appr:'approved', issue:'ready',     dl:'none',
    notes:[] },
  { id:'i2', name:'Weekend Parking Ticket',  cat:'Parking',    access:'Lot A',                       date:'Full weekend', dateShort:'Weekend',    appr:'approved', issue:'issued',    dl:'yes',   issuedAt:'Jun 15, 14:32', issuedBy:'Jules R.',
    notes:[ { who:'Jules R.', when:'Jun 15, 14:30', text:'Approved for Lot A. Send downloadable ticket after final review.' } ] },
  { id:'i5', name:'Weekend Ticket',          cat:'Ticket',     access:'General Admission',           date:'Full weekend', dateShort:'Weekend',    appr:'approved', issue:'issued',    dl:'yes',   issuedAt:'Jun 15, 14:32', issuedBy:'Jules R.', inst:[1,2],
    notes:[ { who:'Jules R.', when:'Jun 15, 14:31', text:'Quantity changed from 1 to 2 by Jules R.' } ] },
  { id:'i6', name:'Weekend Ticket',          cat:'Ticket',     access:'General Admission',           date:'Full weekend', dateShort:'Weekend',    appr:'approved', issue:'issued',    dl:'yes',   issuedAt:'Jun 15, 14:33', issuedBy:'Jules R.', inst:[2,2],
    notes:[ { who:'Jules R.', when:'Jun 15, 14:31', text:'Quantity changed from 1 to 2 by Jules R.' } ] },
];

const APPR_LABEL  = { pending:'Pending review', approved:'Approved', declined:'Declined', revoked:'Revoked' };
const ISSUE_LABEL = { notissued:'Not issued', ready:'Ready to issue', issued:'Issued', downloaded:'Downloaded', scanned:'Scanned', voided:'Voided' };
const ISSUE_COLOR = { notissued:'notissued', ready:'ready', issued:'issued', downloaded:'issued', scanned:'issued', voided:'notissued' };

function apprChip(s)  { return '<span class="sbadge ' + s + '"><i class="ds"></i>' + APPR_LABEL[s] + '</span>'; }
function istatChip(s) { return '<span class="istat ' + s + '" title="Issue status — read-only"><i class="d"></i>' + ISSUE_LABEL[s] + '<span class="lk">' + SVG.lock + '</span></span>'; }
function dateChip(d)  { return '<span class="datechip">' + SVG.calendar + d + '</span>'; }
function dateText(it) { return it.dateShort || it.date; }

/* dot-label: calm single status token (colored text + dot, no heavy pill) */
function dotLabel(colorClass, label) {
  return '<span class="dotlabel ' + colorClass + '"><i class="d"></i>' + label + '</span>';
}
/* compact state cell — one primary token + muted secondary text, never two stacked pills */
function stateCell(it, aEnabled, mini) {
  let primary, sub = '';
  if (aEnabled) {
    primary = dotLabel(it.appr, APPR_LABEL[it.appr]);
    if (!mini) sub = '<span class="state-sub">' + ISSUE_LABEL[it.issue] + '</span>';
  } else {
    primary = dotLabel(ISSUE_COLOR[it.issue], ISSUE_LABEL[it.issue]);
    if (!mini && it.dl === 'yes') sub = '<span class="state-sub">Downloadable</span>';
  }
  return '<div class="statecell' + (mini ? ' mini' : '') + '">' + primary + sub + '</div>';
}
/* note indicator — small, informational */
function noteInd(it) {
  if (!it.notes || !it.notes.length) return '';
  return '<span class="noteind" title="' + it.notes.length + ' note">' + SVG.note + it.notes.length + '</span>';
}
function moreBtn() { return '<button class="ix-more" title="More">' + SVG.more + '</button>'; }
function dlIcon(it) {
  if (it.dl === 'yes') return '<button class="ix-dl" title="Download">' + SVG.download + '</button>';
  return '';
}

function dlBtn(dl, wide) {
  if (dl === 'yes')  return '<button class="ix-dl' + (wide ? ' wide' : '') + '" title="Download">' + SVG.download + (wide ? 'Download' : '') + '</button>';
  if (dl === 'after')return '<button class="ix-dl disabled" title="Available after approval">' + SVG.download + '</button>';
  return ''; // not downloadable → don't emphasize
}

/* instance label like "Instance 1 of 2" */
function instLabel(it) { return it.inst ? '<span class="ix-inst">Instance ' + it.inst[0] + ' of ' + it.inst[1] + '</span>' : ''; }

/* ───────── Detail pane shell (header / tabs / footer unchanged) ───────── */
function detailHeader() {
  return '' +
  '<header class="dp-head" data-screen-label="Detail pane">' +
    '<span class="av" style="width:40px;height:40px;font-size:14px;flex:0 0 40px;background:#F4D9B0;color:#8A5A12;border-radius:50%;display:grid;place-items:center;font-weight:600;">LB</span>' +
    '<div class="info">' +
      '<div class="nm">Lina Brandt</div>' +
      '<div class="sub">Mainstage Crew · Stage Manager · AT-1248</div>' +
      '<div class="pills">' +
        '<span class="sbadge pending"><i class="ds"></i>Pending review</span>' +
        '<span class="meta-pill vip"><span class="ic">' + CAT_SVG.Credential + '</span>VIP</span>' +
        '<span class="meta-pill parking"><span class="ic">' + CAT_SVG.Parking + '</span>Parking</span>' +
        '<span class="meta-pill related">Related · Marcus B.</span>' +
      '</div>' +
    '</div>' +
    '<div class="acts">' +
      '<button class="icon-btn bordered" title="Open in new tab">' + SVG.open + '</button>' +
      '<button class="icon-btn bordered" title="More">' + SVG.more + '</button>' +
    '</div>' +
  '</header>';
}

function detailTabs(active) {
  const tabs = [['Overview',''],['Items','5'],['Notes','1'],['Activity','6']];
  return '<nav class="dp-tabs">' + tabs.map(function(t){
    const on = t[0] === active;
    return '<span class="dp-tab' + (on ? ' active' : '') + '">' + t[0] + (t[1] ? '<span class="ct">' + t[1] + '</span>' : '') + '</span>';
  }).join('') + '</nav>';
}

function detailFooter() {
  return '' +
  '<div class="actbar">' +
    '<span style="color:var(--text-muted);font-size:11.5px;">2 items pending review · Submitted Jun 14</span>' +
    '<div class="grow"></div>' +
    '<button class="btn ghost">Request changes</button>' +
    '<button class="btn danger">Decline</button>' +
    '<button class="btn primary">Approve →</button>' +
  '</div>';
}

/* full detail pane: body is the variable part */
function detailPane(activeTab, body, opts) {
  opts = opts || {};
  const ph = opts.minH ? ('width:714px;min-height:' + opts.minH + 'px;') : 'width:714px;';
  return '' +
  '<div class="att att-board">' +
    '<section class="panel" style="' + ph + '">' +
      detailHeader() +
      detailTabs(activeTab) +
      '<div class="panel-body">' + body + '</div>' +
      detailFooter() +
      (opts.overlay || '') +
    '</section>' +
  '</div>';
}

/* ───────── Shared: unchanged Overview sections (context only) ───────── */
function quickFields() {
  const f = function(k, v, mute){ return '<div class="field"><div class="k">' + k + '</div><div class="v' + (mute ? ' muted' : '') + '">' + v + '</div></div>'; };
  return '' +
  '<div data-section="details">' +
    '<div class="dp-sec-h">Details<span class="grow"></span></div>' +
    '<div class="qf">' +
      f('Email','lina.brandt@mainstage.co') +
      f('Phone','+49 30 555 0188') +
      f('Company','Mainstage GmbH') +
      f('Role','Stage Manager') +
      f('Submitted by','Jules R. · Jun 14, 10:24') +
      f('Dietary','Vegetarian · No nuts') +
      f('T-shirt','M') +
      f('Arrival','Jun 18 · 09:00 (ground entrance)') +
    '</div>' +
  '</div>';
}

function relatedSection() {
  return '' +
  '<div>' +
    '<div class="dp-sec-h">Related attendees<span class="grow"></span></div>' +
    '<div class="aitems"><div class="aitem">' +
      '<span class="ic">' + SVG.user + '</span>' +
      '<div class="info"><div class="nm">Marcus Brandt</div><div class="meta">Brother · Mainstage Crew · Logistics</div></div>' +
      '<span class="sbadge pending"><i class="ds"></i>Pending review</span>' +
      '<button class="more">' + SVG.more + '</button>' +
    '</div></div>' +
  '</div>';
}

function recentActivity() {
  return '' +
  '<div>' +
    '<div class="dp-sec-h">Recent activity<span class="grow"></span><button class="a">View all</button></div>' +
    '<div style="font-size:12px;color:var(--text-secondary);line-height:1.7;">' +
      '<div>· Jules R. issued Weekend Parking Ticket <span style="color:var(--text-muted)">· 2h ago</span></div>' +
      '<div>· Jules R. assigned 2× Weekend Ticket <span style="color:var(--text-muted)">· 2h ago</span></div>' +
      '<div>· Lina submitted access request <span style="color:var(--text-muted)">· Jun 14</span></div>' +
    '</div>' +
  '</div>';
}

/* ───────── Scalable date combobox (template-driven options) ───────── */
function dateCombo(value, open, custom) {
  const opts = open ? (
    '<div class="combo-pop">' +
      '<div class="combo-search"><span class="ic">' + SVG.search + '</span><input placeholder="Find a date…" readonly></div>' +
      '<div class="combo-group">Event dates</div>' +
      '<div class="combo-opt"><span class="grow">Jun 18</span><span class="sub">Load-in day</span></div>' +
      '<div class="combo-opt"><span class="grow">Jun 19</span><span class="sub">Day 1</span></div>' +
      '<div class="combo-opt"><span class="grow">Jun 20</span><span class="sub">Saturday</span></div>' +
      '<div class="combo-opt"><span class="grow">Jun 21</span><span class="sub">Sunday</span></div>' +
      '<div class="combo-group">Date ranges</div>' +
      '<div class="combo-opt on"><span class="grow">Full weekend</span><span class="sub">Jun 19–21</span></div>' +
      '<div class="combo-opt"><span class="grow">Full event</span><span class="sub">Jun 18–21</span></div>' +
      (custom ? '<div class="combo-divider"></div><div class="combo-opt">Custom range…</div>' : '') +
    '</div>'
  ) : '';
  return '<div class="combo' + (open ? ' open' : '') + '">' +
    '<button class="combo-btn"><span class="cv-val">' + SVG.calendar + (value || 'Select date…') + '</span><span class="chev">' + SVG.chev + '</span></button>' +
    opts + '</div>';
}

/* compact inline date for row meta lines (small muted calendar + text) */
function dateMini(val) { return '<span class="ix-date">' + SVG.calendar + val + '</span>'; }
/* quantity pill for grouped rows */
function qtyPill(n) { return '<span class="qty">×' + n + '</span>'; }

/* ═══════════════════════════════════════════════════════════════
   GROUPS — operational, quantity-first view-model. Duplicate quantities
   are always grouped. Copies are an implementation detail surfaced only
   in details / downloads. No "instance" language. Approval flow only.
   ═══════════════════════════════════════════════════════════════ */
/* ═══════════════════════════════════════════════════════════════
   ASSIGNED ITEMS — grouped view-model derived from the real schema.
   A group = same itemId + same eventDateId + active (non-deleted).
   Fields map to: item.{name,category,description,icon} +
   assignedItem.{status,createdAt,createdBy,updatedAt}. There is NO
   tier / access / variant and NO issue/fulfillment status in the
   core table — `dl` is an optional secondary flag from another system.
   ═══════════════════════════════════════════════════════════════ */
const GROUPS = [
  { id:'g_cred',  name:'VIP credential',         cat:'Credential', desc:'Backstage access', date:'Weekend',    dateMode:'chips', qty:1,
    status:'pending',  createdAt:'Jun 14', createdBy:'Jules R.', updatedAt:'Jun 14', dl:false, attention:true },
  { id:'g_vwr',   name:'VIP Wristband',          cat:'Wristband',  desc:'VIP area',         date:'Sun Jun 21', dateMode:'fixed', qty:1,
    status:'pending',  createdAt:'Jun 14', createdBy:'D. Park',  updatedAt:'Jun 14', dl:false, attention:true },
  { id:'g_bwr',   name:'Backstage Wristband',    cat:'Wristband',  desc:'Backstage A',      date:'Sat Jun 20', dateMode:'fixed', qty:1,
    status:'approved', createdAt:'Jun 14', createdBy:'Jules R.', updatedAt:'Jun 15', dl:false },
  { id:'g_park',  name:'Weekend Parking Ticket', cat:'Parking',    desc:'Lot A',            date:'Weekend',    dateMode:'chips', qty:1,
    status:'approved', createdAt:'Jun 14', createdBy:'Jules R.', updatedAt:'Jun 15', dl:true, issued:{ date:'Jun 15', who:'Jules R.' } },
  { id:'g_wtix',  name:'Weekend Ticket',         cat:'Ticket',     desc:'General Admission', date:'Weekend',   dateMode:'chips', qty:2,
    status:'approved', createdAt:'Jun 14', createdBy:'Jules R.', updatedAt:'Jun 15', dl:true,
    approvedCount:2, issuedCount:2, issuedAt:'Jun 15', issuedBy:'Jules R.' },
  { id:'g_meal',  name:'Meal voucher',           cat:'Meal',       desc:'Catering deck',    date:'Weekend',    dateMode:'search', qty:20,
    status:'approved', createdAt:'Jun 14', createdBy:'Jules R.', updatedAt:'Jun 15', dl:true,
    approvedCount:20, issuedCount:14, issuedAt:'Jun 15', issuedBy:'Jules R.' },
  { id:'g_mealx', name:'Meal voucher',           cat:'Meal',       desc:'Catering deck',    date:'Weekend',    dateMode:'search', qty:20,
    status:'pending', createdAt:'Jun 14', createdBy:'Jules R.', updatedAt:'Jun 15', dl:true,
    approvedCount:14, issuedCount:14, issuedAt:'Jun 15', issuedBy:'Jules R.',
    notIssued:[2,4,9,12,15,18], issuerMix:true },
  { id:'g_wtix3mix', name:'Weekend Ticket',      cat:'Ticket',     desc:'General Admission', date:'Weekend',   dateMode:'chips', qty:3,
    status:'pending', createdAt:'Jun 14', createdBy:'Jules R.', updatedAt:'Jun 15', dl:true,
    approvedCount:2, issuedCount:2, issuedAt:'Jun 15', issuedBy:'Jules R.' },
  { id:'g_wtix3app', name:'Weekend Ticket',      cat:'Ticket',     desc:'General Admission', date:'Weekend',   dateMode:'chips', qty:3,
    status:'approved', createdAt:'Jun 14', createdBy:'Jules R.', updatedAt:'Jun 15', dl:true,
    approvedCount:3, issuedCount:2, issuedAt:'Jun 15', issuedBy:'Jules R.' },
];
const groupById = function(id){ return GROUPS.find(function(g){ return g.id===id; }); };

const VARIANT_LABEL = { Ticket:'Ticket type', Parking:'Lot', Wristband:'Area', Credential:'Credential tier', Meal:'Meal type' };
function variantLabel(cat){ return VARIANT_LABEL[cat] || 'Variant'; }

/* status label list (assignedItem.status only) */
function statusLabel(s){ return APPR_LABEL[s] || s; }

/* compact status summary for a group; mixed groups show e.g. "12 approved · 3 pending" */
function statusSummary(g){
  if (g.statusMix){
    return g.statusMix.map(function(m){ return m[1] + ' ' + APPR_LABEL[m[0]].toLowerCase().replace(' review',''); }).join(' · ');
  }
  return null;
}
/* approved-count + mixed detection */
function approvedCount(g){ return g.approvedCount != null ? g.approvedCount : (g.status === 'approved' ? g.qty : 0); }
function isMixed(g){ const ap = approvedCount(g); return g.qty > 1 && ap > 0 && ap < g.qty; }
/* primary status token for a row (mixed groups read "Partly approved") */
function statusPrimaryHTML(g){
  if (isMixed(g)) return dotLabel('partial', 'Partly approved');
  return dotLabel(g.status, statusLabel(g.status));
}
/* secondary line under the status — mixed / issued / assigned */
function groupSub(g){
  if (g.qty > 1){
    const ap = approvedCount(g);
    if (ap > 0 && ap < g.qty) return ap + ' approved · ' + (g.qty - ap) + ' pending';
    if (g.issuedCount && g.issuedCount === g.qty) return g.qty + ' issued';
    return g.qty + ' assigned';
  }
  if (g.issued) return 'Issued ' + g.issued.date + ' by ' + g.issued.who;
  return 'Assigned ' + g.createdAt + ' by ' + g.createdBy;
}
/* header status-summary line for the detail dialog */
function statusSummaryLine(g){
  if (g.qty === 1){
    return statusLabel(g.status) + (g.issued ? ' · Issued ' + g.issued.date + ' by ' + g.issued.who : '');
  }
  const ap = g.approvedCount != null ? g.approvedCount : (g.status === 'approved' ? g.qty : 0);
  const iss = g.issuedCount || 0;
  const statusPart = ap === g.qty ? 'Approved' : ap + ' approved · ' + (g.qty - ap) + ' pending';
  return statusPart + ' · ' + g.qty + ' assigned · ' + iss + ' issued';
}
/* "Status" fact value (grouped): "Approved" or "14 approved · 6 pending review" */
function statusFact(g){
  const ap = g.approvedCount != null ? g.approvedCount : (g.status === 'approved' ? g.qty : 0);
  if (ap === g.qty) return statusLabel('approved');
  return ap + ' approved · ' + (g.qty - ap) + ' pending review';
}
function issuedFact(g){ return (g.issuedCount || 0) + ' of ' + g.qty; }
/* downloadable summary — "Yes" / "all N" / "M of N" / "none" */
function downloadableFact(g){
  if (!g.dl) return null;
  if (g.qty === 1) return 'Yes';
  const ap = g.approvedCount != null ? g.approvedCount : (g.status === 'approved' ? g.qty : 0);
  if (ap === g.qty) return 'all ' + g.qty;
  if (ap === 0) return 'none';
  return ap + ' of ' + g.qty;
}
/* right-side status cell: primary status (or mixed summary) + quiet secondary */
function groupState(g){
  return '<div class="statecell">' + statusPrimaryHTML(g) + '<span class="state-sub">' + groupSub(g) + '</span></div>';
}
/* download action — optional/secondary; only when the item is downloadable */
function downloadAction(g){
  if (!g.dl) return '';
  return g.qty > 1
    ? '<button class="ix-dl wide" title="Download all">' + SVG.download + 'Download all</button>'
    : '<button class="ix-dl" title="Download">' + SVG.download + '</button>';
}
function infoBtn(){ return '<button class="ix-info" title="Details">' + SVG.info + '</button>'; }

/* smart date controls */
function dateChips(opts, sel){
  return '<div class="dchips">' + opts.map(function(o){
    return '<button class="dchip' + (o === sel ? ' on' : '') + '">' + o + '</button>';
  }).join('') + '</div>';
}
function dateFixed(v){ return '<span class="date-fixed">' + SVG.calendar + v + '<span class="ro-tag">only date</span></span>'; }

/* assigned helper: "Jun 14 by Jules R." */
function byLine(o){ return o ? o.date + ' by ' + o.who : '—'; }

/* download availability phrasing (secondary) */
function dlPhrase(g){ return g.dl ? (g.qty > 1 ? g.qty + ' available' : 'Available') : null; }

/* synthesize individual entries for a grouped quantity (presentation only).
   Each entry carries status + (optional) issued {date,who} + downloadable. */
function copiesOf(g){
  const out = [];
  for (let i = 0; i < g.qty; i++){
    let issued, approved;
    if (g.notIssued){ issued = g.notIssued.indexOf(i) === -1; approved = issued; }
    else {
      const approvedCount = g.approvedCount != null ? g.approvedCount : (g.status === 'approved' ? g.qty : 0);
      const issuedCount = g.issuedCount || 0;
      approved = i < approvedCount; issued = i < issuedCount;
    }
    const who = (g.issuerMix && i === 3) ? 'Mara K.' : (g.issuedBy || 'Jules R.');
    out.push({
      status: approved ? 'approved' : 'pending',
      issued: issued ? { date: g.issuedAt || 'Jun 15', who: who } : null,
      dl: g.dl && approved,
    });
  }
  return out;
}

/* smart date control type from a list of valid dates */
function dateControl(dates){
  if (!dates || dates.length === 0) return 'none';
  if (dates.length === 1) return 'fixed';
  if (dates.length <= 5) return 'chips';
  return 'search';
}

window.IR = {
  SVG, CAT_SVG, catIc, ITEMS, GROUPS, groupById, APPR_LABEL, ISSUE_LABEL, ISSUE_COLOR,
  apprChip, istatChip, dateChip, dateText, dateMini, qtyPill, dlBtn, instLabel,
  dotLabel, stateCell, noteInd, moreBtn, dlIcon, dateCombo,
  variantLabel, statusLabel, statusSummary, statusSummaryLine, statusFact, issuedFact, groupSub, groupState, downloadAction, infoBtn, dateChips, dateFixed,
  approvedCount, isMixed, statusPrimaryHTML, downloadableFact,
  byLine, dlPhrase, copiesOf, dateControl,
  detailHeader, detailTabs, detailFooter, detailPane,
  quickFields, relatedSection, recentActivity,
};
