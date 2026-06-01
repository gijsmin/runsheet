import { afterEach, describe, expect, it, vi } from "vitest";
import { writeLastWorkspaceSlug } from "@/lib/storage";

describe("writeLastWorkspaceSlug", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("does not persist deactivated workspace slugs", () => {
    const setItem = vi.fn();
    vi.stubGlobal("window", {
      localStorage: { setItem },
    });

    writeLastWorkspaceSlug("closed", {
      deactivatedAt: "2026-05-19T12:00:00.000Z",
    });

    expect(setItem).not.toHaveBeenCalled();
  });

  it("persists active workspace slugs", () => {
    const setItem = vi.fn();
    vi.stubGlobal("window", {
      localStorage: { setItem },
    });

    writeLastWorkspaceSlug("active", { deactivatedAt: null });

    expect(setItem).toHaveBeenCalledWith(
      "runsheet.lastWorkspaceSlug",
      "active",
    );
  });
});
