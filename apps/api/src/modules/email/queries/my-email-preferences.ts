import type { QueryResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { listEmailPreferenceCatalog } from "../preferences/catalog";
import { toEmailPreferenceViews } from "../preferences/mapper";

/** Returns the authenticated viewer's full active email preference catalog. */
export const myEmailPreferencesResolver: NonNullable<
  QueryResolvers["myEmailPreferences"]
> = async (_parent, _args, ctx) => {
  requireAuth(ctx);
  const catalog = listEmailPreferenceCatalog();
  const rows = await ctx.repos.emailPreferences.listForUser(ctx.user.id);
  return toEmailPreferenceViews(catalog, rows);
};
