import { Readable } from "node:stream";
import type {
  CreatePresignedPutUrlInput,
  CreatePresignedPutUrlResult,
  HeadObjectResult,
  StorageMetadata,
  StorageProvider,
} from "@/core/storage/storage.types";

type StoredObject = {
  body: Buffer;
  contentType: string;
  metadata: StorageMetadata;
};

export type InMemoryStorageProvider = StorageProvider & {
  putObject: (args: {
    key: string;
    body: Buffer | string;
    contentType: string;
    metadata?: StorageMetadata;
  }) => Promise<void>;
  getObject: (key: string) => StoredObject | undefined;
  failDeleteForKey: (key: string) => void;
  clear: () => void;
};

export const createInMemoryStorageProvider = (
  options: {
    bucket?: string;
    uploadTtlSeconds?: number;
    maxBytes?: number;
    publicBaseUrl?: string | null;
  } = {},
): InMemoryStorageProvider => {
  const objects = new Map<string, StoredObject>();
  const deleteFailures = new Set<string>();
  const bucket = options.bucket ?? "test-bucket";
  const publicBaseUrl =
    options.publicBaseUrl === undefined
      ? "https://files.test"
      : options.publicBaseUrl;

  const provider: InMemoryStorageProvider = {
    provider: "s3",
    bucket,
    isConfigured: true,
    uploadTtlSeconds: options.uploadTtlSeconds ?? 600,
    maxBytes: options.maxBytes ?? 5_242_880,
    publicBaseUrl,
    getPublicUrl: (key: string): string | null =>
      publicBaseUrl ? `${publicBaseUrl}/${key}` : null,

    createPresignedPutUrl: async (
      input: CreatePresignedPutUrlInput,
    ): Promise<CreatePresignedPutUrlResult> => ({
      url: `https://storage.test/${encodeURIComponent(input.key)}`,
      method: "PUT",
      headers: [
        { name: "Content-Type", value: input.contentType },
        ...Object.entries(input.metadata).map(([name, value]) => ({
          name: `x-amz-meta-${name}`,
          value,
        })),
      ],
      expiresAt: new Date(Date.now() + input.expiresIn * 1000),
    }),

    headObject: async ({ key }): Promise<HeadObjectResult> => {
      const object = objects.get(key);
      if (!object) return { exists: false };
      return {
        exists: true,
        contentLength: object.body.byteLength,
        contentType: object.contentType,
        metadata: object.metadata,
      };
    },

    getObjectStream: async ({ key, range }) => {
      const object = objects.get(key);
      if (!object) {
        return Readable.from(Buffer.alloc(0));
      }
      const body = range
        ? object.body.subarray(range.start, range.end + 1)
        : object.body;
      return Readable.from(body);
    },

    deleteObject: async ({ key }): Promise<void> => {
      if (deleteFailures.has(key)) throw new Error("delete failed");
      objects.delete(key);
    },

    putObject: async ({ key, body, contentType, metadata = {} }) => {
      objects.set(key, {
        body: Buffer.isBuffer(body) ? body : Buffer.from(body),
        contentType,
        metadata: normalizeMetadata(metadata),
      });
    },

    getObject: (key: string) => objects.get(key),

    failDeleteForKey: (key: string) => {
      deleteFailures.add(key);
    },

    clear: () => {
      objects.clear();
      deleteFailures.clear();
    },
  };

  return provider;
};

export const pngBytes = (): Buffer =>
  Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=",
    "base64",
  );

/** Minimal valid JPEG header (SOI + JFIF APP0) — detected as image/jpeg. */
export const jpegBytes = (): Buffer =>
  Buffer.from([
    0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
    0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00,
  ]);

/** Minimal RIFF/WEBP container header — detected as image/webp. */
export const webpBytes = (): Buffer =>
  Buffer.concat([
    Buffer.from("RIFF"),
    Buffer.from([0x1a, 0x00, 0x00, 0x00]),
    Buffer.from("WEBP"),
    Buffer.from("VP8 "),
    Buffer.from([0x0e, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]),
  ]);

/** GIF89a header — a real image type, but not in the avatar/file allow-list. */
export const gifBytes = (): Buffer =>
  Buffer.from([
    0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x01, 0x00, 0x01, 0x00, 0x00, 0x00,
    0x00,
  ]);

/** SVG markup — text, not an allowed binary image type. */
export const svgBytes = (): Buffer =>
  Buffer.from(
    '<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"></svg>',
    "utf8",
  );

/** Minimal PDF header/body — detected as application/pdf. */
export const pdfBytes = (): Buffer =>
  Buffer.from(
    "%PDF-1.7\n%\xe2\xe3\xcf\xd3\n1 0 obj\n<<>>\nendobj\n%%EOF\n",
    "binary",
  );

/** Minimal iCalendar payload — detected as text/calendar. */
export const icsBytes = (): Buffer =>
  Buffer.from(
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Runsheet//Upload Test//EN",
      "BEGIN:VEVENT",
      "UID:test@example.test",
      "DTSTAMP:20260101T000000Z",
      "END:VEVENT",
      "END:VCALENDAR",
      "",
    ].join("\r\n"),
    "utf8",
  );

export const docxBytes = (): Buffer =>
  zipBytes([
    {
      name: "[Content_Types].xml",
      data: contentTypesXml(
        "/word/document.xml",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml",
      ),
    },
    {
      name: "word/document.xml",
      data: '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"/>',
    },
  ]);

export const xlsxBytes = (): Buffer =>
  zipBytes([
    {
      name: "[Content_Types].xml",
      data: contentTypesXml(
        "/xl/workbook.xml",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml",
      ),
    },
    {
      name: "xl/workbook.xml",
      data: '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"/>',
    },
  ]);

export const pptxBytes = (): Buffer =>
  zipBytes([
    {
      name: "[Content_Types].xml",
      data: contentTypesXml(
        "/ppt/presentation.xml",
        "application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml",
      ),
    },
    {
      name: "ppt/presentation.xml",
      data: '<p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"/>',
    },
  ]);

export const macroOfficeBytes = (): Buffer =>
  zipBytes([
    {
      name: "[Content_Types].xml",
      data: contentTypesXml(
        "/word/document.xml",
        "application/vnd.ms-word.document.macroEnabled.main+xml",
      ),
    },
    { name: "word/document.xml", data: "<w:document/>" },
  ]);

export const odtBytes = (): Buffer =>
  openDocumentBytes("application/vnd.oasis.opendocument.text");

export const odsBytes = (): Buffer =>
  openDocumentBytes("application/vnd.oasis.opendocument.spreadsheet");

export const odpBytes = (): Buffer =>
  openDocumentBytes("application/vnd.oasis.opendocument.presentation");

export const zipArchiveBytes = (): Buffer =>
  zipBytes([
    { name: "readme.txt", data: "plain zip archives are not allowed" },
  ]);

const normalizeMetadata = (metadata: StorageMetadata): StorageMetadata =>
  Object.fromEntries(
    Object.entries(metadata).map(([key, value]) => [key.toLowerCase(), value]),
  );

type ZipEntry = { name: string; data: string | Buffer };

const contentTypesXml = (partName: string, contentType: string): string =>
  `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Override PartName="${partName}" ContentType="${contentType}"/></Types>`;

const openDocumentBytes = (mimeType: string): Buffer =>
  zipBytes([
    { name: "mimetype", data: mimeType },
    {
      name: "content.xml",
      data: '<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0"/>',
    },
  ]);

const crcTable = new Uint32Array(256).map((_, index) => {
  let current = index;
  for (let bit = 0; bit < 8; bit += 1) {
    current = current & 1 ? 0xedb88320 ^ (current >>> 1) : current >>> 1;
  }
  return current >>> 0;
});

const crc32 = (body: Buffer): number => {
  let current = 0xffffffff;
  for (const byte of body) {
    current = (crcTable[(current ^ byte) & 0xff] ?? 0) ^ (current >>> 8);
  }
  return (current ^ 0xffffffff) >>> 0;
};

const u16 = (value: number): Buffer => {
  const out = Buffer.alloc(2);
  out.writeUInt16LE(value);
  return out;
};

const u32 = (value: number): Buffer => {
  const out = Buffer.alloc(4);
  out.writeUInt32LE(value >>> 0);
  return out;
};

const zipBytes = (entries: ZipEntry[]): Buffer => {
  const localEntries: Buffer[] = [];
  const centralEntries: Buffer[] = [];
  let offset = 0;
  // 2026-01-01 00:00:00 in DOS date/time fields.
  const time = 0;
  const date = ((2026 - 1980) << 9) | (1 << 5) | 1;

  for (const entry of entries) {
    const name = Buffer.from(entry.name, "utf8");
    const data = Buffer.isBuffer(entry.data)
      ? entry.data
      : Buffer.from(entry.data, "utf8");
    const crc = crc32(data);
    const local = Buffer.concat([
      u32(0x04034b50),
      u16(20),
      u16(0),
      u16(0),
      u16(time),
      u16(date),
      u32(crc),
      u32(data.byteLength),
      u32(data.byteLength),
      u16(name.byteLength),
      u16(0),
      name,
      data,
    ]);
    localEntries.push(local);
    centralEntries.push(
      Buffer.concat([
        u32(0x02014b50),
        u16(20),
        u16(20),
        u16(0),
        u16(0),
        u16(time),
        u16(date),
        u32(crc),
        u32(data.byteLength),
        u32(data.byteLength),
        u16(name.byteLength),
        u16(0),
        u16(0),
        u16(0),
        u16(0),
        u32(0),
        u32(offset),
        name,
      ]),
    );
    offset += local.byteLength;
  }

  const central = Buffer.concat(centralEntries);
  return Buffer.concat([
    ...localEntries,
    central,
    u32(0x06054b50),
    u16(0),
    u16(0),
    u16(entries.length),
    u16(entries.length),
    u32(central.byteLength),
    u32(offset),
    u16(0),
  ]);
};
