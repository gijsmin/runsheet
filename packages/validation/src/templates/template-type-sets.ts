import type { TemplateType } from "./enums";

/**
 * Template-type partitions shared by the block, condition, and variable catalogs
 * — the allow-lists that gate which blocks/conditions/variables each template
 * type receives. One home so adding a template type is a single edit.
 */
export const ALL_TYPES: readonly TemplateType[] = [
  "briefing_page",
  "order_page",
  "attendee_email",
  "order_email",
];
export const PAGE_TYPES: readonly TemplateType[] = ["briefing_page"];
export const NONE: readonly TemplateType[] = [];
export const BRIEFING_AND_ATTENDEE_EMAIL: readonly TemplateType[] = [
  "briefing_page",
  "attendee_email",
];
/** Types whose documents use the editable `section` unit. */
export const SECTION_TYPES: readonly TemplateType[] = [
  "briefing_page",
  "attendee_email",
  "order_page",
];
