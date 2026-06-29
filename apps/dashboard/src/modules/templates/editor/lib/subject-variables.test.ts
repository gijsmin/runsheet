import { describe, expect, it } from "vitest";
import type { VariableScopeGroup } from "../registries/template-variable-catalog";
import {
  formatSubjectVariable,
  parseSubjectSegments,
} from "./subject-variables";

const catalog: VariableScopeGroup[] = [
  {
    scope: "event",
    scopeLabel: "Event",
    entries: [
      {
        id: "event.name",
        scope: "event",
        key: "name",
        availability: "real",
        label: "Event name",
      },
    ],
  },
];

describe("formatSubjectVariable", () => {
  it("wraps a scope.key in spaced braces (matching the resolver)", () => {
    expect(formatSubjectVariable("event", "name")).toBe("{{ event.name }}");
  });
});

describe("parseSubjectSegments", () => {
  it("splits text and a known variable into labelled segments", () => {
    expect(
      parseSubjectSegments("You're confirmed for {{ event.name }}", catalog),
    ).toEqual([
      { type: "text", text: "You're confirmed for " },
      { type: "variable", token: "{{ event.name }}", label: "Event name" },
    ]);
  });

  it("keeps an unknown token's body as the fallback label", () => {
    expect(parseSubjectSegments("{{ event.tagline }}", catalog)).toEqual([
      {
        type: "variable",
        token: "{{ event.tagline }}",
        label: "event.tagline",
      },
    ]);
  });

  it("returns a single text segment when there are no tokens", () => {
    expect(parseSubjectSegments("Plain subject", catalog)).toEqual([
      { type: "text", text: "Plain subject" },
    ]);
  });

  it("returns nothing for an empty subject", () => {
    expect(parseSubjectSegments("", catalog)).toEqual([]);
  });

  it("handles a token at the start and trailing text", () => {
    expect(parseSubjectSegments("{{ event.name }} update", catalog)).toEqual([
      { type: "variable", token: "{{ event.name }}", label: "Event name" },
      { type: "text", text: " update" },
    ]);
  });
});
