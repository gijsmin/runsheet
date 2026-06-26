import { describe, expect, it } from "vitest";
import { attendeeDetailsConfigSchema } from "./block-configs";
import { isBlockAllowedForType } from "./block-registry";
import { validateTemplateContent } from "./content-validation";

const docWith = (block: unknown) => ({
  type: "doc",
  version: 1,
  content: [block],
});

describe("attendee_details block (spec 0037, task 05)", () => {
  it("is allowed on briefing_page only", () => {
    expect(isBlockAllowedForType("attendee_details", "briefing_page")).toBe(
      true,
    );
    expect(isBlockAllowedForType("attendee_details", "order_page")).toBe(false);
    expect(isBlockAllowedForType("attendee_details", "attendee_email")).toBe(
      false,
    );
    expect(isBlockAllowedForType("attendee_details", "order_email")).toBe(
      false,
    );
  });

  it("validates a default attendee_details block on briefing_page", () => {
    const result = validateTemplateContent(
      docWith({ type: "attendee_details", attrs: {} }),
      "briefing_page",
    );
    expect(result.success).toBe(true);
  });

  it("rejects attendee_details on a disallowed template type", () => {
    const result = validateTemplateContent(
      docWith({ type: "attendee_details", attrs: {} }),
      "order_page",
    );
    expect(result.success).toBe(false);
  });

  it("has a strict, typed config schema (default applied, unknown keys rejected)", () => {
    expect(attendeeDetailsConfigSchema.parse({})).toEqual({
      showCustomFields: true,
    });
    expect(
      attendeeDetailsConfigSchema.parse({ showCustomFields: false }),
    ).toEqual({ showCustomFields: false });
    expect(attendeeDetailsConfigSchema.safeParse({ unknown: 1 }).success).toBe(
      false,
    );
  });
});
