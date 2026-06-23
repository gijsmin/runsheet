import { describe, expect, it } from "vitest";
import {
  extractTemplateMediaFileIds,
  parseTemplateDocument,
  validateTemplateContent,
} from "./templates";
import alwaysShown from "./templates/__fixtures__/conditional/always-shown.json";
import backstageOrArtist from "./templates/__fixtures__/conditional/backstage-or-artist.json";
import guestlistArtists from "./templates/__fixtures__/conditional/guestlist-artists.json";
import parkingPass from "./templates/__fixtures__/conditional/parking-pass.json";

const ITEM = "11111111-1111-4111-8111-111111111111";
const GUESTLIST = "44444444-4444-4444-8444-444444444444";

const doc = (block: unknown): unknown => ({
  type: "doc",
  version: 1,
  content: [block],
});

const conditional = (
  conditions: unknown[],
  content: unknown[] = [{ type: "paragraph" }],
): unknown => ({
  type: "conditional_content",
  attrs: { version: 1, logic: "all", conditions },
  content,
});

describe("conditional_content validation", () => {
  it("accepts a valid conditional block on briefing pages", () => {
    const result = validateTemplateContent(
      doc(
        conditional([
          {
            source: "assignedItems",
            field: "item",
            operator: "has_assigned_item",
            value: { kind: "id", id: ITEM },
          },
        ]),
      ),
      "briefing_page",
    );
    expect(result.success).toBe(true);
  });

  it("accepts an empty-conditions block (always shown)", () => {
    expect(
      validateTemplateContent(doc(conditional([])), "attendee_email").success,
    ).toBe(true);
  });

  it("rejects a condition source not allowed for the type", () => {
    const result = validateTemplateContent(
      doc(
        conditional([
          {
            source: "order",
            field: "reference",
            operator: "equals",
            value: { kind: "text", text: "x" },
          },
        ]),
      ),
      "briefing_page",
    );
    expect(result.success).toBe(false);
  });

  it("rejects an operator not allowed for the field", () => {
    const result = validateTemplateContent(
      doc(
        conditional([
          {
            source: "attendee",
            field: "status",
            operator: "has_assigned_item",
            value: { kind: "id", id: ITEM },
          },
        ]),
      ),
      "briefing_page",
    );
    expect(result.success).toBe(false);
  });

  it("rejects an operand kind incompatible with the operator", () => {
    const result = validateTemplateContent(
      doc(
        conditional([
          // `status equals` expects an enum operand, not an id.
          {
            source: "attendee",
            field: "status",
            operator: "equals",
            value: { kind: "id", id: ITEM },
          },
        ]),
      ),
      "briefing_page",
    );
    expect(result.success).toBe(false);
  });

  it("rejects conditional_content on order templates", () => {
    expect(
      validateTemplateContent(doc(conditional([])), "order_page").success,
    ).toBe(false);
    expect(
      validateTemplateContent(doc(conditional([])), "order_email").success,
    ).toBe(false);
  });

  it("rejects nested conditional blocks", () => {
    const result = validateTemplateContent(
      doc(conditional([], [conditional([])])),
      "briefing_page",
    );
    expect(result.success).toBe(false);
  });

  it("rejects an empty conditional body", () => {
    expect(
      validateTemplateContent(doc(conditional([], [])), "briefing_page")
        .success,
    ).toBe(false);
  });

  it("extracts media nested inside a conditional block", () => {
    const fileId = "55555555-5555-4555-8555-555555555555";
    const ids = extractTemplateMediaFileIds(
      doc(conditional([], [{ type: "image", attrs: { fileId } }])),
    );
    expect(ids).toContain(fileId);
  });

  it("round-trips a conditional document through parseTemplateDocument", () => {
    const document = doc(
      conditional([
        {
          source: "guestlist",
          field: "id",
          operator: "equals",
          value: { kind: "id", id: GUESTLIST },
        },
      ]),
    );
    expect(parseTemplateDocument(document)).toEqual(document);
  });

  it("validates the future-renderer fixtures (the persisted shape)", () => {
    for (const fixture of [
      parkingPass,
      backstageOrArtist,
      guestlistArtists,
      alwaysShown,
    ]) {
      expect(validateTemplateContent(fixture, "briefing_page").success).toBe(
        true,
      );
    }
  });
});
