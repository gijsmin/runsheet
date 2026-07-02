import { trace } from "@opentelemetry/api";

export type TraceLogCorrelation = {
  trace_id?: string;
  span_id?: string;
};

/** Returns Pino mixin fields for the active OpenTelemetry span, if any. */
export const getTraceLogCorrelation = (): TraceLogCorrelation => {
  const spanContext = trace.getActiveSpan()?.spanContext();
  if (!spanContext || !trace.isSpanContextValid(spanContext)) return {};

  return {
    trace_id: spanContext.traceId,
    span_id: spanContext.spanId,
  };
};
