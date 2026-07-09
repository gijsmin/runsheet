import { generateAccessKey } from "@runsheet/auth/access-key";
import type { Repositories } from "@runsheet/database";

/**
 * Generates and stores the portal access key, retrying once on the
 * partial-unique collision (attendee-key precedent) — never silently
 * overwrites a colliding key. Replacing the key atomically invalidates every
 * previously shared link.
 */
export const storeFreshAccessKey = async (
  repos: Repositories,
  args: { orderId: string; actorUserId: string },
): Promise<string> => {
  for (let attempt = 0; ; attempt++) {
    const accessKey = generateAccessKey();
    try {
      await repos.orders.setAccessKey({
        id: args.orderId,
        accessKey,
        updatedBy: args.actorUserId,
      });
      return accessKey;
    } catch (err) {
      if (attempt === 1) throw err;
    }
  }
};
