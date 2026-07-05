import { histogram, logger } from "@runsheet/observability";
import { type DocumentNode, Kind } from "graphql";
import type { Plugin } from "graphql-yoga";
import { setGraphqlOperation } from "@/core/http/request-span-name";
import type { GraphQLContext } from "../context";

// Low-cardinality GraphQL timing: operation_type is bounded (query/mutation/
// subscription); operation_name is bounded by the persisted-operation allowlist in
// production. Never labelled by workspace/event/attendee. Drives the per-operation
// panels on the API GraphQL dashboard.
const graphqlOperationDuration = histogram<{
  operation_type: string;
  operation_name: string;
  ok: string;
}>("runsheet.graphql.operation.duration", {
  unit: "ms",
  description: "GraphQL operation execution time.",
});

const getOperationType = (
  document: DocumentNode,
  operationName: string | null | undefined,
): string => {
  for (const def of document.definitions) {
    if (def.kind !== Kind.OPERATION_DEFINITION) continue;
    if (!operationName || def.name?.value === operationName) {
      return def.operation;
    }
  }
  return "query";
};

export const operationLoggerPlugin: Plugin<GraphQLContext> = {
  onExecute({ args }) {
    const operationName = args.operationName ?? "anonymous";
    const operationType = getOperationType(args.document, args.operationName);
    // Carry the operation to the response hook so the trace root span becomes
    // "GraphQL <type> <name>" and the one http.request log line shows the operation.
    const context = args.contextValue as GraphQLContext | undefined;
    if (context?.request) {
      setGraphqlOperation(context.request, { operationType, operationName });
    }
    const start = performance.now();
    logger.debug({
      event: "graphql.request_started",
      operationName,
      operationType,
      msg: `${operationType} ${operationName} · started`,
    });
    return {
      onExecuteDone({ result }) {
        const durationMs =
          Math.round((performance.now() - start) * 1000) / 1000;
        const hasErrors =
          typeof result === "object" &&
          result !== null &&
          "errors" in result &&
          Array.isArray((result as { errors?: unknown[] }).errors) &&
          (result as { errors: unknown[] }).errors.length > 0;
        graphqlOperationDuration.record(durationMs, {
          operation_type: operationType,
          operation_name: operationName,
          ok: hasErrors ? "false" : "true",
        });
        // Safe fields only. The canonical per-request line is `event=http.request`
        // (enriched with operationName/operationType in the response hook). This
        // stays at debug for deep inspection and NEVER logs variables or query text.
        logger.debug({
          event: "graphql.request_completed",
          operationName,
          operationType,
          durationMs,
          ok: !hasErrors,
          hasErrors,
          msg: `${operationType} ${operationName} · ${durationMs}ms${
            hasErrors ? " · errors" : ""
          }`,
        });
      },
    };
  },
};
