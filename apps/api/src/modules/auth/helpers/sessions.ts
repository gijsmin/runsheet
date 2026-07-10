import type { Repositories } from "@runsheet/database";
import type { FastifyRequest } from "fastify";
import { env } from "@/app/config";
import { REFRESH_TOKEN_TTL_SECONDS } from "../constants";
import { generateRefreshToken, hashRefreshToken } from "./tokens";

export const computeRefreshExpiresAt = (ttlSeconds: number): Date =>
  new Date(Date.now() + ttlSeconds * 1000);

const readHeader = (value: string | string[] | undefined): string | null =>
  typeof value === "string" && value.length > 0 ? value : null;

export const issueSession = async (
  repos: Repositories,
  userId: string,
  request: FastifyRequest,
  options?: { deviceLabel?: string },
): Promise<{ raw: string; expiresAt: Date; sessionId: string }> => {
  const raw = generateRefreshToken();
  const refreshHash = hashRefreshToken(raw, env.TOKEN_SECRET);
  const expiresAt = computeRefreshExpiresAt(REFRESH_TOKEN_TTL_SECONDS);
  const session = await repos.authSessions.create({
    userId,
    refreshTokenHash: refreshHash,
    expiresAt,
    userAgent: options?.deviceLabel ?? request.headers["user-agent"] ?? null,
    ipAddress: request.ip ?? null,
    city: readHeader(request.headers["cf-ipcity"]),
    country: readHeader(request.headers["cf-ipcountry"]),
  });
  return { raw, expiresAt, sessionId: session.id };
};
