import type { Repositories } from "@runsheet/database";
import type { TemplateDocument } from "@runsheet/validation";
import { describe, expect, it, vi } from "vitest";
import type { StorageProvider } from "@/core/storage/storage.types";
import type { BriefingData } from "./briefing-data";
import { type BuildModelDeps, buildTemplateRenderModel } from "./build-model";

// Public-safe template media keys are opaque (`{uuid}.{ext}`) and are served
// directly as the public URL path — there is no separate server-only key.
const STORAGE_KEY = "file-1.png";

const data = (): BriefingData => ({
  attendee: {
    name: "Ada Lovelace",
    email: "ada@example.com",
    status: "approved",
    source: "internal",
  } as unknown as BriefingData["attendee"],
  guestlist: {
    id: "gl-1",
    name: "Crew",
  } as unknown as BriefingData["guestlist"],
  event: { name: "Launch Night" } as unknown as BriefingData["event"],
  customFieldValues: new Map(),
  customFields: [],
  assignedItems: [],
  eventDates: [],
});

type FakeFile = {
  kind: string;
  status: string;
  eventId: string;
  deletedAt: Date | null;
  storageKey: string;
};

const makeDeps = (files: Record<string, FakeFile | null>): BuildModelDeps => {
  const storage = {
    publicBaseUrl: "https://files.test",
    getPublicUrl: vi.fn((key: string) => `https://files.test/${key}`),
  } as unknown as StorageProvider;
  const repos = {
    files: { findById: vi.fn(async (id: string) => files[id] ?? null) },
  } as unknown as Pick<Repositories, "files">;
  return {
    repos,
    storage,
    data: data(),
    eventId: "ev-1",
    style: {
      pageBackground: "#F4F3EF",
      contentBackground: "#FFFFFF",
      accentColor: "#1E5C7E",
      textColor: "#1F2933",
      mutedTextColor: "#6B7280",
      borderColor: "#E5E7EB",
      contentWidth: 720,
      cardRadius: 12,
    },
  };
};

// Test fixtures are partial node shapes; the runtime shapes match the document
// types, so cast the content array rather than fully type each literal.
const doc = (content: unknown[]): TemplateDocument =>
  ({ type: "doc", version: 1, content }) as unknown as TemplateDocument;

describe("buildTemplateRenderModel", () => {
  it("substitutes variables into text", async () => {
    const model = await buildTemplateRenderModel(
      doc([
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Hi " },
            {
              type: "variable",
              attrs: { scope: "attendee", key: "firstName" },
            },
          ],
        },
      ]),
      makeDeps({}),
    );
    const para = model.content[0] as { content: { text: string }[] };
    expect(para.content.map((node) => node.text).join("")).toBe("Hi Ada");
  });

  it("carries the resolved page style on the model", async () => {
    const model = await buildTemplateRenderModel(doc([]), makeDeps({}));
    expect(model.style).toMatchObject({
      pageBackground: "#F4F3EF",
      contentBackground: "#FFFFFF",
      accentColor: "#1E5C7E",
      contentWidth: 720,
    });
  });

  it("flags variable-resolved text so the renderer can accent the name", async () => {
    const model = await buildTemplateRenderModel(
      doc([
        {
          type: "heading",
          attrs: { level: 2 },
          content: [
            { type: "text", text: "Welcome " },
            {
              type: "variable",
              attrs: { scope: "attendee", key: "firstName" },
            },
          ],
        },
      ]),
      makeDeps({}),
    );
    const heading = model.content[0] as {
      content: { text: string; variable?: boolean }[];
    };
    expect(heading.content[0]).toMatchObject({ text: "Welcome " });
    expect(heading.content[0]?.variable).toBeUndefined();
    expect(heading.content[1]).toMatchObject({ text: "Ada", variable: true });
  });

  it("omits hidden conditional subtrees and keeps shown ones", async () => {
    const branch = (status: string, text: string) => ({
      type: "conditional_content",
      attrs: {
        version: 1,
        logic: "all",
        conditions: [
          {
            source: "attendee",
            field: "status",
            operator: "equals",
            value: { kind: "enum", value: status },
          },
        ],
      },
      content: [{ type: "paragraph", content: [{ type: "text", text }] }],
    });
    const model = await buildTemplateRenderModel(
      doc([branch("approved", "SHOWN"), branch("declined", "HIDDEN")]),
      makeDeps({}),
    );
    const serialized = JSON.stringify(model);
    expect(serialized).toContain("SHOWN");
    expect(serialized).not.toContain("HIDDEN");
  });

  it("resolves valid media to a stable public URL with no expiry", async () => {
    const deps = makeDeps({
      "file-1": {
        kind: "template_media",
        status: "uploaded",
        eventId: "ev-1",
        deletedAt: null,
        storageKey: STORAGE_KEY,
      },
    });
    const model = await buildTemplateRenderModel(
      doc([{ type: "image", attrs: { fileId: "file-1", alt: "banner" } }]),
      deps,
    );
    expect(model.content[0]).toMatchObject({
      type: "image",
      url: `https://files.test/${STORAGE_KEY}`,
    });
    expect(model.content[0]).not.toHaveProperty("expiresAt");
  });

  it("flattens a section body and resolves an embedded inline image", async () => {
    const deps = makeDeps({
      "file-1": {
        kind: "template_media",
        status: "uploaded",
        eventId: "ev-1",
        deletedAt: null,
        storageKey: STORAGE_KEY,
      },
    });
    const model = await buildTemplateRenderModel(
      doc([
        {
          type: "section",
          attrs: { showTitle: true, title: "Travel & access" },
          content: [
            {
              type: "paragraph",
              content: [{ type: "text", text: "Approach via the South Gate." }],
            },
            {
              type: "image",
              attrs: {
                fileId: "file-1",
                filename: "south-gate-map.jpg",
                alt: "Map",
              },
            },
            {
              type: "paragraph",
              content: [{ type: "text", text: "Stewards may ask." }],
            },
          ],
        },
      ]),
      deps,
    );
    // The section flattens to its title heading + body, with the embedded image
    // resolved to a signed URL like any other image.
    expect(model.content.map((node) => node.type)).toEqual([
      "heading",
      "paragraph",
      "image",
      "paragraph",
    ]);
    expect(model.content[2]).toMatchObject({
      type: "image",
      url: "https://files.test/file-1.png",
      alt: "Map",
    });
    // `filename` is an editor-only chip label — it never reaches the render model.
    expect(JSON.stringify(model)).not.toContain("south-gate-map.jpg");
  });

  it("drops foreign-event / deleted / wrong-kind / not-uploaded media", async () => {
    const cases: FakeFile[] = [
      {
        kind: "template_media",
        status: "uploaded",
        eventId: "OTHER",
        deletedAt: null,
        storageKey: STORAGE_KEY,
      },
      {
        kind: "template_media",
        status: "uploaded",
        eventId: "ev-1",
        deletedAt: new Date(),
        storageKey: STORAGE_KEY,
      },
      {
        kind: "event_image",
        status: "uploaded",
        eventId: "ev-1",
        deletedAt: null,
        storageKey: STORAGE_KEY,
      },
      {
        kind: "template_media",
        status: "pending",
        eventId: "ev-1",
        deletedAt: null,
        storageKey: STORAGE_KEY,
      },
    ];
    for (const file of cases) {
      const model = await buildTemplateRenderModel(
        doc([{ type: "image", attrs: { fileId: "file-1" } }]),
        makeDeps({ "file-1": file }),
      );
      expect(model.content).toHaveLength(0);
    }
  });

  it("nulls an unsafe button href and drops an unsafe link block", async () => {
    const model = await buildTemplateRenderModel(
      doc([
        {
          type: "button",
          attrs: { label: "Go", style: "primary", href: "javascript:alert(1)" },
        },
        {
          type: "link_block",
          attrs: { href: "javascript:alert(1)", label: "x" },
        },
      ]),
      makeDeps({}),
    );
    expect(model.content[0]).toMatchObject({ type: "button", href: null });
    expect(model.content).toHaveLength(1);
  });

  it("renders a legacy soft email_button as solid, preserving width and alignment", async () => {
    const model = await buildTemplateRenderModel(
      doc([
        {
          type: "email_button",
          attrs: {
            label: "Confirm",
            style: "primary",
            href: "https://ex.test/confirm",
            variant: "soft",
            alignment: "center",
            widthMode: "full",
          },
        },
      ]),
      makeDeps({}),
    );
    // soft normalizes to solid; width/alignment are untouched.
    expect(model.content[0]).toMatchObject({
      type: "email_button",
      variant: "solid",
      alignment: "center",
      widthMode: "full",
    });
  });

  it("passes a non-soft email_button variant through unchanged", async () => {
    const model = await buildTemplateRenderModel(
      doc([
        {
          type: "email_button",
          attrs: {
            label: "Confirm",
            style: "primary",
            href: "https://ex.test/confirm",
            variant: "outline",
          },
        },
      ]),
      makeDeps({}),
    );
    expect(model.content[0]).toMatchObject({
      type: "email_button",
      variant: "outline",
    });
  });
});
