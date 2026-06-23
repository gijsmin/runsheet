import type { Condition } from "@runsheet/validation";
import { describe, expect, it } from "vitest";
import {
  type ConditionDraftRow,
  completeConditions,
  conditionToRow,
  hasIncompleteRow,
  isRowComplete,
  rowToCondition,
} from "./condition-draft";

const completeRow: ConditionDraftRow = {
  key: "a",
  source: "guestlist",
  field: "id",
  operator: "equals",
  value: { kind: "id", id: "gl-1" },
};

describe("isRowComplete", () => {
  it("accepts a fully specified row", () => {
    expect(isRowComplete(completeRow)).toBe(true);
  });

  it("rejects a row with no operator yet", () => {
    expect(isRowComplete({ ...completeRow, operator: "", value: null })).toBe(
      false,
    );
  });

  it("rejects an empty text operand", () => {
    expect(
      isRowComplete({
        ...completeRow,
        operator: "equals",
        value: { kind: "text", text: "   " },
      }),
    ).toBe(false);
  });

  it("accepts a presence operator with no operand", () => {
    expect(
      isRowComplete({
        ...completeRow,
        operator: "exists",
        value: { kind: "none" },
      }),
    ).toBe(true);
  });

  it("rejects an empty id list", () => {
    expect(
      isRowComplete({
        ...completeRow,
        operator: "has_any_assigned_item",
        value: { kind: "idList", ids: [] },
      }),
    ).toBe(false);
  });
});

describe("completeConditions", () => {
  it("keeps only complete rows and drops drafts", () => {
    const draft: ConditionDraftRow = {
      key: "b",
      source: "attendee",
      field: "status",
      operator: "",
      value: null,
    };
    const conditions = completeConditions([completeRow, draft]);
    expect(conditions).toEqual<Condition[]>([
      {
        source: "guestlist",
        field: "id",
        operator: "equals",
        value: { kind: "id", id: "gl-1" },
      },
    ]);
  });
});

describe("hasIncompleteRow", () => {
  it("is true when any row is unfinished", () => {
    expect(
      hasIncompleteRow([
        completeRow,
        { key: "c", source: "attendee", field: "", operator: "", value: null },
      ]),
    ).toBe(true);
  });

  it("is false when every row is complete", () => {
    expect(hasIncompleteRow([completeRow])).toBe(false);
  });
});

describe("round-trip", () => {
  it("rowToCondition then conditionToRow preserves the rule", () => {
    const condition = rowToCondition(completeRow);
    expect(condition).not.toBeNull();
    if (!condition) return;
    expect(conditionToRow(condition, "x")).toEqual({
      key: "x",
      source: "guestlist",
      field: "id",
      operator: "equals",
      value: { kind: "id", id: "gl-1" },
    });
  });
});
