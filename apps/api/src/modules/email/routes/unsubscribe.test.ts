import rateLimit from "@fastify/rate-limit";
import Fastify from "fastify";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AppContext } from "@/app/app-context";
import { registerUnsubscribeRoute } from "./unsubscribe";

const applyUnsubscribeTokenMock = vi.hoisted(() => vi.fn());

vi.mock("../unsubscribe/apply", () => ({
  applyUnsubscribeToken: applyUnsubscribeTokenMock,
}));

describe("unsubscribe route", () => {
  let app: ReturnType<typeof Fastify>;

  beforeEach(async () => {
    applyUnsubscribeTokenMock.mockReset();
    applyUnsubscribeTokenMock.mockResolvedValue({
      status: "disabled",
      userId: "user-1",
      emailType: "system.workspace_deactivated",
    });

    app = Fastify();
    await app.register(rateLimit, { global: false });
    await app.register(registerUnsubscribeRoute, {
      appContext: { repos: {} } as AppContext,
    });
  });

  afterEach(async () => {
    await app.close();
  });

  it("renders a confirmation page on GET without changing preferences", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/email/unsubscribe?token=signed-token",
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers["content-type"]).toContain("text/html");
    expect(response.body).toContain("Confirm unsubscribe");
    expect(applyUnsubscribeTokenMock).not.toHaveBeenCalled();
  });

  it("disables the preference on POST after confirmation", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/email/unsubscribe",
      payload: { token: "signed-token" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.body).toContain("Email preference updated");
    expect(applyUnsubscribeTokenMock).toHaveBeenCalledTimes(1);
  });

  it("returns the same generic failure page for missing tokens", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/email/unsubscribe",
      payload: {},
    });

    expect(response.statusCode).toBe(200);
    expect(response.body).toContain("We couldn't update that preference");
    expect(applyUnsubscribeTokenMock).not.toHaveBeenCalled();
  });
});
