import type { FastifyBaseLogger, FastifyRequest } from "fastify";
import { hashProviderAccountIdForLog } from "./state";
import type { OAuthIntent } from "./types";

export type OAuthSuccessEvent =
  | "auth.oauth_sign_in_succeeded"
  | "auth.oauth_sign_up_succeeded"
  | "auth.identity_linked";

export const logOAuthSuccess = (
  logger: FastifyBaseLogger,
  args: {
    event: OAuthSuccessEvent;
    userId: string;
    intent: OAuthIntent;
    request: FastifyRequest;
    providerAccountId: string;
  },
): void => {
  logger.info({
    event: args.event,
    user_id: args.userId,
    provider: "google",
    intent: args.intent,
    request_id: String(args.request.id),
    provider_account_id_hash: hashProviderAccountIdForLog(
      args.providerAccountId,
    ),
    msg: args.event,
  });
};
