import { describe, expect, it } from "vitest";
import {
  type CheckoutPollerState,
  checkoutPollerInitial,
  checkoutPollerReducer,
  MAX_ATTEMPTS,
  POLL_INTERVAL_MS,
} from "@/modules/workspaces/billing/lib/checkout-return-poller";

const initial = (
  override: Partial<CheckoutPollerState> = {},
): CheckoutPollerState => ({
  ...checkoutPollerInitial(),
  ...override,
});

describe("checkout-return poller constants", () => {
  it("polls every 2s for 30 attempts (60 seconds total)", () => {
    expect(POLL_INTERVAL_MS).toBe(2000);
    expect(MAX_ATTEMPTS).toBe(30);
    expect(POLL_INTERVAL_MS * MAX_ATTEMPTS).toBe(60_000);
  });
});

describe("checkoutPollerReducer", () => {
  it("initial state is polling with zero attempts", () => {
    expect(checkoutPollerInitial()).toEqual({
      status: "polling",
      attempts: 0,
    });
  });

  it("starts polling when status is currently FREE", () => {
    const next = checkoutPollerReducer(initial(), {
      type: "observe",
      subscriptionStatus: "FREE",
    });
    expect(next).toEqual({ status: "polling", attempts: 1 });
  });

  it("transitions to done when the subscription becomes ACTIVE", () => {
    const next = checkoutPollerReducer(initial({ attempts: 5 }), {
      type: "observe",
      subscriptionStatus: "ACTIVE",
    });
    expect(next).toEqual({ status: "done", attempts: 5 });
  });

  it("transitions to done when status flips to any non-FREE value, preserving the FREE-attempt count", () => {
    expect(
      checkoutPollerReducer(initial(), {
        type: "observe",
        subscriptionStatus: "PAST_DUE",
      }),
    ).toEqual({ status: "done", attempts: 0 });
    expect(
      checkoutPollerReducer(initial(), {
        type: "observe",
        subscriptionStatus: "TRIALING",
      }),
    ).toEqual({ status: "done", attempts: 0 });
  });

  it("transitions to timeout after MAX_ATTEMPTS observations stayed FREE", () => {
    let state = checkoutPollerInitial();
    for (let i = 0; i < MAX_ATTEMPTS; i += 1) {
      state = checkoutPollerReducer(state, {
        type: "observe",
        subscriptionStatus: "FREE",
      });
    }
    expect(state).toEqual({ status: "timeout", attempts: MAX_ATTEMPTS });
  });

  it("ignores further observations once timed out", () => {
    const timedOut: CheckoutPollerState = {
      status: "timeout",
      attempts: MAX_ATTEMPTS,
    };
    expect(
      checkoutPollerReducer(timedOut, {
        type: "observe",
        subscriptionStatus: "FREE",
      }),
    ).toBe(timedOut);
  });

  it("ignores observations once done", () => {
    const done: CheckoutPollerState = { status: "done", attempts: 3 };
    expect(
      checkoutPollerReducer(done, {
        type: "observe",
        subscriptionStatus: "FREE",
      }),
    ).toBe(done);
  });

  it("manualRefresh restarts polling from attempt 0 after a timeout", () => {
    const timedOut: CheckoutPollerState = {
      status: "timeout",
      attempts: MAX_ATTEMPTS,
    };
    expect(checkoutPollerReducer(timedOut, { type: "manualRefresh" })).toEqual({
      status: "polling",
      attempts: 0,
    });
  });

  it("manualRefresh on a done state is a no-op (already resolved)", () => {
    const done: CheckoutPollerState = { status: "done", attempts: 5 };
    expect(checkoutPollerReducer(done, { type: "manualRefresh" })).toBe(done);
  });

  it("manualRefresh while polling restarts attempts at 0", () => {
    expect(
      checkoutPollerReducer(initial({ attempts: 10 }), {
        type: "manualRefresh",
      }),
    ).toEqual({ status: "polling", attempts: 0 });
  });
});
