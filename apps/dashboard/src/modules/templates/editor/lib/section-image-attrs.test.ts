import { describe, expect, it } from "vitest";
import { readSectionImageAttrs } from "./section-image-attrs";

describe("readSectionImageAttrs", () => {
  it("normalizes unknown Tiptap image attrs to the section-image defaults", () => {
    expect(
      readSectionImageAttrs({
        fileId: "file_1",
        filename: 42,
        previewUrl: "blob:http://localhost/1",
        alt: null,
        width: 312.8,
        widthMode: "full",
        alignment: "left",
      }),
    ).toEqual({
      fileId: "file_1",
      filename: "",
      previewUrl: "blob:http://localhost/1",
      alt: "",
      width: 313,
      widthMode: "full",
      alignment: "left",
    });
  });
});
