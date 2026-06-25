/**
 * Runtime configuration for the external app. `VITE_API_URL` is the **base**
 * API origin (no trailing slash, no path); the briefing client appends the
 * resolve path. Defaults to the local API in dev. Only `VITE_`-prefixed values
 * are inlined into the public bundle — never put secrets here.
 */
const RAW_API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

/** The API origin with any trailing slashes stripped. */
export const apiBaseUrl = RAW_API_URL.replace(/\/+$/, "");
