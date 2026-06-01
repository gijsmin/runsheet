/**
 * Server-only entry. `paraglideMiddleware` resolves the request locale (URL strategy)
 * and runs the downstream handler inside an AsyncLocalStorage context, so `getLocale()`
 * — and therefore every `m.*()` call — returns the right locale per request without a
 * per-call `{ locale }` argument, safely under concurrent SSR/prerender.
 */
export { paraglideMiddleware } from "./paraglide/server.js";
