import { describe, expect, it } from "vitest";
import {
  createDefaultDocument,
  getTemplateDefinition,
  listEnforcedRequiredKinds,
  listTemplateDefinitions,
  resolveBlockCapabilities,
  templateTypeValues,
  validateAgainstTemplateDefinition,
  validateTemplateContent,
} from "../templates";

describe("template definitions registry", () => {
  it("defines all four template types", () => {
    expect(
      listTemplateDefinitions()
        .map((d) => d.type)
        .sort(),
    ).toEqual([...templateTypeValues].sort());
    for (const type of templateTypeValues) {
      expect(getTemplateDefinition(type).type).toBe(type);
    }
  });

  it("does not define an invitation response type", () => {
    const types = listTemplateDefinitions().map((d) => String(d.type));
    expect(types).not.toContain("invitation_response_page");
  });

  it("defines the live order_page worksheet contract (spec 0032)", () => {
    const def = getTemplateDefinition("order_page");
    expect(def.context).toBe("partner_order");
    expect(def.surface).toBe("portal");
    expect(def.allowedBlocks).not.toContain("order_summary");
    expect(def.defaultBlocks).toEqual([
      "order_header",
      "order_attendee_entry",
      "order_attendee_overview",
      "order_item_requests",
      "section",
      "order_change_requests",
      "order_submit",
    ]);
  });

  it("keeps stored legacy order_email definitions inert", () => {
    const def = getTemplateDefinition("order_email");
    expect(def.context).toBe("partner_order");
    expect(def.surface).toBe("email");
    expect(def.allowedBlocks).not.toContain("order_button");
    expect(def.defaultBlocks).toEqual(["paragraph"]);
  });

  it("maps attendee surfaces to the attendee context", () => {
    expect(getTemplateDefinition("briefing_page").context).toBe("attendee");
    expect(getTemplateDefinition("briefing_page").surface).toBe("page");
    expect(getTemplateDefinition("attendee_email").context).toBe("attendee");
    expect(getTemplateDefinition("attendee_email").surface).toBe("email");
  });

  it("enables subject only for email types", () => {
    expect(getTemplateDefinition("attendee_email").supportsSubject).toBe(true);
    expect(getTemplateDefinition("order_email").supportsSubject).toBe(true);
    expect(getTemplateDefinition("briefing_page").supportsSubject).toBe(false);
    expect(getTemplateDefinition("order_page").supportsSubject).toBe(false);
  });

  it("enables visibility rules only for briefing pages and attendee emails", () => {
    expect(getTemplateDefinition("briefing_page").supportsVisibilityRules).toBe(
      true,
    );
    expect(
      getTemplateDefinition("attendee_email").supportsVisibilityRules,
    ).toBe(true);
    expect(getTemplateDefinition("order_page").supportsVisibilityRules).toBe(
      false,
    );
    expect(getTemplateDefinition("order_email").supportsVisibilityRules).toBe(
      false,
    );
  });

  it("derives allowedBlocks from the block registry (no removed/disallowed kinds)", () => {
    const def = getTemplateDefinition("briefing_page");
    expect(def.allowedBlocks).toContain("attendee_details");
    expect(def.allowedBlocks).not.toContain("link_block");
    expect(def.allowedBlocks).not.toContain("order_summary");
    expect(def.allowedBlocks).not.toContain("qr_code");
  });
});

describe("template definition integrity", () => {
  it("keeps every enforced required block and default block within allowedBlocks", () => {
    for (const def of listTemplateDefinitions()) {
      const allowed = new Set<string>(def.allowedBlocks);
      for (const kind of listEnforcedRequiredKinds(def.type)) {
        expect(allowed.has(kind)).toBe(true);
      }
      for (const kind of def.defaultBlocks) {
        expect(allowed.has(kind)).toBe(true);
      }
    }
  });

  it("includes every enforced required block in the default document", () => {
    for (const def of listTemplateDefinitions()) {
      const defaults = new Set<string>(def.defaultBlocks);
      for (const kind of listEnforcedRequiredKinds(def.type)) {
        expect(defaults.has(kind)).toBe(true);
      }
    }
  });

  it("locks every enforced required block (non-removable for its type)", () => {
    for (const def of listTemplateDefinitions()) {
      for (const kind of listEnforcedRequiredKinds(def.type)) {
        expect(resolveBlockCapabilities(kind, def.type).removable).toBe(false);
      }
    }
  });

  it("produces a default document that passes content + required-block validation", () => {
    for (const type of templateTypeValues) {
      const document = createDefaultDocument(type);
      expect(validateTemplateContent(document, type).success).toBe(true);
      expect(validateAgainstTemplateDefinition(document, type).success).toBe(
        true,
      );
    }
  });
});

describe("resolveBlockCapabilities (type-aware)", () => {
  it("keeps a required hybrid action block movable + styleable but locked + non-removable", () => {
    const caps = resolveBlockCapabilities("email_button", "attendee_email");
    expect(caps.removable).toBe(false); // required action block
    expect(caps.actionEditable).toBe(false); // server-managed URL
    expect(caps.movable).toBe(true);
    expect(caps.styleEditable).toBe(true);
    expect(caps.titleEditable).toBe(true); // label editable
  });

  it("gates visibility editing on the type's visibility-rule support", () => {
    expect(
      resolveBlockCapabilities("paragraph", "briefing_page").visibilityEditable,
    ).toBe(true);
    expect(
      resolveBlockCapabilities("paragraph", "order_email").visibilityEditable,
    ).toBe(false);
  });
});
