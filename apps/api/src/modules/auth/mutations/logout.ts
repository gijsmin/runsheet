import type { MutationResolvers } from "@generated/resolvers";
import { revokeCurrentSessionAndClearCookies } from "../helpers/logout";

/** Revokes the current session (identified by the access JWT's sid claim, even when expired) and clears both auth cookies. Idempotent — returns success regardless of whether a session was found. */
export const logoutResolver: NonNullable<MutationResolvers["logout"]> = async (
  _parent,
  _args,
  ctx,
) => {
  await revokeCurrentSessionAndClearCookies({
    repos: ctx.repos,
    request: ctx.request,
    reply: ctx.reply,
  });
  return { success: true };
};
