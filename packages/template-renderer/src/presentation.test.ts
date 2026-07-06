import { describe, expect, it } from "vitest";
import type {
  ResolvedBlockNode,
  ResolvedButton,
  TemplateRenderStyle,
} from "./model";
import {
  buttonPresentation,
  calloutPalette,
  isAccentedInlineName,
  isAssignedItemsDetailRow,
  isSupportedNode,
  parseAssignedItemGroups,
  SUPPORTED_NODE_TYPES,
  templateContentStyle,
  templateRootStyle,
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

describe("isSupportedNode", () => {
  it("recognizes every renderable block kind", () => {
    for (const type of SUPPORTED_NODE_TYPES) {
      expect(isSupportedNode({ type } as ResolvedBlockNode)).toBe(true);
    }
  });

  it("skips dynamic_block placeholders and unknown kinds defensively", () => {
    expect(
      isSupportedNode({ type: "dynamic_block" } as ResolvedBlockNode),
    ).toBe(false);
    expect(
      isSupportedNode({ type: "script" } as unknown as ResolvedBlockNode),
    ).toBe(false);
  });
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
      backgroundColor: "var(--tpl-accent)",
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
      backgroundColor: "#eff1f6",
      color: "var(--tpl-accent)",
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
  it("exposes runtime --tpl-* custom props", () => {
    const root = templateRootStyle(style());
    expect(root.background).toBe("#EFECE6");
    expect(root.color).toBe("#1A1A1A");
    expect(root["--tpl-accent"]).toBe("#6E56CF");
    expect(root["--tpl-text"]).toBe("#1A1A1A");
    expect(root["--tpl-muted"]).toBe("#777777");
    expect(root["--tpl-border"]).toBe("#DDDDDD");
    expect(root["--tpl-radius"]).toBe("12px");
    expect(root["--tpl-block-gap"]).toBe("24px");
  });

  it("honors content width and content box styling", () => {
    expect(templateContentStyle(style())).toMatchObject({
      background: "#FFFFFF",
      maxWidth: "720px",
      borderColor: "#DDDDDD",
    });
    expect(templateContentStyle(style({ contentWidth: 900 })).maxWidth).toBe(
      "900px",
    );
  });
});
