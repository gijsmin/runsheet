import { describe, expect, it } from "vitest";
import type {
  ItemAssignmentColumn,
  ItemAssignmentRow,
  ItemAssignmentTable,
} from "./item-assignment-table";
import {
  getColumnForCell,
  getColumnLabel,
  getItemAssignmentRowMeta,
} from "./table-view";

const eventColumn: ItemAssignmentColumn = { key: "event", kind: "event" };
const quantityColumn: ItemAssignmentColumn = {
  key: "quantity",
  kind: "quantity",
};
const dateColumn: ItemAssignmentColumn = {
  key: "date_1",
  kind: "date",
  date: {
    id: "date_1",
    label: "Sat Mar 7",
    weekday: "Sat",
    dayLabel: "Mar 7",
    isShowDay: true,
  },
};

const row = {
  itemId: "item_1",
  name: "Crew wristband",
  category: "Access",
  supportsDates: true,
  icon: null,
  color: null,
  cells: [
    { columnKey: "event", available: true, value: 0 },
    { columnKey: "date_1", available: true, value: 2 },
  ],
  total: 2,
} satisfies ItemAssignmentRow;

describe("getColumnForCell", () => {
  it("resolves by cell index, not only matching key", () => {
    const table = {
      columns: [quantityColumn],
      rows: [
        {
          ...row,
          cells: [{ columnKey: "event", available: true, value: 1 }],
          total: 1,
        },
      ],
      itemCount: 1,
      unitCount: 1,
    } satisfies ItemAssignmentTable;
    const [firstRow] = table.rows;
    if (!firstRow) throw new Error("missing row");
    const [firstCell] = firstRow.cells;
    if (!firstCell) throw new Error("missing cell");

    expect(getColumnForCell(table, firstRow, firstCell)).toBe(quantityColumn);
  });
});

describe("getColumnLabel", () => {
  it("labels date, quantity, and event columns", () => {
    const labels = { eventColumn: "Event", quantityColumn: "Quantity" };

    expect(getColumnLabel(dateColumn, labels)).toBe("Sat Mar 7");
    expect(getColumnLabel(quantityColumn, labels)).toBe("Quantity");
    expect(getColumnLabel(eventColumn, labels)).toBe("Event");
  });
});

describe("getItemAssignmentRowMeta", () => {
  it("adds scope except in single quantity mode", () => {
    const labels = { eventColumn: "Event", itemDateSpecific: "Date-specific" };

    expect(getItemAssignmentRowMeta(row, [eventColumn, dateColumn], labels)).toBe(
      "Access · Date-specific",
    );
    expect(getItemAssignmentRowMeta(row, [quantityColumn], labels)).toBe(
      "Access",
    );
  });
});
