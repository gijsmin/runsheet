/* attendee-canvas-data.js — sample data + shared HTML string builders */

/* ───── Icons (SVG strings) ───── */
const SVG = {
  open:   '<svg width="13" height="13" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M6.5 1.5H10v3.5M10 1.5L5.5 6M4.5 2.5H2.5v6h6V6.5"/></svg>',
  more:   '<svg width="14" height="14" viewBox="0 0 12 12" fill="currentColor"><circle cx="2.5" cy="6" r="1.1"/><circle cx="6" cy="6" r="1.1"/><circle cx="9.5" cy="6" r="1.1"/></svg>',
  pencil: '<svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9V7.5L7 2.5L8.5 4L3.5 9H2z"/></svg>',
  check:  '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 6.5l2.5 2.5 4.5-5.5"/></svg>',
  x:      '<svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M2 2l7 7M9 2l-7 7"/></svg>',
  warn:   '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M6 1.5L11 10H1L6 1.5z"/><path d="M6 4.8v2.4M6 8.6v.01"/></svg>',
  search: '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="6" cy="6" r="4"/><path d="M9 9l3.5 3.5"/></svg>',
  download:'<svg width="12" height="12" viewBox="0 0 11 11" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 1.5v6M3 5.5l2.5 2.5L8 5.5M2.5 9.5h6"/></svg>',
  nodl:   '<svg width="12" height="12" viewBox="0 0 11 11" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M2 2l7 7"/><path d="M5.5 1.5v3.2M3 5.5l2.5 2.5M2.5 9.5h6"/></svg>',
  plus:   '<svg width="12" height="12" viewBox="0 0 11 11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M5.5 2v7M2 5.5h7"/></svg>',
  chev:   '<svg width="11" height="11" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4l2 2 2-2"/></svg>',
  chevR:  '<svg width="11" height="11" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 3l2 2-2 2"/></svg>',
  back:   '<svg width="16" height="16" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 3l-4 4 4 4"/></svg>',
  issued: '<svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5.8l2.2 2.2L9 3"/></svg>',
  ready:  '<svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="5.5" cy="5.5" r="3.8"/><path d="M5.5 3.6v1.9l1.3 1.3" stroke-linecap="round"/></svg>',
  blocked:'<svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="5.5" cy="5.5" r="3.8"/><path d="M2.8 2.8l5.4 5.4" stroke-linecap="round"/></svg>',
  dot:    '<svg width="9" height="9" viewBox="0 0 9 9" fill="currentColor"><circle cx="4.5" cy="4.5" r="2.2"/></svg>',
  star:   '<svg width="11" height="11" viewBox="0 0 11 11" fill="currentColor"><path d="M5.5 1l1.3 2.7 2.9.4-2.1 2 .5 2.9-2.6-1.4L2.9 9l.5-2.9-2.1-2 2.9-.4z"/></svg>',
  pin:    '<svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 1.5h2l-.4 3 2 1.8v1H3.4v-1l2-1.8z"/><path d="M6 7.3V10.5"/></svg>',
  at:     '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.2"><circle cx="6" cy="6" r="2"/><path d="M8 6v.8c0 .9.6 1.4 1.3 1.4.9 0 1.2-.9 1.2-2.2A4.5 4.5 0 106 10.5"/></svg>',
  tag:    '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M6 1.5H2.5v3.5L8 10.5l3.5-3.5L6 1.5z"/><circle cx="4.2" cy="3.7" r=".6" fill="currentColor"/></svg>',
  lock:   '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="2.5" y="5.5" width="7" height="5" rx="1"/><path d="M4 5.5V4a2 2 0 014 0v1.5"/></svg>',
  link:   '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"><path d="M5 7l2-2M4.2 8.2L3 9.4a1.7 1.7 0 01-2.4-2.4l1.2-1.2M7.8 3.8L9 2.6A1.7 1.7 0 0111.4 5l-1.2 1.2"/></svg>',
  edit2:  '<svg width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 10.5V8.5L8.5 2.5L10.5 4.5L4.5 10.5H2.5z"/></svg>',
  filter: '<svg width="13" height="13" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M1.5 2.5h9l-3.4 4v3.4l-2.2-1.1V6.5L1.5 2.5z"/></svg>',
  voucher:'<svg width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="1.5" y="3" width="10" height="7" rx="1.2"/><path d="M1.5 5.5a1.1 1.1 0 010 2M11.5 5.5a1.1 1.1 0 000 2" /></svg>',
};

/* category glyphs */
const CAT = {
  cred:   '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="2" y="2.5" width="10" height="9" rx="1.5"/><circle cx="5" cy="6" r="1.4"/><path d="M3.4 9.5h3.2M8 5.5h2.5M8 7.5h1.8"/></svg>',
  ticket: '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M2 5V3.7A1 1 0 013 2.7h8a1 1 0 011 1V5a1.4 1.4 0 000 2.9v1.4a1 1 0 01-1 1H3a1 1 0 01-1-1V7.9A1.4 1.4 0 002 5z"/></svg>',
  parking:'<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="2.2" y="2.2" width="9.6" height="9.6" rx="2"/><path d="M5 9.5v-5h2.2c1 0 1.7.7 1.7 1.6S8.2 7.7 7.2 7.7H5"/></svg>',
  band:   '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M3 4.5c0-1 .8-1.8 1.8-1.8h4.4c1 0 1.8.8 1.8 1.8v5c0 1-.8 1.8-1.8 1.8H4.8C3.8 11.3 3 10.5 3 9.5z"/><path d="M3 6.4h8M3 7.6h8"/></svg>',
  meal:   '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M3.5 2v3.5c0 .9.6 1.6 1.5 1.6V12"/><path d="M5 2v3.4"/><path d="M9.5 2v5c-1 0-1.7.5-1.7 1.6V12"/></svg>',
};

const ATTENDEE = {
  name:'Lina Brandt', initials:'LB', category:'Mainstage Crew', role:'Stage Manager',
  company:'Mainstage GmbH', id:'AT-1248', email:'lina.brandt@mainstage.co', phone:'+49 30 555 0188',
  submittedBy:'Jules R.', submittedAt:'Jun 14, 10:24', dietary:'Vegetarian · No nuts', tshirt:'M',
  arrivalDate:'Jun 18', arrivalTime:'09:00', arrivalEntrance:'Ground entrance',
  related:'Marcus Brandt', relationship:'Brother', relatedRole:'Logistics',
};

/* Field definitions for the editable grid */
const FIELDS = [
  { key:'email',    label:'Email',           value:'lina.brandt@mainstage.co', type:'email' },
  { key:'phone',    label:'Phone',           value:'+49 30 555 0188',          type:'tel' },
  { key:'company',  label:'Company',         value:'Mainstage GmbH',           type:'text' },
  { key:'role',     label:'Role',            value:'Stage Manager',            type:'select', options:['Stage Manager','Logistics','Production','Front of House'] },
  { key:'dietary',  label:'Dietary',         value:'Vegetarian · No nuts',     type:'text' },
  { key:'tshirt',   label:'T-shirt',         value:'M',                        type:'select', options:['XS','S','M','L','XL','XXL'] },
  { key:'adate',    label:'Arrival date',    value:'Jun 18',                   type:'date' },
  { key:'atime',    label:'Arrival time',    value:'09:00',                    type:'time' },
  { key:'aentr',    label:'Arrival entrance',value:'Ground entrance',          type:'select', options:['Ground entrance','North gate','Artist gate','Loading dock'] },
  { key:'subby',    label:'Submitted by',    value:'Jules R.',                 type:'readonly' },
  { key:'subat',    label:'Submitted at',    value:'Jun 14, 10:24',            type:'readonly' },
  { key:'related',  label:'Related attendee',value:'Marcus Brandt',            type:'text' },
];

/* Assigned item instances */
const ITEMS = [
  { id:'i1', name:'VIP credential',        cat:'cred',    access:'Tier 1 · Backstage A · Riser', date:'Weekend',  appr:'pending',  fulf:'notissued', dl:false, attn:true,
    note:'Requires stage manager approval', detail:{ 'Instance ID':'CRD-7741', 'Barcode':'—', 'Template':'TPL-VIP-01' } },
  { id:'i2', name:'Weekend Parking Ticket', cat:'parking', access:'Lot A',                       date:'Weekend',  appr:'approved', fulf:'issued',   dl:true,
    detail:{ 'Instance ID':'PRK-2210', 'Barcode':'8842 0091 5523', 'Issued at':'Jun 15, 14:32', 'Issued by':'Jules R.' } },
  { id:'i3', name:'Backstage Wristband',    cat:'band',    access:'Backstage A',                  date:'Saturday', appr:'approved', fulf:'ready',    dl:false,
    detail:{ 'Instance ID':'BND-4417', 'Barcode':'pending print', 'Template':'TPL-BND-BS' } },
  { id:'i4', name:'VIP Wristband',          cat:'band',    access:'VIP Area',                     date:'Sunday',   appr:'pending',  fulf:'blocked',  dl:false, attn:true,
    note:'Blocked until approval', detail:{ 'Instance ID':'BND-4418', 'Barcode':'—', 'Template':'TPL-BND-VIP' } },
  { id:'i5', name:'Weekend Ticket',         cat:'ticket',  access:'General Admission',            date:'Weekend',  appr:'approved', fulf:'issued',   dl:true, inst:'1 of 2',
    detail:{ 'Instance ID':'TKT-9001', 'Barcode':'7711 0042 1180', 'Issued at':'Jun 15, 13:04' } },
  { id:'i6', name:'Weekend Ticket',         cat:'ticket',  access:'General Admission',            date:'Weekend',  appr:'approved', fulf:'issued',   dl:true, inst:'2 of 2',
    detail:{ 'Instance ID':'TKT-9002', 'Barcode':'7711 0042 1181', 'Issued at':'Jun 15, 13:04' } },
];

/* Assign-item catalog */
const CATALOG = {
  recent: ['Weekend Ticket','VIP credential','Weekend Parking Ticket'],
  groups: [
    { cat:'Credentials', icon:'cred', items:[
      {n:'VIP credential', d:'Tier 1 · backstage access', dateReq:true, dl:true},
      {n:'Artist credential', d:'Stage + green room', dateReq:true, dl:true},
      {n:'Crew credential', d:'Operational areas', dateReq:false, dl:true},
      {n:'Press credential', d:'Media zones · photo pit', dateReq:true, dl:true},
      {n:'Sponsor credential', d:'Hospitality + expo', dateReq:false, dl:true},
    ]},
    { cat:'Tickets', icon:'ticket', items:[
      {n:'Weekend Ticket', d:'General admission · all days', dateReq:false, dl:true},
      {n:'Saturday Ticket', d:'General admission · Sat', dateReq:true, dl:true},
      {n:'Sunday Ticket', d:'General admission · Sun', dateReq:true, dl:true},
      {n:'Day Guest Ticket', d:'Single-day guest', dateReq:true, dl:true},
      {n:'Staff Guest Ticket', d:'Comp guest of staff', dateReq:true, dl:false},
    ]},
    { cat:'Parking', icon:'parking', items:[
      {n:'Weekend Parking Ticket', d:'Lot A · all days', dateReq:false, dl:true},
      {n:'Saturday Parking', d:'Lot A · Sat', dateReq:true, dl:true},
      {n:'Sunday Parking', d:'Lot A · Sun', dateReq:true, dl:true},
      {n:'Production Lot Pass', d:'Restricted prod lot', dateReq:false, dl:false},
      {n:'Accessible Parking', d:'Blue-badge bays', dateReq:false, dl:true},
    ]},
    { cat:'Wristbands', icon:'band', items:[
      {n:'Backstage Wristband', d:'Backstage A', dateReq:true, dl:false},
      {n:'VIP Wristband', d:'VIP area', dateReq:true, dl:false},
      {n:'Artist Wristband', d:'Stage + dressing', dateReq:true, dl:false},
      {n:'Crew Wristband', d:'Operational areas', dateReq:false, dl:false},
      {n:'Photo Pit Wristband', d:'Front-of-stage pit', dateReq:true, dl:false},
    ]},
    { cat:'Meals · Vouchers', icon:'meal', items:[
      {n:'Meal voucher', d:'Catering deck · per day', dateReq:true, dl:true},
      {n:'Catering deck voucher', d:'Hospitality dining', dateReq:false, dl:true},
      {n:'Drink voucher', d:'Bar redemption', dateReq:false, dl:true},
      {n:'Hospitality voucher', d:'Sponsor lounge', dateReq:false, dl:true},
    ]},
  ],
};

const NOTES = [
  { who:'Jules R.', init:'JR', av:'#E5D3F0', avfg:'#7A3CA0', when:'Jun 14, 10:31',
    body:'Lina requested backstage access for Saturday and Sunday. Verify with production lead before issuing the VIP wristband.',
    tags:['Access request','Pending review'], linked:'VIP Wristband · Sunday' },
  { who:'Mara K.', init:'MK', av:'#D9E4D2', avfg:'#3F6B2C', when:'Jun 15, 09:12',
    body:'Parking approved for Lot A. Send the downloadable ticket after final review.',
    tags:['Parking'], staff:true },
  { who:'System', init:'SY', av:'#E2E2E6', avfg:'#6A6A6A', when:'Jun 15, 13:04', system:true,
    body:'Weekend Ticket quantity changed from 1 to 2. One new item instance was created.',
    tags:['Item update'] },
];

const ACTIVITY = [
  { day:'Jun 15, 2026', events:[
    { t:'14:32', who:'Jules R.', kind:'item',     dot:'green',  txt:'issued <b>Weekend Parking Ticket</b>' },
    { t:'14:30', who:'Jules R.', kind:'approval',  dot:'green',  txt:'approved <b>Weekend Parking Ticket</b>' },
    { t:'13:04', who:'Jules R.', kind:'item',     dot:'indigo', txt:'added <b>2 Weekend Ticket</b> instances' },
    { t:'11:20', who:'Mara K.',  kind:'approval',  dot:'amber',  txt:'changed <b>VIP Wristband · Sunday</b> from Approved to Pending review' },
  ]},
  { day:'Jun 14, 2026', events:[
    { t:'10:24', who:'Lina Brandt', kind:'system', dot:'indigo', txt:'submitted access request' },
    { t:'10:22', who:'System',      kind:'system', dot:'',       txt:'created attendee <b>AT-1248</b>' },
  ]},
];

/* ───── Shared HTML builders ───── */
function headerHTML(activeTab, opts){
  opts = opts || {};
  const tabs = ['Overview','Items','Notes','Activity'];
  const counts = { Items:'6', Notes:'3' };
  return `
  <div class="ph">
    <div class="ph-av">LB</div>
    <div class="ph-main">
      <div class="ph-name">Lina Brandt</div>
      <div class="ph-sub">Mainstage Crew · Stage Manager · AT-1248</div>
      <div class="ph-chips">
        <span class="chip amber"><span class="cd"></span>Pending review</span>
        <span class="chip indigo">${SVG.star} VIP</span>
        <span class="chip">Parking</span>
        <span class="chip">Meal</span>
        <span class="chip ghost">${SVG.link} Related · Marcus B.</span>
      </div>
    </div>
    <div class="ph-acts">
      <button class="iconbtn bd" title="Open / external">${SVG.open}</button>
      <button class="iconbtn bd" title="More">${SVG.more}</button>
    </div>
  </div>
  <div class="tabs">
    ${tabs.map(t=>`<button class="tab ${t===activeTab?'active':''}">${t}${counts[t]?`<span class="ct">${counts[t]}</span>`:''}</button>`).join('')}
  </div>`;
}

function fieldsHTML(opts){
  opts = opts || {};
  const single = opts.single;
  return `<div class="fields ${single?'one':''}">
    ${FIELDS.map(f=>{
      const ro = f.type==='readonly';
      return `<div class="field" data-key="${f.key}" data-type="${f.type}" data-orig="${f.value}" ${ro?'data-readonly="1"':''} ${ro?'':'tabindex="0"'}>
        <div class="lbl">${f.label}${ro?'':`<span class="pencil">${SVG.pencil}</span>`}</div>
        <div class="val">${f.value}</div>
      </div>`;
    }).join('')}
  </div>`;
}

/* approval + fulfillment chip builders */
function apprChip(s){
  const map={pending:['pending','Pending review'],approved:['approved','Approved'],declined:['declined','Declined']};
  const [c,l]=map[s]; return `<span class="appr ${c}"><span class="cd"></span>${l}</span>`;
}
function fulfChip(s){
  const map={
    notissued:['notissued','',  'Not issued'],
    ready:    ['ready', SVG.ready, 'Ready to issue'],
    issued:   ['issued',SVG.issued,'Issued'],
    downloaded:['downloaded',SVG.issued,'Downloaded'],
    blocked:  ['blocked',SVG.blocked,'Blocked'],
  };
  const [c,ic,l]=map[s]; return `<span class="fulf ${c}">${ic||''}${l}</span>`;
}
function dateChip(d){ return `<span class="chip">${d}</span>`; }

/* compact assigned item row */
function arow(it, opts){
  opts = opts || {};
  const dl = it.dl
    ? `<button class="dlbtn" title="Download">${SVG.download}</button>`
    : `<button class="dlbtn" disabled title="Not downloadable">${SVG.nodl}</button>`;
  return `<div class="arow ${it.attn?'attn':''}" data-item="${it.id}">
    <div class="acat ${it.cat}">${CAT[it.cat]}</div>
    <div class="amain">
      <div class="aname">${it.name}${it.inst?`<span class="amini">· ${it.inst}</span>`:''}</div>
      <div class="ameta">
        <span class="amini">${it.access}</span>
        ${dateChip(it.date)}
        ${apprChip(it.appr)}
        ${fulfChip(it.fulf)}
      </div>
    </div>
    <div class="aend">${dl}<button class="moreb" title="More">${SVG.more}</button></div>
  </div>`;
}
