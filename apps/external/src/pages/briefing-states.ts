import type { ExternalStateVariant } from "@/components/external-state-page";

export type BriefingErrorState = "no_template" | "unavailable" | "rate_limited";

export const briefingErrorVariant = (
  state: BriefingErrorState,
): ExternalStateVariant => (state === "no_template" ? "not_published" : state);
