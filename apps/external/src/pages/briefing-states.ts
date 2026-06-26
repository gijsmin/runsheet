import type { ExternalStateVariant } from "@/components/external-state-page";

/**
 * The non-`ok` briefing outcome states that resolve to a generic external state
 * page (the `ok` and pending "loading" cases are handled directly by the page).
 */
export type BriefingErrorState = "no_template" | "unavailable" | "rate_limited";

/**
 * Maps a non-`ok` briefing outcome to the {@link ExternalStateVariant} shown on
 * the external state page. Intentionally lossy on the `unavailable` side — a bad
 * key, a gated attendee and a missing event all collapse to the same variant
 * (no enumeration signal). `no_template` surfaces as the friendlier
 * "not published" state; 429 maps to `rate_limited`.
 */
export const briefingErrorVariant = (
  state: BriefingErrorState,
): ExternalStateVariant => {
  switch (state) {
    case "no_template":
      return "not_published";
    case "rate_limited":
      return "rate_limited";
    default:
      return "unavailable";
  }
};
