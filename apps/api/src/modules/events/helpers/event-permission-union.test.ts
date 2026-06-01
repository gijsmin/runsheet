import { describe, expect, it } from "vitest";
import { hasEventPermission } from "@/modules/events/helpers/event-permission-union";

describe("hasEventPermission", () => {
  it("returns true when only the workspace-role set grants the key", () => {
    expect(
      hasEventPermission(
        new Set(["event.update"]),
        new Set<string>(),
        "event.update",
      ),
    ).toBe(true);
  });

  it("returns true when only the event-membership set grants the key", () => {
    expect(
      hasEventPermission(
        new Set<string>(),
        new Set(["event.update"]),
        "event.update",
      ),
    ).toBe(true);
  });

  it("returns false when neither set grants the key", () => {
    expect(
      hasEventPermission(
        new Set(["event.view"]),
        new Set(["event.archive"]),
        "event.update",
      ),
    ).toBe(false);
  });
});
