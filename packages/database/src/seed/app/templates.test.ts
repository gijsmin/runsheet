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

  it("briefing_page leads with system blocks then editable sections", () => {
    const briefing = DEMO_TEMPLATE_DEFINITIONS.find(
      (def) => def.type === "briefing_page",
    );
    expect(briefing).toBeDefined();
    const order = (briefing?.content.content ?? []).map((block) => block.type);
    // System · required blocks lead (event header + the per-attendee general
    // information + assigned items), then editable sections (+ a standalone
    // link block between sections).
    expect(order.slice(0, 3)).toEqual([
      "event_header",
      "attendee_details",
      "assigned_items",
    ]);
    expect(
      order.filter((type) => type === "section").length,
    ).toBeGreaterThanOrEqual(5);
    // Section bodies are text-only: no non-text block sits inside a section.
    const sections = (briefing?.content.content ?? []).filter(
      (block) => block.type === "section",
    );
    for (const block of sections) {
      if (block.type !== "section") continue;
      for (const child of block.content) {
        expect(["paragraph", "heading", "bulletList", "orderedList"]).toContain(
          child.type,
        );
      }
    }
  });

  it("briefing_page seeds a section-level visibility example", () => {
    const briefing = DEMO_TEMPLATE_DEFINITIONS.find(
      (def) => def.type === "briefing_page",
    );
    const sections = (briefing?.content.content ?? []).filter(
      (block) => block.type === "section",
    );
    const withVisibility = sections.filter(
      (block) =>
        block.type === "section" && block.attrs.visibility !== undefined,
    );
    expect(withVisibility).toHaveLength(1);
  });

  it("attendee_email keeps a required action button at top level", () => {
    const email = DEMO_TEMPLATE_DEFINITIONS.find(
      (def) => def.type === "attendee_email",
    );
    const order = (email?.content.content ?? []).map((block) => block.type);
    expect(order).toContain("email_button");
    expect(order).toContain("section");
  });
});
