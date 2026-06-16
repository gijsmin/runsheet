import { Button } from "@runsheet/ui/components/ui/button";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { MoreHorizontalIcon } from "lucide-react";
import { useState } from "react";
import { expect, within } from "storybook/test";
import type {
  AssignableItemOption,
  EventDateOption,
} from "@/modules/attendees/lib/assigned-items-types";
import type { AssignedItemGroup } from "@/modules/attendees/lib/attendee-detail-items";
import { stagedQuantitySource } from "@/modules/attendees/lib/item-assignment/create-item-assignment";
import {
  buildDetailBaseline,
  detailCellSource,
} from "@/modules/attendees/lib/item-assignment/detail-item-assignment";
import {
  buildItemAssignmentTable,
  cellKey,
} from "@/modules/attendees/lib/item-assignment/item-assignment-table";
import { AllocationCell, QuantityInputCell } from "./item-assignment-cells";
import {
  ItemAssignmentQuantityTable,
  type ItemAssignmentTableLabels,
} from "./item-assignment-table";

const LABELS: ItemAssignmentTableLabels = {
  itemColumn: "Item",
  eventColumn: "Event",
  eventColumnSub: "No date",
  itemDateSpecific: "Date-specific",
  showDayTooltip: "Show day",
  eventDateTooltip: "Event date",
  cellUnavailable: "Not available",
};
const STATUS_LABELS = {
  pending: "Pending review",
  approved: "Approved",
  mixed: "Mixed status",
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

const FRI = dateOption("ed_fri", "FRI", "19 Jun");
const SAT = dateOption("ed_sat", "SAT", "20 Jun", true);
const SUN = dateOption("ed_sun", "SUN", "21 Jun", true);
const DATES = [FRI, SAT, SUN];
const DATE_IDS = DATES.map((d) => d.id);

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
  dateItem("meal", "Meal voucher", "Voucher", [SAT, SUN], 3),
];

const ref = (id: string, status: "PENDING" | "APPROVED") => ({ id, status });

// Live allocations: vip = all approved; band/Sat = mixed, band/Sun = all pending;
// meal = nothing assigned yet (empty cells).
const GROUPS: AssignedItemGroup[] = [
  {
    groupKey: "vip",
    itemId: "vip",
    name: "VIP credential",
    category: "Credential",
    icon: null,
    color: null,
    totalCount: 2,
    approvedCount: 2,
    pendingCount: 0,
    status: "approved",
    allocations: [
      {
        allocationKey: "vip::no-date",
        eventDateId: null,
        eventDateLabel: null,
        eventDateStartsAt: null,
        eventDateIsShowDay: false,
        count: 2,
        approvedCount: 2,
        pendingCount: 0,
        records: [ref("v1", "APPROVED"), ref("v2", "APPROVED")],
      },
    ],
  },
  {
    groupKey: "band",
    itemId: "band",
    name: "Backstage wristband",
    category: "Access",
    icon: null,
    color: null,
    totalCount: 3,
    approvedCount: 1,
    pendingCount: 2,
    status: "pending",
    allocations: [
      {
        allocationKey: "band::ed_sat",
        eventDateId: "ed_sat",
        eventDateLabel: "SAT 20 Jun",
        eventDateStartsAt: "2026-06-20T00:00:00.000Z",
        eventDateIsShowDay: true,
        count: 2,
        approvedCount: 1,
        pendingCount: 1,
        records: [ref("b1", "APPROVED"), ref("b2", "PENDING")],
      },
      {
        allocationKey: "band::ed_sun",
        eventDateId: "ed_sun",
        eventDateLabel: "SUN 21 Jun",
        eventDateStartsAt: "2026-06-21T00:00:00.000Z",
        eventDateIsShowDay: true,
        count: 1,
        approvedCount: 0,
        pendingCount: 1,
        records: [ref("b3", "PENDING")],
      },
    ],
  },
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
  const onChange = (itemId: string, columnKey: string, quantity: number) =>
    setStaged((prev) => {
      const next = new Map(prev);
      if (quantity <= 0) next.delete(cellKey(itemId, columnKey));
      else next.set(cellKey(itemId, columnKey), quantity);
      return next;
    });
  return (
    <ItemAssignmentQuantityTable
      table={table}
      labels={LABELS}
      renderCell={({ cell, row, columnLabel }) => (
        <QuantityInputCell
          value={cell.value}
          itemName={row.name}
          columnLabel={columnLabel}
          disabled={disabled}
          onChange={(quantity) =>
            onChange(row.itemId, cell.columnKey, quantity)
          }
        />
      )}
    />
  );
};

/** Detail surface: live baseline + status, staged overlay, status dots, row accessory. */
const DetailHarness = ({ disabled = false }: { disabled?: boolean }) => {
  const baseline = buildDetailBaseline(GROUPS);
  const [staged, setStaged] = useState<ReadonlyMap<string, number>>(new Map());
  const table = buildItemAssignmentTable({
    items: ITEMS,
    selectedDateIds: DATE_IDS,
    eventDateOptions: DATES,
    source: detailCellSource(baseline, staged),
  });
  const stageCell = (itemId: string, columnKey: string, quantity: number) =>
    setStaged((prev) => {
      const next = new Map(prev);
      const key = cellKey(itemId, columnKey);
      const base = baseline.baselineByCell.get(key) ?? 0;
      if (quantity === base) next.delete(key);
      else next.set(key, quantity);
      return next;
    });
  return (
    <ItemAssignmentQuantityTable
      table={table}
      labels={LABELS}
      renderRowAccessory={() => <InertAccessory />}
      renderCell={({ cell, row, columnLabel }) => (
        <AllocationCell
          value={cell.value}
          status={cell.status ?? "none"}
          dirty={staged.has(cellKey(row.itemId, cell.columnKey))}
          disabled={disabled}
          itemName={row.name}
          columnLabel={columnLabel}
          statusLabels={STATUS_LABELS}
          onChange={(quantity) =>
            stageCell(row.itemId, cell.columnKey, quantity)
          }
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

/** Create page styling: EVENT/No date column + selected dates, plain inputs. */
export const CreateStyle: Story = {
  render: () => <CreateHarness />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Event")).toBeVisible();
    await expect(canvas.getByText("No date")).toBeVisible();
    await expect(canvas.getByText("VIP credential")).toBeVisible();
    // Date-specific item: its EVENT cell is an unavailable dash, not an input.
    await expect(canvas.getByText("Access · Date-specific")).toBeVisible();
  },
};

/** Detail tab styling: live status dots (mixed / pending), calm approved cells. */
export const DetailStyle: Story = {
  render: () => <DetailHarness />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Backstage wristband")).toBeVisible();
    // Mixed + pending allocations surface their status tooltip dots.
    await expect(canvas.getByTitle("Mixed status")).toBeInTheDocument();
    await expect(canvas.getByTitle("Pending review")).toBeInTheDocument();
  },
};

/** Many date columns: the sticky item column pins while the dates scroll. */
export const ManyDatesScroll: Story = {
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
    return <CreateHarness items={items} dates={dates} />;
  },
};

/** Read-only viewer: cells disabled, no editing. */
export const ReadOnly: Story = {
  render: () => <DetailHarness disabled />,
};
