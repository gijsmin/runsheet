import { type Span, trace } from "@opentelemetry/api";
import type { FastifyRequest } from "fastify";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getGraphqlOperation,
  nameRequestSpan,
  setGraphqlOperation,
} from "./request-span-name";

const fakeRequest = (): FastifyRequest => ({}) as FastifyRequest;

/** Minimal span capturing the two methods nameRequestSpan uses. */
const fakeSpan = () => {
  const attributes: Record<string, unknown> = {};
  let name = "";
  const span = {
    updateName(next: string) {
      name = next;
    },
    setAttribute(key: string, value: unknown) {
      attributes[key] = value;
    },
  } as unknown as Span;
  return {
    span,
    attributes,
    get name() {
      return name;
    },
  };
};

describe("request-span-name", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("names a /graphql span 'GraphQL <type> <name>' with safe attributes", () => {
    const captured = fakeSpan();
    vi.spyOn(trace, "getActiveSpan").mockReturnValue(captured.span);
    const request = fakeRequest();
    setGraphqlOperation(request, {
      operationType: "query",
      operationName: "GetCurrentUser",
    });
    nameRequestSpan(request, "POST", "/graphql");
    expect(captured.name).toBe("GraphQL query GetCurrentUser");
    expect(captured.attributes["graphql.operation.name"]).toBe(
      "GetCurrentUser",
    );
    expect(captured.attributes["graphql.operation.type"]).toBe("query");
    expect(captured.attributes["http.route"]).toBe("/graphql");
    expect(captured.attributes["http.request.method"]).toBe("POST");
  });

  it("names non-GraphQL routes '<method> <route>'", () => {
    const captured = fakeSpan();
    vi.spyOn(trace, "getActiveSpan").mockReturnValue(captured.span);
    nameRequestSpan(fakeRequest(), "GET", "/webhooks/stripe");
    expect(captured.name).toBe("GET /webhooks/stripe");
  });

  it("falls back to '<method> <route>' for /graphql without an operation", () => {
    const captured = fakeSpan();
    vi.spyOn(trace, "getActiveSpan").mockReturnValue(captured.span);
    nameRequestSpan(fakeRequest(), "POST", "/graphql");
    expect(captured.name).toBe("POST /graphql");
  });

  it("does nothing when there is no active span", () => {
    vi.spyOn(trace, "getActiveSpan").mockReturnValue(undefined);
    expect(() =>
      nameRequestSpan(fakeRequest(), "POST", "/graphql"),
    ).not.toThrow();
  });

  it("roundtrips the stored operation", () => {
    const request = fakeRequest();
    setGraphqlOperation(request, {
      operationType: "mutation",
      operationName: "UpdateAttendee",
    });
    expect(getGraphqlOperation(request)).toEqual({
      operationType: "mutation",
      operationName: "UpdateAttendee",
    });
  });
});
