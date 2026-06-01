import { describe, expect, it } from "vitest";
import { ApiError } from "@/core/errors/api-error";
import type { AuthSessionContext, AuthUser } from "@/modules/auth/types";
import type { GraphQLContext } from "./context";
import { requireAuth } from "./guards";

const authUser = (): AuthUser => ({
  id: "user-id",
  email: "user@example.com",
  firstName: null,
  lastName: null,
  avatarFileId: null,
  language: "en",
  timezone: null,
  emailVerifiedAt: null,
  createdAt: new Date(),
});

const session = (): AuthSessionContext => ({
  id: "session-id",
  userId: "user-id",
  expiresAt: new Date(Date.now() + 60_000),
});

const context = (
  overrides: Pick<GraphQLContext, "user" | "session">,
): GraphQLContext => overrides as GraphQLContext;

const expectApiErrorCode = (fn: () => void, code: string) => {
  try {
    fn();
  } catch (err) {
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ code });
    return;
  }
  throw new Error(`Expected ApiError ${code}`);
};

describe("requireAuth", () => {
  it("throws UNAUTHENTICATED when user or session is missing", () => {
    expectApiErrorCode(
      () => requireAuth(context({ user: null, session: null })),
      "UNAUTHENTICATED",
    );
    expectApiErrorCode(
      () => requireAuth(context({ user: authUser(), session: null })),
      "UNAUTHENTICATED",
    );
  });

  it("allows a context with both user and session", () => {
    expect(() =>
      requireAuth(context({ user: authUser(), session: session() })),
    ).not.toThrow();
  });
});
