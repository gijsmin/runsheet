import { Readable } from "node:stream";
import {
  gifBytes,
  jpegBytes,
  pngBytes,
  svgBytes,
  webpBytes,
} from "@test/helpers/storage";
import { describe, expect, it } from "vitest";
import { detectAllowedMimeType } from "./magic-bytes";

describe("file magic-byte detection", () => {
  it("detects an allowed PNG by bytes", async () => {
    await expect(
      detectAllowedMimeType(Readable.from(pngBytes())),
    ).resolves.toBe("image/png");
  });

  it("detects an allowed JPEG by bytes", async () => {
    await expect(
      detectAllowedMimeType(Readable.from(jpegBytes())),
    ).resolves.toBe("image/jpeg");
  });

  it("detects an allowed WebP by bytes", async () => {
    await expect(
      detectAllowedMimeType(Readable.from(webpBytes())),
    ).resolves.toBe("image/webp");
  });

  it("rejects a GIF (a real image type outside the allow-list)", async () => {
    await expect(
      detectAllowedMimeType(Readable.from(gifBytes())),
    ).rejects.toMatchObject({ code: "FILE_UPLOAD_FAILED" });
  });

  it("rejects an SVG (text, not an allowed binary image)", async () => {
    await expect(
      detectAllowedMimeType(Readable.from(svgBytes())),
    ).rejects.toMatchObject({ code: "FILE_UPLOAD_FAILED" });
  });

  it("rejects unsupported or unrecognized bytes", async () => {
    await expect(
      detectAllowedMimeType(Readable.from(Buffer.from("not an image"))),
    ).rejects.toMatchObject({ code: "FILE_UPLOAD_FAILED" });
  });
});
