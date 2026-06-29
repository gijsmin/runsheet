/**
 * The resolved, safe, typed template render model (spec 0037) — re-exported from
 * `@runsheet/template-renderer`, the single source of truth shared with
 * `apps/external` (public briefing page) and the dashboard preview so the
 * renderers cannot drift. `build-model.ts` produces these types; the email
 * HTML/text serializer and the public/preview surfaces consume them.
 *
 * What crosses the wire: variables substituted into text, conditionals evaluated
 * (hidden subtrees omitted), media resolved to time-bounded `{url, expiresAt}` (or
 * dropped), and dynamic/smart blocks carrying validated config only. No raw HTML;
 * no unresolved refs; no storage keys.
 */
export type * from "@runsheet/template-renderer";
