import {
  type Span,
  type SpanAttributes,
  SpanKind,
  SpanStatusCode,
  trace,
} from "@opentelemetry/api";

const SPAN_KINDS = {
  internal: SpanKind.INTERNAL,
  server: SpanKind.SERVER,
  client: SpanKind.CLIENT,
  producer: SpanKind.PRODUCER,
  consumer: SpanKind.CONSUMER,
} as const;

export type SpanKindName = keyof typeof SPAN_KINDS;

export type WithSpanOptions = {
  kind?: SpanKindName;
  attributes?: SpanAttributes;
  tracer?: string;
};

/**
 * Runs `fn` inside an active span, ending it and recording exceptions on throw.
 * A string `kind` keeps callers off a direct `@opentelemetry/api` dependency.
 * Set only safe, low-cardinality attributes — never payloads, PII, or secrets.
 */
export function withSpan<T>(
  name: string,
  options: WithSpanOptions,
  fn: (span: Span) => Promise<T>,
): Promise<T> {
  return trace
    .getTracer(options.tracer ?? "@runsheet/observability")
    .startActiveSpan(
      name,
      {
        kind: SPAN_KINDS[options.kind ?? "internal"],
        ...(options.attributes ? { attributes: options.attributes } : {}),
      },
      async (span) => {
        try {
          const value = await fn(span);
          span.end();
          return value;
        } catch (err) {
          span.recordException(err instanceof Error ? err : String(err));
          span.setStatus({
            code: SpanStatusCode.ERROR,
            message: err instanceof Error ? err.message : String(err),
          });
          span.end();
          throw err;
        }
      },
    );
}
