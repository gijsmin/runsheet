import { useTranslation } from "@runsheet/i18n";
import { ConfirmDialog } from "@runsheet/ui/components/feedback/confirm-dialog";

/**
 * Confirms removing all removable (unissued) allocations of one item group.
 * Issued allocations are protected and called out; pending unsaved edits are
 * flagged as discarded. Copy branches on the issued/removable split.
 */
export const RemoveAllAllocationsDialog = ({
  open,
  onOpenChange,
  itemName,
  removable,
  issued,
  hasUnsavedChanges = false,
  confirming = false,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemName: string;
  /** Count of unissued copies that will be removed. */
  removable: number;
  /** Count of issued copies that will remain. */
  issued: number;
  hasUnsavedChanges?: boolean | undefined;
  confirming?: boolean | undefined;
  onConfirm: () => void;
}) => {
  const t = useTranslation();

  const lines: string[] = [];
  if (issued > 0) {
    lines.push(
      removable === 1
        ? t("attendees.items.removeAllRemovedOne")
        : t("attendees.items.removeAllRemovedMany", { count: removable }),
    );
    lines.push(
      issued === 1
        ? t("attendees.items.removeAllRemainingOne")
        : t("attendees.items.removeAllRemainingMany", { count: issued }),
    );
  } else {
    lines.push(
      removable === 1
        ? t("attendees.items.removeAllRemovedOne")
        : t("attendees.items.removeAllAllMany", { count: removable }),
    );
  }
  if (hasUnsavedChanges)
    lines.push(t("attendees.items.removeAllDiscardWarning"));

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      tone="destructive"
      title={t("attendees.items.removeAllTitle", { name: itemName })}
      description={
        <span className="flex flex-col gap-1">
          {lines.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </span>
      }
      confirmLabel={t("attendees.items.removeAll")}
      cancelLabel={t("attendees.items.cancel")}
      confirmDisabled={removable === 0}
      confirming={confirming}
      onConfirm={onConfirm}
    />
  );
};
