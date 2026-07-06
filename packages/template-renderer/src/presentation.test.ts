import { describe, expect, it } from "vitest";
import type { ResolvedButton, TemplateRenderStyle } from "./model";
import {
  buttonPresentation,
  calloutPalette,
  isAccentedInlineName,
  isAssignedItemsDetailRow,
  parseAssignedItemGroups,
  templateBlockGapClass,
  templateCardRadiusClass,
  templateContentWidthClass,
  templateHeaderInsetClass,
  templateRootStyle,
  templateTitleContentGapClass,
} from "./presentation";

const button = (overrides: Partial<ResolvedButton> = {}): ResolvedButton => ({
  type: "email_button",
  label: "Confirm",
  style: "primary",
  href: "https://example.test/b/abc",
  variant: null,
  alignment: null,
  widthMode: null,
  accentColor: null,
  ...overrides,
});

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
  blockSpacing: "regular" as const,
  ...overrides,
});

describe("calloutPalette", () => {
  it("maps supported callout tones", () => {
    expect(calloutPalette("info").background).toBe("#EEF0FB");
    expect(calloutPalette("warning").background).toBe("#FBF1DD");
    expect(calloutPalette("success").background).toBe("#E7F6EF");
    expect(calloutPalette("danger").background).toBe("#FBE9E8");
    expect(calloutPalette("success").icon).toBe("#15824B");
  });

  it("falls back to the info tint for an unrecognized tone", () => {
    expect(calloutPalette("nope" as "info")).toEqual(calloutPalette("info"));
  });
});

describe("isAccentedInlineName", () => {
  it("accents variable-resolved runs only inside a heading", () => {
    expect(
      isAccentedInlineName({ type: "text", text: "x", variable: true }, true),
    ).toBe(true);
    expect(
      isAccentedInlineName({ type: "text", text: "x", variable: true }, false),
    ).toBe(false);
    expect(isAccentedInlineName({ type: "text", text: "x" }, true)).toBe(false);
  });
});

describe("buttonPresentation", () => {
  it("defaults to a solid fill in the template accent, left, auto width", () => {
    const p = buttonPresentation(button());
    expect(p.fill).toEqual({
      backgroundColor: "var(--primary)",
      color: "#FFFFFF",
    });
    expect(p.alignment).toBe("left");
    expect(p.full).toBe(false);
    expect(p.variant).toBe("solid");
  });

  it("renders the outline variant with an accent border and no fill", () => {
    const p = buttonPresentation(
      button({ variant: "outline", accentColor: "#16A34A" }),
    );
    expect(p.fill).toEqual({ borderColor: "#16A34A", color: "#16A34A" });
  });

  it("renders the soft variant with a soft background and accent text", () => {
    expect(buttonPresentation(button({ variant: "soft" })).fill).toEqual({
      backgroundColor: "var(--accent)",
      color: "var(--primary)",
    });
  });

  it("uses the per-button accentColor over the template accent", () => {
    expect(
      buttonPresentation(button({ variant: "solid", accentColor: "#7C3AED" }))
        .fill,
    ).toEqual({ backgroundColor: "#7C3AED", color: "#FFFFFF" });
  });

  it("carries configured alignment and full width", () => {
    expect(buttonPresentation(button({ alignment: "center" })).alignment).toBe(
      "center",
    );
    expect(buttonPresentation(button({ alignment: "right" })).alignment).toBe(
      "right",
    );
    expect(buttonPresentation(button({ widthMode: "full" })).full).toBe(true);
  });
});

describe("parseAssignedItemGroups", () => {
  it("parses grouped multiline assigned-item values", () => {
    expect(
      parseAssignedItemGroups(
        [
          "Saturday 16 May",
          "1 × Crew meal",
          "",
          "Sunday 17 May",
          "1 × VIP Wristband",
          "1 × Parking pass",
        ].join("\n"),
      ),
    ).toEqual([
      {
        label: "Saturday 16 May",
        items: [{ quantity: "1 ×", name: "Crew meal" }],
      },
      {
        label: "Sunday 17 May",
        items: [
          { quantity: "1 ×", name: "VIP Wristband" },
          { quantity: "1 ×", name: "Parking pass" },
        ],
      },
    ]);
  });
});

describe("isAssignedItemsDetailRow", () => {
  it("uses the resolved source marker instead of the visible label", () => {
    expect(
      isAssignedItemsDetailRow({
        label: "Whatever the editor label says",
        valueKind: "assigned_items",
      }),
    ).toBe(true);
  });

  it("keeps a tolerant label fallback for older resolved payloads", () => {
    expect(isAssignedItemsDetailRow({ label: "ASSIGNEDITEMS" })).toBe(true);
  });
});

describe("template style helpers", () => {
  it("maps template colors onto the existing design-system variables", () => {
    const root = templateRootStyle(style());
    expect(root.background).toBe("#EFECE6");
    expect(root.color).toBe("#1A1A1A");
    expect(root["--background"]).toBe("#EFECE6");
    expect(root["--card"]).toBe("#FFFFFF");
    expect(root["--foreground"]).toBe("#1A1A1A");
    expect(root["--primary"]).toBe("#6E56CF");
    expect(root["--accent"]).toBe("color-mix(in srgb, #6E56CF 9%, #fff)");
    expect(root["--accent-foreground"]).toBe("#6E56CF");
    expect(root["--muted-foreground"]).toBe("#777777");
    expect(root["--border"]).toBe("#DDDDDD");
    expect(root["--b-text"]).toBe("#1A1A1A");
    expect(root["--b-muted"]).toBe("#777777");
    expect(root["--b-mono"]).toBe("var(--font-mono)");
  });

  it("maps content width to the closest existing max-width utility", () => {
    expect(templateContentWidthClass(600)).toBe("max-w-xl");
    expect(templateContentWidthClass(720)).toBe("max-w-3xl");
    expect(templateContentWidthClass(780)).toBe("max-w-3xl");
    expect(templateContentWidthClass(900)).toBe("max-w-4xl");
  });

  it("maps card radius options to existing radius utilities", () => {
    expect(templateCardRadiusClass(0)).toBe("md:rounded-none");
    expect(templateCardRadiusClass(8)).toBe("md:rounded-lg");
    expect(templateCardRadiusClass(12)).toBe("md:rounded-xl");
    expect(templateCardRadiusClass(16)).toBe("md:rounded-2xl");
    expect(templateCardRadiusClass(24)).toBe("md:rounded-3xl");
  });

  it("maps block spacing to existing gap utilities", () => {
    expect(templateBlockGapClass("compact")).toBe("gap-4");
    expect(templateBlockGapClass("regular")).toBe("gap-6");
    expect(templateBlockGapClass("spacious")).toBe("gap-9");
  });

  it("keeps header and title inset math on the existing spacing scale", () => {
    expect(templateHeaderInsetClass("compact")).toBe("mb-2 md:mb-8");
    expect(templateHeaderInsetClass("regular")).toBe("mb-0 md:mb-6");
    expect(templateHeaderInsetClass("spacious")).toBe("-mb-3 md:mb-3");
    expect(templateTitleContentGapClass("compact")).toBe("mt-0");
    expect(templateTitleContentGapClass("regular")).toBe("-mt-2");
    expect(templateTitleContentGapClass("spacious")).toBe("-mt-5");
  });
});
