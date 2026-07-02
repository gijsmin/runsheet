import { apiBaseUrl } from "@/lib/env";
import { ApiError } from "./types";

type PostJsonOptions = {
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
};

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
      // Conditional spread (not `signal,`): RequestInit.signal is AbortSignal|null,
      // and exactOptionalPropertyTypes rejects assigning `undefined` to it.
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
