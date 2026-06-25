import type { TranslationKey } from "@runsheet/i18n";
import {
  listVariablesForType,
  type TemplateType,
  type VariableAvailability,
  type VariableScope,
} from "@runsheet/validation";

type Translate = (key: TranslationKey) => string;

/** Resolved presentation for one variable in the picker. */
export type VariablePresentation = {
  id: string;
  scope: VariableScope;
  key: string;
  availability: VariableAvailability;
  label: string;
};

export type VariableScopeGroup = {
  scope: VariableScope;
  scopeLabel: string;
  entries: VariablePresentation[];
};

const variableLabel = (
  t: Translate,
  scope: VariableScope,
  key: string,
): string => t(`templates.variables.${scope}.${key}` as TranslationKey);

const scopeLabel = (t: Translate, scope: VariableScope): string =>
  // The dot-splitting translator can't reach a dotted leaf key, so the
  // composite custom-field scope maps to a dedicated single-segment key.
  t(
    `templates.scopes.${
      scope === "attendee.customField" ? "customField" : scope
    }` as TranslationKey,
  );

/** Type-scoped, i18n-resolved variable presentations grouped by scope. */
export const buildVariableScopeGroups = (
  templateType: TemplateType,
  t: Translate,
): VariableScopeGroup[] => {
  const groups = new Map<VariableScope, VariablePresentation[]>();
  for (const entry of listVariablesForType(templateType)) {
    const presentation: VariablePresentation = {
      id: `${entry.scope}.${entry.key}`,
      scope: entry.scope,
      key: entry.key,
      availability: entry.availability,
      label: variableLabel(t, entry.scope, entry.key),
    };
    const existing = groups.get(entry.scope);
    if (existing) existing.push(presentation);
    else groups.set(entry.scope, [presentation]);
  }
  return [...groups.entries()].map(([scope, entries]) => ({
    scope,
    scopeLabel: scopeLabel(t, scope),
    entries,
  }));
};

/** Resolves a label for a stored variable token (or a neutral fallback). */
export const resolveVariableLabel = (
  groups: VariableScopeGroup[],
  scope: string,
  key: string,
): string | null => {
  for (const group of groups) {
    const match = group.entries.find(
      (entry) => entry.scope === scope && entry.key === key,
    );
    if (match) return match.label;
    // Dynamic-key scopes (custom fields) match on scope alone.
    const dynamic = group.entries.find(
      (entry) => entry.scope === scope && entry.key === "*",
    );
    if (dynamic) return dynamic.label;
  }
  return null;
};
