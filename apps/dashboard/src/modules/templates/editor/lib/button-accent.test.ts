import { describe, expect, it } from "vitest";
import { resolveButtonAccent } from "./button-accent";

describe("resolveButtonAccent", () => {
  it("falls back to the template accent when the button has no override", () => {
    // Mirrors the email renderer's `block.accentColor ?? style.accentColor`, so
    // the editor preview shows the colour the sent email will actually use.
    expect(resolveButtonAccent(undefined, "#1E5C7E")).toBe("#1E5C7E");
  });

  it("uses an explicit per-button accent over the template accent", () => {
    expect(resolveButtonAccent("#EB5757", "#1E5C7E")).toBe("#EB5757");
  });
});
