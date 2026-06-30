import type { FileKind } from "@runsheet/database";
import { describe, expect, it } from "vitest";
import { isPublicFileKind } from "./file-visibility";

describe("isPublicFileKind", () => {
  it("classifies the current display kinds as public", () => {
    expect(isPublicFileKind("workspace_logo")).toBe(true);
    expect(isPublicFileKind("event_image")).toBe(true);
    expect(isPublicFileKind("user_avatar")).toBe(true);
    expect(isPublicFileKind("template_media")).toBe(true);
  });

  it("defaults a future/sensitive kind to private (not in the allow-list)", () => {
    // Documents, exports, attachments — anything added later must stay private
    // until it is deliberately added to the allow-list.
    expect(isPublicFileKind("downloadable_item_file" as FileKind)).toBe(false);
    expect(isPublicFileKind("report_export" as FileKind)).toBe(false);
  });
});
