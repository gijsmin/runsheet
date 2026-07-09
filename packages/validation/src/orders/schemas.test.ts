import { describe, expect, it } from "vitest";
import {
  createOrderInputSchema,
  isAllocationScopeCompatible,
  orderItemAllocationInputSchema,
  requestOrderChangesInputSchema,
  updateOrderInputSchema,
} from "./schemas";

const uuid = "3b9d0a34-91cd-4a6f-9df4-7a4d0dd2a111";
const uuid2 = "3b9d0a34-91cd-4a6f-9df4-7a4d0dd2a222";

describe("createOrderInputSchema", () => {
  it("accepts a minimal create and applies field rules", () => {
    expect(createOrderInputSchema.parse({ partnerId: uuid })).toEqual({
      partnerId: uuid,
    });
    const full = createOrderInputSchema.parse({
      partnerId: uuid,
      approvalMode: "auto_approval",
      deadlineAt: "2026-08-01T10:00:00.000Z",
      maxAttendees: 120,
      allowEditsAfterSubmit: true,
      instructions: "  Bring IDs.  ",
    });
    expect(full.deadlineAt).toBeInstanceOf(Date);
    expect(full.instructions).toBe("Bring IDs.");
  });

  it("rejects non-positive max_attendees and unknown fields", () => {
    expect(
      createOrderInputSchema.safeParse({ partnerId: uuid, maxAttendees: 0 })
        .success,
    ).toBe(false);
    expect(
      createOrderInputSchema.safeParse({ partnerId: uuid, maxAttendees: -3 })
        .success,
    ).toBe(false);
    expect(
      createOrderInputSchema.safeParse({ partnerId: uuid, status: "sent" })
        .success,
    ).toBe(false);
  });

  it("caps instructions length and coerces blank to null", () => {
    expect(
      createOrderInputSchema.safeParse({
        partnerId: uuid,
        instructions: "x".repeat(5001),
      }).success,
    ).toBe(false);
    expect(
      createOrderInputSchema.parse({ partnerId: uuid, instructions: "   " })
        .instructions,
    ).toBeNull();
  });
});

describe("orderItemAllocationInputSchema", () => {
  it("accepts both scopes and a zero limit; rejects negatives", () => {
    expect(
      orderItemAllocationInputSchema.parse({
        itemId: uuid,
        scope: "attendee",
        limit: 0,
      }).limit,
    ).toBe(0);
    expect(
      orderItemAllocationInputSchema.safeParse({
        itemId: uuid,
        scope: "order",
        limit: -1,
      }).success,
    ).toBe(false);
    expect(
      orderItemAllocationInputSchema.safeParse({
        itemId: uuid,
        scope: "operational",
        limit: 1,
      }).success,
    ).toBe(false);
  });
});

describe("updateOrderInputSchema", () => {
  it("requires at least one field", () => {
    expect(updateOrderInputSchema.safeParse({}).success).toBe(false);
    expect(updateOrderInputSchema.safeParse({ deadlineAt: null }).success).toBe(
      true,
    );
  });

  it("rejects duplicate guestlists, contacts, and allocation slots", () => {
    expect(
      updateOrderInputSchema.safeParse({ guestlistIds: [uuid, uuid] }).success,
    ).toBe(false);
    expect(
      updateOrderInputSchema.safeParse({ partnerContactIds: [uuid, uuid] })
        .success,
    ).toBe(false);
    expect(
      updateOrderInputSchema.safeParse({
        allocations: [
          { itemId: uuid, scope: "attendee", limit: 1 },
          { itemId: uuid, scope: "attendee", limit: 2 },
        ],
      }).success,
    ).toBe(false);
    // Same item in the other scope, or on a date, is a distinct slot.
    expect(
      updateOrderInputSchema.safeParse({
        allocations: [
          { itemId: uuid, scope: "attendee", limit: 1 },
          { itemId: uuid, scope: "order", limit: 2 },
          { itemId: uuid, eventDateId: uuid2, scope: "attendee", limit: 3 },
        ],
      }).success,
    ).toBe(true);
  });

  it("rejects lifecycle fields", () => {
    expect(
      updateOrderInputSchema.safeParse({ status: "approved" }).success,
    ).toBe(false);
    expect(
      updateOrderInputSchema.safeParse({ portalActive: true }).success,
    ).toBe(false);
  });
});

describe("requestOrderChangesInputSchema", () => {
  it("requires a non-empty message within the cap", () => {
    expect(
      requestOrderChangesInputSchema.safeParse({ message: "  " }).success,
    ).toBe(false);
    expect(
      requestOrderChangesInputSchema.safeParse({
        message: "x".repeat(2001),
      }).success,
    ).toBe(false);
    const parsed = requestOrderChangesInputSchema.parse({
      message: "Fix the 3 flagged guards",
      declineAttendeeRows: [{ id: uuid, reviewNote: "duplicate of CRW-88" }],
      declineItemRows: [{ id: uuid2 }],
    });
    expect(parsed.declineAttendeeRows?.[0]?.reviewNote).toBe(
      "duplicate of CRW-88",
    );
  });

  it("caps the review note length", () => {
    expect(
      requestOrderChangesInputSchema.safeParse({
        message: "m",
        declineAttendeeRows: [{ id: uuid, reviewNote: "x".repeat(501) }],
      }).success,
    ).toBe(false);
  });
});

describe("isAllocationScopeCompatible", () => {
  it("implements the spec compatibility matrix incl. the null default", () => {
    expect(isAllocationScopeCompatible("attendee", "attendees")).toBe(true);
    expect(
      isAllocationScopeCompatible("attendee", "attendees_and_orders"),
    ).toBe(true);
    expect(isAllocationScopeCompatible("attendee", "orders")).toBe(false);
    expect(isAllocationScopeCompatible("attendee", "operational")).toBe(false);
    expect(isAllocationScopeCompatible("attendee", null)).toBe(true);

    expect(isAllocationScopeCompatible("order", "orders")).toBe(true);
    expect(isAllocationScopeCompatible("order", "attendees_and_orders")).toBe(
      true,
    );
    expect(isAllocationScopeCompatible("order", "attendees")).toBe(false);
    expect(isAllocationScopeCompatible("order", "operational")).toBe(false);
    expect(isAllocationScopeCompatible("order", null)).toBe(false);
  });
});
