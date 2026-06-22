import { z } from "zod";

/**
 * The four template types. All are creatable in v1; only `briefing_page` has a
 * live consumer (guestlist briefing selection). `order_page`, `attendee_email`,
 * and `order_email` are authoring/storage-only until their consuming specs ship.
 */
export const templateTypeValues = [
  "briefing_page",
  "order_page",
  "attendee_email",
  "order_email",
] as const;
export type TemplateType = (typeof templateTypeValues)[number];

export const templateStatusValues = ["active", "archived"] as const;
export type TemplateStatus = (typeof templateStatusValues)[number];

export const templateTypeInputSchema = z
  .enum(["BRIEFING_PAGE", "ORDER_PAGE", "ATTENDEE_EMAIL", "ORDER_EMAIL"])
  .transform((value): TemplateType => value.toLowerCase() as TemplateType);

export const templateStatusInputSchema = z
  .enum(["ACTIVE", "ARCHIVED"])
  .transform((value): TemplateStatus => value.toLowerCase() as TemplateStatus);

const TEMPLATE_TYPE_SET: ReadonlySet<string> = new Set(templateTypeValues);

/** Type guard for a persisted (lowercase) template type. */
export const isTemplateType = (value: unknown): value is TemplateType =>
  typeof value === "string" && TEMPLATE_TYPE_SET.has(value);
