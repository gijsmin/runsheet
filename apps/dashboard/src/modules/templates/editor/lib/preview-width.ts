import type { TemplateType } from "@runsheet/validation";

/**
 * Editor preview presets — NOT runtime or email render widths.
 *
 * These widths drive only the editor's preview card; they are presets keyed by
 * template type, never user-configurable. Content width has no slider, no input,
 * and no px label in the UI. Email types preview at the common React Email /
 * HTML-email container convention of ~600px (the safest default); pages are
 * progressively wider but stay boxed. Tablet and mobile are clamped to the type's
 * desktop width via {@link getTemplateDevicePreviewWidth} so a narrower-target
 * device can never preview wider than desktop.
 */
export type PreviewDevice = "mobile" | "tablet" | "desktop";

/** Desktop preview width (px) per template type. */
export const TEMPLATE_PREVIEW_WIDTHS = {
  attendee_email: 600,
  order_email: 600,
  briefing_page: 720,
  order_page: 880,
} as const satisfies Record<TemplateType, number>;

/** Fixed device target widths (px) for the mobile/tablet preview toggle. */
export const DEVICE_PREVIEW_WIDTHS = {
  mobile: 390,
  tablet: 768,
} as const;

/** Desktop preview width for a template type. */
export const getTemplateDesktopPreviewWidth = (type: TemplateType): number =>
  TEMPLATE_PREVIEW_WIDTHS[type];

/**
 * Preview width (px) for a template type on a given device. Tablet and mobile are
 * clamped to the type's desktop width so they can never exceed it — this is the
 * fix for tablet (768) previewing wider than an email's desktop (600).
 */
export const getTemplateDevicePreviewWidth = (
  type: TemplateType,
  device: PreviewDevice,
): number => {
  const desktopWidth = getTemplateDesktopPreviewWidth(type);
  if (device === "desktop") return desktopWidth;
  if (device === "mobile") {
    return Math.min(DEVICE_PREVIEW_WIDTHS.mobile, desktopWidth);
  }
  return Math.min(DEVICE_PREVIEW_WIDTHS.tablet, desktopWidth);
};
