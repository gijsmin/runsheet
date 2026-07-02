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
): Promise<T>;
export function withJobSpan<T>(
  name: string,
  attributes: SpanAttributes,
  fn: () => T,
): T;
export function withJobSpan<T>(
  name: string,
  attributes: SpanAttributes,
  fn: () => T | Promise<T>,
): T | Promise<T> {
  return trace
    .getTracer(TRACER_NAME)
    .startActiveSpan(name, { kind: SpanKind.CONSUMER, attributes }, (span) =>
      runWithSpan(span, fn),
    );
}

const runWithSpan = <T>(
  span: Span,
  fn: () => T | Promise<T>,
): T | Promise<T> => {
  try {
    const result = fn();
    if (isPromiseLike<T>(result)) {
      return result.then(
        (value) => {
          span.end();
          return value;
        },
        (err: unknown) => {
          recordSpanError(span, err);
          span.end();
          throw err;
        },
      );
    }
    span.end();
    return result;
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

const isPromiseLike = <T>(value: T | Promise<T>): value is Promise<T> =>
  typeof (value as { then?: unknown }).then === "function";
