import { describe, expect, it } from "vitest";
import { canOpenAttendeeRoute } from "./route-permissions";

describe("canOpenAttendeeRoute", () => {
  it("requires the route-specific permission", () => {
    expect(canOpenAttendeeRoute(["attendee.create"], "create")).toBe(true);
    expect(canOpenAttendeeRoute(["attendee.create"], "edit")).toBe(false);
    expect(canOpenAttendeeRoute(["attendee.update"], "edit")).toBe(true);
    expect(canOpenAttendeeRoute([], "create")).toBe(false);
  });
});
