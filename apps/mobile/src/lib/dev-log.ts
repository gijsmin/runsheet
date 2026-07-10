/**
 * Development-only structured logger. Values must already be privacy-safe:
 * never pass tokens, passwords, cookies, or attendee personal data.
 */
export const devLog = (
  event: string,
  fields: Record<string, string | number | boolean | null>,
): void => {
  if (__DEV__) {
    console.info(`[runsheet] ${event}`, fields);
  }
};
