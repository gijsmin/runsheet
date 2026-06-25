import type {
  CreateTemplateInput,
  TemplateRecord,
} from "../api/use-template-mutations";

/**
 * Builds a unique name for a duplicated template. Templates are unique per
 * `(event, type, lower(name))`, so the caller passes the names of existing
 * templates of the SAME type; this appends "(copy)", then "(copy 2)", … until
 * it finds a free, case-insensitive name.
 */
export const buildDuplicateName = (
  existingNames: readonly string[],
  baseName: string,
): string => {
  const taken = new Set(existingNames.map((name) => name.trim().toLowerCase()));
  const first = `${baseName} (copy)`;
  if (!taken.has(first.toLowerCase())) return first;

  let counter = 2;
  while (taken.has(`${baseName} (copy ${counter})`.toLowerCase())) counter += 1;
  return `${baseName} (copy ${counter})`;
};

/**
 * Builds the create-mutation input for a client-side duplicate by copying the
 * source template's type, content, and (when set) description + style. There is
 * no dedicated duplicate mutation; the existing `createTemplate` is reused.
 */
export const buildDuplicateInput = (
  source: Pick<
    TemplateRecord,
    "type" | "description" | "content" | "styleConfiguration"
  >,
  name: string,
): CreateTemplateInput => ({
  name,
  type: source.type,
  content: source.content,
  ...(source.description != null ? { description: source.description } : {}),
  ...(source.styleConfiguration != null
    ? { styleConfiguration: source.styleConfiguration }
    : {}),
});
