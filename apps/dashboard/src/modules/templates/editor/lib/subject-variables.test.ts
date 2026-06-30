import { describe, expect, it } from "vitest";
import type { VariableScopeGroup } from "../registries/template-variable-catalog";
import {
  editorDocToSubject,
  formatSubjectVariable,
  parseSubjectSegments,
  subjectToEditorDoc,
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

describe("subjectToEditorDoc", () => {
  it("builds a single paragraph of text + variable atoms", () => {
    expect(subjectToEditorDoc("Hi {{ event.name }}!")).toEqual({
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Hi " },
            { type: "variable", attrs: { scope: "event", key: "name" } },
            { type: "text", text: "!" },
          ],
        },
      ],
    });
  });

  it("parses a custom-field token into its composite scope", () => {
    expect(subjectToEditorDoc("{{ attendee.customField.dietary }}")).toEqual({
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            {
              type: "variable",
              attrs: { scope: "attendee.customField", key: "dietary" },
            },
          ],
        },
      ],
    });
  });

  it("keeps a malformed token verbatim as a single text run", () => {
    expect(subjectToEditorDoc("a {{ bogus }} b")).toEqual({
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "a {{ bogus }} b" }],
        },
      ],
    });
  });

  it("produces an empty paragraph (no content) for a blank subject", () => {
    expect(subjectToEditorDoc("")).toEqual({
      type: "doc",
      content: [{ type: "paragraph" }],
    });
  });
});

describe("editorDocToSubject", () => {
  it("serializes variable atoms back to spaced tokens", () => {
    expect(
      editorDocToSubject({
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [
              { type: "variable", attrs: { scope: "event", key: "name" } },
              { type: "text", text: " update" },
            ],
          },
        ],
      }),
    ).toBe("{{ event.name }} update");
  });

  it("returns an empty string for an empty paragraph", () => {
    expect(
      editorDocToSubject({ type: "doc", content: [{ type: "paragraph" }] }),
    ).toBe("");
  });

  it("round-trips a string through the editor doc and back", () => {
    const subject = "You're confirmed for {{ event.name }} on {{ event.date }}";
    expect(editorDocToSubject(subjectToEditorDoc(subject))).toBe(subject);
  });
});
