import {
  type Span,
  type SpanAttributes,
  SpanKind,
  SpanStatusCode,
  trace,
} from "@opentelemetry/api";

const TRACER_NAME = "@runsheet/observability/jobs";

/** Runs a worker job inside an OpenTelemetry consumer span. */
export function withJobSpan<T>(
  name: string,
  attributes: SpanAttributes,
  fn: () => Promise<T>,
): Promise<T> {
  return trace
    .getTracer(TRACER_NAME)
    .startActiveSpan(name, { kind: SpanKind.CONSUMER, attributes }, (span) =>
      runWithSpan(span, fn),
    );
}

const runWithSpan = async <T>(span: Span, fn: () => Promise<T>): Promise<T> => {
  try {
    const value = await fn();
    span.end();
    return value;
  } catch (err) {
    recordSpanError(span, err);
    span.end();
    throw err;
  }
};

const recordSpanError = (span: Span, err: unknown): void => {
  span.recordException(err instanceof Error ? err : String(err));
  span.setStatus({
    code: SpanStatusCode.ERROR,
    message: err instanceof Error ? err.message : String(err),
  });
};
