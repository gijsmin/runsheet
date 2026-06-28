/**
 * Builds an attendee's personal external action URL — their briefing page
 * (`{externalOrigin}/b/{accessKey}`). This is the server-managed target injected
 * into an attendee email's action button at send time (never an author href).
 * Throws on a missing origin or access key so a misconfiguration fails loudly
 * rather than queuing a broken link.
 */
export const buildAttendeeActionUrl = (
  externalOrigin: string,
  accessKey: string,
): string => {
  const origin = externalOrigin.trim().replace(/\/+$/, "");
  if (!origin) throw new Error("External origin is not configured");
  if (!accessKey) throw new Error("Attendee access key is missing");
  return `${origin}/b/${accessKey}`;
};
