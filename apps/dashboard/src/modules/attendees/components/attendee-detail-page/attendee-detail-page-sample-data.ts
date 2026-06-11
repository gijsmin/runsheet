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
    status: "pending",
    statusLabel: "Pending review",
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
  // Grouped rows: one per logical item (item + date). Counts reflect ACTIVE
  // (pending/approved) copies only — the real API has no issued/redeemed status.
  assignedItems: [
    {
      id: "vip-credential",
      itemId: "it-vip-credential",
      eventDateId: null,
      icon: "key",
      color: "#5E6AD2",
      categoryLabel: "Credential",
      name: "VIP credential",
      meta: ["Credential", "All-access", "Days 1–3"],
      status: "pending",
      count: 1,
      approvedCount: 0,
      pendingCount: 1,
      records: [{ id: "vip-credential-1", status: "PENDING" }],
    },
    {
      id: "parking-pass",
      itemId: "it-parking-pass",
      eventDateId: null,
      icon: "parking",
      color: "#2F80ED",
      categoryLabel: "Vehicle",
      quantity: "2×",
      name: "Parking pass",
      meta: ["Vehicle", "North gate", "Crew lot"],
      status: "approved",
      count: 2,
      approvedCount: 2,
      pendingCount: 0,
      records: [
        { id: "parking-pass-1", status: "APPROVED" },
        { id: "parking-pass-2", status: "APPROVED" },
      ],
    },
    {
      id: "meal-voucher",
      itemId: "it-meal-voucher",
      eventDateId: null,
      icon: "meal",
      color: "#D97706",
      categoryLabel: "F&B",
      quantity: "3×",
      name: "Meal voucher",
      meta: ["F&B", "Crew catering", "Days 1–3"],
      detail: "1 pending",
      status: "pending",
      count: 3,
      approvedCount: 2,
      pendingCount: 1,
      records: [
        { id: "meal-voucher-1", status: "APPROVED" },
        { id: "meal-voucher-2", status: "APPROVED" },
        { id: "meal-voucher-3", status: "PENDING" },
      ],
    },
    {
      id: "backstage-wristband",
      itemId: "it-backstage-wristband",
      eventDateId: null,
      icon: "wristband",
      color: "#5E6AD2",
      categoryLabel: "Credential",
      name: "Backstage wristband",
      meta: ["Credential", "Backstage zone"],
      status: "approved",
      count: 1,
      approvedCount: 1,
      pendingCount: 0,
      records: [{ id: "backstage-wristband-1", status: "APPROVED" }],
    },
  ],
  // 7 active copies across 4 groups (1 + 2 + 3 + 1); 5 approved, 2 pending.
  assignedItemsTotal: 7,
  assignedItemsSummary: { total: 7, approved: 5, pending: 2 },
  summary: [
    { key: "Status", value: "Pending review", status: "pending" },
    { key: "List", value: "Guests" },
    { key: "Submitted", value: "Mar 12" },
    { key: "Last updated", value: "Mar 14, 14:32" },
    { key: "Assigned items", value: "7" },
    { key: "Notes", value: "1" },
  ],
  related: [
    {
      id: "marcus-brandt",
      name: "Marcus Brandt",
      relation: "Plus-one",
      meta: ["Guest", "Pending review"],
    },
    {
      id: "sven-aalto",
      name: "Sven Aalto",
      relation: "Reports to",
      meta: ["Mainstage Crew", "Production"],
    },
  ],
  notes: [
    {
      id: "note-1",
      author: "Jonas Marik",
      initials: "JM",
      when: "Mar 13, 10:58",
      body: "Driving in with full lighting kit. Flag North gate so security expects the van on day 1.",
    },
  ],
  history: [
    {
      id: "h-wristband",
      dot: "green",
      segments: [
        { text: "Backstage wristband", strong: true },
        { text: " issued by Jonas Marik" },
      ],
      when: "Mar 14, 14:32",
    },
    {
      id: "h-email",
      dot: "green",
      segments: [
        { text: "Confirmation email sent to " },
        { text: "lina@harderagency.de", strong: true },
      ],
      when: "Mar 13, 11:05",
    },
    {
      id: "h-parking",
      dot: "indigo",
      segments: [
        { text: "Parking pass", strong: true },
        { text: " approved by Jonas Marik" },
      ],
      when: "Mar 13, 11:02",
    },
    {
      id: "h-vip-requested",
      dot: "neutral",
      segments: [
        { text: "VIP credential", strong: true },
        { text: " requested" },
      ],
      when: "Mar 12, 16:40",
    },
    {
      id: "h-plus-one",
      dot: "neutral",
      segments: [
        { text: "Marcus Brandt", strong: true },
        { text: " added as plus-one" },
      ],
      when: "Mar 12, 09:14",
    },
    {
      id: "h-submitted",
      dot: "neutral",
      segments: [{ text: "Submitted for review" }],
      when: "Mar 12, 09:12",
    },
    {
      id: "h-added-list",
      dot: "neutral",
      segments: [
        { text: "Added to " },
        { text: "Guests", strong: true },
        { text: " list" },
      ],
      when: "Mar 12, 09:10",
    },
    {
      id: "h-created",
      dot: "neutral",
      segments: [{ text: "Attendee record created" }],
      when: "Mar 12, 09:08",
    },
  ],
};
