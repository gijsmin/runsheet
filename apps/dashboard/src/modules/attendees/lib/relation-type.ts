import {
  type AttendeeRelationType,
  attendeeRelationTypeKeys,
} from "@runsheet/validation";

/**
 * Controlled relation-type vocabulary for the related-attendee picker (USER-
 * DIRECTED). The relation is a stable key from `attendeeRelationTypeKeys`
 * (@runsheet/validation), never free text and never a translated label. These
 * pure helpers back the searchable combobox (search by label/key/alias) and the
 * list display (key → translated label); the API only ever receives a key or
 * null. The GraphQL field stays `String`; the key set is app-level, so these
 * helpers narrow an arbitrary string down to the known set at the UI boundary.
 */

/** The known relation-type keys, re-exported as a typed tuple for callers. */
export const relationTypeKeys = attendeeRelationTypeKeys;

/** True when `value` is one of the stable relation-type keys. */
export const isRelationTypeKey = (
  value: string | null | undefined,
): value is AttendeeRelationType =>
  value != null &&
  (attendeeRelationTypeKeys as readonly string[]).includes(value);

/**
 * The i18n key for a relation-type key's translated label
 * (`attendees.relationType.<key>`). Pure (returns a string) so it stays
 * i18n-package-free; callers resolve it via `t(...)`.
 */
export const relationTypeLabelKey = (key: AttendeeRelationType): string =>
  `attendees.relationType.${key}`;

/**
 * Extra free-text spellings operators may type to find a relation. Maps a
 * lowercase alias to its stable key; the label and the key itself are always
 * searchable on top of these (see `relationTypeMatches`). Required aliases per
 * the task: "+1" and "plus one" → `plus_one`.
 */
const RELATION_TYPE_ALIASES: Readonly<Record<string, AttendeeRelationType>> = {
  "+1": "plus_one",
  "plus one": "plus_one",
  "plus-one": "plus_one",
  guardian: "parent_guardian",
  parent: "parent_guardian",
  entourage: "entourage_member",
  crew: "crew_lead",
  security: "security_contact",
  press: "press_contact",
  sponsor: "sponsor_contact",
  speaker: "speaker_contact",
  vip: "vip_host",
};

const normalize = (value: string): string => value.trim().toLowerCase();

/** Replace separators with spaces so "plus_one"/"plus-one" match a "plus one" query. */
const looseKey = (value: string): string =>
  normalize(value).replace(/[_-]+/g, " ");

/**
 * Whether a relation-type `key` matches a free-text `query`, considering the
 * translated `label`, the stable key (with `_`/`-` treated as spaces), and the
 * alias map. An empty query matches everything (the combobox shows the full
 * list). `label` is supplied by the caller so this stays i18n-package-free and
 * unit-testable.
 */
export const relationTypeMatches = (
  key: AttendeeRelationType,
  query: string,
  label: string,
): boolean => {
  const q = normalize(query);
  if (q.length === 0) return true;
  if (normalize(label).includes(q)) return true;
  if (looseKey(key).includes(looseKey(q))) return true;
  const aliasKey = RELATION_TYPE_ALIASES[q];
  if (aliasKey === key) return true;
  // Partial alias typing (e.g. "plu") still surfaces the aliased key.
  return Object.entries(RELATION_TYPE_ALIASES).some(
    ([alias, aliasTarget]) => aliasTarget === key && alias.includes(q),
  );
};

/**
 * The relation-type keys that match a free-text `query`, in canonical order.
 * `label` resolves each key to its translated label for label-based matching.
 * Never returns a value outside `attendeeRelationTypeKeys`.
 */
export const filterRelationTypes = (
  query: string,
  label: (key: AttendeeRelationType) => string,
): AttendeeRelationType[] =>
  attendeeRelationTypeKeys.filter((key) =>
    relationTypeMatches(key, query, label(key)),
  );
