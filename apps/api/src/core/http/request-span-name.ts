import { trace } from "@opentelemetry/api";
import type { FastifyRequest } from "fastify";

/** The GraphQL operation resolved for a request, carried from the GraphQL layer to
 * the response hook so both the span name and the request log can use it. */
export type GraphqlOperation = {
  operationType: string;
  operationName: string;
};

const operations = new WeakMap<FastifyRequest, GraphqlOperation>();

/** Record the resolved GraphQL operation for this request (called from the GraphQL layer). */
export const setGraphqlOperation = (
  request: FastifyRequest,
  operation: GraphqlOperation,
): void => {
  operations.set(request, operation);
};

/** The GraphQL operation resolved for this request, if any (for the response log). */
export const getGraphqlOperation = (
  request: FastifyRequest,
): GraphqlOperation | undefined => operations.get(request);

/**
 * Name the active server span for readability and set safe route/operation attributes.
 *
 * - `/graphql` with a known operation → `GraphQL <type> <name>` (e.g. "GraphQL query
 *   GetCurrentUser"), so Tempo's trace list reads as the operation, not a bare POST.
 * - any other route → `<method> <route>`.
 *
 * instrumentation-http names incoming spans by method only (it can't see Fastify's
 * route), so without this every span is a bare "GET"/"POST" and traces are unreadable.
 * Called from the onResponse hook, where the route (and, for GraphQL, the operation)
 * are known. Never emits raw query text or variables.
 */
export const nameRequestSpan = (
  request: FastifyRequest,
  method: string,
  route: string,
): void => {
  const span = trace.getActiveSpan();
  if (!span) return;
  const operation = operations.get(request);
  if (route === "/graphql" && operation) {
    span.updateName(
      `GraphQL ${operation.operationType} ${operation.operationName}`,
    );
    span.setAttribute("graphql.operation.name", operation.operationName);
    span.setAttribute("graphql.operation.type", operation.operationType);
    span.setAttribute("http.route", route);
    span.setAttribute("http.request.method", method);
    return;
  }
  span.updateName(`${method} ${route}`);
};
