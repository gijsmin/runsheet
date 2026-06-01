import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRef } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { StatusCircle } from "../components/data-display/status-circle";
import {
  DataTable,
  type DataTableColumnDef,
  type DataTableGroupMeta,
  type DataTableGroupTone,
  useDataTable,
} from "./index";

type DemoStatus = "pending" | "approved" | "declined";

type DemoRow = {
  id: string;
  displayId: string;
  name: string;
  status: DemoStatus;
};

// Group order, labels, counts, tone, and icon are all supplied by the consumer.
// DataTable has no knowledge of these statuses (the Task 09b boundary).
const GROUP_ORDER: DemoStatus[] = ["pending", "approved", "declined"];

const GROUP_LABELS: Record<DemoStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  declined: "Declined",
};

const GROUP_TONE: Record<DemoStatus, DataTableGroupTone> = {
  pending: "warning",
  approved: "success",
  declined: "danger",
};

const NAMES = [
  "Ada Lovelace",
  "Bo Diddley",
  "Cy Young",
  "Dana Scully",
  "Eli Whitney",
  "Fay Wray",
];

/** Deterministic mock rows spread across the three demo statuses. */
const makeRows = (count: number): DemoRow[] =>
  Array.from({ length: count }, (_, index) => {
    const status = GROUP_ORDER[index % GROUP_ORDER.length] ?? "pending";
    const name = NAMES[index % NAMES.length] ?? "Attendee";
    return {
      id: `att-${index}`,
      displayId: `EVT-${index + 1}`,
      name: `${name} ${index + 1}`,
      status,
    };
  });

const columns: DataTableColumnDef<DemoRow>[] = [
  {
    id: "displayId",
    header: "ID",
    width: "88px",
    cell: ({ row }) => (
      <span className="font-mono text-text-3 text-xs">{row.displayId}</span>
    ),
  },
  {
    id: "name",
    header: "Name",
    cell: ({ row }) => <span className="truncate">{row.name}</span>,
  },
];

/**
 * Story harness: owns the scroll container ref and the data-table instance, and
 * passes a domain-neutral `grouping` config. Mirrors how a real consumer (the
 * attendees surface, Task 10) wires generic grouping — config only, no fetching
 * and no status semantics inside the table.
 */
const GroupedTable = ({
  rowCount,
  collapsible = true,
  virtualized = true,
  showEmptyGroups = false,
  groupCounts,
}: {
  rowCount: number;
  collapsible?: boolean;
  virtualized?: boolean;
  showEmptyGroups?: boolean;
  groupCounts?: Partial<Record<DemoStatus, number>>;
}) => {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const rows = makeRows(rowCount);

  const getGroupMeta = (groupKey: string): DataTableGroupMeta => {
    const status = groupKey as DemoStatus;
    return {
      count:
        groupCounts?.[status] ??
        rows.filter((row) => row.status === status).length,
      tone: GROUP_TONE[status],
      icon: <StatusCircle status={status} />,
    };
  };

  const table = useDataTable<DemoRow>({
    name: "grouped-demo",
    rows,
    columns,
    totalCount: rowCount,
    getRowId: (row) => row.id,
    rowClassName: "h-9 min-h-9 px-5 py-0 text-xs",
    virtualization: virtualized
      ? {
          enabled: true,
          estimateRowHeight: 36,
          estimateGroupHeaderHeight: 44,
          overscan: 12,
          scrollContainerRef,
          resultSetKey: "all",
        }
      : undefined,
    grouping: {
      enabled: true,
      collapsible,
      getGroupKey: (row) => row.status,
      groupOrder: GROUP_ORDER,
      getGroupLabel: (groupKey) => GROUP_LABELS[groupKey as DemoStatus],
      getGroupMeta,
      showEmptyGroups,
    },
  });

  return (
    <DataTable.Root instance={table} variant="full" className="gap-0">
      <div
        ref={scrollContainerRef}
        data-testid="scroll-container"
        className="h-[480px] overflow-auto rounded-lg border border-border"
      >
        <DataTable.Body>
          <DataTable.Table />
        </DataTable.Body>
      </div>
      <DataTable.Footer className="px-1 py-2 text-text-3 text-xxs">
        Grouped view of {rowCount.toLocaleString()} attendees by status.
      </DataTable.Footer>
    </DataTable.Root>
  );
};

const meta = {
  title: "UI/Data Display/DataTableGrouping",
  component: GroupedTable,
  parameters: { layout: "padded" },
  args: {
    rowCount: 60,
    collapsible: true,
    virtualized: true,
    showEmptyGroups: false,
  },
} satisfies Meta<typeof GroupedTable>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * Collapsible grouped sections with counts; toggling collapses child rows.
 * Rendered non-virtualized so the interaction asserts grouping wiring + a11y
 * directly (virtualization positioning is covered by the virtualization story;
 * the flatten/collapse logic itself is covered by `lib/grouping.test.ts`).
 */
export const Collapsible: Story = {
  args: { rowCount: 12, collapsible: true, virtualized: false },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    // All three group headers render in groupOrder, each as a collapse toggle.
    const headers = await canvas.findAllByRole("button", { expanded: true });
    expect(headers.length).toBeGreaterThanOrEqual(3);

    const pendingHeader = headers[0];
    if (!pendingHeader) throw new Error("expected a group header toggle");
    expect(pendingHeader).toHaveAccessibleName("Pending, 4");

    // A child row of the first group is present before collapsing.
    await waitFor(() => {
      const rows = canvasElement.querySelectorAll(
        '[data-slot="data-table-generated-row"]',
      );
      expect(rows.length).toBeGreaterThan(0);
    });
    const rowsBefore = canvasElement.querySelectorAll(
      '[data-slot="data-table-generated-row"]',
    ).length;

    // Collapsing the first group via keyboard flips aria-expanded and removes
    // its rows.
    pendingHeader.focus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => {
      expect(pendingHeader).toHaveAttribute("aria-expanded", "false");
    });
    await waitFor(() => {
      const rowsAfter = canvasElement.querySelectorAll(
        '[data-slot="data-table-generated-row"]',
      ).length;
      expect(rowsAfter).toBeLessThan(rowsBefore);
    });

    // Expanding again with Space restores rows and aria-expanded.
    await userEvent.keyboard(" ");
    await waitFor(() => {
      expect(pendingHeader).toHaveAttribute("aria-expanded", "true");
    });
  },
};

/** Static (non-virtualized) grouped list to eyeball header rhythm + tints. */
export const Static: Story = {
  args: { rowCount: 12, virtualized: false },
};

/** Non-collapsible grouping: headers are plain (no toggle), all rows visible. */
export const NonCollapsible: Story = {
  args: { rowCount: 12, collapsible: false, virtualized: false },
};

/**
 * Facet-count groups with no loaded rows. This matches the attendee case where
 * the server can return counts for sections before the current page has a row
 * in every status.
 */
export const EmptyGroups: Story = {
  args: {
    rowCount: 0,
    collapsible: true,
    virtualized: false,
    showEmptyGroups: true,
    groupCounts: { pending: 3, approved: 0, declined: 0 },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const headers = await canvas.findAllByRole("button", { expanded: true });

    expect(headers).toHaveLength(3);
    expect(headers[0]).toHaveAccessibleName("Pending, 3");
    expect(headers[1]).toHaveAccessibleName("Approved, 0");
    expect(headers[2]).toHaveAccessibleName("Declined, 0");
    expect(
      canvasElement.querySelectorAll('[data-slot="data-table-generated-row"]'),
    ).toHaveLength(0);
  },
};

/**
 * Grouped + virtualized: group headers and child rows share the 09a flattened
 * model. When the test env yields a layout only the visible window mounts;
 * without one the table falls back to rendering every row (the windowing math
 * is proven by `virtualization.test.ts`). This story asserts the grouped model
 * renders headers and rows through the virtualized path without error.
 */
export const Virtualized: Story = {
  args: { rowCount: 600, collapsible: true, virtualized: true },
  play: async ({ canvasElement }) => {
    await waitFor(() => {
      const table = canvasElement.querySelector(
        '[data-slot="data-table-generated"][data-virtualized="true"]',
      );
      expect(table).not.toBeNull();
    });
    await waitFor(() => {
      const headers = canvasElement.querySelectorAll(
        '[data-slot="data-table-group-header"]',
      );
      const rows = canvasElement.querySelectorAll(
        '[data-slot="data-table-generated-row"]',
      );
      expect(headers.length).toBeGreaterThan(0);
      expect(rows.length).toBeGreaterThan(0);
    });
  },
};
