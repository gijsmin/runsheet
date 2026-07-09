import { describe, expect, it } from "vitest";
import { allowedAllocationScopes } from "@/modules/orders/lib/order-allocation-scope";

describe("allowedAllocationScopes", () => {
  it("constrains attendee-only items to attendee scope", () => {
    expect(allowedAllocationScopes("ATTENDEES")).toEqual(["ATTENDEE"]);
  });

  it("constrains order-only items to order scope", () => {
    expect(allowedAllocationScopes("ORDERS")).toEqual(["ORDER"]);
  });

  it("allows both scopes for attendees_and_orders items", () => {
    expect(allowedAllocationScopes("ATTENDEES_AND_ORDERS")).toEqual([
      "ATTENDEE",
      "ORDER",
    ]);
  });

  it("excludes operational items from partner allocation entirely", () => {
    expect(allowedAllocationScopes("OPERATIONAL")).toEqual([]);
  });
});
