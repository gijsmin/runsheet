import { generateAccessKey } from "@runsheet/auth/access-key";
import type { Attendee, Repositories } from "@runsheet/database";
import { isUniqueViolation } from "@/core/db/errors";

// External briefing access-key issuance (spec 0037). Generation + collision retry
// live here at the service layer (mirroring invitation-token issuance), not in the
// repository: the repo only stores the key via `setAccessKey`. The raw key is
// returned so the caller can surface it exactly once — it is never logged.

const MAX_ACCESS_KEY_ATTEMPTS = 5;

export type IssuedAccessKey = { attendee: Attendee; accessKey: string };

const generateAndStore = async (
  repos: Repositories,
  attendeeId: string,
): Promise<IssuedAccessKey> => {
  let lastError: unknown;
  for (let attempt = 0; attempt < MAX_ACCESS_KEY_ATTEMPTS; attempt++) {
    const accessKey = generateAccessKey();
    try {
      const attendee = await repos.attendees.setAccessKey({
        id: attendeeId,
        accessKey,
      });
      return { attendee, accessKey };
    } catch (error) {
      // A 24-char [A-Za-z0-9] collision is astronomically unlikely (~2^-143);
      // retry generation rather than overwrite. Any other error propagates.
      if (!isUniqueViolation(error)) throw error;
      lastError = error;
    }
  }
  throw lastError ?? new Error("Failed to allocate a unique access key");
};

/**
 * Issues a fresh external access key for an attendee that has none yet (first
 * "Generate link"). At this layer issue and regenerate are the same atomic
 * single-column write with collision retry; the issue-vs-regenerate intent,
 * permission, and activity are enforced by the GraphQL mutation (task 08).
 * Returns the raw key to surface exactly once — never log it.
 */
export const issueAttendeeAccessKey = (
  repos: Repositories,
  attendeeId: string,
): Promise<IssuedAccessKey> => generateAndStore(repos, attendeeId);

/**
 * Regenerates (rotates) an attendee's external access key, invalidating all prior
 * links. Same atomic write + collision retry as issuance. Returns the new raw key
 * to surface exactly once — never log it.
 */
export const regenerateAttendeeAccessKey = (
  repos: Repositories,
  attendeeId: string,
): Promise<IssuedAccessKey> => generateAndStore(repos, attendeeId);
