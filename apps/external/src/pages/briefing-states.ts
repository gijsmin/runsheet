/**
 * Maps a non-`ok` briefing outcome (plus the pending "loading" pseudo-state) to
 * the copy shown on the generic external state page. All copy is intentionally
 * generic — "unavailable" gives no enumeration signal (a bad key, a gated
 * attendee, and a missing event all read the same).
 */

export type BriefingViewState =
  | "loading"
  | "no_template"
  | "unavailable"
  | "rate_limited";

export type BriefingStateView = {
  title: string;
  body?: string;
  loading?: boolean;
};

export const briefingStateView = (
  state: BriefingViewState,
): BriefingStateView => {
  switch (state) {
    case "loading":
      return { title: "Loading your briefing…", loading: true };
    case "no_template":
      return {
        title: "Your briefing isn’t published yet",
        body: "It hasn’t been shared yet — please check back later.",
      };
    case "rate_limited":
      return {
        title: "Too many requests",
        body: "Please wait a moment, then refresh to try again.",
      };
    default:
      return {
        title: "This briefing isn’t available",
        body: "The link may be invalid or no longer active. Check the link you were sent.",
      };
  }
};
