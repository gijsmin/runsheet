import { useTranslation } from "@runsheet/i18n";
import { AlertMessage } from "@runsheet/ui/components/feedback/alert-message";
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
import { cn } from "@runsheet/ui/lib/utils";
import {
  CONDITIONAL_RULE_VERSION,
  type Condition,
  type ConditionLogic,
} from "@runsheet/validation";
import type { Editor } from "@tiptap/react";
import { EyeIcon, InfoIcon, PlusIcon, XIcon } from "lucide-react";
import { Fragment, type ReactNode, useCallback, useRef, useState } from "react";
import type { SelectedBlock } from "../core/editor-state";
import {
  type ConditionDraftRow,
  completeConditions,
  conditionToRow,
  hasIncompleteRow,
  isRowComplete,
} from "../lib/condition-draft";
import { buildPreviewSegments } from "../lib/condition-summary";
import {
  type ConditionSourceGroup,
  findConditionField,
} from "../registries/template-condition-catalog";
import { ConditionRow } from "./condition-row";

const asLogic = (value: unknown): ConditionLogic =>
  value === "any" ? "any" : "all";
const seedConditions = (value: unknown): Condition[] =>
  Array.isArray(value) ? (value as Condition[]) : [];

/** Small connector pill ("AND" / "OR") with a hairline rule, between rows. */
const RowSeparator = ({ label }: { label: string }) => (
  <div className="flex items-center gap-2 pl-1">
    <span className="rounded bg-surface-2 px-1.5 py-px font-medium text-[10px] text-text-3 uppercase tracking-wide">
      {label}
    </span>
    <span className="h-px flex-1 bg-border-1" aria-hidden="true" />
  </div>
);

/**
 * Dedicated authoring dialog for a `conditional_content` (visibility rule) block.
 * Replaces the generic block-config surface for this kind so it can show the
 * editor-specific chrome from the design: an icon-tile header, a helper strip, a
 * visibility-logic row, compact condition rows with AND/OR separators, an empty
 * state, an incomplete-row warning, a rich preview, and a footer whose status +
 * Done-enabled state reflect the draft.
 *
 * Rows are LOCAL draft state: only complete rows serialize into the block's
 * `conditions` attribute (a precise `setNodeAttribute`, no `focus()` so the
 * dialog's controls keep focus), so the document never holds a malformed
 * condition. The parent keys this by block position to re-seed per block.
 *
 * Portals to `document.body` — OUTSIDE the canvas `--tpl-*` scope — so it uses
 * global design-system tokens only.
 */
export const ConfigureVisibilityRuleDialog = ({
  editor,
  selected,
  catalog,
  open,
  onOpenChange,
  disabled,
}: {
  editor: Editor;
  selected: SelectedBlock;
  catalog: ConditionSourceGroup[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  disabled: boolean;
}) => {
  const t = useTranslation();
  const isMobile = useIsMobile();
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

  const complete = completeConditions(rows);
  const incomplete = hasIncompleteRow(rows);
  const incompleteCount = rows.filter((row) => !isRowComplete(row)).length;
  const incompleteFieldLabels = rows
    .filter((row) => !isRowComplete(row) && row.source && row.field)
    .map(
      (row) =>
        findConditionField(catalog, row.source, row.field)?.label ?? row.field,
    );

  const countLabel = (count: number): string =>
    count === 0
      ? t("templates.conditions.countNone")
      : count === 1
        ? t("templates.conditions.countOne")
        : t("templates.conditions.countMany", { count });

  const previewSegments = buildPreviewSegments(
    complete,
    incompleteFieldLabels,
    logic,
    catalog,
    {
      alwaysShown: t("templates.editor.block.alwaysShown"),
      visibleWhen: t("templates.conditions.visibleWhen"),
      joinAll: t("templates.conditions.joinAll"),
      joinAny: t("templates.conditions.joinAny"),
      missingValue: t("templates.conditions.missingValue"),
      incompleteSuffixOne: t("templates.conditions.incompleteSuffixOne"),
      incompleteSuffixMany: t("templates.conditions.incompleteSuffixMany"),
    },
  );

  const footer =
    rows.length === 0
      ? {
          tone: "muted" as const,
          text: t("templates.editor.block.alwaysShown"),
        }
      : incomplete
        ? {
            tone: "warning" as const,
            text:
              incompleteCount === 1
                ? t("templates.conditions.needsValueOne")
                : t("templates.conditions.needsValueMany", {
                    count: incompleteCount,
                  }),
          }
        : {
            tone: "muted" as const,
            text: `${countLabel(rows.length)} · ${
              logic === "any"
                ? t("templates.conditions.matchesAny")
                : t("templates.conditions.matchesAll")
            }`,
          };

  const renderHeader = (
    Title: typeof DialogTitle,
    Description: typeof DialogDescription,
  ): ReactNode => (
    <div className="flex items-start gap-2.5 border-border-1 border-b p-4">
      <span
        className="grid size-8 shrink-0 place-items-center rounded-md bg-brand-soft text-brand-soft-fg"
        aria-hidden="true"
      >
        <EyeIcon className="size-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <Title className="font-semibold text-text-1 text-base leading-tight md:text-[15px]">
          {isMobile
            ? t("templates.blocks.conditional_content")
            : t("templates.conditions.dialogTitle")}
        </Title>
        <Description
          className={cn(
            "text-text-3 text-xs leading-snug",
            isMobile && "sr-only",
          )}
        >
          {t("templates.conditions.surfaceDescription")}
        </Description>
      </div>
      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        className="-mr-1 shrink-0 text-text-3"
        aria-label={t("templates.editor.block.close")}
        onClick={() => onOpenChange(false)}
      >
        <XIcon className="size-4" aria-hidden="true" />
      </Button>
    </div>
  );

  const addConditionButton = (
    <Button
      type="button"
      size="sm"
      variant="ghost"
      disabled={disabled}
      onClick={addRow}
      className={cn(
        "h-8 w-full justify-center text-xs",
        rows.length === 0
          ? "border border-brand/30 bg-brand-soft font-medium text-brand-soft-fg hover:bg-brand-soft/70"
          : "border border-border-2 border-dashed bg-surface text-text-2",
      )}
    >
      <PlusIcon className="size-3.5" data-icon="inline-start" />
      {t("templates.conditions.addCondition")}
    </Button>
  );

  const segmentedControl = (
    <SegmentedControl
      size="sm"
      className={cn(
        "bg-status-gray-soft",
        isMobile && "flex w-full [&>button]:flex-1",
      )}
      ariaLabel={t("templates.conditions.logicAria")}
      value={logic}
      onValueChange={changeLogic}
      options={[
        { value: "all", label: t("templates.conditions.matchAll") },
        { value: "any", label: t("templates.conditions.matchAny") },
      ]}
    />
  );

  const body: ReactNode = (
    <div className="flex flex-col">
      <div className="mx-4 mt-4 flex items-start gap-2 rounded-md border border-border-1 bg-status-gray-soft px-2.5 py-2">
        <InfoIcon
          className="mt-px size-3.5 shrink-0 text-text-3"
          aria-hidden="true"
        />
        <p className="text-text-2 text-xs leading-snug">
          {t("templates.conditions.builderHelp")}
        </p>
      </div>

      {isMobile ? (
        <div className="px-4 pt-4">
          <div className="flex items-center justify-between">
            <span className="font-medium text-text-2 text-xs">
              {t("templates.conditions.logicLabel")}
            </span>
            <span className="text-text-3 text-xs">
              {countLabel(rows.length)}
            </span>
          </div>
          <div className="mt-2">{segmentedControl}</div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 pt-4">
          <span className="font-medium text-text-2 text-xs">
            {t("templates.conditions.logicLabel")}
          </span>
          {segmentedControl}
          <span className="ml-auto text-text-3 text-xs">
            {countLabel(rows.length)}
          </span>
        </div>
      )}

      <div className="px-4 pt-3">
        {rows.length === 0 ? (
          <div className="flex flex-col gap-2">
            <div className="flex flex-col items-center gap-1 rounded-lg border border-border-1 border-dashed bg-status-gray-soft px-4 py-6 text-center">
              <span
                className="mb-0.5 grid size-8 place-items-center rounded-full bg-surface text-text-3"
                aria-hidden="true"
              >
                <EyeIcon className="size-4" />
              </span>
              <p className="font-medium text-sm text-text-1">
                {t("templates.conditions.emptyTitle")}
              </p>
              <p className="max-w-[16rem] text-text-3 text-xs">
                {t("templates.conditions.emptyBody")}
              </p>
            </div>
            {addConditionButton}
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {rows.map((row, index) => (
              <Fragment key={row.key}>
                {index > 0 ? (
                  <RowSeparator
                    label={(logic === "any"
                      ? t("templates.conditions.joinAny")
                      : t("templates.conditions.joinAll")
                    ).toUpperCase()}
                  />
                ) : null}
                <ConditionRow
                  row={row}
                  catalog={catalog}
                  disabled={disabled}
                  stacked={isMobile}
                  onChange={(next) => updateRow(row.key, next)}
                  onRemove={() => removeRow(row.key)}
                />
              </Fragment>
            ))}
            {addConditionButton}
            {incomplete ? (
              <AlertMessage tone="warning" size="sm">
                {t("templates.conditions.incompleteWarning")}
              </AlertMessage>
            ) : null}
          </div>
        )}
      </div>

      <div className="px-4 pt-4 pb-4">
        <p className="mb-1 font-medium text-text-3 text-xxs uppercase tracking-wide">
          {t("templates.conditions.summaryLabel")}
        </p>
        <div className="flex items-start gap-2 rounded-md border border-border-1 bg-brand-soft/40 px-2.5 py-2">
          <EyeIcon
            className="mt-px size-3.5 shrink-0 text-text-3"
            aria-hidden="true"
          />
          <p className="text-text-1 text-xs leading-snug">
            {previewSegments.map((segment, index) =>
              segment.emphasis ? (
                <strong
                  key={`${index}-${segment.text}`}
                  className="font-semibold"
                >
                  {segment.text}
                </strong>
              ) : (
                <Fragment key={`${index}-${segment.text}`}>
                  {segment.text}
                </Fragment>
              ),
            )}
          </p>
        </div>
      </div>
    </div>
  );

  const footerNode: ReactNode = (
    <div className="flex items-center gap-2 border-border-1 border-t px-4 py-3">
      {isMobile ? null : (
        <span
          className={cn(
            "mr-auto flex items-center gap-1.5 text-xs",
            footer.tone === "warning" ? "text-status-yellow-fg" : "text-text-3",
          )}
        >
          <span
            className={cn(
              "size-1.5 rounded-full",
              footer.tone === "warning" ? "bg-status-yellow-fg" : "bg-text-4",
            )}
            aria-hidden="true"
          />
          {footer.text}
        </span>
      )}
      <Button
        type="button"
        size="sm"
        variant={isMobile ? "outline" : "ghost"}
        className={cn(isMobile ? "h-10 flex-1" : "h-7 px-3 text-xs")}
        onClick={() => onOpenChange(false)}
      >
        {t("templates.actions.cancel")}
      </Button>
      <Button
        type="button"
        size="sm"
        className={cn(isMobile ? "h-10 flex-1" : "h-7 px-3 text-xs")}
        disabled={incomplete}
        onClick={() => onOpenChange(false)}
      >
        {t("templates.editor.block.done")}
      </Button>
    </div>
  );

  const returnFocus = () => editor.view.dom as HTMLElement;

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          finalFocus={returnFocus}
          className="flex max-h-[85svh] flex-col gap-0 overflow-hidden rounded-t-2xl p-0"
        >
          {renderHeader(SheetTitle, SheetDescription)}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {body}
          </div>
          {footerNode}
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        finalFocus={returnFocus}
        className="flex max-h-[88svh] flex-col gap-0 overflow-hidden p-0 sm:max-w-[720px]"
      >
        {renderHeader(DialogTitle, DialogDescription)}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {body}
        </div>
        {footerNode}
      </DialogContent>
    </Dialog>
  );
};
