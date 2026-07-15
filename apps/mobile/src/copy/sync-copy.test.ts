import { describe, expect, it } from "vitest";
import {
  DELIVERY_COPY,
  savedDataShortStatus,
  savedDataSummary,
} from "./sync-copy";

describe("savedDataSummary", () => {
  it("says nothing about a healthy queue, not a zero-count tally", () => {
    expect(
      savedDataSummary({ pending: 0, needsAttention: 0, connected: true }),
    ).toBe("Up to date");
    // Delivery in flight on a live connection is a sub-second background job.
    expect(
      savedDataSummary({ pending: 3, needsAttention: 0, connected: true }),
    ).toBe("Up to date");
  });

  it("counts blocked updates only while blocked", () => {
    expect(
      savedDataSummary({ pending: 1, needsAttention: 0, connected: false }),
    ).toBe("1 update will be sent when connected");
    expect(
      savedDataSummary({ pending: 3, needsAttention: 0, connected: false }),
    ).toBe("3 updates will be sent when connected");
  });

  it("reports failures whatever the connection is doing", () => {
    expect(
      savedDataSummary({ pending: 0, needsAttention: 1, connected: true }),
    ).toBe("1 update needs attention");
    expect(
      savedDataSummary({ pending: 0, needsAttention: 2, connected: true }),
    ).toBe("2 updates need attention");
  });

  it("combines both states in one line", () => {
    expect(
      savedDataSummary({ pending: 3, needsAttention: 1, connected: false }),
    ).toBe("3 updates waiting for connection · 1 needs attention");
    expect(
      savedDataSummary({ pending: 1, needsAttention: 2, connected: false }),
    ).toBe("1 update waiting for connection · 2 need attention");
  });
});

describe("savedDataShortStatus", () => {
  it("reports attention first, then offline pending, else up to date", () => {
    expect(
      savedDataShortStatus({ pending: 0, needsAttention: 2, connected: true }),
    ).toBe("Needs attention");
    expect(
      savedDataShortStatus({ pending: 3, needsAttention: 0, connected: false }),
    ).toBe("3 pending");
    // Connected pending is a sub-second background delivery — stays quiet.
    expect(
      savedDataShortStatus({ pending: 3, needsAttention: 0, connected: true }),
    ).toBe("Up to date");
  });
});

describe("DELIVERY_COPY", () => {
  it("keeps implementation vocabulary out of every user-facing string", () => {
    for (const copy of Object.values(DELIVERY_COPY)) {
      for (const text of [copy.label, copy.accessibilityLabel]) {
        expect(text).not.toMatch(
          /\b(outbox|queued|mutation|receipt|envelope|backoff|pending operation|waiting to save)\b/i,
        );
      }
    }
  });

  it("gives the colour-only glyph a spoken form", () => {
    expect(DELIVERY_COPY.offlinePending.accessibilityLabel).toBe(
      "Saved on this device. Will update when connected.",
    );
  });
});
