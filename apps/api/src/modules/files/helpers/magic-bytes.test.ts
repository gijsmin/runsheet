import { Readable } from "node:stream";
import {
  docxBytes,
  gifBytes,
  icsBytes,
  jpegBytes,
  macroOfficeBytes,
  odpBytes,
  odsBytes,
  odtBytes,
  pdfBytes,
  pngBytes,
  pptxBytes,
  svgBytes,
  webpBytes,
  xlsxBytes,
  zipArchiveBytes,
} from "@test/helpers/storage";
import { describe, expect, it } from "vitest";
import {
  detectAllowedMimeType,
  detectAllowedMimeTypeForFileKind,
} from "./magic-bytes";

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

  it.each([
    ["PDF", pdfBytes(), "application/pdf"],
    [
      "DOCX",
      docxBytes(),
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ],
    [
      "XLSX",
      xlsxBytes(),
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ],
    [
      "PPTX",
      pptxBytes(),
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ],
    ["ODT", odtBytes(), "application/vnd.oasis.opendocument.text"],
    ["ODS", odsBytes(), "application/vnd.oasis.opendocument.spreadsheet"],
    ["ODP", odpBytes(), "application/vnd.oasis.opendocument.presentation"],
    ["ICS", icsBytes(), "text/calendar"],
  ])(
    "detects an allowed template-media %s by bytes",
    async (_label, body, mime) => {
      await expect(
        detectAllowedMimeTypeForFileKind(Readable.from(body), "template_media"),
      ).resolves.toBe(mime);
    },
  );

  it("keeps document bytes out of image-only file kinds", async () => {
    await expect(
      detectAllowedMimeTypeForFileKind(
        Readable.from(pdfBytes()),
        "event_image",
      ),
    ).rejects.toMatchObject({ code: "FILE_UPLOAD_FAILED" });
  });

  it.each([
    ["macro-enabled Office", macroOfficeBytes()],
    ["plain ZIP", zipArchiveBytes()],
    ["SVG", svgBytes()],
    ["GIF", gifBytes()],
    ["wrong bytes", Buffer.from("not a supported file")],
  ])("rejects %s for template media", async (_label, body) => {
    await expect(
      detectAllowedMimeTypeForFileKind(Readable.from(body), "template_media"),
    ).rejects.toMatchObject({ code: "FILE_UPLOAD_FAILED" });
  });
});
