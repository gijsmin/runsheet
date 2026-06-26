import type { BriefingModel } from "@/components/briefing-renderer";
import { apiBaseUrl } from "@/lib/env";

/** The public resolve endpoint (task 03). Body carries the key; the URL never does. */
export const BRIEFING_RESOLVE_PATH = "/external/briefing/resolve";

export type ResolveBriefingResult =
  | { kind: "ok"; model: BriefingModel }
  | { kind: "no_template" }
  | { kind: "unavailable" }
  | { kind: "rate_limited" };

export type ResolveRequest = { url: string; init: RequestInit };

/**
 * Builds the resolve request. The access key travels ONLY in the JSON body —
 * never in the URL path or query string (leak control, mirrors spec 0033). The
 * request is non-credentialed: no cookies are attached.
 */
export const buildResolveRequest = (
  baseUrl: string,
  accessKey: string,
  signal?: AbortSignal,
): ResolveRequest => ({
  url: `${baseUrl}${BRIEFING_RESOLVE_PATH}`,
  init: {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ key: accessKey }),
    credentials: "omit",
    ...(signal ? { signal } : {}),
  },
});

/** Narrows the resolve response body to a UI result; anything off → unavailable. */
export const parseResolveBody = (body: unknown): ResolveBriefingResult => {
  if (body && typeof body === "object" && "state" in body) {
    const parsed = body as { state?: unknown; model?: unknown };
    if (
      parsed.state === "ok" &&
      parsed.model &&
      typeof parsed.model === "object"
    ) {
      return { kind: "ok", model: parsed.model as BriefingModel };
    }
    if (parsed.state === "no_template") return { kind: "no_template" };
  }
  return { kind: "unavailable" };
};

/**
 * Resolves a briefing for an access key. Maps transport + status to a UI-facing
 * result: 429 → rate_limited; non-2xx / network / parse failure → unavailable
 * (generic — no enumeration signal). The key is sent only in the request body.
 */
export const resolveBriefing = async (
  accessKey: string,
  options: {
    baseUrl?: string;
    signal?: AbortSignal;
    fetchImpl?: typeof fetch;
  } = {},
): Promise<ResolveBriefingResult> => {
  const { baseUrl = apiBaseUrl, signal, fetchImpl = fetch } = options;
  const { url, init } = buildResolveRequest(baseUrl, accessKey, signal);

  let response: Response;
  try {
    response = await fetchImpl(url, init);
  } catch {
    return { kind: "unavailable" };
  }

  if (response.status === 429) return { kind: "rate_limited" };
  if (!response.ok) return { kind: "unavailable" };

  try {
    return parseResolveBody(await response.json());
  } catch {
    return { kind: "unavailable" };
  }
};
