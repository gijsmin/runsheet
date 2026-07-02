import { describe, expect, it } from "vitest";
import { diffTemplateMedia, extractTemplateMediaFileIds } from "./media";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";

describe("template media extraction", () => {
  it("extracts banner media from event_header config", () => {
    expect(
      extractTemplateMediaFileIds({
        type: "doc",
        version: 1,
        content: [
          {
            type: "event_header",
            attrs: { bannerImage: { fileId: A } },
          },
          { type: "image", attrs: { fileId: B } },
        ],
      }),
    ).toEqual([A, B]);
  });

  it("diffs banner media changes", () => {
    expect(
      diffTemplateMedia(
        {
          type: "doc",
          version: 1,
          content: [{ type: "event_header", attrs: {} }],
        },
        {
          type: "doc",
          version: 1,
          content: [
            { type: "event_header", attrs: { bannerImage: { fileId: A } } },
          ],
        },
      ),
    ).toEqual({ added: [A], removed: [] });
  });
});
