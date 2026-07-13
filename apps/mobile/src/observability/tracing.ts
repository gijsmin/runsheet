import * as Sentry from "@sentry/react-native";

type TraceAttributes = Readonly<{
  count?: number;
  operation?: string;
  phase?: string;
}>;

/** Wraps an operational phase in a low-cardinality Sentry span. */
export const traceOperation = <T>(
  name: string,
  operation: string,
  callback: () => T,
  attributes: TraceAttributes = {},
): T => Sentry.startSpan({ name, op: operation, attributes }, callback);

/** Adds only a collection count to the otherwise low-cardinality span. */
export const traceCountedOperation = <T extends { readonly length: number }>(
  name: string,
  operation: string,
  callback: () => T,
  attributes: TraceAttributes = {},
): T =>
  Sentry.startSpan({ name, op: operation, attributes }, (span) => {
    const result = callback();
    span.setAttribute("count", result.length);
    return result;
  });
