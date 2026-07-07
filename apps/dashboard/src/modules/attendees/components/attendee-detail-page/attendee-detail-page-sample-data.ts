import type { AttendeeDetailData } from "./attendee-detail-view-model";

/**
 * Static sample data for the attendee-detail design page. Values mirror the
 * approved reference (docs/designs/attendees/detail/*) exactly. This is a
 * presentational design replica — no API, no i18n; copy is fixed sample
 * content (German agency / fixed dates) and lives here rather than as
 * translation keys on purpose. Storybook-only — the live route uses the real
 * adapter (`mapAttendeeDetailToViewModel`).
 */
export const ATTENDEE_DETAIL_SAMPLE: AttendeeDetailData = {
  event: { name: "Mainstage Fest 2026", mark: "M" },
  user: { name: "Jonas Marik", initials: "JM" },
  attendee: {
    name: "Lina Brandt",
    displayId: "AT-1248",
    email: "lina@harderagency.de",
    briefingUrl: "http://localhost:3401/b/sample-briefing-key",
    status: "pending",
    statusLabel: "Pending review",
    datesSummaryLabel: "3 dates · 2 show days",
  },
  details: [
    { key: "Type", value: "Mainstage Crew" },
    { key: "Company", value: "Harder Agency" },
    { key: "Role", value: "Stage Manager" },
    { key: "Arrival date", value: "Thu, Mar 13" },
    { key: "Arrival time", value: "07:30 load-in" },
    { key: "Access", value: "Stage · Backstage · Production office" },
    { key: "Dietary", value: "Vegetarian" },
  ],
  detailsOverflow: [
    { key: "Shift", value: "Days 1–3 · 07:00–19:00" },
    { key: "Vehicle plate", value: "B · HA 4471" },
    { key: "Crew shirt", value: "M" },
    { key: "Accommodation", value: "Hotel Anker · Room 412" },
  ],
  // Parent item groups, each with its date allocations. Counts reflect ACTIVE
  // (pending/approved) copies only — the real API has no issued/redeemed status.
  assignedItems: [
    {
      groupKey: "it-vip-credential",
      itemId: "it-vip-credential",
      name: "VIP credential",
      category: "Credential",
      icon: "key",
      color: "#5E6AD2",
      totalCount: 1,
      approvedCount: 0,
      pendingCount: 1,
      status: "pending",
      allocations: [
        {
          allocationKey: "it-vip-credential::no-date",
          eventDateId: null,
          eventDateLabel: null,
          eventDateStartsAt: null,
          eventDateIsShowDay: false,
          count: 1,
          approvedCount: 0,
          pendingCount: 1,
          records: [{ id: "vip-credential-1", status: "PENDING" }],
        },
      ],
    },
    {
      groupKey: "it-parking-pass",
      itemId: "it-parking-pass",
      name: "Parking pass",
      category: "Vehicle",
      icon: "parking",
      color: "#2F80ED",
      totalCount: 2,
      approvedCount: 2,
      pendingCount: 0,
      status: "approved",
      allocations: [
        {
          allocationKey: "it-parking-pass::no-date",
          eventDateId: null,
          eventDateLabel: null,
          eventDateStartsAt: null,
          eventDateIsShowDay: false,
          count: 2,
          approvedCount: 2,
          pendingCount: 0,
          records: [
            { id: "parking-pass-1", status: "APPROVED" },
            { id: "parking-pass-2", status: "APPROVED" },
          ],
        },
      ],
    },
    {
      // Two date allocations → two chips on one parent row.
      groupKey: "it-meal-voucher",
      itemId: "it-meal-voucher",
      name: "Meal voucher",
      category: "F&B",
      icon: "meal",
      color: "#D97706",
      totalCount: 4,
      approvedCount: 3,
      pendingCount: 1,
      status: "pending",
      allocations: [
        {
          allocationKey: "it-meal-voucher::d1",
          eventDateId: "d1",
          eventDateLabel: "Show Day 1",
          eventDateStartsAt: "2026-03-13T18:00:00.000Z",
          eventDateIsShowDay: true,
          count: 2,
          approvedCount: 2,
          pendingCount: 0,
          records: [
            { id: "meal-d1-1", status: "APPROVED" },
            { id: "meal-d1-2", status: "APPROVED" },
          ],
        },
        {
          allocationKey: "it-meal-voucher::d2",
          eventDateId: "d2",
          eventDateLabel: "Show Day 2",
          eventDateStartsAt: "2026-03-14T18:00:00.000Z",
          eventDateIsShowDay: true,
          count: 2,
          approvedCount: 1,
          pendingCount: 1,
          records: [
            { id: "meal-d2-1", status: "APPROVED" },
            { id: "meal-d2-2", status: "PENDING" },
          ],
        },
      ],
    },
    {
      groupKey: "it-backstage-wristband",
      itemId: "it-backstage-wristband",
      name: "Backstage wristband",
      category: "Credential",
      icon: "wristband",
      color: "#5E6AD2",
      totalCount: 1,
      approvedCount: 1,
      pendingCount: 0,
      status: "approved",
      allocations: [
        {
          allocationKey: "it-backstage-wristband::no-date",
          eventDateId: null,
          eventDateLabel: null,
          eventDateStartsAt: null,
          eventDateIsShowDay: false,
          count: 1,
          approvedCount: 1,
          pendingCount: 0,
          records: [{ id: "backstage-wristband-1", status: "APPROVED" }],
        },
      ],
    },
  ],
  // 8 active copies across 4 parent groups (1 + 2 + 4 + 1); 6 approved, 2 pending.
  assignedItemsTotal: 8,
  assignedItemsSummary: { items: 4, total: 8, approved: 6, pending: 2 },
  summary: [
    { key: "Status", value: "Pending review", status: "pending" },
    { key: "List", value: "Guests" },
    { key: "Attending dates", value: "3 of 4" },
    { key: "Show days", value: "2 of 2" },
    { key: "Submitted", value: "Mar 12" },
    { key: "Last updated", value: "Mar 14, 14:32" },
    { key: "Assigned items", value: "4 items · 8 units" },
    { key: "Remarks", value: "1" },
  ],
  related: [
    {
      id: "rel-marcus-brandt",
      attendeeId: "marcus-brandt",
      name: "Marcus Brandt",
      relationType: "plus_one",
      relation: "Plus-one",
      meta: ["Guest", "Pending review"],
    },
    {
      id: "rel-sven-aalto",
      attendeeId: "sven-aalto",
      name: "Sven Aalto",
      relationType: null,
      relation: "Reports to",
      meta: ["Mainstage Crew", "Production"],
    },
  ],
  remarks: [
    {
      id: "remark-1",
      author: "Jonas Marik",
      initials: "JM",
      when: "Mar 13, 10:58",
      role: "Production",
      seed: "jonas-marik",
      body: "Driving in with full lighting kit. Flag North gate so security expects the van on day 1.",
    },
  ],
  // Raw activity rows (the shared `ActivityRowForDisplay` shape) — they render
  // through the same `ActivityRow` / `ActivityTimeline` / `ActivityCompactList`
  // primitives as the Workspace Activity page. Metadata mirrors the backend
  // snapshot the activity formatter reads (item_name / event_date_label /
  // quantity / status for assigned items; summary for attendee rows). Newest
  // first; > 5 entries so the Overview surfaces "View full history".
  history: [
    {
      id: "h-wristband",
      type: "assigned_item.created",
      actorLabel: "Jonas Marik",
      targetType: "assigned_item",
      targetId: "ai-wristband",
      metadata: {
        item_name: "Backstage wristband",
        quantity: 1,
        status: "approved",
      },
      createdAt: "2026-03-14T14:32:00.000Z",
    },
    {
      id: "h-meal-d1",
      type: "assigned_item.approved",
      actorLabel: "Jonas Marik",
      targetType: "assigned_item",
      targetId: "ai-meal-d1",
      metadata: {
        item_name: "Meal voucher",
        event_date_label: "Show Day 1",
        quantity: 1,
      },
      createdAt: "2026-03-13T11:05:00.000Z",
    },
    {
      id: "h-parking",
      type: "assigned_item.approved",
      actorLabel: "Jonas Marik",
      targetType: "assigned_item",
      targetId: "ai-parking",
      metadata: { item_name: "Parking pass", quantity: 2 },
      createdAt: "2026-03-13T11:02:00.000Z",
    },
    {
      id: "h-drink-removed",
      type: "assigned_item.removed",
      actorLabel: "Jonas Marik",
      targetType: "assigned_item",
      targetId: "ai-drink",
      metadata: {
        item_name: "Drink Tokens",
        event_date_label: "Show Day 2",
        quantity: 1,
      },
      createdAt: "2026-03-13T10:40:00.000Z",
    },
    {
      id: "h-vip-declined",
      type: "assigned_item.declined",
      actorLabel: "Jonas Marik",
      targetType: "assigned_item",
      targetId: "ai-vip",
      metadata: { item_name: "VIP credential", quantity: 1 },
      createdAt: "2026-03-12T16:40:00.000Z",
    },
    {
      id: "h-approved",
      type: "attendee.approved",
      summary: "Lina Brandt",
      actorLabel: "Jonas Marik",
      targetType: "attendee",
      targetId: "att-lina",
      metadata: {},
      createdAt: "2026-03-12T09:14:00.000Z",
    },
    {
      id: "h-related",
      type: "attendee.related_added",
      summary: "Marcus Brandt",
      actorLabel: "Jonas Marik",
      targetType: "attendee",
      targetId: "att-lina",
      metadata: {},
      createdAt: "2026-03-12T09:12:00.000Z",
    },
    {
      id: "h-created",
      type: "attendee.created",
      summary: "Lina Brandt",
      actorLabel: "Lina Brandt",
      targetType: "attendee",
      targetId: "att-lina",
      metadata: {},
      createdAt: "2026-03-12T09:08:00.000Z",
    },
  ],
};
