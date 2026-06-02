import type { FastifyBaseLogger, FastifyRequest } from "fastify";
import { describe, expect, it, vi } from "vitest";
import { logOAuthSuccess } from "./oauth-logging";

describe("logOAuthSuccess", () => {
  it("logs OAuth success metadata with a hashed provider account id", () => {
    const info = vi.fn();

    logOAuthSuccess({ info } as unknown as FastifyBaseLogger, {
      event: "auth.identity_linked",
      userId: "user_1",
      intent: "link",
      request: { id: "req_1" } as FastifyRequest,
      providerAccountId: "google-sub-raw",
    });

    expect(info).toHaveBeenCalledWith({
      event: "auth.identity_linked",
      user_id: "user_1",
      provider: "google",
      intent: "link",
      request_id: "req_1",
      provider_account_id_hash: expect.stringMatching(/^[a-f0-9]{64}$/),
      msg: "auth.identity_linked",
    });
    expect(info).not.toHaveBeenCalledWith(
      expect.objectContaining({ provider_account_id_hash: "google-sub-raw" }),
    );
  });
});
