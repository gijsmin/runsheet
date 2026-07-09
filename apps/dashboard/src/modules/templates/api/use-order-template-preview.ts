import type { TemplateRenderModel } from "@runsheet/template-renderer";
import { useCallback, useState } from "react";
import { useClient, useQuery } from "urql";
import {
  OrdersForPickerQuery,
  OrderTemplatePreviewQuery,
} from "@/graphql/queries/order-template-preview";
import type { ResultOf } from "@/lib/graphql";

type PreviewPayload = NonNullable<
  ResultOf<typeof OrderTemplatePreviewQuery>["orderTemplatePreview"]
>;
type OrderTemplatePreviewStatus = PreviewPayload["status"];

export type OrderTemplatePreviewState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "ok"; model: TemplateRenderModel }
  | {
      kind: "error";
      status: OrderTemplatePreviewStatus;
      message: string | null;
    };

/**
 * Runs the internal `orderTemplatePreview` query for an order_page template +
 * order through the shared order resolution (spec 0032 preview-as-order).
 */
export const useOrderTemplatePreview = () => {
  const client = useClient();
  const [state, setState] = useState<OrderTemplatePreviewState>({
    kind: "idle",
  });

  const run = useCallback(
    async (templateId: string, orderId: string) => {
      setState({ kind: "loading" });
      try {
        const result = await client
          .query(
            OrderTemplatePreviewQuery,
            { templateId, orderId },
            { requestPolicy: "network-only" },
          )
          .toPromise();
        const preview = result.data?.orderTemplatePreview;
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

/** Lean order rows for the preview picker; fetched only while `pause` is false. */
export const useOrdersForPicker = (args: {
  eventId: string;
  pause: boolean;
}) => {
  const [result] = useQuery({
    query: OrdersForPickerQuery,
    variables: { eventId: args.eventId },
    pause: args.pause,
  });
  return {
    rows: result.data?.orders ?? [],
    fetching: result.fetching,
  };
};
