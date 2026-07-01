import { describe, expect, it } from "vitest";
import {
  attendeeDetailsConfigSchema,
  getDefaultAttendeeDetailsFields,
  normalizeAttendeeDetailsBlockConfig,
} from "./block-configs";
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

  it("has a strict, typed config schema (defaults applied, unknown keys rejected)", () => {
    expect(attendeeDetailsConfigSchema.parse({})).toEqual({
      showCustomFields: true,
      density: "comfortable",
    });
    expect(
      attendeeDetailsConfigSchema.parse({ showCustomFields: false }),
    ).toEqual({ showCustomFields: false, density: "comfortable" });
    expect(attendeeDetailsConfigSchema.safeParse({ unknown: 1 }).success).toBe(
      false,
    );
  });

  it("trims an optional heading and keeps it off by default", () => {
    expect(attendeeDetailsConfigSchema.parse({}).heading).toBeUndefined();
    expect(
      attendeeDetailsConfigSchema.parse({ heading: "  General information  " })
        .heading,
    ).toBe("General information");
    expect(
      attendeeDetailsConfigSchema.safeParse({ heading: "x".repeat(121) })
        .success,
    ).toBe(false);
  });

  it("accepts the density presets and rejects unknown ones", () => {
    expect(
      attendeeDetailsConfigSchema.parse({ density: "compact" }).density,
    ).toBe("compact");
    expect(
      attendeeDetailsConfigSchema.safeParse({ density: "cozy" }).success,
    ).toBe(false);
  });

  it("accepts an optional configured fields array (and stays backward-compatible)", () => {
    expect(attendeeDetailsConfigSchema.parse({}).fields).toBeUndefined();
    const parsed = attendeeDetailsConfigSchema.parse({
      fields: [
        {
          id: "1",
          label: "Email",
          source: { type: "variable", scope: "attendee", key: "email" },
        },
      ],
    });
    // `visible` defaults to true when omitted.
    expect(parsed.fields).toEqual([
      {
        id: "1",
        label: "Email",
        source: { type: "variable", scope: "attendee", key: "email" },
        visible: true,
      },
    ]);
    // Unknown source variants are rejected (strict discriminated union).
    expect(
      attendeeDetailsConfigSchema.safeParse({
        fields: [{ id: "1", label: "x", source: { type: "bogus" } }],
      }).success,
    ).toBe(false);
  });
});

describe("attendee_details field helpers", () => {
  it("seeds four default rows when showCustomFields is on, three when off", () => {
    const on = getDefaultAttendeeDetailsFields(true);
    expect(on.map((f) => f.label)).toEqual([
      "Attendee",
      "Partner",
      "Email",
      "Custom fields",
    ]);
    expect(on.at(-1)?.source).toEqual({ type: "customFields", mode: "all" });
    expect(getDefaultAttendeeDetailsFields(false).map((f) => f.label)).toEqual([
      "Attendee",
      "Partner",
      "Email",
    ]);
  });

  it("normalizes an old block (no fields) into a display list without mutating configured blocks", () => {
    const legacy = attendeeDetailsConfigSchema.parse({});
    expect(normalizeAttendeeDetailsBlockConfig(legacy).fields).toHaveLength(4);

    const legacyNoCustom = attendeeDetailsConfigSchema.parse({
      showCustomFields: false,
    });
    expect(
      normalizeAttendeeDetailsBlockConfig(legacyNoCustom).fields,
    ).toHaveLength(3);

    const configured = attendeeDetailsConfigSchema.parse({
      fields: [
        {
          id: "1",
          label: "Name",
          source: { type: "variable", scope: "attendee", key: "fullName" },
        },
      ],
    });
    // Already configured → returned as-is.
    expect(normalizeAttendeeDetailsBlockConfig(configured).fields).toBe(
      configured.fields,
    );
  });
});
