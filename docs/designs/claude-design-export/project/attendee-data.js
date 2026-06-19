/* ============================================================
   Runsheet — attendee data
   ORDER = the current filtered list the user navigated from:
   "Guests · Pending review · VIP credential". Prev/Next walk it.
   ============================================================ */
window.LIST_CONTEXT = {
  list: 'Guests',
  crumbs: ['Pending review', 'VIP credential'],
  href: 'Attendees - List v1.html'
};

// Order of the filtered list — Prev/Next navigation walks this.
window.ORDER = ['priya', 'lina', 'hannah', 'sebastian', 'kofi'];

window.ATTENDEES = {
  lina: {
    name: 'Lina Brandt', initials: 'LB', tone: 'amber',
    email: 'lina@harderagency.de', phone: '+49 151 2240 8831',
    id: 'AT-1248', status: 'Pending review', statusKind: 'pending',
    type: 'Mainstage Crew', role: 'Stage Manager', company: 'Harder Agency',
    list: 'Guests',
    tags: ['VIP', 'Repeat crew', 'Driving'],
    reviewWhy: 'VIP credential requested — needs producer approval before issue.',
    source: 'Crew import', submittedBy: 'Sarah Chen', submittedDate: 'Mar 12',
    deadline: 'Mar 22', lastUpdated: 'Mar 14, 14:32',
    fields: {
      arrival: 'Thu, Mar 13', arrivalTime: '07:30 — load-in',
      access: 'Stage · Backstage · Production office',
      plate: 'B · HA 4471', dietary: 'Vegetarian', tshirt: 'M',
      hotel: 'Hotel Anker — Rm 412', shift: 'Days 1–3 · 07:00–19:00'
    },
    items: [
      { kind:'credential', icon:'ic-vip', name:'VIP credential', cat:'Credential',
        scope:'All-access · Days 1–3', qty:1, status:'pending',
        meta:'Requested Mar 12 · awaiting approval' },
      { kind:'vehicle', icon:'ic-car', name:'Parking pass', cat:'Vehicle',
        scope:'North gate · Crew lot', qty:2, status:'approved',
        meta:'Approved by Jonas Marik · 1 of 2 issued' },
      { kind:'fb', icon:'ic-meal', name:'Meal voucher', cat:'F&B',
        scope:'Days 1–3 · Crew catering', qty:3, status:'approved',
        meta:'Approved · 1 of 3 redeemed' },
      { kind:'credential', icon:'ic-wrist', name:'Backstage wristband', cat:'Credential',
        scope:'Backstage zone', qty:1, status:'issued',
        meta:'Issued Mar 14, 14:32 by Jonas Marik' }
    ],
    related: [
      { id:'marcus', initials:'MB', name:'Marcus Brandt', tone:'blue',
        relation:'Plus-one', sub:'Guest · Pending review', statusKind:'pending' },
      { id:'sven', initials:'SV', name:'Sven Aalto', tone:'green',
        relation:'Reports to', sub:'Mainstage Crew · Production Lead', statusKind:'approved' }
    ],
    notes: [
      { author:'Jonas Marik', initials:'JM', tone:'amber', when:'Mar 14, 09:12', pinned:true,
        body:'Arrives Thursday for load-in. Confirm crew lot parking before issuing the VIP credential — north gate only.' },
      { author:'Sarah Chen', initials:'SC', tone:'green', when:'Mar 12, 16:40',
        body:'Returning stage manager from 2025. Same access tier as last year.' }
    ],
    activity: [
      { dot:'green', text:'<b>Backstage wristband</b> issued by <b>Jonas Marik</b>', when:'Mar 14, 14:32' },
      { dot:'gray', text:'Confirmation email sent to lina@harderagency.de', when:'Mar 13, 11:05' },
      { dot:'green', text:'<b>Parking pass</b> approved by <b>Jonas Marik</b>', when:'Mar 13, 11:02' },
      { dot:'gray', text:'<b>Marcus Brandt</b> added as plus-one', when:'Mar 12, 09:14' },
      { dot:'indigo', text:'<b>VIP credential</b> requested', when:'Mar 12, 09:14' },
      { dot:'gray', text:'<b>Sarah Chen</b> imported attendee via crew import', when:'Mar 12, 09:14' }
    ]
  },

  priya: {
    name:'Priya Nair', initials:'PN', tone:'purple',
    email:'priya@northlightav.in', phone:'+91 98200 11223',
    id:'AT-1244', status:'Pending review', statusKind:'pending',
    type:'Mainstage Crew', role:'Lighting Designer', company:'Northlight AV',
    list:'Guests', tags:['VIP', 'Vendor'],
    reviewWhy:'VIP credential requested — vendor crew, needs approval.',
    source:'Vendor portal', submittedBy:'Sarah Chen', submittedDate:'Mar 11',
    deadline:'Mar 22', lastUpdated:'Mar 12, 10:20',
    fields:{ arrival:'Wed, Mar 12', arrivalTime:'14:00', access:'Stage · FOH',
      plate:'—', dietary:'No restrictions', tshirt:'S', hotel:'Hotel Anker — Rm 318', shift:'Days 1–3' },
    items:[
      { kind:'credential', icon:'ic-vip', name:'VIP credential', cat:'Credential', scope:'All-access · Days 1–3', qty:1, status:'pending', meta:'Requested Mar 11' },
      { kind:'fb', icon:'ic-meal', name:'Meal voucher', cat:'F&B', scope:'Days 1–3 · Crew catering', qty:3, status:'pending', meta:'Requested Mar 11' }
    ],
    related:[], notes:[],
    activity:[
      { dot:'indigo', text:'<b>VIP credential</b> requested', when:'Mar 11, 10:20' },
      { dot:'gray', text:'<b>Sarah Chen</b> imported attendee via vendor portal', when:'Mar 11, 10:20' }
    ]
  },

  hannah: {
    name:'Dr. Hannah Aelbrecht', initials:'HA', tone:'green',
    email:'hannah@a-architect.be', phone:'+32 478 55 21 09',
    id:'AT-1251', status:'Pending review', statusKind:'pending',
    type:'Guest', role:'Stage Designer', company:'A-Architect',
    list:'Guests', tags:['VIP', 'Parking'],
    reviewWhy:'VIP credential + parking requested.',
    source:'Public form', submittedBy:'Sarah Chen', submittedDate:'Mar 13',
    deadline:'Mar 22', lastUpdated:'Mar 13, 13:48',
    fields:{ arrival:'Fri, Mar 14', arrivalTime:'11:00', access:'Stage · VIP lounge',
      plate:'1-ABC-234', dietary:'Pescatarian', tshirt:'M', hotel:'Self-arranged', shift:'Day 1' },
    items:[
      { kind:'credential', icon:'ic-vip', name:'VIP credential', cat:'Credential', scope:'All-access · Day 1', qty:1, status:'pending', meta:'Requested Mar 13' },
      { kind:'vehicle', icon:'ic-car', name:'Parking pass', cat:'Vehicle', scope:'North gate', qty:1, status:'pending', meta:'Requested Mar 13' }
    ],
    related:[], notes:[],
    activity:[
      { dot:'indigo', text:'<b>VIP credential</b> requested', when:'Mar 13, 13:48' },
      { dot:'gray', text:'Submitted via public form', when:'Mar 13, 13:48' }
    ]
  },

  sebastian: {
    name:'Sebastián Quiroga', initials:'SQ', tone:'blue',
    email:'sebastian@cuotaclub.ar', phone:'+54 11 4002 9981',
    id:'AT-1255', status:'Pending review', statusKind:'pending',
    type:'Artist Liaison', role:'Tour Manager', company:'Cuota Club',
    list:'Guests', tags:['VIP', 'Group of 3'],
    reviewWhy:'VIP credential requested for a group of 3.',
    source:'Public form', submittedBy:'Sarah Chen', submittedDate:'Mar 13',
    deadline:'Mar 22', lastUpdated:'Mar 13, 09:30',
    fields:{ arrival:'Fri, Mar 14', arrivalTime:'09:00', access:'Backstage · Artist compound',
      plate:'—', dietary:'No restrictions', tshirt:'L', hotel:'Hotel Anker — Rm 506', shift:'Days 1–2' },
    items:[
      { kind:'credential', icon:'ic-vip', name:'VIP credential', cat:'Credential', scope:'All-access · Days 1–2', qty:3, status:'pending', meta:'Requested Mar 13 · group of 3' }
    ],
    related:[], notes:[],
    activity:[
      { dot:'indigo', text:'<b>VIP credential</b> requested (×3)', when:'Mar 13, 09:30' },
      { dot:'gray', text:'Submitted via public form', when:'Mar 13, 09:30' }
    ]
  },

  kofi: {
    name:'Kofi Asante', initials:'KA', tone:'amber',
    email:'kofi@accra.records', phone:'+233 24 118 4420',
    id:'AT-1259', status:'Pending review', statusKind:'pending',
    type:'Press', role:'Photographer', company:'Accra Records',
    list:'Guests', tags:['VIP', 'Media'],
    reviewWhy:'VIP credential requested — press, needs media desk approval.',
    source:'Press accreditation', submittedBy:'Sarah Chen', submittedDate:'Mar 12',
    deadline:'Mar 22', lastUpdated:'Mar 12, 17:10',
    fields:{ arrival:'Sat, Mar 15', arrivalTime:'12:00', access:'Photo pit · Media center',
      plate:'—', dietary:'Halal', tshirt:'M', hotel:'Self-arranged', shift:'Day 2' },
    items:[
      { kind:'credential', icon:'ic-vip', name:'VIP credential', cat:'Credential', scope:'Photo pit · Day 2', qty:1, status:'pending', meta:'Requested Mar 12' },
      { kind:'vehicle', icon:'ic-car', name:'Parking pass', cat:'Vehicle', scope:'Media lot', qty:1, status:'approved', meta:'Approved Mar 13' }
    ],
    related:[], notes:[],
    activity:[
      { dot:'green', text:'<b>Parking pass</b> approved', when:'Mar 13, 08:14' },
      { dot:'indigo', text:'<b>VIP credential</b> requested', when:'Mar 12, 17:10' }
    ]
  },

  marcus: {
    name:'Marcus Brandt', initials:'MB', tone:'blue',
    email:'marcus.b@gmail.com', phone:'—',
    id:'AT-1249', status:'Pending review', statusKind:'pending',
    type:'Guest', role:'—', company:'—',
    list:'Guests', tags:['Plus-one'],
    reviewWhy:'Related to a pending VIP attendee (Lina Brandt).',
    source:'Public form', submittedBy:'Sarah Chen', submittedDate:'Mar 12',
    deadline:'Mar 22', lastUpdated:'Mar 12, 09:14',
    fields:{ arrival:'Fri, Mar 14', arrivalTime:'—', access:'General',
      plate:'—', dietary:'—', tshirt:'L', hotel:'With Lina Brandt', shift:'—' },
    items:[],
    related:[
      { id:'lina', initials:'LB', name:'Lina Brandt', tone:'amber',
        relation:'Plus-one of', sub:'Mainstage Crew · Stage Manager', statusKind:'pending' }
    ],
    notes:[],
    activity:[
      { dot:'gray', text:'Added as <b>plus-one</b> of Lina Brandt', when:'Mar 12, 09:14' }
    ]
  }
};
