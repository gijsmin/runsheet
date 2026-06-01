import { stripUrlQueryAndFragment } from "./url-sanitizer";

export type LoggedRequestLike = {
  id?: unknown;
  method?: unknown;
  url?: unknown;
  originalUrl?: unknown;
  hostname?: unknown;
  host?: unknown;
  remoteAddress?: unknown;
  remotePort?: unknown;
};

export type SanitizedLoggedRequest = {
  id?: unknown;
  method?: unknown;
  url?: unknown;
  originalUrl?: unknown;
  host?: unknown;
  remoteAddress?: unknown;
  remotePort?: unknown;
};

export const sanitizeLoggedRequest = (
  req: LoggedRequestLike,
): SanitizedLoggedRequest => ({
  id: req.id,
  method: req.method,
  url: sanitizeLoggedUrl(req.url),
  originalUrl: sanitizeLoggedUrl(req.originalUrl),
  host: req.hostname ?? req.host,
  remoteAddress: req.remoteAddress,
  remotePort: req.remotePort,
});

const sanitizeLoggedUrl = (value: unknown): unknown => {
  if (typeof value !== "string") return value;
  return stripUrlQueryAndFragment(value);
};
