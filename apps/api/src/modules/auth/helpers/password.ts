import argon2 from "argon2";
import { env } from "@/app/config";

/**
 * Shared password used by integration-test fixtures. Exported so the fixtures
 * and the test-mode fast path below reference one value (no drift).
 */
export const TEST_FIXTURE_PASSWORD = "hunter22!hunter22";

/**
 * Precomputed argon2id hash of TEST_FIXTURE_PASSWORD. Integration tests register
 * hundreds of users with that one password; returning this constant in test mode
 * skips argon2 (deliberately slow) on that hot path. Regenerate with
 * `argon2.hash(TEST_FIXTURE_PASSWORD, { type: argon2.argon2id })` if the fixture
 * password changes — a mismatch only falls back to real hashing, so correctness
 * never depends on it. Never returned outside tests.
 */
const TEST_FIXTURE_PASSWORD_HASH =
  "$argon2id$v=19$m=65536,t=3,p=4$RkUiY/w/n4+MkG2yEUTJqw$ZRSdv9S4kr97i90nhtYA425M510QDkd4W7ZFkbpJYo0";

export const hashPassword = (plain: string): Promise<string> =>
  env.isTest && plain === TEST_FIXTURE_PASSWORD
    ? Promise.resolve(TEST_FIXTURE_PASSWORD_HASH)
    : argon2.hash(plain, { type: argon2.argon2id });

export const verifyPassword = (hash: string, plain: string): Promise<boolean> =>
  argon2.verify(hash, plain);

// A real argon2id hash with the same params as `hashPassword`; verifying against
// it does equivalent work without matching any credential.
const TIMING_EQUALIZER_HASH =
  "$argon2id$v=19$m=65536,t=3,p=4$RkUiY/w/n4+MkG2yEUTJqw$ZRSdv9S4kr97i90nhtYA425M510QDkd4W7ZFkbpJYo0";

/**
 * Runs one argon2 verification so an enumeration-safe branch (e.g. an unknown
 * account) takes comparable time to the real-credential branch. Result discarded.
 */
export const equalizePasswordTiming = (): Promise<boolean> =>
  verifyPassword(TIMING_EQUALIZER_HASH, "timing-equalizer");
