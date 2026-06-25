import type { TemplateType } from "@runsheet/validation";
import { describe, expect, it } from "vitest";
import {
  getTemplateDesktopPreviewWidth,
  getTemplateDevicePreviewWidth,
  TEMPLATE_PREVIEW_WIDTHS,
} from "./preview-width";

const ALL_TYPES = Object.keys(TEMPLATE_PREVIEW_WIDTHS) as TemplateType[];

describe("getTemplateDevicePreviewWidth", () => {
  it("uses the per-type preset on desktop", () => {
    expect(getTemplateDevicePreviewWidth("attendee_email", "desktop")).toBe(
      600,
    );
    expect(getTemplateDevicePreviewWidth("order_email", "desktop")).toBe(600);
    expect(getTemplateDevicePreviewWidth("briefing_page", "desktop")).toBe(720);
    expect(getTemplateDevicePreviewWidth("order_page", "desktop")).toBe(880);
  });

  it("clamps tablet to the type's desktop width", () => {
    // Email/briefing desktop (600/720) < tablet preset (768) -> clamped down.
    expect(getTemplateDevicePreviewWidth("attendee_email", "tablet")).toBe(600);
    expect(getTemplateDevicePreviewWidth("order_email", "tablet")).toBe(600);
    expect(getTemplateDevicePreviewWidth("briefing_page", "tablet")).toBe(720);
    // Order desktop (880) > tablet preset (768) -> tablet stays at 768.
    expect(getTemplateDevicePreviewWidth("order_page", "tablet")).toBe(768);
  });

  it("never previews tablet wider than desktop for any type", () => {
    for (const type of ALL_TYPES) {
      expect(getTemplateDevicePreviewWidth(type, "tablet")).toBeLessThanOrEqual(
        getTemplateDevicePreviewWidth(type, "desktop"),
      );
    }
  });

  it("clamps mobile to min(390, desktop) for every type", () => {
    for (const type of ALL_TYPES) {
      const desktop = getTemplateDesktopPreviewWidth(type);
      expect(getTemplateDevicePreviewWidth(type, "mobile")).toBe(
        Math.min(390, desktop),
      );
    }
    // All four desktop presets are >= 390, so mobile resolves to 390.
    expect(getTemplateDevicePreviewWidth("attendee_email", "mobile")).toBe(390);
    expect(getTemplateDevicePreviewWidth("order_page", "mobile")).toBe(390);
  });
});
