import { randomUUID } from "node:crypto";

export const REQUEST_ID_HEADER = "x-request-id";

export const readRequestId = (
  header: string | string[] | undefined,
): string | undefined => {
  if (typeof header === "string" && header.length > 0) return header;
  if (Array.isArray(header) && header.length > 0 && header[0]) return header[0];
  return undefined;
};

export const createRequestId = (): string => randomUUID();
