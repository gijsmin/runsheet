import { DEFAULT_TEMPLATE_STYLE } from "@runsheet/validation";
import { describe, expect, it } from "vitest";
import {
  CARD_RADIUS_STEPS,
  cardRadiusToStepIndex,
  contentSpacingToStepIndex,
  getTemplateContentSpacingClass,
  getTemplatePaddingClass,
  getTemplateStyleVars,
  paddingDensityToStepIndex,
  stepIndexToCardRadius,
  stepIndexToContentSpacing,
  stepIndexToPaddingDensity,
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
      contentBackground: "#101010",
    }) as Record<string, string>;
    expect(vars["--tpl-content-width"]).toBe("960px");
    expect(vars["--tpl-card-radius"]).toBe("4px");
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

describe("getTemplatePaddingClass", () => {
  it("maps each density to a responsive, var-driven padding class", () => {
    expect(
      getTemplatePaddingClass({
        ...DEFAULT_TEMPLATE_STYLE,
        paddingDensity: "compact",
      }),
    ).toBe("[--tpl-pad:1rem] md:[--tpl-pad:1.5rem] p-[var(--tpl-pad)]");
    expect(
      getTemplatePaddingClass({
        ...DEFAULT_TEMPLATE_STYLE,
        paddingDensity: "comfortable",
      }),
    ).toBe("[--tpl-pad:1.5rem] md:[--tpl-pad:2rem] p-[var(--tpl-pad)]");
    expect(
      getTemplatePaddingClass({
        ...DEFAULT_TEMPLATE_STYLE,
        paddingDensity: "spacious",
      }),
    ).toBe("[--tpl-pad:2rem] md:[--tpl-pad:3rem] p-[var(--tpl-pad)]");
  });

  it("applies padding on every side via the var (balanced, never per-axis)", () => {
    for (const density of ["compact", "comfortable", "spacious"] as const) {
      const cls = getTemplatePaddingClass({
        ...DEFAULT_TEMPLATE_STYLE,
        paddingDensity: density,
      });
      // Bleed images escape via -m-[var(--tpl-pad)], so the card must publish the
      // padding as the variable and apply it uniformly — never per-axis.
      expect(cls).toContain("p-[var(--tpl-pad)]");
      expect(cls).not.toMatch(/\bp[xy]-/);
    }
  });

  it("falls back to comfortable for missing/untrusted input", () => {
    const comfortable =
      "[--tpl-pad:1.5rem] md:[--tpl-pad:2rem] p-[var(--tpl-pad)]";
    expect(getTemplatePaddingClass(null)).toBe(comfortable);
    expect(
      getTemplatePaddingClass({
        ...DEFAULT_TEMPLATE_STYLE,
        paddingDensity: undefined,
      }),
    ).toBe(comfortable);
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

describe("padding density step mapping", () => {
  it("round-trips each density", () => {
    (["compact", "comfortable", "spacious"] as const).forEach(
      (density, index) => {
        expect(paddingDensityToStepIndex(density)).toBe(index);
        expect(stepIndexToPaddingDensity(index)).toBe(density);
      },
    );
  });

  it("defaults to comfortable for missing density", () => {
    expect(paddingDensityToStepIndex(undefined)).toBe(1);
    expect(stepIndexToPaddingDensity(1)).toBe("comfortable");
  });

  it("clamps out-of-range step indices", () => {
    expect(stepIndexToPaddingDensity(-1)).toBe("compact");
    expect(stepIndexToPaddingDensity(99)).toBe("spacious");
  });
});

describe("getTemplateContentSpacingClass", () => {
  it("normal reproduces the historical block rhythm", () => {
    expect(
      getTemplateContentSpacingClass({
        ...DEFAULT_TEMPLATE_STYLE,
        contentSpacing: "normal",
      }),
    ).toContain("[&_p]:my-2");
  });

  it("scales the paragraph rhythm per step", () => {
    expect(
      getTemplateContentSpacingClass({
        ...DEFAULT_TEMPLATE_STYLE,
        contentSpacing: "tight",
      }),
    ).toContain("[&_p]:my-1");
    expect(
      getTemplateContentSpacingClass({
        ...DEFAULT_TEMPLATE_STYLE,
        contentSpacing: "relaxed",
      }),
    ).toContain("[&_p]:my-3");
    expect(
      getTemplateContentSpacingClass({
        ...DEFAULT_TEMPLATE_STYLE,
        contentSpacing: "airy",
      }),
    ).toContain("[&_p]:my-4");
  });

  it("falls back to normal for missing/untrusted input", () => {
    expect(getTemplateContentSpacingClass(null)).toContain("[&_p]:my-2");
  });
});

describe("content spacing step mapping", () => {
  it("round-trips each spacing step", () => {
    (["tight", "snug", "normal", "relaxed", "airy"] as const).forEach(
      (spacing, index) => {
        expect(contentSpacingToStepIndex(spacing)).toBe(index);
        expect(stepIndexToContentSpacing(index)).toBe(spacing);
      },
    );
  });

  it("defaults to normal (the middle step) for missing spacing", () => {
    expect(contentSpacingToStepIndex(undefined)).toBe(2);
    expect(stepIndexToContentSpacing(2)).toBe("normal");
  });

  it("clamps out-of-range step indices", () => {
    expect(stepIndexToContentSpacing(-1)).toBe("tight");
    expect(stepIndexToContentSpacing(99)).toBe("airy");
  });
});
