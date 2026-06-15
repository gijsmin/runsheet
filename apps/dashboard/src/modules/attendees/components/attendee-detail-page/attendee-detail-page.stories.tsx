import { SidebarProvider } from "@runsheet/ui/components/ui/sidebar";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";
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
import { AttendeeDetailPageSidebar } from "./attendee-detail-page-sidebar";

/** Sample with no items / notes / related — exercises the empty-state cards. */
const EMPTY_SECTIONS_SAMPLE: typeof ATTENDEE_DETAIL_SAMPLE = {
  ...ATTENDEE_DETAIL_SAMPLE,
  assignedItems: [],
  notes: [],
  related: [],
};

const EMPTY_HISTORY_SAMPLE: typeof ATTENDEE_DETAIL_SAMPLE = {
  ...ATTENDEE_DETAIL_SAMPLE,
  history: [],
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

/** Builds one date allocation with N approved + M pending synthetic copies. */
const buildAllocation = (over: {
  itemId: string;
  eventDateId: string | null;
  label: string | null;
  approved: number;
  pending?: number;
  startsAt?: string | null;
  isShowDay?: boolean;
}): AssignedItemAllocation => {
  const pending = over.pending ?? 0;
  const slug = over.eventDateId ?? "nd";
  const records = [
    ...Array.from({ length: over.approved }, (_, i) => ({
      id: `${over.itemId}-${slug}-a${i}`,
      status: "APPROVED" as const,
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
    status: pendingCount > 0 ? "pending" : "approved",
    allocations: over.allocations,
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
  itemDateOptionsByItemId: ITEM_DATE_OPTIONS,
  onSaveAllocations: async () => true,
  onRemoveGroup: async () => true,
  onApprove: async () => true,
  onDecline: async () => true,
  onRevoke: async () => true,
} satisfies NonNullable<AttendeeDetailPageProps["itemEditing"]>;

// Six internal remarks (> the overview cap of 5) → exercises "View all remarks".
const MANY_NOTES_SAMPLE: typeof ATTENDEE_DETAIL_SAMPLE = {
  ...ATTENDEE_DETAIL_SAMPLE,
  notes: Array.from({ length: 6 }, (_, i) => ({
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
  notes: [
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
const MOCK_NOTES_EDITING = {
  canCreate: true,
  canManage: true,
  busy: false,
  onCreate: async () => true,
  onUpdate: async () => true,
  onDelete: async () => true,
} satisfies NonNullable<AttendeeDetailPageProps["notesEditing"]>;

/** Fresh create+edit+delete context with spies for interaction assertions. */
const makeNotesEditing = () =>
  ({
    canCreate: true,
    canManage: true,
    busy: false,
    onCreate: fn(async () => true),
    onUpdate: fn(async () => true),
    onDelete: fn(async () => true),
  }) satisfies NonNullable<AttendeeDetailPageProps["notesEditing"]>;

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

const AttendeeDetailStoryFrame = (args: AttendeeDetailPageProps) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  return (
    <div className="grid h-svh overflow-hidden grid-cols-[236px_1fr] bg-sb-bg text-foreground max-lg:grid-cols-1">
      <AttendeeDetailPageSidebar open={sidebarOpen} />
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
    <AttendeeDetailPageSidebar open={false} />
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
const meta = {
  title: "Dashboard/Attendees/AttendeeDetailPage",
  component: AttendeeDetailPage,
  // Stories render the approved static fixture directly (no app routing/data).
  args: { data: ATTENDEE_DETAIL_SAMPLE, listContext: STORY_LIST_CONTEXT },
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
    // Tab bar with counts.
    await expect(canvas.getByRole("tab", { name: "Overview" })).toBeVisible();
    // Items badge is the distinct item-type count (4 parent groups), not the
    // 8 unit copies — the "4 items · 8 units" split lives inside the tab.
    await expect(canvas.getByRole("tab", { name: /Items\s*4/ })).toBeVisible();
    // Latest-history card uses the shared activity display (parsed labels) and
    // caps at 5 — the 7th entry's "to another attendee" is not shown here.
    await expect(canvas.getByText("Drink Tokens · Show Day 2")).toBeVisible();
    await expect(canvas.queryByText(/to another attendee/i)).toBeNull();
    await expectRecordSummaryValuesRightAligned(canvasElement);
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
    await expect(canvas.getByRole("tab", { name: /Items\s*4/ })).toBeVisible();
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

/** Items tab — grouped by date (date groups + General) with the summary line. */
export const ItemsTab: Story = {
  args: { defaultTab: "items" },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(/4 items · 8 units · 6 approved · 2 pending/),
    ).toBeVisible();
    // Grouped by the date each item applies to + a trailing General group.
    await expect(canvas.getByText("Show Day 1")).toBeVisible();
    await expect(canvas.getByText("General")).toBeVisible();
    // Meal voucher applies to both show days → one row per date (quantity prefixed).
    await expect(canvas.getAllByText("2× Meal voucher").length).toBe(2);
    // Only 4 item types → the filter bar stays hidden (a short list scans fine).
    await expect(canvas.queryByText("All statuses")).toBeNull();
  },
};

/**
 * Many assigned copies (GST-91): Drink Tokens is ONE parent row with two date
 * chips ([11× Show Day 1] [10× Show Day 2]); 7 parent groups exceed the overview
 * cap, so the overview shows the first 6 + "View all items". Static — no API.
 */
export const ManyItems: Story = {
  args: { data: MANY_ITEMS_SAMPLE },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas }) => {
    // The same item on two dates renders once per date group, with the per-date
    // quantity prefixed onto the name (not a date chip).
    await expect(canvas.getByText("11× Drink Tokens")).toBeVisible();
    await expect(canvas.getByText("10× Drink Tokens")).toBeVisible();
    // Non-date-specific items fall into the trailing General group.
    await expect(canvas.getByText("General")).toBeVisible();
    // Items badge = the 7 distinct item types (parent rows), not the 33 copies.
    await expect(canvas.getByRole("tab", { name: /Items\s*7/ })).toBeVisible();
    // The grouped Overview lists every group — no "View all items" cap.
    await expect(
      canvas.queryByRole("button", { name: /View all items/i }),
    ).toBeNull();
  },
};

/** ManyItems on the Items tab: grouped by date + summary line + filter bar. */
export const ManyItemsTab: Story = {
  args: { data: MANY_ITEMS_SAMPLE, defaultTab: "items" },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByText(/7 items · 33 units · 32 approved · 1 pending/),
    ).toBeVisible();
    // Drink Tokens spans two show days → one row per date, quantity prefixed.
    await expect(canvas.getByText("11× Drink Tokens")).toBeVisible();
    await expect(canvas.getByText("10× Drink Tokens")).toBeVisible();
    // Non-date-specific items land in the trailing General group.
    await expect(canvas.getByText("General")).toBeVisible();
    await expect(canvas.getByText("Crew Shirt")).toBeVisible();
  },
};

/** ManyItems on mobile: grouped rows stay full-width and readable. */
export const ManyItemsMobile: Story = {
  args: { data: MANY_ITEMS_SAMPLE },
  parameters: MOBILE_VIEWPORT_PARAMETERS,
  play: async ({ canvasElement }) => {
    await expectMobileOverviewSectionsToFill(canvasElement);
  },
};

/**
 * Overview grouped by date (the target design): build-up groups (neutral dot)
 * first by start date, then show-day groups (brand dot), then a trailing General
 * group. Day Crew Pass spans four build-up days → one row under each. Quantity is
 * prefixed onto the name only when > 1; read-only rows have no expand chevron,
 * chips, or steppers.
 */
export const OverviewGrouped: Story = {
  args: { data: OVERVIEW_GROUPED_SAMPLE },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas }) => {
    // Date groups + a trailing General group with its right-aligned helper.
    await expect(canvas.getByText("Build-up Day 1")).toBeVisible();
    await expect(canvas.getByText("General")).toBeVisible();
    await expect(canvas.getByText("Not tied to a specific date")).toBeVisible();
    // Quantity prefix only when > 1 (Day Crew Pass count 1 → bare name).
    await expect(canvas.getByText("10× Drink Tokens")).toBeVisible();
    // The same item renders once under each of its build-up days.
    await expect(canvas.getAllByText("Day Crew Pass").length).toBeGreaterThan(
      1,
    );
    // No flat-list / cap affordances in the grouped Overview.
    await expect(
      canvas.queryByRole("button", { name: /View all items/i }),
    ).toBeNull();
  },
};

/** Grouped Overview on mobile: headers + badges stay readable. */
export const OverviewGroupedMobile: Story = {
  args: { data: OVERVIEW_GROUPED_SAMPLE },
  parameters: MOBILE_VIEWPORT_PARAMETERS,
  play: async ({ canvasElement }) => {
    await expectMobileOverviewSectionsToFill(canvasElement);
  },
};

/**
 * Editable per-date rows (mock no-op handlers — no live API): each item appears
 * once per date, and expanding a per-date row reveals a single quantity stepper
 * for that date. The More menu carries the per-date lifecycle + both remove
 * scopes (never "Edit quantity"). Editing the stepper stages a draft → Save.
 */
export const EditableItems: Story = {
  args: {
    data: MANY_ITEMS_SAMPLE,
    itemEditing: MOCK_ITEM_EDITING,
    defaultTab: "items",
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas }) => {
    // Expanding Drink Tokens on Show Day 1 reveals exactly one stepper (that date).
    await userEvent.click(
      canvas.getByRole("button", {
        name: "Expand Drink Tokens on Show Day 1",
      }),
    );
    const increaseButtons = await canvas.findAllByRole("button", {
      name: "Increase quantity",
    });
    await expect(increaseButtons).toHaveLength(1);
    await canvas.findByRole("button", { name: "Done" });

    // The per-date More menu offers both remove scopes (Drink spans two dates),
    // never "Edit quantity".
    await userEvent.click(
      canvas.getByRole("button", {
        name: "More actions for Drink Tokens on Show Day 1",
      }),
    );
    await screen.findByRole("menuitem", { name: "Remove from this date" });
    await screen.findByRole("menuitem", { name: "Remove from all dates" });
    await expect(
      screen.queryByRole("menuitem", { name: "Edit quantity" }),
    ).toBeNull();
    await userEvent.keyboard("{Escape}");

    // Editing the stepper stages a draft → Save; Save calls the mock and collapses.
    const firstIncrease = increaseButtons[0];
    if (!firstIncrease) return;
    await userEvent.click(firstIncrease);
    await userEvent.click(
      await canvas.findByRole("button", { name: "Save changes" }),
    );
    await waitFor(async () => {
      await expect(
        canvas.queryByRole("button", { name: "Increase quantity" }),
      ).toBeNull();
    });
  },
};

/** A single-date item's row offers one plain "Remove" — no "Remove from all dates". */
export const ItemsSingleDateRemove: Story = {
  args: {
    data: MANY_ITEMS_SAMPLE,
    itemEditing: MOCK_ITEM_EDITING,
    defaultTab: "items",
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas }) => {
    // VIP Wristband applies to a single date → one "Remove", no all-dates scope.
    await userEvent.click(
      canvas.getByRole("button", {
        name: "More actions for VIP Wristband on Show Day 1",
      }),
    );
    await screen.findByRole("menuitem", { name: "Remove" });
    await expect(
      screen.queryByRole("menuitem", { name: "Remove from all dates" }),
    ).toBeNull();
  },
};

/** Expanded per-date row: one stepper for that date (Drink Tokens on Show Day 1). */
export const ManyItemsExpanded: Story = {
  args: {
    data: MANY_ITEMS_SAMPLE,
    itemEditing: MOCK_ITEM_EDITING,
    defaultTab: "items",
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", {
        name: "Expand Drink Tokens on Show Day 1",
      }),
    );
    // Per-date row → a single stepper, scoped to that date.
    const steppers = await canvas.findAllByRole("button", {
      name: "Increase quantity",
    });
    await expect(steppers).toHaveLength(1);
  },
};

/**
 * Expanded per-date row on mobile (Items tab): the in-row editor stays full-width
 * + readable. The expandable editor lives on the Items tab.
 */
export const ManyItemsExpandedMobile: Story = {
  args: {
    data: MANY_ITEMS_SAMPLE,
    itemEditing: MOCK_ITEM_EDITING,
    defaultTab: "items",
  },
  parameters: MOBILE_VIEWPORT_PARAMETERS,
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", {
        name: "Expand Drink Tokens on Show Day 1",
      }),
    );
    await expect(
      (await canvas.findAllByRole("button", { name: "Increase quantity" }))
        .length,
    ).toBeGreaterThan(0);
  },
};

/**
 * Expanded row, clean: the footer offers Done (no Save changes yet) and there is
 * no in-row Add date(s) control — adding an item to a date lives in Assign item.
 */
export const ExpandedClean: Story = {
  args: {
    data: MANY_ITEMS_SAMPLE,
    itemEditing: MOCK_ITEM_EDITING,
    defaultTab: "items",
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", {
        name: "Expand Drink Tokens on Show Day 1",
      }),
    );
    await canvas.findByRole("button", { name: "Done" });
    await expect(
      canvas.queryByRole("combobox", { name: /Add date/i }),
    ).toBeNull();
    await expect(
      canvas.queryByRole("button", { name: "Save changes" }),
    ).toBeNull();
  },
};

/**
 * Expanded row, dirty: bumping the date's quantity swaps the footer to Cancel +
 * Save changes (Done is gone).
 */
export const ExpandedDirty: Story = {
  args: {
    data: MANY_ITEMS_SAMPLE,
    itemEditing: MOCK_ITEM_EDITING,
    defaultTab: "items",
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", {
        name: "Expand Drink Tokens on Show Day 1",
      }),
    );
    const increases = await canvas.findAllByRole("button", {
      name: "Increase quantity",
    });
    const first = increases[0];
    if (!first) return;
    await userEvent.click(first);
    await canvas.findByRole("button", { name: "Save changes" });
    await canvas.findByRole("button", { name: "Cancel" });
    await expect(canvas.queryByRole("button", { name: "Done" })).toBeNull();
  },
};

/**
 * Expanded row, "Will remove": dropping the single copy on this date to 0 keeps
 * the row visible, marked Will remove, until Save persists the removal.
 */
export const ExpandedWillRemove: Story = {
  args: {
    data: MANY_ITEMS_SAMPLE,
    itemEditing: MOCK_ITEM_EDITING,
    defaultTab: "items",
  },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", {
        name: "Expand VIP Wristband on Show Day 1",
      }),
    );
    // VIP Wristband has a single copy on Show Day 1 → one decrement stages removal.
    await userEvent.click(
      await canvas.findByRole("button", { name: "Decrease quantity" }),
    );
    await expect(canvas.getByText("Will remove")).toBeVisible();
    await canvas.findByRole("button", { name: "Save changes" });
  },
};

/** Expanded row, dirty, on mobile (Items tab): the editor + dirty footer stay full-width. */
export const ExpandedDirtyMobile: Story = {
  args: {
    data: MANY_ITEMS_SAMPLE,
    itemEditing: MOCK_ITEM_EDITING,
    defaultTab: "items",
  },
  parameters: MOBILE_VIEWPORT_PARAMETERS,
  play: async ({ canvas }) => {
    await userEvent.click(
      canvas.getByRole("button", {
        name: "Expand Drink Tokens on Show Day 1",
      }),
    );
    const increases = await canvas.findAllByRole("button", {
      name: "Increase quantity",
    });
    const first = increases[0];
    if (!first) return;
    await userEvent.click(first);
    await canvas.findByRole("button", { name: "Save changes" });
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
    // Meal voucher applies to two show days, so it renders once per date group
    // with the per-date quantity prefixed ("2× Meal voucher"); take the first.
    const mealVoucher = canvas.getAllByText("2× Meal voucher")[0];
    await expect(mealVoucher).not.toBeUndefined();
    if (!mealVoucher) return;
    const assignedItemRow = closestMatching(mealVoucher, (candidate) =>
      candidate.className.includes("hover:bg-gray-50"),
    );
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

    await expect(assignedItemRow).not.toBeNull();
    await expect(customFieldRow).not.toBeNull();
    await expect(relatedRow).not.toBeNull();
    if (!assignedItemRow || !customFieldRow || !relatedRow) return;

    await expectHoverBackgroundClass(assignedItemRow, "assigned item row");
    await expectHoverBackgroundClass(customFieldRow, "custom field row");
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
  args: { data: LONG_ASSIGNED_ITEMS_SAMPLE, defaultTab: "items" },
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
  args: { data: LONG_ASSIGNED_ITEMS_SAMPLE, defaultTab: "items" },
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
    defaultTab: "notes",
    notesEditing: MOCK_NOTES_EDITING,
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

    // Tab count badge: the active tab uses the brand-soft fill; inactive stays muted.
    const remarksTab = canvas.getByRole("tab", { name: /Remarks/ });
    const itemsTab = canvas.getByRole("tab", { name: /Items/ });
    const remarksBadge = remarksTab.querySelector(
      'span[class*="rounded-full"]',
    );
    const itemsBadge = itemsTab.querySelector('span[class*="rounded-full"]');
    await expect(remarksBadge?.className).toContain("bg-brand-soft");
    await expect(itemsBadge?.className).toContain("bg-surface-3");
  },
};

/** Remarks tab full list (> overview cap): composer + every remark. */
export const RemarksTabMany: Story = {
  args: {
    data: MANY_NOTES_SAMPLE,
    defaultTab: "notes",
    notesEditing: MOCK_NOTES_EDITING,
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
  args: { defaultTab: "notes", notesEditing: makeNotesEditing() },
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
      await expect(args.notesEditing?.onCreate).toHaveBeenCalledWith(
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
    defaultTab: "notes",
    notesEditing: makeNotesEditing(),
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
      await expect(args.notesEditing?.onUpdate).toHaveBeenCalled();
    });
  },
};

/** Manager delete flow: pencil → Delete → confirm dialog calls the delete handler. */
export const RemarksDelete: Story = {
  args: {
    data: REMARKS_SAMPLE,
    defaultTab: "notes",
    notesEditing: makeNotesEditing(),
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
      await expect(args.notesEditing?.onDelete).toHaveBeenCalled();
    });
  },
};

/** Remarks tab on mobile: header, composer, and cards stack full-width. */
export const RemarksTabMobile: Story = {
  args: {
    data: REMARKS_SAMPLE,
    defaultTab: "notes",
    notesEditing: MOCK_NOTES_EDITING,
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
    await expect(Math.abs(titleInputContentLeft - nameTextLeft)).toBeLessThan(
      0.5,
    );
    await expect(Math.abs(titleInputContentTop - nameTextTop)).toBeLessThan(
      0.5,
    );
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
    await expect(shiftedBy).toBeLessThan(0.5);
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
  play: async ({ canvas }) => {
    const nameTrigger = canvas.getByRole("button", { name: /gijs min/i });
    const emailTrigger = canvas.getByRole("button", { name: /edit email/i });
    await expect(nameTrigger.getBoundingClientRect().width).toBeGreaterThan(
      110,
    );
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
    // The add action lives in the card (these labels are unique to the cards;
    // the page header keeps its own "Assign item" quick action).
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
  args: { data: EMPTY_SECTIONS_SAMPLE, defaultTab: "notes" },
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

/**
 * Items tab filtering: searching narrows the grouped rows; a no-match search
 * shows the empty filtered state. The Overview is never filtered.
 */
export const ItemsTabFiltering: Story = {
  args: { data: MANY_ITEMS_SAMPLE, defaultTab: "items" },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvas, canvasElement }) => {
    // Select triggers render their labels (Base UI `items` map), never the raw
    // value ("all") or the "__all__" sentinel.
    await expect(canvas.getByText("All statuses")).toBeVisible();
    await expect(canvas.getByText("All categories")).toBeVisible();
    await expect(canvas.getByText("All dates")).toBeVisible();

    const search = canvas.getByRole("textbox", {
      name: /search assigned items/i,
    });

    // Toolbar alignment: the search input and the filter triggers share one
    // height (both h-8). Loose tolerance to ignore sub-pixel rendering.
    const trigger = canvasElement.querySelector<HTMLElement>(
      '[data-slot="select-trigger"]',
    );
    await expect(trigger).not.toBeNull();
    if (trigger) {
      await expect(
        Math.abs(
          search.getBoundingClientRect().height -
            trigger.getBoundingClientRect().height,
        ),
      ).toBeLessThanOrEqual(2);
    }

    await userEvent.type(search, "drink");
    await waitFor(async () => {
      // Drink Tokens spans two show days → quantity-prefixed per-date rows.
      await expect(canvas.getByText("11× Drink Tokens")).toBeVisible();
      await expect(canvas.queryByText("Crew Shirt")).toBeNull();
    });

    await userEvent.clear(search);
    await userEvent.type(search, "zzzzz");
    await expect(
      await canvas.findByText("No items match these filters."),
    ).toBeVisible();

    // Clear filters (shown once a filter is active) restores the full list.
    await userEvent.click(
      canvas.getByRole("button", { name: "Clear filters" }),
    );
    await waitFor(async () => {
      await expect(canvas.getByText("Crew Shirt")).toBeVisible();
      await expect(
        canvas.queryByText("No items match these filters."),
      ).toBeNull();
    });
  },
};

/**
 * Items filter bar on mobile: the search input is full-width and the status /
 * category / date filters drop to a compact, horizontally-scrollable chip row
 * underneath (content-sized, not full-width stacked selects) so the list starts
 * higher. 390px CSS width.
 */
export const ItemsTabFilteringMobile: Story = {
  args: { data: MANY_ITEMS_SAMPLE, defaultTab: "items" },
  parameters: MOBILE_VIEWPORT_PARAMETERS,
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText("All statuses")).toBeVisible();
    await expect(canvas.getByText("All categories")).toBeVisible();

    const search = canvas.getByRole("textbox", {
      name: /search assigned items/i,
    });
    const content = canvasElement.querySelector<HTMLElement>(
      '[data-component="AttendeeDetailContent"]',
    );
    await expect(content).not.toBeNull();
    if (!content) return;
    const contentWidth = content.getBoundingClientRect().width;

    // The search owns its own row at (near) full content width…
    await expect(search.getBoundingClientRect().width).toBeGreaterThan(
      contentWidth * 0.8,
    );
    // …while each filter is a compact, content-sized chip (not a full-width
    // select), so the row stays short and the list starts higher.
    const trigger = canvasElement.querySelector<HTMLElement>(
      '[data-slot="select-trigger"]',
    );
    await expect(trigger).not.toBeNull();
    if (!trigger) return;
    await expect(trigger.getBoundingClientRect().width).toBeLessThan(
      contentWidth * 0.6,
    );
  },
};

/**
 * Items tab, active filter: choosing a status (Approved) reflects the selection
 * in its trigger and tints it with the shared brand-soft active-filter treatment
 * (the same convention as the workspace multi-select filters).
 */
export const ItemsTabFilterActive: Story = {
  args: { data: MANY_ITEMS_SAMPLE, defaultTab: "items" },
  parameters: { viewport: { defaultViewport: "desktopLg" } },
  play: async ({ canvasElement }) => {
    const statusTrigger = canvasElement.querySelector<HTMLElement>(
      '[data-slot="select-trigger"][aria-label="Filter by status"]',
    );
    await expect(statusTrigger).not.toBeNull();
    if (!statusTrigger) return;
    await expect(statusTrigger.textContent).toContain("All statuses");

    await userEvent.click(statusTrigger);
    // The Select popup portals to the document body → query via `screen`.
    await userEvent.click(
      await screen.findByRole("option", { name: "Approved" }),
    );

    // The trigger now reflects the active selection (no longer "All statuses").
    await waitFor(async () => {
      await expect(statusTrigger.textContent).toContain("Approved");
    });
    await expect(statusTrigger.textContent).not.toContain("All statuses");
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
