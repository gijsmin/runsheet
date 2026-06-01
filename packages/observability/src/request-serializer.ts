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
  const queryStart = value.indexOf("?");
  const fragmentStart = value.indexOf("#");
  const cutAt = [queryStart, fragmentStart]
    .filter((index) => index !== -1)
    .sort((left, right) => left - right)[0];
  return cutAt === undefined ? value : value.slice(0, cutAt);
};
