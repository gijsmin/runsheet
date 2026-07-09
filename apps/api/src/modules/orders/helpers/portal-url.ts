/**
 * Builds the clean external order-portal URL `/o/{accessKey}` (spec 0032 D2;
 * 0037 URL precedent). The returned string embeds the write-capable bearer
 * key — callers must treat it like the key itself: reveal-only responses, no
 * logs, no activity metadata.
 */
export const buildOrderPortalUrl = (
  externalOrigin: string,
  accessKey: string,
): string => {
  const origin = externalOrigin.trim().replace(/\/+$/, "");
  if (!origin) throw new Error("External origin is not configured");
  if (!accessKey) throw new Error("Order access key is missing");
  return `${origin}/o/${accessKey}`;
};
