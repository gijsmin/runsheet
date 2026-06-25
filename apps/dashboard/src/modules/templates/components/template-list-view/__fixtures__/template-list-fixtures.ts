import type {
  TemplateFilter,
  TemplateListRow,
  TemplateTypeFilter,
} from "../../types";

const NOW = Date.now();
const HOUR = 3_600_000;
const DAY = 86_400_000;
const isoAgo = (ms: number): string => new Date(NOW - ms).toISOString();

/** A connected, active row (named connection — fixtures-only, see UsedByDescriptor). */
export const TEMPLATE_CONNECTED_FIXTURE_ROW: TemplateListRow = {
  id: "tpl-1",
  name: "Attendee confirmation email",
  description: "Sent when an attendee is approved.",
  type: "ATTENDEE_EMAIL",
  status: "ACTIVE",
  usedBy: { kind: "named", label: "Default attendee flow" },
  updatedAt: isoAgo(2 * HOUR),
};

/** An unconnected, active row ("Not connected"). */
export const TEMPLATE_UNCONNECTED_FIXTURE_ROW: TemplateListRow = {
  id: "tpl-3",
  name: "Crew access briefing",
  description: "Load-in, parking and gate procedure.",
  type: "BRIEFING_PAGE",
  status: "ACTIVE",
  usedBy: { kind: "none" },
  updatedAt: isoAgo(2 * DAY),
};

/**
 * The five templates from the design. Per the no-Draft decision every row is
 * Active; two carry named connections that only fixtures can express (live data
 * resolves to a count or "Not connected"). Dates are relative to load time so
 * the "Last edited" column reads Today / Yesterday / N days ago / Last week.
 */
export const TEMPLATE_LIST_FIXTURE_ROWS: readonly TemplateListRow[] = [
  TEMPLATE_CONNECTED_FIXTURE_ROW,
  {
    id: "tpl-2",
    name: "Artist briefing page",
    description: "Stage times, access map and contacts.",
    type: "BRIEFING_PAGE",
    status: "ACTIVE",
    usedBy: { kind: "named", label: "Artists guestlist" },
    updatedAt: isoAgo(DAY + 2 * HOUR),
  },
  TEMPLATE_UNCONNECTED_FIXTURE_ROW,
  {
    id: "tpl-4",
    name: "Order confirmation email",
    description: "Receipt and pickup details for orders.",
    type: "ORDER_EMAIL",
    status: "ACTIVE",
    usedBy: { kind: "none" },
    updatedAt: isoAgo(5 * DAY),
  },
  {
    id: "tpl-5",
    name: "Order pickup page",
    description: "Where and when to collect ordered items.",
    type: "ORDER_PAGE",
    status: "ACTIVE",
    usedBy: { kind: "none" },
    updatedAt: isoAgo(9 * DAY),
  },
];

/** An archived row to exercise the Archived tab + Restore action. */
export const TEMPLATE_ARCHIVED_FIXTURE_ROW: TemplateListRow = {
  id: "tpl-6",
  name: "Old welcome email",
  description: "Superseded by the confirmation email.",
  type: "ATTENDEE_EMAIL",
  status: "ARCHIVED",
  usedBy: { kind: "none" },
  updatedAt: isoAgo(40 * DAY),
};

/** Full-list facet counts matching the fixture rows (all Active, no archived). */
export const TEMPLATE_STATUS_COUNTS: Record<TemplateFilter, number> = {
  active: 5,
  archived: 0,
};

export const TEMPLATE_TYPE_COUNTS: Record<TemplateTypeFilter, number> = {
  all: 5,
  ATTENDEE_EMAIL: 1,
  ORDER_EMAIL: 1,
  BRIEFING_PAGE: 2,
  ORDER_PAGE: 1,
};
