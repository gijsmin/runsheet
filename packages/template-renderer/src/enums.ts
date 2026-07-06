/**
 * Leaf unions for the resolved template render model.
 *
 * These mirror the authoring enums in `@runsheet/validation`
 * (`templates/document.ts`, `templates/block-configs.ts`). They are re-declared
 * here so this package carries **no runtime dependency** on the (zod-bearing)
 * validation package — keeping consumers like `apps/external` dependency-light.
 * `enums.test.ts` asserts value-for-value parity against validation so the two
 * can never silently drift.
 *
 * The value arrays are an implementation detail (only the parity test imports
 * them); the public surface (`index.ts`) re-exports the derived **types** only.
 */

export const headingLevelValues = [2, 3] as const;
export type HeadingLevel = (typeof headingLevelValues)[number];

export const calloutToneValues = [
  "info",
  "success",
  "warning",
  "danger",
] as const;
export type CalloutTone = (typeof calloutToneValues)[number];

export const buttonStyleValues = ["primary", "secondary", "link"] as const;
export type ButtonStyle = (typeof buttonStyleValues)[number];

export const buttonVariantValues = ["solid", "soft", "outline"] as const;
export type ButtonVariant = (typeof buttonVariantValues)[number];

export const buttonAlignmentValues = ["left", "center", "right"] as const;
export type ButtonAlignment = (typeof buttonAlignmentValues)[number];

export const buttonWidthValues = ["auto", "full"] as const;
export type ButtonWidth = (typeof buttonWidthValues)[number];

export const imageWidthModeValues = ["normal", "full", "bleed"] as const;
export type ImageWidthMode = (typeof imageWidthModeValues)[number];

export const imageAlignmentValues = ["left", "center", "right"] as const;
export type ImageAlignment = (typeof imageAlignmentValues)[number];

export const eventHeaderObjectFitValues = ["cover", "contain"] as const;
export type EventHeaderObjectFit = (typeof eventHeaderObjectFitValues)[number];

export const eventHeaderModeValues = ["eventHeader", "banner"] as const;
export type EventHeaderMode = (typeof eventHeaderModeValues)[number];

export const eventHeaderImagePositionValues = [
  "center",
  "top",
  "bottom",
] as const;
export type EventHeaderImagePosition =
  (typeof eventHeaderImagePositionValues)[number];

export const attendeeDetailsDensityValues = ["compact", "comfortable"] as const;
export type AttendeeDetailsDensity =
  (typeof attendeeDetailsDensityValues)[number];

export const blockSpacingValues = ["compact", "regular", "spacious"] as const;
export type BlockSpacing = (typeof blockSpacingValues)[number];

/** Kinds of blocks whose data resolves only at render time. */
export const dynamicBlockKinds = [
  "event_header",
  "attendee_details",
  "order_summary",
  "order_items_table",
  "order_deadline",
  "partner_instructions",
  "deadline_notice",
] as const;
export type DynamicBlockKind = (typeof dynamicBlockKinds)[number];
