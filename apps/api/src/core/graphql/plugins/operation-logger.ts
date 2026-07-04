import { logger, redactDeep } from "@runsheet/observability";
import { type DocumentNode, Kind } from "graphql";
import type { Plugin } from "graphql-yoga";
import { setRequestSpanDetail } from "@/core/http/request-span-name";
import type { GraphQLContext } from "../context";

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
    // Fold the operation into the HTTP span name → "POST /graphql mutation Login".
    const context = args.contextValue as GraphQLContext | undefined;
    if (context?.request) {
      setRequestSpanDetail(
        context.request,
        `${operationType} ${operationName}`,
      );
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
        logger.info({
          event: "graphql.request_completed",
          operationName,
          operationType,
          durationMs,
          ok: !hasErrors,
          hasErrors,
          // Deep-redacted so nested secrets (login password, tokens) never hit the log.
          variables: redactDeep(args.variableValues ?? {}),
          msg: `${operationType} ${operationName} · ${durationMs}ms${
            hasErrors ? " · errors" : ""
          }`,
        });
      },
    };
  },
};
