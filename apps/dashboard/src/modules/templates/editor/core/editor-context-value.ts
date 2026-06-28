import { type TranslationKey, useTranslation } from "@runsheet/i18n";
import type { Condition } from "@runsheet/validation";
import { useMemo } from "react";
import { summarizeConditions } from "../lib/condition-summary";
import { resolveVariableLabel } from "../registries/template-variable-catalog";
import type { TemplatesEditorContextValue } from "./editor-context";
import type { TemplateEditorCoreProps } from "./editor-state";

const COLUMN_LABEL_KEY: Record<string, TranslationKey> = {
  name: "templates.editor.blockConfig.columnName",
  email: "templates.editor.blockConfig.columnEmail",
  company: "templates.editor.blockConfig.columnCompany",
  status: "templates.editor.blockConfig.columnStatus",
};

type UseEditorContextValueArgs = Pick<
  TemplateEditorCoreProps,
  "variableCatalog" | "conditionCatalog" | "readOnly" | "resolveImageUrl"
> & {
  /** Opens the full block configuration surface (the in-canvas "Configure"). */
  onConfigureBlock: () => void;
};

/**
 * Builds the node-view dependency context: label/URL/summary resolvers and the
 * pre-translated badge/format strings injected into Tiptap node views. Kept out
 * of the editor shell so the shell stays focused on layout + selection wiring.
 * `t` is a module constant, so the only churn trigger is `resolveImageUrl`
 * identity (changes once when preview URLs resolve).
 */
export const useEditorContextValue = ({
  variableCatalog,
  conditionCatalog,
  readOnly,
  resolveImageUrl,
  onConfigureBlock,
}: UseEditorContextValueArgs): TemplatesEditorContextValue => {
  const t = useTranslation();
  // The event's guestlists (the guestlist condition field's value options) power
  // the conditional block's "Shown to" quick picker + audience labels.
  const audienceGuestlists = useMemo(() => {
    const sourceGroup = conditionCatalog.find(
      (entry) => entry.source === "guestlist",
    );
    const idField = sourceGroup?.fields.find((field) => field.field === "id");
    return (idField?.valueOptions ?? []).map((option) => ({
      id: option.value,
      name: option.label,
    }));
  }, [conditionCatalog]);
  return useMemo(
    () => ({
      audienceGuestlists,
      resolveVariableLabel: (scope: string, key: string) =>
        resolveVariableLabel(variableCatalog, scope, key),
      resolveImageUrl: (fileId: string) => resolveImageUrl?.(fileId),
      resolveBlockLabel: (kind: string) =>
        t(`templates.blocks.${kind}` as TranslationKey),
      resolveColumnLabel: (column: string) =>
        t(COLUMN_LABEL_KEY[column] ?? "templates.editor.blockConfig.columns"),
      resolveConditionSummary: (conditions: unknown[], logic: unknown) =>
        summarizeConditions(
          Array.isArray(conditions) ? (conditions as Condition[]) : [],
          logic === "any" ? "any" : "all",
          conditionCatalog,
          {
            alwaysShown: t("templates.editor.block.alwaysShown"),
            joinAll: t("templates.conditions.joinAll"),
            joinAny: t("templates.conditions.joinAny"),
            missingValue: t("templates.conditions.missingValue"),
          },
        ),
      badges: {
        requiresRendering: t("templates.editor.insert.badgeRender"),
        placeholderOnly: t("templates.editor.block.placeholderOnly"),
        attendeeTableSummary: t(
          "templates.editor.blockConfig.attendeeTableSummary",
        ),
        resolvesAtRenderTime: t("templates.editor.block.resolvesAtRenderTime"),
        guestlistSource: t("templates.scopes.guestlist"),
        sampleData: t("templates.editor.sample.sampleData"),
        previewOnly: t("templates.editor.sample.previewOnly"),
        configure: t("templates.editor.block.configure"),
        imagePlaceholder: t("templates.editor.media.imagePlaceholder"),
        fileDownloadPlaceholder: t(
          "templates.editor.media.fileDownloadPlaceholder",
        ),
        mapLinkPlaceholder: t("templates.editor.media.mapLinkPlaceholder"),
        shownTo: t("templates.editor.block.shownTo"),
        shownToEveryone: t("templates.editor.block.shownToEveryone"),
        shownToCustom: t("templates.editor.block.shownToCustom"),
        editDetailedVisibility: t(
          "templates.editor.block.editDetailedVisibility",
        ),
      },
      formatRowsCount: (shown: number, total: number) =>
        t("templates.editor.sample.rowsCount", { shown, total }),
      formatMoreRows: (count: number) =>
        t("templates.editor.sample.moreRows", { count }),
      onConfigureBlock,
      readOnly,
    }),
    [
      audienceGuestlists,
      variableCatalog,
      conditionCatalog,
      readOnly,
      resolveImageUrl,
      t,
      onConfigureBlock,
    ],
  );
};
