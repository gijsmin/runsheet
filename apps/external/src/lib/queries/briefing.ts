import { queryOptions } from "@tanstack/react-query";
import type { TemplateRenderModel } from "@/components/template-renderer";
import { postJson } from "@/lib/api/client";
import { ApiError } from "@/lib/api/types";

export type BriefingResolveResponse =
  | { state: "ok"; model: TemplateRenderModel }
  | { state: "no_template" }
  | { state: "unavailable" };

export type BriefingOutcome =
  | BriefingResolveResponse
  | { state: "rate_limited" };

const RESOLVE_PATH = "/external/briefing/resolve";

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

export const briefingQueryOptions = (key: string | null) =>
  queryOptions({
    queryKey: ["briefing", "resolve"] as const,
    queryFn: ({ signal }) => {
      if (key === null) throw new Error("briefing query ran without a key");
      return resolveBriefing(key, { signal });
    },
    enabled: Boolean(key),
    retry: false,
    staleTime: 0,
  });
