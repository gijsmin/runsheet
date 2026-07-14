import { plural } from "@/copy/plural";

export type LogoutRisk =
  | { requiresChoice: false }
  | {
      requiresChoice: true;
      message: string;
    };

/**
 * Logout policy: local work that hasn't reached the server must never disappear
 * silently. With a clean queue logout proceeds after a simple confirm;
 * otherwise the user chooses explicitly between sending, keeping, or discarding.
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
      `${counts.pending} ${plural(counts.pending, "update", "updates")} saved only on this device`,
    );
  }
  if (counts.failed > 0) {
    parts.push(
      `${counts.failed} ${plural(counts.failed, "update that needs", "updates that need")} attention`,
    );
  }
  return {
    requiresChoice: true,
    message: `You have ${parts.join(" and ")} across this account. You can cancel to send them, keep them on this device for the next time you sign in, or discard all downloaded data and unsent changes for this account.`,
  };
};
