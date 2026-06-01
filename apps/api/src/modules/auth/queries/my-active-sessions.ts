import type { QueryResolvers } from "@generated/resolvers";
import { requireAuth } from "@/core/graphql/guards";
import { toAuthSessionInfo } from "./sessions.mapper";

/** Lists the caller's active, unexpired sessions with the current session marked. */
export const myActiveSessionsResolver: NonNullable<
  QueryResolvers["myActiveSessions"]
> = async (_parent, _args, ctx) => {
  requireAuth(ctx);
  const rows = await ctx.repos.authSessions.listActiveByUser({
    userId: ctx.user.id,
    now: new Date(),
  });
  return rows.map((row) => toAuthSessionInfo(row, ctx.session.id));
};
