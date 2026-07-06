import { describe, expect, it } from "vitest";
import {
  createTemplateInputSchema,
  DEFAULT_TEMPLATE_STYLE,
  diffTemplateMedia,
  emptyTemplateDocument,
  extractTemplateMediaFileIds,
  isBlockAllowedForType,
  isVariableAllowedForType,
  listBlocksForType,
  listVariablesForType,
  mergeTemplateStyleConfiguration,
  parseTemplateDocument,
  parseTemplateStyleConfiguration,
  type TemplateDocument,
  templateStatusValues,
  templateStyleConfigurationSchema,
  templateTypeValues,
  updateTemplateInputSchema,
  validateTemplateContent,
} from "./templates";

const fileIdA = "11111111-1111-4111-8111-111111111111";
const fileIdB = "22222222-2222-4222-8222-222222222222";

describe("template enums", () => {
  it("exposes the four template types and two statuses", () => {
    expect(templateTypeValues).toEqual([
      "briefing_page",
      "order_page",
      "attendee_email",
      "order_email",
    ]);
    expect(templateStatusValues).toEqual(["active", "archived"]);
  });

  it("transforms GraphQL enum inputs to persisted values", () => {
    const parsed = createTemplateInputSchema.parse({
      name: "Arrival briefing",
      type: "BRIEFING_PAGE",
    });
    expect(parsed.type).toBe("briefing_page");
  });
});

describe("parseTemplateDocument", () => {
  it("round-trips a valid document", () => {
    const doc: TemplateDocument = {
      type: "doc",
      version: 1,
      content: [
        {
          type: "heading",
          attrs: { level: 2 },
          content: [{ type: "text", text: "Hi" }],
        },
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Hello " },
            {
              type: "variable",
              attrs: { scope: "attendee", key: "firstName" },
            },
          ],
        },
      ],
    };
    expect(parseTemplateDocument(doc)).toEqual(doc);
  });

  it("falls back to an empty document for malformed input", () => {
    expect(parseTemplateDocument({ nope: true })).toEqual(
      emptyTemplateDocument(),
    );
    expect(parseTemplateDocument(null)).toEqual(emptyTemplateDocument());
  });

  it("round-trips an image with the bleed width mode", () => {
    const doc: TemplateDocument = {
      type: "doc",
      version: 1,
      content: [
        { type: "image", attrs: { fileId: fileIdA, widthMode: "bleed" } },
      ],
    };
    expect(parseTemplateDocument(doc)).toEqual(doc);
  });

  it("rejects unknown node types via validateTemplateContent", () => {
    const result = validateTemplateContent(
      { type: "doc", version: 1, content: [{ type: "mystery" }] },
      "briefing_page",
    );
    expect(result.success).toBe(false);
  });
});

describe("button destination", () => {
  it("rejects a button that sets both a static and a variable destination", () => {
    const both = validateTemplateContent(
      {
        type: "doc",
        version: 1,
        content: [
          {
            type: "button",
            attrs: {
              label: "Go",
              style: "primary",
              href: "https://example.test",
              variableHref: { scope: "order", key: "url" },
            },
          },
        ],
      },
      "briefing_page",
    );
    expect(both.success).toBe(false);

    const staticOnly = validateTemplateContent(
      {
        type: "doc",
        version: 1,
        content: [
          {
            type: "button",
            attrs: {
              label: "Go",
              style: "primary",
              href: "https://example.test",
            },
          },
        ],
      },
      "briefing_page",
    );
    expect(staticOnly.success).toBe(true);
  });

  it("rejects author-supplied destinations on hybrid action buttons", () => {
    const email = validateTemplateContent(
      {
        type: "doc",
        version: 1,
        content: [
          {
            type: "email_button",
            attrs: {
              label: "Confirm attendance",
              style: "primary",
              href: "https://example.test/confirm",
            },
          },
        ],
      },
      "attendee_email",
    );
    expect(email.success).toBe(false);

    const order = validateTemplateContent(
      {
        type: "doc",
        version: 1,
        content: [
          {
            type: "order_button",
            attrs: {
              label: "Open worksheet",
              style: "primary",
              variableHref: { scope: "order", key: "portalUrl" },
            },
          },
        ],
      },
      "order_email",
    );
    expect(order.success).toBe(false);
  });
});

describe("type-scoped variables and blocks", () => {
  it("filters variables per type", () => {
    expect(isVariableAllowedForType("guestlist", "name", "briefing_page")).toBe(
      true,
    );
    expect(isVariableAllowedForType("guestlist", "name", "order_page")).toBe(
      false,
    );
    expect(isVariableAllowedForType("partner", "name", "order_page")).toBe(
      true,
    );
    // attendee.customField uses dynamic keys.
    expect(
      isVariableAllowedForType(
        "attendee.customField",
        "any-field-id",
        "attendee_email",
      ),
    ).toBe(true);
    expect(
      isVariableAllowedForType(
        "attendee.customField",
        "any-field-id",
        "order_page",
      ),
    ).toBe(false);
  });

  it("filters blocks per type and keeps emails email-safe", () => {
    expect(isBlockAllowedForType("attendee_details", "briefing_page")).toBe(
      true,
    );
    expect(isBlockAllowedForType("attendee_details", "order_page")).toBe(false);
    expect(isBlockAllowedForType("order_summary", "order_email")).toBe(true);
    // map_link is not email-safe.
    expect(isBlockAllowedForType("map_link", "briefing_page")).toBe(true);
    expect(isBlockAllowedForType("map_link", "attendee_email")).toBe(false);
    // future blocks are never allowed.
    expect(isBlockAllowedForType("qr_code", "briefing_page")).toBe(false);
  });

  it("lists differ across types and exclude future blocks", () => {
    const briefingBlocks = listBlocksForType("briefing_page").map(
      (b) => b.kind,
    );
    const orderBlocks = listBlocksForType("order_page").map((b) => b.kind);
    expect(briefingBlocks).toContain("attendee_details");
    expect(orderBlocks).not.toContain("attendee_details");
    expect(briefingBlocks).not.toContain("qr_code");
    expect(
      listVariablesForType("order_page").every((v) => v.scope !== "guestlist"),
    ).toBe(true);
  });

  it("rejects out-of-type blocks and variables", () => {
    const orderBlockInBriefing = validateTemplateContent(
      {
        type: "doc",
        version: 1,
        content: [{ type: "order_summary", attrs: {} }],
      },
      "briefing_page",
    );
    expect(orderBlockInBriefing.success).toBe(false);

    const orderVarInBriefing = validateTemplateContent(
      {
        type: "doc",
        version: 1,
        content: [
          {
            type: "paragraph",
            content: [
              { type: "variable", attrs: { scope: "order", key: "total" } },
            ],
          },
        ],
      },
      "briefing_page",
    );
    expect(orderVarInBriefing.success).toBe(false);
  });

  it("accepts in-type dynamic blocks with defaulted config", () => {
    const result = validateTemplateContent(
      {
        type: "doc",
        version: 1,
        content: [{ type: "attendee_details", attrs: {} }],
      },
      "briefing_page",
    );
    expect(result.success).toBe(true);
  });
});

describe("style configuration", () => {
  it("fills defaults from null and rejects unknown keys", () => {
    expect(parseTemplateStyleConfiguration(null)).toEqual(
      DEFAULT_TEMPLATE_STYLE,
    );
    expect(
      parseTemplateStyleConfiguration({ version: 1, extra: true }),
    ).toEqual(DEFAULT_TEMPLATE_STYLE);
  });

  it("does not expose obsolete padding or spacing style settings", () => {
    expect("paddingDensity" in DEFAULT_TEMPLATE_STYLE).toBe(false);
    expect("contentSpacing" in DEFAULT_TEMPLATE_STYLE).toBe(false);
    expect("blockSpacing" in DEFAULT_TEMPLATE_STYLE).toBe(true);
    expect(
      templateStyleConfigurationSchema.safeParse({
        ...DEFAULT_TEMPLATE_STYLE,
        paddingDensity: "comfortable",
      }).success,
    ).toBe(false);
    expect(
      templateStyleConfigurationSchema.safeParse({
        ...DEFAULT_TEMPLATE_STYLE,
        contentSpacing: "normal",
      }).success,
    ).toBe(false);
  });

  it("drops obsolete layout keys from stored style JSON without losing valid style fields", () => {
    expect(
      parseTemplateStyleConfiguration({
        ...DEFAULT_TEMPLATE_STYLE,
        accentColor: "#123ABC",
        cardRadius: 16,
        paddingDensity: "spacious",
        contentSpacing: "airy",
      }),
    ).toEqual({
      ...DEFAULT_TEMPLATE_STYLE,
      accentColor: "#123ABC",
      cardRadius: 16,
    });
  });

  it("accepts a valid configuration on update input", () => {
    const parsed = updateTemplateInputSchema.parse({
      styleConfiguration: { ...DEFAULT_TEMPLATE_STYLE, accentColor: "#123ABC" },
    });
    expect(parsed.styleConfiguration?.accentColor).toBe("#123ABC");
  });

  it("requires at least one field to update", () => {
    expect(() => updateTemplateInputSchema.parse({})).toThrow();
  });
});

describe("mergeTemplateStyleConfiguration", () => {
  it("returns defaults for null/undefined/non-object input", () => {
    expect(mergeTemplateStyleConfiguration(null)).toEqual(
      DEFAULT_TEMPLATE_STYLE,
    );
    expect(mergeTemplateStyleConfiguration(undefined)).toEqual(
      DEFAULT_TEMPLATE_STYLE,
    );
    expect(mergeTemplateStyleConfiguration("nope")).toEqual(
      DEFAULT_TEMPLATE_STYLE,
    );
  });

  it("overlays individually valid fields and ignores unknown keys", () => {
    expect(
      mergeTemplateStyleConfiguration({
        accentColor: "#123ABC",
        contentWidth: 900,
        somethingElse: true,
      }),
    ).toEqual({
      ...DEFAULT_TEMPLATE_STYLE,
      accentColor: "#123ABC",
      contentWidth: 900,
    });
  });

  it("keeps the default for any field whose value is invalid", () => {
    expect(
      mergeTemplateStyleConfiguration({
        accentColor: "not-a-hex",
        contentWidth: 99999,
        cardRadius: -4,
      }),
    ).toEqual(DEFAULT_TEMPLATE_STYLE);
  });

  it("accepts a full valid configuration unchanged", () => {
    const full = {
      ...DEFAULT_TEMPLATE_STYLE,
      pageBackground: "#000000",
      blockSpacing: "spacious",
    };
    expect(mergeTemplateStyleConfiguration(full)).toEqual(full);
  });
});

describe("media helpers", () => {
  const docWith = (...fileIds: string[]): TemplateDocument => ({
    type: "doc",
    version: 1,
    content: fileIds.map((fileId) => ({ type: "image", attrs: { fileId } })),
  });

  it("extracts deduplicated file ids over nested nodes", () => {
    const doc: TemplateDocument = {
      type: "doc",
      version: 1,
      content: [
        { type: "image", attrs: { fileId: fileIdA } },
        {
          type: "callout",
          attrs: { tone: "info" },
          content: [{ type: "file_download", attrs: { fileId: fileIdB } }],
        },
        { type: "image", attrs: { fileId: fileIdA } },
      ],
    };
    expect(extractTemplateMediaFileIds(doc).sort()).toEqual(
      [fileIdA, fileIdB].sort(),
    );
  });

  it("diffs added and removed media", () => {
    const diff = diffTemplateMedia(docWith(fileIdA), docWith(fileIdB));
    expect(diff.added).toEqual([fileIdB]);
    expect(diff.removed).toEqual([fileIdA]);
  });
});
