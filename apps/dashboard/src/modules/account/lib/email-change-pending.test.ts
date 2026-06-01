import { describe, expect, it } from "vitest";
import { getActivePendingEmailChange } from "./email-change-pending";

describe("getActivePendingEmailChange", () => {
  const futurePending = {
    id: "ecr_1",
    newEmail: "next@example.com",
    expiresAt: new Date(Date.now() + 60_000).toISOString(),
  };

  it("returns the pending row when its expiry is in the future", () => {
    expect(getActivePendingEmailChange(futurePending)).toEqual(futurePending);
  });

  it("returns null when there is no pending row", () => {
    expect(getActivePendingEmailChange(null)).toBeNull();
    expect(getActivePendingEmailChange(undefined)).toBeNull();
  });

  it("returns null when the pending row has already expired (stale cache guard)", () => {
    const stale = {
      ...futurePending,
      expiresAt: new Date(Date.now() - 1_000).toISOString(),
    };
    expect(getActivePendingEmailChange(stale)).toBeNull();
  });

  it("treats invalid date strings as not-active", () => {
    const garbage = { ...futurePending, expiresAt: "not-a-date" };
    expect(getActivePendingEmailChange(garbage)).toBeNull();
  });

  it("accepts Date instances as well as ISO strings", () => {
    const withDate = {
      ...futurePending,
      expiresAt: new Date(Date.now() + 60_000),
    };
    expect(getActivePendingEmailChange(withDate)).toEqual(withDate);
  });
});
