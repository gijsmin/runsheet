import { describe, expect, it } from "vitest";
import { applyOrderedIds, getReorderedIds } from "./sortable-list-reorder";

type Row = {
  id: string;
  status: "ACTIVE" | "ARCHIVED";
};

const rows: Row[] = [
  { id: "first", status: "ACTIVE" },
  { id: "archived", status: "ARCHIVED" },
  { id: "second", status: "ACTIVE" },
  { id: "third", status: "ACTIVE" },
];

const activeRows = rows.filter((row) => row.status === "ACTIVE");
const getId = (row: Row) => row.id;

describe("getReorderedIds", () => {
  it("returns ids reordered within the provided reorderable set", () => {
    expect(
      getReorderedIds({
        items: activeRows,
        activeId: "third",
        overId: "first",
        getId,
      }),
    ).toEqual(["third", "first", "second"]);
  });

  it("returns null when dropped over itself", () => {
    expect(
      getReorderedIds({
        items: activeRows,
        activeId: "first",
        overId: "first",
        getId,
      }),
    ).toBeNull();
  });

  it("returns null when either id is outside the reorderable set", () => {
    expect(
      getReorderedIds({
        items: activeRows,
        activeId: "archived",
        overId: "first",
        getId,
      }),
    ).toBeNull();
    expect(
      getReorderedIds({
        items: activeRows,
        activeId: "first",
        overId: "archived",
        getId,
      }),
    ).toBeNull();
  });
});

describe("applyOrderedIds", () => {
  it("reorders only the rows named in orderedIds, keeping others in place", () => {
    // "archived" is not in orderedIds, so it keeps its slot (index 1); the three
    // active rows fill the remaining slots in the requested order.
    const result = applyOrderedIds(
      rows,
      ["third", "first", "second"],
      getId,
    ).map(getId);
    expect(result).toEqual(["third", "archived", "first", "second"]);
  });

  it("is a no-op when the order already matches", () => {
    const orderedIds = activeRows.map(getId);
    expect(applyOrderedIds(activeRows, orderedIds, getId).map(getId)).toEqual(
      orderedIds,
    );
  });

  it("skips orderedIds absent from the list", () => {
    expect(
      applyOrderedIds(
        activeRows,
        ["ghost", "third", "first", "second"],
        getId,
      ).map(getId),
    ).toEqual(["third", "first", "second"]);
  });
});
