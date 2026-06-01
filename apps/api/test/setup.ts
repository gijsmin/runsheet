// Safe defaults for unit and integration tests.
// Real DB tests pick up TEST_DATABASE_URL; the rest run without a DB.

import { workerDatabaseUrl } from "./helpers/worker-db";

try {
  process.loadEnvFile?.(".env.test");
} catch {
  // .env.test is optional; the ??= defaults below cover anything required.
}

process.env.NODE_ENV ??= "test";
process.env.DASHBOARD_ORIGIN ??= "http://localhost:3300";
process.env.TOKEN_SECRET ??= "test-secret-test-secret-test-secret-test"; // 40 chars
process.env.MAIL_PUBLIC_API_ORIGIN ??= "http://localhost:3000";
process.env.STRIPE_SECRET_KEY ??= "sk_test_test-secret";
process.env.STRIPE_WEBHOOK_SECRET ??= "whsec_test-secret";
process.env.STRIPE_PRICE_PRO_MONTHLY ??= "price_test_pro_monthly";
process.env.STRIPE_PRICE_PRO_YEARLY ??= "price_test_pro_yearly";
process.env.STRIPE_PRICE_SCALE_MONTHLY ??= "price_test_scale_monthly";
process.env.STRIPE_PRICE_SCALE_YEARLY ??= "price_test_scale_yearly";

// Database-per-worker: when the integration config is active (TEST_DB_PER_WORKER),
// point this worker at its own database (created by global-setup) so the per-test
// TRUNCATE in one worker can't disturb another. Derive from a captured base URL so
// re-running this file per test file never double-suffixes the database name.
if (process.env.TEST_DB_PER_WORKER) {
  // Capture the base URL once; later files in the same worker reuse it so the
  // worker suffix isn't appended twice.
  process.env.TEST_DATABASE_BASE_URL ??= process.env.TEST_DATABASE_URL ?? "";
  const baseUrl = process.env.TEST_DATABASE_BASE_URL;
  if (baseUrl) {
    const workerUrl = workerDatabaseUrl(
      baseUrl,
      process.env.VITEST_POOL_ID ?? "1",
    );
    // Set both: CI pre-sets DATABASE_URL to the base DB, which would otherwise
    // bypass the mirror below and leave every worker on the shared base DB.
    process.env.TEST_DATABASE_URL = workerUrl;
    process.env.DATABASE_URL = workerUrl;
  }
}

// Ensure DATABASE_URL is unset by default (tests opt in via TEST_DATABASE_URL).
if (process.env.DATABASE_URL === "") {
  delete process.env.DATABASE_URL;
}

// DB-integration tests opt in via TEST_DATABASE_URL. Mirror it onto
// DATABASE_URL here so config.ts (parsed at module load) sees the URL.
if (process.env.TEST_DATABASE_URL && !process.env.DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
}
