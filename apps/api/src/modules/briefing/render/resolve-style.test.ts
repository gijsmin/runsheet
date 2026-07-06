import { describe, expect, it } from "vitest";
import { resolveTemplateRenderStyle } from "./resolve-style";

describe("resolveTemplateRenderStyle", () => {
  it("fills neutral defaults for null/invalid configuration", () => {
    for (const raw of [null, undefined, { bogus: true }, "nope"]) {
      const style = resolveTemplateRenderStyle(raw);
      expect(style).toMatchObject({
        contentBackground: "#FFFFFF",
        contentWidth: 720,
      });
      expect(style.pageBackground).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(style.accentColor).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(style.borderColor).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
  });

  it("projects a stored configuration onto the flat briefing style", () => {
    const style = resolveTemplateRenderStyle({
      version: 1,
      pageBackground: "#EFECE6",
      contentBackground: "#FFFFFF",
      accentColor: "#6E56CF",
      textColor: "#1A1A1A",
      mutedTextColor: "#777777",
      borderColor: "#DDDDDD",
      contentWidth: 800,
      cardRadius: 16,
      blockSpacing: "spacious",
      paddingDensity: "comfortable",
      contentSpacing: "normal",
    });
    expect(style).toEqual({
      pageBackground: "#EFECE6",
      contentBackground: "#FFFFFF",
      accentColor: "#6E56CF",
      textColor: "#1A1A1A",
      mutedTextColor: "#777777",
      borderColor: "#DDDDDD",
      contentWidth: 800,
      cardRadius: 16,
      blockSpacing: "spacious",
    });
  });
});
