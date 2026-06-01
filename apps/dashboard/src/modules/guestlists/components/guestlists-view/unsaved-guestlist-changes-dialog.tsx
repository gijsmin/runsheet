import { useTranslation } from "@runsheet/i18n";
import { Button } from "@runsheet/ui/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@runsheet/ui/components/ui/dialog";

export const UnsavedGuestlistChangesDialog = ({
  open,
  onOpenChange,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCancel: () => void;
  onConfirm: () => void;
}) => {
  const t = useTranslation();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="gap-5 p-5 sm:max-w-md">
        <DialogHeader className="gap-1.5">
          <DialogTitle className="font-semibold text-sm leading-5">
            {t("guestlists.dialogs.discardTitle")}
          </DialogTitle>
          <DialogDescription className="text-text-2 text-xs leading-5">
            {t("guestlists.dialogs.discardDescription")}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 border-border-1 border-t pt-4">
          <Button type="button" variant="outline" onClick={onCancel}>
            {t("guestlists.actions.keepEditing")}
          </Button>
          <Button type="button" variant="destructive" onClick={onConfirm}>
            {t("guestlists.actions.discardChanges")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
