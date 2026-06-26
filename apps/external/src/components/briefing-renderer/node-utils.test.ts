import { describe, expect, it } from "vitest";
import type { ResolvedBlockNode, ResolvedFileDownload } from "./model";
import {
  calloutPalette,
  fileDownloadHref,
  isAccentedInlineName,
  isSupportedBriefingNode,
  SUPPORTED_BRIEFING_NODE_TYPES,
} from "./node-utils";

describe("isSupportedBriefingNode", () => {
  it("recognizes every renderable block kind", () => {
    for (const type of SUPPORTED_BRIEFING_NODE_TYPES) {
      expect(isSupportedBriefingNode({ type })).toBe(true);
    }
  });

  it("skips dynamic_block placeholders and unknown kinds defensively", () => {
    expect(isSupportedBriefingNode({ type: "dynamic_block" })).toBe(false);
    expect(isSupportedBriefingNode({ type: "script" })).toBe(false);
    expect(isSupportedBriefingNode({ type: "totally_new_kind" })).toBe(false);
  });

  it("covers the renderable kinds and excludes the placeholder", () => {
    expect(new Set(SUPPORTED_BRIEFING_NODE_TYPES)).toEqual(
      new Set([
        "paragraph",
        "heading",
        "bulletList",
        "orderedList",
        "listItem",
        "callout",
        "button",
        "email_button",
        "divider",
        "image",
        "file_download",
        "link_block",
        "map_link",
        "attendee_details",
        "assigned_items",
      ]),
    );
    expect(SUPPORTED_BRIEFING_NODE_TYPES).not.toContain("dynamic_block");
  });
});

describe("fileDownloadHref", () => {
  it("points the download at the minted, time-bounded URL (never a storage key)", () => {
    const node: ResolvedFileDownload = {
      type: "file_download",
      url: "https://cdn.example/signed?token=abc",
      expiresAt: "2030-01-01T00:00:00Z",
      label: "Travel & site map.pdf",
    };
    expect(fileDownloadHref(node)).toBe("https://cdn.example/signed?token=abc");
    expect(JSON.stringify(node)).not.toContain("storageKey");
  });
});

describe("calloutPalette", () => {
  it("maps info to a lavender tint and warning to an amber tint", () => {
    expect(calloutPalette("info").background).toBe("#EEF0FB");
    expect(calloutPalette("warning").background).toBe("#FBF1DD");
    expect(calloutPalette("success").background).toBe("#E7F6EF");
    expect(calloutPalette("danger").background).toBe("#FBE9E8");
  });

  it("falls back to the info tint for an unrecognized tone", () => {
    expect(calloutPalette("nope" as "info")).toEqual(calloutPalette("info"));
  });
});

describe("isAccentedInlineName", () => {
  it("accents variable-resolved runs only inside a heading", () => {
    expect(
      isAccentedInlineName({ type: "text", text: "x", variable: true }, true),
    ).toBe(true);
    expect(
      isAccentedInlineName({ type: "text", text: "x", variable: true }, false),
    ).toBe(false);
    expect(isAccentedInlineName({ type: "text", text: "x" }, true)).toBe(false);
  });
});

// Type-level reminder: every member of the block union has a `type` string the
// guard above can classify. (Compile-time only; no runtime assertion.)
const _exhaustive = (node: ResolvedBlockNode): string => node.type;
void _exhaustive;
