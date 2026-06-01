export const userLanguageValues = ["en"] as const;
export type UserLanguage = (typeof userLanguageValues)[number];
