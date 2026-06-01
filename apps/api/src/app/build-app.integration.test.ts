import { describeWithTestApp } from "@test/helpers/app";
import { expect, it } from "vitest";

describeWithTestApp("transport hardening (inject harness)", (getTestApp) => {
  it("rejects request bodies that exceed the configured limit", async () => {
    const testApp = getTestApp();
    const oversized = "a".repeat(1_048_576 + 1024);
    const response = await testApp.app.inject({
      method: "POST",
      url: "/graphql",
      headers: { "content-type": "application/json" },
      payload: JSON.stringify({ query: "{ __typename }", padding: oversized }),
    });
    expect(response.statusCode).toBe(413);
  });

  it("honors CORS allow-list for preflight requests", async () => {
    const testApp = getTestApp();
    const allowed = await testApp.app.inject({
      method: "OPTIONS",
      url: "/graphql",
      headers: {
        origin: "http://localhost:3300",
        "access-control-request-method": "POST",
        "access-control-request-headers": "content-type",
      },
    });
    expect(allowed.headers["access-control-allow-origin"]).toBe(
      "http://localhost:3300",
    );
    expect(allowed.headers["access-control-allow-credentials"]).toBe("true");

    const blocked = await testApp.app.inject({
      method: "OPTIONS",
      url: "/graphql",
      headers: {
        origin: "http://evil.example",
        "access-control-request-method": "POST",
        "access-control-request-headers": "content-type",
      },
    });
    const allowOrigin = blocked.headers["access-control-allow-origin"];
    expect(allowOrigin).not.toBe("http://evil.example");
    expect(allowOrigin).not.toBe("*");
  });

  it("rejects unsafe browser-origin requests outside the allow-list", async () => {
    const testApp = getTestApp();
    const response = await testApp.app.inject({
      method: "POST",
      url: "/graphql",
      headers: {
        origin: "http://evil.example",
        "content-type": "application/json",
      },
      payload: JSON.stringify({ query: "{ __typename }" }),
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({
      error: { code: "FORBIDDEN", message: "Origin not allowed" },
    });
  });
});
