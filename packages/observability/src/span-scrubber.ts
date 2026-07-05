import type { Context } from "@opentelemetry/api";
import type {
  ReadableSpan,
  Span,
  SpanProcessor,
} from "@opentelemetry/sdk-trace-base";

/** Attribute keys that must never leave the process: the raw GraphQL query document
 * and any variable values (instrumentation-graphql can still emit `graphql.document`
 * even with `allowValues: false`). */
export const isSensitiveSpanAttribute = (key: string): boolean =>
  key === "graphql.document" ||
  key === "graphql.source" ||
  key.startsWith("graphql.variables");

/**
 * Strips sensitive attributes (raw GraphQL query text + variables) from every span
 * before export. Placed FIRST in the processor chain so it mutates the shared span
 * object before the batch/export processor reads it — defence in depth on top of
 * instrumentation-graphql's `allowValues: false`.
 */
export class SensitiveSpanAttributeScrubber implements SpanProcessor {
  onStart(_span: Span, _context: Context): void {}

  onEnd(span: ReadableSpan): void {
    const attributes = span.attributes as Record<string, unknown>;
    for (const key of Object.keys(attributes)) {
      if (isSensitiveSpanAttribute(key)) delete attributes[key];
    }
  }

  shutdown(): Promise<void> {
    return Promise.resolve();
  }

  forceFlush(): Promise<void> {
    return Promise.resolve();
  }
}
