import type { OAuthState } from "@runsheet/database";
import type { FastifyBaseLogger, FastifyRequest } from "fastify";
import type { AppContext } from "@/app/app-context";
import { assertNever } from "@/core/assert-never";
import { ApiError } from "@/core/errors/api-error";
import { runGoogleOAuthInvitationAcceptFlow } from "./invitation-accept-flow";
import { type CurrentAuth, runGoogleOAuthLinkFlow } from "./link-flow";
import type { GoogleOAuthFlowResult } from "./oauth-flow-result";
import { runGoogleOAuthSignInFlow } from "./sign-in-flow";
import { type GoogleIdentityClaims, isOAuthIntent } from "./types";

export type { GoogleOAuthFlowResult } from "./oauth-flow-result";

export const runGoogleOAuthFlow = async (args: {
  appContext: AppContext;
  request: FastifyRequest;
  logger: FastifyBaseLogger;
  stateRow: OAuthState;
  claims: GoogleIdentityClaims;
  currentAuth: CurrentAuth;
}): Promise<GoogleOAuthFlowResult> => {
  if (!isOAuthIntent(args.stateRow.intent)) {
    throw new ApiError("INTERNAL_SERVER_ERROR", "OAuth intent is invalid");
  }
  switch (args.stateRow.intent) {
    case "sign_in":
      return runGoogleOAuthSignInFlow(args);
    case "link":
      return runGoogleOAuthLinkFlow(args);
    case "invitation_accept":
      return runGoogleOAuthInvitationAcceptFlow(args);
    default:
      return assertNever(args.stateRow.intent, "Google OAuth intent");
  }
};
