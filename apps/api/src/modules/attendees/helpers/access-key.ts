import { uniqueViolationConstraint } from "@/core/db/errors";

// Every attendee is born with an external access key, allocated by the schema
// CSPRNG default at insert; this retries create on the astronomically unlikely
// (~2^-143) unique conflict so a fresh key is generated.

const MAX_ACCESS_KEY_ATTEMPTS = 5;

/** The partial-unique index guarding the live access key (see schema/attendees). */
const ATTENDEE_ACCESS_KEY_CONSTRAINT = "attendees_access_key_unique";

/**
 * Runs an attendee-creating operation whose access key comes from the schema
 * default, retrying the whole operation on an access-key unique collision (a
 * fresh key is generated each attempt). Only retries that specific constraint —
 * any other error (including an unrelated unique conflict in the same
 * transaction) propagates immediately.
 */
export const createWithUniqueAccessKey = async <T>(
  run: () => Promise<T>,
): Promise<T> => {
  let lastError: unknown;
  for (let attempt = 0; attempt < MAX_ACCESS_KEY_ATTEMPTS; attempt++) {
    try {
      return await run();
    } catch (error) {
      if (uniqueViolationConstraint(error) !== ATTENDEE_ACCESS_KEY_CONSTRAINT) {
        throw error;
      }
      lastError = error;
    }
  }
  throw lastError ?? new Error("Failed to allocate a unique access key");
};
