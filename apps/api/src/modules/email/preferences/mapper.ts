import type { EmailPreference as GraphQLEmailPreference } from "@generated/resolvers";
import type { EmailPreference } from "@runsheet/database";
import type { EmailPreferenceCatalogEntry } from "./catalog";

/** Merges active catalog entries with persisted rows for GraphQL responses. */
export const toEmailPreferenceViews = (
  catalog: readonly EmailPreferenceCatalogEntry[],
  rows: readonly EmailPreference[],
): GraphQLEmailPreference[] => {
  const rowsByType = new Map(rows.map((row) => [row.emailType, row]));
  return catalog.map((entry) => ({
    emailType: entry.emailType,
    category: entry.category,
    mandatory: entry.mandatory,
    enabled: entry.mandatory
      ? true
      : (rowsByType.get(entry.emailType)?.enabled ?? true),
  }));
};
