import { describe, expect, it } from "vitest";
import { sanitizeLoggedRequest } from "./request-serializer";

describe("sanitizeLoggedRequest", () => {
  it("removes query strings and fragments from logged request URLs", () => {
    expect(
      sanitizeLoggedRequest({
        id: "req-1",
        method: "POST",
        url: "/graphql?token=secret#debug",
        originalUrl: "/graphql#access-token",
        hostname: "api.runsheet.test",
        remoteAddress: "127.0.0.1",
        remotePort: 53000,
      }),
    ).toEqual({
      id: "req-1",
      method: "POST",
      url: "/graphql",
      originalUrl: "/graphql",
      host: "api.runsheet.test",
      remoteAddress: "127.0.0.1",
      remotePort: 53000,
    });
  });

  it("falls back to host and preserves non-string URL values", () => {
    expect(
      sanitizeLoggedRequest({
        url: null,
        originalUrl: undefined,
        host: "fallback.runsheet.test",
      }),
    ).toEqual({
      id: undefined,
      method: undefined,
      url: null,
      originalUrl: undefined,
      host: "fallback.runsheet.test",
      remoteAddress: undefined,
      remotePort: undefined,
    });
  });
});
