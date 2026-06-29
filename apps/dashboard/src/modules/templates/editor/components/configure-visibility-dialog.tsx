import { useTranslation } from "@runsheet/i18n";
import { SegmentedControl } from "@runsheet/ui/components/forms/segmented-control";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@runsheet/ui/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@runsheet/ui/components/ui/sheet";
import { useIsMobile } from "@runsheet/ui/hooks/use-mobile";
import type {
  ConditionalAttrs,
  ConditionLogic,
  ConditionMode,
} from "@runsheet/validation";
import { PlusIcon } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import {
  type ConditionDraftRow,
  completeConditions,
  conditionToRow,
  hasIncompleteRow,
} from "../lib/condition-draft";
import { summarizeConditions } from "../lib/condition-summary";
import type { ConditionSourceGroup } from "../registries/template-condition-catalog";
import { ConditionRow } from "./condition-row";

type RuleType = "showAny" | "showAll" | "hide";

const toRuleType = (mode: ConditionMode, logic: ConditionLogic): RuleType =>
  mode === "hide" ? "hide" : logic === "any" ? "showAny" : "showAll";

const fromRuleType = (
  ruleType: RuleType,
): { mode: ConditionMode; logic: ConditionLogic } =>
  ruleType === "hide"
    ? { mode: "hide", logic: "all" }
    : ruleType === "showAny"
      ? { mode: "show", logic: "any" }
      : { mode: "show", logic: "all" };

const emptyRow = (key: string): ConditionDraftRow => ({
  key,
  source: "",
  field: "",
  operator: "",
  value: null,
});

/**
 * The custom-visibility dialog for a section. Reuses the condition-row + draft +
 * summary internals but commits to `onSave(visibility)` (not the legacy Tiptap
 * node), and adds the show/hide rule-type control. Only complete rows serialize.
 */
export const ConfigureVisibilityDialog = ({
  open,
  onOpenChange,
  sectionTitle,
  value,
  conditionCatalog,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sectionTitle: string;
  value: ConditionalAttrs | undefined;
  conditionCatalog: ConditionSourceGroup[];
  onSave: (visibility: ConditionalAttrs | undefined) => void;
}) => {
  const t = useTranslation();
  const isMobile = useIsMobile();
  const keyCounter = useRef(value?.conditions.length ?? 0);
  const [rows, setRows] = useState<ConditionDraftRow[]>(() =>
    (value?.conditions ?? []).map((condition, index) =>
      conditionToRow(condition, `r${index}`),
    ),
  );
  const [ruleType, setRuleType] = useState<RuleType>(
    toRuleType(value?.mode ?? "show", value?.logic ?? "all"),
  );

  const incomplete = hasIncompleteRow(rows);
  const conditions = completeConditions(rows);
  const { mode, logic } = fromRuleType(ruleType);
  const summary = summarizeConditions(conditions, logic, conditionCatalog, {
    alwaysShown: t("templates.editor.visibility.noConditions"),
    missingValue: t("templates.editor.visibility.missingValue"),
    joinAny: t("templates.editor.visibility.joinAny"),
    joinAll: t("templates.editor.visibility.joinAll"),
  });

  const addRow = () =>
    setRows((current) => [...current, emptyRow(`r${keyCounter.current++}`)]);
  const updateRow = (key: string, next: ConditionDraftRow) =>
    setRows((current) => current.map((row) => (row.key === key ? next : row)));
  const removeRow = (key: string) =>
    setRows((current) => current.filter((row) => row.key !== key));

  const save = () => {
    if (incomplete) return;
    onSave(
      conditions.length === 0
        ? undefined
        : { version: 1, mode, logic, conditions },
    );
  };

  const body: ReactNode = (
    <div className="space-y-4">
      <SegmentedControl
        options={[
          {
            value: "showAny",
            label: t("templates.editor.visibility.ruleShowAny"),
          },
          {
            value: "showAll",
            label: t("templates.editor.visibility.ruleShowAll"),
          },
          { value: "hide", label: t("templates.editor.visibility.ruleHide") },
        ]}
        value={ruleType}
        onValueChange={setRuleType}
        className="w-full [&>button]:flex-1"
      />

      <div className="space-y-2">
        {rows.map((row) => (
          <ConditionRow
            key={row.key}
            row={row}
            catalog={conditionCatalog}
            disabled={false}
            stacked={isMobile}
            onChange={(next) => updateRow(row.key, next)}
            onRemove={() => removeRow(row.key)}
          />
        ))}
        <Button type="button" size="sm" variant="outline" onClick={addRow}>
          <PlusIcon className="size-4" data-icon="inline-start" />
          {t("templates.editor.visibility.addCondition")}
        </Button>
      </div>

      <div className="rounded-md bg-muted px-3 py-2">
        <p className="font-medium text-[11px] text-text-4 uppercase tracking-wide">
          {t("templates.editor.visibility.whoWillSee")}
        </p>
        <p className="mt-1 text-sm text-text-2">{summary}</p>
      </div>

      {incomplete ? (
        <p className="text-status-orange-fg text-xs">
          {t("templates.editor.visibility.incomplete")}
        </p>
      ) : null}
    </div>
  );

  const footer = (
    <div className="flex justify-end gap-2">
      <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
        {t("templates.actions.cancel")}
      </Button>
      <Button type="button" disabled={incomplete} onClick={save}>
        {t("templates.editor.visibility.save")}
      </Button>
    </div>
  );

  const subtitle = t("templates.editor.visibility.dialogSubtitle", {
    section: sectionTitle,
  });

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="bottom" className="max-h-[88svh] overflow-y-auto">
          <SheetTitle>
            {t("templates.editor.visibility.dialogTitle")}
          </SheetTitle>
          <SheetDescription>{subtitle}</SheetDescription>
          <div className="mt-4 space-y-4">
            {body}
            {footer}
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[640px]">
        <DialogTitle>
          {t("templates.editor.visibility.dialogTitle")}
        </DialogTitle>
        <DialogDescription>{subtitle}</DialogDescription>
        <div className="mt-2 space-y-4">{body}</div>
        <div className="mt-2">{footer}</div>
      </DialogContent>
    </Dialog>
  );
};
