import { describe, expect, it } from "vitest";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";
import {
  buildCustomFieldValueSet,
  customFieldValueEquals,
  formatCustomFieldDisplay,
  validateCustomFieldValue,
} from "./attendee-detail-fields";

const field = (
  overrides: Partial<CustomFieldRecord> &
    Pick<CustomFieldRecord, "id" | "type">,
): CustomFieldRecord =>
  ({
    label: overrides.id,
    required: false,
    sticky: false,
    sortOrder: 0,
    description: null,
    options: null,
    defaultValue: null,
    status: "ACTIVE",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  }) as CustomFieldRecord;

const options = [
  { value: "veg", label: "Vegetarian", sortOrder: 0 },
  { value: "vegan", label: "Vegan", sortOrder: 1 },
];

const labels = { checkboxYes: "Yes", multiSelectSeparator: ", " };

describe("validateCustomFieldValue", () => {
  it("rejects an empty required field", () => {
    expect(
      validateCustomFieldValue(
        field({ id: "c", type: "TEXT", required: true }),
        "",
      ),
    ).toEqual({ ok: false, errorKey: "attendees.fields.errors.required" });
  });

  it("normalizes an empty optional field to null", () => {
    expect(
      validateCustomFieldValue(field({ id: "c", type: "TEXT" }), "   "),
    ).toEqual({ ok: true, value: null });
  });

  it("coerces a numeric string for number fields", () => {
    expect(
      validateCustomFieldValue(field({ id: "n", type: "NUMBER" }), " 3.5 "),
    ).toEqual({ ok: true, value: 3.5 });
  });

  it("rejects a non-numeric number field", () => {
    expect(
      validateCustomFieldValue(field({ id: "n", type: "NUMBER" }), "abc").ok,
    ).toBe(false);
  });

  it("rejects a select value outside the options", () => {
    expect(
      validateCustomFieldValue(
        field({ id: "s", type: "SELECT", options }),
        "nope",
      ),
    ).toEqual({ ok: false, errorKey: "attendees.fields.errors.invalidOption" });
  });

  it("lowercases and accepts a valid email field", () => {
    expect(
      validateCustomFieldValue(
        field({ id: "e", type: "EMAIL" }),
        "ADA@Example.com",
      ),
    ).toEqual({ ok: true, value: "ada@example.com" });
  });
});

describe("customFieldValueEquals", () => {
  it("compares scalars", () => {
    expect(customFieldValueEquals("a", "a")).toBe(true);
    expect(customFieldValueEquals("a", "b")).toBe(false);
  });

  it("compares arrays order-sensitively", () => {
    expect(customFieldValueEquals(["a", "b"], ["a", "b"])).toBe(true);
    expect(customFieldValueEquals(["a", "b"], ["b", "a"])).toBe(false);
  });
});

describe("buildCustomFieldValueSet", () => {
  it("replaces one field and preserves the rest of the stored set", () => {
    const active = [
      field({ id: "company", type: "TEXT" }),
      field({ id: "role", type: "TEXT" }),
    ];
    const stored = new Map<string, string | number | boolean | string[] | null>(
      [
        ["company", "Acme"],
        ["role", "Manager"],
      ],
    );
    expect(
      buildCustomFieldValueSet(active, stored, "company", "NewCo"),
    ).toEqual([
      { customFieldId: "company", value: "NewCo" },
      { customFieldId: "role", value: "Manager" },
    ]);
  });

  it("defaults a missing stored value to null", () => {
    const active = [field({ id: "role", type: "TEXT" })];
    expect(buildCustomFieldValueSet(active, new Map(), "role", "Lead")).toEqual(
      [{ customFieldId: "role", value: "Lead" }],
    );
  });
});

describe("formatCustomFieldDisplay", () => {
  it("renders a select option's label, not its value", () => {
    expect(
      formatCustomFieldDisplay(
        field({ id: "s", type: "SELECT", options }),
        "veg",
        labels,
      ),
    ).toBe("Vegetarian");
  });

  it("joins multi-select labels and returns empty for none", () => {
    const f = field({ id: "m", type: "MULTI_SELECT", options });
    expect(formatCustomFieldDisplay(f, ["veg", "vegan"], labels)).toBe(
      "Vegetarian, Vegan",
    );
    expect(formatCustomFieldDisplay(f, [], labels)).toBe("");
  });

  it("renders a checked box as the yes label and empty otherwise", () => {
    const f = field({ id: "vip", type: "CHECKBOX" });
    expect(formatCustomFieldDisplay(f, true, labels)).toBe("Yes");
    expect(formatCustomFieldDisplay(f, false, labels)).toBe("");
  });

  it("formats a date value instead of leaking the raw ISO string", () => {
    const f = field({ id: "arrival", type: "DATE" });
    expect(formatCustomFieldDisplay(f, "2002-12-12", labels)).toBe(
      "Dec 12, 2002",
    );
    expect(formatCustomFieldDisplay(f, "2026-06-20", labels)).toBe(
      "Jun 20, 2026",
    );
  });

  it("returns empty for a blank date and leaves an unparseable value as-is", () => {
    const f = field({ id: "arrival", type: "DATE" });
    expect(formatCustomFieldDisplay(f, "", labels)).toBe("");
    expect(formatCustomFieldDisplay(f, "not-a-date", labels)).toBe(
      "not-a-date",
    );
  });
});
