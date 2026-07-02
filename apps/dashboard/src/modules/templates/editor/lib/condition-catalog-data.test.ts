import { describe, expect, it } from "vitest";
import { toConditionCustomFields } from "./condition-catalog-data";

/** A guestlist as fetched by EventItems, narrowed to the custom-field slice the
 *  mapper reads. `options` is the raw JSON scalar (typed `unknown`). */
const guestlist = (
  customFields: {
    id: string;
    key?: string | undefined;
    label: string;
    type: string;
    options: unknown;
  }[],
) => ({ customFields });

describe("toConditionCustomFields", () => {
  it("returns no fields when there are no guestlists", () => {
    expect(toConditionCustomFields([])).toEqual([]);
  });

  it("returns no fields when guestlists have no custom fields", () => {
    expect(toConditionCustomFields([guestlist([])])).toEqual([]);
  });

  it("maps a custom field to id, label, type, and parsed options", () => {
    const result = toConditionCustomFields([
      guestlist([
        {
          id: "cf-diet",
          key: "dietary",
          label: "Dietary",
          type: "SELECT",
          options: [
            { value: "vegan", label: "Vegan", sortOrder: 0 },
            { value: "halal", label: "Halal", sortOrder: 1 },
          ],
        },
      ]),
    ]);

    expect(result).toEqual([
      {
        id: "cf-diet",
        key: "dietary",
        label: "Dietary",
        type: "SELECT",
        options: [
          { value: "vegan", label: "Vegan" },
          { value: "halal", label: "Halal" },
        ],
      },
    ]);
  });

  it("yields empty options for a text field whose options are null", () => {
    const result = toConditionCustomFields([
      guestlist([
        { id: "cf-note", label: "Note", type: "TEXT", options: null },
      ]),
    ]);

    expect(result).toEqual([
      {
        id: "cf-note",
        key: "cf-note",
        label: "Note",
        type: "TEXT",
        options: [],
      },
    ]);
  });

  it("drops malformed option entries, keeping only well-formed ones", () => {
    const result = toConditionCustomFields([
      guestlist([
        {
          id: "cf-mix",
          label: "Mixed",
          type: "MULTI_SELECT",
          options: [
            { value: "ok", label: "Okay" },
            { value: 42, label: "bad value type" },
            { label: "missing value" },
            "not an object",
            null,
          ],
        },
      ]),
    ]);

    expect(result[0]?.options).toEqual([{ value: "ok", label: "Okay" }]);
  });

  it("dedupes a custom field shared across guestlists, keeping the first", () => {
    const shared = {
      id: "cf-tier",
      label: "Tier",
      type: "SELECT",
      options: [{ value: "gold", label: "Gold" }],
    };
    const result = toConditionCustomFields([
      guestlist([shared]),
      guestlist([{ ...shared, label: "Tier (duplicate)" }]),
    ]);

    expect(result).toHaveLength(1);
    expect(result[0]?.label).toBe("Tier");
  });

  it("preserves the raw GraphQL type string for non-option fields", () => {
    const result = toConditionCustomFields([
      guestlist([
        { id: "cf-vip", label: "VIP", type: "CHECKBOX", options: null },
      ]),
    ]);

    expect(result[0]?.type).toBe("CHECKBOX");
    expect(result[0]?.options).toEqual([]);
  });
});
