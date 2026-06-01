import { CombinedError } from "urql";
import { describe, expect, it } from "vitest";
import {
  type AppBootstrapResult,
  getAppBootstrapState,
} from "@/modules/auth/lib/app-bootstrap-state";

describe("getAppBootstrapState", () => {
  it("returns loading while the bootstrap query has no data yet", () => {
    expect(getAppBootstrapState({ fetching: true })).toEqual({
      status: "loading",
    });
  });

  it("returns unauthenticated for GraphQL auth failures", () => {
    const error = new CombinedError({
      graphQLErrors: [
        {
          message: "Unauthenticated",
          extensions: { code: "UNAUTHENTICATED" },
        },
      ],
    });

    expect(getAppBootstrapState({ fetching: false, error })).toEqual({
      status: "unauthenticated",
    });
  });

  it("returns authenticated when viewer data is present", () => {
    const data = {
      me: { id: "usr_1", email: "a@example.com" },
      myWorkspaces: [{ workspace: { slug: "main" } }],
    } as unknown as NonNullable<AppBootstrapResult["data"]>;

    expect(getAppBootstrapState({ fetching: false, data })).toEqual({
      status: "authenticated",
      me: data.me,
      memberships: data.myWorkspaces,
    });
  });
});
