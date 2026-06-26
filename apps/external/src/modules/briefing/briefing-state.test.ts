import type { BriefingModel } from "@/components/briefing-renderer";
import { describe, expect, it } from "vitest";
import {
  briefingReducer,
  initialBriefingState,
  resultToState,
  SCRUBBED_BRIEFING_PATH,
} from "./briefing-state";

const model: BriefingModel = {
  type: "doc",
  style: {
    pageBackground: "#FFFFFF",
    contentBackground: "#FFFFFF",
    accentColor: "#000000",
    textColor: "#000000",
    mutedTextColor: "#666666",
    borderColor: "#EEEEEE",
    contentWidth: 720,
    cardRadius: 12,
  },
  content: [],
};

describe("SCRUBBED_BRIEFING_PATH", () => {
  it("is the key-free path the URL is scrubbed to", () => {
    expect(SCRUBBED_BRIEFING_PATH).toBe("/b");
    // never carries a 24-char access key
    expect(SCRUBBED_BRIEFING_PATH).not.toMatch(/[A-Za-z0-9]{24}/);
  });
});

describe("resultToState", () => {
  it("maps each resolve kind to its terminal state", () => {
    expect(resultToState({ kind: "ok", model })).toEqual({
      status: "ok",
      model,
    });
    expect(resultToState({ kind: "no_template" })).toEqual({
      status: "no_template",
    });
    expect(resultToState({ kind: "rate_limited" })).toEqual({
      status: "rate_limited",
    });
    expect(resultToState({ kind: "unavailable" })).toEqual({
      status: "unavailable",
    });
  });
});

describe("briefingReducer", () => {
  it("starts loading, then transitions on a resolved action", () => {
    expect(initialBriefingState).toEqual({ status: "loading" });

    expect(
      briefingReducer(initialBriefingState, {
        type: "resolved",
        result: { kind: "ok", model },
      }),
    ).toEqual({ status: "ok", model });

    expect(
      briefingReducer(initialBriefingState, {
        type: "resolved",
        result: { kind: "rate_limited" },
      }),
    ).toEqual({ status: "rate_limited" });
  });
});
