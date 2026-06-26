import { describe, expect, it } from "vitest";
import type { BriefingStyle } from "./model";
import {
  briefingContentStyle,
  briefingContentWidth,
  briefingRootStyle,
} from "./style";

const style = (overrides: Partial<BriefingStyle> = {}): BriefingStyle => ({
  pageBackground: "#EFECE6",
  contentBackground: "#FFFFFF",
  accentColor: "#6E56CF",
  textColor: "#1A1A1A",
  mutedTextColor: "#777777",
  borderColor: "#DDDDDD",
  contentWidth: 720,
  cardRadius: 12,
  ...overrides,
});

describe("briefingRootStyle", () => {
  it("uses the configurable page background and exposes --bf-* custom props", () => {
    const root = briefingRootStyle(style()) as Record<string, string>;
    expect(root.background).toBe("#EFECE6");
    expect(root.color).toBe("#1A1A1A");
    expect(root["--bf-accent"]).toBe("#6E56CF");
    expect(root["--bf-text"]).toBe("#1A1A1A");
    expect(root["--bf-muted"]).toBe("#777777");
    expect(root["--bf-border"]).toBe("#DDDDDD");
  });
});

describe("briefingContentStyle", () => {
  it("keeps the content box on the configured (theme-independent) surface", () => {
    const content = briefingContentStyle(style());
    expect(content.background).toBe("#FFFFFF");
    expect(content.borderColor).toBe("#DDDDDD");
    expect(content.borderRadius).toBe("12px");
  });

  it("honors the configured content width (default 720)", () => {
    expect(briefingContentStyle(style()).maxWidth).toBe("720px");
    expect(briefingContentStyle(style({ contentWidth: 900 })).maxWidth).toBe(
      "900px",
    );
    expect(briefingContentWidth(style({ contentWidth: 640 }))).toBe(640);
  });
});
