import { describe, expect, it } from "vitest";
import {
  isSensitiveSpanAttribute,
  SensitiveSpanAttributeScrubber,
} from "./span-scrubber";

describe("isSensitiveSpanAttribute", () => {
  it("flags the raw query + variables and allows safe keys", () => {
    expect(isSensitiveSpanAttribute("graphql.document")).toBe(true);
    expect(isSensitiveSpanAttribute("graphql.source")).toBe(true);
    expect(isSensitiveSpanAttribute("graphql.variables.email")).toBe(true);
    expect(isSensitiveSpanAttribute("graphql.operation.name")).toBe(false);
    expect(isSensitiveSpanAttribute("graphql.operation.type")).toBe(false);
    expect(isSensitiveSpanAttribute("db.statement")).toBe(false);
    expect(isSensitiveSpanAttribute("http.route")).toBe(false);
  });
});

describe("SensitiveSpanAttributeScrubber", () => {
  it("deletes sensitive attributes on end and keeps the rest", () => {
    const attributes: Record<string, unknown> = {
      "graphql.document": "query Me { me { id } }",
      "graphql.variables.password": "hunter2",
      "graphql.operation.name": "Me",
      "http.route": "/graphql",
    };
    // ReadableSpan is structurally satisfied by `{ attributes }` for onEnd.
    new SensitiveSpanAttributeScrubber().onEnd({ attributes } as never);
    expect(attributes).toEqual({
      "graphql.operation.name": "Me",
      "http.route": "/graphql",
    });
  });
});
