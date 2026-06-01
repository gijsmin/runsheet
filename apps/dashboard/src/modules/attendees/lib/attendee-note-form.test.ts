import { describe, expect, it } from "vitest";
import { isValidNoteBody, NOTE_BODY_MAX } from "./attendee-note-form";

describe("isValidNoteBody", () => {
  it("rejects empty and whitespace-only bodies", () => {
    expect(isValidNoteBody("")).toBe(false);
    expect(isValidNoteBody("   \n\t ")).toBe(false);
  });

  it("accepts a trimmed body within 1–4000 chars", () => {
    expect(isValidNoteBody("  hello  ")).toBe(true);
    expect(isValidNoteBody("a".repeat(NOTE_BODY_MAX))).toBe(true);
  });

  it("rejects a body longer than 4000 trimmed chars", () => {
    expect(isValidNoteBody("a".repeat(NOTE_BODY_MAX + 1))).toBe(false);
  });
});
