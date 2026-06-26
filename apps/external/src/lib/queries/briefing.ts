import { queryOptions } from "@tanstack/react-query";
import type { TemplateRenderModel } from "@/components/template-renderer";
import { postJson } from "@/lib/api/client";
import { ApiError } from "@/lib/api/types";

/** Wire shape of `POST /external/briefing/resolve` (HTTP 200). */
export type BriefingResolveResponse =
  | { state: "ok"; model: TemplateRenderModel }
  | { state: "no_template" }
  | { state: "unavailable" };

/**
 * A resolved briefing outcome: the wire states plus `rate_limited` (HTTP 429 is
 * thrown as an {@link ApiError} and mapped here).
 */
export type BriefingOutcome =
  | BriefingResolveResponse
  | { state: "rate_limited" };

const RESOLVE_PATH = "/external/briefing/resolve";

/**
 * Resolves a briefing for an access key. The key travels ONLY in the POST body
 * (never the URL). Maps transport + status to a terminal {@link BriefingOutcome}:
 * 429 → `rate_limited`; a bad/unknown key, gated attendee, network, or parse
 * failure all collapse to `unavailable` (generic — no enumeration signal). Never
 * throws, so the query branches on `data.state` alone.
 */
export const resolveBriefing = async (
  key: string,
  options: { fetchImpl?: typeof fetch; signal?: AbortSignal } = {},
): Promise<BriefingOutcome> => {
  try {
    const body = await postJson<BriefingResolveResponse, { key: string }>(
      RESOLVE_PATH,
      { key },
      options,
    );
    // Trust-boundary guard: a malformed 200 (state "ok" without a usable model)
    // falls through to the generic `unavailable` rather than rendering undefined.
    if (body.state === "ok" && body.model && typeof body.model === "object") {
      return { state: "ok", model: body.model };
    }
    if (body.state === "no_template") return { state: "no_template" };
    return { state: "unavailable" };
  } catch (error) {
    return error instanceof ApiError && error.kind === "rate_limited"
      ? { state: "rate_limited" }
      : { state: "unavailable" };
  }
};

/**
 * Query options for resolving a briefing. The query key is the generic
 * `["briefing", "resolve"]` — the raw access key is NEVER part of the key (leak
 * control); it flows to the query function through this closure. Safe because the
 * app resolves a single key per session (a second key only arrives via a full
 * reload, which resets the client). `enabled` guards the no-key (`null`) case.
 */
export const briefingQueryOptions = (key: string | null) =>
  queryOptions({
    queryKey: ["briefing", "resolve"] as const,
    queryFn: ({ signal }) => {
      // `enabled` below prevents this running with a null key; the guard keeps
      // the type honest without a cast.
      if (key === null) throw new Error("briefing query ran without a key");
      return resolveBriefing(key, { signal });
    },
    enabled: Boolean(key),
    retry: false,
    staleTime: 0,
  });
