import type {
  FastifyInstance,
  FastifyReply,
  preHandlerAsyncHookHandler,
} from "fastify";
import { Kind, parse } from "graphql";
import {
  AUTH_RATE_LIMIT_PER_MINUTE,
  AUTH_REFRESH_RATE_LIMIT_PER_MINUTE,
  EMAIL_VERIFICATION_VERIFY_ATTEMPTS_PER_IP_PER_HOUR,
} from "@/modules/auth/constants";

const AUTH_MUTATION_OPERATION_NAMES = new Set([
  "CancelEmailChange",
  "CancelEmailChangeByToken",
  "ChangePassword",
  "ConfirmEmailChange",
  "DisconnectGoogleIdentity",
  "Login",
  "Register",
  "RequestEmailChange",
  "RequestEmailVerification",
  "RequestPasswordReset",
  "ResetPassword",
  "RevokeAllOtherSessions",
  "RevokeSession",
]);

const AUTH_MUTATION_FIELD_NAMES = new Set([
  "cancelEmailChange",
  "cancelEmailChangeByToken",
  "changePassword",
  "confirmEmailChange",
  "disconnectGoogleIdentity",
  "login",
  "register",
  "requestEmailChange",
  "requestEmailVerification",
  "requestPasswordReset",
  "resetPassword",
  "revokeAllOtherSessions",
  "revokeSession",
]);

const VERIFY_EMAIL_OPERATION_NAMES = new Set(["VerifyEmail"]);

const VERIFY_EMAIL_FIELD_NAMES = new Set(["verifyEmail"]);

export const createAuthGraphqlRateLimitPreHandler = (
  app: FastifyInstance,
): preHandlerAsyncHookHandler => {
  const rateLimit = app.createRateLimit({
    max: AUTH_RATE_LIMIT_PER_MINUTE,
    timeWindow: 60_000,
  });
  const verifyEmailRateLimit = app.createRateLimit({
    max: EMAIL_VERIFICATION_VERIFY_ATTEMPTS_PER_IP_PER_HOUR,
    timeWindow: 60 * 60_000,
  });

  return async (request, reply) => {
    if (request.method !== "POST") return;

    const verifyEmailOperation = readOperation(
      request.body,
      VERIFY_EMAIL_OPERATION_NAMES,
      VERIFY_EMAIL_FIELD_NAMES,
    );
    if (verifyEmailOperation) {
      const result = await verifyEmailRateLimit(request);
      if (!result.isAllowed && result.isExceeded) {
        request.log.warn({
          bucket: "email-verification-verify",
          operationName: verifyEmailOperation,
          msg: "rate_limit.exceeded",
        });
        sendGraphqlRateLimited(reply);
        return;
      }
    }

    const authOperation = readOperation(
      request.body,
      AUTH_MUTATION_OPERATION_NAMES,
      AUTH_MUTATION_FIELD_NAMES,
    );
    if (!authOperation) return;

    const result = await rateLimit(request);
    if (result.isAllowed || !result.isExceeded) return;

    request.log.warn({
      bucket: "auth-mutation",
      operationName: authOperation,
      msg: "rate_limit.exceeded",
    });
    sendGraphqlRateLimited(reply);
  };
};

/** Per-IP REST rate limit that 429s with the shared JSON error shape. */
const createRestRateLimitPreHandler = (
  app: FastifyInstance,
  args: { max: number; bucket: string },
): preHandlerAsyncHookHandler => {
  const rateLimit = app.createRateLimit({
    max: args.max,
    timeWindow: 60_000,
  });

  return async (request, reply) => {
    const result = await rateLimit(request);
    if (result.isAllowed || !result.isExceeded) return;

    request.log.warn({
      bucket: args.bucket,
      msg: "rate_limit.exceeded",
    });
    sendRestRateLimited(reply);
  };
};

export const createAuthMobileLoginRateLimitPreHandler = (
  app: FastifyInstance,
): preHandlerAsyncHookHandler =>
  createRestRateLimitPreHandler(app, {
    max: AUTH_RATE_LIMIT_PER_MINUTE,
    bucket: "auth-mobile-login",
  });

export const createAuthRefreshRateLimitPreHandler = (
  app: FastifyInstance,
): preHandlerAsyncHookHandler =>
  createRestRateLimitPreHandler(app, {
    max: AUTH_REFRESH_RATE_LIMIT_PER_MINUTE,
    bucket: "auth-refresh",
  });

const readOperation = (
  body: unknown,
  operationNames: ReadonlySet<string>,
  fieldNames: ReadonlySet<string>,
): string | null => {
  if (typeof body !== "object" || body === null) return null;
  const operationName = (body as { operationName?: unknown }).operationName;
  if (typeof operationName === "string" && operationNames.has(operationName)) {
    return operationName;
  }
  const query = (body as { query?: unknown }).query;
  if (typeof query !== "string") return null;
  try {
    const document = parse(query);
    for (const def of document.definitions) {
      if (def.kind !== Kind.OPERATION_DEFINITION) continue;
      if (def.operation !== "mutation") continue;
      for (const selection of def.selectionSet.selections) {
        if (selection.kind !== Kind.FIELD) continue;
        if (fieldNames.has(selection.name.value)) {
          return selection.name.value;
        }
      }
    }
  } catch {
    return null;
  }
  return null;
};

const sendGraphqlRateLimited = (reply: FastifyReply): void => {
  reply.code(429).send({
    errors: [
      {
        message: "Rate limited",
        extensions: { code: "RATE_LIMITED" },
      },
    ],
  });
};

const sendRestRateLimited = (reply: FastifyReply): void => {
  reply.code(429).send({ error: "rate_limited" });
};
