import { describe, expect, it } from "vitest";
import { getRoleSwatchClass } from "./role-swatch";

describe("getRoleSwatchClass", () => {
  it("returns the seeded swatch class for each known role key", () => {
    expect(getRoleSwatchClass("owner")).toBe("bg-status-orange");
    expect(getRoleSwatchClass("admin")).toBe("bg-brand");
    expect(getRoleSwatchClass("event_manager")).toBe("bg-status-purple");
  });

  it("falls back to neutral gray for unknown role keys", () => {
    expect(getRoleSwatchClass("guest")).toBe("bg-status-gray");
    expect(getRoleSwatchClass("custom_role_42")).toBe("bg-status-gray");
    expect(getRoleSwatchClass("")).toBe("bg-status-gray");
  });

  it("treats a null key (custom roles without a stable key) as fallback", () => {
    expect(getRoleSwatchClass(null)).toBe("bg-status-gray");
  });
});
