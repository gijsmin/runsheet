import { describe, expect, it } from "vitest";
import {
  buildGroupAccessibleLabel,
  flattenGroupedRows,
  resolveExpandedGroups,
  toggleExpandedGroup,
} from "./grouping";
import type { DataTableGrouping } from "./types";

type Row = { id: string; status: string; name: string };

const rows: Row[] = [
  { id: "a1", status: "pending", name: "Ada" },
  { id: "b2", status: "approved", name: "Bo" },
  { id: "c3", status: "pending", name: "Cy" },
  { id: "d4", status: "approved", name: "Dana" },
];

const getRowId = (row: Row) => row.id;
const getGroupKey = (row: Row) => row.status;

/** Minimal grouping config; overrides merge over deterministic defaults. */
const makeGrouping = (
  overrides: Partial<DataTableGrouping<Row>> = {},
): DataTableGrouping<Row> => ({
  enabled: true,
  getGroupKey,
  groupOrder: ["pending", "approved"],
  getGroupLabel: (key) => key,
  ...overrides,
});

describe("flattenGroupedRows", () => {
  it("emits a group header followed by its child rows in groupOrder", () => {
    const flat = flattenGroupedRows(rows, makeGrouping(), getRowId);

    expect(flat.map((item) => [item.type, item.key])).toEqual([
      ["group", "group:pending"],
      ["row", "row:a1"],
      ["row", "row:c3"],
      ["group", "group:approved"],
      ["row", "row:b2"],
      ["row", "row:d4"],
    ]);
  });

  it("applies group order first, regardless of incoming row order", () => {
    // Rows arrive approved-first, but groupOrder lists pending first.
    const reordered: Row[] = [
      { id: "b2", status: "approved", name: "Bo" },
      { id: "a1", status: "pending", name: "Ada" },
    ];
    const flat = flattenGroupedRows(reordered, makeGrouping(), getRowId);

    expect(flat.map((item) => item.key)).toEqual([
      "group:pending",
      "row:a1",
      "group:approved",
      "row:b2",
    ]);
  });

  it("preserves incoming row order within a group (consumer-owned sort)", () => {
    const flat = flattenGroupedRows(
      [
        { id: "c3", status: "pending", name: "Cy" },
        { id: "a1", status: "pending", name: "Ada" },
      ],
      makeGrouping({ groupOrder: ["pending"] }),
      getRowId,
    );

    expect(flat.filter((i) => i.type === "row").map((i) => i.key)).toEqual([
      "row:c3",
      "row:a1",
    ]);
  });

  it("tags each child row with its owning group key", () => {
    const flat = flattenGroupedRows(rows, makeGrouping(), getRowId);
    const rowItems = flat.filter((item) => item.type === "row");

    expect(rowItems.map((item) => item.groupKey)).toEqual([
      "pending",
      "pending",
      "approved",
      "approved",
    ]);
  });

  it("counts loaded child rows on the group header by default", () => {
    const flat = flattenGroupedRows(rows, makeGrouping(), getRowId);
    const groups = flat.filter((item) => item.type === "group");

    expect(groups.map((g) => g.count)).toEqual([2, 2]);
  });

  it("prefers a consumer-supplied count over the loaded row count", () => {
    const flat = flattenGroupedRows(
      rows,
      makeGrouping({
        getGroupMeta: (key) => (key === "pending" ? { count: 99 } : {}),
      }),
      getRowId,
    );
    const pending = flat.find(
      (i) => i.type === "group" && i.groupKey === "pending",
    );

    expect(pending?.type === "group" && pending.count).toBe(99);
  });

  describe("collapse / expand", () => {
    it("removes child rows of a collapsed group from the model", () => {
      const flat = flattenGroupedRows(
        rows,
        makeGrouping({ collapsible: true, expanded: ["approved"] }),
        getRowId,
      );

      // pending is collapsed: only its header remains.
      expect(flat.map((item) => [item.type, item.key])).toEqual([
        ["group", "group:pending"],
        ["group", "group:approved"],
        ["row", "row:b2"],
        ["row", "row:d4"],
      ]);
    });

    it("marks the header isExpanded flag per group", () => {
      const flat = flattenGroupedRows(
        rows,
        makeGrouping({ collapsible: true, expanded: ["approved"] }),
        getRowId,
      );
      const groups = flat.filter((item) => item.type === "group");

      expect(groups.map((g) => g.type === "group" && g.isExpanded)).toEqual([
        false,
        true,
      ]);
    });

    it("restores child rows when the group is expanded again", () => {
      const collapsed = flattenGroupedRows(
        rows,
        makeGrouping({ collapsible: true, expanded: [] }),
        getRowId,
      );
      const expanded = flattenGroupedRows(
        rows,
        makeGrouping({ collapsible: true, expanded: ["pending", "approved"] }),
        getRowId,
      );

      expect(collapsed.filter((i) => i.type === "row")).toHaveLength(0);
      expect(expanded.filter((i) => i.type === "row")).toHaveLength(4);
    });

    it("treats every group as expanded when not collapsible", () => {
      // `expanded: []` is ignored because collapsible is false.
      const flat = flattenGroupedRows(
        rows,
        makeGrouping({ collapsible: false, expanded: [] }),
        getRowId,
      );

      expect(flat.filter((i) => i.type === "row")).toHaveLength(4);
      const groups = flat.filter((item) => item.type === "group");
      expect(groups.every((g) => g.type === "group" && g.isExpanded)).toBe(
        true,
      );
    });
  });

  describe("empty groups", () => {
    it("skips groups with no loaded rows by default", () => {
      const flat = flattenGroupedRows(
        rows,
        makeGrouping({ groupOrder: ["pending", "approved", "declined"] }),
        getRowId,
      );

      expect(
        flat.some((i) => i.type === "group" && i.groupKey === "declined"),
      ).toBe(false);
    });

    it("renders an empty group header when showEmptyGroups is set", () => {
      const flat = flattenGroupedRows(
        rows,
        makeGrouping({
          groupOrder: ["pending", "approved", "declined"],
          showEmptyGroups: true,
        }),
        getRowId,
      );
      const declined = flat.find(
        (i) => i.type === "group" && i.groupKey === "declined",
      );

      expect(declined).toBeDefined();
      expect(declined?.type === "group" && declined.count).toBe(0);
    });

    it("keeps an empty group when a consumer count is positive", () => {
      // No loaded rows for declined, but the server says there are 5.
      const flat = flattenGroupedRows(
        rows,
        makeGrouping({
          groupOrder: ["declined"],
          getGroupMeta: () => ({ count: 5 }),
        }),
        getRowId,
      );

      expect(flat).toHaveLength(1);
      expect(flat[0]?.type === "group" && flat[0].count).toBe(5);
    });

    it("returns an empty model when no groups have rows", () => {
      expect(flattenGroupedRows([], makeGrouping(), getRowId)).toEqual([]);
    });
  });

  describe("key stability", () => {
    it("keys group headers on the group key and rows on the row id", () => {
      const flat = flattenGroupedRows(rows, makeGrouping(), getRowId);

      const groupKeys = flat
        .filter((i) => i.type === "group")
        .map((i) => i.key);
      const rowKeys = flat.filter((i) => i.type === "row").map((i) => i.key);
      expect(groupKeys).toEqual(["group:pending", "group:approved"]);
      expect(rowKeys).toEqual(["row:a1", "row:c3", "row:b2", "row:d4"]);
    });

    it("never derives a key from the array index", () => {
      // Prepend a row; existing rows shift index but keep their id-keys.
      const grown = flattenGroupedRows(
        [{ id: "z0", status: "pending", name: "Ze" }, ...rows],
        makeGrouping(),
        getRowId,
      );
      const pendingRowKeys = grown
        .filter((i) => i.type === "row" && i.groupKey === "pending")
        .map((i) => i.key);

      expect(pendingRowKeys).toEqual(["row:z0", "row:a1", "row:c3"]);
      // No key is a bare numeric index.
      expect(grown.every((i) => Number.isNaN(Number(i.key)))).toBe(true);
    });

    it("keeps group and row keys distinct when domain ids collide", () => {
      const flat = flattenGroupedRows(
        [{ id: "pending", status: "pending", name: "Ada" }],
        makeGrouping({ groupOrder: ["pending"] }),
        getRowId,
      );

      expect(flat.map((item) => item.key)).toEqual([
        "group:pending",
        "row:pending",
      ]);
    });

    it("stringifies numeric row ids", () => {
      const numericRows = [{ id: 10, status: "pending", name: "A" }];
      const flat = flattenGroupedRows(
        numericRows,
        {
          enabled: true,
          getGroupKey: (row) => row.status,
          groupOrder: ["pending"],
          getGroupLabel: (key) => key,
        },
        (row) => row.id,
      );

      expect(flat.filter((i) => i.type === "row").map((i) => i.key)).toEqual([
        "row:10",
      ]);
    });
  });
});

describe("resolveExpandedGroups", () => {
  it("expands every group when neither expanded nor defaultExpanded is set", () => {
    const set = resolveExpandedGroups({ groupOrder: ["a", "b", "c"] });
    expect([...set].sort()).toEqual(["a", "b", "c"]);
  });

  it("seeds from defaultExpanded when uncontrolled", () => {
    const set = resolveExpandedGroups({
      groupOrder: ["a", "b", "c"],
      defaultExpanded: ["b"],
    });
    expect([...set]).toEqual(["b"]);
  });

  it("uses the controlled expanded set when provided", () => {
    const set = resolveExpandedGroups({
      groupOrder: ["a", "b"],
      defaultExpanded: ["a"],
      expanded: ["b"],
    });
    expect([...set]).toEqual(["b"]);
  });

  it("drops stale keys not present in groupOrder", () => {
    const set = resolveExpandedGroups({
      groupOrder: ["a", "b"],
      expanded: ["b", "ghost"],
    });
    expect([...set]).toEqual(["b"]);
  });

  it("treats an empty controlled set as all-collapsed (not all-expanded)", () => {
    const set = resolveExpandedGroups({ groupOrder: ["a", "b"], expanded: [] });
    expect(set.size).toBe(0);
  });
});

describe("toggleExpandedGroup", () => {
  it("adds a collapsed group key", () => {
    expect(toggleExpandedGroup(new Set(["a"]), "b").sort()).toEqual(["a", "b"]);
  });

  it("removes an expanded group key", () => {
    expect(toggleExpandedGroup(new Set(["a", "b"]), "a")).toEqual(["b"]);
  });

  it("does not mutate the input set", () => {
    const input = new Set(["a"]);
    toggleExpandedGroup(input, "b");
    expect([...input]).toEqual(["a"]);
  });
});

describe("buildGroupAccessibleLabel", () => {
  it("combines a string label with the count", () => {
    expect(buildGroupAccessibleLabel("Approved", 12)).toBe("Approved, 12");
  });

  it("returns the bare label when the count is unknown", () => {
    expect(buildGroupAccessibleLabel("Approved", undefined)).toBe("Approved");
  });

  it("returns undefined for a non-string (rich node) label", () => {
    expect(
      buildGroupAccessibleLabel({ rich: true } as never, 3),
    ).toBeUndefined();
  });
});
