import { ApiError } from "../errors/api-error";
import type { GraphQLContext } from "./context";

export type AuthenticatedGraphQLContext = GraphQLContext & {
  user: NonNullable<GraphQLContext["user"]>;
  session: NonNullable<GraphQLContext["session"]>;
};

/** Asserts a GraphQL request has a valid authenticated user and session. */
export function requireAuth(
  ctx: GraphQLContext,
): asserts ctx is AuthenticatedGraphQLContext {
  if (!ctx.user || !ctx.session) {
    throw new ApiError("UNAUTHENTICATED", "Authentication required");
  }
}
