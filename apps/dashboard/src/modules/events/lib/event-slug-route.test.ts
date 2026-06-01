import { describe, expect, it } from "vitest";
import { isTransportAppError } from "@/modules/events/lib/event-slug-route";

describe("isTransportAppError", () => {
  it("is true for transport/unexpected errors", () => {
    expect(isTransportAppError("NETWORK_ERROR")).toBe(true);
    expect(isTransportAppError("UNKNOWN")).toBe(true);
  });

  it("is false for access/existence errors and null", () => {
    expect(isTransportAppError("FORBIDDEN")).toBe(false);
    expect(isTransportAppError("NOT_FOUND")).toBe(false);
    expect(isTransportAppError("UNAUTHENTICATED")).toBe(false);
    expect(isTransportAppError(null)).toBe(false);
  });
});
