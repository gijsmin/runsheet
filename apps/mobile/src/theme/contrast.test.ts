import { describe, expect, it } from "vitest";
import { contrastRatio } from "./contrast";
import { darkColors, lightColors } from "./tokens";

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
});
