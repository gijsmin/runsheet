import { describe, expect, it } from "vitest";
import {
  type ContextualSurfaceModeInput,
  deriveContextualSurfaceMode,
} from "./contextual-surface-mode";

const input = (
  overrides: Partial<ContextualSurfaceModeInput> = {},
): ContextualSurfaceModeInput => ({
  linkActive: false,
  linkCreateOpen: false,
  blockContextOpen: false,
  suppressed: false,
  ...overrides,
});

describe("deriveContextualSurfaceMode", () => {
  it("shows nothing for normal typing", () => {
    expect(deriveContextualSurfaceMode(input())).toBe("none");
  });

  it("shows the link surface when a link mark is active", () => {
    expect(deriveContextualSurfaceMode(input({ linkActive: true }))).toBe(
      "link",
    );
  });

  it("shows the link surface during the create-link flow", () => {
    expect(deriveContextualSurfaceMode(input({ linkCreateOpen: true }))).toBe(
      "link",
    );
  });

  it("lets link win over a configurable block (link inside a callout)", () => {
    expect(
      deriveContextualSurfaceMode(
        input({ linkActive: true, blockContextOpen: true }),
      ),
    ).toBe("link");
  });

  it("shows the block surface when a configurable block is open", () => {
    expect(deriveContextualSurfaceMode(input({ blockContextOpen: true }))).toBe(
      "block",
    );
  });

  it("suppresses the block surface while dragging / a modal is open", () => {
    expect(
      deriveContextualSurfaceMode(
        input({ blockContextOpen: true, suppressed: true }),
      ),
    ).toBe("none");
  });

  it("keeps link winning even when the block surface is suppressed", () => {
    expect(
      deriveContextualSurfaceMode(
        input({ linkActive: true, blockContextOpen: true, suppressed: true }),
      ),
    ).toBe("link");
  });

  it("shows nothing when a block is selected but not yet open (dismissed)", () => {
    expect(
      deriveContextualSurfaceMode(input({ blockContextOpen: false })),
    ).toBe("none");
  });
});
