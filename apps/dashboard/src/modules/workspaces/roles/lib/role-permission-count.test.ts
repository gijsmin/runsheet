import { describe, expect, it } from "vitest";
import { getPermissionCountDenominator } from "./role-permission-count";

const catalog = [
  { key: "workspace.view", category: "workspace" },
  { key: "workspace.roles.update", category: "roles" },
  { key: "event.create", category: "events" },
  { key: "event.view", category: "events" },
  { key: "event.members.manage", category: "events" },
] as const;

describe("getPermissionCountDenominator", () => {
  it("counts every catalog key for workspace roles", () => {
    expect(getPermissionCountDenominator(catalog, "WORKSPACE")).toBe(5);
  });

  it("counts only event-role-eligible keys for event roles", () => {
    expect(getPermissionCountDenominator(catalog, "EVENT")).toBe(2);
  });
});
