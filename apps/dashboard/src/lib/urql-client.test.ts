import { gql } from "urql";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createDashboardUrqlClient } from "@/lib/urql-client";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("createDashboardUrqlClient", () => {
  it("uses cached query results by default without background refetching", async () => {
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            cacheProbe: {
              __typename: "CacheProbe",
              id: "probe-1",
              name: "Cached probe",
            },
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
    const query = gql`
      query CacheFirstProbe {
        cacheProbe {
          id
          name
        }
      }
    `;

    await client.query(query, {}).toPromise();
    await client.query(query, {}).toPromise();

    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});
