import { describe, expect, it } from "vitest";
import {
  createItemInputSchema,
  itemAppliesToModeValues,
  itemAssignmentScopeValues,
  itemCategoryValues,
  itemColorSchema,
  itemDescriptionSchema,
  itemIconSchema,
  itemNameSchema,
  itemQuantityLimitModeValues,
  itemQuantityLimitSchema,
  itemStatusValues,
  normalizeItemColor,
  perDateLimitInputSchema,
  reorderItemsInputSchema,
  updateItemInputSchema,
} from "./items";

const eventDateIdA = "11111111-1111-4111-8111-111111111111";
const eventDateIdB = "22222222-2222-4222-8222-222222222222";
const guestlistIdA = "55555555-5555-4555-8555-555555555555";
const guestlistIdB = "66666666-6666-4666-8666-666666666666";
const itemIdA = "33333333-3333-4333-8333-333333333333";
const itemIdB = "44444444-4444-4444-8444-444444444444";

describe("item enum validation", () => {
  it("exports the item enum value lists", () => {
    expect(itemCategoryValues).toEqual([
      "access",
      "voucher",
      "logistics",
      "equipment",
      "merch",
      "other",
    ]);
    expect(itemAppliesToModeValues).toEqual([
      "specific_dates",
      "not_date_specific",
    ]);
    expect(itemAssignmentScopeValues).toEqual([
      "attendees",
      "orders",
      "attendees_and_orders",
      "operational",
    ]);
    expect(itemQuantityLimitModeValues).toEqual([
      "unlimited",
      "total",
      "per_date",
    ]);
    expect(itemStatusValues).toEqual(["active", "archived"]);
  });

  it("transforms GraphQL enum inputs to persisted values", () => {
    expect(
      createItemInputSchema.parse({
        name: "VIP wristband",
        category: "ACCESS",
        appliesToMode: "SPECIFIC_DATES",
        assignmentScope: "ATTENDEES_AND_ORDERS",
        quantityLimitMode: "PER_DATE",
        eventDateIds: [eventDateIdA],
      }),
    ).toMatchObject({
      name: "VIP wristband",
      category: "access",
      appliesToMode: "specific_dates",
      assignmentScope: "attendees_and_orders",
      quantityLimitMode: "per_date",
      eventDateIds: [eventDateIdA],
    });
  });

  it("rejects invalid enum inputs", () => {
    expect(() =>
      createItemInputSchema.parse({
        name: "VIP wristband",
        category: "TICKET",
        appliesToMode: "SPECIFIC_DATES",
        eventDateIds: [eventDateIdA],
      }),
    ).toThrow();
    expect(() =>
      createItemInputSchema.parse({
        name: "VIP wristband",
        category: "ACCESS",
        appliesToMode: "ALL_DATES",
      }),
    ).toThrow();
    expect(() =>
      createItemInputSchema.parse({
        name: "VIP wristband",
        category: "ACCESS",
        appliesToMode: "NOT_DATE_SPECIFIC",
        assignmentScope: "STAFF_ONLY",
      }),
    ).toThrow();
    expect(() =>
      createItemInputSchema.parse({
        name: "VIP wristband",
        category: "ACCESS",
        appliesToMode: "NOT_DATE_SPECIFIC",
        quantityLimitMode: "PER_ORDER",
      }),
    ).toThrow();
  });
});

describe("item field validation", () => {
  it("trims item names and enforces name length limits", () => {
    expect(itemNameSchema.parse("  VIP  ")).toBe("VIP");
    expect(itemNameSchema.parse("A")).toBe("A");
    expect(itemNameSchema.parse("A".repeat(80))).toBe("A".repeat(80));
    expect(() => itemNameSchema.parse("   ")).toThrow();
    expect(() => itemNameSchema.parse("A".repeat(81))).toThrow();
  });

  it("normalizes nullable descriptions", () => {
    expect(itemDescriptionSchema.parse(null)).toBeNull();
    expect(itemDescriptionSchema.parse("  Notes  ")).toBe("Notes");
    expect(itemDescriptionSchema.parse("   ")).toBeNull();
    expect(itemDescriptionSchema.parse("A".repeat(500))).toBe("A".repeat(500));
    expect(() => itemDescriptionSchema.parse("A".repeat(501))).toThrow();
  });

  it("normalizes and validates item colors", () => {
    expect(normalizeItemColor("#3af")).toBe("#33AAFF");
    expect(itemColorSchema.parse(null)).toBeNull();
    expect(itemColorSchema.parse("  #abc  ")).toBe("#AABBCC");
    expect(itemColorSchema.parse("#aabbcc")).toBe("#AABBCC");
    expect(itemColorSchema.parse("   ")).toBeNull();

    for (const invalid of ["blue", "AABBCC", "#12", "#12345G", "#1234567"]) {
      expect(() => itemColorSchema.parse(invalid)).toThrow();
    }
  });

  it("normalizes and validates item icons", () => {
    const maxLengthIcon = `a${"1".repeat(39)}`;
    expect(itemIconSchema.parse(null)).toBeNull();
    expect(itemIconSchema.parse("  clipboard-list  ")).toBe("clipboard-list");
    expect(itemIconSchema.parse(maxLengthIcon)).toBe(maxLengthIcon);
    expect(itemIconSchema.parse("   ")).toBeNull();

    for (const invalid of [
      "ClipboardList",
      "clipboard_list",
      "1clipboard",
      "-clipboard",
      `a${"1".repeat(40)}`,
    ]) {
      expect(() => itemIconSchema.parse(invalid)).toThrow();
    }
  });

  it("validates item-wide quantity limits", () => {
    expect(itemQuantityLimitSchema.parse(null)).toBeNull();
    expect(itemQuantityLimitSchema.parse(1)).toBe(1);
    expect(itemQuantityLimitSchema.parse(250)).toBe(250);

    for (const invalid of [0, -1, 1.5, Number.NaN, "1"]) {
      expect(() => itemQuantityLimitSchema.parse(invalid)).toThrow();
    }
  });
});

describe("createItemInputSchema", () => {
  it("accepts not-date-specific items without event date ids", () => {
    expect(
      createItemInputSchema.parse({
        name: "Crew shirt",
        category: "MERCH",
        appliesToMode: "NOT_DATE_SPECIFIC",
      }),
    ).toMatchObject({
      name: "Crew shirt",
      category: "merch",
      appliesToMode: "not_date_specific",
    });

    expect(
      createItemInputSchema.parse({
        name: "Crew shirt",
        category: "MERCH",
        appliesToMode: "NOT_DATE_SPECIFIC",
        eventDateIds: [],
      }).eventDateIds,
    ).toEqual([]);
  });

  it("accepts optional quantity limits and guestlist targeting", () => {
    const omitted = createItemInputSchema.parse({
      name: "Crew shirt",
      category: "MERCH",
      appliesToMode: "NOT_DATE_SPECIFIC",
    });

    expect("quantityLimit" in omitted).toBe(false);
    expect("guestlistIds" in omitted).toBe(false);

    expect(
      createItemInputSchema.parse({
        name: "Crew shirt",
        category: "MERCH",
        appliesToMode: "NOT_DATE_SPECIFIC",
        quantityLimit: null,
      }),
    ).toMatchObject({
      quantityLimit: null,
    });

    expect(
      createItemInputSchema.parse({
        name: "Meal voucher",
        category: "VOUCHER",
        appliesToMode: "SPECIFIC_DATES",
        assignmentScope: "ORDERS",
        quantityLimitMode: "TOTAL",
        eventDateIds: [eventDateIdA],
        quantityLimit: 100,
        guestlistIds: [guestlistIdA, guestlistIdB],
      }),
    ).toMatchObject({
      assignmentScope: "orders",
      quantityLimitMode: "total",
      quantityLimit: 100,
      guestlistIds: [guestlistIdA, guestlistIdB],
    });

    expect(
      createItemInputSchema.parse({
        name: "All-guestlist pass",
        category: "ACCESS",
        appliesToMode: "NOT_DATE_SPECIFIC",
        guestlistIds: [],
      }).guestlistIds,
    ).toEqual([]);
  });

  it("rejects invalid quantity limits and guestlist ids", () => {
    const validInput = {
      name: "Meal voucher",
      category: "VOUCHER",
      appliesToMode: "SPECIFIC_DATES",
      eventDateIds: [eventDateIdA],
    };

    for (const quantityLimit of [0, -1, 1.5, Number.NaN, "1"]) {
      expect(() =>
        createItemInputSchema.parse({ ...validInput, quantityLimit }),
      ).toThrow();
    }

    expect(() =>
      createItemInputSchema.parse({
        ...validInput,
        guestlistIds: [guestlistIdA, guestlistIdA],
      }),
    ).toThrow();
    expect(() =>
      createItemInputSchema.parse({
        ...validInput,
        guestlistIds: ["not-a-uuid"],
      }),
    ).toThrow();
  });

  it("requires non-empty unique eventDateIds for specific_dates", () => {
    expect(() =>
      createItemInputSchema.parse({
        name: "Parking",
        category: "LOGISTICS",
        appliesToMode: "SPECIFIC_DATES",
      }),
    ).toThrow();
    expect(() =>
      createItemInputSchema.parse({
        name: "Parking",
        category: "LOGISTICS",
        appliesToMode: "SPECIFIC_DATES",
        eventDateIds: [],
      }),
    ).toThrow();
    expect(() =>
      createItemInputSchema.parse({
        name: "Parking",
        category: "LOGISTICS",
        appliesToMode: "SPECIFIC_DATES",
        eventDateIds: [eventDateIdA, eventDateIdA],
      }),
    ).toThrow();
    expect(() =>
      createItemInputSchema.parse({
        name: "Parking",
        category: "LOGISTICS",
        appliesToMode: "SPECIFIC_DATES",
        eventDateIds: ["not-a-uuid"],
      }),
    ).toThrow();
  });

  it("rejects event date ids for not_date_specific", () => {
    expect(() =>
      createItemInputSchema.parse({
        name: "Crew shirt",
        category: "MERCH",
        appliesToMode: "NOT_DATE_SPECIFIC",
        eventDateIds: [eventDateIdA],
      }),
    ).toThrow();
  });

  it("rejects standalone eventDateIndices and sortOrder", () => {
    const validInput = {
      name: "Meal voucher",
      category: "VOUCHER",
      appliesToMode: "SPECIFIC_DATES",
      eventDateIds: [eventDateIdA],
    };
    const parsed = createItemInputSchema.parse(validInput);

    expect("eventDateIndices" in parsed).toBe(false);
    expect(() =>
      createItemInputSchema.parse({
        ...validInput,
        eventDateIndices: [0],
      }),
    ).toThrow();
    expect(() =>
      createItemInputSchema.parse({
        ...validInput,
        sortOrder: 1,
      }),
    ).toThrow();
  });

  it("enforces quantityLimitMode and quantityLimit consistency", () => {
    const base = {
      name: "Meal voucher",
      category: "VOUCHER",
      appliesToMode: "NOT_DATE_SPECIFIC",
    } as const;

    // unlimited + positive quantityLimit → reject
    expect(
      createItemInputSchema.safeParse({
        ...base,
        quantityLimitMode: "UNLIMITED",
        quantityLimit: 5,
      }).success,
    ).toBe(false);

    // unlimited + no quantityLimit → accept
    expect(
      createItemInputSchema.safeParse({
        ...base,
        quantityLimitMode: "UNLIMITED",
      }).success,
    ).toBe(true);

    // unlimited + explicit null → accept
    expect(
      createItemInputSchema.safeParse({
        ...base,
        quantityLimitMode: "UNLIMITED",
        quantityLimit: null,
      }).success,
    ).toBe(true);

    // total + positive quantityLimit → accept
    expect(
      createItemInputSchema.safeParse({
        ...base,
        quantityLimitMode: "TOTAL",
        quantityLimit: 5,
      }).success,
    ).toBe(true);

    // total + missing quantityLimit → reject
    expect(
      createItemInputSchema.safeParse({
        ...base,
        quantityLimitMode: "TOTAL",
      }).success,
    ).toBe(false);

    // total + explicit null → reject
    expect(
      createItemInputSchema.safeParse({
        ...base,
        quantityLimitMode: "TOTAL",
        quantityLimit: null,
      }).success,
    ).toBe(false);

    // per_date semantics intentionally unconstrained — accepts both shapes
    expect(
      createItemInputSchema.safeParse({
        ...base,
        quantityLimitMode: "PER_DATE",
      }).success,
    ).toBe(true);
    expect(
      createItemInputSchema.safeParse({
        ...base,
        quantityLimitMode: "PER_DATE",
        quantityLimit: 5,
      }).success,
    ).toBe(true);
  });
});

describe("updateItemInputSchema", () => {
  it("requires at least one patch field", () => {
    expect(() => updateItemInputSchema.parse({})).toThrow();
  });

  it("accepts single-field patches and nullable field clearing", () => {
    expect(updateItemInputSchema.parse({ name: "  New name  " })).toEqual({
      name: "New name",
    });
    expect(updateItemInputSchema.parse({ description: null })).toEqual({
      description: null,
    });
    expect(updateItemInputSchema.parse({ color: "   " })).toEqual({
      color: null,
    });
    expect(updateItemInputSchema.parse({ icon: null })).toEqual({ icon: null });
    expect(updateItemInputSchema.parse({ quantityLimit: null })).toEqual({
      quantityLimit: null,
    });
    expect(updateItemInputSchema.parse({ quantityLimit: 25 })).toEqual({
      quantityLimit: 25,
    });
    expect(
      updateItemInputSchema.parse({ assignmentScope: "OPERATIONAL" }),
    ).toEqual({
      assignmentScope: "operational",
    });
    expect(
      updateItemInputSchema.parse({ quantityLimitMode: "PER_DATE" }),
    ).toEqual({
      quantityLimitMode: "per_date",
    });
    expect(updateItemInputSchema.parse({ guestlistIds: [] })).toEqual({
      guestlistIds: [],
    });
    expect(
      updateItemInputSchema.parse({ guestlistIds: [guestlistIdA] }),
    ).toEqual({ guestlistIds: [guestlistIdA] });
  });

  it("preserves date scope unless appliesToMode is supplied", () => {
    expect(() =>
      updateItemInputSchema.parse({ eventDateIds: [eventDateIdA] }),
    ).toThrow();
  });

  it("replaces date scope when appliesToMode is supplied", () => {
    expect(
      updateItemInputSchema.parse({
        appliesToMode: "SPECIFIC_DATES",
        eventDateIds: [eventDateIdA, eventDateIdB],
      }),
    ).toEqual({
      appliesToMode: "specific_dates",
      eventDateIds: [eventDateIdA, eventDateIdB],
    });

    expect(
      updateItemInputSchema.parse({
        appliesToMode: "NOT_DATE_SPECIFIC",
        eventDateIds: [],
      }),
    ).toEqual({
      appliesToMode: "not_date_specific",
      eventDateIds: [],
    });
  });

  it("rejects invalid update date-scope replacements", () => {
    expect(() =>
      updateItemInputSchema.parse({ appliesToMode: "SPECIFIC_DATES" }),
    ).toThrow();
    expect(() =>
      updateItemInputSchema.parse({
        appliesToMode: "SPECIFIC_DATES",
        eventDateIds: [eventDateIdA, eventDateIdA],
      }),
    ).toThrow();
    expect(() =>
      updateItemInputSchema.parse({
        appliesToMode: "NOT_DATE_SPECIFIC",
        eventDateIds: [eventDateIdA],
      }),
    ).toThrow();
  });

  it("rejects invalid update quantity limits and guestlist ids", () => {
    for (const quantityLimit of [0, -1, 1.5, Number.NaN, "1"]) {
      expect(() => updateItemInputSchema.parse({ quantityLimit })).toThrow();
    }

    expect(() =>
      updateItemInputSchema.parse({
        guestlistIds: [guestlistIdA, guestlistIdA],
      }),
    ).toThrow();
    expect(() =>
      updateItemInputSchema.parse({ guestlistIds: ["not-a-uuid"] }),
    ).toThrow();
  });

  it("rejects standalone eventDateIndices and sortOrder", () => {
    expect(() =>
      updateItemInputSchema.parse({ eventDateIndices: [0] }),
    ).toThrow();
    expect(() => updateItemInputSchema.parse({ sortOrder: 1 })).toThrow();
  });

  it("enforces quantityLimitMode and quantityLimit consistency on patches", () => {
    // Both fields together — consistent → accept
    expect(
      updateItemInputSchema.safeParse({
        quantityLimitMode: "UNLIMITED",
        quantityLimit: null,
      }).success,
    ).toBe(true);
    expect(
      updateItemInputSchema.safeParse({
        quantityLimitMode: "TOTAL",
        quantityLimit: 50,
      }).success,
    ).toBe(true);

    // Both fields together — inconsistent → reject
    expect(
      updateItemInputSchema.safeParse({
        quantityLimitMode: "UNLIMITED",
        quantityLimit: 5,
      }).success,
    ).toBe(false);
    expect(
      updateItemInputSchema.safeParse({
        quantityLimitMode: "TOTAL",
        quantityLimit: null,
      }).success,
    ).toBe(false);

    // Mode supplied without limit — total still requires a limit
    expect(
      updateItemInputSchema.safeParse({ quantityLimitMode: "TOTAL" }).success,
    ).toBe(false);

    // Limit supplied without mode — helper short-circuits, accepted
    expect(updateItemInputSchema.safeParse({ quantityLimit: 25 }).success).toBe(
      true,
    );
  });
});

describe("perDateLimitInputSchema", () => {
  it("accepts arrays of positive integer limits keyed by uuid", () => {
    expect(
      perDateLimitInputSchema.parse([
        { eventDateId: eventDateIdA, limit: 5 },
        { eventDateId: eventDateIdB, limit: 3 },
      ]),
    ).toEqual([
      { eventDateId: eventDateIdA, limit: 5 },
      { eventDateId: eventDateIdB, limit: 3 },
    ]);
    expect(perDateLimitInputSchema.parse([])).toEqual([]);
  });

  it("rejects non-positive, non-integer, or non-uuid entries", () => {
    for (const limit of [0, -1, 1.5, Number.NaN, "1"]) {
      expect(() =>
        perDateLimitInputSchema.parse([{ eventDateId: eventDateIdA, limit }]),
      ).toThrow();
    }
    expect(() =>
      perDateLimitInputSchema.parse([{ eventDateId: "not-a-uuid", limit: 5 }]),
    ).toThrow();
  });
});

describe("createItemInputSchema perDateLimits and items-path conflict", () => {
  const base = {
    name: "Per-date pass",
    category: "ACCESS",
  } as const;

  it("accepts perDateLimits when quantityLimitMode is per_date", () => {
    expect(
      createItemInputSchema.parse({
        ...base,
        appliesToMode: "NOT_DATE_SPECIFIC",
        quantityLimitMode: "PER_DATE",
        perDateLimits: [{ eventDateId: eventDateIdA, limit: 5 }],
      }).perDateLimits,
    ).toEqual([{ eventDateId: eventDateIdA, limit: 5 }]);
  });

  it("rejects perDateLimits when quantityLimitMode is not per_date", () => {
    expect(
      createItemInputSchema.safeParse({
        ...base,
        appliesToMode: "NOT_DATE_SPECIFIC",
        quantityLimitMode: "UNLIMITED",
        perDateLimits: [{ eventDateId: eventDateIdA, limit: 5 }],
      }).success,
    ).toBe(false);
    expect(
      createItemInputSchema.safeParse({
        ...base,
        appliesToMode: "NOT_DATE_SPECIFIC",
        quantityLimitMode: "TOTAL",
        quantityLimit: 10,
        perDateLimits: [{ eventDateId: eventDateIdA, limit: 5 }],
      }).success,
    ).toBe(false);
  });

  it("rejects duplicate per-date entries", () => {
    expect(
      createItemInputSchema.safeParse({
        ...base,
        appliesToMode: "NOT_DATE_SPECIFIC",
        quantityLimitMode: "PER_DATE",
        perDateLimits: [
          { eventDateId: eventDateIdA, limit: 5 },
          { eventDateId: eventDateIdA, limit: 7 },
        ],
      }).success,
    ).toBe(false);
  });

  it("rejects an appliesToMode that disagrees with eventDateIds (items-path conflict)", () => {
    // Client says SPECIFIC_DATES but sends empty array.
    expect(
      createItemInputSchema.safeParse({
        ...base,
        appliesToMode: "SPECIFIC_DATES",
        eventDateIds: [],
      }).success,
    ).toBe(false);
    // Client says NOT_DATE_SPECIFIC but sends a non-empty array.
    expect(
      createItemInputSchema.safeParse({
        ...base,
        appliesToMode: "NOT_DATE_SPECIFIC",
        eventDateIds: [eventDateIdA],
      }).success,
    ).toBe(false);
  });

  it("accepts matching appliesToMode/eventDateIds", () => {
    expect(
      createItemInputSchema.safeParse({
        ...base,
        appliesToMode: "SPECIFIC_DATES",
        eventDateIds: [eventDateIdA],
      }).success,
    ).toBe(true);
    expect(
      createItemInputSchema.safeParse({
        ...base,
        appliesToMode: "NOT_DATE_SPECIFIC",
        eventDateIds: [],
      }).success,
    ).toBe(true);
  });
});

describe("updateItemInputSchema perDateLimits and items-path conflict", () => {
  it("accepts perDateLimits without other fields", () => {
    expect(
      updateItemInputSchema.parse({
        perDateLimits: [{ eventDateId: eventDateIdA, limit: 5 }],
      }),
    ).toEqual({
      perDateLimits: [{ eventDateId: eventDateIdA, limit: 5 }],
    });
  });

  it("rejects perDateLimits paired with non-per_date quantityLimitMode", () => {
    expect(
      updateItemInputSchema.safeParse({
        quantityLimitMode: "UNLIMITED",
        perDateLimits: [{ eventDateId: eventDateIdA, limit: 5 }],
      }).success,
    ).toBe(false);
    expect(
      updateItemInputSchema.safeParse({
        quantityLimitMode: "TOTAL",
        quantityLimit: 10,
        perDateLimits: [{ eventDateId: eventDateIdA, limit: 5 }],
      }).success,
    ).toBe(false);
  });

  it("rejects appliesToMode that disagrees with eventDateIds on update", () => {
    expect(
      updateItemInputSchema.safeParse({
        appliesToMode: "SPECIFIC_DATES",
        eventDateIds: [],
      }).success,
    ).toBe(false);
    expect(
      updateItemInputSchema.safeParse({
        appliesToMode: "NOT_DATE_SPECIFIC",
        eventDateIds: [eventDateIdA],
      }).success,
    ).toBe(false);
  });
});

describe("reorderItemsInputSchema", () => {
  it("accepts non-empty unique item ids", () => {
    expect(
      reorderItemsInputSchema.parse({ itemIds: [itemIdA, itemIdB] }),
    ).toEqual({ itemIds: [itemIdA, itemIdB] });
  });

  it("rejects empty, invalid, duplicate, and unrelated reorder payloads", () => {
    expect(() => reorderItemsInputSchema.parse({ itemIds: [] })).toThrow();
    expect(() =>
      reorderItemsInputSchema.parse({ itemIds: ["not-a-uuid"] }),
    ).toThrow();
    expect(() =>
      reorderItemsInputSchema.parse({ itemIds: [itemIdA, itemIdA] }),
    ).toThrow();
    expect(() =>
      reorderItemsInputSchema.parse({ itemIds: [itemIdA], sortOrder: 1 }),
    ).toThrow();
  });
});
