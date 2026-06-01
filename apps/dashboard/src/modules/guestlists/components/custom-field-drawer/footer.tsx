import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import { ArchiveIcon, RotateCcwIcon } from "lucide-react";
import type { CustomFieldRecord } from "@/modules/guestlists/api/use-guestlists";
import type { CustomFieldDrawerMode } from "./types";

type CustomFieldDrawerFooterProps = {
  editingField: CustomFieldRecord | null;
  canArchive: boolean;
  canRestore: boolean;
  disabled: boolean;
  modeKind: CustomFieldDrawerMode["kind"];
  onClose: () => void;
  onArchiveRestore: () => void;
};

/** Renders archive/restore and submit actions for the custom-field drawer. */
export const CustomFieldDrawerFooter = ({
  editingField,
  canArchive,
  canRestore,
  disabled,
  modeKind,
  onClose,
  onArchiveRestore,
}: CustomFieldDrawerFooterProps) => {
  const t = useTranslation();
  return (
    <div className="flex flex-col gap-2 border-border-1 border-t bg-surface-2 px-5 py-3 sm:flex-row sm:items-center">
      {editingField ? (
        <Button
          type="button"
          size="sm"
          variant={canArchive ? "destructive" : "outline"}
          className="w-full sm:w-auto"
          disabled={!canArchive && !canRestore}
          onClick={onArchiveRestore}
        >
          {canArchive ? (
            <ArchiveIcon data-icon="inline-start" aria-hidden="true" />
          ) : (
            <RotateCcwIcon data-icon="inline-start" aria-hidden="true" />
          )}
          {canArchive
            ? t("guestlists.actions.archiveField")
            : t("guestlists.actions.restoreField")}
        </Button>
      ) : null}
      <div className="hidden flex-1 sm:block" />
      <div className="flex items-center justify-end gap-2">
        <Button type="button" size="sm" variant="ghost" onClick={onClose}>
          {t("guestlists.actions.cancel")}
        </Button>
        <Button type="submit" size="sm" disabled={disabled}>
          {modeKind === "edit"
            ? t("guestlists.actions.saveField")
            : t("guestlists.actions.addField")}
        </Button>
      </div>
    </div>
  );
};
