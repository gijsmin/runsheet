import { describe, expect, it } from "vitest";
import { contrastRatio } from "./contrast";
import { darkColors, guestlistPalette, lightColors } from "./tokens";

describe.each([
  ["light", lightColors],
  ["dark", darkColors],
] as const)("%s theme contrast", (_scheme, colors) => {
  it.each([
    ["body text", colors.text, colors.background],
    ["secondary text", colors.secondaryText, colors.background],
    ["accent text", colors.accentText, colors.background],
    ["primary button", colors.onAccent, colors.accent],
    ["pressed primary button", colors.onAccent, colors.accentPressed],
    ["destructive button", colors.onAccent, colors.destructiveBackground],
  ])("meets WCAG AA for %s", (_label, foreground, background) => {
    expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(4.5);
  });

  // Colored status text renders at 15pt regular; hold it to the AA large-text
  // bar (3:1) so a state is never conveyed by an illegibly faint label.
  it.each([
    ["success", colors.success],
    ["pending approval", colors.pendingApproval],
    ["destructive", colors.destructive],
    ["pending sync", colors.pendingSync],
  ])("keeps %s status text ≥3:1 on background", (_label, foreground) => {
    expect(contrastRatio(foreground, colors.background)).toBeGreaterThanOrEqual(
      3,
    );
  });

  // Status dots always render beside a text label (Status component), so color
  // is never the sole indicator — 1.4.11 is met by the label. Only `conflict`
  // (the most urgent state) is held to the ≥3:1 non-text bar on its own.
  it("keeps the conflict status dot ≥3:1 on surface", () => {
    expect(
      contrastRatio(colors.conflict, colors.surface),
    ).toBeGreaterThanOrEqual(3);
  });
});

describe.each([
  ["light", lightColors, guestlistPalette.light],
  ["dark", darkColors, guestlistPalette.dark],
] as const)("%s guestlist palette", (_scheme, colors, palette) => {
  it.each(palette.map((hue, index) => [index, hue]))(
    "hue %i clears ≥3:1 on surface",
    (_index, hue) => {
      expect(contrastRatio(hue, colors.surface)).toBeGreaterThanOrEqual(3);
    },
  );
});
