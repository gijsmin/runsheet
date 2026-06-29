import type { TemplateRenderModel } from "@runsheet/template-renderer";
import { useCallback, useState } from "react";
import { useClient } from "urql";
import { TemplatePreviewQuery } from "@/graphql/queries/template-preview";
import type { ResultOf } from "@/lib/graphql";

type PreviewPayload = NonNullable<
  ResultOf<typeof TemplatePreviewQuery>["templatePreview"]
>;
export type TemplatePreviewStatus = PreviewPayload["status"];

export type TemplatePreviewState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "ok"; model: TemplateRenderModel; subject: string | null }
  | { kind: "error"; status: TemplatePreviewStatus; message: string | null };

/**
 * Runs the internal `templatePreview` query for a (briefing) template + attendee
 * through the production render path. Maps the typed status to a UI state; the
 * caller renders the model on `ok` and a friendly message otherwise.
 */
export const useTemplatePreview = () => {
  const client = useClient();
  const [state, setState] = useState<TemplatePreviewState>({ kind: "idle" });

  const run = useCallback(
    async (templateId: string, attendeeId: string) => {
      setState({ kind: "loading" });
      try {
        const result = await client
          .query(
            TemplatePreviewQuery,
            { templateId, attendeeId },
            { requestPolicy: "network-only" },
          )
          .toPromise();
        const preview = result.data?.templatePreview;
        if (result.error || !preview) {
          setState({
            kind: "error",
            status: "UNAVAILABLE",
            message: result.error?.message ?? null,
          });
          return;
        }
        if (preview.status === "OK" && preview.model) {
          setState({
            kind: "ok",
            model: preview.model as TemplateRenderModel,
            subject: preview.subject ?? null,
          });
          return;
        }
        setState({
          kind: "error",
          status: preview.status,
          message: preview.message,
        });
      } catch (err) {
        setState({
          kind: "error",
          status: "UNAVAILABLE",
          message: err instanceof Error ? err.message : null,
        });
      }
    },
    [client],
  );

  const reset = useCallback(() => setState({ kind: "idle" }), []);

  return { state, run, reset };
};
