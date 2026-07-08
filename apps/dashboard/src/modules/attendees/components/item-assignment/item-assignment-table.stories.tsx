import { Button } from "@runsheet/ui/components/ui/button";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { MoreHorizontalIcon } from "lucide-react";
import { useState } from "react";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";
import type {
  AssignableItemOption,
  EventDateOption,
} from "@/modules/attendees/lib/assigned-items-types";
import type { AssignedItemGroup } from "@/modules/attendees/lib/attendee-detail-items";
import { buildAssignedItemsAllocationMatrix } from "@/modules/attendees/lib/item-assignment/allocation-matrix";
import { stagedQuantitySource } from "@/modules/attendees/lib/item-assignment/create-item-assignment";
import {
  buildItemAssignmentTable,
  cellKey,
} from "@/modules/attendees/lib/item-assignment/item-assignment-table";
import { AllocationCellPopover } from "./allocation-cell-popover";
import { AllocationCellSheet } from "./allocation-cell-sheet";
import type { ItemAssignmentTableLabels } from "./item-assignment-table";
import { AssignedItemsAllocationTable } from "./item-assignment-table";

const LABELS: ItemAssignmentTableLabels = {
  itemColumn: "Item",
  eventColumn: "Event",
  eventColumnSub: "No date",
  quantityColumn: "Quantity",
  itemDateSpecific: "Date-specific",
  showDayTooltip: "Show day",
  eventDateTooltip: "Event date",
  cellUnavailable: "Not available",
};

const dateOption = (
  id: string,
  weekday: string,
  dayLabel: string,
  isShowDay = false,
): EventDateOption => ({
  id,
  label: `${weekday} ${dayLabel}`,
  weekday,
  dayLabel,
  isShowDay,
});

const SAT = dateOption("ed_sat", "SAT", "20 Jun", true);
const SUN = dateOption("ed_sun", "SUN", "21 Jun", true);
const DATES = [SAT, SUN];

const eventItem = (
  id: string,
  name: string,
  category: string,
  sortOrder: number,
): AssignableItemOption => ({
  id,
  name,
  category,
  icon: null,
  color: null,
  sortOrder,
  supportsDates: false,
  dates: [],
});

const dateItem = (
  id: string,
  name: string,
  category: string,
  dates: EventDateOption[],
  sortOrder: number,
): AssignableItemOption => ({
  id,
  name,
  category,
  icon: null,
  color: null,
  sortOrder,
  supportsDates: true,
  dates,
});

const ITEMS: AssignableItemOption[] = [
  eventItem("vip", "VIP credential", "Credential", 1),
  dateItem("band", "Backstage wristband", "Access", [SAT, SUN], 2),
  // No allocations → its date cells render an available muted "0".
  dateItem("meal", "Meal voucher", "Voucher", [SAT, SUN], 3),
];

const ref = (id: string, status: "PENDING" | "APPROVED") => ({ id, status });

const mkAlloc = (
  itemId: string,
  eventDateId: string | null,
  label: string | null,
  records: Array<["PENDING" | "APPROVED", string]>,
) => {
  const recs = records.map(([status, id]) => ref(id, status));
  const approvedCount = recs.filter((r) => r.status === "APPROVED").length;
  return {
    allocationKey: `${itemId}::${eventDateId ?? "no-date"}`,
    eventDateId,
    eventDateLabel: label,
    eventDateStartsAt: eventDateId ? "2026-06-20T00:00:00.000Z" : null,
    eventDateIsShowDay: eventDateId !== null,
    count: recs.length,
    approvedCount,
    pendingCount: recs.length - approvedCount,
    records: recs,
    lastUpdatedAt: "2026-06-11T16:20:00.000Z",
    lastUpdatedBy: "Jonas Marik",
  };
};

const mkGroup = (
  itemId: string,
  name: string,
  category: string,
  allocations: ReturnType<typeof mkAlloc>[],
): AssignedItemGroup => {
  const approvedCount = allocations.reduce((s, a) => s + a.approvedCount, 0);
  const pendingCount = allocations.reduce((s, a) => s + a.pendingCount, 0);
  return {
    groupKey: itemId,
    itemId,
    name,
    category,
    icon: null,
    color: null,
    totalCount: approvedCount + pendingCount,
    approvedCount,
    pendingCount,
    status: pendingCount > 0 ? "pending" : "approved",
    allocations,
  };
};

// vip = all approved (EVENT); band/Sat = mixed, band/Sun = all pending; meal = none.
const GROUPS: AssignedItemGroup[] = [
  mkGroup("vip", "VIP credential", "Credential", [
    mkAlloc("vip", null, null, [
      ["APPROVED", "v1"],
      ["APPROVED", "v2"],
    ]),
  ]),
  mkGroup("band", "Backstage wristband", "Access", [
    mkAlloc("band", "ed_sat", "SAT 20 Jun", [
      ["APPROVED", "b1"],
      ["PENDING", "b2"],
    ]),
    mkAlloc("band", "ed_sun", "SUN 21 Jun", [["PENDING", "b3"]]),
  ]),
];

const InertAccessory = () => (
  <Button
    type="button"
    variant="ghost"
    size="icon-xs"
    aria-label="More"
    className="text-text-2"
  >
    <MoreHorizontalIcon className="size-4" aria-hidden="true" />
  </Button>
);

/** Create surface: plain numeric cells over a local staged quantity map. */
const CreateHarness = ({
  items = ITEMS,
  dates = DATES,
  disabled = false,
}: {
  items?: AssignableItemOption[];
  dates?: EventDateOption[];
  disabled?: boolean;
}) => {
  const [staged, setStaged] = useState<ReadonlyMap<string, number>>(new Map());
  const table = buildItemAssignmentTable({
    items,
    selectedDateIds: dates.map((d) => d.id),
    eventDateOptions: dates,
    source: stagedQuantitySource(staged),
  });
  return (
    <AssignedItemsAllocationTable
      mode="input"
      table={table}
      labels={LABELS}
      disabled={disabled}
      onChangeQuantity={(itemId, columnKey, quantity) =>
        setStaged((prev) => {
          const next = new Map(prev);
          if (quantity <= 0) next.delete(cellKey(itemId, columnKey));
          else next.set(cellKey(itemId, columnKey), quantity);
          return next;
        })
      }
    />
  );
};

/** Detail surface: totals + status underlines; clicking a cell opens the popover. */
const DetailHarness = ({
  groups = GROUPS,
  items = ITEMS,
  dates = DATES,
  requestedByCell,
  canApprove = true,
  onSetApprovedQuantity = async () => true,
}: {
  groups?: AssignedItemGroup[];
  items?: AssignableItemOption[];
  dates?: EventDateOption[];
  requestedByCell?: ReadonlyMap<string, number>;
  canApprove?: boolean;
  onSetApprovedQuantity?: (target: number) => Promise<boolean>;
}) => {
  const [openCellKey, setOpenCellKey] = useState<string | null>(null);
  // Mirrors the route: a cell is "saving" from when its mutation starts until it
  // resolves. The wrapped handler sets/clears this around the (story) save.
  const [savingCellKey, setSavingCellKey] = useState<string | null>(null);
  const matrix = buildAssignedItemsAllocationMatrix({
    groups,
    items,
    eventDateOptions: dates,
    selectedDateIds: dates.map((d) => d.id),
    requestedByCell,
  });
  return (
    <AssignedItemsAllocationTable
      mode="detail"
      table={matrix.table}
      labels={LABELS}
      cells={matrix.cells}
      openCellKey={openCellKey}
      onOpenCellChange={setOpenCellKey}
      savingCellKey={savingCellKey}
      cellAriaLabel={({ row, columnLabel }) => `${row.name}, ${columnLabel}`}
      renderRowAccessory={() => <InertAccessory />}
      renderCellPopover={({ cell, row, column }) => (
        <AllocationCellPopover
          cell={cell}
          row={row}
          column={column}
          canApprove={canApprove}
          busy={savingCellKey === cell.key}
          onDecline={() => {}}
          onRevoke={() => {}}
          onReviewPending={() => {}}
          onSetApprovedQuantity={async (target) => {
            setSavingCellKey(cell.key);
            try {
              return await onSetApprovedQuantity(target);
            } finally {
              setSavingCellKey(null);
            }
          }}
          onClose={() => setOpenCellKey(null)}
        />
      )}
    />
  );
};

const meta = {
  title: "Attendees/ItemAssignmentTable",
  parameters: { layout: "padded" },
  decorators: [
    (Story) => (
      // Bounded width so the table's intrinsic min-width drives horizontal
      // scroll INSIDE this container, never the page.
      <div className="max-w-[680px] overflow-x-auto rounded-lg border border-border-2">
        <Story />
      </div>
    ),
  ],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** Input mode (create / new order): EVENT column + dates, plain numeric inputs. */
export const InputMode: Story = {
  render: () => <CreateHarness />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Event")).toBeVisible();
    await expect(canvas.getByText("No date")).toBeVisible();
    await expect(canvas.getByText("Access · Date-specific")).toBeVisible();
  },
};

/** Detail mode: totals + status underlines, calm grid, no per-status columns. */
export const Default: Story = {
  render: () => <DetailHarness />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("VIP credential")).toBeVisible();
    // Never a status column — only EVENT + dates.
    await expect(
      canvas.queryByRole("columnheader", { name: /^Approved$/ }),
    ).toBeNull();
  },
};

export const PendingOnly: Story = {
  render: () => (
    <DetailHarness
      groups={[
        mkGroup("meal", "Meal voucher", "Voucher", [
          mkAlloc("meal", "ed_sat", "SAT 20 Jun", [
            ["PENDING", "m1"],
            ["PENDING", "m2"],
          ]),
        ]),
      ]}
    />
  ),
};

export const ApprovedOnly: Story = {
  render: () => (
    <DetailHarness
      groups={[
        mkGroup("vip", "VIP credential", "Credential", [
          mkAlloc("vip", null, null, [["APPROVED", "v1"]]),
        ]),
      ]}
    />
  ),
};

/** Mixed approved/pending plus an injected (story-only) requested portion. */
export const MixedStatuses: Story = {
  render: () => (
    <DetailHarness
      requestedByCell={new Map([[cellKey("band", "ed_sat"), 2]])}
    />
  ),
};

/** An available but unassigned cell renders a muted "0" with no underline. */
export const EmptyAvailableCell: Story = {
  render: () => <DetailHarness groups={[]} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Meal voucher has no allocations → its available date cells show "0".
    await expect(canvas.getAllByText("0").length).toBeGreaterThan(0);
  },
};

/** Many date columns: the sticky item column pins while the dates scroll. */
export const ManyDates: Story = {
  render: () => {
    const dates = Array.from({ length: 9 }, (_, index) =>
      dateOption(
        `ed_${index}`,
        ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"][index % 7] ?? "DAY",
        `${10 + index} Jun`,
        index % 2 === 0,
      ),
    );
    const items = [
      eventItem("vip", "VIP credential", "Credential", 1),
      dateItem("band", "Backstage wristband", "Access", dates, 2),
    ];
    return <DetailHarness groups={[]} items={items} dates={dates} />;
  },
};

/**
 * Clicking a cell with pending copies opens the popover in REVIEW mode: the
 * amber review block (approve-count input, default = all pending) replaces the
 * approved-quantity control, and the non-zero story-injected Requested row
 * still shows.
 */
export const PopoverOpen: Story = {
  render: () => (
    <DetailHarness
      requestedByCell={new Map([[cellKey("band", "ed_sat"), 2]])}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", {
        name: /Backstage wristband, SAT 20 Jun/,
      }),
    );
    // Popover portals to the body. Pending > 0 → review mode owns the single
    // quantity control; the approved-quantity control is hidden.
    await expect(
      await screen.findByRole("button", { name: /Approve 1 pending/ }),
    ).toBeVisible();
    await expect(screen.queryByLabelText("Approved quantity")).toBeNull();
    // The story-injected requested portion (> 0) still renders its row.
    await expect(screen.getByText("Requested")).toBeVisible();
  },
};

/**
 * The Approved-quantity stepper: each click updates the local value immediately
 * (clamped at 0); rapid clicks coalesce into ONE debounced, cell-scoped save with
 * the final target (VIP credential on the EVENT column, starting at 1 approved).
 */
const quantityChangerSpy = fn(async () => true);
export const QuantityChanger: Story = {
  beforeEach: () => {
    quantityChangerSpy.mockClear();
  },
  render: () => (
    <DetailHarness
      groups={[
        mkGroup("vip", "VIP credential", "Credential", [
          mkAlloc("vip", null, null, [["APPROVED", "v1"]]),
        ]),
      ]}
      onSetApprovedQuantity={quantityChangerSpy}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", { name: /VIP credential, Event/ }),
    );
    const increase = await screen.findByRole("button", {
      name: "Increase quantity",
    });
    await userEvent.click(increase);
    await userEvent.click(increase);
    await userEvent.click(increase);
    // Local value reflects every click immediately (1 approved + 3).
    await expect(screen.getByLabelText("Approved quantity")).toHaveValue("4");
    // Rapid clicks coalesce into one debounced save with the final target.
    await waitFor(() => expect(quantityChangerSpy).toHaveBeenCalledTimes(1), {
      timeout: 1500,
    });
    expect(quantityChangerSpy).toHaveBeenLastCalledWith(4);
    // Decrementing clamps at 0 — extra clicks never go negative.
    const decrease = screen.getByRole("button", { name: "Decrease quantity" });
    for (let i = 0; i < 6; i += 1) await userEvent.click(decrease);
    await expect(screen.getByLabelText("Approved quantity")).toHaveValue("0");
    await waitFor(
      () => expect(quantityChangerSpy).toHaveBeenLastCalledWith(0),
      {
        timeout: 1500,
      },
    );
    // Typed input: entering a number commits on Enter through the same save.
    const input = screen.getByLabelText("Approved quantity");
    await userEvent.clear(input);
    await userEvent.type(input, "12{enter}");
    await expect(screen.getByLabelText("Approved quantity")).toHaveValue("12");
    await waitFor(
      () => expect(quantityChangerSpy).toHaveBeenLastCalledWith(12),
      {
        timeout: 1500,
      },
    );
  },
};

/**
 * Per-cell saving state: once the debounced mutation starts, a spinner appears in
 * the exact matrix cell (scoped to that item/date) and clears when it resolves.
 */
const cellSavingSpy = fn(
  () =>
    new Promise<boolean>((resolve) => {
      setTimeout(() => resolve(true), 400);
    }),
);
export const CellSaving: Story = {
  beforeEach: () => {
    cellSavingSpy.mockClear();
  },
  render: () => (
    <DetailHarness
      groups={[
        mkGroup("vip", "VIP credential", "Credential", [
          mkAlloc("vip", null, null, [["APPROVED", "v1"]]),
        ]),
      ]}
      onSetApprovedQuantity={cellSavingSpy}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", { name: /VIP credential, Event/ }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Increase quantity" }),
    );
    const cell = canvas.getByRole("button", { name: /VIP credential, Event/ });
    // After the debounce, the mutation is in flight → a spinner shows in THIS cell.
    await waitFor(
      () => expect(within(cell).getByRole("status")).toBeInTheDocument(),
      { timeout: 1500 },
    );
    // Scoped: no other matrix cell shows a spinner (the popover's spinner portals
    // out of the canvas, so the canvas sees exactly one).
    expect(canvas.getAllByRole("status")).toHaveLength(1);
    // It clears once the save resolves.
    await waitFor(() => expect(within(cell).queryByRole("status")).toBeNull(), {
      timeout: 1500,
    });
  },
};

/** Read-only viewer: the popover shows the breakdown but no stepper/actions. */
export const ReadOnly: Story = {
  render: () => <DetailHarness canApprove={false} />,
};

/**
 * The mobile bottom sheet: the SAME cell-details content the desktop popover
 * renders, anchored to the bottom with a drag handle, backdrop, touch-sized
 * controls, and safe-area padding. (Rendered directly — on the live page the
 * table swaps popover→sheet via `useIsMobile` below the 768px breakpoint.)
 */
const MobileSheetHarness = () => {
  const [open, setOpen] = useState(true);
  const showDay1: EventDateOption = {
    id: "d1",
    label: "Show Day 1",
    weekday: "MON",
    dayLabel: "Show Day 1",
    isShowDay: true,
  };
  const showDay2: EventDateOption = {
    id: "d2",
    label: "Show Day 2",
    weekday: "TUE",
    dayLabel: "Show Day 2",
    isShowDay: true,
  };
  // Two event dates so this stays a multi-date matrix (a date column keyed "d2"),
  // not the single-date Quantity collapse.
  const matrix = buildAssignedItemsAllocationMatrix({
    groups: [
      mkGroup("meal", "Meal Voucher", "Voucher", [
        mkAlloc("meal", "d2", "Show Day 2", [
          ["APPROVED", "a1"],
          ["APPROVED", "a2"],
          ["APPROVED", "a3"],
          ["APPROVED", "a4"],
          ["PENDING", "p1"],
          ["PENDING", "p2"],
          ["PENDING", "p3"],
          ["PENDING", "p4"],
        ]),
      ]),
    ],
    items: [dateItem("meal", "Meal Voucher", "Voucher", [showDay2], 1)],
    eventDateOptions: [showDay1, showDay2],
    selectedDateIds: ["d2"],
    requestedByCell: new Map([[cellKey("meal", "d2"), 2]]),
  });
  const cell = matrix.cells.get(cellKey("meal", "d2"));
  const row = matrix.table.rows.find((r) => r.itemId === "meal");
  const column = matrix.table.columns.find((c) => c.key === "d2");
  if (!cell || !row || !column) return null;
  return (
    <AllocationCellSheet open={open} onOpenChange={setOpen} title={row.name}>
      <AllocationCellPopover
        cell={cell}
        row={row}
        column={column}
        canApprove
        busy={false}
        requestedBySource="Partner order #1024"
        onDecline={() => {}}
        onRevoke={() => {}}
        onReviewPending={() => {}}
        onSetApprovedQuantity={async () => true}
        onClose={() => setOpen(false)}
      />
    </AllocationCellSheet>
  );
};

export const MobileCellSheet: Story = {
  parameters: { viewport: { defaultViewport: "mobileLg" } },
  render: () => <MobileSheetHarness />,
  play: async () => {
    // The sheet (portaled to the body) shows the shared content — this cell has
    // pending copies, so it opens in review mode.
    await expect(await screen.findByText("Show Day 2")).toBeVisible();
    await expect(screen.getByText("Requested")).toBeVisible();
    await expect(screen.getByText(/Partner order #1024/)).toBeVisible();
    await expect(
      screen.getByRole("button", { name: /Approve 4 pending/ }),
    ).toBeVisible();
    await expect(screen.getByRole("button", { name: "Revoke" })).toBeVisible();
    // Partial grant: lowering the approve count makes the remainder's fate
    // explicit — label + hint.
    await userEvent.click(
      screen.getByRole("button", { name: "Decrease quantity" }),
    );
    await expect(
      screen.getByRole("button", { name: /Approve 3 · decline 1/ }),
    ).toBeVisible();
    await expect(
      screen.getByText("Remaining 1 will be declined."),
    ).toBeVisible();
    // The close button dismisses the sheet.
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByText("Show Day 2")).toBeNull());
  },
};

/**
 * Single-date event (input): the matrix collapses to one display-only `Quantity`
 * column — no EVENT/No date split and no date column header.
 */
export const SingleDateQuantity: Story = {
  render: () => <CreateHarness dates={[SAT]} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getAllByText("Quantity").length).toBeGreaterThan(0);
    expect(canvas.queryByText("No date")).toBeNull();
    expect(canvas.queryByText("Event")).toBeNull();
    expect(canvas.queryByText("SAT")).toBeNull();
  },
};

/**
 * Single-date event (detail): a cell's column label is "Quantity", and opening it
 * shows the breakdown — never a misleading "No date · Event".
 */
export const SingleDateDetailPopover: Story = {
  render: () => <DetailHarness dates={[SAT]} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      await canvas.findByRole("button", {
        name: /Backstage wristband, Quantity/,
      }),
    );
    // Popover portals to the body; header carries the Quantity scope, not a
    // date. The cell has a pending copy, so it opens in review mode (wait out
    // the open transition).
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: /Approve 1 pending/ }),
      ).toBeVisible(),
    );
    expect(screen.queryByText("No date")).toBeNull();
  },
};
