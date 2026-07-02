import { randomUUID } from "node:crypto";

export const REQUEST_ID_HEADER = "x-request-id";

export const readRequestId = (
  header: string | string[] | undefined,
): string | undefined => {
  const value = Array.isArray(header) ? header[0] : header;
  return value || undefined;
};

export const createRequestId = (): string => randomUUID();
