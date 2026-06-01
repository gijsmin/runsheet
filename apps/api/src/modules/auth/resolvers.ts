import type { MutationResolvers, QueryResolvers } from "@generated/resolvers";
import { cancelEmailChangeResolver } from "./mutations/cancel-email-change";
import { cancelEmailChangeByTokenResolver } from "./mutations/cancel-email-change-by-token";
import { changePasswordResolver } from "./mutations/change-password";
import { confirmEmailChangeResolver } from "./mutations/confirm-email-change";
import { disconnectGoogleIdentityResolver } from "./mutations/disconnect-google-identity";
import { loginResolver } from "./mutations/login";
import { logoutResolver } from "./mutations/logout";
import { registerResolver } from "./mutations/register";
import { requestEmailChangeResolver } from "./mutations/request-email-change";
import { requestEmailVerificationResolver } from "./mutations/request-email-verification";
import { requestPasswordResetResolver } from "./mutations/request-password-reset";
import { resetPasswordResolver } from "./mutations/reset-password";
import { revokeAllOtherSessionsResolver } from "./mutations/revoke-all-other-sessions";
import { revokeSessionResolver } from "./mutations/revoke-session";
import { verifyEmailResolver } from "./mutations/verify-email";
import { myActiveSessionsResolver } from "./queries/my-active-sessions";

export const authQueryResolvers = {
  myActiveSessions: myActiveSessionsResolver,
} satisfies Pick<QueryResolvers, "myActiveSessions">;

export const authMutationResolvers = {
  cancelEmailChange: cancelEmailChangeResolver,
  cancelEmailChangeByToken: cancelEmailChangeByTokenResolver,
  changePassword: changePasswordResolver,
  confirmEmailChange: confirmEmailChangeResolver,
  disconnectGoogleIdentity: disconnectGoogleIdentityResolver,
  login: loginResolver,
  logout: logoutResolver,
  requestEmailChange: requestEmailChangeResolver,
  requestEmailVerification: requestEmailVerificationResolver,
  requestPasswordReset: requestPasswordResetResolver,
  resetPassword: resetPasswordResolver,
  register: registerResolver,
  revokeAllOtherSessions: revokeAllOtherSessionsResolver,
  revokeSession: revokeSessionResolver,
  verifyEmail: verifyEmailResolver,
} satisfies Pick<
  MutationResolvers,
  | "cancelEmailChange"
  | "cancelEmailChangeByToken"
  | "changePassword"
  | "confirmEmailChange"
  | "disconnectGoogleIdentity"
  | "login"
  | "logout"
  | "requestEmailChange"
  | "requestEmailVerification"
  | "requestPasswordReset"
  | "resetPassword"
  | "register"
  | "revokeAllOtherSessions"
  | "revokeSession"
  | "verifyEmail"
>;
