import { afterEach, describe, expect, it, vi } from "vitest";
import { AppBootstrapQuery } from "@/graphql/queries/app-bootstrap";
import {
  createDashboardUrqlClient,
  setAuthLostHandler,
} from "@/lib/urql-client";

afterEach(() => {
  setAuthLostHandler(null);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("createDashboardUrqlClient", () => {
  it("uses cached query results by default without background refetching", async () => {
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            me: null,
            myWorkspaces: [],
          },
        }),
        {
          headers: { "content-type": "application/json" },
          status: 200,
        },
      ),
    );
    vi.stubGlobal("fetch", fetchSpy);

    const client = createDashboardUrqlClient();

    await client.query(AppBootstrapQuery, {}).toPromise();
    await client.query(AppBootstrapQuery, {}).toPromise();

    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("surfaces unauthenticated bootstrap after one failed refresh attempt", async () => {
    const authLost = vi.fn();
    setAuthLostHandler(authLost);
    const fetchSpy = vi
      .fn()
      .mockImplementation((input: Parameters<typeof fetch>[0]) => {
        const url = getRequestUrl(input);
        if (url.endsWith("/auth/refresh")) {
          return Promise.resolve(new Response(null, { status: 401 }));
        }

        return Promise.resolve(
          new Response(
            JSON.stringify({
              errors: [
                {
                  message: "Authentication required",
                  extensions: { code: "UNAUTHENTICATED" },
                },
              ],
            }),
            {
              headers: { "content-type": "application/json" },
              status: 200,
            },
          ),
        );
      });
    vi.stubGlobal("fetch", fetchSpy);

    const client = createDashboardUrqlClient();
    const result = await client
      .query(AppBootstrapQuery, {}, { requestPolicy: "network-only" })
      .toPromise();

    expect(authLost).toHaveBeenCalledTimes(1);
    expect(result.error?.graphQLErrors[0]?.extensions?.code).toBe(
      "UNAUTHENTICATED",
    );
    expect(fetchSpy).toHaveBeenCalledTimes(3);
    expect(
      fetchSpy.mock.calls
        .map(([input]) => getRequestUrl(input))
        .filter((url) => url.endsWith("/auth/refresh")),
    ).toHaveLength(1);
  });
});

const getRequestUrl = (input: Parameters<typeof fetch>[0]): string => {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.toString();
  return input.url;
};
