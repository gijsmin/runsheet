import { describe, expect, it } from "vitest";
import { reviewNoteClearsOnTransition } from "./review-note";

describe("reviewNoteClearsOnTransition", () => {
  it("clears only when a row leaves the declined state", () => {
    expect(reviewNoteClearsOnTransition("declined", "pending")).toBe(true);
    expect(reviewNoteClearsOnTransition("declined", "approved")).toBe(true);
    expect(reviewNoteClearsOnTransition("declined", "declined")).toBe(false);
    expect(reviewNoteClearsOnTransition("pending", "declined")).toBe(false);
    expect(reviewNoteClearsOnTransition("approved", "revoked")).toBe(false);
    expect(reviewNoteClearsOnTransition("revoked", "pending")).toBe(false);
  });
});
