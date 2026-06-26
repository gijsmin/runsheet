import { describe, expect, it } from "vitest";
import { briefingStateView } from "./briefing-states";

describe("briefingStateView", () => {
  it("maps loading to its title", () => {
    expect(briefingStateView("loading")).toEqual({
      title: "Loading your briefing…",
    });
  });

  it("maps each terminal state to its generic copy", () => {
    expect(briefingStateView("no_template").title).toBe(
      "Your briefing isn’t published yet",
    );
    expect(briefingStateView("rate_limited").title).toBe("Too many requests");
    expect(briefingStateView("unavailable").title).toBe(
      "This briefing isn’t available",
    );

    for (const state of [
      "no_template",
      "rate_limited",
      "unavailable",
    ] as const) {
      expect(briefingStateView(state).body).toBeTruthy();
    }
  });

  it("gives no enumeration signal for unavailable", () => {
    expect(briefingStateView("unavailable").body).not.toMatch(
      /invalid key|gated|declined|not found/i,
    );
  });
});
