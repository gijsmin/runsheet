import { describe, expect, it } from "vitest";
import { DEFAULT_LOAD_MORE_THRESHOLD } from "./constants";
import {
  flattenRows,
  getFlatItemKey,
  hasResultSetChanged,
  isApproachingEnd,
  resolveLastVisibleIndex,
  resolveResultSetKey,
  shouldRenderAllRows,
} from "./virtualization";

type Row = { id: string; name: string };

const rows: Row[] = [
  { id: "a1", name: "Ada" },
  { id: "b2", name: "Bo" },
  { id: "c3", name: "Cy" },
];

const getRowId = (row: Row) => row.id;

describe("flattenRows", () => {
  it("produces one row item per source row in order", () => {
    const flat = flattenRows(rows, getRowId);

    expect(flat).toHaveLength(3);
    expect(flat.map((item) => item.type)).toEqual(["row", "row", "row"]);
    expect(
      flat.map((item) => (item.type === "row" ? item.row.name : null)),
    ).toEqual(["Ada", "Bo", "Cy"]);
  });

  it("derives the key from the row id, not the array index", () => {
    const flat = flattenRows(rows, getRowId);

    expect(flat.map((item) => item.key)).toEqual([
      "row:a1",
      "row:b2",
      "row:c3",
    ]);
  });

  it("stringifies numeric row ids", () => {
    const numericRows = [{ id: 10 }, { id: 20 }];
    const flat = flattenRows(numericRows, (row) => row.id);

    expect(flat.map((item) => item.key)).toEqual(["row:10", "row:20"]);
  });

  it("returns an empty model for no rows", () => {
    expect(flattenRows([] as Row[], getRowId)).toEqual([]);
  });
});

describe("getFlatItemKey", () => {
  it("returns the stable id-derived key for an in-range index", () => {
    const flat = flattenRows(rows, getRowId);

    expect(getFlatItemKey(flat, 0)).toBe("row:a1");
    expect(getFlatItemKey(flat, 2)).toBe("row:c3");
  });

  it("keeps the same key for a row after rows are prepended", () => {
    const flat = flattenRows(rows, getRowId);
    const keyForC3 = getFlatItemKey(flat, 2);

    const grown = flattenRows([{ id: "z0", name: "Ze" }, ...rows], getRowId);
    // c3 moved from index 2 to index 3 but its key is unchanged.
    expect(getFlatItemKey(grown, 3)).toBe(keyForC3);
    expect(getFlatItemKey(grown, 0)).toBe("row:z0");
  });

  it("never returns a bare numeric index for an out-of-range lookup", () => {
    const flat = flattenRows(rows, getRowId);
    const key = getFlatItemKey(flat, 99);

    expect(key).toBe("__index-99");
    expect(Number.isNaN(Number(key))).toBe(true);
  });
});

describe("isApproachingEnd", () => {
  it("is false when there is nothing more to load", () => {
    expect(
      isApproachingEnd({
        lastVisibleIndex: 99,
        itemCount: 100,
        hasMore: false,
      }),
    ).toBe(false);
  });

  it("is false for an empty model", () => {
    expect(
      isApproachingEnd({ lastVisibleIndex: -1, itemCount: 0, hasMore: true }),
    ).toBe(false);
  });

  it("is false while the window is far from the end", () => {
    expect(
      isApproachingEnd({
        lastVisibleIndex: 10,
        itemCount: 100,
        hasMore: true,
        threshold: 8,
      }),
    ).toBe(false);
  });

  it("is true once the window reaches within the threshold of the end", () => {
    expect(
      isApproachingEnd({
        lastVisibleIndex: 91,
        itemCount: 100,
        hasMore: true,
        threshold: 8,
      }),
    ).toBe(true);
  });

  it("is true when the last item is visible", () => {
    expect(
      isApproachingEnd({
        lastVisibleIndex: 99,
        itemCount: 100,
        hasMore: true,
        threshold: 0,
      }),
    ).toBe(true);
  });

  it("uses the default threshold when none is supplied", () => {
    const itemCount = 50;
    const boundaryIndex = itemCount - 1 - DEFAULT_LOAD_MORE_THRESHOLD;

    expect(
      isApproachingEnd({
        lastVisibleIndex: boundaryIndex - 1,
        itemCount,
        hasMore: true,
      }),
    ).toBe(false);
    expect(
      isApproachingEnd({
        lastVisibleIndex: boundaryIndex,
        itemCount,
        hasMore: true,
      }),
    ).toBe(true);
  });

  it("clamps negative thresholds to the last item", () => {
    expect(
      isApproachingEnd({
        lastVisibleIndex: 98,
        itemCount: 100,
        hasMore: true,
        threshold: -5,
      }),
    ).toBe(false);
    expect(
      isApproachingEnd({
        lastVisibleIndex: 99,
        itemCount: 100,
        hasMore: true,
        threshold: -5,
      }),
    ).toBe(true);
  });
});

describe("resolveResultSetKey", () => {
  it("normalizes an undefined key to an empty string", () => {
    expect(resolveResultSetKey(undefined)).toBe("");
  });

  it("stringifies string and numeric keys", () => {
    expect(resolveResultSetKey("status:approved")).toBe("status:approved");
    expect(resolveResultSetKey(42)).toBe("42");
  });
});

describe("hasResultSetChanged", () => {
  it("is false on the first render (no previous key)", () => {
    expect(hasResultSetChanged(undefined, "status:approved")).toBe(false);
  });

  it("is false when the identity is stable (e.g. a page was appended)", () => {
    expect(hasResultSetChanged("status:approved", "status:approved")).toBe(
      false,
    );
  });

  it("is true when the filter/search identity changes", () => {
    expect(hasResultSetChanged("status:approved", "status:declined")).toBe(
      true,
    );
  });
});

describe("shouldRenderAllRows", () => {
  it("falls back to all rows only when no scroll element is resolved", () => {
    expect(
      shouldRenderAllRows({ hasScrollElement: false, itemCount: 1200 }),
    ).toBe(true);
  });

  it("trusts the virtualizer once a scroll element exists", () => {
    // The core fix: an attached scroll element must never trigger the
    // render-all fallback, even on a transiently-empty first window — otherwise
    // virtualization is permanently defeated (the original bug).
    expect(
      shouldRenderAllRows({ hasScrollElement: true, itemCount: 1200 }),
    ).toBe(false);
  });

  it("does not fall back for an empty model (nothing to render either way)", () => {
    expect(shouldRenderAllRows({ hasScrollElement: false, itemCount: 0 })).toBe(
      false,
    );
    expect(shouldRenderAllRows({ hasScrollElement: true, itemCount: 0 })).toBe(
      false,
    );
  });
});

describe("resolveLastVisibleIndex", () => {
  it("uses the final index when rendering all rows", () => {
    expect(
      resolveLastVisibleIndex({
        renderAll: true,
        itemCount: 1200,
        lastVirtualIndex: undefined,
      }),
    ).toBe(1199);
  });

  it("uses the last virtual item index when windowing", () => {
    expect(
      resolveLastVisibleIndex({
        renderAll: false,
        itemCount: 1200,
        lastVirtualIndex: 41,
      }),
    ).toBe(41);
  });

  it("returns -1 when windowing with no virtual items", () => {
    expect(
      resolveLastVisibleIndex({
        renderAll: false,
        itemCount: 0,
        lastVirtualIndex: undefined,
      }),
    ).toBe(-1);
  });
});
