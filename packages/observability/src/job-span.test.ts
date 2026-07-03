import {
  type Span,
  SpanKind,
  SpanStatusCode,
  type Tracer,
  trace,
} from "@opentelemetry/api";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OBSERVABILITY_ATTRIBUTES } from "./attributes";
import { withJobSpan } from "./job-span";

describe("withJobSpan", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("ends spans on success", async () => {
    const { span, startActiveSpan } = installTracer();

    const result = await withJobSpan(
      "email.send",
      { [OBSERVABILITY_ATTRIBUTES.jobId]: "job-1" },
      async () => "sent",
    );

    expect(result).toBe("sent");
    expect(startActiveSpan).toHaveBeenCalledWith(
      "email.send",
      {
        kind: SpanKind.CONSUMER,
        attributes: { [OBSERVABILITY_ATTRIBUTES.jobId]: "job-1" },
      },
      expect.any(Function),
    );
    expect(span.end).toHaveBeenCalledTimes(1);
    expect(span.recordException).not.toHaveBeenCalled();
  });

  it("records exceptions and rethrows", async () => {
    const { span } = installTracer();
    const err = new Error("boom");

    await expect(
      withJobSpan(
        "billing.reconcile",
        { [OBSERVABILITY_ATTRIBUTES.jobId]: "job-2" },
        async () => {
          throw err;
        },
      ),
    ).rejects.toThrow(err);

    expect(span.recordException).toHaveBeenCalledWith(err);
    expect(span.setStatus).toHaveBeenCalledWith({
      code: SpanStatusCode.ERROR,
      message: "boom",
    });
    expect(span.end).toHaveBeenCalledTimes(1);
  });
});

const installTracer = () => {
  const span = createSpan();
  const startActiveSpan = vi.fn(
    (_name: string, _options: unknown, fn: (span: Span) => unknown): unknown =>
      fn(span),
  );
  const tracer = {
    startSpan: vi.fn(() => span),
    startActiveSpan,
  } as unknown as Tracer;

  vi.spyOn(trace, "getTracer").mockReturnValue(tracer);

  return { span, startActiveSpan };
};

const createSpan = (): Span => {
  const span = {
    spanContext: vi.fn(() => ({
      traceId: "1234567890abcdef1234567890abcdef",
      spanId: "1234567890abcdef",
      traceFlags: 1,
    })),
    setAttribute: vi.fn(() => span),
    setAttributes: vi.fn(() => span),
    addEvent: vi.fn(() => span),
    addLink: vi.fn(() => span),
    addLinks: vi.fn(() => span),
    setStatus: vi.fn(() => span),
    updateName: vi.fn(() => span),
    end: vi.fn(),
    isRecording: vi.fn(() => true),
    recordException: vi.fn(),
  } as unknown as Span;

  return span;
};
