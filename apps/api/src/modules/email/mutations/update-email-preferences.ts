import type {
  EmailPreferenceInput,
  MutationResolvers,
} from "@generated/resolvers";
import { ApiError } from "@/core/errors/api-error";
import { requireAuth } from "@/core/graphql/guards";
import {
  getEmailPreferenceByType,
  listEmailPreferenceCatalog,
} from "../preferences/catalog";
import { toEmailPreferenceViews } from "../preferences/mapper";

const MAX_EMAIL_PREFERENCE_UPDATES = 50;

/** Updates configurable email preferences for the authenticated viewer. */
export const updateEmailPreferencesResolver: NonNullable<
  MutationResolvers["updateEmailPreferences"]
> = async (_parent, { input }, ctx) => {
  requireAuth(ctx);
  const updates = validateUpdates(input.preferences);
  await ctx.repos.emailPreferences.upsertMany(
    updates.map((preference) => ({
      userId: ctx.user.id,
      emailType: preference.emailType,
      enabled: preference.enabled,
    })),
  );
  const catalog = listEmailPreferenceCatalog();
  const rows = await ctx.repos.emailPreferences.listForUser(ctx.user.id);
  return toEmailPreferenceViews(catalog, rows);
};

const validateUpdates = (
  preferences: readonly EmailPreferenceInput[],
): EmailPreferenceInput[] => {
  if (preferences.length > MAX_EMAIL_PREFERENCE_UPDATES) {
    throw new ApiError("INVALID_INPUT", "Too many email preferences", {
      path: ["preferences"],
    });
  }

  const seen = new Set<string>();
  for (const [index, preference] of preferences.entries()) {
    const entry = getEmailPreferenceByType(preference.emailType);
    if (!entry) {
      throw new ApiError("INVALID_INPUT", "Unknown email preference", {
        path: ["preferences", String(index), "emailType"],
      });
    }
    if (entry.mandatory) {
      throw new ApiError("INVALID_INPUT", "Mandatory email cannot be changed", {
        path: ["preferences", String(index), "emailType"],
      });
    }
    if (seen.has(preference.emailType)) {
      throw new ApiError("INVALID_INPUT", "Duplicate email preference", {
        path: ["preferences", String(index), "emailType"],
      });
    }
    seen.add(preference.emailType);
  }
  return [...preferences];
};
