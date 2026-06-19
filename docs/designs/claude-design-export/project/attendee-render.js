/* ============================================================
   Runsheet — attendee detail renderers (shared)
   Builds header + Overview / Items / Notes / Activity tab markup.
   Pure string builders; pages wire tabs + prev/next.
   ============================================================ */
(function () {
  function ic(id, size, cls) {
    return '<svg class="' + (cls||'') + '" width="' + (size||14) + '" height="' + (size||14) + '"><use href="#' + id + '"/></svg>';
  }
  var STATUS = {
    pending:   { label:'Pending review', sym:'st-pending' },
    approved:  { label:'Approved',       sym:'st-approved' },
    issued:    { label:'Issued',         sym:'st-issued' },
    checkedin: { label:'Checked in',     sym:'st-checked' },
    declined:  { label:'Declined',       sym:'st-declined' }
  };
  function statusPill(kind) {
    var s = STATUS[kind] || STATUS.pending;
    return '<span class="status-pill ' + kind + '">' + ic(s.sym, 13) + s.label + '</span>';
  }
  function itemBadge(status) {
    var label = status.charAt(0).toUpperCase() + status.slice(1);
    return '<span class="itm-badge ' + status + '"><span class="d"></span>' + label + '</span>';
  }

  // ---- Header ----
  function renderHeader(a) {
    var tags = (a.tags||[]).map(function (t) {
      return '<span class="id-tag">' + t + '</span>';
    }).join('');
    var chips =
      '<span class="id-chip"><span class="k">Type</span>' + a.type + '</span>' +
      '<span class="id-chip"><span class="k">Company</span>' + a.company + '</span>' +
      '<span class="id-chip"><span class="k">Role</span>' + a.role + '</span>';
    return '' +
    '<div class="id-block">' +
      '<div class="id-av tone-' + a.tone + '">' + a.initials + '</div>' +
      '<div class="id-main">' +
        '<div class="id-line">' +
          '<h1 class="id-name">' + a.name + '</h1>' +
          statusPill(a.statusKind) +
          '<span class="id-code">' + a.id + '</span>' +
        '</div>' +
        '<div class="id-sub">' +
          ic('ic-mail',13,'mut') + a.email +
          '<span class="id-dot">·</span>' + ic('ic-phone',13,'mut') + a.phone +
        '</div>' +
        '<div class="id-chips">' + chips + tags + '</div>' +
      '</div>' +
    '</div>';
  }

  function renderActions(a) {
    return '' +
    '<button class="btn primary" data-act="approve">' + ic('ic-check',13) + 'Approve</button>' +
    '<button class="btn" data-act="changes">' + ic('ic-history',13) + 'Request changes</button>' +
    '<button class="btn danger-outline" data-act="decline">' + ic('ic-x',13) + 'Decline</button>' +
    '<div class="act-sep"></div>' +
    '<button class="btn" data-act="assign">' + ic('ic-tag',13) + 'Assign item</button>' +
    '<button class="btn-icon" data-act="more" title="More">' + ic('ic-dots',15) + '</button>';
  }

  // ---- Cards ----
  function card(title, bodyHtml, headRight, flush) {
    return '<section class="card">' +
      '<div class="card-h"><span class="card-t">' + title + '</span>' +
        (headRight ? '<span class="grow"></span>' + headRight : '') + '</div>' +
      '<div class="card-b' + (flush ? ' flush' : '') + '">' + bodyHtml + '</div>' +
    '</section>';
  }

  function kfields(a) {
    var f = a.fields || {};
    var rows = [
      ['ic-calendar','Arrival', f.arrival],
      ['ic-clock','Arrival time', f.arrivalTime],
      ['ic-checkin','Access', f.access],
      ['ic-activity','Shift', f.shift],
      ['ic-car','Vehicle plate', f.plate],
      ['ic-fork','Dietary', f.dietary],
      ['ic-shirt','Crew shirt', f.tshirt],
      ['ic-bed','Accommodation', f.hotel]
    ];
    return '<div class="kfields">' + rows.map(function (r) {
      var v = r[2] && r[2] !== '—' ? r[2] : '<span class="empty">—</span>';
      return '<div class="kf-k">' + ic(r[0],13,'mut') + r[1] + '</div><div class="kf-v">' + v + '</div>';
    }).join('') + '</div>';
  }

  function itemRow(it) {
    var iconCls = 'cat-' + it.kind;
    var qty = it.qty > 1 ? '<span class="itm-q">' + it.qty + '×</span> ' : '';
    return '<div class="itm-card">' +
      '<div class="itm-ic ' + iconCls + '">' + ic(it.icon,14) + '</div>' +
      '<div class="itm-main">' +
        '<div class="itm-name">' + qty + it.name + '</div>' +
        '<div class="itm-meta"><b>' + it.cat + '</b><span class="sep">·</span>' + it.scope + '</div>' +
        (it.meta ? '<div class="itm-note">' + it.meta + '</div>' : '') +
      '</div>' +
      '<div class="itm-end">' + itemBadge(it.status) + '</div>' +
    '</div>';
  }

  function relRow(r) {
    return '<a class="rel-row" data-go="' + r.id + '">' +
      '<div class="rel-av tone-' + r.tone + '">' + r.initials + '</div>' +
      '<div class="rel-main">' +
        '<div class="rel-name">' + r.name + '</div>' +
        '<div class="rel-meta"><span class="rel-rel">' + r.relation + '</span><span class="rel-sub">' + r.sub + '</span></div>' +
      '</div>' +
      '<span class="rel-stat ' + r.statusKind + '"><span class="d"></span></span>' +
      ic('ic-chev',13,'rel-go') +
    '</a>';
  }

  function actRow(ev) {
    return '<div class="ev"><span class="ev-dot ' + ev.dot + '"></span>' +
      '<div class="ev-body">' + ev.text + '</div>' +
      '<div class="ev-when">' + ev.when + '</div></div>';
  }

  // ---- Tabs ----
  function renderOverview(a) {
    var review = '<div class="review-card">' +
        '<div class="review-ic">' + ic('ic-warn',16) + '</div>' +
        '<div class="review-body">' +
          '<div class="review-why">' + a.reviewWhy + '</div>' +
          '<div class="review-meta">' +
            '<span>Submitted by <b>' + a.submittedBy + '</b></span>' +
            '<span>Source <b>' + a.source + '</b></span>' +
            '<span>Deadline <b>' + a.deadline + '</b></span>' +
          '</div>' +
        '</div>' +
      '</div>';

    var items = a.items.length
      ? '<div class="itm-list">' + a.items.map(itemRow).join('') + '</div>'
      : '<div class="empty-box">No items assigned yet.</div>';
    var itemsHead = '<button class="card-link" data-act="assign">' + ic('ic-plus',12) + 'Assign</button>';

    var related = a.related && a.related.length
      ? '<div class="rel-list">' + a.related.map(relRow).join('') + '</div>'
      : '<div class="empty-box">No related attendees.</div>';

    var activity = '<div class="ev-list">' + a.activity.slice(0,4).map(actRow).join('') + '</div>' +
      '<button class="card-link foot" data-tab="activity">View full activity' + ic('ic-chev',12) + '</button>';

    return '<div class="ov-grid">' +
      '<div class="ov-main">' +
        card('Details', kfields(a)) +
        card('Assigned items', items, itemsHead, true) +
      '</div>' +
      '<div class="ov-rail">' +
        review +
        card('Related attendees', related) +
        card('Recent activity', activity) +
      '</div>' +
    '</div>';
  }

  function renderItems(a) {
    var groups = [
      ['Credential', 'credential'],
      ['Vehicle', 'vehicle'],
      ['F&B', 'fb']
    ];
    var html = '';
    groups.forEach(function (g) {
      var list = a.items.filter(function (it) { return it.kind === g[1]; });
      if (!list.length) return;
      html += '<div class="itm-group-h">' + g[0] + '<span class="ct">' + list.length + '</span></div>';
      html += '<div class="itm-list">' + list.map(itemRow).join('') + '</div>';
    });
    if (!html) html = '<div class="empty-box">No items assigned yet.</div>';
    var assignBtn = '<button class="card-link" data-act="assign">' + ic('ic-plus',12) + 'Assign item</button>';
    return card('Assigned items', html, assignBtn, true) +
      '<button class="add-row" data-act="assign">' + ic('ic-plus',13) + 'Assign credential, parking, meal voucher or other…</button>';
  }

  function renderNotes(a) {
    var composer = '<div class="note-composer">' +
      '<div class="note-av tone-green">JM</div>' +
      '<div class="note-field">' +
        '<div class="note-input" contenteditable="true" data-placeholder="Add an operational note… use @ to mention crew"></div>' +
        '<div class="note-foot"><span class="grow"></span>' +
          '<button class="btn sm ghost">Pin</button>' +
          '<button class="btn sm primary">Add note</button>' +
        '</div>' +
      '</div>' +
    '</div>';
    var notes = (a.notes && a.notes.length)
      ? '<div class="note-list">' + a.notes.map(function (n) {
          return '<div class="note-item">' +
            '<div class="note-meta">' +
              '<span class="note-av sm tone-' + n.tone + '">' + n.initials + '</span>' +
              '<b>' + n.author + '</b><span class="note-when">' + n.when + '</span>' +
              (n.pinned ? '<span class="note-pin">' + ic('ic-pin',11) + 'Pinned</span>' : '') +
              '<span class="grow"></span>' +
              '<button class="icon-btn sm">' + ic('ic-dots',14) + '</button>' +
            '</div>' +
            '<div class="note-body">' + n.body + '</div>' +
          '</div>';
        }).join('') + '</div>'
      : '<div class="empty-box">No notes yet.</div>';
    return composer + notes;
  }

  function renderActivity(a) {
    return '<div class="audit">' + a.activity.map(function (ev) {
      return '<div class="audit-row">' +
        '<span class="audit-dot ' + ev.dot + '"></span>' +
        '<div class="audit-body">' + ev.text + '</div>' +
        '<div class="audit-when">' + ev.when + '</div>' +
      '</div>';
    }).join('') + '</div>';
  }

  window.RunsheetRender = {
    ic: ic,
    statusPill: statusPill,
    header: renderHeader,
    actions: renderActions,
    overview: renderOverview,
    items: renderItems,
    notes: renderNotes,
    activity: renderActivity
  };
})();
