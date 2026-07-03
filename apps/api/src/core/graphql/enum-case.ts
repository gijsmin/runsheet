/**
 * DB enums are stored lowercase (snake_case); the GraphQL schema mirrors each
 * one in SCREAMING_SNAKE_CASE. The mapping is always a pure ASCII case flip, so
 * these two helpers replace the per-enum `switch` converters.
 *
 * The typed one-line aliases in each module's `graphql-enums.ts` keep the
 * DB↔GraphQL contract compile-checked: if a DB enum gains a member whose
 * uppercase form isn't in the GraphQL enum (or vice versa), the alias's return
 * type stops being assignable and the build fails — the same safety the old
 * exhaustive switches gave, without the hand-written case arms.
 *
 * `toUpperCase`/`toLowerCase` (not the `toLocale*` variants) are used
 * deliberately: they apply the locale-invariant Unicode case mapping, so ASCII
 * enum values convert identically on every host.
 */
export const toGqlEnum = <T extends string>(value: T): Uppercase<T> =>
  value.toUpperCase() as Uppercase<T>;

export const fromGqlEnum = <T extends string>(value: T): Lowercase<T> =>
  value.toLowerCase() as Lowercase<T>;
