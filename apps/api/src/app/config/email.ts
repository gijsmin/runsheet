import { parseEmailConfig } from "@/modules/email/config";

/**
 * Transactional email producer config. Reads the `MAIL_*` producer env directly
 * via `parseEmailConfig`; depends on the already-resolved production flag,
 * dashboard origin, and token secret.
 */
export function buildEmail(opts: {
  isProduction: boolean;
  dashboardOrigin: string;
  tokenSecret: string;
}) {
  return parseEmailConfig(process.env, opts);
}
