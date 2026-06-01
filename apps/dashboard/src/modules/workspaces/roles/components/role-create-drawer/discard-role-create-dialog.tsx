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

export const DiscardRoleCreateDialog = ({
  fetching,
  open,
  onCancel,
  onDiscard,
  onOpenChange,
}: {
  fetching: boolean;
  open: boolean;
  onCancel: () => void;
  onDiscard: () => void;
  onOpenChange: (open: boolean) => void;
}) => {
  const t = useTranslation();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="gap-5 p-5 sm:max-w-md">
        <DialogHeader className="gap-1.5">
          <DialogTitle className="font-semibold text-sm leading-5">
            {t("roles.create.unsavedTitle")}
          </DialogTitle>
          <DialogDescription className="text-text-2 text-xs leading-5">
            {t("roles.create.unsavedDescription")}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 border-border-1 border-t pt-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={fetching}
            onClick={onCancel}
          >
            {t("common.cancel")}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={fetching}
            onClick={onDiscard}
          >
            {t("roles.create.discard")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
