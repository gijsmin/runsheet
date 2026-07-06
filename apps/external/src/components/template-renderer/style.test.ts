import { describe, expect, it } from "vitest";
import type { TemplateRenderStyle } from "./model";
import { templateContentStyle, templateRootStyle } from "./style";

const style = (
  overrides: Partial<TemplateRenderStyle> = {},
): TemplateRenderStyle => ({
  pageBackground: "#EFECE6",
  contentBackground: "#FFFFFF",
  accentColor: "#6E56CF",
  textColor: "#1A1A1A",
  mutedTextColor: "#777777",
  borderColor: "#DDDDDD",
  contentWidth: 720,
  cardRadius: 12,
  blockSpacing: "regular",
  ...overrides,
});

describe("templateRootStyle", () => {
  it("uses the configurable page background and exposes --tpl-* custom props", () => {
    const root = templateRootStyle(style()) as Record<string, string>;
    expect(root.background).toBe("#EFECE6");
    expect(root.color).toBe("#1A1A1A");
    expect(root["--tpl-accent"]).toBe("#6E56CF");
    expect(root["--tpl-text"]).toBe("#1A1A1A");
    expect(root["--tpl-muted"]).toBe("#777777");
    expect(root["--tpl-border"]).toBe("#DDDDDD");
    expect(root["--tpl-radius"]).toBe("12px");
    expect(root["--tpl-block-gap"]).toBe("24px");
  });
});

describe("templateContentStyle", () => {
  it("keeps the content box on the configured (theme-independent) surface", () => {
    const content = templateContentStyle(style());
    expect(content.background).toBe("#FFFFFF");
    expect(content.borderColor).toBe("#DDDDDD");
    // The corner radius is applied responsively via the `--tpl-radius` custom
    // property (set on the root, asserted above), not as an inline borderRadius.
    expect(content.borderRadius).toBeUndefined();
  });

  it("honors the configured content width (default 720)", () => {
    expect(templateContentStyle(style()).maxWidth).toBe("720px");
    expect(templateContentStyle(style({ contentWidth: 900 })).maxWidth).toBe(
      "900px",
    );
  });
});
