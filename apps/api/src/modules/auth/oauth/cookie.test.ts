import fastifyCookie from "@fastify/cookie";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { OAUTH_COOKIE_NAME, readOAuthCookie, setOAuthCookie } from "./cookie";
import type { OAuthCookiePayload } from "./types";

describe("OAuth cookie", () => {
  it("uses the spec-defined OAuth state cookie name", () => {
    expect(OAUTH_COOKIE_NAME).toBe("rs_oauth_state");
  });

  it("round-trips valid encrypted payloads", async () => {
    const payload = {
      state: "state",
      nonce: "nonce",
      pkceVerifier: "verifier",
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
    };

    expect(await roundTripPayload(payload)).toEqual(payload);
  });

  it("rejects encrypted payloads with invalid expiry strings", async () => {
    expect(
      await roundTripPayload({
        state: "state",
        nonce: "nonce",
        pkceVerifier: "verifier",
        expiresAt: "not-a-date",
      }),
    ).toBeNull();
  });
});

const roundTripPayload = async (
  payload: OAuthCookiePayload,
): Promise<unknown> => {
  const app = Fastify();
  await app.register(fastifyCookie);
  app.get("/set", async (_request, reply) => {
    await setOAuthCookie(reply, payload);
    return { ok: true };
  });
  app.get("/read", async (request) => readOAuthCookie(request));

  try {
    const setResponse = await app.inject({ method: "GET", url: "/set" });
    const rawSetCookie = setResponse.headers["set-cookie"];
    const cookie = (
      Array.isArray(rawSetCookie) ? rawSetCookie[0] : rawSetCookie
    )?.split(";")[0];
    expect(cookie).toBeDefined();

    const readResponse = await app.inject({
      method: "GET",
      url: "/read",
      headers: { cookie },
    });
    return JSON.parse(readResponse.body);
  } finally {
    await app.close();
  }
};
