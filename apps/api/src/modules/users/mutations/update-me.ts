import type { MutationResolvers } from "@generated/resolvers";
import { updateMeInputSchema } from "@runsheet/validation";
import { ApiError } from "@/core/errors/api-error";
import { assertFound } from "@/core/errors/assertions";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import { toAuthUser } from "@/modules/auth/mapper";
import { toDbLanguage, toUser } from "@/modules/users/mapper";

type UserPatch = {
  firstName?: string | null;
  lastName?: string | null;
  language?: "en";
  timezone?: string | null;
};

const assertValidTimezone = (value: string): void => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
  } catch {
    throw new ApiError("INVALID_INPUT", "Unknown timezone", {
      path: ["timezone"],
    });
  }
};

/**
 * Updates editable profile fields on the authenticated caller's own
 * `users` row. Omitted input fields leave the column unchanged; `null`
 * (or whitespace-only string) clears nullable columns. `language` is
 * `NOT NULL` and cannot be cleared.
 */
export const updateMeResolver: NonNullable<
  MutationResolvers["updateMe"]
> = async (_parent, { input }, ctx) => {
  requireAuth(ctx);
  const parsed = parseInput(updateMeInputSchema, input);

  const patch: UserPatch = {};
  if (parsed.firstName !== undefined) patch.firstName = parsed.firstName;
  if (parsed.lastName !== undefined) patch.lastName = parsed.lastName;
  if (parsed.language !== undefined) {
    patch.language = toDbLanguage(parsed.language);
  }
  if (parsed.timezone !== undefined) {
    if (parsed.timezone !== null) assertValidTimezone(parsed.timezone);
    patch.timezone = parsed.timezone;
  }

  const updated = await ctx.repos.users.updateFields(ctx.user.id, patch);
  assertFound(updated, "User not found");
  return toUser(toAuthUser(updated));
};
