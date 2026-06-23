import type {
  Condition,
  ConditionLogic,
  ConditionValue,
} from "@runsheet/validation";
import {
  type ConditionFieldOption,
  type ConditionSourceGroup,
  findConditionField,
  findConditionOperator,
} from "../registries/template-condition-catalog";

/**
 * Human-readable summaries of a visibility rule's conditions, resolved purely
 * from the (already i18n-labelled) catalog — no React, no i18n import — so it is
 * unit-testable and shared by the in-canvas header chip and the builder preview.
 * Conditions store references; labels are looked up here, with a neutral
 * fallback when a referenced item/guestlist/custom-field no longer exists.
 */

export type ConditionChip = {
  fieldLabel: string;
  operatorLabel: string;
  /** `null` for presence operators (exists / not_exists) which carry no operand. */
  valueLabel: string | null;
};

export type ConditionSummaryLabels = {
  /** Shown when there are no conditions. */
  alwaysShown: string;
  /** Joiner for `logic: "all"` (e.g. "and"). */
  joinAll: string;
  /** Joiner for `logic: "any"` (e.g. "or"). */
  joinAny: string;
  /** Stand-in when a referenced id/option is no longer in the catalog. */
  missingValue: string;
};

const optionLabel = (
  field: ConditionFieldOption | undefined,
  value: string,
): string | undefined =>
  field?.valueOptions.find((option) => option.value === value)?.label;

/** The operand label for one condition value, or `null` for presence operators. */
const resolveValueLabel = (
  field: ConditionFieldOption | undefined,
  value: ConditionValue,
  missing: string,
): string | null => {
  switch (value.kind) {
    case "none":
      return null;
    case "text":
      return value.text;
    case "enum":
      // Enum values are readable tokens (e.g. "APPROVED"); fall back to the raw
      // value so a not-yet-labelled option still reads sensibly.
      return optionLabel(field, value.value) ?? value.value;
    case "enumList":
      return value.values
        .map((entry) => optionLabel(field, entry) ?? entry)
        .join(", ");
    case "id":
      // Ids are opaque, so an unresolved reference shows the neutral fallback.
      return optionLabel(field, value.id) ?? missing;
    case "idList":
      return value.ids
        .map((entry) => optionLabel(field, entry) ?? missing)
        .join(", ");
  }
};

/** Resolve each condition to its display labels (field, operator, value). */
export const buildConditionChips = (
  conditions: Condition[],
  catalog: ConditionSourceGroup[],
  missingValue: string,
): ConditionChip[] =>
  conditions.map((condition) => {
    const field = findConditionField(
      catalog,
      condition.source,
      condition.field,
    );
    return {
      fieldLabel: field?.label ?? condition.field,
      operatorLabel:
        findConditionOperator(field, condition.operator)?.label ??
        condition.operator,
      valueLabel: resolveValueLabel(field, condition.value, missingValue),
    };
  });

/** One-line summary of a rule ("Always shown" when empty), joined by logic. */
export const summarizeConditions = (
  conditions: Condition[],
  logic: ConditionLogic,
  catalog: ConditionSourceGroup[],
  labels: ConditionSummaryLabels,
): string => {
  if (conditions.length === 0) return labels.alwaysShown;
  const phrases = buildConditionChips(
    conditions,
    catalog,
    labels.missingValue,
  ).map((chip) =>
    chip.valueLabel === null
      ? `${chip.fieldLabel} ${chip.operatorLabel}`
      : `${chip.fieldLabel} ${chip.operatorLabel} ${chip.valueLabel}`,
  );
  const joiner = logic === "any" ? labels.joinAny : labels.joinAll;
  return phrases.join(` ${joiner} `);
};
