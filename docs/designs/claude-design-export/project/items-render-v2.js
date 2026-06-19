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
const GROUPS = [
  { id:'g_cred',  name:'VIP credential',         cat:'Credential', variant:'Tier 1 · Backstage A · Riser', date:'Weekend',    qty:1,
    appr:'pending',  issue:'notissued', issuedCount:0, dl:'after', attention:true,
    lc:{ requested:{ date:'Jun 14', who:'Jules R.' } } },
  { id:'g_vwr',   name:'VIP Wristband',          cat:'Wristband',  variant:'VIP Area',                    date:'Sun Jun 21', qty:1,
    appr:'pending',  issue:'notissued', issuedCount:0, dl:'none',  attention:true,
    lc:{ requested:{ date:'Jun 14', who:'D. Park' } } },
  { id:'g_bwr',   name:'Backstage Wristband',    cat:'Wristband',  variant:'Backstage A',                 date:'Sat Jun 20', qty:1,
    appr:'approved', issue:'ready', issuedCount:0, dl:'none',
    lc:{ requested:{ date:'Jun 10', who:'Jules R.' }, approved:{ date:'Jun 11', who:'D. Park' } } },
  { id:'g_park',  name:'Weekend Parking Ticket', cat:'Parking',    variant:'Lot A',                       date:'Weekend',    qty:1,
    appr:'approved', issue:'issued', issuedAt:'Jun 15, 14:32', issuedBy:'Jules R.', issuedCount:1, dl:'yes',
    lc:{ requested:{ date:'Jun 10', who:'Jules R.' }, approved:{ date:'Jun 11', who:'D. Park' }, issued:{ date:'Jun 15, 14:32', who:'Jules R.' } } },
  { id:'g_wtix',  name:'Weekend Ticket',         cat:'Ticket',     variant:'General Admission',           date:'Weekend',    qty:2,
    appr:'approved', issue:'issued', issuedCount:2, dl:'yes',
    lc:{ requested:{ date:'Jun 10', who:'Jules R.' }, approved:{ date:'Jun 11', who:'D. Park' }, issued:{ date:'Jun 15', who:'Jules R.' } },
    copies:[ { issue:'issued', requested:{ date:'Jun 10', who:'Jules R.' }, approved:{ date:'Jun 11', who:'D. Park' }, issued:{ date:'Jun 15', who:'Jules R.' }, dl:'yes' },
             { issue:'issued', requested:{ date:'Jun 10', who:'Jules R.' }, approved:{ date:'Jun 11', who:'D. Park' }, issued:{ date:'Jun 15', who:'Jules R.' }, dl:'yes' } ] },
  { id:'g_meal',  name:'Meal voucher',           cat:'Meal',       variant:'Catering deck',               date:'Weekend',    qty:20,
    appr:'approved', issue:'partial', issuedCount:14, dl:'yes',
    lc:{ requested:{ date:'Jun 10', who:'Jules R.' }, approved:{ date:'Jun 12', who:'D. Park' }, issued:{ date:'Jun 15', who:'Jules R.' } } },
];
const groupById = function(id){ return GROUPS.find(function(g){ return g.id===id; }); };

const VARIANT_LABEL = { Ticket:'Ticket type', Parking:'Lot', Wristband:'Area', Credential:'Credential tier', Meal:'Meal type' };
function variantLabel(cat){ return VARIANT_LABEL[cat] || 'Variant'; }

/* secondary issue summary — quantity aware, plain user language */
function issueSummary(g){
  if (g.qty === 1){
    if (g.issue === 'issued' || g.issue === 'downloaded' || g.issue === 'scanned')
      return 'Issued ' + (g.issuedAt ? g.issuedAt.split(',')[0] : '') + ' by ' + g.issuedBy;
    return ISSUE_LABEL[g.issue];
  }
  if (g.issuedCount === 0)     return 'None issued';
  if (g.issuedCount === g.qty) return g.issuedCount + ' issued';
  return g.issuedCount + ' of ' + g.qty + ' issued';
}
/* right-side status: primary approval dot + quieter issue line */
function groupState(g){
  return '<div class="statecell">' + dotLabel(g.appr, APPR_LABEL[g.appr]) +
    '<span class="state-sub">' + issueSummary(g) + '</span></div>';
}
/* download action — quantity aware; only when actually available now */
function downloadAction(g){
  if (g.dl !== 'yes') return '';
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

/* lifecycle helper: "Jun 14 by Jules R." */
function byLine(o){ return o ? o.date + ' by ' + o.who : '—'; }

/* download availability phrasing for the Lifecycle zone */
function dlPhrase(g){
  if (g.dl === 'yes')   return g.qty > 1 ? g.qty + ' available' : 'Available';
  if (g.dl === 'after') return 'Available after approval';
  return 'Not downloadable';
}

/* synthesize individual copies for any grouped quantity (presentation only) */
function copiesOf(g){
  if (g.copies) return g.copies;
  const out = [];
  for (let i = 0; i < g.qty; i++){
    const isd = i < g.issuedCount;
    out.push({
      issue: isd ? 'issued' : (g.appr === 'approved' ? 'ready' : 'notissued'),
      requested: g.lc && g.lc.requested,
      approved:  g.lc && g.lc.approved,
      issued:    isd ? (g.lc && g.lc.issued) : null,
      dl: isd && g.dl === 'yes' ? 'yes' : 'no',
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
  variantLabel, issueSummary, groupState, downloadAction, infoBtn, dateChips, dateFixed,
  byLine, dlPhrase, copiesOf, dateControl,
  detailHeader, detailTabs, detailFooter, detailPane,
  quickFields, relatedSection, recentActivity,
};
