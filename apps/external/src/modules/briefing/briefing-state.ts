import type { BriefingModel } from "@/components/briefing-renderer";
import type { ResolveBriefingResult } from "./briefing-api";

/**
 * The key-free path the access key is scrubbed to (`history.replaceState`)
 * before the first network response — OQ-C "clean URL". The lower-log-risk
 * fragment variant would scrub to `/b#<accessKey>` instead (task 01); this app
 * uses the clean URL and holds the key only in memory.
 */
export const SCRUBBED_BRIEFING_PATH = "/b";

export type BriefingState =
  | { status: "loading" }
  | { status: "ok"; model: BriefingModel }
  | { status: "unavailable" }
  | { status: "no_template" }
  | { status: "rate_limited" };

export const initialBriefingState: BriefingState = { status: "loading" };

export type BriefingAction = {
  type: "resolved";
  result: ResolveBriefingResult;
};

/** Maps a resolve result to the terminal UI state. */
export const resultToState = (result: ResolveBriefingResult): BriefingState => {
  switch (result.kind) {
    case "ok":
      return { status: "ok", model: result.model };
    case "no_template":
      return { status: "no_template" };
    case "rate_limited":
      return { status: "rate_limited" };
    default:
      return { status: "unavailable" };
  }
};

export const briefingReducer = (
  state: BriefingState,
  action: BriefingAction,
): BriefingState =>
  action.type === "resolved" ? resultToState(action.result) : state;
