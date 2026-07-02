import { Button } from "@runsheet/ui/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@runsheet/ui/components/ui/dialog";
import { Spinner } from "@runsheet/ui/components/ui/spinner";
import type { ReactNode } from "react";

type RemoveImageConfirmDialogProps = {
  open: boolean;
  linking: boolean;
  title: ReactNode;
  description: ReactNode;
  cancelLabel: ReactNode;
  removeLabel: ReactNode;
  onOpenChange: (open: boolean) => void;
  onCancel: () => void;
  onRemove: () => void;
};

export const RemoveImageConfirmDialog = ({
  open,
  linking,
  title,
  description,
  cancelLabel,
  removeLabel,
  onOpenChange,
  onCancel,
  onRemove,
}: RemoveImageConfirmDialogProps) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent showCloseButton={false} className="gap-5 p-5 sm:max-w-md">
      <DialogHeader className="gap-1.5">
        <DialogTitle className="text-sm font-semibold leading-5">
          {title}
        </DialogTitle>
        <DialogDescription className="text-xs leading-5 text-text-2">
          {description}
        </DialogDescription>
      </DialogHeader>
      <DialogFooter className="gap-2 border-t border-border-1 pt-4">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={linking}
          onClick={onCancel}
        >
          {cancelLabel}
        </Button>
        <Button type="button" size="sm" disabled={linking} onClick={onRemove}>
          {linking ? <Spinner data-icon="inline-start" /> : null}
          {removeLabel}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);
