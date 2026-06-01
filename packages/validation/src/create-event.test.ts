import { describe, expect, it } from "vitest";
import { createEventInputSchema } from "./index";

const showDay = {
  name: "Show day",
  startsAt: "2026-06-01T10:00:00.000Z",
  endsAt: "2026-06-01T22:00:00.000Z",
  isShowDay: true,
};

const setupInput = {
  name: "Summer Festival",
  description: "  Internal notes  ",
  location: "  Main Hall  ",
  timezone: "Europe/Amsterdam",
  slug: "summer-festival",
  dates: [showDay],
  guestlists: [{ name: "Guests", description: "Main list", color: "#3af" }],
};

describe("createEventInputSchema", () => {
  it("parses a minimum setup payload", () => {
    const parsed = createEventInputSchema.parse({
      name: "  Summer Festival  ",
      timezone: "Europe/Amsterdam",
      dates: [showDay],
      guestlists: [{ name: "Guests" }],
    });

    expect(parsed).toMatchObject({
      name: "Summer Festival",
      timezone: "Europe/Amsterdam",
      dates: [{ isShowDay: true }],
      guestlists: [{ name: "Guests" }],
    });
    expect(parsed.dates[0]?.startsAt).toBeInstanceOf(Date);
  });

  it("requires a name and enforces the name length limit", () => {
    expect(
      createEventInputSchema.safeParse({
        ...setupInput,
        name: "   ",
      }).success,
    ).toBe(false);
    expect(
      createEventInputSchema.safeParse({
        ...setupInput,
        name: "A".repeat(121),
      }).success,
    ).toBe(false);
  });

  it("requires a timezone", () => {
    expect(
      createEventInputSchema.safeParse({
        ...setupInput,
        timezone: "",
      }).success,
    ).toBe(false);
  });

  it("accepts optional basics fields and normalizes known field schemas", () => {
    const parsed = createEventInputSchema.parse(setupInput);

    expect(parsed.description).toBe("Internal notes");
    expect(parsed.location).toBe("Main Hall");
    expect(parsed.guestlists[0]?.color).toBe("#33AAFF");
  });

  it("requires at least one date and at least one Show day", () => {
    expect(
      createEventInputSchema.safeParse({
        ...setupInput,
        dates: [],
      }).success,
    ).toBe(false);
    expect(
      createEventInputSchema.safeParse({
        ...setupInput,
        dates: [{ ...showDay, isShowDay: false }],
      }).success,
    ).toBe(false);
  });

  it("requires date endsAt to be after startsAt", () => {
    expect(
      createEventInputSchema.safeParse({
        ...setupInput,
        dates: [
          {
            ...showDay,
            endsAt: showDay.startsAt,
          },
        ],
      }).success,
    ).toBe(false);
  });

  it("requires at least one guestlist", () => {
    expect(
      createEventInputSchema.safeParse({
        ...setupInput,
        guestlists: [],
      }).success,
    ).toBe(false);
  });

  it("accepts omitted and empty item arrays", () => {
    expect(createEventInputSchema.safeParse(setupInput).success).toBe(true);
    expect(
      createEventInputSchema.safeParse({
        ...setupInput,
        items: [],
      }).success,
    ).toBe(true);
  });

  it("requires valid unique eventDateIndices for specific-date items", () => {
    const baseItem = {
      name: "Ticket",
      category: "ACCESS",
      appliesToMode: "SPECIFIC_DATES",
    };

    expect(
      createEventInputSchema.safeParse({
        ...setupInput,
        items: [{ ...baseItem, eventDateIndices: [0] }],
      }).success,
    ).toBe(true);
    expect(
      createEventInputSchema.safeParse({
        ...setupInput,
        items: [baseItem],
      }).success,
    ).toBe(false);
    expect(
      createEventInputSchema.safeParse({
        ...setupInput,
        items: [{ ...baseItem, eventDateIndices: [1] }],
      }).success,
    ).toBe(false);
    expect(
      createEventInputSchema.safeParse({
        ...setupInput,
        items: [{ ...baseItem, eventDateIndices: [0, 0] }],
      }).success,
    ).toBe(false);
  });

  it("rejects eventDateIndices for not-date-specific items", () => {
    expect(
      createEventInputSchema.safeParse({
        ...setupInput,
        items: [
          {
            name: "Parking pass",
            category: "LOGISTICS",
            appliesToMode: "NOT_DATE_SPECIFIC",
            eventDateIndices: [0],
          },
        ],
      }).success,
    ).toBe(false);
  });

  it("accepts omitted and empty guestlistIndices as all guestlists", () => {
    const item = {
      name: "Meal voucher",
      category: "VOUCHER",
      appliesToMode: "NOT_DATE_SPECIFIC",
    };

    expect(
      createEventInputSchema.parse({
        ...setupInput,
        items: [item],
      }).items?.[0]?.guestlistIndices,
    ).toBeUndefined();
    expect(
      createEventInputSchema.parse({
        ...setupInput,
        items: [{ ...item, guestlistIndices: [] }],
      }).items?.[0]?.guestlistIndices,
    ).toEqual([]);
  });

  it("accepts item equipment category and rules display metadata", () => {
    expect(
      createEventInputSchema.parse({
        ...setupInput,
        items: [
          {
            name: "Forklift",
            category: "EQUIPMENT",
            appliesToMode: "NOT_DATE_SPECIFIC",
            assignmentScope: "ORDERS",
            quantityLimitMode: "PER_DATE",
          },
        ],
      }).items?.[0],
    ).toMatchObject({
      category: "equipment",
      assignmentScope: "orders",
      quantityLimitMode: "per_date",
    });
  });

  it("enforces quantityLimitMode and quantityLimit consistency on setup items", () => {
    const baseItem = {
      name: "Meal voucher",
      category: "VOUCHER",
      appliesToMode: "NOT_DATE_SPECIFIC",
    } as const;

    // unlimited + positive limit → reject
    expect(
      createEventInputSchema.safeParse({
        ...setupInput,
        items: [
          { ...baseItem, quantityLimitMode: "UNLIMITED", quantityLimit: 5 },
        ],
      }).success,
    ).toBe(false);

    // total + missing limit → reject
    expect(
      createEventInputSchema.safeParse({
        ...setupInput,
        items: [{ ...baseItem, quantityLimitMode: "TOTAL" }],
      }).success,
    ).toBe(false);

    // total + positive limit → accept
    expect(
      createEventInputSchema.safeParse({
        ...setupInput,
        items: [
          { ...baseItem, quantityLimitMode: "TOTAL", quantityLimit: 100 },
        ],
      }).success,
    ).toBe(true);

    // unlimited + no limit → accept
    expect(
      createEventInputSchema.safeParse({
        ...setupInput,
        items: [{ ...baseItem, quantityLimitMode: "UNLIMITED" }],
      }).success,
    ).toBe(true);
  });

  it("rejects invalid or duplicate guestlistIndices", () => {
    const item = {
      name: "Meal voucher",
      category: "VOUCHER",
      appliesToMode: "NOT_DATE_SPECIFIC",
    };

    expect(
      createEventInputSchema.safeParse({
        ...setupInput,
        guestlists: [{ name: "Guests" }, { name: "Crew" }],
        items: [{ ...item, guestlistIndices: [0, 1] }],
      }).success,
    ).toBe(true);
    expect(
      createEventInputSchema.safeParse({
        ...setupInput,
        items: [{ ...item, guestlistIndices: [1] }],
      }).success,
    ).toBe(false);
    expect(
      createEventInputSchema.safeParse({
        ...setupInput,
        items: [{ ...item, guestlistIndices: [0, 0] }],
      }).success,
    ).toBe(false);
  });
});
