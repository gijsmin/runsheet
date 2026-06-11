import type { IconName } from "./attendee-detail-page-icons";

/**
 * Static sample data for the attendee-detail design page. Values mirror the
 * approved reference (docs/designs/attendees/detail/*) exactly. This is a
 * presentational design replica — no API, no i18n; copy is fixed sample
 * content (German agency / fixed dates) and lives here rather than as
 * translation keys on purpose.
 */

export type LifecycleTone = "pending" | "approved" | "declined" | "issued";

export type DetailField = { key: string; value: string };

export type ItemCategory = "credential" | "vehicle" | "fb";

export type AssignedItem = {
  id: string;
  icon: IconName;
  category: ItemCategory;
  /** Optional leading quantity, e.g. "2×". */
  quantity?: string;
  name: string;
  /** Dot-separated meta segments, e.g. ["Credential", "All-access", "Days 1–3"]. */
  meta: string[];
  /** Optional allocation detail, e.g. "1 of 2 issued". */
  detail?: string;
  status: Extract<LifecycleTone, "pending" | "approved" | "issued">;
};

export type SummaryRow = {
  key: string;
  value: string;
  /** When set, the value renders as a status dot + label. */
  status?: LifecycleTone;
};

export type RelatedAttendee = {
  id: string;
  name: string;
  /** Relationship label (slightly stronger than the rest of the meta line). */
  relation: string;
  /** Remaining meta segments shown after the relation, dot-separated. */
  meta: string[];
};

export type Note = {
  id: string;
  author: string;
  initials: string;
  when: string;
  body: string;
};

export type HistorySegment = { text: string; strong?: boolean };

export type HistoryEntry = {
  id: string;
  dot: "neutral" | "green" | "indigo";
  segments: HistorySegment[];
  when: string;
};

export type AttendeeDetailData = {
  event: { name: string; mark: string };
  user: { name: string; initials: string };
  attendee: {
    name: string;
    displayId: string;
    email: string;
    status: LifecycleTone;
    statusLabel: string;
  };
  /** Always-visible detail fields. */
  details: DetailField[];
  /** Fields revealed by "Show N more fields". */
  detailsOverflow: DetailField[];
  assignedItems: AssignedItem[];
  summary: SummaryRow[];
  related: RelatedAttendee[];
  notes: Note[];
  /** Full history log (History tab). The Overview "Latest history" shows the first 4. */
  history: HistoryEntry[];
};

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
  assignedItems: [
    {
      id: "vip-credential",
      icon: "ic-items",
      category: "credential",
      name: "VIP credential",
      meta: ["Credential", "All-access", "Days 1–3"],
      status: "pending",
    },
    {
      id: "parking-pass",
      icon: "ic-car",
      category: "vehicle",
      quantity: "2×",
      name: "Parking pass",
      meta: ["Vehicle", "North gate", "Crew lot"],
      detail: "1 of 2 issued",
      status: "approved",
    },
    {
      id: "meal-voucher",
      icon: "ic-meal",
      category: "fb",
      quantity: "3×",
      name: "Meal voucher",
      meta: ["F&B", "Crew catering", "Days 1–3"],
      detail: "1 of 3 redeemed",
      status: "approved",
    },
    {
      id: "backstage-wristband",
      icon: "ic-wrist",
      category: "credential",
      name: "Backstage wristband",
      meta: ["Credential", "Backstage zone"],
      status: "issued",
    },
  ],
  summary: [
    { key: "Status", value: "Pending review", status: "pending" },
    { key: "List", value: "Guests" },
    { key: "Submitted", value: "Mar 12" },
    { key: "Last updated", value: "Mar 14, 14:32" },
    { key: "Assigned items", value: "4" },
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
