import { type AttendeeStatus, attendeeStatusValues } from "@runsheet/database";
import { describe, expect, it } from "vitest";
import {
  fromGqlAttendeeStatus,
  toGqlAssignedItemStatus,
  toGqlAttendeeSource,
  toGqlAttendeeStatus,
} from "./graphql-enums";

/**
 * Pure mapping coverage for the attendee/assigned-item GraphQL enum helpers. The
 * resolver layer relies on these to translate between the persisted lowercase DB
 * unions and the SCREAMING_CASE GraphQL enums; a mismatch silently corrupts a
 * status, so the round-trips are asserted directly.
 */
describe("attendee status enum mapping", () => {
  it("round-trips every persisted attendee status through the GraphQL enum", () => {
    for (const status of attendeeStatusValues) {
      const gql = toGqlAttendeeStatus(status);
      expect(gql).toBe(status.toUpperCase());
      expect(fromGqlAttendeeStatus(gql)).toBe(status);
    }
  });

  it("maps the three attendee statuses to their GraphQL constants", () => {
    const mapped: Record<AttendeeStatus, string> = {
      pending: toGqlAttendeeStatus("pending"),
      approved: toGqlAttendeeStatus("approved"),
      declined: toGqlAttendeeStatus("declined"),
    };
    expect(mapped).toEqual({
      pending: "PENDING",
      approved: "APPROVED",
      declined: "DECLINED",
    });
  });
});

describe("attendee source enum mapping", () => {
  it("maps internal and order_portal to their GraphQL constants", () => {
    expect(toGqlAttendeeSource("internal")).toBe("INTERNAL");
    expect(toGqlAttendeeSource("order_portal")).toBe("ORDER_PORTAL");
  });
});

describe("assigned-item status enum mapping", () => {
  it("maps the full domain status set (only `approved` is written in 0029)", () => {
    expect(toGqlAssignedItemStatus("pending")).toBe("PENDING");
    expect(toGqlAssignedItemStatus("approved")).toBe("APPROVED");
    expect(toGqlAssignedItemStatus("declined")).toBe("DECLINED");
    expect(toGqlAssignedItemStatus("revoked")).toBe("REVOKED");
  });
});
