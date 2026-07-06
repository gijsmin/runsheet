import {
  createDefaultDocument,
  parseTemplateDocument,
} from "@runsheet/validation";
import { describe, expect, it } from "vitest";
import {
  resolveSubjectForSave,
  templateSupportsSubject,
  validateTemplateForSave,
} from "./template-save";

const paragraphDoc = parseTemplateDocument({
  type: "doc",
  version: 1,
  content: [{ type: "paragraph" }],
});

describe("templateSupportsSubject", () => {
  it("is true for email types and false for page/portal types", () => {
    expect(templateSupportsSubject("attendee_email")).toBe(true);
    expect(templateSupportsSubject("order_email")).toBe(true);
    expect(templateSupportsSubject("briefing_page")).toBe(false);
    expect(templateSupportsSubject("order_page")).toBe(false);
  });
});

describe("resolveSubjectForSave", () => {
  it("trims email subjects and nulls empties", () => {
    expect(resolveSubjectForSave("attendee_email", "  Hi  ")).toBe("Hi");
    expect(resolveSubjectForSave("attendee_email", "   ")).toBeNull();
  });

  it("nulls subject for non-email types", () => {
    expect(resolveSubjectForSave("briefing_page", "ignored")).toBeNull();
  });
});

describe("validateTemplateForSave", () => {
  it("rejects an email template without a subject", () => {
    const result = validateTemplateForSave({
      type: "attendee_email",
      rawSubject: "   ",
      content: createDefaultDocument("attendee_email"),
    });
    expect(result).toEqual({ ok: false, reason: "subject" });
  });

  it("accepts a valid email template and trims the subject", () => {
    const result = validateTemplateForSave({
      type: "attendee_email",
      rawSubject: "  Welcome  ",
      content: createDefaultDocument("attendee_email"),
    });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.subject).toBe("Welcome");
  });

  it("rejects content missing an enforced required block", () => {
    const result = validateTemplateForSave({
      type: "briefing_page",
      rawSubject: "",
      content: paragraphDoc,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("content");
  });

  it("accepts a valid briefing and stores a null subject", () => {
    const result = validateTemplateForSave({
      type: "briefing_page",
      rawSubject: "ignored",
      content: createDefaultDocument("briefing_page"),
    });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.subject).toBeNull();
  });

  it("removes Tiptap's trailing empty paragraph from section content", () => {
    const content = createDefaultDocument("briefing_page");
    const section = content.content.find((node) => node.type === "section");
    if (!section) throw new Error("Expected default briefing section");
    section.content = [
      { type: "paragraph", content: [{ type: "text", text: "Keep me" }] },
      { type: "paragraph" },
    ];

    const result = validateTemplateForSave({
      type: "briefing_page",
      rawSubject: "",
      content,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const savedSection = result.content.content.find(
      (node) => node.type === "section",
    );
    expect(
      savedSection?.type === "section" ? savedSection.content : null,
    ).toEqual([
      { type: "paragraph", content: [{ type: "text", text: "Keep me" }] },
    ]);
  });
});
