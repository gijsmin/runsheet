import { apiBaseUrl } from "@/lib/env";
import { ApiError } from "./types";

type PostJsonOptions = {
  /** Injectable fetch (for tests); defaults to the global `fetch`. */
  fetchImpl?: typeof fetch;
  /** Abort signal, wired from the query lifecycle. */
  signal?: AbortSignal;
};

/**
 * POSTs `body` as JSON to `${VITE_API_URL}${path}` and parses the JSON response.
 * Non-credentialed (`credentials: "omit"` — no cookies), `Content-Type:
 * application/json`. Surface-agnostic: it does not know about briefings.
 *
 * Failures throw a typed {@link ApiError}: HTTP 429 → `rate_limited` (handled
 * distinctly), other non-2xx → `http` (+status), a thrown fetch (offline / DNS /
 * CORS) → `network`, and an unparseable body → `parse`. Callers own how each
 * kind maps to a local app state.
 */
export const postJson = async <TResponse, TBody = unknown>(
  path: string,
  body: TBody,
  { fetchImpl = fetch, signal }: PostJsonOptions = {},
): Promise<TResponse> => {
  let response: Response;
  try {
    response = await fetchImpl(`${apiBaseUrl}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      credentials: "omit",
      ...(signal ? { signal } : {}),
    });
  } catch {
    throw new ApiError("network");
  }

  if (response.status === 429) throw new ApiError("rate_limited", 429);
  if (!response.ok) throw new ApiError("http", response.status);

  try {
    return (await response.json()) as TResponse;
  } catch {
    throw new ApiError("parse");
  }
};
