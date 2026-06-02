import { describe, expect, it } from "vitest";
import { getDeferredDirtyActionDecision } from "@/lib/deferred-dirty-action";

describe("getDeferredDirtyActionDecision", () => {
  const action = { id: "target", kind: "select" } as const;

  it("ignores an action before checking whether it should be deferred", () => {
    expect(
      getDeferredDirtyActionDecision({
        action,
        shouldDefer: () => true,
        shouldIgnore: () => true,
      }),
    ).toEqual({ kind: "ignore" });
  });

  it("defers an action when dirty state requires confirmation", () => {
    expect(
      getDeferredDirtyActionDecision({
        action,
        shouldDefer: () => true,
      }),
    ).toEqual({ action, kind: "defer" });
  });

  it("runs an action when it is not ignored or deferred", () => {
    expect(
      getDeferredDirtyActionDecision({
        action,
        shouldDefer: () => false,
      }),
    ).toEqual({ action, kind: "run" });
  });
});
