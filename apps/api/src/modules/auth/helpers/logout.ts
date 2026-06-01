import type { Repositories } from "@runsheet/database";
import type { FastifyReply, FastifyRequest } from "fastify";
import { env } from "@/app/config";
import {
  clearAccessCookie,
  clearCsrfCookie,
  clearRefreshCookie,
  readAccessCookie,
} from "./cookies";
import { verifyAccessTokenIgnoringExpiry } from "./tokens";

/** Revokes the access-token session when present and clears both auth cookies. */
export const revokeCurrentSessionAndClearCookies = async (args: {
  repos: Repositories;
  request: FastifyRequest;
  reply: FastifyReply;
}): Promise<void> => {
  const access = readAccessCookie(args.request);
  if (access) {
    const payload = await verifyAccessTokenIgnoringExpiry(
      access,
      env.TOKEN_SECRET,
    );
    if (payload) {
      await args.repos.authSessions.revoke(payload.sessionId);
    }
  }
  clearAccessCookie(args.reply);
  clearCsrfCookie(args.reply);
  clearRefreshCookie(args.reply);
};
