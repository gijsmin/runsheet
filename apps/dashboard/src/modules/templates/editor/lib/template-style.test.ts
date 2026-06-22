import { DEFAULT_TEMPLATE_STYLE } from "@runsheet/validation";
import { describe, expect, it } from "vitest";
import {
  getTemplatePaddingClass,
  getTemplateStyleVars,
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
  it("maps each density to a distinct padding class", () => {
    const compact = getTemplatePaddingClass("compact");
    const comfortable = getTemplatePaddingClass("comfortable");
    const spacious = getTemplatePaddingClass("spacious");
    expect(new Set([compact, comfortable, spacious]).size).toBe(3);
    expect(compact).toMatch(/^p/);
  });

  it("defaults to the comfortable density when undefined", () => {
    expect(getTemplatePaddingClass(undefined)).toBe(
      getTemplatePaddingClass("comfortable"),
    );
  });
});
