import type { Condition } from "@runsheet/validation";
import { describe, expect, it } from "vitest";
import type { ConditionSourceGroup } from "../registries/template-condition-catalog";
import { buildConditionChips, summarizeConditions } from "./condition-summary";

const catalog: ConditionSourceGroup[] = [
  {
    source: "attendee",
    label: "Attendee",
    fields: [
      {
        source: "attendee",
        field: "status",
        label: "Status",
        operators: [
          { operator: "equals", label: "is", valueKind: "enum" },
          { operator: "not_equals", label: "is not", valueKind: "enum" },
        ],
        valueOptions: [
          { value: "APPROVED", label: "Approved" },
          { value: "PENDING", label: "Pending" },
        ],
      },
    ],
  },
  {
    source: "attendee.customField",
    label: "Custom field",
    fields: [
      {
        source: "attendee.customField",
        field: "cf-1",
        label: "Dietary",
        operators: [{ operator: "exists", label: "is set", valueKind: "none" }],
        valueOptions: [],
      },
    ],
  },
  {
    source: "guestlist",
    label: "Guestlist",
    fields: [
      {
        source: "guestlist",
        field: "id",
        label: "Guestlist",
        operators: [{ operator: "equals", label: "is", valueKind: "id" }],
        valueOptions: [{ value: "gl-artists", label: "Artists" }],
      },
    ],
  },
];

const labels = {
  alwaysShown: "Always shown",
  joinAll: "and",
  joinAny: "or",
  missingValue: "(removed)",
};

const statusApproved: Condition = {
  source: "attendee",
  field: "status",
  operator: "equals",
  value: { kind: "enum", value: "APPROVED" },
};
const guestlistArtists: Condition = {
  source: "guestlist",
  field: "id",
  operator: "equals",
  value: { kind: "id", id: "gl-artists" },
};

describe("summarizeConditions", () => {
  it("returns the always-shown label when there are no conditions", () => {
    expect(summarizeConditions([], "all", catalog, labels)).toBe(
      "Always shown",
    );
  });

  it("resolves an enum value to its option label", () => {
    expect(summarizeConditions([statusApproved], "all", catalog, labels)).toBe(
      "Status is Approved",
    );
  });

  it("resolves an id value to its option label", () => {
    expect(
      summarizeConditions([guestlistArtists], "all", catalog, labels),
    ).toBe("Guestlist is Artists");
  });

  it("joins with 'and' for logic=all and 'or' for logic=any", () => {
    const both = [statusApproved, guestlistArtists];
    expect(summarizeConditions(both, "all", catalog, labels)).toBe(
      "Status is Approved and Guestlist is Artists",
    );
    expect(summarizeConditions(both, "any", catalog, labels)).toBe(
      "Status is Approved or Guestlist is Artists",
    );
  });

  it("omits the operand for presence operators", () => {
    const exists: Condition = {
      source: "attendee.customField",
      field: "cf-1",
      operator: "exists",
      value: { kind: "none" },
    };
    expect(summarizeConditions([exists], "all", catalog, labels)).toBe(
      "Dietary is set",
    );
  });

  it("falls back to the missing label when an id reference is gone", () => {
    const removed: Condition = {
      source: "guestlist",
      field: "id",
      operator: "equals",
      value: { kind: "id", id: "gl-deleted" },
    };
    expect(summarizeConditions([removed], "all", catalog, labels)).toBe(
      "Guestlist is (removed)",
    );
  });
});

describe("buildConditionChips", () => {
  it("resolves field, operator, and value labels", () => {
    const [chip] = buildConditionChips([statusApproved], catalog, "(removed)");
    expect(chip).toEqual({
      fieldLabel: "Status",
      operatorLabel: "is",
      valueLabel: "Approved",
    });
  });

  it("falls back to raw source/field tokens for an unknown field", () => {
    const unknown: Condition = {
      source: "attendee",
      field: "mystery",
      operator: "equals",
      value: { kind: "enum", value: "X" },
    };
    const [chip] = buildConditionChips([unknown], catalog, "(removed)");
    expect(chip?.fieldLabel).toBe("mystery");
    expect(chip?.operatorLabel).toBe("equals");
    // Enum operand with no catalog match still shows the raw value.
    expect(chip?.valueLabel).toBe("X");
  });
});
