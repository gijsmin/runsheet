import { SidebarProvider } from "@runsheet/ui/components/ui/sidebar";
import { cn } from "@runsheet/ui/lib/utils";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";
import type { EventDateOption } from "@/modules/attendees/lib/assigned-items-types";
import {
  type AssignedItemAllocation,
  type AssignedItemGroup,
  summarizeAttendeeDetailItems,
} from "@/modules/attendees/lib/attendee-detail-items";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";
import {
  AttendeeDetailPage,
  type AttendeeDetailPageProps,
} from "./attendee-detail-page";
import { ATTENDEE_DETAIL_SAMPLE } from "./attendee-detail-page-sample-data";

/** Sample with no items / remarks / related — exercises the empty-state cards. */
const EMPTY_SECTIONS_SAMPLE: typeof ATTENDEE_DETAIL_SAMPLE = {
  ...ATTENDEE_DETAIL_SAMPLE,
  assignedItems: [],
  remarks: [],
  related: [],
};

const EMPTY_HISTORY_SAMPLE: typeof ATTENDEE_DETAIL_SAMPLE = {
  ...ATTENDEE_DETAIL_SAMPLE,
  history: [],
};

/**
 * Checked-in attendee: the server-derived lifecycle drives the header badge
 * ("Checked in", info tone) and the read-only Check-in summary row (shown with
 * `checkin.view`) carries the time + actor. No check-in action UI here — check-in
 * is performed on a future dedicated page (spec 0035).
 */
const CHECKED_IN_SAMPLE: typeof ATTENDEE_DETAIL_SAMPLE = {
  ...ATTENDEE_DETAIL_SAMPLE,
  attendee: {
    ...ATTENDEE_DETAIL_SAMPLE.attendee,
    status: "checked-in",
    statusLabel: "Checked in",
  },
  summary: ATTENDEE_DETAIL_SAMPLE.summary.flatMap((row) =>
    row.key === "Status"
      ? [
          { key: "Status", value: "Checked in", status: "checked-in" as const },
          { key: "Check-in", value: "Mar 14, 09:12 · Mara Klein" },
        ]
      : [row],
  ),
};

const buildLongAssignedItem = (index: number): AssignedItemGroup => {
  const template =
    ATTENDEE_DETAIL_SAMPLE.assignedItems[
      index % ATTENDEE_DETAIL_SAMPLE.assignedItems.length
    ];
  if (!template) {
    throw new Error("Attendee detail story fixture requires assigned items");
  }
  return {
    ...template,
    groupKey: `${template.groupKey}-${index}`,
    itemId: `${template.itemId}-${index}`,
    name: `${template.name} ${index + 1}`,
  };
};

const LONG_ASSIGNED_ITEMS = Array.from({ length: 36 }, (_, index) =>
  buildLongAssignedItem(index),
);
const LONG_ASSIGNED_ITEMS_SUMMARY =
  summarizeAttendeeDetailItems(LONG_ASSIGNED_ITEMS);
const LONG_ASSIGNED_ITEMS_SAMPLE: typeof ATTENDEE_DETAIL_SAMPLE = {
  ...ATTENDEE_DETAIL_SAMPLE,
  assignedItems: LONG_ASSIGNED_ITEMS,
  assignedItemsTotal: LONG_ASSIGNED_ITEMS_SUMMARY.total,
  assignedItemsSummary: LONG_ASSIGNED_ITEMS_SUMMARY,
  summary: ATTENDEE_DETAIL_SAMPLE.summary.map((row) =>
    row.key === "Assigned items"
      ? {
          ...row,
          value: `${LONG_ASSIGNED_ITEMS_SUMMARY.items} items · ${LONG_ASSIGNED_ITEMS_SUMMARY.total} units`,
        }
      : row,
  ),
};

/**
 * Builds one date allocation with N approved + M pending synthetic copies. The
 * first `issued` approved copies carry an `issuedAt` (0035) so the cell shows
 * issued state + the Mark-not-issued affordance.
 */
const buildAllocation = (over: {
  itemId: string;
  eventDateId: string | null;
  label: string | null;
  approved: number;
  pending?: number;
  issued?: number;
  startsAt?: string | null;
  isShowDay?: boolean;
}): AssignedItemAllocation => {
  const pending = over.pending ?? 0;
  const issued = Math.min(over.issued ?? 0, over.approved);
  const slug = over.eventDateId ?? "nd";
  const records = [
    ...Array.from({ length: over.approved }, (_, i) => ({
      id: `${over.itemId}-${slug}-a${i}`,
      status: "APPROVED" as const,
      issuedAt: i < issued ? "2026-06-20T10:00:00.000Z" : null,
    })),
    ...Array.from({ length: pending }, (_, i) => ({
      id: `${over.itemId}-${slug}-p${i}`,
      status: "PENDING" as const,
    })),
  ];
  return {
    allocationKey: `${over.itemId}::${over.eventDateId ?? "no-date"}`,
    eventDateId: over.eventDateId,
    eventDateLabel: over.label,
    eventDateStartsAt: over.startsAt ?? null,
    eventDateIsShowDay: over.isShowDay ?? false,
    count: records.length,
    approvedCount: over.approved,
    pendingCount: pending,
    issuedCount: issued,
    issuableCount: over.approved - issued,
    records,
  };
};

/** Builds one parent group from its date allocations (summing the counts). */
const buildGroup = (over: {
  itemId: string;
  name: string;
  category: string;
  icon: string;
  color: string;
  allocations: AssignedItemAllocation[];
}): AssignedItemGroup => {
  const approvedCount = over.allocations.reduce(
    (s, a) => s + a.approvedCount,
    0,
  );
  const pendingCount = over.allocations.reduce((s, a) => s + a.pendingCount, 0);
  const issuedCount = over.allocations.reduce(
    (s, a) => s + (a.issuedCount ?? 0),
    0,
  );
  const issuableCount = over.allocations.reduce(
    (s, a) => s + (a.issuableCount ?? 0),
    0,
  );
  return {
    groupKey: over.itemId,
    itemId: over.itemId,
    name: over.name,
    category: over.category,
    icon: over.icon,
    color: over.color,
    totalCount: approvedCount + pendingCount,
    approvedCount,
    pendingCount,
    issuedCount,
    issuableCount,
    status: pendingCount > 0 ? "pending" : "approved",
    allocations: over.allocations,
  };
};

/**
 * Items-tab matrix props derived from a sample's allocations: the event-date
 * columns (the attendee's attended dates) + their ids. Rows come from the
 * assigned items themselves (the panel synthesizes them), so a story only needs
 * to declare which dates are columns.
 */
const matrixArgs = (groups: readonly AssignedItemGroup[]) => {
  const byId = new Map<string, EventDateOption>();
  for (const group of groups)
    for (const alloc of group.allocations)
      if (alloc.eventDateId && !byId.has(alloc.eventDateId))
        byId.set(alloc.eventDateId, {
          id: alloc.eventDateId,
          label: alloc.eventDateLabel ?? alloc.eventDateId,
          weekday: null,
          dayLabel: alloc.eventDateLabel,
          isShowDay: alloc.eventDateIsShowDay,
        });
  return {
    eventDateOptions: [...byId.values()],
    eventDateIds: [...byId.keys()],
  };
};

// GST-91: Drink Tokens collapses to ONE parent row with two date chips
// ([11× Show Day 1] [10× Show Day 2]); 7 parent groups exceed the overview cap.
const MANY_ITEMS: AssignedItemGroup[] = [
  buildGroup({
    itemId: "drink",
    name: "Drink Tokens",
    category: "VOUCHER",
    icon: "ticket",
    color: "#F59E0B",
    allocations: [
      buildAllocation({
        itemId: "drink",
        eventDateId: "d1",
        label: "Show Day 1",
        approved: 11,
      }),
      buildAllocation({
        itemId: "drink",
        eventDateId: "d2",
        label: "Show Day 2",
        approved: 10,
      }),
    ],
  }),
  buildGroup({
    itemId: "meal",
    name: "Meal Voucher",
    category: "VOUCHER",
    icon: "meal",
    color: "#D97706",
    allocations: [
      buildAllocation({
        itemId: "meal",
        eventDateId: "d1",
        label: "Show Day 1",
        approved: 2,
        pending: 1,
      }),
      buildAllocation({
        itemId: "meal",
        eventDateId: "d2",
        label: "Show Day 2",
        approved: 3,
      }),
    ],
  }),
  buildGroup({
    itemId: "vip",
    name: "VIP Wristband",
    category: "ACCESS",
    icon: "wristband",
    color: "#7C3AED",
    allocations: [
      buildAllocation({
        itemId: "vip",
        eventDateId: "d1",
        label: "Show Day 1",
        approved: 1,
      }),
    ],
  }),
  buildGroup({
    itemId: "parking",
    name: "Parking pass",
    category: "LOGISTICS",
    icon: "parking",
    color: "#2F80ED",
    allocations: [
      buildAllocation({
        itemId: "parking",
        eventDateId: null,
        label: null,
        approved: 2,
      }),
    ],
  }),
  buildGroup({
    itemId: "shirt",
    name: "Crew Shirt",
    category: "MERCH",
    icon: "shirt",
    color: "#10B981",
    allocations: [
      buildAllocation({
        itemId: "shirt",
        eventDateId: null,
        label: null,
        approved: 1,
      }),
    ],
  }),
  buildGroup({
    itemId: "locker",
    name: "Locker key",
    category: "EQUIPMENT",
    icon: "key",
    color: "#5E6AD2",
    allocations: [
      buildAllocation({
        itemId: "locker",
        eventDateId: null,
        label: null,
        approved: 1,
      }),
    ],
  }),
  buildGroup({
    itemId: "radio",
    name: "Radio",
    category: "EQUIPMENT",
    icon: "radio",
    color: "#0EA5E9",
    allocations: [
      buildAllocation({
        itemId: "radio",
        eventDateId: null,
        label: null,
        approved: 1,
      }),
    ],
  }),
];
const MANY_ITEMS_SUMMARY = summarizeAttendeeDetailItems(MANY_ITEMS);
const MANY_ITEMS_SAMPLE: typeof ATTENDEE_DETAIL_SAMPLE = {
  ...ATTENDEE_DETAIL_SAMPLE,
  attendee: {
    ...ATTENDEE_DETAIL_SAMPLE.attendee,
    name: "Arie Kanarie",
    displayId: "GST-91",
    email: "ariekanarie@gmail.com",
    status: "approved",
    statusLabel: "Approved",
  },
  assignedItems: MANY_ITEMS,
  assignedItemsTotal: MANY_ITEMS_SUMMARY.total,
  assignedItemsSummary: MANY_ITEMS_SUMMARY,
  summary: ATTENDEE_DETAIL_SAMPLE.summary.map((row) =>
    row.key === "Assigned items"
      ? {
          ...row,
          value: `${MANY_ITEMS_SUMMARY.items} items · ${MANY_ITEMS_SUMMARY.total} units`,
        }
      : row,
  ),
};

// 0035 issuing: a VIP cell with approved-but-unissued copies (→ Issue) and a
// Drink Tokens cell fully issued (→ Issued breakdown + Mark-not-issued).
const ISSUING_ITEMS: AssignedItemGroup[] = [
  buildGroup({
    itemId: "vip",
    name: "VIP Wristband",
    category: "ACCESS",
    icon: "wristband",
    color: "#7C3AED",
    allocations: [
      buildAllocation({
        itemId: "vip",
        eventDateId: "d1",
        label: "Show Day 1",
        approved: 3,
        issued: 1,
        startsAt: "2026-06-20T08:00:00.000Z",
        isShowDay: true,
      }),
    ],
  }),
  buildGroup({
    itemId: "drink",
    name: "Drink Tokens",
    category: "VOUCHER",
    icon: "ticket",
    color: "#F59E0B",
    allocations: [
      buildAllocation({
        itemId: "drink",
        eventDateId: "d1",
        label: "Show Day 1",
        approved: 3,
        issued: 3,
        startsAt: "2026-06-20T08:00:00.000Z",
        isShowDay: true,
      }),
    ],
  }),
];
const ISSUING_SUMMARY = summarizeAttendeeDetailItems(ISSUING_ITEMS);
const ISSUING_SAMPLE: typeof ATTENDEE_DETAIL_SAMPLE = {
  ...ATTENDEE_DETAIL_SAMPLE,
  attendee: {
    ...ATTENDEE_DETAIL_SAMPLE.attendee,
    status: "approved",
    statusLabel: "Approved",
  },
  assignedItems: ISSUING_ITEMS,
  assignedItemsTotal: ISSUING_SUMMARY.total,
  assignedItemsSummary: ISSUING_SUMMARY,
  summary: ATTENDEE_DETAIL_SAMPLE.summary.map((row) =>
    row.key === "Assigned items"
      ? {
          ...row,
          value: `${ISSUING_SUMMARY.items} items · ${ISSUING_SUMMARY.total} units`,
        }
      : row,
  ),
};

// Mirrors the target design: show-day groups (brand dot) + non-show build-up
// groups (neutral dot) + a trailing General group, and one item (Day Crew Pass)
// spread across four build-up days to exercise dense date grouping.
const buildUpPassAllocation = (day: number): AssignedItemAllocation =>
  buildAllocation({
    itemId: "crew-pass",
    eventDateId: `bu${day}`,
    label: `Build-up Day ${day}`,
    startsAt: `2026-06-${14 + day}T08:00:00.000Z`,
    isShowDay: false,
    approved: 0,
    pending: 1,
  });

const OVERVIEW_GROUPED_ITEMS: AssignedItemGroup[] = [
  buildGroup({
    itemId: "crew-pass",
    name: "Day Crew Pass",
    category: "ACCESS",
    icon: "key",
    color: "#5E6AD2",
    allocations: [
      buildUpPassAllocation(1),
      buildUpPassAllocation(2),
      buildUpPassAllocation(4),
      buildUpPassAllocation(5),
    ],
  }),
  buildGroup({
    itemId: "press",
    name: "Press Accreditation",
    category: "ACCESS",
    icon: "lock",
    color: "#5E6AD2",
    allocations: [
      buildAllocation({
        itemId: "press",
        eventDateId: null,
        label: null,
        approved: 1,
      }),
    ],
  }),
  buildGroup({
    itemId: "vip",
    name: "VIP Wristband",
    category: "ACCESS",
    icon: "wristband",
    color: "#7C3AED",
    allocations: [
      buildAllocation({
        itemId: "vip",
        eventDateId: null,
        label: null,
        approved: 1,
      }),
    ],
  }),
  buildGroup({
    itemId: "merch",
    name: "Artist Merch Pack",
    category: "MERCH",
    icon: "shirt",
    color: "#10B981",
    allocations: [
      buildAllocation({
        itemId: "merch",
        eventDateId: null,
        label: null,
        approved: 1,
      }),
    ],
  }),
  buildGroup({
    itemId: "drink",
    name: "Drink Tokens",
    category: "VOUCHER",
    icon: "ticket",
    color: "#F59E0B",
    allocations: [
      buildAllocation({
        itemId: "drink",
        eventDateId: "sd1",
        label: "Show Day 1",
        startsAt: "2026-06-20T18:00:00.000Z",
        isShowDay: true,
        approved: 10,
      }),
    ],
  }),
  buildGroup({
    itemId: "meal",
    name: "Meal Voucher",
    category: "VOUCHER",
    icon: "meal",
    color: "#D97706",
    allocations: [
      buildAllocation({
        itemId: "meal",
        eventDateId: "sd1",
        label: "Show Day 1",
        startsAt: "2026-06-20T18:00:00.000Z",
        isShowDay: true,
        approved: 2,
      }),
      buildAllocation({
        itemId: "meal",
        eventDateId: "sd2",
        label: "Show Day 2",
        startsAt: "2026-06-21T18:00:00.000Z",
        isShowDay: true,
        approved: 2,
      }),
    ],
  }),
];
const OVERVIEW_GROUPED_SUMMARY = summarizeAttendeeDetailItems(
  OVERVIEW_GROUPED_ITEMS,
);
const OVERVIEW_GROUPED_SAMPLE: typeof ATTENDEE_DETAIL_SAMPLE = {
  ...ATTENDEE_DETAIL_SAMPLE,
  attendee: {
    ...ATTENDEE_DETAIL_SAMPLE.attendee,
    name: "Yuki Aelbrecht",
    displayId: "CRW-8",
    email: "yuki.aelbrecht.7@example.com",
    datesSummaryLabel: "6 dates · 2 show days",
  },
  assignedItems: OVERVIEW_GROUPED_ITEMS,
  assignedItemsTotal: OVERVIEW_GROUPED_SUMMARY.total,
  assignedItemsSummary: OVERVIEW_GROUPED_SUMMARY,
  summary: ATTENDEE_DETAIL_SAMPLE.summary.map((row) => {
    if (row.key === "Assigned items") {
      return {
        ...row,
        value: `${OVERVIEW_GROUPED_SUMMARY.items} items · ${OVERVIEW_GROUPED_SUMMARY.total} units`,
      };
    }
    // Keep the header meta ("6 dates · 2 show days") and these rows consistent.
    if (row.key === "Attending dates") return { ...row, value: "6 of 17" };
    return row;
  }),
};

const EDITABLE_HEADER_SAMPLE: typeof ATTENDEE_DETAIL_SAMPLE = {
  ...ATTENDEE_DETAIL_SAMPLE,
  attendee: {
    ...ATTENDEE_DETAIL_SAMPLE.attendee,
    name: "Arie Kanarie",
    displayId: "GST-91",
    email: "ariekanarie@gmail.com",
    status: "approved",
    statusLabel: "Approved",
  },
};

const SHORT_EDITABLE_HEADER_SAMPLE: typeof ATTENDEE_DETAIL_SAMPLE = {
  ...ATTENDEE_DETAIL_SAMPLE,
  attendee: {
    ...ATTENDEE_DETAIL_SAMPLE.attendee,
    name: "Gijs Min",
    displayId: "GST-91",
    email: "gijsmin@gmail.com",
    status: "approved",
    statusLabel: "Approved",
  },
};

const EDITABLE_COMPANY_FIELD = {
  id: "field-company",
  label: "Company",
  type: "TEXT",
  required: false,
  sticky: true,
  sortOrder: 0,
  description: null,
  options: null,
  defaultValue: null,
  status: "ACTIVE",
  createdAt: "2026-06-11T00:00:00.000Z",
  updatedAt: "2026-06-11T00:00:00.000Z",
} as CustomFieldRecord;

const EDITABLE_DETAIL_SAMPLE: typeof ATTENDEE_DETAIL_SAMPLE = {
  ...ATTENDEE_DETAIL_SAMPLE,
  details: ATTENDEE_DETAIL_SAMPLE.details.map((field) =>
    field.key === "Company"
      ? { ...field, fieldId: EDITABLE_COMPANY_FIELD.id }
      : field,
  ),
};

const EDITING_STUB = {
  canEditFields: true,
  activeFields: [],
  storedById: new Map(),
  onSaveName: async () => undefined,
  onSaveEmail: async () => undefined,
  onSaveCustomFields: async () => undefined,
  canApprove: false,
  canDecline: false,
  canApproveItems: false,
  pendingItemCount: 0,
  onApprove: async () => undefined,
  onDecline: async () => undefined,
} satisfies NonNullable<AttendeeDetailPageProps["editing"]>;

const EDITING_WITH_CUSTOM_FIELD_STUB = {
  ...EDITING_STUB,
  activeFields: [EDITABLE_COMPANY_FIELD],
  storedById: new Map([[EDITABLE_COMPANY_FIELD.id, "Harder Agency"]]),
} satisfies NonNullable<AttendeeDetailPageProps["editing"]>;

// Static event-date options per item (the catalog targeting the route container
// loads from the live event). Drink Tokens / Meal Voucher are valid for three
// show days but only allocated two → "Show Day 3" is addable; VIP Wristband is
// valid for two but only allocated one → "Show Day 2" is addable.
const SHOW_DAY_1: EventDateOption = { id: "d1", label: "Show Day 1" };
const SHOW_DAY_2: EventDateOption = { id: "d2", label: "Show Day 2" };
const SHOW_DAY_3: EventDateOption = { id: "d3", label: "Show Day 3" };
const ITEM_DATE_OPTIONS: ReadonlyMap<string, readonly EventDateOption[]> =
  new Map([
    ["drink", [SHOW_DAY_1, SHOW_DAY_2, SHOW_DAY_3]],
    ["meal", [SHOW_DAY_1, SHOW_DAY_2, SHOW_DAY_3]],
    ["vip", [SHOW_DAY_1, SHOW_DAY_2]],
  ]);

// Full-permission quick-edit context with no-op async handlers — demonstrates the
// grouped-row More menu + inline quantity editor without any live API.
const MOCK_ITEM_EDITING = {
  canManage: true,
  canApprove: true,
  busyGroupKey: null,
  reactivatableByAllocation: new Map<string, readonly string[]>(),
  itemDateOptionsByItemId: ITEM_DATE_OPTIONS,
  onSaveAllocations: async () => true,
  onRemoveGroup: async () => true,
  onApprove: async () => true,
  onDecline: async () => true,
  onRevoke: async () => true,
  onApproveRecords: async () => true,
  onDeclineRecords: async () => true,
  onRevokeRecords: async () => true,
  onReviewPendingRecords: async () => true,
  onSetApprovedQuantity: async () => true,
} satisfies NonNullable<AttendeeDetailPageProps["itemEditing"]>;

// Six internal remarks (> the overview cap of 5) → exercises "View all remarks".
const MANY_NOTES_SAMPLE: typeof ATTENDEE_DETAIL_SAMPLE = {
  ...ATTENDEE_DETAIL_SAMPLE,
  remarks: Array.from({ length: 6 }, (_, i) => ({
    id: `note-${i + 1}`,
    author: "Jonas Marik",
    initials: "JM",
    when: `Mar ${13 - i}, 1${i}:0${i}`,
    role: "Production",
    seed: "jonas-marik",
    body: `Internal remark number ${i + 1} about load-in logistics.`,
  })),
  summary: ATTENDEE_DETAIL_SAMPLE.summary.map((row) =>
    row.key === "Remarks" ? { ...row, value: "6" } : row,
  ),
};

// Three remarks with distinct author roles + one edited — the rich Remarks tab
// (mirrors the expected-design reference).
const REMARKS_SAMPLE: typeof ATTENDEE_DETAIL_SAMPLE = {
  ...ATTENDEE_DETAIL_SAMPLE,
  remarks: [
    {
      id: "remark-ana",
      author: "Ana Reyes",
      initials: "AR",
      when: "Today · 14:08",
      role: "Production",
      seed: "ana-reyes",
      body: "Dietary confirmed: vegetarian, no nuts. Catering deck notified for all three days — voucher batch already reflects this.",
    },
    {
      id: "remark-daniel",
      author: "Daniel Park",
      initials: "DP",
      when: "Jun 13 · 16:47",
      role: "Credentials",
      seed: "daniel-park",
      edited: true,
      body: "Keep her parking together with her brother Marcus (AT-1247) in Lot A — they're arriving in one vehicle on Jun 18 at 09:00.",
    },
    {
      id: "remark-jules",
      author: "Jules Renner",
      initials: "JR",
      when: "Jun 14 · 10:32",
      role: "Access Lead",
      seed: "jules-renner",
      body: "Tier-1 backstage is required — production confirmed she runs stage-left for the headline set. Do not issue a standard crew pass; she needs the VIP credential with riser access.",
    },
  ],
  summary: ATTENDEE_DETAIL_SAMPLE.summary.map((row) =>
    row.key === "Remarks" ? { ...row, value: "3" } : row,
  ),
};

// No-op create+edit+delete context (Remarks tab) — exercises the composer and
// per-card manage affordances without a live API.
const MOCK_REMARKS_EDITING = {
  canCreate: true,
  canManage: true,
  busy: false,
  onCreate: async () => true,
  onUpdate: async () => true,
  onDelete: async () => true,
} satisfies NonNullable<AttendeeDetailPageProps["remarksEditing"]>;

/** Fresh create+edit+delete context with spies for interaction assertions. */
const makeRemarksEditing = () =>
  ({
    canCreate: true,
    canManage: true,
    busy: false,
    onCreate: fn(async () => true),
    onUpdate: fn(async () => true),
    onDelete: fn(async () => true),
  }) satisfies NonNullable<AttendeeDetailPageProps["remarksEditing"]>;

// Paginated history with more pages → Overview "View full history" + tab Load more.
const MOCK_HISTORY_PAGING = {
  total: 12,
  hasNextPage: true,
  loadingMore: false,
  onLoadMore: () => {},
} satisfies NonNullable<AttendeeDetailPageProps["historyPaging"]>;

// Full-permission related context with no-op handlers → per-row ellipsis menu.
const MOCK_RELATED_EDITING = {
  canManage: true,
  busyId: null,
  onAdd: () => {},
  onEdit: () => {},
  onRemove: () => {},
} satisfies NonNullable<AttendeeDetailPageProps["relatedEditing"]>;

const STORY_LIST_CONTEXT = {
  backLabel: "Back to Guests",
  position: { index: 2, total: 5, suffix: "matching filters" },
};

const MOBILE_VIEWPORT_PARAMETERS = {
  viewport: {
    options: {
      mobile390: {
        name: "Mobile 390",
        styles: { width: "390px", height: "844px" },
        type: "mobile",
      },
    },
    defaultViewport: "mobile390",
  },
};

const expectMobileOverviewSectionsToFill = async (
  canvasElement: HTMLElement,
) => {
  const overviewPanel = canvasElement.querySelector<HTMLElement>(
    '[data-component="AttendeeDetailOverviewPanel"]',
  );
  await expect(overviewPanel).not.toBeNull();
  if (!overviewPanel) return;

  const panelWidth = overviewPanel.getBoundingClientRect().width;
  const sections = Array.from(
    overviewPanel.querySelectorAll<HTMLElement>("section"),
  );
  await expect(sections.length).toBeGreaterThan(0);
  for (const section of sections) {
    await expect(
      Math.abs(section.getBoundingClientRect().width - panelWidth),
    ).toBeLessThan(1);
  }
};

const expectRecordSummaryValuesRightAligned = async (
  canvasElement: HTMLElement,
) => {
  const summarySection = Array.from(
    canvasElement.querySelectorAll<HTMLElement>("section"),
  ).find((section) =>
    section.querySelector("h2")?.textContent?.includes("Record summary"),
  );
  await expect(summarySection).not.toBeNull();
  if (!summarySection) return;

  const summarySurface = Array.from(summarySection.children).find((child) =>
    child.className.includes("rounded-lg"),
  );
  await expect(summarySurface).not.toBeUndefined();
  if (!(summarySurface instanceof HTMLElement)) return;

  const rows = Array.from(summarySurface.children).filter(
    (child): child is HTMLElement => child instanceof HTMLElement,
  );
  const valueElementFor = (label: string) =>
    rows.find((row) => row.firstElementChild?.textContent?.trim() === label)
      ?.lastElementChild;

  const statusValue = valueElementFor("Status");
  const listValue = valueElementFor("List");
  await expect(statusValue).not.toBeUndefined();
  await expect(listValue).not.toBeUndefined();
  if (!(statusValue instanceof HTMLElement) || !listValue) return;

  const statusStyle =
    canvasElement.ownerDocument.defaultView?.getComputedStyle(statusValue);
  await expect(statusStyle?.justifySelf).toBe("flex-end");
  await expect(
    Math.abs(
      statusValue.getBoundingClientRect().right -
        listValue.getBoundingClientRect().right,
    ),
  ).toBeLessThan(1);
};

const closestMatching = (
  element: Element,
  predicate: (candidate: HTMLElement) => boolean,
) => {
  let candidate = element.parentElement;
  while (candidate) {
    if (predicate(candidate)) return candidate;
    candidate = candidate.parentElement;
  }
  return null;
};

const expectHoverBackgroundClass = async (row: HTMLElement, label: string) => {
  await expect(
    row.className,
    `${label} should use the light-mode gray-50 hover background`,
  ).toContain("hover:bg-gray-50");
};

/**
 * Neutral left-rail placeholder so the page renders inside an app-shell frame.
 * The real workspace nav lives in the dashboard shell — out of scope here.
 */
const StoryShellRail = ({ open }: { open?: boolean }) => (
  <aside
    aria-hidden="true"
    className={cn(
      "z-[60] flex min-h-0 w-[236px] shrink-0 select-none flex-col gap-1.5 bg-sb-bg px-2 pt-3",
      "max-lg:fixed max-lg:inset-y-0 max-lg:left-0 max-lg:w-62 max-lg:shadow-xl max-lg:transition-transform",
      open ? "max-lg:translate-x-0" : "max-lg:-translate-x-full",
    )}
  >
    <div className="h-7 rounded-md bg-sb-active/40" />
    <div className="mt-1 h-4 w-3/4 rounded bg-border-2/60" />
    <div className="h-4 w-2/3 rounded bg-border-2/50" />
    <div className="mt-auto h-8 rounded-md bg-border-2/30" />
  </aside>
);

const AttendeeDetailStoryFrame = (args: AttendeeDetailPageProps) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  return (
    <div className="grid h-svh overflow-hidden grid-cols-[236px_1fr] bg-sb-bg text-foreground max-lg:grid-cols-1">
      <StoryShellRail open={sidebarOpen} />
      {sidebarOpen ? (
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-[55] hidden bg-black/30 max-lg:block"
        />
      ) : null}
      <AttendeeDetailPage
        {...args}
        listContext={args.listContext ?? STORY_LIST_CONTEXT}
        onRequestMenu={() => setSidebarOpen(true)}
      />
    </div>
  );
};

const AttendeeDetailDashboardShellFrame = (args: AttendeeDetailPageProps) => (
  <SidebarProvider>
    <StoryShellRail open={false} />
    <div
      data-slot="sidebar-inset"
      className="relative isolate ml-0 flex min-h-0 min-w-0 flex-auto flex-col place-items-stretch overflow-hidden bg-canvas sm:m-2 sm:ml-0 sm:rounded-xl sm:border-[0.5px] sm:border-sidebar-inset-border sm:shadow-sidebar-inset"
    >
      <div className="flex h-11 shrink-0 items-center border-border-1 border-b bg-canvas px-5">
        <span className="font-medium text-text-2 text-xs">
          Dashboard topbar
        </span>
      </div>
      <div
        data-component="StoryDashboardContentCanvas"
        className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto px-4 py-0 md:px-7 md:py-7"
      >
        <div className="mx-auto flex min-h-0 w-full max-w-7xl flex-1 flex-col">
          <AttendeeDetailPage
            {...args}
            listContext={args.listContext ?? STORY_LIST_CONTEXT}
          />
        </div>
      </div>
    </div>
  </SidebarProvider>
);

/**
 * Full-page, static design replica of the approved attendee-detail reference
 * (docs/designs/attendees/detail/attendee-detail.png / .mobile.png). Renders
 * the app shell, sidebar, header, tabs, and all four tab panels from fixed
 * sample data — no API or routing. Verify Desktop and Mobile against the
 * reference screenshots.
 */
/**
 * Single-date event: every allocation is event-level or on the one date, so
 * `matrixArgs` derives a single event date. The Attending dates section is hidden
 * (attendance is implicit) and the Overview matrix collapses to one `Quantity`
 * column.
 */
const SINGLE_DATE_SAMPLE: typeof ATTENDEE_DETAIL_SAMPLE = {
  ...ATTENDEE_DETAIL_SAMPLE,
  assignedItems: [
    buildGroup({
      itemId: "vip",
      name: "VIP credential",
      category: "CREDENTIAL",
      icon: "badge",
      color: "#4F5BC4",
      allocations: [
        buildAllocation({
          itemId: "vip",
          eventDateId: null,
          label: null,
          approved: 1,
        }),
      ],
    }),
    buildGroup({
      itemId: "meal",
      name: "Meal voucher",
      category: "VOUCHER",
      icon: "ticket",
      color: "#16A34A",
      allocations: [
        buildAllocation({
          itemId: "meal",
          eventDateId: "d1",
          label: "Show Day 1",
          approved: 2,
          pending: 1,
          isShowDay: true,
          startsAt: "2026-06-20T08:00:00.000Z",
        }),
      ],
    }),
  ],
  // No attending-dates record-summary row for a single-date event.
  summary: ATTENDEE_DETAIL_SAMPLE.summary.filter(
    (row) => row.key !== "Attending dates",
  ),
};

const meta = {
  title: "Dashboard/Attendees/AttendeeDetailPage",
  component: AttendeeDetailPage,
  // Stories render the approved static fixture directly (no app routing/data).
  // The assigned-items matrix now lives on Overview, so every default-data story
  // gets the date columns derived from the sample's allocations.
  args: {
    data: ATTENDEE_DETAIL_SAMPLE,
    listContext: STORY_LIST_CONTEXT,
    ...matrixArgs(ATTENDEE_DETAIL_SAMPLE.assignedItems),
  },
  render: (args) => <AttendeeDetailStoryFrame {...args} />,
  parameters: {
    layout: "fullscreen",
  },
} satisfies Meta<typeof AttendeeDetailPage>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Desktop two-column overview (matches attendee-detail.png). */
export const Desktop: Story = {
  parameters: {
    viewport: { defaultViewport: "desktopLg" },
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(
      canvas.getByRole("heading", { name: "Lina Brandt", level: 1 }),
    ).toBeVisible();
    await expect(canvas.getByText("AT-1248")).toBeVisible();
    await expect(canvas.getByText("Mainstage Crew")).toBeVisible();
    // Read-only email is an actionable mailto link with a copy quick action.
    const emailLink = canvas.getByRole("link", {
      name: "lina@harderagency.de",
    });
    await expect(emailLink).toHaveAttribute(
      "href",
      "mailto:lina@harderagency.de",
    );
    await expect(
      canvas.getByRole("button", { name: "Copy email address" }),
    ).toBeVisible();
    // Tab bar: the Items tab folded into Overview, so only Overview/Remarks/History.
    await expect(canvas.getByRole("tab", { name: "Overview" })).toBeVisible();
    await expect(canvas.queryByRole("tab", { name: /^Items/ })).toBeNull();
    // Attending dates + the assigned-items matrix render inline on Overview.
    // (The "Assigned items" heading carries the item-count badge, so match loosely.)
    await expect(
      canvas.getByRole("heading", { name: "Attending dates" }),
    ).toBeVisible();
    await expect(
      canvas.getByRole("heading", { name: /Assigned items/ }),
    ).toBeVisible();
    // Latest-history card uses the shared activity display (parsed labels) and
    // caps at 5 — the 7th entry's "to another attendee" is not shown here.
    await expect(canvas.getByText("Drink Tokens · Show Day 2")).toBeVisible();
    await expect(canvas.queryByText(/to another attendee/i)).toBeNull();
    await expectRecordSummaryValuesRightAligned(canvasElement);
  },
};

/**
 * Checked-in attendee — the derived lifecycle badge reads "Checked in" (info
 * tone) and the read-only Check-in summary row shows when + by whom. Read-only:
 * no check-in/undo affordance (spec 0035 defers the action to a future page).
 */
export const CheckedIn: Story = {
  args: { data: CHECKED_IN_SAMPLE },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas }) => {
    // "Checked in" appears on the header badge + the Status summary row.
    await expect(canvas.getAllByText("Checked in").length).toBeGreaterThan(0);
    await expect(canvas.getByText("Mar 14, 09:12 · Mara Klein")).toBeVisible();
  },
};

/**
 * Mobile single-column stack with the white sticky topbar and bottom action
 * bar (matches attendee-detail.mobile.png). 390px CSS width.
 */
export const Mobile: Story = {
  parameters: MOBILE_VIEWPORT_PARAMETERS,
  play: async ({ canvas, canvasElement }) => {
    // No-regression: core content still renders on the mobile reference layout.
    await expect(
      canvas.getByRole("heading", { name: "Lina Brandt", level: 1 }),
    ).toBeVisible();
    await expect(canvas.queryByRole("tab", { name: /^Items/ })).toBeNull();
    await expectMobileOverviewSectionsToFill(canvasElement);
    const showMoreButton = canvas.getByRole("button", {
      name: /show (fewer|\d+ more) fields/i,
    });
    const style =
      canvasElement.ownerDocument.defaultView?.getComputedStyle(showMoreButton);
    await expect(style?.borderTopWidth).toBe("1px");
    await expect(style?.borderRightWidth).toBe("0px");
    await expect(style?.borderBottomWidth).toBe("0px");
    await expect(style?.borderLeftWidth).toBe("0px");
  },
};

/** Mobile regression for long assigned-item lists: cards keep full content width. */
export const MobileLongAssignedItems: Story = {
  args: { data: LONG_ASSIGNED_ITEMS_SAMPLE },
  parameters: MOBILE_VIEWPORT_PARAMETERS,
  play: async ({ canvasElement }) => {
    await expectMobileOverviewSectionsToFill(canvasElement);
  },
};

/** Mid breakpoint (768px): two-column collapses to a single column. */
export const Tablet: Story = {
  parameters: {
    viewport: { defaultViewport: "tablet" },
  },
};

/** Overview assigned-items matrix — the item × date quantity grid + summary line. */
export const AssignedItemsMatrix: Story = {
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvasElement }) => {
    // Scope to the matrix section: date labels also appear in the attending-dates
    // chips and "N items · M units" in the record summary, so query within it.
    const section = canvasElement.querySelector<HTMLElement>("#assigned-items");
    await expect(section).not.toBeNull();
    if (!section) return;
    const matrix = within(section);
    // Header summary is split into an items/units span + a status span (with the
    // requested total, 0 for live data).
    await expect(matrix.getByText("4 items · 8 units")).toBeVisible();
    await expect(
      matrix.getByText("6 approved · 2 pending · 0 requested"),
    ).toBeVisible();
    // EVENT (No date) column + a date column header; each item is one row.
    await expect(matrix.getByText("No date")).toBeVisible();
    await expect(matrix.getByText("Show Day 1")).toBeVisible();
    await expect(matrix.getByText("Meal voucher")).toBeVisible();
  },
};

/**
 * Single-date event: the Attending dates section is hidden (attendance is
 * implicit) and the Overview matrix shows one `Quantity` column — no EVENT/No date
 * split and no date column header.
 */
export const SingleDateOverview: Story = {
  args: {
    data: SINGLE_DATE_SAMPLE,
    ...matrixArgs(SINGLE_DATE_SAMPLE.assignedItems),
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas, canvasElement }) => {
    // No Attending dates section heading (single-date attendance is implicit).
    expect(
      canvas.queryByRole("heading", { name: "Attending dates" }),
    ).toBeNull();
    const section = canvasElement.querySelector<HTMLElement>("#assigned-items");
    await expect(section).not.toBeNull();
    if (!section) return;
    const matrix = within(section);
    // One Quantity column — no EVENT/No date split, no date column header.
    await expect(matrix.getByText("Quantity")).toBeVisible();
    expect(matrix.queryByText("No date")).toBeNull();
    expect(matrix.queryByText("Show Day 1")).toBeNull();
  },
};

/**
 * Many assigned copies on the Overview matrix: each item is a single row (Drink
 * Tokens once, not per date), non-date items sit on the EVENT (No date) column,
 * and the header carries the item/unit + status summary. Static — no API.
 */
export const ManyItems: Story = {
  args: {
    data: MANY_ITEMS_SAMPLE,
    ...matrixArgs(MANY_ITEMS_SAMPLE.assignedItems),
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas, canvasElement }) => {
    const section = canvasElement.querySelector<HTMLElement>("#assigned-items");
    await expect(section).not.toBeNull();
    if (!section) return;
    const matrix = within(section);
    await expect(matrix.getByText("7 items · 33 units")).toBeVisible();
    await expect(
      matrix.getByText("32 approved · 1 pending · 0 requested"),
    ).toBeVisible();
    // Each item is a single row (Drink Tokens once, not per date); non-date items
    // sit on the EVENT (No date) column.
    await expect(matrix.getByText("Drink Tokens")).toBeVisible();
    await expect(matrix.getByText("No date")).toBeVisible();
    await expect(matrix.getByText("Crew Shirt")).toBeVisible();
    // Items folded into Overview — no separate Items tab.
    await expect(canvas.queryByRole("tab", { name: /^Items/ })).toBeNull();
  },
};

/** ManyItems on mobile: the matrix scrolls inside its section, which stays full-width. */
export const ManyItemsMobile: Story = {
  args: {
    data: MANY_ITEMS_SAMPLE,
    ...matrixArgs(MANY_ITEMS_SAMPLE.assignedItems),
  },
  parameters: MOBILE_VIEWPORT_PARAMETERS,
  play: async ({ canvasElement }) => {
    await expectMobileOverviewSectionsToFill(canvasElement);
  },
};

/**
 * Overview matrix with a denser allocation sample (build-up + show days): the
 * matrix lays every item across its date columns; non-date items use the EVENT
 * (No date) column. Replaces the old date-grouped Overview list.
 */
export const OverviewDenseMatrix: Story = {
  args: {
    data: OVERVIEW_GROUPED_SAMPLE,
    ...matrixArgs(OVERVIEW_GROUPED_SAMPLE.assignedItems),
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas, canvasElement }) => {
    // The matrix renders inline on Overview (not behind an Items tab). The
    // heading carries the item-count badge, so match it loosely.
    await expect(
      canvas.getByRole("heading", { name: /Assigned items/ }),
    ).toBeVisible();
    const section = canvasElement.querySelector<HTMLElement>("#assigned-items");
    await expect(section).not.toBeNull();
    if (!section) return;
    await expect(within(section).getByText("Day Crew Pass")).toBeVisible();
    await expect(canvas.queryByRole("tab", { name: /^Items/ })).toBeNull();
  },
};

/** Dense matrix on mobile: the section stays full-width (the grid scrolls inside). */
export const OverviewDenseMatrixMobile: Story = {
  args: {
    data: OVERVIEW_GROUPED_SAMPLE,
    ...matrixArgs(OVERVIEW_GROUPED_SAMPLE.assignedItems),
  },
  parameters: MOBILE_VIEWPORT_PARAMETERS,
  play: async ({ canvasElement }) => {
    await expectMobileOverviewSectionsToFill(canvasElement);
  },
};

/**
 * Allocation matrix (mock no-op handlers — no live API): the Overview matrix
 * shows totals with status underlines and no separate status columns; clicking
 * an approved-only cell opens its popover with the breakdown + the green
 * approved-quantity control. The zero "Requested" row (portal-only, 0033) is
 * hidden for live-shaped data.
 */
export const EditableItems: Story = {
  args: {
    data: MANY_ITEMS_SAMPLE,
    itemEditing: MOCK_ITEM_EDITING,
    ...matrixArgs(MANY_ITEMS_SAMPLE.assignedItems),
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas }) => {
    // The matrix never grows a per-status column.
    await expect(
      canvas.queryByRole("columnheader", { name: /^Requested$/ }),
    ).toBeNull();
    // Clicking a cell opens its allocation popover (portalled to the body).
    const cell = await canvas.findByRole("button", {
      name: /Drink Tokens, Show Day 1/,
    });
    await userEvent.click(cell);
    await expect(
      await screen.findByLabelText("Approved quantity"),
    ).toBeVisible();
    // Requested is portal-only and always 0 for live data → the row hides.
    await expect(screen.queryByText("Requested")).toBeNull();
  },
};

/**
 * Issued copies are read-only context on the attendee detail (issuing lives in
 * check-in, 0035): the popover shows the Issued breakdown row and the
 * approved-quantity control clamps at the issued count — but offers no Issue /
 * Approve & issue / Mark-not-issued actions.
 */
export const IssuedItemsReadOnly: Story = {
  args: {
    data: ISSUING_SAMPLE,
    itemEditing: MOCK_ITEM_EDITING,
    ...matrixArgs(ISSUING_SAMPLE.assignedItems),
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: /VIP Wristband, Quantity/ }),
    );
    // Issued shows as a read-only breakdown row; no issue actions exist here.
    await expect(await screen.findByText("Issued")).toBeVisible();
    await expect(screen.getByLabelText("Approved quantity")).toBeVisible();
    await expect(screen.queryByText(/^Issue \d/)).toBeNull();
    await expect(screen.queryByText(/not issued/)).toBeNull();
  },
};

/**
 * Review mode: a cell with pending copies swaps the approved-quantity control
 * for the amber review block — approve-count input (default = all pending) and
 * a partial grant declines the remainder ("Approve X · decline Y"). The
 * attendee is PENDING, so the review bar above the matrix is informational only
 * (no bulk button — the header decision buttons own the combined approve).
 */
export const PendingReviewMode: Story = {
  args: {
    data: ATTENDEE_DETAIL_SAMPLE,
    itemEditing: MOCK_ITEM_EDITING,
    ...matrixArgs(ATTENDEE_DETAIL_SAMPLE.assignedItems),
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas }) => {
    // Review bar: pending allocations surfaced above the matrix. Attendee is
    // pending, so the header owns approve — the bar has context, not a button.
    await expect(canvas.getByText("2 allocations need review")).toBeVisible();
    await expect(
      canvas.getByText(
        "Approving the attendee will also approve these allocations.",
      ),
    ).toBeVisible();
    await expect(
      canvas.queryByRole("button", { name: "Approve pending" }),
    ).toBeNull();
    // Meal voucher Show Day 2 = 1 approved + 1 pending → review mode.
    await userEvent.click(
      await canvas.findByRole("button", { name: /Meal voucher, Show Day 2/ }),
    );
    await expect(
      await screen.findByRole("button", { name: /Approve 1 pending/ }),
    ).toBeVisible();
    // One quantity control per state: the stepper hides while pending exists.
    await expect(screen.queryByLabelText("Approved quantity")).toBeNull();
  },
};

/** Approved attendee whose later requests still need review — the review bar
 *  owns the primary "Approve pending" action (no attendee-level decision left). */
const LATER_PENDING_SAMPLE = {
  ...ATTENDEE_DETAIL_SAMPLE,
  attendee: { ...ATTENDEE_DETAIL_SAMPLE.attendee, status: "approved" as const },
};

/** Approved attendee with exactly one allocation needing review (singular copy). */
const ONE_PENDING_SAMPLE = {
  ...ATTENDEE_DETAIL_SAMPLE,
  attendee: { ...ATTENDEE_DETAIL_SAMPLE.attendee, status: "approved" as const },
  assignedItems: [
    buildGroup({
      itemId: "crew-meal",
      name: "Crew meal",
      category: "VOUCHER",
      icon: "ticket",
      color: "#10B981",
      allocations: [
        buildAllocation({
          itemId: "crew-meal",
          eventDateId: "d1",
          label: "Show Day 1",
          approved: 2,
          pending: 1,
        }),
      ],
    }),
    buildGroup({
      itemId: "crew-wristband",
      name: "Crew wristband",
      category: "ACCESS",
      icon: "ticket",
      color: "#6366F1",
      allocations: [
        buildAllocation({
          itemId: "crew-wristband",
          eventDateId: "d1",
          label: "Show Day 1",
          approved: 1,
        }),
      ],
    }),
  ],
};

/**
 * Approved attendee, later requests pending: the review bar carries the primary
 * "Approve pending" bulk action (there is no attendee-level decision left).
 */
export const ReviewBarApprovedAttendee: Story = {
  args: {
    data: LATER_PENDING_SAMPLE,
    itemEditing: MOCK_ITEM_EDITING,
    ...matrixArgs(LATER_PENDING_SAMPLE.assignedItems),
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("2 allocations need review")).toBeVisible();
    await expect(
      canvas.getByText(/Review highlighted cells below/),
    ).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Approve pending" }),
    ).toBeVisible();
  },
};

/** One allocation needing review → singular copy ("1 allocation needs review"). */
export const ReviewBarOnePending: Story = {
  args: {
    data: ONE_PENDING_SAMPLE,
    itemEditing: MOCK_ITEM_EDITING,
    ...matrixArgs(ONE_PENDING_SAMPLE.assignedItems),
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("1 allocation needs review")).toBeVisible();
    await expect(
      canvas.getByText(/Review the highlighted cell below/),
    ).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Approve pending" }),
    ).toBeVisible();
  },
};

/**
 * Viewer without item.approve: the bar states the review count but offers no
 * approve action (permission enforced) and no actionable helper.
 */
export const ReviewBarCannotApprove: Story = {
  args: {
    data: LATER_PENDING_SAMPLE,
    itemEditing: { ...MOCK_ITEM_EDITING, canApprove: false },
    ...matrixArgs(LATER_PENDING_SAMPLE.assignedItems),
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("2 allocations need review")).toBeVisible();
    await expect(
      canvas.queryByRole("button", { name: "Approve pending" }),
    ).toBeNull();
  },
};

/**
 * Narrow layout: the bar wraps the action under the text and stays short — a
 * toolbar, not a tall alert.
 */
export const ReviewBarMobile: Story = {
  args: {
    data: LATER_PENDING_SAMPLE,
    itemEditing: MOCK_ITEM_EDITING,
    ...matrixArgs(LATER_PENDING_SAMPLE.assignedItems),
  },
  parameters: { viewport: { defaultViewport: "mobileLg" } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("2 allocations need review")).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Approve pending" }),
    ).toBeVisible();
  },
};

/** A row with pending (Show Day 2), unissued + issued approved (Show Day 1)
 *  allocations — exercises every branch of the contextual row menu. */
const ROW_MENU_SAMPLE = {
  ...ATTENDEE_DETAIL_SAMPLE,
  attendee: { ...ATTENDEE_DETAIL_SAMPLE.attendee, status: "approved" as const },
  assignedItems: [
    buildGroup({
      itemId: "crew-wristband",
      name: "Crew wristband",
      category: "ACCESS",
      icon: "ticket",
      color: "#6366F1",
      allocations: [
        buildAllocation({
          itemId: "crew-wristband",
          eventDateId: "d1",
          label: "Show Day 1",
          approved: 3,
          issued: 1,
        }),
        buildAllocation({
          itemId: "crew-wristband",
          eventDateId: "d2",
          label: "Show Day 2",
          approved: 0,
          pending: 2,
        }),
      ],
    }),
  ],
};

/**
 * The row menu holds only short batch actions (Approve/Decline pending, Revoke
 * approved) — never cell-scoped "edit"/"review", which would open an arbitrary
 * first cell. Editing a quantity is per-cell: the cell tooltip/aria invites the
 * click instead.
 */
export const RowMenuContextualActions: Story = {
  args: {
    data: ROW_MENU_SAMPLE,
    itemEditing: MOCK_ITEM_EDITING,
    ...matrixArgs(ROW_MENU_SAMPLE.assignedItems),
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas }) => {
    // Cell affordance carries the per-cell edit/review invitation.
    await expect(
      canvas.getByRole("button", { name: /click to review/i }),
    ).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: /click to edit quantity/i }),
    ).toBeVisible();
    // Row menu: short batch labels only — no cell-scoped edit/review, no remove.
    await userEvent.click(
      await canvas.findByRole("button", {
        name: /More actions for Crew wristband/,
      }),
    );
    await screen.findByRole("menuitem", { name: "Approve pending" });
    await screen.findByRole("menuitem", { name: "Decline pending…" });
    await screen.findByRole("menuitem", { name: "Revoke approved…" });
    expect(screen.queryByRole("menuitem", { name: /Edit/ })).toBeNull();
    expect(screen.queryByRole("menuitem", { name: /Review/ })).toBeNull();
    expect(screen.queryByRole("menuitem", { name: /Remove/ })).toBeNull();
  },
};

/** Revoking approved allocations confirms and states issued copies are spared. */
export const RowMenuRevokeConfirmsIssued: Story = {
  args: {
    data: ROW_MENU_SAMPLE,
    itemEditing: MOCK_ITEM_EDITING,
    ...matrixArgs(ROW_MENU_SAMPLE.assignedItems),
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas }) => {
    await userEvent.click(
      await canvas.findByRole("button", {
        name: /More actions for Crew wristband/,
      }),
    );
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Revoke approved…" }),
    );
    await waitFor(() =>
      expect(
        screen.getByText(/Issued allocations will not be changed/),
      ).toBeVisible(),
    );
    // Scope names the item + the affected date.
    await expect(
      screen.getByText(
        /revoke 2 approved allocations for Crew wristband across Show Day 1/i,
      ),
    ).toBeVisible();
  },
};

/**
 * The pending-attendee header decision: short "Approve all" + scope caption
 * ("Attendee + N allocations"); Decline opens a confirmation spelling out that
 * pending allocations are declined too while approved/issued stay untouched.
 */
export const PendingDecisionHeader: Story = {
  args: {
    data: ATTENDEE_DETAIL_SAMPLE,
    editing: {
      ...EDITING_STUB,
      canApprove: true,
      canDecline: true,
      canApproveItems: true,
      pendingItemCount: 2,
    },
    ...matrixArgs(ATTENDEE_DETAIL_SAMPLE.assignedItems),
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: /Approve all/ }),
    ).toBeVisible();
    // The caption renders in both the desktop header and the (CSS-hidden)
    // mobile action bar — assert the desktop one is visible.
    const captions = canvas.getAllByText("Attendee + 2 allocations");
    await expect(captions[0]).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Decline" }));
    // The dialog mounts with a transition — wait for it to become visible.
    await waitFor(() =>
      expect(screen.getByText("Decline attendee?")).toBeVisible(),
    );
    await expect(
      screen.getByText(/Approved or issued items will not be changed/),
    ).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
  },
};

/** Hover affordances for item rows, editable custom fields, and related rows. */
export const HoverStates: Story = {
  args: {
    data: EDITABLE_DETAIL_SAMPLE,
    editing: EDITING_WITH_CUSTOM_FIELD_STUB,
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas }) => {
    // The assigned-items grouped rows moved to the matrix; the remaining hover
    // affordances are the editable custom-field row and the related-attendee row.
    const customFieldRow = closestMatching(
      canvas.getByRole("button", { name: /edit company/i }),
      (candidate) => candidate.className.includes("grid-cols-[140px_1fr"),
    );
    const relatedName = canvas.getAllByText("Marcus Brandt")[0];
    await expect(relatedName).not.toBeUndefined();
    if (!relatedName) return;
    const relatedRow = closestMatching(relatedName, (candidate) =>
      candidate.className.includes("grid-cols-[1fr_auto]"),
    );

    await expect(customFieldRow).not.toBeNull();
    await expect(relatedRow).not.toBeNull();
    if (!customFieldRow || !relatedRow) return;

    await expectHoverBackgroundClass(relatedRow, "related attendee row");

    const companyTrigger = canvas.getByRole("button", {
      name: /edit company/i,
    });
    await expect(
      companyTrigger.className,
      "custom field value should reveal its edit border from row hover",
    ).toContain("group-hover/row:border-border-2");
  },
};

/** Desktop overflow regression: long items scroll inside the detail body only. */
export const LongAssignedItems: Story = {
  args: { data: LONG_ASSIGNED_ITEMS_SAMPLE },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas, canvasElement }) => {
    const heading = canvas.getByRole("heading", {
      name: "Lina Brandt",
      level: 1,
    });
    await expect(heading).toBeVisible();

    const panel = canvasElement.querySelector<HTMLElement>(
      '[data-component="AttendeeDetailPanel"]',
    );
    const scrollBody = canvasElement.querySelector<HTMLElement>(
      '[data-component="AttendeeDetailScrollBody"]',
    );

    await expect(panel).not.toBeNull();
    await expect(scrollBody).not.toBeNull();
    if (!panel || !scrollBody) return;

    await waitFor(async () => {
      await expect(scrollBody.scrollHeight).toBeGreaterThan(
        scrollBody.clientHeight + 100,
      );
    });

    const panelTop = panel.getBoundingClientRect().top;
    const headingTop = heading.getBoundingClientRect().top;
    scrollBody.scrollTop = 360;
    scrollBody.dispatchEvent(new Event("scroll", { bubbles: true }));

    await waitFor(async () => {
      await expect(scrollBody.scrollTop).toBeGreaterThan(0);
    });
    await expect(
      Math.abs(panel.getBoundingClientRect().top - panelTop),
    ).toBeLessThan(1);
    await expect(heading.getBoundingClientRect().top).toBeLessThan(
      headingTop - 100,
    );
  },
};

/** Dashboard shell regression: no second scroll layer outside attendee detail. */
export const DashboardShellLongAssignedItems: Story = {
  args: { data: LONG_ASSIGNED_ITEMS_SAMPLE },
  render: (args) => <AttendeeDetailDashboardShellFrame {...args} />,
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas, canvasElement }) => {
    await expect(
      canvas.getByRole("heading", { name: "Lina Brandt", level: 1 }),
    ).toBeVisible();

    const contentCanvas = canvasElement.querySelector<HTMLElement>(
      '[data-component="StoryDashboardContentCanvas"]',
    );
    const shell = canvasElement.querySelector<HTMLElement>(
      '[data-slot="sidebar-wrapper"]',
    );
    const scrollBody = canvasElement.querySelector<HTMLElement>(
      '[data-component="AttendeeDetailScrollBody"]',
    );
    const page = canvasElement.querySelector<HTMLElement>(
      '[data-component="AttendeeDetailPage"]',
    );
    const panel = canvasElement.querySelector<HTMLElement>(
      '[data-component="AttendeeDetailPanel"]',
    );

    await expect(contentCanvas).not.toBeNull();
    await expect(shell).not.toBeNull();
    await expect(scrollBody).not.toBeNull();
    await expect(page).not.toBeNull();
    await expect(panel).not.toBeNull();
    if (!contentCanvas || !shell || !scrollBody || !page || !panel) return;

    await waitFor(async () => {
      await expect(scrollBody.scrollHeight).toBeGreaterThan(
        scrollBody.clientHeight + 100,
      );
    });

    const getStyle = canvasElement.ownerDocument.defaultView?.getComputedStyle;
    await expect(getStyle?.(page).overscrollBehaviorY).toBe("none");
    await expect(getStyle?.(panel).overscrollBehaviorY).toBe("none");
    await expect(getStyle?.(scrollBody).overscrollBehaviorY).toBe("contain");

    await expect(contentCanvas.scrollHeight).toBeLessThanOrEqual(
      contentCanvas.clientHeight + 1,
    );
    await expect(
      canvasElement.ownerDocument.scrollingElement?.scrollHeight ?? 0,
    ).toBeLessThanOrEqual(
      (canvasElement.ownerDocument.scrollingElement?.clientHeight ?? 0) + 1,
    );

    scrollBody.scrollTop = 360;
    scrollBody.dispatchEvent(new Event("scroll", { bubbles: true }));
    await waitFor(async () => {
      await expect(scrollBody.scrollTop).toBeGreaterThan(0);
    });
    await expect(contentCanvas.scrollTop).toBe(0);
  },
};

const REMARK_PLACEHOLDER = "Add an internal remark for the access team...";

/**
 * Remarks tab — three remarks with distinct author roles, one edited, plus the
 * internal-only header, composer, and brand/muted tab count badges.
 */
export const RemarksTab: Story = {
  args: {
    data: REMARKS_SAMPLE,
    defaultTab: "remarks",
    remarksEditing: MOCK_REMARKS_EDITING,
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas }) => {
    // Internal-only header + right-aligned count.
    await expect(canvas.getByText("Internal only")).toBeVisible();
    await expect(canvas.getByText("3 remarks")).toBeVisible();
    // Composer with the internal placeholder + disabled-until-typed primary.
    await expect(canvas.getByPlaceholderText(REMARK_PLACEHOLDER)).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "Add remark" }),
    ).toBeDisabled();
    // Author role lines + the edited pill.
    await expect(canvas.getByText("Production")).toBeVisible();
    await expect(canvas.getByText("Credentials")).toBeVisible();
    await expect(canvas.getByText("Access Lead")).toBeVisible();
    await expect(canvas.getByText("Edited")).toBeVisible();

    // Tab count badge: the active Remarks tab uses the brand-soft fill. (Overview
    // and History carry no count badge, and the Items tab folded into Overview.)
    const remarksTab = canvas.getByRole("tab", { name: /Remarks/ });
    const remarksBadge = remarksTab.querySelector(
      'span[class*="rounded-full"]',
    );
    await expect(remarksBadge?.className).toContain("bg-brand-soft");
    await expect(canvas.queryByRole("tab", { name: /^Items/ })).toBeNull();
  },
};

/** Remarks tab full list (> overview cap): composer + every remark. */
export const RemarksTabMany: Story = {
  args: {
    data: MANY_NOTES_SAMPLE,
    defaultTab: "remarks",
    remarksEditing: MOCK_REMARKS_EDITING,
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("6 remarks")).toBeVisible();
    await expect(
      canvas.getByText("Internal remark number 1 about load-in logistics."),
    ).toBeVisible();
    await expect(
      canvas.getByText("Internal remark number 6 about load-in logistics."),
    ).toBeVisible();
  },
};

/**
 * Composer interaction: `Add remark` stays disabled until the body is non-empty;
 * submitting calls the create handler with the trimmed body and clears the draft.
 */
export const RemarksComposer: Story = {
  args: { defaultTab: "remarks", remarksEditing: makeRemarksEditing() },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas, args }) => {
    const addButton = canvas.getByRole("button", { name: "Add remark" });
    await expect(addButton).toBeDisabled();
    const composer = canvas.getByPlaceholderText(
      REMARK_PLACEHOLDER,
    ) as HTMLTextAreaElement;
    await userEvent.type(composer, "Gate code is 4471 for the North dock.");
    await expect(addButton).toBeEnabled();
    await userEvent.click(addButton);
    await waitFor(async () => {
      await expect(args.remarksEditing?.onCreate).toHaveBeenCalledWith(
        "Gate code is 4471 for the North dock.",
      );
    });
    await waitFor(async () => {
      await expect(composer.value).toBe("");
    });
  },
};

/** Manager edit flow: pencil → inline editor → Save calls the update handler. */
export const RemarksEdit: Story = {
  args: {
    data: REMARKS_SAMPLE,
    defaultTab: "remarks",
    remarksEditing: makeRemarksEditing(),
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas, args }) => {
    const editButtons = canvas.getAllByRole("button", { name: "Edit remark" });
    await expect(editButtons.length).toBeGreaterThan(0);
    const firstEdit = editButtons[0];
    if (!firstEdit) return;
    await userEvent.click(firstEdit);
    const editor = await canvas.findByRole("textbox", { name: "Edit remark" });
    await userEvent.clear(editor);
    await userEvent.type(editor, "Updated: vegetarian, no nuts, no dairy.");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await waitFor(async () => {
      await expect(args.remarksEditing?.onUpdate).toHaveBeenCalled();
    });
  },
};

/** Manager delete flow: pencil → Delete → confirm dialog calls the delete handler. */
export const RemarksDelete: Story = {
  args: {
    data: REMARKS_SAMPLE,
    defaultTab: "remarks",
    remarksEditing: makeRemarksEditing(),
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas, args }) => {
    const firstEdit = canvas.getAllByRole("button", { name: "Edit remark" })[0];
    if (!firstEdit) return;
    await userEvent.click(firstEdit);
    await userEvent.click(
      await canvas.findByRole("button", { name: "Delete" }),
    );
    // The confirm dialog portals to the document body → query via `screen`.
    await userEvent.click(
      await screen.findByRole("button", { name: "Delete remark" }),
    );
    await waitFor(async () => {
      await expect(args.remarksEditing?.onDelete).toHaveBeenCalled();
    });
  },
};

/** Remarks tab on mobile: header, composer, and cards stack full-width. */
export const RemarksTabMobile: Story = {
  args: {
    data: REMARKS_SAMPLE,
    defaultTab: "remarks",
    remarksEditing: MOCK_REMARKS_EDITING,
  },
  parameters: MOBILE_VIEWPORT_PARAMETERS,
  play: async ({ canvas }) => {
    await expect(canvas.getByPlaceholderText(REMARK_PLACEHOLDER)).toBeVisible();
    await expect(canvas.getByText("Ana Reyes")).toBeVisible();
  },
};

/** History tab — full activity timeline + "Load more" (mock paging). */
export const HistoryTab: Story = {
  args: { defaultTab: "history", historyPaging: MOCK_HISTORY_PAGING },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas }) => {
    // Meaningful parsed activity labels (not generic dot-only text), including
    // the 7th entry the Overview caps out — the full feed shows every row.
    await expect(canvas.getByText("Drink Tokens · Show Day 2")).toBeVisible();
    await expect(canvas.getByText(/to another attendee/i)).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: /Load more/i }),
    ).toBeVisible();
  },
};

/** Regression coverage for the editable title/email header geometry. */
export const EditableHeaderResting: Story = {
  args: {
    data: EDITABLE_HEADER_SAMPLE,
    editing: EDITING_STUB,
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
};

/** Regression coverage for the editable title/email header geometry. */
export const EditableHeader: Story = {
  ...EditableHeaderResting,
  play: async ({ canvas, canvasElement }) => {
    await canvasElement.ownerDocument.fonts.ready;
    const email = canvas.getByText("ariekanarie@gmail.com");
    const displayId = canvas.getByText("GST-91");
    const nameTrigger = canvas.getByRole("button", { name: /arie kanarie/i });
    const emailTrigger = canvas.getByRole("button", { name: /edit email/i });
    const overviewTab = canvas.getByRole("tab", { name: "Overview" });
    await expect(email).toBeVisible();
    await waitFor(async () => {
      await expect(nameTrigger.getBoundingClientRect().width).toBeGreaterThan(
        120,
      );
    });
    await expect(email.scrollWidth <= email.clientWidth + 1).toBe(true);

    const emailTextLeft = email.getBoundingClientRect().left;
    const emailTextTop = email.getBoundingClientRect().top;
    const emailTextWidth = email.getBoundingClientRect().width;
    const overviewTop = overviewTab.getBoundingClientRect().top;
    await userEvent.click(emailTrigger);
    const emailInput = canvas.getByDisplayValue(
      "ariekanarie@gmail.com",
    ) as HTMLInputElement;
    await waitFor(async () => {
      await expect(emailInput.scrollLeft).toBeLessThan(1);
    });
    const emailInputStyle =
      canvasElement.ownerDocument.defaultView?.getComputedStyle(emailInput);
    const emailInputContentLeft =
      emailInput.getBoundingClientRect().left +
      Number.parseFloat(emailInputStyle?.borderLeftWidth ?? "0") +
      Number.parseFloat(emailInputStyle?.paddingLeft ?? "0");
    const emailInputContentTop =
      emailInput.getBoundingClientRect().top +
      Number.parseFloat(emailInputStyle?.borderTopWidth ?? "0") +
      Number.parseFloat(emailInputStyle?.paddingTop ?? "0");
    await expect(Math.abs(emailInputContentLeft - emailTextLeft)).toBeLessThan(
      2,
    );
    await expect(Math.abs(emailInputContentTop - emailTextTop)).toBeLessThan(
      0.5,
    );
    await expect(emailInput.getBoundingClientRect().width).toBeGreaterThan(
      emailTextWidth + 8,
    );
    await expect(emailInput.getBoundingClientRect().width).toBeLessThan(
      emailTextWidth + 40,
    );
    await expect(emailInputStyle?.borderTopWidth).toBe("1px");
    await expect(
      Math.abs(overviewTab.getBoundingClientRect().top - overviewTop),
    ).toBeLessThan(1);
    await userEvent.keyboard("{Escape}");
    await waitFor(async () => {
      await expect(
        canvas.getByRole("button", { name: /edit email/i }),
      ).toBeVisible();
    });
    const refreshedEmailTrigger = canvas.getByRole("button", {
      name: /edit email/i,
    });
    await expect(canvasElement.ownerDocument.activeElement).not.toBe(
      refreshedEmailTrigger,
    );

    const nameText = nameTrigger.querySelector("span");
    const displayIdLeft = displayId.getBoundingClientRect().left;
    const nameTextLeft = nameText?.getBoundingClientRect().left ?? 0;
    const nameTextTop = nameText?.getBoundingClientRect().top ?? 0;
    const emailTop = refreshedEmailTrigger.getBoundingClientRect().top;
    const overviewTopBeforeTitle = overviewTab.getBoundingClientRect().top;
    await userEvent.click(nameTrigger);
    await waitFor(async () => {
      await expect(canvas.getByDisplayValue("Arie Kanarie")).toBeVisible();
    });
    const titleInput = canvas.getByDisplayValue("Arie Kanarie");
    const titleInputStyle =
      canvasElement.ownerDocument.defaultView?.getComputedStyle(titleInput);
    const titleInputContentLeft =
      titleInput.getBoundingClientRect().left +
      Number.parseFloat(titleInputStyle?.borderLeftWidth ?? "0") +
      Number.parseFloat(titleInputStyle?.paddingLeft ?? "0");
    const titleInputContentTop =
      titleInput.getBoundingClientRect().top +
      Number.parseFloat(titleInputStyle?.borderTopWidth ?? "0") +
      Number.parseFloat(titleInputStyle?.paddingTop ?? "0");
    await expect(titleInputStyle?.fontSize).toBe("20px");
    await expect(titleInputStyle?.borderTopWidth).toBe("1px");
    // 2px tolerates browser subpixel rounding on a sub-1px misalignment.
    await expect(Math.abs(titleInputContentLeft - nameTextLeft)).toBeLessThan(
      2,
    );
    await expect(Math.abs(titleInputContentTop - nameTextTop)).toBeLessThan(2);
    await expect(
      Math.abs(refreshedEmailTrigger.getBoundingClientRect().top - emailTop),
    ).toBeLessThan(1);
    await expect(
      Math.abs(
        overviewTab.getBoundingClientRect().top - overviewTopBeforeTitle,
      ),
    ).toBeLessThan(1);

    const shiftedBy = Math.abs(
      displayId.getBoundingClientRect().left - displayIdLeft,
    );
    // Input is slightly wider than preview (border + px-1.5 vs p-1); guard
    // against larger regressions while tolerating a ~3px reflow.
    await expect(shiftedBy).toBeLessThan(4);
    await expect(email.scrollWidth <= email.clientWidth + 1).toBe(true);
  },
};

/** Regression coverage for short editable header values retaining minimum width. */
export const EditableHeaderShortValues: Story = {
  args: {
    data: SHORT_EDITABLE_HEADER_SAMPLE,
    editing: EDITING_STUB,
  },
  parameters: { viewport: { defaultViewport: "mobileLg" } },
  play: async ({ canvas, canvasElement }) => {
    await canvasElement.ownerDocument.fonts.ready;
    const nameTrigger = canvas.getByRole("button", { name: /gijs min/i });
    const emailTrigger = canvas.getByRole("button", { name: /edit email/i });
    // Name hugs its content (minWidth=3rem floor); guard that it renders at
    // content-natural width, not a collapsed click target.
    await expect(nameTrigger.getBoundingClientRect().width).toBeGreaterThan(80);
    // Email floors at minWidth=10rem (160px).
    await expect(emailTrigger.getBoundingClientRect().width).toBeGreaterThan(
      158,
    );
  },
};

/**
 * Overview with empty items / remarks / related: each section drops its header
 * add button and renders the empty-state card (muted label + add button) in
 * place of the list.
 */
export const EmptySections: Story = {
  args: { data: EMPTY_SECTIONS_SAMPLE },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No assigned items")).toBeVisible();
    await expect(canvas.getByText("No remarks")).toBeVisible();
    await expect(canvas.getByText("No related attendees")).toBeVisible();
    // The add action lives in the card (these labels are unique to the cards).
    await expect(
      canvas.getByRole("button", { name: "Add remark" }),
    ).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Add" })).toBeVisible();
  },
};

/** Overview without activity logs: omit the latest-history card entirely. */
export const EmptyHistory: Story = {
  args: { data: EMPTY_HISTORY_SAMPLE },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("Latest history")).toBeNull();
    await expect(
      canvas.queryByRole("button", { name: /View full history/i }),
    ).toBeNull();
  },
};

/** Remarks tab, read-only with no remarks — the muted "No remarks" card shows. */
export const EmptyRemarksTab: Story = {
  args: { data: EMPTY_SECTIONS_SAMPLE, defaultTab: "remarks" },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No remarks")).toBeVisible();
  },
};

/**
 * Overview with > 5 remarks and > 5 history: the latest-remarks and
 * latest-history cards cap their previews and surface "View all remarks" /
 * "View full history".
 */
export const OverviewManyRemarks: Story = {
  args: { data: MANY_NOTES_SAMPLE },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("button", { name: /View all remarks/i }),
    ).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: /View full history/i }),
    ).toBeVisible();
  },
};

/** Related attendees with manage permission: per-row ellipsis Edit/Remove menu. */
export const RelatedManage: Story = {
  args: { relatedEditing: MOCK_RELATED_EDITING },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", { name: /manage marcus brandt/i }),
    );
    await screen.findByRole("menuitem", { name: "Edit" });
    await screen.findByRole("menuitem", { name: "Remove" });
  },
};
