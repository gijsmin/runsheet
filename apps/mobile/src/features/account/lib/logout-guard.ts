export type LogoutRisk =
  | { requiresChoice: false }
  | {
      requiresChoice: true;
      message: string;
    };

/**
 * Logout policy: pending or failed local work must never disappear silently.
 * With a clean queue logout proceeds after a simple confirm; otherwise the
 * user chooses explicitly between syncing, keeping, or discarding.
 */
export const describeLogoutRisk = (counts: {
  pending: number;
  failed: number;
}): LogoutRisk => {
  const total = counts.pending + counts.failed;
  if (total === 0) return { requiresChoice: false };
  const parts: string[] = [];
  if (counts.pending > 0) {
    parts.push(
      `${counts.pending} change${counts.pending === 1 ? "" : "s"} waiting to be saved online`,
    );
  }
  if (counts.failed > 0) {
    parts.push(
      `${counts.failed} change${counts.failed === 1 ? "" : "s"} that couldn't be saved`,
    );
  }
  return {
    requiresChoice: true,
    message: `You have ${parts.join(" and ")} across this account. You can cancel to save them, keep them on this device for the next time you sign in, or discard all downloaded data and unsaved changes for this account.`,
  };
};
