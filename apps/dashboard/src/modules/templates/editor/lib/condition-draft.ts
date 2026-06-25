import type {
  Condition,
  ConditionValue,
  ConditionValueKind,
} from "@runsheet/validation";

/** An empty operand of the given kind — the starting value when an operator is
 *  picked (presence operators are immediately complete; the rest need input). */
export const emptyValueFor = (kind: ConditionValueKind): ConditionValue => {
  switch (kind) {
    case "none":
      return { kind: "none" };
    case "text":
      return { kind: "text", text: "" };
    case "enum":
      return { kind: "enum", value: "" };
    case "enumList":
      return { kind: "enumList", values: [] };
    case "id":
      return { kind: "id", id: "" };
    case "idList":
      return { kind: "idList", ids: [] };
  }
};

/**
 * Local, UI-only draft rows for the condition builder. A row is editable in any
 * partial state, but only COMPLETE rows are serialized into the block's
 * `conditions` attribute — the document never stores a malformed condition, and
 * an in-progress row simply isn't applied until it is finished.
 */
export type ConditionDraftRow = {
  /** UI-only stable identity (never persisted). */
  key: string;
  source: string;
  field: string;
  operator: string;
  /** `null` until an operator (and thus a value kind) is chosen. */
  value: ConditionValue | null;
};

/** Whether a draft row's operand is filled in for its kind. */
const hasValue = (value: ConditionValue): boolean => {
  switch (value.kind) {
    case "none":
      return true;
    case "text":
      return value.text.trim().length > 0;
    case "enum":
      return value.value.length > 0;
    case "enumList":
      return value.values.length > 0;
    case "id":
      return value.id.length > 0;
    case "idList":
      return value.ids.length > 0;
  }
};

/** A row is complete once field, operator, and a valid operand are all present. */
export const isRowComplete = (row: ConditionDraftRow): boolean =>
  row.source.length > 0 &&
  row.field.length > 0 &&
  row.operator.length > 0 &&
  row.value !== null &&
  hasValue(row.value);

/** A complete row as a persisted condition, or `null` if still incomplete. */
export const rowToCondition = (row: ConditionDraftRow): Condition | null =>
  isRowComplete(row) && row.value !== null
    ? {
        source: row.source,
        field: row.field,
        operator: row.operator,
        value: row.value,
      }
    : null;

/** Seed a draft row from a stored condition. */
export const conditionToRow = (
  condition: Condition,
  key: string,
): ConditionDraftRow => ({
  key,
  source: condition.source,
  field: condition.field,
  operator: condition.operator,
  value: condition.value,
});

/** Only the complete rows, as the conditions to persist (drops drafts). */
export const completeConditions = (rows: ConditionDraftRow[]): Condition[] =>
  rows
    .map(rowToCondition)
    .filter((value): value is Condition => value !== null);

/** Whether any row is started but not yet complete (drives the save warning). */
export const hasIncompleteRow = (rows: ConditionDraftRow[]): boolean =>
  rows.some((row) => !isRowComplete(row));
