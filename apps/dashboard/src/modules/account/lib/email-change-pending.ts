export type PendingEmailChange = {
  id: string;
  newEmail: string;
  expiresAt: string | Date;
};

/**
 * Returns the pending email change only when it is still considered active by
 * the client clock — defends the UI against a stale cached `me` payload whose
 * `expiresAt` has passed before the next bootstrap refresh.
 */
export const getActivePendingEmailChange = <T extends PendingEmailChange>(
  pending: T | null | undefined,
  now: Date = new Date(),
): T | null => {
  if (!pending) return null;
  const expiresMs = new Date(pending.expiresAt).getTime();
  if (Number.isNaN(expiresMs)) return null;
  if (expiresMs <= now.getTime()) return null;
  return pending;
};
