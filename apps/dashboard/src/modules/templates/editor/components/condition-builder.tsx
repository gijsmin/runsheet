import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
import { SegmentedControl } from "@runsheet/ui/components/forms/segmented-control";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  CONDITIONAL_RULE_VERSION,
  type Condition,
  type ConditionLogic,
} from "@runsheet/validation";
import type { Editor } from "@tiptap/react";
import { PlusIcon } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import type { SelectedBlock } from "../core/editor-state";
import {
  type ConditionDraftRow,
  completeConditions,
  conditionToRow,
  hasIncompleteRow,
} from "../lib/condition-draft";
import { summarizeConditions } from "../lib/condition-summary";
import type { ConditionSourceGroup } from "../registries/template-condition-catalog";
import { ConditionRow } from "./condition-row";

const asLogic = (value: unknown): ConditionLogic =>
  value === "any" ? "any" : "all";

const seedConditions = (value: unknown): Condition[] =>
  Array.isArray(value) ? (value as Condition[]) : [];

/**
 * The visibility-rule authoring form, rendered inside the block config surface.
 *
 * Rows are LOCAL draft state: any partial row is editable, but only complete
 * rows are written into the block's `conditions` attribute (via a precise
 * `setNodeAttribute` at the block's position — no `focus()`, so the dialog's own
 * inputs keep focus). The document therefore never holds a malformed condition;
 * an unfinished row shows a warning and simply isn't applied yet. Seeded once
 * from the block's attributes — the parent keys this by block position so it
 * re-seeds when a different visibility rule is configured.
 */
export const ConditionBuilder = ({
  editor,
  selected,
  catalog,
  disabled,
}: {
  editor: Editor;
  selected: SelectedBlock;
  catalog: ConditionSourceGroup[];
  disabled: boolean;
}) => {
  const t = useTranslation();
  const keyCounter = useRef(0);
  const nextKey = () => `row-${keyCounter.current++}`;

  const [rows, setRows] = useState<ConditionDraftRow[]>(() =>
    seedConditions(selected.attrs.conditions).map((condition) =>
      conditionToRow(condition, nextKey()),
    ),
  );
  const [logic, setLogic] = useState<ConditionLogic>(() =>
    asLogic(selected.attrs.logic),
  );

  const { pos } = selected;
  const commit = useCallback(
    (nextRows: ConditionDraftRow[], nextLogic: ConditionLogic) => {
      const conditions = completeConditions(nextRows);
      editor
        .chain()
        .command(({ tr }) => {
          const node = tr.doc.nodeAt(pos);
          if (node?.type.name !== "conditional_content") return false;
          tr.setNodeAttribute(pos, "version", CONDITIONAL_RULE_VERSION);
          tr.setNodeAttribute(pos, "logic", nextLogic);
          tr.setNodeAttribute(pos, "conditions", conditions);
          return true;
        })
        .run();
    },
    [editor, pos],
  );

  const applyRows = (next: ConditionDraftRow[]) => {
    setRows(next);
    commit(next, logic);
  };
  const updateRow = (key: string, nextRow: ConditionDraftRow) =>
    applyRows(rows.map((row) => (row.key === key ? nextRow : row)));
  const removeRow = (key: string) =>
    applyRows(rows.filter((row) => row.key !== key));
  const addRow = () =>
    applyRows([
      ...rows,
      { key: nextKey(), source: "", field: "", operator: "", value: null },
    ]);
  const changeLogic = (next: ConditionLogic) => {
    setLogic(next);
    commit(rows, next);
  };

  const incomplete = hasIncompleteRow(rows);
  const summary = summarizeConditions(
    completeConditions(rows),
    logic,
    catalog,
    {
      alwaysShown: t("templates.editor.block.alwaysShown"),
      joinAll: t("templates.conditions.joinAll"),
      joinAny: t("templates.conditions.joinAny"),
      missingValue: t("templates.conditions.missingValue"),
    },
  );

  return (
    <div className="flex flex-col gap-3 p-4">
      <p className="text-text-3 text-xs">
        {t("templates.conditions.builderHelp")}
      </p>

      {rows.length > 1 ? (
        <SegmentedControl
          size="sm"
          ariaLabel={t("templates.conditions.logicAria")}
          value={logic}
          onValueChange={changeLogic}
          options={[
            { value: "all", label: t("templates.conditions.matchAll") },
            { value: "any", label: t("templates.conditions.matchAny") },
          ]}
        />
      ) : null}

      {rows.length === 0 ? (
        <p className="rounded-md border border-border-1 border-dashed bg-surface-2 px-3 py-4 text-center text-sm text-text-3">
          {t("templates.conditions.emptyState")}
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {rows.map((row) => (
            <ConditionRow
              key={row.key}
              row={row}
              catalog={catalog}
              disabled={disabled}
              onChange={(next) => updateRow(row.key, next)}
              onRemove={() => removeRow(row.key)}
            />
          ))}
        </div>
      )}

      <Button
        type="button"
        size="sm"
        variant="outline"
        className="self-start"
        disabled={disabled}
        onClick={addRow}
      >
        <PlusIcon className="size-4" data-icon="inline-start" />
        {t("templates.conditions.addCondition")}
      </Button>

      {incomplete ? (
        <AlertMessage tone="warning" size="sm">
          {t("templates.conditions.incompleteWarning")}
        </AlertMessage>
      ) : null}

      <div className="rounded-md bg-surface-2 px-3 py-2">
        <p className="font-medium text-text-3 text-xxs uppercase tracking-wide">
          {t("templates.conditions.summaryLabel")}
        </p>
        <p className="mt-0.5 text-sm text-text-1">{summary}</p>
      </div>
    </div>
  );
};
