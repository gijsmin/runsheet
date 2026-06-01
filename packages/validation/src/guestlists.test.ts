import { describe, expect, it } from "vitest";
import {
  createCustomFieldInputSchema,
  createGuestlistInputSchema,
  generateCustomFieldKey,
  generateCustomFieldOptionValue,
  normalizeCustomFieldDefaultValue,
  normalizeCustomFieldOptions,
  normalizeGuestlistColor,
  reorderCustomFieldsInputSchema,
  reorderGuestlistsInputSchema,
  updateCustomFieldInputSchema,
} from "./guestlists";

describe("guestlist validation", () => {
  it("normalizes color and code prefix", () => {
    expect(normalizeGuestlistColor("#3af")).toBe("#33AAFF");
    expect(
      createGuestlistInputSchema.parse({
        name: "VIP",
        codePrefix: " vip ",
        color: "#abc",
      }),
    ).toMatchObject({
      codePrefix: "VIP",
      color: "#AABBCC",
    });
  });

  it("rejects prefixes that are not exactly 3 characters", () => {
    expect(() =>
      createGuestlistInputSchema.parse({ name: "n", codePrefix: "AB" }),
    ).toThrow();
    expect(() =>
      createGuestlistInputSchema.parse({ name: "n", codePrefix: "ABCD" }),
    ).toThrow();
    expect(() =>
      createGuestlistInputSchema.parse({ name: "n", codePrefix: "A-1" }),
    ).toThrow();
  });

  it("rejects invalid colors", () => {
    expect(() =>
      createGuestlistInputSchema.parse({
        name: "VIP",
        color: "blue",
      }),
    ).toThrow();
  });

  it("generates custom-field keys and option values with numeric suffixes", () => {
    expect(generateCustomFieldKey("Meal preference")).toBe("meal_preference");
    expect(generateCustomFieldOptionValue("Dinner", new Set(["dinner"]))).toBe(
      "dinner_2",
    );
  });

  it("normalizes options while preserving supplied values", () => {
    expect(
      normalizeCustomFieldOptions([
        { label: "VIP", value: "vip" },
        { label: "VIP" },
      ]),
    ).toEqual([
      { label: "VIP", value: "vip", sortOrder: 0 },
      { label: "VIP", value: "vip_2", sortOrder: 1 },
    ]);
  });

  it("validates select defaults against option values", () => {
    expect(
      createCustomFieldInputSchema.parse({
        label: "Meal",
        type: "SELECT",
        options: [{ label: "Dinner" }],
        defaultValue: "dinner",
      }).options,
    ).toEqual([{ label: "Dinner", value: "dinner", sortOrder: 0 }]);

    expect(() =>
      createCustomFieldInputSchema.parse({
        label: "Meal",
        type: "SELECT",
        options: [{ label: "Dinner" }],
        defaultValue: "lunch",
      }),
    ).toThrow();
  });

  it("rejects impossible calendar dates as custom-field defaults", () => {
    expect(
      createCustomFieldInputSchema.safeParse({
        label: "Arrival date",
        type: "DATE",
        defaultValue: "2026-02-28",
      }).success,
    ).toBe(true);
    expect(
      createCustomFieldInputSchema.safeParse({
        label: "Arrival date",
        type: "DATE",
        defaultValue: "2026-02-31",
      }).success,
    ).toBe(false);
    expect(
      normalizeCustomFieldDefaultValue({
        type: "date",
        options: [],
        defaultValue: "2026-13-01",
      }).ok,
    ).toBe(false);
  });

  it("rejects options for non-option field types", () => {
    expect(() =>
      createCustomFieldInputSchema.parse({
        label: "Notes",
        type: "TEXT",
        options: [{ label: "Nope" }],
      }),
    ).toThrow();
  });

  it("keeps update schemas independent of immutable key/type changes", () => {
    expect(updateCustomFieldInputSchema.parse({ label: "New label" })).toEqual({
      label: "New label",
    });
    expect(() => updateCustomFieldInputSchema.parse({})).toThrow();
  });

  it("validates reorder payload shapes", () => {
    expect(() =>
      reorderGuestlistsInputSchema.parse({ guestlistIds: [] }),
    ).toThrow();
    expect(() =>
      reorderCustomFieldsInputSchema.parse({ customFieldIds: [] }),
    ).toThrow();
  });
});
