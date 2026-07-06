import {
  type AttendeeDetailsField,
  isBlockAllowedForType,
  isVariableAllowedForType,
  type TemplateType,
  templateStyleConfigurationSchema,
  templateTypeValues,
  validateAgainstTemplateDefinition,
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

      it("passes definition validation for its type", () => {
        const result = validateAgainstTemplateDefinition(def.content, def.type);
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

  it("briefing_page includes required system blocks in the designed flow", () => {
    const briefing = DEMO_TEMPLATE_DEFINITIONS.find(
      (def) => def.type === "briefing_page",
    );
    expect(briefing).toBeDefined();
    const order = (briefing?.content.content ?? []).map((block) => block.type);
    expect(order).toEqual([
      "event_header",
      "section",
      "attendee_details",
      "section",
      "section",
      "section",
      "section",
    ]);
    expect(
      order.every((kind) =>
        ["event_header", "attendee_details", "section"].includes(kind),
      ),
    ).toBe(true);
    const sections = (briefing?.content.content ?? []).filter(
      (block) => block.type === "section",
    );
    expect(sections.map((section) => section.attrs.title)).toEqual([
      "Confirmation intro",
      "Accreditation",
      "General information",
      "Getting there",
      "Sustainability",
    ]);
    expect(sections.every((section) => section.attrs.showTitle === false)).toBe(
      true,
    );
    expect(
      sections
        .filter((section) => section.content.at(-1)?.type === "divider")
        .map((section) => section.attrs.title),
    ).toEqual(["Confirmation intro", "Accreditation"]);
    const { blocks } = collect(
      briefing?.content ?? { type: "doc", content: [] },
    );
    expect(blocks).toContain("divider");
    expect(blocks).toContain("file_download");
    expect(blocks).not.toContain("button");
    expect(order).not.toContain("link_block");
    expect(order).not.toContain("divider");
    expect(order).not.toContain("button");
    expect(order).not.toContain("map_link");
    expect(order).not.toContain("file_download");
  });

  it("briefing_page seeds the external design demo content", () => {
    const briefing = DEMO_TEMPLATE_DEFINITIONS.find(
      (def) => def.type === "briefing_page",
    );
    expect(briefing).toBeDefined();
    expect(briefing?.styleConfiguration).toMatchObject({
      pageBackground: "#EFECE6",
      contentBackground: "#FFFFFF",
      accentColor: "#5B5BD6",
      contentWidth: 780,
      cardRadius: 16,
    });

    const detailBlock = briefing?.content.content.find(
      (block) => block.type === "attendee_details",
    );
    const eventHeaderBlock = briefing?.content.content.find(
      (block) => block.type === "event_header",
    );
    expect(eventHeaderBlock?.type).toBe("event_header");
    if (eventHeaderBlock?.type !== "event_header") {
      throw new Error("Expected briefing template to seed an event header");
    }
    expect(eventHeaderBlock.attrs).toMatchObject({
      mode: "eventHeader",
      bannerImage: null,
      backgroundColor: "#E7E4F5",
      textColor: "#2F2947",
      showLocation: true,
      showDateRange: true,
    });
    const fields =
      detailBlock?.type === "attendee_details"
        ? (detailBlock.attrs.fields as AttendeeDetailsField[])
        : [];
    expect(fields.map((field) => field.label)).toEqual([
      "Attendee",
      "Email",
      "Company",
      "Role",
      "Dietary preference",
      "Assigned items",
    ]);

    const serialized = JSON.stringify(briefing?.content);
    for (const expected of [
      "Guest list confirmation",
      "We would like to confirm your guest list request for ",
      "Upclose 2026",
      "check your details",
      "Collect your accreditation at the Guest Desk",
      "A few things worth knowing before you arrive",
      "Read the full event guide",
      "Getting there",
      "Travel & site map.pdf",
      "Sustainability",
      "Cup deposit is €1 per cup",
      "Everyone deserves a safe and respectful weekend",
    ]) {
      expect(serialized).toContain(expected);
    }
    expect(serialized).not.toContain("You are checked in");
    expect(serialized).not.toContain("Entry is not possible after 22:00");
    expect(serialized).not.toContain("Download ticket(s)");
    expect(serialized).not.toContain("Add to calendar");
    expect(serialized).toContain('"type":"file_download"');
    expect(serialized).not.toContain('"type":"button"');
    expect(serialized).not.toContain('"type":"map_link"');
    expect(
      [...serialized.matchAll(/"tone":"(info|success|warning|danger)"/g)].map(
        (match) => match[1],
      ),
    ).toEqual(["info", "warning"]);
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
