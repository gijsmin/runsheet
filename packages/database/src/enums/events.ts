export const eventStatusValues = ["draft", "active", "archived"] as const;
export type EventStatus = (typeof eventStatusValues)[number];
