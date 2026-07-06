import { describe, expect, it } from "vitest";
import { validateAgainstTemplateDefinition } from "../templates";

const doc = (content: unknown[]): unknown => ({
  type: "doc",
  version: 1,
  content,
});
const paragraph = { type: "paragraph" };
const emailButton = {
  type: "email_button",
  attrs: { label: "Confirm attendance", style: "primary" },
};
const orderButton = {
  type: "order_button",
  attrs: { label: "Open order worksheet", style: "primary" },
};
const attendeeDetails = {
  type: "attendee_details",
  attrs: {},
};
const eventHeader = { type: "event_header", attrs: { showVenue: true } };

describe("validateAgainstTemplateDefinition — required blocks", () => {
  it("rejects a briefing page missing its general-information block", () => {
    const result = validateAgainstTemplateDefinition(
      doc([paragraph]),
      "briefing_page",
    );
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.code).toBe("MISSING_REQUIRED_BLOCK");
    }
  });

  it("accepts a briefing page that includes the required system blocks", () => {
    expect(
      validateAgainstTemplateDefinition(
        doc([eventHeader, attendeeDetails, paragraph]),
        "briefing_page",
      ).success,
    ).toBe(true);
  });

  it("rejects a briefing page missing its event header", () => {
    const result = validateAgainstTemplateDefinition(
      doc([attendeeDetails, paragraph]),
      "briefing_page",
    );
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.code).toBe("MISSING_REQUIRED_BLOCK");
    }
  });

  it("rejects an attendee email missing its required action block", () => {
    const result = validateAgainstTemplateDefinition(
      doc([paragraph]),
      "attendee_email",
    );
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.code).toBe("MISSING_REQUIRED_BLOCK");
    }
  });

  it("accepts an attendee email that includes the action block", () => {
    expect(
      validateAgainstTemplateDefinition(
        doc([paragraph, emailButton]),
        "attendee_email",
      ).success,
    ).toBe(true);
  });

  it("rejects an order email missing the open-worksheet action", () => {
    const result = validateAgainstTemplateDefinition(
      doc([paragraph]),
      "order_email",
    );
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.code).toBe("MISSING_REQUIRED_BLOCK");
    }
  });

  it("accepts an order email that includes the open-worksheet action", () => {
    expect(
      validateAgainstTemplateDefinition(
        doc([paragraph, orderButton]),
        "order_email",
      ).success,
    ).toBe(true);
  });

  it("does not enforce forward-seam worksheet blocks for order pages (kinds not built yet)", () => {
    // order_page's required blocks are all forward-seam (the worksheet block
    // kinds do not exist yet), so a minimal document passes required-block
    // validation rather than failing on a kind that cannot be authored.
    expect(
      validateAgainstTemplateDefinition(doc([paragraph]), "order_page").success,
    ).toBe(true);
  });

  it("finds a required block nested inside a container block", () => {
    const container = {
      type: "conditional_content",
      attrs: { version: 1, logic: "all", conditions: [] },
      content: [attendeeDetails],
    };
    expect(
      validateAgainstTemplateDefinition(
        doc([eventHeader, container]),
        "briefing_page",
      ).success,
    ).toBe(true);
  });
});

describe("validateAgainstTemplateDefinition — content rules (passthrough)", () => {
  it("rejects a block kind not allowed for the type as INVALID_CONTENT", () => {
    // map_link is page-only; it is not allowed in attendee_email.
    const result = validateAgainstTemplateDefinition(
      doc([
        { type: "map_link", attrs: { href: "https://maps.example/x" } },
        emailButton,
      ]),
      "attendee_email",
    );
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.code).toBe("INVALID_CONTENT");
    }
  });

  it("accepts an allowed, well-formed document for the type", () => {
    expect(
      validateAgainstTemplateDefinition(
        doc([
          eventHeader,
          { type: "map_link", attrs: { href: "https://maps.example/x" } },
          attendeeDetails,
        ]),
        "briefing_page",
      ).success,
    ).toBe(true);
  });

  it("accepts an action button with presentation attrs", () => {
    expect(
      validateAgainstTemplateDefinition(
        doc([
          paragraph,
          {
            type: "email_button",
            attrs: {
              label: "Confirm attendance",
              style: "primary",
              variant: "solid",
              alignment: "center",
              widthMode: "full",
              accentColor: "#16A34A",
            },
          },
        ]),
        "attendee_email",
      ).success,
    ).toBe(true);
  });

  it("rejects an action button with a non-hex accent color", () => {
    const result = validateAgainstTemplateDefinition(
      doc([
        paragraph,
        {
          type: "email_button",
          attrs: { label: "Confirm", style: "primary", accentColor: "green" },
        },
      ]),
      "attendee_email",
    );
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.code).toBe("INVALID_CONTENT");
  });
});
