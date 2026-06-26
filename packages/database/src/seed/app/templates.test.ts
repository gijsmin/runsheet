import {
  isBlockAllowedForType,
  isVariableAllowedForType,
  type TemplateType,
  templateStyleConfigurationSchema,
  templateTypeValues,
  validateTemplateContent,
} from "@runsheet/validation";
import { describe, expect, it } from "vitest";
import { DEMO_TEMPLATE_DEFINITIONS } from "./templates";

/** Recursively collects every variable {scope,key} and block kind in a doc. */
const collect = (content: { type: "doc"; content: unknown[] }) => {
  const variables: { scope: string; key: string }[] = [];
  const blocks: string[] = [];
  const walkInline = (nodes: unknown[]) => {
    for (const node of nodes) {
      const n = node as {
        type?: string;
        attrs?: { scope?: string; key?: string };
      };
      if (n.type === "variable" && n.attrs?.scope && n.attrs?.key) {
        variables.push({ scope: n.attrs.scope, key: n.attrs.key });
      }
    }
  };
  const walkBlock = (nodes: unknown[]) => {
    for (const node of nodes) {
      const n = node as {
        type: string;
        content?: unknown[];
        attrs?: { variableHref?: { scope?: string; key?: string } };
      };
      blocks.push(n.type);
      if (n.attrs?.variableHref?.scope && n.attrs.variableHref.key) {
        variables.push({
          scope: n.attrs.variableHref.scope,
          key: n.attrs.variableHref.key,
        });
      }
      if (n.type === "paragraph" || n.type === "heading") {
        walkInline(n.content ?? []);
      } else if (Array.isArray(n.content)) {
        walkBlock(n.content);
      }
    }
  };
  walkBlock(content.content);
  return { variables, blocks };
};

describe("demo seed templates", () => {
  it("covers all four template types", () => {
    const types = new Set(DEMO_TEMPLATE_DEFINITIONS.map((d) => d.type));
    expect([...types].sort()).toEqual([...templateTypeValues].sort());
  });

  it("has a unique (type, name) per definition", () => {
    const keys = DEMO_TEMPLATE_DEFINITIONS.map((d) => `${d.type}:${d.name}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  for (const def of DEMO_TEMPLATE_DEFINITIONS) {
    describe(`${def.type} — ${def.name}`, () => {
      it("has a name and description", () => {
        expect(def.name.length).toBeGreaterThan(0);
        expect(def.description.length).toBeGreaterThan(0);
      });

      it("passes validateTemplateContent for its type", () => {
        const result = validateTemplateContent(def.content, def.type);
        expect(result).toEqual({ success: true, document: def.content });
      });

      it("uses only in-type variables and blocks", () => {
        const { variables, blocks } = collect(def.content);
        const type = def.type as TemplateType;
        for (const { scope, key } of variables) {
          expect(isVariableAllowedForType(scope, key, type)).toBe(true);
        }
        for (const kind of blocks) {
          expect(isBlockAllowedForType(kind, type)).toBe(true);
        }
      });

      it("has a valid style configuration", () => {
        expect(
          templateStyleConfigurationSchema.safeParse(def.styleConfiguration)
            .success,
        ).toBe(true);
      });
    });
  }

  it("briefing_page reproduces the approved design block order", () => {
    const briefing = DEMO_TEMPLATE_DEFINITIONS.find(
      (def) => def.type === "briefing_page",
    );
    expect(briefing).toBeDefined();
    const order = (briefing?.content.content ?? []).map((block) => block.type);
    // The design has no conditionals or media, so this content order is also
    // the resolved render order (banner/map/PDF blocks are intentionally absent
    // — they need seeded template_media; see briefing template comment).
    expect(order).toEqual([
      "heading", // Guest list confirmation {{ attendee.fullName }}
      "paragraph", // intro
      "divider",
      "heading", // General information
      "paragraph",
      "callout", // info: Guest Desk
      "heading", // Attendee details
      "attendee_details",
      "heading", // Assigned items
      "assigned_items",
      "button", // Download ticket(s)
      "heading", // Guest list information
      "paragraph",
      "heading", // Sustainability
      "paragraph",
      "callout", // warning: cup deposit
      "link_block", // sustainability charter
      "heading", // Social safety
      "paragraph",
      "heading", // Practical info & how to travel
      "paragraph",
    ]);
  });
});
