import { DEFAULT_TEMPLATE_STYLE } from "@runsheet/validation";
import { describe, expect, it } from "vitest";
import {
  CARD_RADIUS_OPTIONS,
  CARD_RADIUS_STEPS,
  cardRadiusOptionToValue,
  cardRadiusToOption,
  cardRadiusToStepIndex,
  getTemplateStyleVars,
  stepIndexToCardRadius,
} from "./template-style";

describe("getTemplateStyleVars", () => {
  it("maps the default configuration to --tpl-* CSS variables", () => {
    const vars = getTemplateStyleVars(DEFAULT_TEMPLATE_STYLE) as Record<
      string,
      string
    >;
    expect(vars["--tpl-page-bg"]).toBe(DEFAULT_TEMPLATE_STYLE.pageBackground);
    expect(vars["--tpl-content-bg"]).toBe(
      DEFAULT_TEMPLATE_STYLE.contentBackground,
    );
    expect(vars["--tpl-accent"]).toBe(DEFAULT_TEMPLATE_STYLE.accentColor);
    expect(vars["--tpl-text"]).toBe(DEFAULT_TEMPLATE_STYLE.textColor);
    expect(vars["--tpl-muted"]).toBe(DEFAULT_TEMPLATE_STYLE.mutedTextColor);
    expect(vars["--tpl-border"]).toBe(DEFAULT_TEMPLATE_STYLE.borderColor);
    expect(vars["--tpl-content-width"]).toBe(
      `${DEFAULT_TEMPLATE_STYLE.contentWidth}px`,
    );
    expect(vars["--tpl-card-radius"]).toBe(
      `${DEFAULT_TEMPLATE_STYLE.cardRadius}px`,
    );
    expect(vars["--tpl-block-gap"]).toBe("24px");
  });

  it("derives a translucent accent-soft from the accent color", () => {
    const vars = getTemplateStyleVars({
      ...DEFAULT_TEMPLATE_STYLE,
      accentColor: "#FF0000",
    }) as Record<string, string>;
    expect(vars["--tpl-accent"]).toBe("#FF0000");
    expect(vars["--tpl-accent-soft"]).toBe(
      "color-mix(in srgb, #FF0000 14%, transparent)",
    );
  });

  it("derives neutral editor-chrome tokens from the text color", () => {
    const vars = getTemplateStyleVars({
      ...DEFAULT_TEMPLATE_STYLE,
      textColor: "#123456",
    }) as Record<string, string>;
    expect(vars["--tpl-token-bg"]).toBe(
      "color-mix(in srgb, #123456 8%, transparent)",
    );
    expect(vars["--tpl-token-border"]).toBe(
      "color-mix(in srgb, #123456 16%, transparent)",
    );
  });

  it("reflects custom width, radius, and colors as px / hex values", () => {
    const vars = getTemplateStyleVars({
      ...DEFAULT_TEMPLATE_STYLE,
      contentWidth: 960,
      cardRadius: 4,
      blockSpacing: "spacious",
      contentBackground: "#101010",
    }) as Record<string, string>;
    expect(vars["--tpl-content-width"]).toBe("960px");
    expect(vars["--tpl-card-radius"]).toBe("4px");
    expect(vars["--tpl-block-gap"]).toBe("36px");
    expect(vars["--tpl-content-bg"]).toBe("#101010");
  });

  it("sanitizes partial/untrusted input through the style schema", () => {
    const vars = getTemplateStyleVars({
      accentColor: "#00FF00",
      contentWidth: 99999, // out of range -> falls back to default
      bogus: true, // unknown key -> dropped
    }) as Record<string, string>;
    expect(vars["--tpl-accent"]).toBe("#00FF00");
    expect(vars["--tpl-content-width"]).toBe(
      `${DEFAULT_TEMPLATE_STYLE.contentWidth}px`,
    );
  });
});

describe("card radius step mapping", () => {
  it("round-trips each canonical step", () => {
    CARD_RADIUS_STEPS.forEach((radius, index) => {
      expect(cardRadiusToStepIndex(radius)).toBe(index);
      expect(stepIndexToCardRadius(index)).toBe(radius);
    });
  });

  it("maps an arbitrary stored radius to the nearest step (ties round up)", () => {
    expect(cardRadiusToStepIndex(3)).toBe(0); // nearer Square (0) than Soft (8)
    expect(cardRadiusToStepIndex(12)).toBe(2); // legacy default -> Rounded
    expect(cardRadiusToStepIndex(48)).toBe(3); // beyond Pill -> Pill
  });

  it("clamps out-of-range step indices", () => {
    expect(stepIndexToCardRadius(-1)).toBe(0);
    expect(stepIndexToCardRadius(99)).toBe(24);
  });
});

describe("card radius segmented options", () => {
  it("offers four named choices for the segmented control", () => {
    expect(CARD_RADIUS_OPTIONS).toEqual([
      { value: "none", radius: 0 },
      { value: "soft", radius: 8 },
      { value: "round", radius: 16 },
      { value: "pill", radius: 24 },
    ]);
  });

  it("maps arbitrary stored radii to the nearest named option", () => {
    expect(cardRadiusToOption(0)).toBe("none");
    expect(cardRadiusToOption(12)).toBe("round");
    expect(cardRadiusToOption(48)).toBe("pill");
  });

  it("maps named options back to stored radius values", () => {
    expect(cardRadiusOptionToValue("none")).toBe(0);
    expect(cardRadiusOptionToValue("soft")).toBe(8);
    expect(cardRadiusOptionToValue("round")).toBe(16);
    expect(cardRadiusOptionToValue("pill")).toBe(24);
  });
});
