import type { AttendeeCustomFieldValueData } from "@runsheet/database";
import type { Condition, ConditionalAttrs } from "@runsheet/validation";
import { describe, expect, it } from "vitest";
import type { BriefingAssignedItem, BriefingData } from "./briefing-data";
import { evaluateConditional } from "./evaluate-condition";

const data = (
  over: {
    status?: string;
    source?: string;
    customFieldValues?: Map<string, AttendeeCustomFieldValueData>;
    assignedItems?: BriefingAssignedItem[];
  } = {},
): BriefingData => ({
  attendee: {
    status: over.status ?? "approved",
    source: over.source ?? "internal",
  } as unknown as BriefingData["attendee"],
  guestlist: { id: "gl-1" } as unknown as BriefingData["guestlist"],
  event: {} as unknown as BriefingData["event"],
  customFieldValues: over.customFieldValues ?? new Map(),
  customFields: [],
  assignedItems: over.assignedItems ?? [],
  eventDates: [],
});

const attrs = (
  logic: "all" | "any",
  conditions: Condition[],
): ConditionalAttrs => ({ version: 1, logic, conditions });

const cond = (
  source: string,
  field: string,
  operator: string,
  value: Condition["value"],
): Condition => ({ source, field, operator, value }) as Condition;

describe("evaluateConditional", () => {
  it("shows a block with no conditions", () => {
    expect(evaluateConditional(attrs("all", []), data())).toBe(true);
  });

  it("evaluates attendee.status equals / not_equals", () => {
    const d = data({ status: "approved" });
    expect(
      evaluateConditional(
        attrs("all", [
          cond("attendee", "status", "equals", {
            kind: "enum",
            value: "approved",
          }),
        ]),
        d,
      ),
    ).toBe(true);
    expect(
      evaluateConditional(
        attrs("all", [
          cond("attendee", "status", "not_equals", {
            kind: "enum",
            value: "approved",
          }),
        ]),
        d,
      ),
    ).toBe(false);
  });

  it("combines with ALL (every) vs ANY (some)", () => {
    const d = data({ status: "approved", source: "internal" });
    const t = cond("attendee", "status", "equals", {
      kind: "enum",
      value: "approved",
    });
    const f = cond("attendee", "source", "equals", {
      kind: "enum",
      value: "import",
    });
    expect(evaluateConditional(attrs("all", [t, f]), d)).toBe(false);
    expect(evaluateConditional(attrs("any", [t, f]), d)).toBe(true);
  });

  it("evaluates guestlist.id", () => {
    const d = data();
    expect(
      evaluateConditional(
        attrs("all", [
          cond("guestlist", "id", "equals", { kind: "id", id: "gl-1" }),
        ]),
        d,
      ),
    ).toBe(true);
    expect(
      evaluateConditional(
        attrs("all", [
          cond("guestlist", "id", "equals", { kind: "id", id: "gl-2" }),
        ]),
        d,
      ),
    ).toBe(false);
  });

  it("evaluates attendee.customField exists / equals / includes", () => {
    const d = data({
      customFieldValues: new Map<string, AttendeeCustomFieldValueData>([
        ["cf-1", "VIP"],
        ["cf-2", ["x", "y"]],
      ]),
    });
    expect(
      evaluateConditional(
        attrs("all", [
          cond("attendee.customField", "cf-1", "exists", { kind: "none" }),
        ]),
        d,
      ),
    ).toBe(true);
    expect(
      evaluateConditional(
        attrs("all", [
          cond("attendee.customField", "cf-9", "not_exists", { kind: "none" }),
        ]),
        d,
      ),
    ).toBe(true);
    expect(
      evaluateConditional(
        attrs("all", [
          cond("attendee.customField", "cf-1", "equals", {
            kind: "text",
            text: "VIP",
          }),
        ]),
        d,
      ),
    ).toBe(true);
    expect(
      evaluateConditional(
        attrs("all", [
          cond("attendee.customField", "cf-2", "includes", {
            kind: "enum",
            value: "x",
          }),
        ]),
        d,
      ),
    ).toBe(true);
  });

  it("evaluates assignedItems item / category", () => {
    const d = data({
      assignedItems: [
        {
          itemId: "item-1",
          itemName: "Wristband",
          note: null,
          category: "credential",
          status: "approved",
          eventDateId: null,
        },
      ],
    });
    expect(
      evaluateConditional(
        attrs("all", [
          cond("assignedItems", "item", "has_assigned_item", {
            kind: "id",
            id: "item-1",
          }),
        ]),
        d,
      ),
    ).toBe(true);
    expect(
      evaluateConditional(
        attrs("all", [
          cond("assignedItems", "category", "has_any_assigned_item", {
            kind: "enum",
            value: "credential",
          }),
        ]),
        d,
      ),
    ).toBe(true);
    expect(
      evaluateConditional(
        attrs("all", [
          cond("assignedItems", "item", "does_not_have_assigned_item", {
            kind: "id",
            id: "item-9",
          }),
        ]),
        d,
      ),
    ).toBe(true);
  });

  it("evaluates an unknown/stale reference as false (branch hidden)", () => {
    expect(
      evaluateConditional(
        attrs("all", [
          cond("unknownSource", "x", "equals", { kind: "text", text: "y" }),
        ]),
        data(),
      ),
    ).toBe(false);
  });

  it("inverts the match in hide mode", () => {
    const d = data({ status: "approved" });
    const matchApproved = cond("attendee", "status", "equals", {
      kind: "enum",
      value: "approved",
    });
    const matchDeclined = cond("attendee", "status", "equals", {
      kind: "enum",
      value: "declined",
    });
    // show (default): matched → shown.
    expect(
      evaluateConditional(
        { version: 1, mode: "show", logic: "all", conditions: [matchApproved] },
        d,
      ),
    ).toBe(true);
    // hide: matched → hidden.
    expect(
      evaluateConditional(
        { version: 1, mode: "hide", logic: "all", conditions: [matchApproved] },
        d,
      ),
    ).toBe(false);
    // hide: not matched → shown.
    expect(
      evaluateConditional(
        { version: 1, mode: "hide", logic: "all", conditions: [matchDeclined] },
        d,
      ),
    ).toBe(true);
  });

  it("treats empty conditions as shown regardless of mode", () => {
    expect(
      evaluateConditional(
        { version: 1, mode: "hide", logic: "all", conditions: [] },
        data(),
      ),
    ).toBe(true);
  });
});
