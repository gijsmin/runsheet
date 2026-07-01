import { Button } from "@runsheet/ui/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@runsheet/ui/components/ui/dialog";
import type { ReactNode } from "react";

type UnsavedChangesDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCancel: () => void;
  onConfirm: () => void;
  title: ReactNode;
  description: ReactNode;
  cancelLabel: ReactNode;
  confirmLabel: ReactNode;
};

export const UnsavedChangesDialog = ({
  open,
  onOpenChange,
  onCancel,
  onConfirm,
  title,
  description,
  cancelLabel,
  confirmLabel,
}: UnsavedChangesDialogProps) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent showCloseButton={false} className="gap-5 p-5 sm:max-w-md">
      <DialogHeader className="gap-1.5">
        <DialogTitle className="font-semibold text-sm leading-5">
          {title}
        </DialogTitle>
        <DialogDescription className="text-text-2 text-xs leading-5">
          {description}
        </DialogDescription>
      </DialogHeader>
      <DialogFooter className="gap-2 border-border-1 border-t pt-4">
        <Button type="button" variant="outline" onClick={onCancel}>
          {cancelLabel}
        </Button>
        <Button type="button" variant="destructive" onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);
