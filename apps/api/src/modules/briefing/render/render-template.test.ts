import type { Repositories } from "@runsheet/database";
import { describe, expect, it, vi } from "vitest";
import type { StorageProvider } from "@/core/storage/storage.types";
import type { BriefingData } from "./briefing-data";
import type { BuildModelDeps } from "./build-model";
import { renderTemplate } from "./render-template";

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

const deps = (): BuildModelDeps => ({
  repos: {
    files: { findById: vi.fn(async () => null) },
  } as unknown as Pick<Repositories, "files">,
  storage: {
    downloadTtlSeconds: 300,
    createPresignedGetUrl: vi.fn(),
  } as unknown as StorageProvider,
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
});

const attendeeDetails = {
  type: "attendee_details",
  attrs: { showCustomFields: true },
};
const para = (text: string) => ({
  type: "paragraph",
  content: [{ type: "text", text }],
});
const doc = (content: unknown[]) => ({ type: "doc", version: 1, content });

const render = (document: unknown) =>
  renderTemplate({
    document,
    type: "briefing_page",
    context: { kind: "attendee", deps: deps() },
  });

describe("renderTemplate (briefing_page, attendee context)", () => {
  it("renders a valid briefing document to the template render model", async () => {
    const result = await render(
      doc([
        {
          type: "heading",
          attrs: { level: 2 },
          content: [
            { type: "text", text: "Hi " },
            {
              type: "variable",
              attrs: { scope: "attendee", key: "firstName" },
            },
          ],
        },
        attendeeDetails,
        para("Welcome"),
      ]),
    );
    expect(result.status).toBe("ok");
    if (result.status === "ok") {
      expect(result.model.type).toBe("doc");
      expect(result.model.style.contentWidth).toBe(720);
      // The variable resolved into the heading text.
      expect(JSON.stringify(result.model)).toContain("Ada");
    }
  });

  it("rejects a briefing document missing its required general-information block", async () => {
    const result = await render(doc([para("No general info")]));
    expect(result.status).toBe("missing_required_block");
  });

  it("rejects content with a block not allowed for the type", async () => {
    // order_summary is an order-only block.
    const result = await render(
      doc([attendeeDetails, { type: "order_summary", attrs: {} }]),
    );
    expect(result.status).toBe("invalid_content");
  });

  it("evaluates visibility rules — hidden branches are omitted", async () => {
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
      content: [para(text)],
    });
    const result = await render(
      doc([
        attendeeDetails,
        branch("approved", "SHOWN"),
        branch("declined", "HIDDEN"),
      ]),
    );
    expect(result.status).toBe("ok");
    if (result.status === "ok") {
      const serialized = JSON.stringify(result.model);
      expect(serialized).toContain("SHOWN");
      expect(serialized).not.toContain("HIDDEN");
    }
  });
});
