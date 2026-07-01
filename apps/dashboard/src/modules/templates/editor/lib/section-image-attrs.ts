import {
  type ImageAlignment,
  type ImageWidthMode,
  normalizeAlignment,
  normalizeWidth,
  normalizeWidthMode,
} from "./image-layout";

export type SectionImageAttrs = {
  fileId: string;
  filename: string;
  previewUrl: string;
  alt: string;
  width: number | null;
  widthMode: ImageWidthMode;
  alignment: ImageAlignment;
};

export const readSectionImageAttrs = (
  attrs: Record<string, unknown>,
): SectionImageAttrs => ({
  fileId: typeof attrs.fileId === "string" ? attrs.fileId : "",
  filename: typeof attrs.filename === "string" ? attrs.filename : "",
  previewUrl: typeof attrs.previewUrl === "string" ? attrs.previewUrl : "",
  alt: typeof attrs.alt === "string" ? attrs.alt : "",
  width: normalizeWidth(attrs.width),
  widthMode: normalizeWidthMode(attrs.widthMode),
  alignment: normalizeAlignment(attrs.alignment),
});
