import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRef, useState } from "react";
import { expect, within } from "storybook/test";
import { StatusCircle } from "../components/data-display/status-circle";
import { Checkbox } from "../components/ui/checkbox";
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

/**
 * The "designed" attendee table: the bare `DataTable` primitive composed the way
 * a real list view assembles it — a toolbar (search + view tabs + removable
 * filter chips) over status-grouped, selectable rows with a leading checkbox and
 * a trailing status. Mirrors `apps/dashboard` attendees surface; selection,
 * filters, and columns stay at the call site (the primitive owns layout only).
 */
const DesignedTable = () => {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const rows = makeRows(12);
  const [view, setView] = useState<"all" | DemoStatus>("all");
  const [selected, setSelected] = useState<ReadonlySet<string>>(
    new Set(["att-1"]),
  );

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const columns: DataTableColumnDef<DemoRow>[] = [
    {
      id: "select",
      width: "36px",
      header: <Checkbox aria-label="Select all attendees" />,
      cell: ({ row }) => (
        <Checkbox
          aria-label={`Select ${row.name}`}
          checked={selected.has(row.id)}
          onCheckedChange={() => toggle(row.id)}
        />
      ),
    },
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
    {
      id: "status",
      header: "",
      width: "128px",
      align: "right",
      cell: ({ row }) => (
        <span className="flex items-center justify-end gap-1.5 text-text-3 text-xs">
          <StatusCircle status={row.status} className="size-3.5" />
          {GROUP_LABELS[row.status]}
        </span>
      ),
    },
  ];

  const getGroupMeta = (groupKey: string): DataTableGroupMeta => {
    const status = groupKey as DemoStatus;
    return {
      count: rows.filter((row) => row.status === status).length,
      tone: GROUP_TONE[status],
      icon: <StatusCircle status={status} />,
    };
  };

  const table = useDataTable<DemoRow>({
    name: "designed-demo",
    rows,
    columns,
    totalCount: rows.length,
    getRowId: (row) => row.id,
    rowClassName: "h-9 min-h-9 px-5 py-0 text-xs",
    grouping: {
      enabled: true,
      collapsible: true,
      getGroupKey: (row) => row.status,
      groupOrder: GROUP_ORDER,
      getGroupLabel: (groupKey) => GROUP_LABELS[groupKey as DemoStatus],
      getGroupMeta,
    },
  });

  const views: { value: "all" | DemoStatus; label: string }[] = [
    { value: "all", label: "All" },
    { value: "pending", label: "Pending" },
    { value: "approved", label: "Approved" },
  ];

  return (
    <DataTable.Root instance={table} variant="full" className="gap-3">
      <DataTable.Toolbar>
        <DataTable.SearchInput
          placeholder="Search attendees…"
          containerClassName="md:max-w-xs"
        />
        <DataTable.Tabs aria-label="Attendee view">
          {views.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={view === item.value}
              onClick={() => setView(item.value)}
              className={
                view === item.value
                  ? "rounded-md bg-accent px-3 py-1.5 font-medium text-primary text-sm"
                  : "rounded-md px-3 py-1.5 font-medium text-muted-foreground text-sm hover:text-foreground"
              }
            >
              {item.label}
            </button>
          ))}
        </DataTable.Tabs>
      </DataTable.Toolbar>

      <DataTable.ActiveFilters>
        <FilterChipStrip />
      </DataTable.ActiveFilters>

      <div
        ref={scrollContainerRef}
        className="overflow-auto rounded-lg border border-border"
      >
        <DataTable.Body>
          <DataTable.Table />
        </DataTable.Body>
      </div>

      <DataTable.Footer className="px-1 text-text-3 text-xxs">
        {selected.size} selected · 12 attendees
      </DataTable.Footer>
    </DataTable.Root>
  );
};

/** Two removable filter chips, owning their own dismissed state for the demo. */
const FilterChipStrip = () => {
  const [chips, setChips] = useState<
    { id: string; label: string; value: string }[]
  >([
    { id: "status", label: "Status", value: "Pending" },
    { id: "guestlist", label: "Guestlist", value: "VIP" },
  ]);
  return (
    <>
      {chips.map((chip) => (
        <DataTable.FilterChip
          key={chip.id}
          label={chip.label}
          value={chip.value}
          onRemove={() =>
            setChips((prev) => prev.filter((c) => c.id !== chip.id))
          }
        />
      ))}
    </>
  );
};

const meta = {
  title: "UI/Data Display/DataTableDesigned",
  component: DesignedTable,
  parameters: { layout: "padded" },
} satisfies Meta<typeof DesignedTable>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The full designed attendee table — toolbar, filter chips, grouped rows, selection. */
export const AttendeeRoster: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByPlaceholderText("Search attendees…"),
    ).toBeInTheDocument();
    const headers = await canvas.findAllByRole("button", { expanded: true });
    expect(headers.length).toBeGreaterThanOrEqual(3);
  },
};
