import { Readable } from "node:stream";
import { pngBytes } from "@test/helpers/storage";
import { describe, expect, it } from "vitest";
import { detectAllowedMimeType } from "./magic-bytes";

describe("file magic-byte detection", () => {
  it("detects an allowed PNG by bytes", async () => {
    await expect(
      detectAllowedMimeType(Readable.from(pngBytes())),
    ).resolves.toBe("image/png");
  });

  it("rejects unsupported or unrecognized bytes", async () => {
    await expect(
      detectAllowedMimeType(Readable.from(Buffer.from("not an image"))),
    ).rejects.toMatchObject({ code: "FILE_UPLOAD_FAILED" });
  });
});
