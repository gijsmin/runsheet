type EmailPreferenceCategory = "SECURITY" | "WORKSPACE" | "BILLING" | "PRODUCT";

export type EmailPreferenceRow = {
  emailType: string;
  enabled: boolean;
  mandatory: boolean;
  category: EmailPreferenceCategory;
};

export type EmailPreferenceGroup = {
  category: EmailPreferenceCategory;
  rows: EmailPreferenceRow[];
};

const EMAIL_PREFERENCE_CATEGORY_ORDER: readonly EmailPreferenceCategory[] = [
  "SECURITY",
  "WORKSPACE",
  "BILLING",
  "PRODUCT",
];

/** Groups preferences by category while preserving the catalog row order. */
export const groupEmailPreferences = (
  rows: readonly EmailPreferenceRow[],
): EmailPreferenceGroup[] => {
  const byCategory = new Map<EmailPreferenceCategory, EmailPreferenceRow[]>();
  for (const category of EMAIL_PREFERENCE_CATEGORY_ORDER) {
    byCategory.set(category, []);
  }
  for (const row of rows) {
    byCategory.get(row.category)?.push(row);
  }
  return EMAIL_PREFERENCE_CATEGORY_ORDER.map((category) => ({
    category,
    rows: byCategory.get(category) ?? [],
  })).filter((group) => group.rows.length > 0);
};

/** Applies one optimistic enabled-state change to a configurable row. */
export const applyOptimisticEmailPreference = (
  rows: readonly EmailPreferenceRow[],
  emailType: string,
  enabled: boolean,
): EmailPreferenceRow[] =>
  rows.map((row) =>
    row.emailType === emailType && !row.mandatory ? { ...row, enabled } : row,
  );

/** Reconciles local state with the full catalog returned by the API. */
export const reconcileEmailPreferences = (
  _current: readonly EmailPreferenceRow[],
  returned: readonly EmailPreferenceRow[],
): EmailPreferenceRow[] => returned.map((row) => ({ ...row }));

/** Restores a row after a failed optimistic mutation. */
export const rollbackEmailPreference = (
  rows: readonly EmailPreferenceRow[],
  previous: EmailPreferenceRow,
): EmailPreferenceRow[] =>
  rows.map((row) => (row.emailType === previous.emailType ? previous : row));

/** Builds the one-row mutation payload, excluding mandatory rows. */
export const buildEmailPreferenceMutationEntries = (
  row: EmailPreferenceRow,
  enabled: boolean,
): Array<{ emailType: string; enabled: boolean }> =>
  row.mandatory ? [] : [{ emailType: row.emailType, enabled }];
