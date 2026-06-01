/**
 * Public message API. Paraglide already exposes every message as the `m` namespace in
 * the generated `messages.js`; re-export it so consumers import a clean, paraglide-free
 * path:
 *
 *   import { m } from "@runsheet/i18n2/messages";
 *   m.web_hero_title({}, { locale });
 *
 * For maximum tree-shaking, the per-message functions are also available directly via
 * `@runsheet/i18n2/messages-native` (Paraglide compiles one module per message).
 */
export { m } from "./paraglide/messages.js";
