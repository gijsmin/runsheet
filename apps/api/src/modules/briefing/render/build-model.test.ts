import type { Repositories } from "@runsheet/database";
import type { TemplateDocument } from "@runsheet/validation";
import { briefingData as data } from "@test/helpers/briefing";
import { describe, expect, it, vi } from "vitest";
import type { StorageProvider } from "@/core/storage/storage.types";
import { type BuildModelDeps, buildTemplateRenderModel } from "./build-model";

// Public-safe template media keys are opaque (`{uuid}.{ext}`) and are served
// directly as the public URL path — there is no separate server-only key.
const STORAGE_KEY = "file-1.png";
const FILE_ID = "11111111-1111-4111-8111-111111111111";

type FakeFile = {
  kind: string;
  status: string;
  eventId: string;
  deletedAt: Date | null;
  storageKey: string;
  name?: string | null;
  mimeType?: string | null;
  sizeBytes?: number | null;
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
      [FILE_ID]: {
        kind: "template_media",
        status: "uploaded",
        eventId: "ev-1",
        deletedAt: null,
        storageKey: STORAGE_KEY,
      },
    });
    const model = await buildTemplateRenderModel(
      doc([{ type: "image", attrs: { fileId: FILE_ID, alt: "banner" } }]),
      deps,
    );
    expect(model.content[0]).toMatchObject({
      type: "image",
      url: `https://files.test/${STORAGE_KEY}`,
    });
    expect(model.content[0]).not.toHaveProperty("expiresAt");
  });

  it("resolves an event header banner through template media", async () => {
    const deps = makeDeps({
      [FILE_ID]: {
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
          type: "event_header",
          attrs: {
            bannerImage: {
              fileId: FILE_ID,
              alt: "Main entrance",
              objectFit: "contain",
              position: "bottom",
            },
            backgroundColor: "#101010",
            textColor: "#fff",
          },
        },
      ]),
      deps,
    );

    expect(model.content[0]).toMatchObject({
      type: "event_header",
      mode: "banner",
      title: "Launch Night",
      date: "12 June 2026",
      location: "Warehouse 8",
      backgroundColor: "#101010",
      textColor: "#FFFFFF",
      bannerImage: {
        url: "https://files.test/file-1.png",
        alt: "Main entrance",
        objectFit: "contain",
        position: "bottom",
      },
    });
  });

  it("uses show-day date ranges and ignores internal date names", async () => {
    const deps = makeDeps({});
    deps.data.eventDates = [
      {
        id: "build",
        startsAt: new Date("2026-05-10T08:00:00.000Z"),
        endsAt: new Date("2026-05-10T16:00:00.000Z"),
        isShowDay: false,
      },
      {
        id: "show-1",
        startsAt: new Date("2026-05-16T16:00:00.000Z"),
        endsAt: new Date("2026-05-16T21:30:00.000Z"),
        isShowDay: true,
      },
      {
        id: "show-2",
        startsAt: new Date("2026-05-17T16:00:00.000Z"),
        endsAt: new Date("2026-05-17T21:30:00.000Z"),
        isShowDay: true,
      },
    ];

    const model = await buildTemplateRenderModel(
      doc([{ type: "event_header", attrs: {} }]),
      deps,
    );

    expect(model.content[0]).toMatchObject({
      type: "event_header",
      date: "16-17 May 2026",
    });
  });

  it("hides event header location and date range when configured", async () => {
    const model = await buildTemplateRenderModel(
      doc([
        {
          type: "event_header",
          attrs: { showLocation: false, showDateRange: false },
        },
      ]),
      makeDeps({}),
    );

    expect(model.content[0]).toMatchObject({
      type: "event_header",
      location: null,
      date: null,
    });
  });

  it("falls back to the styled header when banner media cannot resolve", async () => {
    const model = await buildTemplateRenderModel(
      doc([
        {
          type: "event_header",
          attrs: {
            mode: "banner",
            bannerImage: { fileId: FILE_ID },
            backgroundColor: "#f7f7f8",
            textColor: "#1c1c1d",
          },
        },
      ]),
      makeDeps({}),
    );

    expect(model.content[0]).toMatchObject({
      type: "event_header",
      mode: "eventHeader",
      title: "Launch Night",
      bannerImage: null,
      backgroundColor: "#F7F7F8",
      textColor: "#1C1C1D",
    });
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

  it("resolves file downloads with stored file metadata", async () => {
    const deps = makeDeps({
      "file-1": {
        kind: "template_media",
        status: "uploaded",
        eventId: "ev-1",
        deletedAt: null,
        storageKey: "file-1.pdf",
        name: "Travel & site map.pdf",
        mimeType: "application/pdf",
        sizeBytes: 1_234_567,
      },
    });
    const model = await buildTemplateRenderModel(
      doc([
        {
          type: "file_download",
          attrs: { fileId: "file-1", label: "Download map" },
        },
      ]),
      deps,
    );

    expect(model.content[0]).toEqual({
      type: "file_download",
      url: "https://files.test/file-1.pdf",
      label: "Download map",
      name: "Travel & site map.pdf",
      mimeType: "application/pdf",
      sizeBytes: 1_234_567,
    });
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
