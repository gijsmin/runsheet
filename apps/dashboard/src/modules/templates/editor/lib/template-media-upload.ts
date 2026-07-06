import { fileDownloadMetadataLabel } from "@runsheet/template-renderer";

const TEMPLATE_IMAGE_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

const TEMPLATE_DOCUMENT_MIME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.oasis.opendocument.text",
  "application/vnd.oasis.opendocument.spreadsheet",
  "application/vnd.oasis.opendocument.presentation",
  "text/calendar",
] as const;

const TEMPLATE_IMAGE_EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp"] as const;
const TEMPLATE_DOCUMENT_EXTENSIONS = [
  ".pdf",
  ".docx",
  ".xlsx",
  ".pptx",
  ".odt",
  ".ods",
  ".odp",
  ".ics",
] as const;

const MIME_BY_EXTENSION: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  odt: "application/vnd.oasis.opendocument.text",
  ods: "application/vnd.oasis.opendocument.spreadsheet",
  odp: "application/vnd.oasis.opendocument.presentation",
  ics: "text/calendar",
};

const TEMPLATE_UPLOAD_MIME_TYPES: ReadonlySet<string> = new Set([
  ...TEMPLATE_IMAGE_MIME_TYPES,
  ...TEMPLATE_DOCUMENT_MIME_TYPES,
]);

export const TEMPLATE_IMAGE_ACCEPT = [
  ...TEMPLATE_IMAGE_MIME_TYPES,
  ...TEMPLATE_IMAGE_EXTENSIONS,
].join(",");

export const TEMPLATE_FILE_DOWNLOAD_ACCEPT = [
  ...TEMPLATE_DOCUMENT_MIME_TYPES,
  ...TEMPLATE_DOCUMENT_EXTENSIONS,
].join(",");

const extensionFromName = (name: string): string | null => {
  const index = name.lastIndexOf(".");
  if (index <= 0 || index === name.length - 1) return null;
  return name.slice(index + 1).toLowerCase();
};

export const mimeTypeFromExtension = (name: string): string | null => {
  const extension = extensionFromName(name);
  return extension ? (MIME_BY_EXTENSION[extension] ?? null) : null;
};

export const contentTypeForTemplateUpload = ({
  name,
  type,
}: Pick<File, "name" | "type">): string => {
  if (TEMPLATE_UPLOAD_MIME_TYPES.has(type)) return type;
  return mimeTypeFromExtension(name) ?? type;
};

export const formatTemplateFileMetadata = (file: {
  name?: string | null | undefined;
  mimeType?: string | null | undefined;
  sizeBytes?: number | null | undefined;
}): string => fileDownloadMetadataLabel(file);
