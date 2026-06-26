import { generateAccessKey } from "@runsheet/auth/access-key";
import type { Attendee, Repositories } from "@runsheet/database";
import { isUniqueViolation, uniqueViolationConstraint } from "@/core/db/errors";

// External access-key collision handling (spec 0037). Every attendee is born
// with an access key, allocated by the schema CSPRNG default at insert. These
// service-layer helpers cover the two collision paths — create and rotate —
// retrying with a fresh key on the (astronomically unlikely ~2^-143) unique
// conflict. Generation itself stays in the schema default / `@runsheet/auth`;
// the raw key is returned where needed so a caller can surface it once, never
// logged.

const MAX_ACCESS_KEY_ATTEMPTS = 5;

/** The partial-unique index guarding the live access key (see schema/attendees). */
const ATTENDEE_ACCESS_KEY_CONSTRAINT = "attendees_access_key_unique";

export type IssuedAccessKey = { attendee: Attendee; accessKey: string };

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
 * Regenerates (rotates) an attendee's external access key, invalidating all prior
 * links. Single atomic single-column write with collision retry. Returns the new
 * raw key to surface exactly once — never log it.
 */
export const regenerateAttendeeAccessKey = (
  repos: Repositories,
  attendeeId: string,
): Promise<IssuedAccessKey> => generateAndStore(repos, attendeeId);
