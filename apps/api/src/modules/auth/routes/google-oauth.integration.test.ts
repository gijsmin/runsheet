import { oauthStates } from "@runsheet/database";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { truncateAll } from "@test/helpers/db";
import { nextSyntheticIp } from "@test/helpers/graphql";
import type { LightMyRequestResponse } from "fastify";
import { beforeEach, expect, it } from "vitest";
import { OAUTH_COOKIE_NAME } from "@/modules/auth/oauth/cookie";

const setCookieList = (res: LightMyRequestResponse): string[] => {
  const raw = res.headers["set-cookie"];
  return Array.isArray(raw) ? raw : typeof raw === "string" ? [raw] : [];
};

const cookieLine = (lines: string[], name: string): string | null =>
  lines.find((line) => line.startsWith(`${name}=`)) ?? null;

const isCleared = (line: string): boolean =>
  /Max-Age=0/i.test(line) || /Expires=Thu, 01 Jan 1970/i.test(line);

describeWithTestApp("google oauth routes", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
  });

  it("start (sign_in) creates a single-use state row, sets the oauth cookie, and redirects to Google", async () => {
    const res = await testApp.app.inject({
      method: "GET",
      url: "/auth/oauth/google/start?intent=sign_in",
      remoteAddress: nextSyntheticIp(),
    });

    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toContain("accounts.google.com");
    expect(res.headers.location).toContain("state=");

    const oauthCookie = cookieLine(setCookieList(res), OAUTH_COOKIE_NAME);
    expect(oauthCookie).not.toBeNull();
    expect(oauthCookie).toMatch(/HttpOnly/i);
    expect(oauthCookie).toMatch(/Path=\/auth\/oauth\/google/);

    const rows = await testApp.getDb().select().from(oauthStates);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      provider: "google",
      intent: "sign_in",
      consumedAt: null,
    });
    expect(rows[0]!.expiresAt.getTime()).toBeGreaterThan(Date.now());
  });

  it("start (link) without a session redirects to /oauth-error and creates no state", async () => {
    const res = await testApp.app.inject({
      method: "GET",
      url: "/auth/oauth/google/start?intent=link",
      remoteAddress: nextSyntheticIp(),
    });

    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toContain("/oauth-error");
    expect(await testApp.getDb().select().from(oauthStates)).toHaveLength(0);
  });

  it("start rejects an unknown intent", async () => {
    const res = await testApp.app.inject({
      method: "GET",
      url: "/auth/oauth/google/start?intent=bogus",
      remoteAddress: nextSyntheticIp(),
    });

    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toContain("/oauth-error");
    expect(await testApp.getDb().select().from(oauthStates)).toHaveLength(0);
  });

  it("start (invitation_accept) without a valid token redirects to /oauth-error", async () => {
    const res = await testApp.app.inject({
      method: "GET",
      url: "/auth/oauth/google/start?intent=invitation_accept&invitation_token=short",
      remoteAddress: nextSyntheticIp(),
    });

    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toContain("/oauth-error");
    expect(await testApp.getDb().select().from(oauthStates)).toHaveLength(0);
  });

  it("callback without code or state redirects to /oauth-error", async () => {
    const res = await testApp.app.inject({
      method: "GET",
      url: "/auth/oauth/google/callback",
      remoteAddress: nextSyntheticIp(),
    });

    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toContain("/oauth-error");
  });

  it("callback with a provider error param redirects to /oauth-error", async () => {
    const res = await testApp.app.inject({
      method: "GET",
      url: "/auth/oauth/google/callback?error=access_denied",
      remoteAddress: nextSyntheticIp(),
    });

    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toContain("/oauth-error");
  });

  it("callback without the oauth cookie redirects to /oauth-error", async () => {
    const res = await testApp.app.inject({
      method: "GET",
      url: "/auth/oauth/google/callback?code=abc&state=xyz",
      remoteAddress: nextSyntheticIp(),
    });

    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toContain("/oauth-error");
  });

  it("callback with a mismatched state clears the oauth cookie and fails", async () => {
    const start = await testApp.app.inject({
      method: "GET",
      url: "/auth/oauth/google/start?intent=sign_in",
      remoteAddress: nextSyntheticIp(),
    });
    const oauthCookie = cookieLine(setCookieList(start), OAUTH_COOKIE_NAME);
    expect(oauthCookie).not.toBeNull();
    const cookiePair = oauthCookie!.split(";")[0]!;

    const res = await testApp.app.inject({
      method: "GET",
      url: "/auth/oauth/google/callback?code=abc&state=not-the-real-state",
      headers: { cookie: cookiePair },
      remoteAddress: nextSyntheticIp(),
    });

    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toContain("/oauth-error");
    const cleared = cookieLine(setCookieList(res), OAUTH_COOKIE_NAME);
    expect(cleared).not.toBeNull();
    expect(isCleared(cleared!)).toBe(true);
  });

  it("oauth state is single-use: a replayed consume returns null", async () => {
    const stateHash = "s".repeat(40);
    await testApp.repos.oauthStates.create({
      provider: "google",
      stateHash,
      nonceHash: "n".repeat(40),
      intent: "sign_in",
      expiresAt: new Date(Date.now() + 60_000),
    });

    const first = await testApp.repos.oauthStates.consumeByStateHash({
      provider: "google",
      stateHash,
      consumedAt: new Date(),
    });
    expect(first).not.toBeNull();

    const replay = await testApp.repos.oauthStates.consumeByStateHash({
      provider: "google",
      stateHash,
      consumedAt: new Date(),
    });
    expect(replay).toBeNull();
  });

  it("oauth state consume returns null once expired", async () => {
    const stateHash = "e".repeat(40);
    await testApp.repos.oauthStates.create({
      provider: "google",
      stateHash,
      nonceHash: "n".repeat(40),
      intent: "sign_in",
      expiresAt: new Date(Date.now() - 1_000),
    });

    const result = await testApp.repos.oauthStates.consumeByStateHash({
      provider: "google",
      stateHash,
      consumedAt: new Date(),
    });
    expect(result).toBeNull();
  });
});
