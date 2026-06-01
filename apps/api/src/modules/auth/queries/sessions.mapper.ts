import type { AuthSessionInfo } from "@generated/resolvers";
import type { AuthSession } from "@runsheet/database";

/** Projects an auth session row into the public GraphQL session shape. */
export const toAuthSessionInfo = (
  row: AuthSession,
  currentSessionId: string,
): AuthSessionInfo => ({
  id: row.id,
  userAgent: row.userAgent,
  ipAddress: row.ipAddress,
  city: row.city,
  country: row.country,
  isCurrent: row.id === currentSessionId,
  createdAt: row.createdAt,
  expiresAt: row.expiresAt,
});
