import { z } from "@runsheet/validation";

export const ACCOUNT_TABS = [
  "profile",
  "password",
  "sessions",
  "google",
  "notifications",
] as const;

export type AccountTab = (typeof ACCOUNT_TABS)[number];

const DEFAULT_ACCOUNT_TAB = "profile" satisfies AccountTab;

const isAccountTab = (value: unknown): value is AccountTab =>
  typeof value === "string" &&
  (ACCOUNT_TABS as readonly string[]).includes(value);

const accountTabSchema = z
  .preprocess((value) => {
    if (value === undefined) return undefined;
    return isAccountTab(value) ? value : DEFAULT_ACCOUNT_TAB;
  }, z.enum(ACCOUNT_TABS).optional())
  .catch(DEFAULT_ACCOUNT_TAB);

/**
 * Search schema for the global account dialog. Mounted on `_app`'s
 * `validateSearch` so the validated `account` key is available via
 * `getRouteApi("/_app").useSearch()` regardless of which child route
 * is active.
 */
export const accountDialogSearchSchema = z.object({
  account: accountTabSchema,
});

export type AccountDialogSearch = z.infer<typeof accountDialogSearchSchema>;

/** Resolves any value to a valid `AccountTab` or `undefined` (closed). */
export const resolveAccountTab = (value: unknown): AccountTab | undefined => {
  if (!isAccountTab(value)) return undefined;
  return value;
};

/** Pure: returns a new search object with `account` set to `tab`. */
export const withAccountDialogSearch = (
  current: Record<string, unknown>,
  tab: AccountTab,
): Record<string, unknown> => ({ ...current, account: tab });

/** Pure: returns a new search object with the `account` key removed. */
export const withoutAccountDialogSearch = (
  current: Record<string, unknown>,
): Record<string, unknown> => {
  const { account: _drop, ...rest } = current;
  return rest;
};
