import { describe, expect, it, vi } from "vitest";
import { MyActiveSessionsQuery } from "@/graphql/queries/my-active-sessions";
import { refetchMyActiveSessions } from "./session-mutation-refetch";

describe("refetchMyActiveSessions", () => {
  it("uses the network-only request policy after mutations", async () => {
    const toPromise = vi.fn().mockResolvedValue({ data: {} });
    const query = vi.fn(() => ({ toPromise }));

    await refetchMyActiveSessions({ query } as never);

    expect(query).toHaveBeenCalledWith(
      MyActiveSessionsQuery,
      {},
      { requestPolicy: "network-only" },
    );
    expect(toPromise).toHaveBeenCalledOnce();
  });
});
