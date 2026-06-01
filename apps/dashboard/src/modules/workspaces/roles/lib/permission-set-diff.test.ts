import { describe, expect, it } from "vitest";
import { buildPermissionSetDiff } from "./permission-set-diff";

describe("buildPermissionSetDiff", () => {
  it("returns added, removed, and final keys in pending order", () => {
    expect(
      buildPermissionSetDiff({
        savedPermissionKeys: ["workspace.view", "event.view"],
        pendingPermissionKeys: ["event.view", "event.update"],
      }),
    ).toEqual({
      added: ["event.update"],
      removed: ["workspace.view"],
      final: ["event.view", "event.update"],
    });
  });

  it("deduplicates the final replace-set payload", () => {
    expect(
      buildPermissionSetDiff({
        savedPermissionKeys: ["event.view"],
        pendingPermissionKeys: ["event.view", "event.view", "event.update"],
      }).final,
    ).toEqual(["event.view", "event.update"]);
  });
});
