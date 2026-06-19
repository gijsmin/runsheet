/* ============================================================
   Runsheet — attendee detail v2 renderers
   More operational: inline metadata, a review action bar that
   ties the reason to the decisions, and per-item actions.
   Reuses RunsheetRender for Notes + Activity.
   ============================================================ */
(function () {
  var R = window.RunsheetRender;
  function ic(id, size, cls) {
    return '<svg class="' + (cls||'') + '" width="' + (size||14) + '" height="' + (size||14) + '"><use href="#' + id + '"/></svg>';
  }

  // Compact header — metadata as inline text, tags quiet
  function header(a) {
    var meta = [a.type, a.role, a.company].filter(function (x) { return x && x !== '—'; }).join('  ·  ');
    var tags = (a.tags||[]).map(function (t) { return '<span class="tag2">' + t + '</span>'; }).join('');
    return '' +
    '<div class="id2-block">' +
      '<div class="id2-av tone-' + a.tone + '">' + a.initials + '</div>' +
      '<div class="id2-main">' +
        '<div class="id2-line">' +
          '<h1 class="id2-name">' + a.name + '</h1>' +
          R.statusPill(a.statusKind) +
          '<span class="id2-code">' + a.id + '</span>' +
        '</div>' +
        '<div class="id2-meta">' + meta + '</div>' +
        '<div class="id2-foot">' +
          '<span class="id2-contact">' + ic('ic-mail',12,'mut') + a.email + '</span>' +
          '<span class="id2-contact">' + ic('ic-phone',12,'mut') + a.phone + '</span>' +
          (tags ? '<span class="id2-tagsep"></span>' + tags : '') +
        '</div>' +
      '</div>' +
    '</div>';
  }

  // Secondary header actions (the decisions live in the review bar)
  function headerActions() {
    return '<button class="btn" data-act="assign">' + ic('ic-tag',13) + 'Assign item</button>' +
      '<button class="btn-icon" data-act="more" title="More">' + ic('ic-dots',15) + '</button>';
  }

  // Review action bar — reason connected to the decisions
  function reviewBar(a) {
    if (a.statusKind === 'pending') {
      return '<div class="review-bar pending">' +
        '<div class="rb-ic">' + ic('ic-warn',16) + '</div>' +
        '<div class="rb-text">' +
          '<div class="rb-why"><span class="rb-flag">Needs review</span>' + a.reviewWhy + '</div>' +
          '<div class="rb-meta">Submitted by <b>' + a.submittedBy + '</b><span class="sep">·</span>' +
            a.source + '<span class="sep">·</span>Deadline <b>' + a.deadline + '</b></div>' +
        '</div>' +
        '<div class="rb-actions">' +
          '<button class="btn primary" data-act="approve">' + ic('ic-check',13) + 'Approve</button>' +
          '<button class="btn" data-act="changes">' + ic('ic-history',13) + 'Request changes</button>' +
          '<button class="btn danger-outline" data-act="decline">' + ic('ic-x',13) + 'Decline</button>' +
        '</div>' +
      '</div>';
    }
    // approved / issued / checked-in — settled state strip
    return '<div class="review-bar settled">' +
      '<div class="rb-ic ok">' + ic('ic-check',16) + '</div>' +
      '<div class="rb-text">' +
        '<div class="rb-why">' + a.status + '<span class="sep">·</span>last updated <b>' + (a.lastUpdated||'') + '</b></div>' +
      '</div>' +
      '<div class="rb-actions">' +
        '<button class="btn" data-act="issue">' + ic('ic-tag',13) + 'Issue items</button>' +
        '<button class="btn ghost" data-act="changes">Reopen review</button>' +
      '</div>' +
    '</div>';
  }

  // Per-item actions by status
  function itemActions(it) {
    if (it.status === 'pending')  return '<button class="btn sm primary" data-iact="approve">Approve</button><button class="btn sm" data-iact="decline">Decline</button>';
    if (it.status === 'approved') return '<button class="btn sm" data-iact="issue">Issue' + (it.qty>1?' ('+(it.qty-1)+' left)':'') + '</button>';
    if (it.status === 'issued')   return '<button class="btn sm ghost" data-iact="revoke">Revoke</button>';
    return '';
  }

  function itemRow(it) {
    var qty = it.qty > 1 ? '<span class="itm2-q">' + it.qty + '×</span> ' : '';
    return '<div class="itm2-row">' +
      '<div class="itm2-ic cat-' + it.kind + '">' + ic(it.icon,14) + '</div>' +
      '<div class="itm2-main">' +
        '<div class="itm2-name">' + qty + it.name +
          '<span class="itm2-badge ' + it.status + '"><span class="d"></span>' +
          it.status.charAt(0).toUpperCase() + it.status.slice(1) + '</span></div>' +
        '<div class="itm2-meta">' + it.scope + (it.meta ? '<span class="sep">·</span>' + it.meta : '') + '</div>' +
      '</div>' +
      '<div class="itm2-acts">' + itemActions(it) + '</div>' +
    '</div>';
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

  function card(title, bodyHtml, headRight, flush) {
    return '<section class="card">' +
      '<div class="card-h"><span class="card-t">' + title + '</span>' +
        (headRight ? '<span class="grow"></span>' + headRight : '') + '</div>' +
      '<div class="card-b' + (flush ? ' flush' : '') + '">' + bodyHtml + '</div>' +
    '</section>';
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

  function overview(a) {
    var items = a.items.length
      ? '<div class="itm2-list">' + a.items.map(itemRow).join('') + '</div>'
      : '<div class="empty-box">No items assigned yet.</div>';
    var itemsHead = '<button class="card-link" data-act="assign">' + ic('ic-plus',12) + 'Assign</button>';

    var related = a.related && a.related.length
      ? '<div class="rel-list">' + a.related.map(relRow).join('') + '</div>'
      : '<div class="empty-box">No related attendees.</div>';

    var activity = '<div class="ev-list">' + a.activity.slice(0,4).map(function (ev) {
      return '<div class="ev"><span class="ev-dot ' + ev.dot + '"></span><div class="ev-body">' + ev.text + '</div><div class="ev-when">' + ev.when + '</div></div>';
    }).join('') + '</div>' +
      '<button class="card-link foot" data-tab="activity">View full activity' + ic('ic-chev',12) + '</button>';

    return '<div class="ov-grid">' +
      '<div class="ov-main">' +
        card('Assigned items', items, itemsHead, true) +
        card('Details', kfields(a)) +
      '</div>' +
      '<div class="ov-rail">' +
        card('Related attendees', related) +
        card('Recent activity', activity) +
      '</div>' +
    '</div>';
  }

  function items(a) {
    var groups = [['Credentials','credential'],['Vehicle','vehicle'],['F&B','fb']];
    var html = '';
    groups.forEach(function (g) {
      var list = a.items.filter(function (it) { return it.kind === g[1]; });
      if (!list.length) return;
      html += '<div class="itm-group-h">' + g[0] + '<span class="ct">' + list.length + '</span></div>';
      html += '<div class="itm2-list">' + list.map(itemRow).join('') + '</div>';
    });
    if (!html) html = '<div class="empty-box">No items assigned yet.</div>';
    var assignBtn = '<button class="card-link" data-act="assign">' + ic('ic-plus',12) + 'Assign item</button>';
    return card('Assigned items', html, assignBtn, true) +
      '<button class="add-row" data-act="assign">' + ic('ic-plus',13) + 'Assign credential, parking, meal voucher or other…</button>';
  }

  window.RunsheetV2 = {
    header: header,
    headerActions: headerActions,
    reviewBar: reviewBar,
    overview: overview,
    items: items,
    notes: function (a) { return R.notes(a); },
    activity: function (a) { return R.activity(a); }
  };
})();
