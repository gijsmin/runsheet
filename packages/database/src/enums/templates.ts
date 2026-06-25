export const templateTypeValues = [
  "briefing_page",
  "order_page",
  "attendee_email",
  "order_email",
] as const;
export type TemplateType = (typeof templateTypeValues)[number];

export const templateStatusValues = ["active", "archived"] as const;
export type TemplateStatus = (typeof templateStatusValues)[number];
