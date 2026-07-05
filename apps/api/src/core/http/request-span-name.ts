import { trace } from "@opentelemetry/api";
import type { FastifyRequest } from "fastify";

// A per-request detail (e.g. the resolved GraphQL operation) to fold into the span
// name, so traces read "POST /graphql mutation Login" instead of a bare "POST".
const details = new WeakMap<FastifyRequest, string>();

/** Record a detail to append to this request's span name (called from the GraphQL layer). */
export const setRequestSpanDetail = (
  request: FastifyRequest,
  detail: string,
): void => {
  details.set(request, detail);
};

/**
 * Rename the active server span to `<method> <route>[ <detail>]`. instrumentation-http
 * names incoming spans by method only (it can't see Fastify's route), so without this
 * every span is a bare "GET"/"POST" and traces (and Grafana/Tempo's operations view)
 * are unreadable. Called from the onResponse hook, where the route is known.
 */
export const nameRequestSpan = (
  request: FastifyRequest,
  method: string,
  route: string,
): void => {
  const detail = details.get(request);
  trace
    .getActiveSpan()
    ?.updateName(
      detail ? `${method} ${route} ${detail}` : `${method} ${route}`,
    );
};
