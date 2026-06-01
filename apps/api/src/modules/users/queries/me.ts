import type { QueryResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { toUser } from "../mapper";

/** Returns the authenticated user. Throws UNAUTHENTICATED when no valid session is attached to the request so the dashboard's authExchange can trigger refresh-on-401. */
export const meResolver: NonNullable<QueryResolvers["me"]> = (
  _parent,
  _args,
  ctx,
) => {
  requireAuth(ctx);
  return toUser(ctx.user);
};
