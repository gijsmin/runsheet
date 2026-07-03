/**
 * Public message API. Paraglide already exposes every message as the `m` namespace in
 * the generated `messages.js`; re-export it so consumers import a clean, paraglide-free
 * path:
 *
 *   import { m } from "@runsheet/i18n2/messages";
 *   m.web_hero_title({}, { locale });
 */
export { m } from "./paraglide/messages.js";
