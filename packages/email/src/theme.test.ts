import { describe, expect, it } from "vitest";
import { colors, fontFamily, radii, sizing, typography } from "./theme";

describe("theme tokens", () => {
  it("encodes the design-system surface palette", () => {
    expect(colors.appBg).toBe("#F4F4F5");
    expect(colors.cardBg).toBe("#FFFFFF");
    expect(colors.subtleBg).toBe("#FAFAFB");
  });

  it("encodes the design-system text palette", () => {
    expect(colors.textPrimary).toBe("#18181B");
    expect(colors.textSecondary).toBe("#5A5A60");
    expect(colors.textMuted).toBe("#8A8A90");
  });

  it("encodes the accent + status palette", () => {
    expect(colors.accent).toBe("#5E6AD2");
    expect(colors.success).toBe("#15824B");
    expect(colors.warning).toBe("#d4b497");
    expect(colors.danger).toBe("#C8362D");
  });

  it("uses the design type scale", () => {
    expect(typography.title.fontSize).toBe("22px");
    expect(typography.title.letterSpacing).toBe("-0.018em");
    expect(typography.body.fontSize).toBe("14px");
    expect(typography.eyebrow.letterSpacing).toBe("0.06em");
  });

  it("uses the design radii + max card width", () => {
    expect(radii.card).toBe("12px");
    expect(radii.button).toBe("8px");
    expect(sizing.cardMaxWidth).toBe("560px");
  });

  it("uses a system font stack (no remote fonts)", () => {
    expect(fontFamily).not.toMatch(/google|@import|http/i);
    expect(fontFamily).toContain("-apple-system");
  });
});
